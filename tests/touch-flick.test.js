// スマホのフリック式操作テスト（Playwright + Chromium, CDPのタッチ入力）: node tests/touch-flick.test.js
// v0.34.0 左半分=触れた所を中心に移動、右半分=触れた所を中心にスワイプで照準（大きく=射撃）、HUDボタンは押せる、2本指同時、PCは影響なし
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();let fails=0;const ck=(n,v)=>{console.log((v?'OK  ':'NG  ')+n);if(!v)fails++};
for(const [name,w,h] of [['スマホ横',844,390],['スマホ縦',390,844]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
 await pg.evaluate(()=>{cfg.fog=false;cfg.map='平原';cpuBuy=()=>{};start(false,[0,3],[0,3]);paused=false;mode='direct'});await pg.waitForTimeout(300);
 const cdp=await ctx.newCDPSession(pg);const T=async(type,pts)=>{await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))});await pg.waitForTimeout(60)};
 const st=()=>pg.evaluate(()=>({joy,aim,touchFire,device,L:document.getElementById('left').classList.contains('on'),R:document.getElementById('right').classList.contains('on'),Lx:parseFloat(document.getElementById('left').style.left),Ly:parseFloat(document.getElementById('left').style.top),R2:floatSize('right')*.43}));
 const lx=w*.3,ly=h*.6,rx=w*.7,ry=h*.55;
 await T('touchStart',[[lx,ly,1]]);let s=await st();ck(name+' 左タッチで目印がその位置に出る',s.L&&Math.abs(s.Lx-lx)<1&&Math.abs(s.Ly-ly)<1&&s.device==='touch');
 ck(name+' 触れただけでは動かない',Math.hypot(...s.joy)<.01);
 await T('touchMove',[[lx+60,ly,1]]);s=await st();ck(name+' 右へ動かすと右へ移動',s.joy[0]>.9&&Math.abs(s.joy[1])<.05);
 const R=s.R2;
 await T('touchStart',[[lx+60,ly,1],[rx,ry,2]]);await T('touchMove',[[lx+60,ly,1],[rx,ry-R*.4,2]]);s=await st();
 ck(name+' 2本指：右半分の小さいスワイプで上へ照準・射撃なし',s.R&&s.aim[1]<0&&Math.abs(s.aim[0])<.01&&!s.touchFire&&s.joy[0]>.9);
 await T('touchMove',[[lx+60,ly,1],[rx-R,ry,2]]);s=await st();ck(name+' 大きいスワイプで左へ照準＋射撃',s.aim[0]<-.9&&s.touchFire);
 await pg.evaluate(()=>{for(const [k,v] of floatSt)if(v.id==='right')c.dispatchEvent(new PointerEvent('pointerup',{pointerId:k,pointerType:'touch'}))});s=await st();ck(name+' 右指を離すと射撃停止・目印消える',!s.touchFire&&!s.R&&s.L);
 await T('touchEnd',[]);s=await st();ck(name+' 左指を離すと停止',Math.hypot(...s.joy)<.01&&!s.L);
 // HUDボタン（切替）はタップできる
 const before=await pg.evaluate(()=>selected&&selected.id);const bb=await pg.locator('#hud button',{hasText:'切替'}).boundingBox();
 await T('touchStart',[[bb.x+bb.width/2,bb.y+bb.height/2,3]]);await T('touchEnd',[]);await pg.waitForTimeout(50);
 s=await st();const after=await pg.evaluate(()=>selected&&selected.id);ck(name+' HUDボタンは押せてスティックにならない',!s.L&&!s.R&&before!==after);
 // メニューを開くと押しっぱなしでもリセット
 await T('touchStart',[[lx,ly,4]]);await T('touchMove',[[lx,ly+60,4]]);await pg.evaluate(()=>{menu();frame(performance.now())});s=await st();ck(name+' メニューで移動リセット',Math.hypot(...s.joy)<.01&&!s.L);await T('touchEnd',[]);
 ck(name+' エラーなし',errs.length===0);if(errs.length)console.log(errs);await ctx.close()}
// PC：マウスは従来どおり
{const pg=await b.newPage({viewport:{width:1280,height:720}});await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
 await pg.evaluate(()=>{cfg.fog=false;cfg.map='平原';cpuBuy=()=>{};start(false,[0,3],[0,3]);paused=false;mode='direct'});await pg.mouse.move(300,300);await pg.mouse.down();
 const s=await pg.evaluate(()=>({d:device,m:mouse.down,L:document.getElementById('left').classList.contains('on')}));ck('PC クリックは攻撃のまま・スティックなし',s.d==='pc'&&s.m&&!s.L);await pg.mouse.up()}
await b.close();console.log(fails?fails+' 件失敗':'全て成功');process.exit(fails?1:0)})();
