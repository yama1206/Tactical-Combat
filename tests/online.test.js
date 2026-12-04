// オンライン対戦の自動テスト（Playwright + Chromium）: node tests/online.test.js
// 同じブラウザの4タブ（ホスト+参加3人）を ?net=local（BroadcastChannel）でつなぎ、ロビー（席・CPU・準備）・開始・同期・操作・霧・切断・勝敗・再戦を確認する。PeerJS（実ネットワーク）は通らない。
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.png')?'image/png':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`;
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:700}});const errs=[];
const open=async n=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+' PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(n+' CONSOLE '+m.text())});await p.goto(url);await p.waitForTimeout(300);return p};
const H=await open('host'),G1=await open('g1'),G2=await open('g2'),G3=await open('g3');const out={};const wait=ms=>H.waitForTimeout(ms);
// 名前：画面の文字ボタン（コントローラー用）で入力して保存
await H.evaluate(()=>{nameEditor(menu);nameSet='カナ';renderName();for(const c of 'レム')nameKey(c);nameSave()});out.nameSaved=await H.evaluate(()=>cfg.name==='レム'&&JSON.parse(localStorage.tc).name==='レム');
await H.evaluate(()=>{nameEditor(menu);nameSet='英数';renderName()});out.nameKbButtons=await H.evaluate(()=>panel.querySelectorAll('.kb button').length>60);await H.evaluate(()=>nameCancel());
out.nameSanitized=await H.evaluate(()=>cleanName('<b>ラム&"</b>123456789')==='bラム/b1234567');
for(const[n,G]of[['ラム',G1],['スバル',G2],['Emilia',G3]])await G.evaluate(n=>{cfg.name=n},n);
await H.evaluate(()=>{cfg.fog=true;cfg.map='河川';netHost()});await wait(200);
const code=await H.evaluate(()=>net.code);out.code6digits=/^\d{6}$/.test(code);
out.noDefaultCpu=await H.evaluate(()=>net.seats.every(s=>s.kind!=='cpu'));
await G1.evaluate(c=>netJoin(c),code);await wait(500);out.firstJoinTeamB=await G1.evaluate(()=>net.team===1);
for(const G of[G2,G3]){await G.evaluate(c=>netJoin(c),code);await wait(500)}
out.seatsAuto=await H.evaluate(()=>net.seats.map(s=>s.kind[0]).join(''));
// G3 を Bチームの空席へ移す（参加は A/B に自動で振り分け）、ホストが CPU を1つ追加
const g3seat=await G3.evaluate(()=>net.seat);const target=await G3.evaluate(()=>{const aGuest=net.seats.some((s,k)=>k<4&&s.kind==='guest'&&k!==net.seat);return net.seats.findIndex((s,k)=>(aGuest?k>=4:k<4)&&seatOpen(k)&&s.kind==='empty')});
await G3.evaluate(k=>netSeat(k),target);await wait(300);out.seatMoved=await G3.evaluate(k=>net.seat===k,target);
await H.evaluate(()=>{const k=net.seats.findIndex((s,k)=>k<4&&s.kind==='empty');if(k>=0)netSeatToggle(k)});await wait(300);
// 「CPUで人数をそろえる」は少ないチームだけを埋める（4対4まで埋めない）
out.fillBalanced=await H.evaluate(()=>{const n=t=>net.seats.filter(s=>s.team===t&&s.kind!=='empty').length,b=[n(0),n(1)];netFillCpu();const a=[n(0),n(1)];return a[0]===a[1]&&a[0]===Math.max(...b)});
out.lobby=await H.evaluate(()=>net.seats.map(s=>s.kind[0]).join(''));out.guestsSeeLobby=await G1.evaluate(()=>net.seats.map(s=>s.kind[0]).join(''))===out.lobby;
out.lobbyTable=await G2.evaluate(()=>panel.textContent.includes('Bチーム')&&panel.textContent.includes('★あなた'));
const seats={H:0,G1:await G1.evaluate(()=>net.seat),G2:await G2.evaluate(()=>net.seat),G3:await G3.evaluate(()=>net.seat)};out.seats=JSON.stringify(seats);
out.lobbyNames=await G1.evaluate(()=>net.seats.filter(s=>s.name).map(s=>s.name).join(','));out.lobbyNamesShown=await G2.evaluate(()=>panel.textContent.includes('レム（ホスト）')&&panel.textContent.includes('Emilia'));
// 準備完了 → 開始
await H.evaluate(()=>{formPicks=[3,0,0,0];netReady()});for(const G of[G1,G2,G3])await G.evaluate(()=>{formPicks=[2,1,0];netReady()});await wait(1200);
out.allRunning=(await Promise.all([H,G1,G2,G3].map(p=>p.evaluate(()=>running)))).every(Boolean);
const forces=await H.evaluate(()=>[SEATS.join(),capD(0),capD(1),units.length,[...new Set(units.map(u=>u.team+':'+u.pl))].sort().join(' ')]);out.forces=forces.join(' | ');
out.capOK=await H.evaluate(()=>capD(0)===4*SEATS[0]&&capD(1)===4*SEATS[1]);
const team=async G=>G.evaluate(()=>net.team);
for(const[n,G]of[['G1',G1],['G2',G2],['G3',G3]]){out['own_'+n]=await G.evaluate(()=>[net.team,units.filter(u=>u.team===0&&u.pl===net.seat).map(u=>u.i).sort().join(),selected&&selected.pl===net.seat,SEATS.join()].join(' '))}
// 霧：各参加者に見えない敵は送られない
for(const[n,G]of[['G1',G1],['G3',G3]]){const t=await team(G);out['fog_'+n]=await G.evaluate(()=>units.filter(u=>u.team===1).length)===await H.evaluate(t=>units.filter(u=>u.team!==t&&u.vis&&u.vis[t]).length,t)}
// 直接操作（Aチーム参加者・Bチーム参加者）
const GS=[];for(const G of[G1,G2,G3])GS.push([G,await team(G)]);const GA=GS.find(x=>x[1]===0)[0],GB=GS.find(x=>x[1]===1)[0];
for(const[n,G]of[['A',GA],['B',GB]]){const s=await G.evaluate(()=>{mode='direct';return selected.id});const p0=await H.evaluate(id=>{const u=unitMap.get(id);return[u.x,u.y]},s);await G.evaluate(t=>{keys[t?'a':'d']=true;keys.s=true},await team(G));await wait(1500);await G.evaluate(()=>{keys.a=keys.d=keys.s=false});await wait(200);
 const p1=await H.evaluate(id=>{const u=unitMap.get(id);return[u.x,u.y]},s);out['direct_'+n]=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])>30;out['dbg_'+n]=JSON.stringify([p0,p1].map(p=>p.map(Math.round)))}
