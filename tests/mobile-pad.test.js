// スマホ＋コントローラーのテスト（Playwright + Chromium, スマホ表示・タッチ有効 + 仮想パッド）: node tests/mobile-pad.test.js
// v0.35.0 パッド操作で仮想スティック非表示・パッド入力で移動/射撃・画面タッチでタッチ操作に戻る・押しっぱなし/静止値で勝手に戻らない・カメラ倍率・パッド由来のキー入力無視・戻る対策・画面消灯防止
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();let fails=0;const ck=(n,v)=>{console.log((v?'OK  ':'NG  ')+n);if(!v)fails++};
for(const [name,w,h] of [['スマホ横',844,390],['スマホ縦',390,844]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{const P={id:'Wireless Controller',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__pad=P;navigator.getGamepads=()=>[P];
  window.__wl=0;Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{__wl++;const l=new EventTarget();l.release=async()=>{__wl--;l.dispatchEvent(new Event('release'))};return l}}})});
 await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
 const st=()=>pg.evaluate(()=>({device,touchScreen,joy,fire,touch:getComputedStyle(document.getElementById('touch')).display,camz:cam.z,wake:__wl,hist:history.length,toast:document.getElementById('toast')?.textContent||'',guide:guide.textContent,padhint:document.body.classList.contains('pad')}));
 let s=await st();ck(name+' タッチ画面として認識・初期はタッチ操作',s.touchScreen&&s.device==='touch');
 await pg.evaluate(()=>{cfg.fog=false;cfg.map='平原';cpuBuy=()=>{};start(false,[0,3],[0,3]);if(stopped())toggleStop();paused=false;mode='direct'});await pg.waitForTimeout(300);
 s=await st();ck(name+' タッチ操作中は仮想スティック欄を表示',s.touch==='flex');const zTouch=s.camz;
 const press=async k=>{await pg.evaluate(k=>{__pad.buttons[k].pressed=true},k);await pg.waitForTimeout(80);await pg.evaluate(k=>{__pad.buttons[k].pressed=false},k);await pg.waitForTimeout(80)};
 // 何も押さない・トリガーを軽く触れた程度ではパッドに切り替わらない
 await pg.evaluate(()=>{__pad.axes=[.1,-.1,0,0]});await pg.waitForTimeout(150);s=await st();ck(name+' スティックの遊び程度ではタッチのまま',s.device==='touch');
 // 左スティックを倒す → パッド操作へ。仮想スティック非表示・移動入力
 const u0=await pg.evaluate(()=>({x:selected.x,y:selected.y}));
 await pg.evaluate(()=>{__pad.axes=[1,0,0,0]});await pg.waitForFunction(x=>selected.x>x+5,u0.x,{timeout:4000});s=await st();
 ck(name+' 左スティックでパッド操作に切替',s.device==='pad'&&s.padhint);ck(name+' パッド操作中は仮想スティックを隠す',s.touch==='none');
 const u1=await pg.evaluate(()=>({x:selected.x,y:selected.y}));ck(name+' 左スティックで右へ移動',u1.x-u0.x>5);
 ck(name+' スマホ画面のカメラ倍率を維持',Math.abs(s.camz-zTouch)<.02);
 ck(name+' 切替の案内を表示',/コントローラー操作に切り替えました/.test(s.toast));
 ck(name+' ガイドがパッド表記',/R2 攻撃/.test(s.guide));
 ck(name+' 戻る対策の履歴を追加',s.hist>=2);
 // 右スティック照準 + R2 射撃
 await pg.evaluate(()=>{__pad.axes=[0,0,0,-1];__pad.buttons[7].pressed=true});await pg.waitForTimeout(200);s=await st();const cd=await pg.evaluate(()=>({a:selected.a,cd:selected.cd}));
 ck(name+' R2で射撃・右スティックで上へ照準',s.fire&&Math.abs(cd.a+Math.PI/2)<.05);
 // R2 押しっぱなしのまま画面タッチ → タッチへ戻り、パッドに勝手に戻らない
 await pg.touchscreen.tap(w*.75,h*.5);await pg.waitForTimeout(300);s=await st();ck(name+' 画面に触れるとタッチ操作へ戻る（R2押しっぱなしでも）',s.device==='touch'&&!s.fire&&s.touch==='flex');
 await pg.evaluate(()=>{__pad.axes=[0,0,0,0];__pad.buttons[7].pressed=false});await pg.waitForTimeout(150);
 // ボタンを押すと再びパッドへ。画面消灯防止（Wake Lock）
 await press(5);await pg.waitForTimeout(1300);s=await st();ck(name+' ボタンでパッドへ再切替',s.device==='pad');ck(name+' 試合中のパッド操作で画面消灯防止が有効',s.wake===1);
 // パッドのボタンと同時に届いたキー入力（Android）は無視：Escape でメニューが開かない・PC表記にならない
 await pg.evaluate(()=>{__pad.buttons[1].pressed=true;window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));window.dispatchEvent(new KeyboardEvent('keydown',{key:'Unidentified'}))});await pg.waitForTimeout(80);await pg.evaluate(()=>{__pad.buttons[1].pressed=false});await pg.waitForTimeout(250);
 s=await st();const pnl=await pg.evaluate(()=>panel.style.display!=='none');ck(name+' パッド由来のキー入力は無視',s.device==='pad'&&!pnl);
 // ブラウザの「戻る」：パッド中はページに留まる
 const url0=pg.url();await pg.evaluate(()=>history.back());await pg.waitForTimeout(300);ck(name+' 戻る操作でページを離れない',pg.url()===url0&&await pg.evaluate(()=>running));
 // 試合終了（タイトル）で消灯防止を解除
 await pg.evaluate(()=>{running=false;menu()});await pg.waitForTimeout(1300);s=await st();ck(name+' 試合外では画面消灯防止を解除',s.wake===0);
 // 設定画面の診断表示
 await pg.evaluate(()=>settings());await pg.waitForTimeout(400);const dg=await pg.evaluate(()=>document.getElementById('padDiag')?.innerText||'');ck(name+' 診断にタッチ画面と消灯防止を表示',/タッチ画面\s*あり/.test(dg)&&/画面の消灯防止/.test(dg));
 // はみ出し確認：パッド操作中のHUD・ガイドが画面内
 await pg.evaluate(()=>{hide&&hide();start(false,[0,3],[0,3]);paused=false;mode='direct';device='pad'});await pg.waitForTimeout(700);
 const ov=await pg.evaluate(()=>['hud','guide'].map(id=>document.getElementById(id).getBoundingClientRect()).every(r=>r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1));ck(name+' パッド操作中のHUD・ガイドが画面内',ov);
 ck(name+' エラーなし',!errs.length);if(errs.length)console.log(errs);await ctx.close()}
// PC：パッドの静止値やタッチ画面判定でPC操作を邪魔しない
{const pg=await b.newPage({viewport:{width:1000,height:640}});await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);const s=await pg.evaluate(()=>({device,touchScreen}));ck('PC タッチ画面ではない・PC操作',!s.touchScreen&&s.device==='pc');await pg.close()}
await b.close();console.log(fails?'失敗 '+fails:'全て成功');process.exit(fails?1:0)})();
