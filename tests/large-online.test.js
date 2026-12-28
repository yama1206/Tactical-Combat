const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
const url=`http://127.0.0.1:${server.address().port}/index.html?net=local`;
for(const name of ['平原']){
 console.log('checking',name);const context=await browser.newContext(),h=await context.newPage(),g=await context.newPage(),errors=[];
 for(const p of[h,g]){p.setDefaultTimeout(25000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url,{waitUntil:'domcontentloaded'})}
 console.log('loaded');await h.evaluate(n=>{cfg.map=n;cfg.fog=false;Object.assign(cfg,{funds:500000,deploy:48,cap:108,events:false,shogunEffects:false});netHost()},name);await h.waitForFunction(()=>net.state==='open');console.log('host open');
 const code=await h.evaluate(()=>net.code);await g.evaluate(c=>netJoin(c),code);
 await h.waitForFunction(()=>net.seats.some(s=>s.kind==='guest'));
 await g.waitForFunction(()=>net.state==='lobby');console.log('joined');
 assert.deepEqual(await g.evaluate(()=>[cfg.funds,cfg.deploy,cfg.cap]),[500000,48,108]);
 for(const p of [h,g])await p.evaluate(()=>{formPicks=Array(48).fill(3);netReady()});
 await g.waitForFunction(()=>running&&net.gotSnap&&units.length===96);
 const ids=await h.evaluate(()=>{
  const u=units.find(u=>u.team===1),b=bases.find(b=>b.team===1&&b.type==='工場');
  u.x=u.px=b.x;u.y=u.py=b.y;u.order={k:'hold',x:b.x,y:b.y};clearDest(u);
  const r=resEntry(2,180);reserve[1].push(r);return [u.id,r.id]
 });
 await g.waitForFunction(([uid,rid])=>reserve[0].some(r=>r.id===rid)&&swapBase(unitMap.get(uid)),ids);
 await g.evaluate(([id])=>{selected=unitMap.get(id);mode='direct'},ids);
 await h.waitForFunction(([uid])=>PL.get(4)?.mode==='direct'&&PL.get(4).sel===uid,ids);
 await g.locator('#swapBtn').click();await g.locator('[data-swap-stock]').click();
 await g.waitForFunction(()=>selected?.i===2&&mode==='direct'&&reserve[0].some(r=>r.i===3));
 await h.waitForFunction(()=>unitMap.get(PL.get(4).sel)?.i===2);
 const state=await g.evaluate(()=>[selected.id,deployedCount(0),reserve[0].length,rosterCount(0)]);
 assert.deepEqual(state,await h.evaluate(()=>[PL.get(4).sel,deployedCount(1),reserve[1].length,rosterCount(1)]));
 assert.deepEqual(state.slice(1),[48,1,49]);
 assert.deepEqual(errors,[]);console.log('online swap PASS',state);await context.close();
}
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
