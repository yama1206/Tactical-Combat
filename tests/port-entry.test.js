// 艦船が港へ入れるか（v0.62.2）: node tests/port-entry.test.js（SHOT=出力先 で画像保存）
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
const url=`http://127.0.0.1:${server.address().port}/index.html?net=local`,errors=[];
const open=async o=>{const p=await browser.newPage(o);p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForTimeout(800);
 await p.evaluate(()=>{cfg.fog=false;window.step=s=>{for(let k=0;k<s*30&&running;k++)update(1/30)};
  window.setup=(map,k,ids)=>{cfg.map=map;start(true,[0]);money=[1e6,1e6,0,0];order='自由行動';mode='command';selected=null;bases[k].team=0;const D=dockPt(bases[k]),B=bases[k],a=Math.atan2(D.y-B.y,D.x-B.x);units=[];unitMap=new Map();
   for(const t of[0,1]){const g=spawn(0,t,t?W-60:60,H-60);g.order={k:'hold',x:g.x,y:g.y}}
   return chosen=ids.map((i,n)=>{const q=seaNear({x:D.x+Math.cos(a)*300-Math.sin(a)*(n-1.5)*60,y:D.y+Math.sin(a)*300+Math.cos(a)*(n-1.5)*60}),u=spawn(i,0,q.x,q.y);u.retreatAt=0;u.hp=T[i][2]*.5;return u})}});return p};
// 全海戦マップ・全部の港：どの命令でも桟橋の範囲（修理・交代できる所）に入る
const sim=async()=>{const p=await open({viewport:{width:1280,height:800}});const R=await p.evaluate(()=>{const bad=[];let n=0;
 for(const map of Object.keys(MAPS).filter(m=>MAPS[m].sea)){cfg.map=map;start(true,[0]);const ports=bases.map((b,k)=>b.type==='港'?k:-1).filter(k=>k>=0);
  for(const k of ports)for(const o of['move','defend','attack','capture','tap','rally']){const L=setup(map,k,[10,11,12,17]),B=bases[k];
   if(o==='tap')commandTap({x:B.x,y:B.y},false,false);else if(o==='rally'){B.rally={x:B.x+10,y:B.y};B.after='rally';for(const u of L)applyAfter(u,B,k)}else issueCore(o,{x:B.x+8,y:B.y-5});
   step(26);const h=L.map(u=>u.hp);step(1);L.forEach((u,i)=>{n++;const d=dist(u,dockPt(B)),full=u.hp>=T[u.i][2];if(d>=DOCK_R||swapBase(u)!==B||!full&&u.hp<=h[i]||terrainDamageMultiplier(u)>=1)bad.push([map,k,o,T[u.i][0],Math.round(d)].join(' '))})}}
 return{n,bad}});console.log('checked',R.n);assert.deepEqual(R.bad,[]);await p.close()};
// スマホ：選んだ艦船で港の絵をタップする
const phone=async vp=>{const p=await open({viewport:vp,hasTouch:true,isMobile:true});await p.evaluate(()=>{const k=bases.findIndex(b=>b.type==='港');cfg.map='海岸線の攻防';start(true,[0]);window.K=bases.findIndex(b=>b.type==='港'&&b.team===0);window.L4=setup('海岸線の攻防',K,[10,11,12,17]);device='touch';cmdView={x:bases[K].x,y:bases[K].y,zoom:1.6};refreshCmdbar()});await p.waitForTimeout(400);
 const s=await p.evaluate(()=>{const B=bases[K];let best=null,bd=1e9;for(let y=0;y<innerHeight;y+=4)for(let x=0;x<innerWidth;x+=4){const w=worldAt(x,y),d=dist(w,B);if(d<bd){bd=d;best=[x,y]}}return best});
 await p.touchscreen.tap(...s);await p.waitForTimeout(200);const orders=await p.evaluate(()=>L4.map(u=>u.order.k));assert.deepEqual(orders,['move','move','move','move']);
 await p.evaluate(()=>step(26));await p.waitForTimeout(300);if(SHOT)await p.screenshot({path:`${SHOT}/port-${vp.width}.png`});assert(await p.evaluate(()=>L4.every(u=>dist(u,dockPt(bases[K]))<DOCK_R)));await p.close()};
await Promise.all([sim(),phone({width:390,height:844}),phone({width:844,height:390})]);assert.deepEqual(errors,[]);console.log('port-entry OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
