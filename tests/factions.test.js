// 最大4陣営の自動テスト（Playwright + Chromium）: node tests/factions.test.js（SHOT=出力先 で画像保存）
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.png')?'image/png':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`,b=await chromium.launch(),errs=[];
const open=async(ctx,n)=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+' '+e.message));await p.goto(url);await p.waitForTimeout(300);return p};
try{
// 1. 設定画面：陣営の数・対応マップ・将軍4人。PCとスマホ縦横ではみ出さない
for(const[w,h]of[[1280,800],[390,844],[844,390]]){const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:w<1000}),p=await open(ctx,'setup');
 await p.evaluate(()=>matchSetup('free'));await p.locator('.teamPick button',{hasText:'4'}).click();
 const s=await p.evaluate(()=>({n:mapTeams(),sides:mapSides(cfg.map),cards:[...document.querySelectorAll('.mapCard span')].map(e=>e.textContent),fit:document.documentElement.scrollWidth<=innerWidth,btn:Math.min(...[...document.querySelectorAll('.teamPick button')].map(e=>e.getBoundingClientRect().height))}));
 assert.deepEqual([s.n,s.sides,s.cards.length,s.fit],[4,4,3,true]);assert(s.btn>=44);await p.waitForTimeout(1200);await p.evaluate(()=>renderSetup());if(SHOT)await p.screenshot({path:`${SHOT}/setup-map-${w}.png`});
 await p.evaluate(()=>setupGo(1));assert.equal(await p.locator('.sgSides button').count(),4);await p.locator('.sgSides button').nth(3).click();await p.evaluate(()=>setOpt('shogun4','nekketsu'));
 assert(await p.evaluate(()=>cfg.shogun4==='nekketsu'&&document.documentElement.scrollWidth<=innerWidth));if(SHOT)await p.screenshot({path:`${SHOT}/setup-sg-${w}.png`});
 await p.evaluate(()=>{setupGo(2);formation(false);formPicks=[3,0];start(false,formPicks)});await p.waitForTimeout(1500);
 const g=await p.evaluate(()=>({NT,teams:[...new Set(units.map(u=>u.team))].sort().join(),faces:document.querySelectorAll('#sgFace .fc').length,right:document.getElementById('sgFace').getBoundingClientRect().right<=innerWidth,sg:shog[3].id,fit:document.documentElement.scrollWidth<=innerWidth}));
 assert.deepEqual(g,{NT:4,teams:'0,1,2,3',faces:4,right:true,sg:'nekketsu',fit:true});if(SHOT)await p.screenshot({path:`${SHOT}/battle-${w}.png`});
 // 2陣営へ戻すと従来どおり
 await p.evaluate(()=>{running=false;setOpt('teams',2);cfg.map='河川';start(false,[0])});assert.deepEqual(await p.evaluate(()=>[NT,shog.length,money.length,[...new Set(units.map(u=>u.team))].join()]),[2,2,2,'0,1']);await ctx.close()}
