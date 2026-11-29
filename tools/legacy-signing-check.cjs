// Use the legacy development certificates bundled with the official Tizen SDK.
// This does not alter the TV's certificate policy or disable signature checks.
const fs=require('fs'),crypto=require('crypto'),forge=require('node-forge'),Zip=require('jszip'),{Signature}=require('tizen');
(async()=>{
 const dir='.local/signing/legacy';fs.mkdirSync(dir,{recursive:true});
 const sdk=await Zip.loadAsync(fs.readFileSync('.local/downloads/certificates.zip'));
 const prefix='data/tools/certificate-generator/certificates/';
 const ca=forge.pki.certificateFromPem(await sdk.file(prefix+'developer/tizen-developer-ca.cer').async('string'));
 const caKey=forge.pki.decryptRsaPrivateKey(await sdk.file(prefix+'developer/tizen-developer-ca-privatekey.pem').async('string'),'tizencertificatefordevelopercaroqkfwk');
 if(!fs.existsSync(dir+'/author.p12')){
  const password=crypto.randomBytes(24).toString('hex'),keys=forge.pki.rsa.generateKeyPair(2048),cert=forge.pki.createCertificate();
  cert.publicKey=keys.publicKey;cert.serialNumber='01'+crypto.randomBytes(15).toString('hex');cert.validity.notBefore=new Date(Date.now()-86400000);cert.validity.notAfter=ca.validity.notAfter;
  cert.setSubject([{name:'commonName',value:'Weather Window'}]);cert.setIssuer(ca.subject.attributes);
  cert.setExtensions([{name:'basicConstraints',cA:false},{name:'keyUsage',digitalSignature:true},{name:'extKeyUsage',codeSigning:true},{name:'subjectKeyIdentifier'}]);
  cert.sign(caKey,forge.md.sha256.create());if(!ca.verify(cert))throw Error('Legacy author certificate verification failed');
  const p12=forge.pkcs12.toPkcs12Asn1(keys.privateKey,[cert,ca],password,{algorithm:'3des',friendlyName:'Weather Window legacy development'});
  fs.writeFileSync(dir+'/author.p12',Buffer.from(forge.asn1.toDer(p12).getBytes(),'binary'));fs.writeFileSync(dir+'/password',password);
 }
 const dist=await sdk.file(prefix+'distributor/sdk-public/tizen-distributor-signer.p12').async('nodebuffer');fs.writeFileSync(dir+'/distributor.p12',dist);
 const parse=(b,p)=>forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(b.toString('binary')),false,p);
 const author=parse(fs.readFileSync(dir+'/author.p12'),fs.readFileSync(dir+'/password','utf8'));
 const distributor=parse(dist,'tizenpkcs12passfordsigner');
 const files=[{uri:'config.xml',data:fs.readFileSync('app/config.xml')},{uri:'icon.png',data:fs.readFileSync('app/icon.png')},{uri:'index.html',data:Buffer.from('<!doctype html><html><head><meta charset="utf-8"><title>Weather Window</title></head><body style="margin:0;background:#102831;color:white;font:40px Arial;padding:100px"><h1>Weather Window</h1><p>Signing compatibility check succeeded.</p><p>The full weather screen will replace this check.</p></body></html>')}];
 const a=await new Signature('AuthorSignature',files).sign(author),signed=await new Signature('DistributorSignature',a).sign(distributor),out=new Zip();signed.forEach(f=>out.file(decodeURIComponent(f.uri),f.data));
 fs.mkdirSync('.local/probes',{recursive:true});const bytes=await out.generateAsync({type:'nodebuffer',compression:'DEFLATE'});fs.writeFileSync('.local/probes/WeatherWindowLegacy.wgt',bytes);
 console.log('Built legacy signing probe: '+bytes.length+' bytes. No Samsung account used.');
})().catch(e=>{console.error(e.message);process.exit(1);});
