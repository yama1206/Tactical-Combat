const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
const url=`http://127.0.0.1:${server.address().port}/index.html?net=local`;
for(const name of ['三叉の大平原','双河の大橋','環状都市','山峡の三関門','大森林の補給線','国境大戦線','果てなき大草原','大河と天嶮','二つの大海','双翼大空戦','外洋環礁決戦']){
 console.log('checking',name);const context=await browser.newContext(),h=await context.newPage(),g=await context.newPage(),errors=[];
 for(const p of[h,g]){p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url,{waitUntil:'domcontentloaded'})}
 console.log('loaded');await h.evaluate(n=>{cfg.map=n;cfg.fog=false;cfg.funds=50000;netHost()},name);await h.waitForFunction(()=>net.state==='open');console.log('host open');
 const code=await h.evaluate(()=>net.code);await g.evaluate(c=>netJoin(c),code);
 await h.waitForFunction(()=>net.seats.some(s=>s.kind==='guest'));
 await g.waitForFunction(()=>net.state==='lobby');console.log('joined');
 await h.evaluate(()=>{formPicks=[3,0];netReady()});await g.evaluate(()=>{formPicks=[3,0];netReady()});
 await g.waitForFunction(()=>running&&net.gotSnap&&selected);
 const host=await h.evaluate(()=>({size:[W,H],bases:bases.map(b=>[b.x,b.y,b.team,b.type]),mode}));
 const guest=await g.evaluate(()=>({size:[W,H],bases:bases.map(b=>[b.x,b.y,b.team,b.type]),mode}));
 assert.deepEqual(guest.size,host.size);assert.equal(host.mode,'command');assert.equal(guest.mode,'command');
 assert.deepEqual(guest.bases,host.bases.map(([x,y,t,ty])=>[x,y,t<0?t:1-t,ty]));
 const captured=await h.evaluate(()=>{const k=bases.findIndex(b=>b.team<0&&b.type==='工場');bases[k].team=1;return k});
 await g.waitForFunction(k=>bases[k].team===0,captured);
 await g.evaluate(()=>{cycle();keys.a=true});await h.waitForFunction(()=>[...PL.values()].some(p=>p.mode==='direct'));
 const before=await g.evaluate(()=>[selected.x,selected.y]);await g.waitForTimeout(500);await g.evaluate(()=>{keys.a=false});
 const after=await g.evaluate(()=>[selected.x,selected.y]);assert(Math.hypot(after[0]-before[0],after[1]-before[1])>5);
 assert.deepEqual(errors,[]);console.log('online wide map PASS',name);await context.close();
}
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
