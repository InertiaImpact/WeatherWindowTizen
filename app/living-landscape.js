(function () {
 'use strict';
 // All visible water, shorelines, trees and clouds belong to this live 3D scene.
 // No image displacement or landscape-video playback is involved.
 var canvas=document.getElementById('livingLandscape'),renderer,scene,camera,water,sky,ground;
 var enabled=true,ready=false,failure=null,elapsed=0,last=0,frames=0,variant=0,sceneGroup='clear',meshes=[];
 var weather={wind_speed_10m:5,wind_direction_10m:240,cloud_cover:15,is_day:1,weather_code:0};
 var settings={wind:.12,gust:.18,cloud:.15,night:0,snow:0,fog:0,direction:1};
 var target={wind:.12,gust:.18,cloud:.15,night:0,snow:0,fog:0,direction:1};
 var shared={time:{value:0},wind:{value:.12},gust:{value:.18},direction:{value:1},snow:{value:0}};
 var sunColor=new THREE.Color(),hemi,sun,seed=711;
 function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
 function clamp(x,a,b){return Math.max(a,Math.min(b,x));}
 function height(x,z){
  var channel=Math.sin(z*.023)*9,width=variant?48:58;
  var bank=Math.pow(Math.abs(x-channel)/width,2)*12-3.5;
  var far=Math.max(0,(-z-65)/105);
  var hills=(Math.sin(x*.052+1)*Math.cos(z*.041)+Math.sin(x*.113-z*.027)*.45+1.8);
  return bank+far*far*(15+hills*15)+Math.max(0,bank+1)*(.14*Math.sin(x*.23)*Math.cos(z*.19));
 }
 var terrainGLSL='float terrain(vec2 p){float width=mix(58.0,48.0,uVariant);float bank=pow(abs(p.x-sin(p.y*.023)*9.0)/width,2.0)*12.0-3.5;float far=max(0.0,(-p.y-65.0)/105.0);float hills=sin(p.x*.052+1.0)*cos(p.y*.041)+sin(p.x*.113-p.y*.027)*.45+1.8;return bank+far*far*(15.0+hills*15.0)+max(0.0,bank+1.0)*(.14*sin(p.x*.23)*cos(p.y*.19));}';
 var skyFunctions=[
  'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
  'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
  'float fbm(vec2 p){return noise(p)*.55+noise(p*2.03)*.28+noise(p*4.01)*.12+noise(p*8.04)*.05;}',
  'vec3 skyColor(vec3 ray){float h=max(0.,ray.y);vec3 horizon=mix(vec3(.66,.79,.82),vec3(.025,.055,.105),uNight);vec3 zenith=mix(vec3(.12,.37,.59),vec3(.005,.014,.045),uNight);vec3 col=mix(horizon,zenith,pow(h,.42));float haze=uCloud*.65;col=mix(col,mix(vec3(.49,.57,.59),vec3(.027,.043,.066),uNight),haze);float sunspot=pow(max(0.,dot(ray,normalize(vec3(-.45,.32,-.7)))),128.);col+=vec3(1.,.79,.48)*sunspot*(1.-uNight)*(1.-uCloud);return col;}'
 ].join('\n');
 function createSky(){
  var uniforms={uTime:{value:0},uCloud:{value:.15},uNight:{value:0},uWind:{value:.12},uDirection:shared.direction};
  var material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:uniforms,
   vertexShader:'varying vec3 vRay;void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'precision mediump float;varying vec3 vRay;uniform float uTime,uCloud,uNight,uWind,uDirection;'+skyFunctions+'void main(){vec3 ray=normalize(vRay);vec3 col=skyColor(ray);vec2 p=ray.xz/max(.12,ray.y)*1.6;p.x+=uTime*(.008+uWind*.025)*uDirection;float n=fbm(p);float cloud=smoothstep(.76-uCloud*.47,.90-uCloud*.38,n)*smoothstep(-.03,.15,ray.y);vec3 cloudColor=mix(vec3(.93,.95,.94),vec3(.075,.095,.13),uNight);cloudColor*=.75+.25*fbm(p+vec2(.7,1.1));col=mix(col,cloudColor,cloud*.9);gl_FragColor=vec4(col,1.);}'});
  sky=new THREE.Mesh(new THREE.SphereBufferGeometry(450,24,12),material);scene.add(sky);
 }
 function createTerrain(){
  var geometry=new THREE.PlaneBufferGeometry(280,250,160,144);geometry.rotateX(-Math.PI/2);geometry.translate(0,0,-55);
  var a=geometry.attributes.position,colors=new Float32Array(a.count*3),base=new THREE.Color();
  for(var i=0;i<a.count;i++){
   var x=a.getX(i),z=a.getZ(i),y=height(x,z);a.setY(i,y);
   var grain=random(),rock=y>22,shore=y<1;
   base.setHSL(rock?.12:shore?.12:.26,rock?.08:shore?.20:.27,rock?.26+grain*.09:shore?.32+grain*.10:.14+grain*.12);
   colors[i*3]=base.r;colors[i*3+1]=base.g;colors[i*3+2]=base.b;
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.computeVertexNormals();
  var material=new THREE.MeshLambertMaterial({vertexColors:true});
  material.onBeforeCompile=function(shader){
   shader.uniforms.uSnow=shared.snow;
   shader.vertexShader='varying float vHeight;varying float vUp;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHeight=position.y;vUp=normal.y;');
   shader.fragmentShader='uniform float uSnow;varying float vHeight;varying float vUp;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat frost=clamp(uSnow*.9+smoothstep(24.,43.,vHeight)*.75,0.,1.)*smoothstep(.35,.85,vUp);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.89,.93),frost);');
  };
  ground=new THREE.Mesh(geometry,material);scene.add(ground);meshes.push(ground);
 }
 function createWater(){
  var geometry=new THREE.PlaneBufferGeometry(280,270,128,96);geometry.rotateX(-Math.PI/2);geometry.translate(0,0,-55);
  var uniforms={uTime:shared.time,uWind:shared.wind,uDirection:shared.direction,uCloud:{value:.15},uNight:{value:0},uVariant:{value:variant},uCamera:{value:camera.position},uFog:{value:0}};
  var waves='float waves(vec2 p){float w=.04+uWind*.37;return w*(sin(p.x*.7+p.y*.31+uTime*(.8+uWind)*uDirection)*.48+sin(p.x*.23-p.y*.51+uTime*.95)*.33+sin(p.x*1.4+p.y*.91-uTime*1.7)*.12); }';
  var material=new THREE.ShaderMaterial({uniforms:uniforms,
   vertexShader:'uniform float uTime,uWind,uDirection;varying vec3 vWorld;'+waves+'void main(){vec3 p=position;p.y+=waves(p.xz);vWorld=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:'precision highp float;uniform float uTime,uWind,uDirection,uCloud,uNight,uVariant,uFog;uniform vec3 uCamera;varying vec3 vWorld;'+terrainGLSL+waves+skyFunctions+[
    'void main(){vec2 p=vWorld.xz;float depth=max(0.,-terrain(p));float eps=.12;',
    'float dx=(waves(p+vec2(eps,0.))-waves(p-vec2(eps,0.)))/(2.*eps);float dz=(waves(p+vec2(0.,eps))-waves(p-vec2(0.,eps)))/(2.*eps);',
    'float ripples=sin(p.x*5.2+p.y*3.4+uTime*2.2)*sin(p.y*4.1-uTime*1.8);',
    'vec3 normal=normalize(vec3(-dx-ripples*(.007+uWind*.025),1.,-dz));vec3 view=normalize(uCamera-vWorld);vec3 reflected=reflect(-view,normal);',
    'float fresnel=.07+.83*pow(1.-max(0.,dot(view,normal)),4.);vec3 deep=mix(vec3(.035,.19,.21),vec3(.009,.035,.065),uNight);vec3 shallow=mix(vec3(.15,.32,.29),vec3(.025,.06,.075),uNight);',
    'vec3 color=mix(mix(shallow,deep,smoothstep(.2,4.,depth)),skyColor(reflected),fresnel);',
    'float glint=pow(max(0.,dot(reflect(-normalize(vec3(-.45,.32,-.7)),normal),view)),180.);color+=vec3(1.,.86,.62)*glint*(1.-uNight)*(1.-uCloud*.8)*.8;',
    'float shore=(1.-smoothstep(.05,.85,depth))*smoothstep(-.02,.05,sin(depth*13.-uTime*(1.+uWind)))*(.12+uWind*.20);',
    'float crests=smoothstep(.78,.99,sin(p.x*.7+p.y*.31+uTime*(.8+uWind)*uDirection))*uWind*.06;color+=vec3(.55,.64,.63)*(shore+crests)*(1.-uNight*.75);',
    'float distanceFog=1.-exp(-length(uCamera-vWorld)*(.0025+uFog*.012));color=mix(color,skyColor(vec3(0.,.02,-1.)),distanceFog);gl_FragColor=vec4(color,1.);}'
   ].join('\n')});
  water=new THREE.Mesh(geometry,material);scene.add(water);meshes.push(water);
 }
 function windMaterial(color,leaves){
  var material=new THREE.MeshLambertMaterial({color:color,flatShading:true});
  material.onBeforeCompile=function(shader){
   shader.uniforms.uTime=shared.time;shader.uniforms.uWind=shared.wind;shader.uniforms.uGust=shared.gust;shader.uniforms.uDirection=shared.direction;shader.uniforms.uSnow=shared.snow;
   shader.vertexShader='uniform float uTime,uWind,uGust,uDirection;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>',
    'float treePhase=instanceMatrix[3].x*.23+instanceMatrix[3].z*.18;',
    'float breeze=sin(uTime*(.7+uWind*.9)+treePhase)+.35*sin(uTime*1.63+treePhase*2.7);',
    'float bend=(.025+uWind*.32+uGust*.09)*breeze;',
    'transformed.x+=uDirection*bend*pow(max(0.,position.y+.5),1.7);',
    leaves?'transformed.x+=sin(uTime*(2.+uWind*3.)+position.x*7.+treePhase)*(.018+uWind*.09);transformed.z+=cos(uTime*1.5+position.z*6.+treePhase)*(.015+uWind*.05);':''
   ].join('\n'));
   if(leaves)shader.fragmentShader='uniform float uSnow;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.85,.89),uSnow*.84);');
  };
  return material;
 }
 function createTrees(){
  var trees=[],tries=0;
  while(trees.length<210&&tries++<6000){
   var x=(random()-.5)*180,z=random()*172-128,y=height(x,z);
   if(y<.9||y>27||z>24&&Math.abs(x-camera.position.x)<12)continue;
   trees.push({x:x,y:y,z:z,size:1.6+random()*3.5,pine:random()>.37,rotation:random()*6.28});
  }
  var trunkGeo=new THREE.CylinderBufferGeometry(.08,.15,1,5);trunkGeo.translate(0,.5,0);
  var pineGeo=new THREE.ConeBufferGeometry(.95,1.5,7);pineGeo.translate(0,.8,0);
  var leafGeo=new THREE.IcosahedronBufferGeometry(.75,1);leafGeo.translate(0,.7,0);
  var trunks=new THREE.InstancedMesh(trunkGeo,windMaterial(0x514637,false),trees.length);
  var pines=new THREE.InstancedMesh(pineGeo,windMaterial(0x244c3b,true),trees.filter(function(t){return t.pine;}).length*4);
  var leaves=new THREE.InstancedMesh(leafGeo,windMaterial(0x49663a,true),trees.filter(function(t){return !t.pine;}).length*6);
  var dummy=new THREE.Object3D(),pi=0,li=0,col=new THREE.Color();
  trees.forEach(function(t,i){
   dummy.position.set(t.x,t.y,t.z);dummy.rotation.set(0,t.rotation,0);dummy.scale.set(t.size*.7,t.size*2.3,t.size*.7);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
   if(t.pine){for(var k=0;k<4;k++){var size=t.size*(1-k*.16);dummy.position.set(t.x,t.y+t.size*(.4+k*.48),t.z);dummy.scale.set(size,size,size);dummy.updateMatrix();pines.setMatrixAt(pi,dummy.matrix);col.setHSL(.37+random()*.05,.24+random()*.15,.13+random()*.09);pines.setColorAt(pi++,col);}}
   else{for(k=0;k<6;k++){dummy.position.set(t.x+Math.sin(k*2.4)*t.size*.65,t.y+t.size*(1.25+random()*.7),t.z+Math.cos(k*2.4)*t.size*.6);dummy.scale.set(t.size*.95,t.size*.85,t.size*.95);dummy.updateMatrix();leaves.setMatrixAt(li,dummy.matrix);col.setHSL(.22+random()*.1,.25+random()*.18,.24+random()*.12);leaves.setColorAt(li++,col);}}
  });
  [trunks,pines,leaves].forEach(function(mesh){mesh.frustumCulled=false;scene.add(mesh);meshes.push(mesh);});
 }
 function disposeLandscape(){meshes.forEach(function(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();});meshes=[];}
 function buildLandscape(){
  seed=variant?9041:711;disposeLandscape();
  camera.position.set(variant?-19:19,variant?8:10,32);camera.lookAt(variant?9:-5,1,-57);
  createTerrain();createWater();createTrees();
 }
 function applyWeather(c){
  weather=c||weather;target.wind=clamp((weather.wind_speed_10m||0)/65,0,1);
  target.gust=clamp((weather.wind_gusts_10m||weather.wind_speed_10m||0)/85,0,1);
  target.direction=Math.sin((weather.wind_direction_10m||240)*Math.PI/180)>=0?1:-1;
  target.cloud=clamp(typeof weather.cloud_cover==='number'?weather.cloud_cover/100:weather.weather_code>=3?.92:weather.weather_code===2?.6:.12,0,1);
  target.night=weather.is_day?0:1;target.snow=sceneGroup==='snow'?1:0;target.fog=sceneGroup==='fog'?1:sceneGroup==='rain'?.23:0;
 }
 function render(dt){
  if(!ready)return;elapsed+=dt;
  var blend=1-Math.exp(-dt*.8);Object.keys(settings).forEach(function(key){settings[key]+=(target[key]-settings[key])*blend;});
  shared.time.value=elapsed;shared.wind.value=settings.wind;shared.gust.value=settings.gust;shared.direction.value=settings.direction;shared.snow.value=settings.snow;
  sky.material.uniforms.uTime.value=elapsed;sky.material.uniforms.uCloud.value=settings.cloud;sky.material.uniforms.uNight.value=settings.night;sky.material.uniforms.uWind.value=settings.wind;
  water.material.uniforms.uCloud.value=settings.cloud;water.material.uniforms.uNight.value=settings.night;water.material.uniforms.uFog.value=settings.fog;
  sunColor.setRGB(.69-settings.night*.65,.81-settings.night*.74,.83-settings.night*.70);scene.fog.color.copy(sunColor);scene.fog.density=.0025+settings.fog*.012;
  hemi.color.setRGB(.70-settings.night*.59,.84-settings.night*.68,.95-settings.night*.69);hemi.intensity=.78-settings.night*.45;
  sun.intensity=(1-settings.cloud*.65)*(1-settings.night*.93)*1.15;sun.color.setRGB(1,.92,.78);
  renderer.render(scene,camera);frames++;
 }
 function frame(now){requestAnimationFrame(frame);if(!ready||!enabled||document.hidden){last=0;return;}if(last&&now-last<1000/24)return;var dt=last?Math.min(.1,(now-last)/1000):.042;last=now;render(dt);}
 function init(){
  try{
   renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:false,alpha:false,powerPreference:'low-power'});
   renderer.setPixelRatio(1);renderer.setSize(1280,720,false);renderer.outputEncoding=THREE.sRGBEncoding;
   scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0xabc9d1,.0025);
   camera=new THREE.PerspectiveCamera(53,16/9,.25,900);
   hemi=new THREE.HemisphereLight(0xb8dbef,0x484e3a,.8);scene.add(hemi);
   sun=new THREE.DirectionalLight(0xffebc9,1);sun.position.set(-60,90,-85);scene.add(sun);
   createSky();buildLandscape();ready=true;render(.042);
   document.getElementById('screen').classList.add('live-landscape');
  }catch(error){failure=String(error.message||error);ready=false;canvas.style.display='none';console.warn('Living landscape unavailable: '+failure);}
 }
 canvas.addEventListener('webglcontextlost',function(e){e.preventDefault();ready=false;failure='Graphics context lost';document.getElementById('screen').classList.remove('live-landscape');});
 canvas.addEventListener('webglcontextrestored',function(){failure=null;init();});
 document.addEventListener('visibilitychange',function(){last=0;});
 window.LivingLandscape={
  update:applyWeather,
  setScene:function(group,index){sceneGroup=group;var next=index%2;if(ready&&next!==variant){variant=next;buildLandscape();}applyWeather(weather);if(ready&&!enabled)render(0);},
  setEnabled:function(value){enabled=value;last=0;},
  getState:function(){return {ready:ready,error:failure,enabled:enabled,frames:frames,time:elapsed,group:sceneGroup,variant:variant,wind:settings.wind,targetWind:target.wind,cloud:settings.cloud,night:settings.night,drawCalls:renderer?renderer.info.render.calls:0,triangles:renderer?renderer.info.render.triangles:0};}
 };
 init();requestAnimationFrame(frame);
}());
