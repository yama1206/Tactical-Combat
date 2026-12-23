// 超広域マップ（v0.49.0）: node tests/huge-maps.test.js （SHOT=保存先 で画面も撮る）
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT,NAMES=['果てなき大草原','大河と天嶮','二つの大海'];
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{const url=`http://127.0.0.1:${server.address().port}/index.html`,errors=[];
const open=async(w,h,touch)=>{const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:!!touch});p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>BGART_NEED.every(([k,n])=>BGART[k][n]));return p};
await Promise.all(NAMES.map(async(name,ni)=>{const page=await open(1280,800);
 const R=await page.evaluate(name=>{const out={};cfg.map=name;cfg.difficulty='中級';cfg.deploy=8;cfg.fog=false;start(false,[3,0,0,0]);paused=true;out.size=[W,H];
  let t=performance.now();buildNav();out.navMs=Math.round(performance.now()-t);
  // 拠点は左右対称・同数で、どの拠点へも車両で行ける
  const B=baseLayout(name);out.fair=B.every(([x,y,t,k])=>B.some(([a,b,c,d])=>Math.abs(a-(W-x))<1&&Math.abs(b-y)<1&&d===k&&c===(t<0?t:1-t)));
  out.dry=B.every(([x,y,,k])=>terrainSpeed(1,x,y)>0);t=performance.now();out.reach=B.every(b=>findPath(1,320,H/2-220,b[0],b[1])?.length);out.pathMs=Math.round((performance.now()-t)/B.length);
  out.dock=B.filter(b=>b[3]==='港').every(([x,y])=>{const d=dockPt({x,y});return Math.hypot(d.x-x,d.y-y)<=130});
  // 山が道路をふさがない
  out.roads=curMap().roads.every(({p})=>p.slice(1).every((b,i)=>{const a=p[i];for(let k=0;k<=60;k++)if(terrainSpeed(1,a[0]+(b[0]-a[0])*k/60,a[1]+(b[1]-a[1])*k/60)<=0)return false;return true}));
  out.obst=terrain.length;out.obstFair=terrain.every(o=>terrain.some(q=>Math.abs(q.x-(W-o.x))<1&&q.y===o.y));
  // 上下の広さいっぱいに森が散っている
  out.spread=[0,1,2].every(k=>terrain.some(o=>o.y>H*k/3&&o.y<H*(k+1)/3));return out},name);
 // 最大240秒：CPU軍（赤）が前進して拠点を取る。青は生産をしない最初の部隊だけ
 const S=await page.evaluate(()=>{const own=bases.map(b=>b.team);let ms=0,mx=0,far=[0,0];const n0=[0,1].map(t=>own.filter(o=>o===t).length);for(let k=0;k<240*20&&running;k++){const a=performance.now();update(1/20);const d=performance.now()-a;ms+=d;mx=Math.max(mx,d);if(k%40===0)for(const u of units)far[u.team]=Math.max(far[u.team],u.team?1-u.x/W:u.x/W)}
  return{t:Math.round(elapsed),avgMs:+(ms/4800).toFixed(2),maxMs:Math.round(mx),far:far.map(v=>+v.toFixed(2)),n0,n1:[0,1].map(t=>bases.filter(b=>b.team===t).length),bad:units.filter(u=>!(u.x>=0&&u.x<=W&&u.y>=0&&u.y<=H)).length}});
 console.log(name,JSON.stringify(R),JSON.stringify(S));
 for(const k of['fair','dry','reach','dock','roads','obstFair','spread'])assert(R[k],name+' '+k);
 assert(S.n1[1]>S.n0[1],name+' capture');assert(S.far[1]>.4,name+' advance');assert.equal(S.bad,0);await page.close();
 // 表示：近づくと等倍の区画で描き、全体表示では下地1枚に戻る。拡大すると部隊が見える大きさになる
 for(const[n,w,h]of[['pc',1280,800],['tate',390,844],['yoko',844,390]]){const p=await open(w,h,n!=='pc');
  await p.evaluate(name=>{cfg.map=name;cfg.fog=false;start(false,[3,0,0,0]);paused=true;hide();mode='direct';selected=units.find(u=>u.team===0);if(selected){selected.x=W*.4;selected.y=H*.33}layoutUI()},name);await p.waitForTimeout(900);
  const D=await p.evaluate(()=>({n:chunks.size,fresh:[...chunks.values()].every(o=>o.ver===chunkVer),z:cam.z}));assert(D.n>0&&D.n<=20&&D.fresh,name+n+JSON.stringify(D));if(SHOT)await p.screenshot({path:path.join(SHOT,`huge-${ni}-${n}-direct.png`)});
  const Z=await p.evaluate(()=>{mode='command';cmdView.zoom=1;draw();const fit=cam.z,L=[W*fit<=innerWidth+1&&H*fit*tiltOf()<=innerHeight+1];cycleZoom();cycleZoom();draw();L.push(cam.z>=innerWidth/3000*2.9||cam.z>=innerHeight/(2000*tiltOf())*2);cycleZoom();L.push(cmdView.zoom===1);refreshCmdbar();drawMini();return L});assert.deepEqual(Z,[true,true,true],name+n);
  if(SHOT){await p.waitForTimeout(300);await p.screenshot({path:path.join(SHOT,`huge-${ni}-${n}-cmd.png`)})}
  if(SHOT&&n==='pc'){const d=await p.evaluate(()=>mapShot(cfg.map));fs.writeFileSync(path.join(SHOT,`huge-${ni}-map.jpg`),Buffer.from(d.split(',')[1],'base64'))}await p.close()}}));
// 別のマップへ替えても前の区画が残らず、従来の大きさのマップでは区画を使わない
{const p=await open(844,390,true),r=await p.evaluate(()=>{const go=n=>{cfg.map=n;start(false,[3]);paused=true;mode='direct';selected=units[0];for(let k=0;k<CHUNK_MAX;k++)draw();return[...chunks.values()].filter(o=>!o.old).length};const a=go('大河と天嶮'),v=chunkVer,b=go('平原');return{a,b:chunks.size&&[...chunks.values()].some(o=>o.ver>v)}});assert(r.a>0);assert(!r.b,'plain uses chunks');}
assert.deepEqual(errors,[]);console.log('OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
