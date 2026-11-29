const fs=require('fs'),path=require('path'),esbuild=require('esbuild');
(async()=>{
 const root=path.resolve(__dirname,'..');fs.mkdirSync(path.join(root,'app/vendor'),{recursive:true});
 await esbuild.build({entryPoints:[path.join(root,'node_modules/suncalc/index.js')],outfile:path.join(root,'app/vendor/suncalc.js'),bundle:true,format:'iife',globalName:'SunCalc',target:'chrome69',minify:true});
 fs.copyFileSync(path.join(root,'node_modules/suncalc/LICENSE'),path.join(root,'app/vendor/SUNCALC-LICENSE.txt'));
 fs.copyFileSync(path.join(root,'node_modules/three/build/three.min.js'),path.join(root,'app/vendor/three.min.js'));
 fs.copyFileSync(path.join(root,'node_modules/three/LICENSE'),path.join(root,'app/vendor/THREE-LICENSE.txt'));
 fs.writeFileSync(path.join(root,'app/vendor/moon-texture.js'),'window.MOON_TEXTURE_URL="data:image/png;base64,'+fs.readFileSync(path.join(root,'app/assets/moon.png')).toString('base64')+'";\n');
 console.log('Refreshed TV-compatible astronomy bundle and embedded lunar texture.');
})().catch(error=>{console.error(error.message);process.exit(1);});
