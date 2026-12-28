// マップと地形の自動テスト（Playwright + Chromium）: node tests/maps.test.js
// 全マップで：地形判定（水・橋・浅瀬・山）、車両の経路が全拠点へつながるか、散在物が地形や拠点に重ならないか、
// CPU同士（両軍とも自由行動）で120秒戦わせて車両が水や山に入らず、長く立ち往生しないかを確認する。
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
(async()=>{
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push('CONSOLE '+m.text())});
await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));await pg.waitForTimeout(300);
const R=await pg.evaluate(()=>{const out={};
 for(const name of MAP_NAMES){cfg.map=name;start(false,[3,3,1,0]);paused=true;mode='command';buildNav();const r={};
  // 地形の通行
  r.basesPassable=bases.every(b=>terrainSpeed(1,b.x,b.y)>0);
  // 車両の経路：両軍の工場の出口から全拠点へ（離島戦の本島外は ocean-maps で別途検証）
  const ends=bases.map(b=>({x:b.x,y:b.y}));let miss=[];for(const t of[0,1]){const f=bases[t*3+1],s=exitPoint(f,3,t)||{x:f.x,y:f.y};for(const e of (curMap().islands?ends.slice(t*3,t*3+3):ends)){const p=findPath(1,s.x,s.y,e.x,e.y);if(!p){miss.push(t+'>'+e.x+','+e.y);continue}let a=s,bad=false;for(const q of p){for(let k=0;k<=10;k++){const x=a.x+(q.x-a.x)*k/10,y=a.y+(q.y-a.y)*k/10;if(terrainSpeed(1,x,y)===0)bad=true}a=q}if(bad)r.pathCornerCut=(r.pathCornerCut||0)+1}}r.vehPaths=miss.join()||'ok';
  r.objClear=terrain.every(o=>groundAt(o.x,o.y)===0||MAPS[name].legacy)&&terrain.every(o=>bases.every(b=>dist(b,o)>o.r+40));r.objs=terrain.length;
  // CPU同士の戦闘
  let wet=0,stuck=0,lastPos=new Map(),maxStuck=0;const sim=sec=>{for(let k=0;k<sec*30&&running;k++){update(1/30);if(k%30===0){for(const u of units){if(T[u.i][8]!==1)continue;if(terrainSpeed(1,u.x,u.y)===0)wet++;const lp=lastPos.get(u.id);if(u.dest&&lp&&Math.hypot(lp.x-u.x,lp.y-u.y)<3){lp.n++;maxStuck=Math.max(maxStuck,lp.n)}else lastPos.set(u.id,{x:u.x,y:u.y,n:0})}}}};
  units.filter(u=>u.team===0).forEach(u=>u.order={k:'free'});sim(120);
  r.vehInWater=wet;r.maxStuckSec=maxStuck;r.captured=bases.filter(b=>b.type==='都市'&&b.team>=0).length;
  // 描画（地図・ミニマップ・サムネイル）で例外が出ない
  mapDirty=miniDirty=true;buildMapLayer();r.thumb=mapThumb(name).length>1000;
  out[name]=r}
 // 地形の種類（新マップ）
 cfg.map='中州';out.types=[groundAt(745,300),groundAt(760,550),groundAt(750,180),groundAt(500,300)].join();
 cfg.map='峠';out.mount=[groundAt(900,330),terrainSpeed(0,900,330),terrainSpeed(1,900,330),groundAt(900,550)].join();
 cfg.map='河川';out.legacyRiver=[isRiver(900,200),isBridge(900,550),isRiver(840,200)].join();
 // 編成画面のマップ選択
 running=false;matchSetup('free');out.pickShown=panel.textContent.includes('マップ')&&panel.querySelectorAll('[onclick^="pickMap"]').length===MAP_NAMES.length;pickMap('湖沼');out.picked=cfg.map==='湖沼'&&panel.textContent.includes('湖沼');
 return out});
console.log(JSON.stringify(R,null,1));console.log('errors',errs.length?errs:'none');
let ok=!errs.length&&R.types==='2,3,4,0'&&R.mount==='5,0.5,0,1'&&R.legacyRiver==='true,true,false'&&R.pickShown&&R.picked;
for(const n in R){const r=R[n];if(typeof r!=='object')continue;if(!(r.basesPassable&&r.vehPaths==='ok'&&r.objClear&&r.vehInWater===0&&r.maxStuckSec<15&&r.thumb)){ok=false;console.log('FAIL',n)}}
// オンライン：ホストがロビーでマップを変えると参加者にも伝わり、開始後の地形も同じになる（?net=local）
const root=path.resolve(__dirname,'..'),srv=http.createServer((q,r)=>{fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(d)})});
await new Promise(r=>srv.listen(0,r));const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`,ctx=await b.newContext(),H=await ctx.newPage(),G=await ctx.newPage();for(const p of[H,G]){p.on('pageerror',e=>errs.push('NET '+e.message));await p.goto(url);await p.waitForTimeout(300)}
const flow=await H.evaluate(()=>{const r=[];menu();panel.querySelector('[onclick="matchSetup(\'free\')"]').click();r.push(uiScreen);setupNext();setupNext();setupNext();r.push(uiScreen);onlineMenu();panel.querySelector('[onclick="matchSetup(\'host\')"]').click();r.push(uiScreen);settings();r.push(!panel.textContent.includes('初期資金'));return r.join()});console.log('flow',flow);ok=ok&&flow==='試合の設定,編成,試合の設定,true';
await H.evaluate(()=>{cfg.map='河川';matchSetup('host');setupNext();setupNext();setupNext()});await H.waitForTimeout(200);const code=await H.evaluate(()=>net.code);await G.evaluate(c=>netJoin(c),code);await G.waitForTimeout(600);
const guestNoPick=await G.evaluate(()=>panel.querySelectorAll('[onclick^="pickMap"],[onclick^="matchSetup"]').length===0&&panel.textContent.includes('ホストが決めます'));
await H.evaluate(()=>{matchSetup('lobby');pickMap('峠');setupNext();setupNext();setOpt('funds',20000);setupNext()});await G.waitForTimeout(400);const guestSees=await G.evaluate(()=>cfg.map==='峠'&&cfg.funds===20000&&panel.textContent.includes('峠'))&&await H.evaluate(()=>uiScreen==='編成');
await H.evaluate(()=>{formPicks=[3,0];netReady()});await G.evaluate(()=>{formPicks=[3,0];netReady()});await G.waitForTimeout(1200);
const same=await G.evaluate(()=>running&&cfg.map==='峠'&&terrainSpeed(1,900,330)===0)&&await H.evaluate(()=>running&&cfg.map==='峠');
console.log('online',{guestNoPick,guestSees,same});ok=ok&&guestNoPick&&guestSees&&same&&!errs.length;srv.close();
console.log(ok?'ALL OK':'SOME FAILED');await b.close();process.exit(ok?0:1)})();
