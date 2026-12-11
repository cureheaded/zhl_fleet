const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{execFile,spawn}=require('node:child_process');
const root=__dirname,out=path.join(root,'wagenagenda-export'),settingsFile=path.join(root,'fleet-settings.json');
fs.mkdirSync(out,{recursive:true});
const readSettings=()=>fs.existsSync(settingsFile)?JSON.parse(fs.readFileSync(settingsFile,'utf8')):null;
let busy=false;
function exportOutlook(args){return new Promise((resolve,reject)=>execFile('powershell.exe',['-NoProfile','-STA','-ExecutionPolicy','Bypass','-File',path.join(root,'export_wagenagendas.ps1'),...args],{timeout:600000,maxBuffer:4*1024*1024},(err,stdout,stderr)=>err?reject(new Error(stderr||stdout||err.message)):resolve()));}
const server=http.createServer(async(req,res)=>{
 const reply=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
 try{
  if(req.headers.host!==`127.0.0.1:${server.address().port}`)return reply(403,{error:'Ongeldige host.'});
  if(req.method==='POST' && req.headers.origin!==`http://${req.headers.host}`)return reply(403,{error:'Ongeldige oorsprong.'});
  if(req.url==='/api/settings'&&req.method==='GET')return reply(200,readSettings());
  if(req.url==='/api/settings'&&req.method==='POST'){
   let body='';for await(const chunk of req){body+=chunk;if(body.length>100000)return reply(413,{error:'Te veel instellingen.'});}
   const value=JSON.parse(body);
   if(!Array.isArray(value.vehicles)||!value.vehicles.length||value.vehicles.some(v=>typeof v.name!=='string'||!v.name.trim()||typeof v.note!=='string')||new Set(value.vehicles.map(v=>v.name)).size!==value.vehicles.length)return reply(400,{error:'Voeg minstens één wagen met een unieke agendanaam toe.'});
   fs.writeFileSync(settingsFile,JSON.stringify(value,null,2));return reply(200,value);
  }
  if(['/api/discover','/api/reload'].includes(req.url)&&req.method==='POST'){
   if(busy)return reply(409,{error:'Outlook wordt al uitgelezen.'});busy=true;
   try{
    if(req.url==='/api/discover'){await exportOutlook(['-DiscoverOnly']);return reply(200,JSON.parse(fs.readFileSync(path.join(out,'calendars.json'),'utf8')));}
    await exportOutlook(['-Instellingen',settingsFile]);return reply(200,{ok:true});
   }finally{busy=false;}
  }
  const files={'/':path.join(root,'fleet-dashboard.html'),'/data.js':path.join(out,'data.js'),'/moment-dashboard.js':path.join(root,'moment-dashboard.js'),'/fleet-charts.js':path.join(root,'fleet-charts.js')};
  if(req.method!=='GET'||!files[req.url])return reply(404,{error:'Niet gevonden.'});
  res.writeHead(200,{'Content-Type':req.url==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
  res.end(fs.existsSync(files[req.url])?fs.readFileSync(files[req.url]):'window.FLEET_DATA=null;');
 }catch(e){reply(500,{error:e.message});}
});
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Poort 8766 is al in gebruik. Sluit het vorige Wagenbezetting-commandovenster en start opnieuw.':error.message);process.exitCode=1;});
server.listen(8766,'127.0.0.1',()=>{
 const url=`http://127.0.0.1:${server.address().port}`;
 console.log(`Wagenbezetting: ${url}\nGeen agenda's uitgelezen bij opstart. Laat dit venster open.`);
 spawn('powershell.exe',['-NoProfile','-Command',`Start-Process '${url}'`],{windowsHide:true});
});