// 2. 全4陣営マップ：開始位置・経路・3陣営の空き・自動戦闘で脱落と順位が出る
{const ctx=await b.newContext({viewport:{width:1100,height:700}}),p=await open(ctx,'solo');await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
 for(const map of await p.evaluate(()=>MAP_NAMES.filter(n=>mapSides(n)===4))){
  const r=await p.evaluate(map=>{Object.assign(cfg,{map,teams:4,deploy:16,cap:20,funds:1e6,fog:false});start(false,Array(16).fill(3),null,TMS(4).map(t=>({team:t,picks:Array(16).fill(t%2?0:3)})));paused=true;
   const place=units.every(u=>u.x>0&&u.x<W&&u.y>0&&u.y<H&&terrainSpeed(cls(u),u.x,u.y)>0),apart=units.every((u,i)=>units.slice(i+1).every(v=>dist(u,v)>=u.r+v.r));
   const paths=[1,4,7,10].every(k=>bases.every(b=>findPath(1,bases[k].x,bases[k].y,b.x,b.y)?.length)),face=units.every(u=>Math.cos(u.a)*(W/2-u.x)>0),n=units.length,ports=bases.filter(b=>b.type==='港').every(b=>seaExit(b,12));
   const t0=performance.now();for(let k=0;k<300;k++)update(1/30);const ms=(performance.now()-t0)/300;return{place,apart,paths,face,n,ports,ms}},map);
  console.log(map,'1回の更新',r.ms.toFixed(2)+'ms');assert(r.place&&r.apart&&r.paths&&r.face&&r.ports&&r.n===64,map+JSON.stringify(r));assert(r.ms<16,map+' slow')}
 assert.deepEqual(await p.evaluate(()=>{Object.assign(cfg,{map:'四つ巴の平原',teams:3,deploy:8,funds:10000});start(false,[0]);return[NT,bases.slice(9,12).map(b=>b.team).join(),units.some(u=>u.team===3)]}),[3,'-1,-1,-1',false]);
 // 司令部占領→脱落→順位→勝利
 const k=await p.evaluate(()=>{cfg.teams=4;start(false,[0,0]);const cap=(t,by)=>{const hq=bases.find(b=>b.home===t&&b.type==='司令部');units=units.filter(u=>u.team!==t||dist(u,hq)>200);spawn(0,by,hq.x,hq.y);hq.by=by;hq.p=19.99;update(1/30);update(1/30);return[OUT[t],PLACE[t],hq.team,units.some(u=>u.team===t),bases.some(b=>b.team===t),running]};
  const a=cap(3,2),hq3=bases.find(b=>b.home===3&&b.type==='司令部');hq3.by=0;units=units.filter(u=>dist(u,hq3)>60);spawn(0,0,hq3.x,hq3.y);hq3.p=19.99;update(1/30);const keep=!OUT[2]&&hq3.team===0;const c=cap(2,0),d=cap(1,0);return{a,keep,c,d,rank:PLACE.join(),win:WINNER,txt:panel.textContent}});
 assert.deepEqual(k.a,[true,4,2,false,false,true]);assert(k.keep);assert.deepEqual(k.c,[true,3,0,false,false,true]);assert.equal(k.rank,'1,2,3,4');assert.equal(k.win,0);assert(k.txt.includes('VICTORY')&&k.txt.includes('1位')&&k.txt.includes('黄軍（4位）'));
 // 自分が脱落したらその場で終了
 const l=await p.evaluate(()=>{start(false,[0]);units=units.filter(u=>u.team!==0);incoming=[];queue=[];reserve[0]=[];money[0]=0;update(1/30);update(1/30);return[running,PLACE[0],panel.textContent.includes('DEFEAT'),panel.textContent.includes('4位')]});assert.deepEqual(l,[false,4,true,true]);
 // CPU同士（自軍も自動）を長く回す：ねらいが1か所に集中せず、決着がつく
 for(const map of ['四つ巴の平原','十字の大河','四海の湾']){const r=await p.evaluate(map=>{Object.assign(cfg,{map,teams:4,deploy:8,funds:10000,income:1000,difficulty:'上級'});start(false,[3,0,0,0]);money[0]=2e5;for(const b of bases)if(b.team===0&&isFac(b))b.auto=true;mode='command';selected=null;const seenR=new Set(),t0=performance.now();let caps=0;while(running&&elapsed<1500){update(1/20);for(const b of bases)if(b.team===0&&isFac(b))b.auto=true;seenR.add(rival.join());}return{over:!running,t:Math.round(elapsed),rank:PLACE.join(),out:OUT.filter(Boolean).length,riv:seenR.size,bases:bases.map(b=>b.team).join(),ms:Math.round(performance.now()-t0)}},map);console.log(map,JSON.stringify(r));assert(r.over||r.out)}
 await ctx.close()}
