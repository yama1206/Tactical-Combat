const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
const url=`http://127.0.0.1:${server.address().port}/index.html?net=local`;
for(const name of ['双翼大空戦','外洋環礁決戦']){
 console.log('checking',name);const context=await browser.newContext(),h=await context.newPage(),g=await context.newPage(),errors=[];
 for(const p of[h,g]){p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url,{waitUntil:'domcontentloaded'})}
 console.log('loaded');await h.evaluate(n=>{cfg.map=n;cfg.fog=false;cfg.funds=50000;netHost()},name);await h.waitForFunction(()=>net.state==='open');console.log('host open');
 const code=await h.evaluate(()=>net.code);await g.evaluate(c=>netJoin(c),code);
 await h.waitForFunction(()=>net.seats.some(s=>s.kind==='guest'));
 await g.waitForFunction(()=>net.state==='lobby');console.log('joined');
 await g.evaluate(()=>netSeat(1));await g.waitForFunction(()=>net.seat===1&&net.team===0);
 await h.evaluate(()=>{formPicks=curMap().front==='air'?[7,15,0]:[10,16,0];netReady()});
 await g.evaluate(()=>{formPicks=curMap().front==='air'?[7,ENGINEER]:[10,ENGINEER];netReady()});
 await g.waitForFunction(()=>running&&net.gotSnap&&selected);
 await g.waitForFunction(()=>units.filter(u=>u.team===0).length===5);
 for(const p of [h,g])assert(await p.evaluate(n=>{
  const split=units.filter(u=>u.team===0&&u.i===(curMap().front==='air'?7:10));
  return cfg.map===n&&SEATS[0]===2&&split.length===2&&dist(...split)>350&&units.some(u=>u.team===1)
 },name));
 await g.evaluate(()=>{
  const v=units.find(u=>u.team===0&&u.i===ENGINEER);
  chosen=[v];selected=v;issue('wall',{x:v.x+94,y:v.y});
 });
 for(const p of [h,g])await p.waitForFunction(()=>walls.length===1&&walls[0].team===0);
 await h.evaluate(()=>{chosen=[units.find(u=>u.team===0&&u.i===ENGINEER)];issue('wall',walls[0])});
 for(const p of [h,g])await p.waitForFunction(()=>!walls.length);
 assert.deepEqual(errors,[]);console.log('coop PASS',name);await context.close();
}
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
