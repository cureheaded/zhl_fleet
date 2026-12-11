const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let handler,reads=0;const files=new Map();
const server={address:()=>({port:8766}),on(){},listen(port,host,fn){assert.equal(port,8766);fn();}};
const context={__dirname:__dirname,console:{log(){}},require(name){
 if(name==='node:http')return {createServer(fn){handler=fn;return server;}};
 if(name==='node:fs')return {mkdirSync(){},existsSync:p=>files.has(p),readFileSync:p=>files.get(p),writeFileSync:(p,value)=>files.set(p,value)};
 if(name==='node:child_process')return {spawn(){},execFile(){reads++;throw new Error('Outlook mag hier niet worden uitgelezen');}};
 return require(name);
}};
vm.runInNewContext(fs.readFileSync(__dirname+'/server.cjs','utf8'),context);
async function request(url,method='GET',body,origin='http://127.0.0.1:8766'){
 let status,result;const req={url,method,headers:{host:'127.0.0.1:8766',origin},async *[Symbol.asyncIterator](){if(body)yield JSON.stringify(body);}};
 await handler(req,{writeHead(code){status=code;},end(value){result=JSON.parse(value);}});return {status,result};
}
(async()=>{
 assert.equal(reads,0);
 assert.equal((await request('/api/settings')).result,null);
 const settings={vehicles:[{name:'Kangoo Wit 1-SYS-551',note:'Mobiel Team'}]};
 assert.equal((await request('/api/settings','POST',settings)).status,200);
 assert.deepEqual((await request('/api/settings')).result,settings);
 assert.equal((await request('/api/settings','POST',{vehicles:[]})).status,400);
 assert.equal((await request('/api/settings','POST',settings,'https://example.com')).status,403);
 assert.equal(reads,0);
 console.log('OK: geen Outlook-uitlezing bij opstart, instellingen en teamnota bewaren, validatie en oorsprongcontrole.');
})().catch(e=>{console.error(e);process.exitCode=1;});
