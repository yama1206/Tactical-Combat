// オンライン対戦の自動テスト（Playwright + Chromium）: node tests/online.test.js
// 同じブラウザの2タブを ?net=local（BroadcastChannel）でつなぎ、ホスト/ゲストの同期・操作・霧・終了・切断を確認する。PeerJS（実ネットワーク）は通らない。
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.png')?'image/png':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`;
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:700}});const errs=[];
const open=async n=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+' PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(n+' CONSOLE '+m.text())});await p.goto(url);await p.waitForTimeout(300);return p};
const H=await open('host'),G=await open('guest');const out={};const wait=ms=>H.waitForTimeout(ms);
await H.evaluate(()=>{cfg.fog=true;cfg.map='河川';netHost()});await wait(200);
const code=await H.evaluate(()=>net.code);out.code=code;
await G.evaluate(c=>netJoin(c),code);await wait(800);
out.lobby=[await H.evaluate(()=>[net.state,!!net.conn,panel.textContent.includes('編成')].join()),await G.evaluate(()=>[net.state,!!net.conn,cfg.fog,panel.textContent.includes('編成')].join())];
// 編成して準備完了
await H.evaluate(()=>{formPicks=[3,0,0,0];netReady()});await wait(100);out.hostWaiting=await H.evaluate(()=>!running);
await G.evaluate(()=>{formPicks=[2,1,0];netReady()});await wait(1000);
out.started=[await H.evaluate(()=>running),await G.evaluate(()=>running)];
out.hostTeam1=await H.evaluate(()=>units.filter(u=>u.team===1).map(u=>u.i).sort().join());
out.guestOwn=await G.evaluate(()=>units.filter(u=>u.team===0).map(u=>u.i).sort().join());
out.guestSelected=await G.evaluate(()=>selected&&selected.team===0);
out.guestMoney=[await H.evaluate(()=>Math.floor(money[1])),await G.evaluate(()=>money[0])];
out.terrain=await G.evaluate(()=>terrain.length)===await H.evaluate(()=>terrain.length);
// 霧：ゲストに見えない敵は送られない
out.fogNoLeak=await G.evaluate(()=>units.filter(u=>u.team===1).length)===await H.evaluate(()=>units.filter(u=>u.team===0&&u.vis&&u.vis[1]).length);
// ゲストの直接操作：右（=x減少方向ではなく、入力 dx=+1）へ移動
const before=await H.evaluate(()=>{const u=unitMap.get(RP.sel);return u?{id:u.id,x:u.x}:null});
await G.evaluate(()=>{mode='direct';keys.a=true});await wait(1500);await G.evaluate(()=>{keys.a=false});await wait(200);
const after=await H.evaluate(id=>{const u=unitMap.get(id);return u?u.x:null},before&&before.id);out.directMove=before&&after!=null&&after<before.x-30;
// ゲストの指揮：移動命令（ゲスト座標＝ホスト座標）
const mv=await G.evaluate(()=>{switchMode();const u=units.find(v=>v.team===0&&v!==selected&&T[v.i][8]<2)||units.find(v=>v.team===0);chosen=[u];issue('move',{x:1300,y:300});return u.id});await wait(400);
out.cmdOnHost=await H.evaluate(id=>{const u=unitMap.get(id);return u&&u.team===1&&u.order.k==='move'&&Math.abs(u.order.x-1300)<80},mv);
out.cmdBackOnGuest=await G.evaluate(id=>{const u=unitMap.get(id);return!!u&&u.order.k==='move'},mv);
// 全体指示・生産・自動出撃設定
await G.evaluate(()=>{A('order','総攻撃');A('autoDep',false)});
const gm=await G.evaluate(()=>money[0]);const fac=await G.evaluate(()=>bases.findIndex(b=>b.team===0&&b.type==='工場'));
await G.evaluate(k=>prodBuy(0,k),fac);await wait(400);
out.hostOrder=await H.evaluate(()=>[RP.order,RP.autoDeploy,order].join());
out.guestQueue=await G.evaluate(()=>queue.length);out.hostQueue=await H.evaluate(()=>queue.filter(q=>q.team===1).length);
out.paid=await G.evaluate(()=>money[0])<=gm-1000+50;
out.hostOwnUnaffected=await H.evaluate(()=>autoDeploy===true&&order==='自由行動');
// キャンセル
const qid=await G.evaluate(()=>queue[0]&&queue[0].id);await G.evaluate(id=>A('cancel',id),qid);await wait(400);out.cancel=await H.evaluate(()=>queue.filter(q=>q.team===1).length)===0;
// 指揮モードでも描画が動く・ホストは一時停止しない
await H.evaluate(()=>production());const e1=await H.evaluate(()=>elapsed);await wait(500);out.hostRunsWithPanel=await H.evaluate(e=>elapsed>e+.3,e1);await H.evaluate(()=>hide());
// 交代：ゲストの操作ユニットを工場の上へ置き、倉庫のユニットと交代
await H.evaluate(()=>{const u=unitMap.get(RP.sel);const f=bases.find(b=>b.team===1&&b.type==='工場');u.x=f.x;u.y=f.y;reserve[1].push(resEntry(2,180,0,.25))});await G.evaluate(()=>{switchMode();if(mode!=='direct')switchMode()});await wait(500);
out.guestCanSwap=await G.evaluate(()=>!!swapBase(selected));const rid=await G.evaluate(()=>{const r=reserve[0].find(r=>r.i===2&&r.cool<=0);return r&&r.id});await G.evaluate(id=>swapTo(id),rid);await wait(600);
out.swapOnHost=await H.evaluate(()=>{const u=unitMap.get(RP.sel);return!!u&&u.i===2&&u.team===1});out.swapOnGuest=await G.evaluate(()=>!!selected&&selected.i===2&&selected.team===0);
await G.evaluate(()=>{production();refreshProd()});out.guestProdPanel=await G.evaluate(()=>document.getElementById('rsvList')!==null);await G.evaluate(()=>hide());
await G.screenshot({path:process.env.SHOT||'/dev/null'}).catch(()=>{});
// 決着：ゲストの司令部をホストの歩兵で占領 → 両者のリザルト
await H.evaluate(()=>{const hq=bases.find(b=>b.team===1&&b.type==='司令部');for(const u of units.filter(u=>u.team===1&&dist(u,hq)<60))u.hp=0;const inf=spawn(0,0,hq.x,hq.y);inf.order={k:'hold',x:hq.x,y:hq.y};hq.p=19.9;hq.by=0});await wait(1200);
out.endHost=await H.evaluate(()=>[running,panel.textContent.slice(0,7)].join());out.endGuest=await G.evaluate(()=>[running,panel.textContent.slice(0,7)].join());
// 再戦：タイトルへ → 編成画面に戻る
await G.evaluate(()=>menu());await H.evaluate(()=>menu());out.rematch=[await H.evaluate(()=>panel.textContent.includes('編成')),await G.evaluate(()=>panel.textContent.includes('編成'))];
// 切断
await G.evaluate(()=>netLeave());await wait(500);out.hostSeesLeave=await H.evaluate(()=>[net.role,panel.textContent.includes('やめました')].join());
out.guestCfgRestored=await G.evaluate(()=>net.role===null);
console.log(JSON.stringify(out,null,1));console.log('ERR',errs);
const fail=Object.entries(out).filter(([k,v])=>v===false||(Array.isArray(v)&&v.includes(false)));console.log(fail.length||errs.length?'FAIL '+JSON.stringify(fail):'PASS');
await b.close();srv.close();process.exit(fail.length||errs.length?1:0)})();
