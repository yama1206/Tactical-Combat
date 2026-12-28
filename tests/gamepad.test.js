// パッド操作テスト: node tests/gamepad.test.js（操作しない別デバイスが[0]にいる状態で、[1]の仮想パッドで タイトル→編成→出撃→生産→指揮モードのボタン操作→メニュー を一通り操作）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1000,height:640}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{const P={id:'virtual',index:1,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__pad=P;const G={id:'phantom device',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[G,P]});
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
const B={x:0,o:1,sq:2,tri:3,L1:4,R1:5,opt:9,up:12,down:13,left:14,right:15};
const press=async k=>{await pg.evaluate(k=>{__pad.buttons[k].pressed=true},B[k]);await pg.waitForTimeout(80);await pg.evaluate(k=>{__pad.buttons[k].pressed=false},B[k]);await pg.waitForTimeout(80)};
const st=()=>pg.evaluate(()=>({panel:panel.style.display!=='none',h:(panel.querySelector('h1,h2')||{}).textContent,focus:padF?padF.textContent.trim().slice(0,12):null,hint:getComputedStyle(panel.querySelector('.padhint')||document.body).display,running,mode,uiBar,picks:formPicks.length}));
const r={};r.nav=await pg.evaluate(()=>{formation(false);const it=uiItems([panel]),f=t=>it.find(e=>e.textContent.startsWith(t)),n=(t,d)=>padNext(it,f(t),d).textContent.slice(0,4);const o={r1:n('対戦車歩兵','r'),l1:n('偵察車','l'),d1:n('対戦車歩兵','d'),rEnd:n('軽戦車','r'),u1:n('対空車両','u')};menu();return o});await pg.evaluate(()=>settings());await press('tri');await pg.waitForTimeout(350);r.diag=await pg.evaluate(()=>document.getElementById('padDiag').innerText.includes('△'));await press('o');await press('down');r.title=await st();
// フォーカスを「フリーバトル」へ移して決定
for(let i=0;i<6&&!(await st()).focus?.includes('フリー');i++)await press('down');await press('x');r.setup=await st();
// 試合の設定：十字キー下で「次へ（編成）」まで移動して×
for(let step=0;step<3;step++){
 for(let i=0;i<40;i++){
  const f=(await st()).focus;
  if(f?.includes('次へ'))break;
  await press(f==='戻る'?'right':'down')
 }
 r.setupNext=(await st()).focus;await press('x')}r.formation=await st();
// ユニット欄の最初の購入可能ボタンへ移動して4回購入
await pg.evaluate(()=>{padFocus([...panel.querySelectorAll('.units button')].find(e=>!e.disabled))});for(let i=0;i<4;i++){await press('x');}r.picked=await st();
// 出撃開始へ
for(let i=0;i<12&&!(await st()).focus?.includes('出撃開始');i++)await press('down');await press('x');await pg.waitForTimeout(200);r.started=await st();
// □ 生産パネル → ○ で閉じる
await press('sq');r.prodOpen=(await st()).panel;await press('o');r.prodClosed=!(await st()).panel;
// △ 指揮モード → L1 でボタン操作 → 撤退条件 select を右で変更 → ○ で戻る
if((await st()).mode==='command')await press('tri');await press('tri');await press('L1');r.bar=await st();
await pg.evaluate(()=>padFocus(document.getElementById('cmdRetreat')||padF));const before=await pg.evaluate(()=>document.getElementById('cmdRetreat')?.selectedIndex);await press('right');r.retreatChanged=before!==await pg.evaluate(()=>document.getElementById('cmdRetreat')?.selectedIndex);await press('o');r.barOff=!(await st()).uiBar;
// 十字キー → 全体指示パネル、○で閉じる
await press('up');r.orders=(await st()).h;await press('o');
// OPTIONS → メニュー（一時停止）→ ○ で戦闘に戻る
await press('opt');r.menu=(await st()).h;await press('o');r.resumed=!(await st()).panel;
// 工場の上で直接操作し、×で交代を開き、倉庫の先頭を選ぶ。
if(r.started.running&&r.resumed){
 await pg.evaluate(()=>{const b=bases[1];selected.x=selected.px=b.x;selected.y=selected.py=b.y;reserve[0].push(resEntry(2,130));autoDeploy=false});
 if((await st()).mode==='command')await press('tri');
 await press('x');r.swapMenu=(await st()).h;await press('x');
 r.swapped=await pg.evaluate(()=>selected.i===2&&selected.hp===130&&reserve[0].some(u=>u.i===0))
}
const ok=r.swapMenu==='交代（工場）'&&r.swapped&&r.nav.r1==='偵察車4'&&r.nav.l1==='対戦車歩'&&r.nav.d1==='対空車両'&&r.nav.rEnd==='自走砲9'&&r.nav.u1==='対戦車歩'&&r.diag&&r.title.panel&&r.title.focus&&r.title.hint==='block'&&r.setup.h==='試合の設定'&&r.formation.h==='編成'&&r.picked.picks===4&&r.started.running&&!r.started.panel&&r.prodOpen&&r.prodClosed&&r.bar.mode==='command'&&r.bar.uiBar&&r.retreatChanged&&r.barOff&&r.orders==='全体指示'&&r.resumed&&!errs.length;
console.log(JSON.stringify(r),'ERR',errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
