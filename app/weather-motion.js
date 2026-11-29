(function () {
 'use strict';
 var canvas=document.getElementById('weatherEffects'),ctx=canvas.getContext('2d'),W=960,H=540;
 var current=null,location=null,kind='none',enabled=true,frameCount=0,last=0,time=0,particles=[],moonInfo=null,date=new Date();
 var image=new Image(),texture=null,moonCanvas=document.createElement('canvas');moonCanvas.width=256;moonCanvas.height=256;
 var moonCtx=moonCanvas.getContext('2d'),skyMoon=document.getElementById('skyMoon'),clouds=[];
 var randomSeed=13579;
 function rand(){randomSeed=(randomSeed*1664525+1013904223)>>>0;return randomSeed/4294967296;}
 var stars=[];for(var i=0;i<110;i++)stars.push({x:150+rand()*800,y:12+rand()*150,r:.35+rand()*.6,offset:rand()*6.28,speed:.3+rand()*.8});
 function makeCloud(){
  var c=document.createElement('canvas');c.width=600;c.height=200;var x=c.getContext('2d');
  for(var i=0;i<65;i++){var px=45+rand()*510,py=65+rand()*70,r=20+rand()*65,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(210,222,230,0.07)');g.addColorStop(1,'rgba(210,222,230,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2);}
  return c;
 }
 var cloudImage=makeCloud();
 for(i=0;i<6;i++)clouds.push({x:rand()*1400-350,y:rand()*125-45,width:480+rand()*400,speed:1+rand()*2.5,opacity:.4+rand()*.5});
 function phaseName(info){var p=info.phase,f=info.fraction;if(f<.01)return 'New moon';if(f>.99)return 'Full moon';if(Math.abs(p-.25)<.015)return 'First quarter';if(Math.abs(p-.75)<.015)return 'Last quarter';return p<.25?'Waxing crescent':p<.5?'Waxing gibbous':p<.75?'Waning gibbous':'Waning crescent';}
 function calculateMoon(when,place){
  var info=SunCalc.getMoonIllumination(when),pos=place?SunCalc.getMoonPosition(when,place.latitude,place.longitude):null;
  return {phase:info.phase,fraction:info.fraction,waxing:info.waxing,name:phaseName(info),altitude:pos?pos.altitude:null,azimuth:pos?pos.azimuth:null,tilt:(info.angle-(pos?pos.parallacticAngle:0))*Math.PI/180};
 }
 function renderMoon(){
  moonInfo=calculateMoon(date,location);
  var label=document.getElementById('moonPhase');label.textContent=moonInfo.name+' · '+Math.round(moonInfo.fraction*100)+'% illuminated'+(moonInfo.altitude!==null&&moonInfo.altitude<0?' · Moon below horizon':'');
  if(texture){
   var out=moonCtx.createImageData(256,256),lz=2*moonInfo.fraction-1,side=Math.sqrt(Math.max(0,1-lz*lz));
   var lx=location?-Math.sin(moonInfo.tilt)*side:(moonInfo.waxing?side:-side),ly=location?-Math.cos(moonInfo.tilt)*side:0;
   for(var y=0;y<256;y++)for(var x=0;x<256;x++){
    var nx=(x-127.5)/124,ny=(y-127.5)/124,r2=nx*nx+ny*ny,offset=(y*256+x)*4;
    if(r2>1||texture.data[offset+3]<10)continue;
    var nz=Math.sqrt(1-r2),light=nx*lx+ny*ly+nz*lz;
    var brightness=light>0?.22+.78*Math.pow(light,.3):.15;
    var edge=Math.min(1,(1-Math.sqrt(r2))*100),lit=Math.max(0,Math.min(1,(light+.025)/.05));
    out.data[offset]=texture.data[offset]*brightness;out.data[offset+1]=texture.data[offset+1]*brightness;out.data[offset+2]=texture.data[offset+2]*brightness;out.data[offset+3]=texture.data[offset+3]*edge*(.035+.965*lit);
   }
   moonCtx.putImageData(out,0,0);
   var skyCtx=skyMoon.getContext('2d');skyCtx.clearRect(0,0,256,256);var glow=skyCtx.createRadialGradient(128,128,88,128,128,128);glow.addColorStop(0,'rgba(205,224,255,'+(.045*moonInfo.fraction)+')');glow.addColorStop(1,'rgba(205,224,255,0)');skyCtx.fillStyle=glow;skyCtx.fillRect(0,0,256,256);skyCtx.drawImage(moonCanvas,24,24,208,208);
   var icon=document.getElementById('conditionMoon');if(icon){var iconCtx=icon.getContext('2d');iconCtx.clearRect(0,0,128,128);iconCtx.drawImage(moonCanvas,0,0,128,128);icon.setAttribute('aria-label',moonInfo.name);}
  }
  var visible=current&&!current.is_day&&current.weather_code<3&&moonInfo.altitude!==null&&moonInfo.altitude>0&&moonInfo.fraction>.008;
  skyMoon.style.display=visible?'block':'none';
  if(visible){skyMoon.style.left=(960+Math.sin((moonInfo.azimuth-180)*Math.PI/180)*540-46)+'px';skyMoon.style.top=(425-Math.min(85,moonInfo.altitude)/85*340-46)+'px';skyMoon.style.opacity=current.weather_code===2?'.65':'.95';}
 }
 image.onload=function(){var c=document.createElement('canvas');c.width=256;c.height=256;var x=c.getContext('2d');x.drawImage(image,0,0,256,256);texture=x.getImageData(0,0,256,256);renderMoon();};image.src=window.MOON_TEXTURE_URL;
 function resetParticles(){
  particles=[];var heavy=current&&(current.weather_code===65||current.weather_code===75||current.weather_code===82||current.weather_code>=95),count=kind==='snow'?(heavy?210:120):kind==='rain'?(heavy?230:120):0;
  for(var i=0;i<count;i++)particles.push({x:rand()*W,y:rand()*H,z:.25+rand()*.75,seed:rand()*6.28});
 }
 function getKind(c){return c.weather_code>=95||c.weather_code>=51&&c.weather_code<=67||c.weather_code>=80&&c.weather_code<=82?'rain':c.weather_code>=71&&c.weather_code<=77||c.weather_code>=85&&c.weather_code<=86?'snow':c.weather_code===45||c.weather_code===48?'fog':'none';}
 function update(c,place,when){var next=getKind(c);current=c;location=place||null;date=when||new Date();if(next!==kind||!particles.length){kind=next;resetParticles();}renderMoon();if(!enabled)draw(0);}
 function draw(dt){
  ctx.clearRect(0,0,W,H);if(!current)return;
  var night=!current.is_day,cover=typeof current.cloud_cover==='number'?current.cloud_cover:(current.weather_code===3?100:current.weather_code===2?65:kind==='none'?8:90),wind=Math.max(0,current.wind_speed_10m||0)/3.6;
  // Stars stay in the upper sky; clouds move over the moon and stars.
  if(night&&cover<85&&kind==='none'){
   var moonOn=skyMoon.style.display==='block',moonX=(parseFloat(skyMoon.style.left)+46)/2,moonY=(parseFloat(skyMoon.style.top)+46)/2;
   for(var i=0;i<stars.length;i++){var star=stars[i],dx=star.x-moonX,dy=star.y-moonY;if(moonOn&&dx*dx+dy*dy<23*23)continue;ctx.globalAlpha=(.18+.27*(1+Math.sin(time*star.speed+star.offset)))*(1-cover/100);ctx.fillStyle='#e7f1ff';ctx.fillRect(star.x,star.y,star.r,star.r);}
   ctx.globalAlpha=1;
  }
  if(cover>12||kind==='fog'){
   for(i=0;i<clouds.length;i++){var cloud=clouds[i];cloud.x+=dt*(cloud.speed+wind*.5);if(cloud.x>W+cloud.width*.5)cloud.x=-cloud.width;ctx.globalAlpha=cloud.opacity*(kind==='fog'?.65:.15+cover/140)*(night?.55:1);ctx.drawImage(cloudImage,cloud.x,cloud.y,cloud.width,cloud.width/3);}
   ctx.globalAlpha=1;
  }
  // Long, soft layers crossing the horizon create moving mist without covering the HUD.
  if(kind==='fog'||kind==='rain'){
   for(i=0;i<3;i++){ctx.globalAlpha=(kind==='fog'?.46:.13)*(1-i*.19);ctx.drawImage(cloudImage,((time*(2+i*1.3)+i*400)%1500)-500,180+i*46+Math.sin(time*.06+i)*7,1150+i*80,170+i*15);}
   ctx.globalAlpha=1;
  }
  if(kind==='rain'){
   for(var layer=0;layer<3;layer++){ctx.strokeStyle=night?'rgba(185,205,225,'+(.11+layer*.10)+')':'rgba(208,228,239,'+(.14+layer*.11)+')';ctx.lineWidth=.35+layer*.4;ctx.beginPath();
   for(i=0;i<particles.length;i++){var p=particles[i];if(Math.min(2,Math.floor(p.z*3))!==layer)continue;var speed=120+p.z*360,lean=5+wind*(1+p.z*2);p.x+=dt*lean;p.y+=dt*speed;if(p.y>H+20){p.y=-20;p.x=rand()*W;}if(p.x>W+20)p.x=-20;ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-lean*.03,p.y-(3+p.z*18));}ctx.stroke();}
   // Small expanding rings lend motion to the water in the rainy landscapes.
   for(i=0;i<13;i++){var age=(time*.6+i*.13)%1,rx=90+(i*137)%800,ry=350+(i*59)%150;ctx.globalAlpha=(1-age)*.11;ctx.beginPath();ctx.ellipse(rx,ry,2+age*13,.8+age*3,0,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
  }else if(kind==='snow'){
   for(i=0;i<particles.length;i++){p=particles[i];p.y+=dt*(9+p.z*36);p.x+=dt*(Math.sin(time*.7+p.seed)*8+wind*1.4);if(p.y>H+5){p.y=-5;p.x=rand()*W;}if(p.x>W+5)p.x=-5;ctx.fillStyle='rgba(240,247,255,'+(.3+p.z*.55)+')';ctx.beginPath();ctx.arc(p.x,p.y,.35+p.z*p.z*2.8,0,Math.PI*2);ctx.fill();if(p.z>.8){ctx.fillStyle='rgba(240,247,255,.08)';ctx.beginPath();ctx.arc(p.x,p.y,2+p.z*3,0,Math.PI*2);ctx.fill();}}
  }
  frameCount++;
 }
 function frame(timestamp){requestAnimationFrame(frame);if(document.hidden){last=0;return;}if(!enabled)return;if(last&&timestamp-last<1000/24)return;var dt=last?Math.min(.08,(timestamp-last)/1000):.04;last=timestamp;time+=dt;draw(dt);}
 requestAnimationFrame(frame);
 document.addEventListener('visibilitychange',function(){last=0;});
 window.WeatherMotion={update:update,setDate:function(d){date=d;renderMoon();},setEnabled:function(on){enabled=on;last=0;if(!on)draw(0);},calculateMoon:calculateMoon,getState:function(){return {kind:kind,enabled:enabled,frameCount:frameCount,moon:moonInfo,particles:particles.length,firstParticle:particles.length?{x:particles[0].x,y:particles[0].y}:null};}};
}());
