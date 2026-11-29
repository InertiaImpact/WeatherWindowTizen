const http=require('http'),fs=require('fs');
const local=fs.existsSync('.local/device.json')?JSON.parse(fs.readFileSync('.local/device.json','utf8')):{};
const host=process.argv[2]||process.env.WEATHER_TV_IP||local.tv;
if(!host)throw Error('Pass a TV address or set WEATHER_TV_IP.');
const request=http.get({host,port:8001,path:'/api/v2/applications/WthrWindow.Weather',agent:false,headers:{Connection:'close'},timeout:5000},response=>{
 let body='';response.on('data',chunk=>body+=chunk);response.on('end',()=>{try{const state=JSON.parse(body);fs.mkdirSync('.local/reports',{recursive:true});fs.writeFileSync('.local/reports/weather-app-state.json',JSON.stringify(state,null,2));console.log(JSON.stringify(state,null,2));}catch(error){console.error('App state unavailable: '+error.message);process.exitCode=1;}});
});request.on('timeout',()=>request.destroy(Error('App state request timed out')));request.on('error',error=>{console.error(error.message);process.exitCode=1;});
