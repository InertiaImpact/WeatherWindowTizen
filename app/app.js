(function () {
 'use strict';
 var $ = function (id) { return document.getElementById(id); };
 var saved; try { saved = JSON.parse(localStorage.getItem('weather-window-settings')); } catch (e) {}
 var config = saved || window.WEATHER_DEFAULTS;
 var data = null, fetchedAt = 0, active = 0, sceneIndex = -1, group = '', searchTimer, searchId = 0, busy = false, networkFailed = false, lastMoonMinute = -1;
 var sceneLabels = { clear:'Sunlit waters', cloudy:'Under an open sky', fog:'A quieter horizon', rain:'The rhythm of rain', snow:'Winter stillness', storm:'A changing sky', night:'After the light' };
 var paths = { clear:['clear','clear2'], cloudy:['cloudy','cloudy2'], fog:['cloudy','cloudy2'], rain:['rain','rain2'], snow:['snow','snow2'], storm:['storm','storm2'], night:['night-moonless','night2-moonless'] };
 function save() { try { localStorage.setItem('weather-window-settings', JSON.stringify(config)); } catch (e) {} }
 function resize() { $('screen').style.transform = 'scale(' + Math.min(innerWidth/1920, innerHeight/1080) + ')'; }
 function request(url) { return new Promise(function(resolve,reject) { var x=new XMLHttpRequest(); x.open('GET',url,true); x.timeout=18000; x.onload=function(){try{if(x.status<200||x.status>=300)throw Error('Service unavailable');resolve(JSON.parse(x.responseText));}catch(e){reject(e);}};x.onerror=function(){reject(Error('No connection'));};x.ontimeout=function(){reject(Error('Connection timed out'));};x.send(); }); }
 function classify(code, day) {
  var g = code>=95?'storm':(code>=71&&code<=77)||(code>=85&&code<=86)?'snow':code>=51&&code<=82?'rain':code===45||code===48?'fog':code>=2?'cloudy':'clear';
  return !day && (g==='clear'||g==='cloudy') ? 'night' : g;
 }
 function description(code) { var names={0:'Clear skies',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Freezing fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',56:'Freezing drizzle',57:'Freezing drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Freezing rain',71:'Light snow',73:'Snow',75:'Heavy snow',77:'Snow grains',80:'Rain showers',81:'Rain showers',82:'Heavy showers',85:'Snow showers',86:'Heavy snow showers',95:'Thunderstorm',96:'Thunderstorm with hail',99:'Thunderstorm with hail'};return names[code]||'Weather'; }
 function icon(g) { if(g==='night')return '<canvas id="conditionMoon" width="128" height="128" role="img" aria-label="Moon phase"></canvas>'; var p = g==='clear'?'<circle cx="32" cy="32" r="11"/><path d="M32 4v8m0 40v8M4 32h8m40 0h8M12 12l6 6m28 28 6 6M12 52l6-6m28-28 6-6"/>':g==='night'?'':'<path d="M17 43a12 12 0 1 1 0-24 16 16 0 0 1 31-1 12 12 0 0 1 0 25Z"/>'+(g==='rain'?'<path d="m22 49-4 9m17-9-4 9m17-9-4 9"/>':g==='snow'?'<path d="M22 50v10m-5-5h10m17-5v10m-5-5h10"/>':g==='storm'?'<path d="m34 43-8 11h9l-7 10"/>':''); return '<svg viewBox="0 0 64 64">'+p+'</svg>'; }
 function wakeInterface() {
  $('screen').classList.remove('ambient');clearTimeout(wakeInterface.timer);
  wakeInterface.timer=setTimeout(function(){if($('settings').classList.contains('hidden'))$('screen').classList.add('ambient');},12000);
 }
 function updateDaylight(when) {
  if(!data||!config.location)return;
  var l=config.location, sun=SunCalc.getPosition(when,l.latitude,l.longitude), before=SunCalc.getPosition(new Date(when.getTime()-600000),l.latitude,l.longitude);
  var twilight=sun.altitude>-9&&sun.altitude<12, cloudy=data.current.weather_code>=2;
  $('daylight').className=twilight?(sun.altitude>before.altitude?'dawn':'sunset'):!data.current.is_day?'night-tone':'';
  $('daylight').style.opacity=twilight?(cloudy?'.24':'.48'):'1';
 }
 function changeScene(reset) {
  var nextGroup = data ? classify(data.current.weather_code,data.current.is_day) : 'clear';
  if (reset && nextGroup===group) return;
  if(nextGroup!==group){group=nextGroup;sceneIndex=-1;}
  sceneIndex=(sceneIndex+1)%paths[group].length;
  var target=$(active?'sceneA':'sceneB'), old=$(active?'sceneB':'sceneA');
  var path='assets/'+paths[group][sceneIndex]+'.jpg';
  var img=new Image();img.onload=function(){target.style.backgroundImage='url("'+path+'")';target.classList.remove('visible');void target.offsetWidth;target.style.animation=config.motion===false?'none':'drift 100s linear both';target.style.animationPlayState=config.motion===false?'paused':'running';target.classList.add('visible');old.classList.remove('visible');old.style.animationPlayState='paused';active=1-active;};img.src=path;
  $('sceneName').textContent=sceneLabels[group];
  $('atmosphere').style.background=data&&!data.current.is_day&&group!=='night'?'rgba(3,10,29,.6)':group==='fog'?'rgba(203,218,218,.18)':group==='night'?'rgba(3,10,29,.08)':'transparent';
 }
 function temp(c) { return Math.round(config.units==='fahrenheit'?c*9/5+32:c)+'°'; }
 function clock() {
  var options={hour:'numeric',minute:'2-digit',hour12:!config.hour24};if(config.location&&config.location.timezone)options.timeZone=config.location.timezone;
  var now=new Date(), parts=new Intl.DateTimeFormat('en-US',options).formatToParts(now), time='', period='';
  parts.forEach(function(p){if(p.type==='dayPeriod')period=p.value;else if(p.type!=='literal'||p.value.indexOf(':')>=0)time+=p.value;});
  $('time').textContent=time.trim();$('period').textContent=period;
  var dateOpts={weekday:'long',month:'long',day:'numeric'};if(options.timeZone)dateOpts.timeZone=options.timeZone;
  $('date').textContent=now.toLocaleDateString('en-US',dateOpts);
  var minute=Math.floor(now.getTime()/60000);if(minute!==lastMoonMinute){lastMoonMinute=minute;WeatherMotion.setDate(now);updateDaylight(now);}
  if(data){var age=Math.floor((Date.now()-fetchedAt)/60000);$('freshness').textContent=(networkFailed?'Connection unavailable · last update ':age>=30?'Last update ': 'Updated ')+(age<1?'just now':age+' min ago')+' · Open-Meteo';}
 }
 function render() {
  if(!data)return;var c=data.current; $('location').textContent=config.location.name;
  $('temperature').textContent=temp(c.temperature_2m);$('condition').textContent=description(c.weather_code);
  $('weatherIcon').innerHTML=icon(classify(c.weather_code,c.is_day));
  $('highLow').textContent='H '+temp(data.daily.temperature_2m_max[0])+'   L '+temp(data.daily.temperature_2m_min[0]);
  $('feels').textContent='Feels like '+temp(c.apparent_temperature);$('humidity').textContent='Humidity '+Math.round(c.relative_humidity_2m)+'%';
  $('wind').textContent='Wind '+Math.round(c.wind_speed_10m*(config.units==='fahrenheit'?.621371:1))+(config.units==='fahrenheit'?' mph':' km/h');
  $('forecast').textContent='';var count=0,values=[];
  data.hourly.time.forEach(function(t,i){
   if(t*1000<Date.now()||count>=5)return;count++;values.push(data.hourly.temperature_2m[i]);
   var box=document.createElement('div');box.className='hour';
   var label=document.createElement('div');label.className='label';label.textContent=new Date(t*1000).toLocaleTimeString('en-US',{hour:'numeric',hour12:!config.hour24,timeZone:data.timezone});
   var glyph=document.createElement('div');glyph.className='hour-icon';glyph.setAttribute('aria-hidden','true');
   var code=data.hourly.weather_code?data.hourly.weather_code[i]:c.weather_code,day=data.hourly.is_day?data.hourly.is_day[i]:c.is_day,g=classify(code,day);
   glyph.innerHTML=g==='night'?'<svg viewBox="0 0 64 64"><path d="M44 10a24 24 0 1 0 10 35A25 25 0 0 1 44 10Z"/></svg>':icon(g);
   var value=document.createElement('div');value.className='temp';value.textContent=temp(data.hourly.temperature_2m[i]);
   var rain=document.createElement('div');rain.className='rain';rain.textContent=data.hourly.precipitation_probability[i]+'%';rain.setAttribute('aria-label',data.hourly.precipitation_probability[i]+'% precipitation probability');
   box.appendChild(label);box.appendChild(glyph);box.appendChild(value);box.appendChild(rain);$('forecast').appendChild(box);
  });
  if(values.length>1){
   var low=Math.min.apply(null,values),high=Math.max.apply(null,values),points=values.map(function(v,i){return (55+i*117.5)+','+(31-(v-low)/Math.max(4,high-low)*22);}).join(' ');
   var curve=document.createElementNS('http://www.w3.org/2000/svg','svg');curve.setAttribute('class','forecast-curve');curve.setAttribute('viewBox','0 0 580 40');curve.setAttribute('aria-hidden','true');
   var line=document.createElementNS('http://www.w3.org/2000/svg','polyline');line.setAttribute('points',points);curve.appendChild(line);$('forecast').appendChild(curve);
  }
  updateDaylight(new Date());
  WeatherMotion.update(c,config.location);changeScene(true);clock();
 }
 function refresh() {
  if(!config.location||busy)return;busy=true;
  var l=config.location,url='https://api.open-meteo.com/v1/forecast?latitude='+l.latitude+'&longitude='+l.longitude+'&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,cloud_cover&hourly=temperature_2m,precipitation_probability,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&timeformat=unixtime&forecast_days=2';
  request(url).then(function(d){if(config.location!==l){busy=false;refresh();return;}if(!d.current||!d.hourly||!d.daily)throw Error('Incomplete weather response');data=d;networkFailed=false;fetchedAt=Date.now();config.location.timezone=d.timezone;save();try{localStorage.setItem('weather-window-cache',JSON.stringify({data:d,time:fetchedAt,lat:l.latitude,lon:l.longitude}));}catch(e){}render();busy=false;},function(){busy=false;networkFailed=true;$('freshness').textContent=data?'Connection unavailable · showing last weather':'Weather unavailable · retrying in a few minutes';}).catch(function(){busy=false;});
 }
 function selectLocation(l) {config.location=l;data=null;$('temperature').textContent='—';$('condition').textContent='Updating weather';$('location').textContent=l.name;save();closeSettings();refresh();}
 function autoLocation() {$('settingsStatus').textContent='Finding approximate location…';$('auto').disabled=true;request('https://ipwho.is/').then(function(r){if(!r.success||typeof r.latitude!=='number')throw Error('Location unavailable');selectLocation({name:r.city+(r.region?', '+r.region:''),latitude:r.latitude,longitude:r.longitude,timezone:r.timezone&&r.timezone.id});$('auto').disabled=false;},function(){throw Error('Location unavailable');}).catch(function(){$('auto').disabled=false;openSettings();$('settingsStatus').textContent='Automatic location unavailable. Enter a city or ZIP code.';});}
 function openSettings() {wakeInterface();$('settings').classList.remove('hidden');$('units').textContent='Units: '+(config.units==='fahrenheit'?'Fahrenheit':'Celsius');$('format').textContent='Clock: '+(config.hour24?'24 hour':'12 hour');$('motion').textContent='Motion: '+(config.motion===false?'Off':'On');$('search').focus();}
 function closeSettings() {if(!config.location)return;wakeInterface();$('settings').classList.add('hidden');document.activeElement.blur();}
 function search() {var q=$('search').value.trim(),id=++searchId;$('results').textContent='';if(q.length<2)return;$('settingsStatus').textContent='Searching…';request('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=5&language=en&format=json').then(function(r){if(id!==searchId)return;$('results').textContent='';(r.results||[]).forEach(function(l){var b=document.createElement('button');b.textContent=l.name+', '+(l.admin1||l.country||'');b.onclick=function(){selectLocation({name:b.textContent,latitude:l.latitude,longitude:l.longitude,timezone:l.timezone});};$('results').appendChild(b);});$('settingsStatus').textContent=r.results&&r.results.length?'Choose your location below.':'No match. Try the nearest city.';},function(){if(id===searchId)$('settingsStatus').textContent='Search unavailable. Check your connection.';});}
 $('motion').onclick=function(){config.motion=config.motion===false;save();WeatherMotion.setEnabled(config.motion);Array.prototype.forEach.call(document.querySelectorAll('.scene'),function(scene){scene.style.animationPlayState=config.motion?'running':'paused';});$('motion').textContent='Motion: '+(config.motion?'On':'Off');};
 $('search').addEventListener('input',function(){clearTimeout(searchTimer);searchTimer=setTimeout(search,650);});$('auto').onclick=autoLocation;$('done').onclick=closeSettings;
 $('units').onclick=function(){config.units=config.units==='fahrenheit'?'celsius':'fahrenheit';save();render();openSettings();$('units').focus();};
 $('format').onclick=function(){config.hour24=!config.hour24;save();render();clock();openSettings();$('format').focus();};
 document.addEventListener('keydown',function(e){wakeInterface();var code=e.keyCode,modal=!$('settings').classList.contains('hidden');
  if(code===10009||code===27){e.preventDefault();if(modal)closeSettings();else if(window.tizen)tizen.application.getCurrentApplication().exit();return;}
  if(!modal){if(code===13){e.preventDefault();openSettings();}else if(code===39||code===37){e.preventDefault();changeScene(false);}return;}
  if(code===13&&document.activeElement===$('search')){e.preventDefault();search();return;}
  if([37,38,39,40].indexOf(code)>=0){if(document.activeElement===$('search')&&(code===37||code===39))return;e.preventDefault();var nodes=Array.prototype.slice.call($('settings').querySelectorAll('input,button:not([disabled])')), i=nodes.indexOf(document.activeElement), delta=(code===38||code===37)?-1:1;nodes[(i+delta+nodes.length)%nodes.length].focus();}
 });
 window.addEventListener('resize',resize);document.addEventListener('visibilitychange',function(){if(!document.hidden){clock();refresh();}});
 WeatherMotion.setEnabled(config.motion!==false);resize();changeScene(false);clock();setInterval(clock,1000);setInterval(function(){changeScene(false);},90000);setInterval(refresh,600000);wakeInterface();document.addEventListener('pointerdown',wakeInterface);
 try{if(window.webapis&&webapis.appcommon)webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF);}catch(e){}
 try{var cache=JSON.parse(localStorage.getItem('weather-window-cache'));if(cache&&config.location&&cache.lat===config.location.latitude&&cache.lon===config.location.longitude){data=cache.data;fetchedAt=cache.time;render();}}catch(e){}
 if(config.location)refresh();else {openSettings();autoLocation();}
 window.WeatherWindow={classify:classify,description:description,refresh:refresh,changeScene:changeScene,getState:function(){return {config:config,data:data,group:group};}};
}());
