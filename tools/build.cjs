const fs=require('fs'),path=require('path'),crypto=require('crypto'),forge=require('node-forge'),Zip=require('jszip'),{Signature}=require('tizen');
(async()=>{
 fs.mkdirSync('.local/signing',{recursive:true});fs.mkdirSync('dist',{recursive:true});
 const samsung=fs.existsSync('.local/signing/samsung/author.p12')&&fs.existsSync('.local/signing/samsung/distributor.p12');
 const legacy=process.argv.includes('--legacy')||(!samsung&&fs.existsSync('.local/signing/legacy/author.p12'));
 const secretFile=legacy?'.local/signing/legacy/password':samsung?'.local/signing/samsung/password':'.local/signing/password';
 let password=fs.existsSync(secretFile)?fs.readFileSync(secretFile,'utf8'):crypto.randomBytes(24).toString('hex');
 if(!fs.existsSync(secretFile))fs.writeFileSync(secretFile,password);
 const authorFile=legacy?'.local/signing/legacy/author.p12':samsung?'.local/signing/samsung/author.p12':'.local/signing/author.p12';
 if(!fs.existsSync(authorFile)){
  const keys=forge.pki.rsa.generateKeyPair(2048),cert=forge.pki.createCertificate();cert.publicKey=keys.publicKey;cert.serialNumber='01'+crypto.randomBytes(15).toString('hex');cert.validity.notBefore=new Date(Date.now()-86400000);cert.validity.notAfter=new Date(Date.now()+10*365*86400000);
  const attrs=[{name:'commonName',value:'Weather Window'},{name:'organizationName',value:'Personal TV Apps'}];cert.setSubject(attrs);cert.setIssuer(attrs);cert.setExtensions([{name:'basicConstraints',cA:false},{name:'keyUsage',digitalSignature:true},{name:'extKeyUsage',codeSigning:true},{name:'subjectKeyIdentifier'}]);cert.sign(keys.privateKey,forge.md.sha256.create());
  const p12=forge.pkcs12.toPkcs12Asn1(keys.privateKey,[cert],password,{algorithm:'3des',friendlyName:'Weather Window'});fs.writeFileSync(authorFile,Buffer.from(forge.asn1.toDer(p12).getBytes(),'binary'));
 }
 const parse=(buffer,pw)=>forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(buffer.toString('binary')),false,pw);
 const certZip=await Zip.loadAsync(fs.readFileSync('.local/downloads/certificates.zip'));
 const distName='data/tools/certificate-generator/certificates/distributor/sdk-public/tizen-distributor-signer-new.p12';
 const distributor=legacy?parse(fs.readFileSync('.local/signing/legacy/distributor.p12'),'tizenpkcs12passfordsigner'):samsung?parse(fs.readFileSync('.local/signing/samsung/distributor.p12'),password):parse(await certZip.file(distName).async('nodebuffer'),'tizenpkcs12passfordsigner');
 const ignored=new Set(fs.existsSync('.packageignore')?fs.readFileSync('.packageignore','utf8').split(/\r?\n/).filter(Boolean):[]);
 const files=[];function walk(dir){for(const name of fs.readdirSync(dir)){const file=path.join(dir,name);if(fs.statSync(file).isDirectory())walk(file);else{const relative=path.relative('app',file).split(path.sep).join('/');if(!ignored.has(relative))files.push({uri:encodeURIComponent(relative),data:fs.readFileSync(file)});}}}walk('app');
 const authorFiles=await new Signature('AuthorSignature',files).sign(parse(fs.readFileSync(authorFile),password));
 const signed=await new Signature('DistributorSignature',authorFiles).sign(distributor),out=new Zip();for(const f of signed)out.file(decodeURIComponent(f.uri),f.data);
 const bytes=await out.generateAsync({type:'nodebuffer',compression:'DEFLATE'});fs.writeFileSync('dist/WeatherWindow.wgt',bytes);console.log('Built dist/WeatherWindow.wgt ('+(bytes.length/1048576).toFixed(1)+' MB)');
})().catch(e=>{console.error(e.message);process.exit(1);});