// 操作中のユニットの上の名前：ホストから見た参加者、参加者から見たホスト・味方・相手
out.ctrlNameHost=await H.evaluate(()=>[...PL].map(([k,p])=>ctrlName(unitMap.get(p.sel))).sort().join(','));
out.ctrlNameSelf=await GA.evaluate(()=>{mode='direct';return ctrlName(selected)});
out.ctrlNameAllyHost=await GA.evaluate(()=>{const u=units.find(u=>u.dc===0);return u?ctrlName(u):'(none)'});
// 他の人が操作中のユニットは切替で選べない
out.noSteal=await H.evaluate(()=>{const taken=[...PL.values()].map(p=>p.sel);for(let k=0;k<12;k++){cycle();if(taken.includes(selected&&selected.id))return false}return true});
// 味方（ホスト）のユニットに Aチーム参加者が命令
const hid=await H.evaluate(()=>units.find(u=>u.team===0&&u.pl===0&&u!==selected).id);await GA.evaluate(id=>{switchMode();chosen=[unitMap.get(id)];issue('move',{x:700,y:300})},hid);await wait(400);
out.allyCommand=await H.evaluate(id=>unitMap.get(id)?.order.k==='move',hid);out.ownerLabel=await GA.evaluate(id=>unitMap.get(id)?.pl===0,hid);out.dbgAlly=await GA.evaluate(id=>[id,net.team,units.length,units.filter(u=>u.team===0).map(u=>u.id+":"+u.pl).join()].join(" "),hid);
// Bチーム参加者の生産（所有者が付く）
const fac=await GB.evaluate(()=>bases.findIndex(b=>b.team===0&&b.type==='工場'));await GB.evaluate(k=>prodBuy(0,k),fac);await wait(400);const gbs=await GB.evaluate(()=>net.seat);out.prodOwner=await H.evaluate(s=>queue.some(q=>q.team===1&&q.pl===s),gbs);
// 4対4のスナップショットの大きさ
out.snapBytes=await H.evaluate(()=>[JSON.stringify(netSnap(0)).length,JSON.stringify(netSnap(1)).length].join('/'));
// 対戦中の切断：G2 が抜けると席はCPUになり続行
const GX=[G1,G2,G3].find(G=>G!==GA&&G!==GB),gxs=await GX.evaluate(()=>net.seat);await GX.evaluate(()=>netLeave());await wait(600);out.dropToCpu=await H.evaluate(s=>[running,net.seats[s].kind,PL.has(s)].join(),gxs)==='true,cpu,false';out.othersRunning=await GA.evaluate(()=>running)&&await GB.evaluate(()=>running);
// 決着：Bチームの司令部を占領 → 各自の勝敗
await H.evaluate(()=>{const hq=bases.find(b=>b.team===1&&b.type==='司令部');for(const u of units.filter(u=>u.team===1&&dist(u,hq)<60))u.hp=0;const inf=spawn(0,0,hq.x,hq.y);inf.order={k:'hold',x:hq.x,y:hq.y};hq.p=19.9;hq.by=0});await wait(1200);
out.endHost=await H.evaluate(()=>panel.textContent.slice(0,7));out.endA=await GA.evaluate(()=>panel.textContent.slice(0,7));out.endB=await GB.evaluate(()=>panel.textContent.slice(0,7));
out.results=out.endHost==='VICTORY'&&out.endA==='VICTORY'&&out.endB.startsWith('DEFEAT');
// 戦績画面：全員に同じ集計（席ごと・名前つき）が届き、自分のチームが「味方」として先頭に出る
const hostRows=await H.evaluate(()=>JSON.stringify(lastResult.rows));out.statsSame=await GB.evaluate(r=>JSON.stringify(lastResult.rows)===r,hostRows)&&await GA.evaluate(r=>JSON.stringify(lastResult.rows)===r,hostRows);
out.statsTable=await GB.evaluate(()=>{const t=panel.querySelector('table.res'),tm=[...t.querySelectorAll('tr.tm')].map(x=>x.textContent);return lastResult.rows.length===net.seats.filter(s=>s.kind!=='empty').length&&tm[0].startsWith('味方')&&tm[0].includes('敗北')&&t.textContent.includes('レム')&&!!t.querySelector('tr.me')&&panel.querySelectorAll('button').length>=1});
out.statsCap=await H.evaluate(()=>lastResult.rows.filter(r=>r.team===0).reduce((s,r)=>s+r.cap,0)>=1&&lastResult.rows.some(r=>r.dmg>0||r.prod>0));
await H.evaluate(()=>menu());await GA.evaluate(()=>menu());out.rematch=await H.evaluate(()=>panel.textContent.includes('Aチーム'))&&await GA.evaluate(()=>panel.textContent.includes('準備完了'));
// ホストが部屋を閉じる
await H.evaluate(()=>netLeave());await wait(500);out.hostLeave=await GA.evaluate(()=>[net.role,panel.textContent.includes('閉じました')].join());
console.log(JSON.stringify(out,null,1));console.log('ERR',errs);
const fail=Object.entries(out).filter(([k,v])=>v===false);console.log(fail.length||errs.length?'FAIL '+JSON.stringify(fail):'PASS');
await b.close();srv.close();process.exit(fail.length||errs.length?1:0)})();