// 3. オンライン4陣営：4タブが別々の陣営に入り、同期・操作・脱落後の観戦・順位が合う
{const ctx=await b.newContext({viewport:{width:1000,height:700}}),H=await open(ctx,'host'),G=[await open(ctx,'g1'),await open(ctx,'g2'),await open(ctx,'g3')],wait=ms=>H.waitForTimeout(ms);
 await H.evaluate(()=>{Object.assign(cfg,{teams:2,map:'河川',fog:true,name:'ホスト'});netHost()});await wait(300);const code=await H.evaluate(()=>net.code);for(const g of G){await g.evaluate(c=>netJoin(c),code);await wait(400)}
 await H.evaluate(()=>{matchSetup('lobby',0);setOpt('teams',4);renderFormation()});await wait(500);
 assert.deepEqual(await Promise.all([H,...G].map(p=>p.evaluate(()=>net.team).then(String))).then(a=>a.sort()),['0','1','2','3']);
 assert(await G[0].evaluate(()=>panel.textContent.includes('緑軍')&&panel.textContent.includes('黄軍')&&document.documentElement.scrollWidth<=innerWidth));if(SHOT)await H.screenshot({path:`${SHOT}/lobby.png`});
 for(const p of[H,...G])await p.evaluate(()=>{formPicks=[3,0,0];netReady()});await wait(1200);
 for(const g of G){const s=await g.evaluate(()=>[running,NT,net.team,units.filter(u=>u.team===0).length,tc(0).name,TEAM[net.team].name,bases.filter(b=>b.team===0).length]);assert.equal(s[0],true);assert.equal(s[1],4);assert(s[3]>=3);assert.equal(s[4],s[5]);assert.equal(s[6],3);
  // 夜モード：見えない敵は届かない
  assert.equal(await g.evaluate(()=>units.filter(u=>u.team!==0).length),await H.evaluate(t=>units.filter(u=>u.team!==t&&visTo(t,u)).length,s[2]));
  // 命令と生産が自分の軍だけに効く
  const id=await g.evaluate(()=>{mode='command';const u=units.find(u=>u.team===0&&u.i===3);chosen=[u];issue('move',{x:W/2,y:H/2});prodBuy(0,bases.findIndex(b=>b.team===0&&b.type==='工場'));return u.id});await wait(300);
  assert.deepEqual(await H.evaluate(([id,t])=>[unitMap.get(id).team,unitMap.get(id).order.k,queue.some(q=>q.team===t),bases.map(b=>b.home).join()],[id,s[2]]),[s[2],'move',true,'0,0,0,1,1,1,2,2,2,3,3,3'+',-1'.repeat(await H.evaluate(()=>bases.length-12))])}
 if(SHOT)for(const[i,g]of G.entries())await g.screenshot({path:`${SHOT}/online-g${i}.png`});
 // ホストが先に脱落しても続き、観戦になる
 await H.evaluate(()=>knock(0,1));await wait(500);assert.deepEqual(await H.evaluate(()=>[running,OUT[0],units.every(u=>seen(u)),document.getElementById('hudMode').textContent]),[true,true,true,'観戦中']);
 for(const g of G)assert(await g.evaluate(()=>running&&OUT.filter(Boolean).length===1&&!OUT[0]));
 await H.evaluate(()=>knock(1,2));await wait(400);await H.evaluate(()=>knock(2,3));await wait(500);
 for(const p of[H,...G]){const r=await p.evaluate(()=>[net.team,WINNER,PLACE.join(),panel.textContent.includes('VICTORY'),panel.textContent.includes(sideName(net.team)+'　'+PLACE[net.team]+'位'),running]);assert.deepEqual(r,[r[0],3,'4,3,2,1',r[0]===3,true,false])}
 // 3陣営へ変えると席7・8は閉じ、2陣営へ戻すとA/Bに戻る
 await H.evaluate(()=>{formation(false);setOpt('teams',3)});await wait(400);assert.deepEqual(await H.evaluate(()=>[net.conns.size,[...net.conns.keys()].every(k=>k<6),panel.textContent.includes('黄軍')]),[3,true,false]);
 await H.evaluate(()=>setOpt('teams',2));await wait(400);assert.deepEqual(await H.evaluate(()=>[0,1].map(t=>net.seats.filter(s=>s.team===t&&s.kind!=='empty').length)),[2,2]);
 // そのまま2陣営で対戦：Bチームの操作・表示・勝敗は従来どおり
 await H.evaluate(()=>{setOpt('map','河川');renderFormation()});for(const p of[H,...G])await p.evaluate(()=>{formPicks=[0,0];netReady()});await wait(1000);
 const B=(await Promise.all(G.map(async g=>[g,await g.evaluate(()=>net.team)]))).find(x=>x[1]===1)[0],id=await B.evaluate(()=>{mode='command';A('order','防衛重視');const u=units.find(u=>u.team===0);A('issue','move',{x:900,y:550},[u.id]);return u.id});await wait(400);
 assert.deepEqual(await H.evaluate(id=>[NT,running,unitMap.get(id).team,unitMap.get(id).order.k,side[1].order,side[0].order,order],id),[2,true,1,'move','防衛重視','自由行動','自由行動']);assert.deepEqual(await B.evaluate(()=>[NT,tc(0).name,tc(1).name,order,money.length]),[2,'青','赤','防衛重視',2]);
 await H.evaluate(()=>{const hq=bases[3];units=units.filter(u=>dist(u,hq)>60);spawn(0,0,hq.x,hq.y);hq.by=0;hq.p=19.99});await wait(600);
 for(const p of[H,...G])assert(await p.evaluate(()=>panel.textContent.includes(net.team?'DEFEAT':'VICTORY')&&!panel.textContent.includes('陣営')));await ctx.close()}
assert.deepEqual(errs,[]);console.log('factions PASS')}finally{await b.close();srv.close()}})().catch(e=>{console.error(e);process.exitCode=1});
