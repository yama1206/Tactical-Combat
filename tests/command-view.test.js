// 指揮画面の見やすさ（v0.59.0）: node tests/command-view.test.js
const {chromium}=require('playwright');const path=require('path');const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
for(const [name,w,h,touch] of [['スマホ縦',390,844,true],['スマホ縦(375)',375,667,true],['スマホ横',844,390,true],['PC',1280,720,false]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(300);
 await p.evaluate(t=>{device=t?'touch':'pc';cfg.fog=false;cfg.map='平原';cpuBuy=()=>{};start(true,[3,0],[0]);for(const u of units){u.order={k:'hold',x:u.x,y:u.y}}window.U=units.find(u=>u.team===0&&u.i===3);paused=false},touch);await p.waitForTimeout(700);
 const st=()=>p.evaluate(()=>{const r=cmdbar.getBoundingClientRect(),vis=e=>!!e.offsetParent,k=cam.z*tiltOf(),tab=document.getElementById('cmdSel');return{orders:[...cmdbar.querySelectorAll('[data-k]')].filter(vis).length,tools:[...cmdbar.querySelectorAll('button:not([data-k])')].filter(vis).length,top:tab.offsetParent?tab.getBoundingClientRect().top:r.top,h:r.height,l:r.left,r:r.right,b:r.bottom,ux:innerWidth/2+(U.x-cam.x)*cam.z,uy:innerHeight/2+(U.y-cam.y)*k,mapB:innerHeight/2+(H-cam.y)*k,mapT:innerHeight/2-cam.y*k,hud:hudEl.getBoundingClientRect().bottom,n:getSel().length,small:[...cmdbar.querySelectorAll('button,select')].filter(e=>vis(e)&&e.getBoundingClientRect().height<43.5).length}});
 let s=await st();assert.equal(s.orders,0,name+' 未選択では命令なし');assert.equal(s.tools,touch?0:3,name+' 未選択のバー（スマホは出さない）');
 const tap=(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y);
 // 地図の下端へ寄せる：未選択でも、選択後のバーに隠れない位置まで動く
 await p.evaluate(()=>{U.x=U.px=W*.4;U.y=U.py=H-40;U.order={k:'hold',x:U.x,y:U.y};cmdView={x:U.x,y:1e6,zoom:3}});await p.waitForTimeout(200);
 const low=await st();
 // 見える範囲ぎりぎりの下にユニットを置いてタップ → 命令が出て、カメラがずれてバーの上に見える
 await p.evaluate(()=>{const k=cam.z*tiltOf();cmdView.y=U.y-(cmdbar.getBoundingClientRect().top-25-innerHeight/2)/k});await p.waitForTimeout(150);
 s=await st();await tap(s.ux,s.uy);await p.waitForTimeout(900);s=await st();
 assert.equal(s.n,1,name+' 選択');assert.ok(s.orders>=8,name+' 命令が出る');assert.ok(s.uy<s.top,`${name} 選んだユニットがバーの上 ${s.uy}<${s.top}`);
 assert.ok(s.l>=0&&s.r<=w&&s.b<=h,name+' はみ出しなし');if(touch){assert.equal(s.small,0,name+' 44px');assert.ok(s.h<=(h>w?112:62),name+' バーの高さ '+s.h)}
 assert.ok(low.mapB<=s.top+1,`${name} 地図の下端 ${low.mapB}<=${s.top}`);
 await p.evaluate(()=>{cmdView.y=-1e6});await p.waitForTimeout(150);s=await st();assert.ok(s.mapT>=s.hud,name+' 上端もHUDの外');
 // 拡大中は四隅が見えている範囲の中央まで来る。全体表示では地図が画面に残る（v0.62.0）
 for(const [cx,cy] of [[0,0],[1,0],[0,1],[1,1]]){const q=await p.evaluate(async([cx,cy])=>{cmdView={x:cx?1e6:-1e6,y:cy?1e6:-1e6,zoom:2};draw();const a=[innerWidth/2+(cx*W-cam.x)*cam.z,innerHeight/2+(cy*H-cam.y)*cam.z*tiltOf(),innerWidth/2,(cmdPad.t+innerHeight-cmdPad.b)/2];cmdView={x:cx?1e6:-1e6,y:H/2,zoom:1};draw();return[...a,innerWidth/2+(0-cam.x)*cam.z,innerWidth/2+(W-cam.x)*cam.z]},[cx,cy]);
  assert.ok(Math.abs(q[0]-q[2])<1&&Math.abs(q[1]-q[3])<1,name+' 端が中央 '+q);assert.ok(Math.abs(q[4]+q[5]-w)<1,name+' 全体表示は中央のまま '+q)}
 // ズームボタン：選択ユニットが隠れない中央へ
 await p.evaluate(()=>{cmdView.zoom=1;cycleZoom()});await p.waitForTimeout(200);s=await st();assert.ok(s.uy>s.hud&&s.uy<s.top,name+' ズーム');
 // 解除で命令が消え、カメラは動かない
 const y0=await p.evaluate(()=>cam.y);await p.locator('#cmdbar').getByRole('button',{name:'解除',exact:true}).click();await p.waitForTimeout(200);s=await st();assert.equal(s.orders,0);assert.ok(Math.abs(await p.evaluate(()=>cam.y)-y0)<1,name+' 解除でカメラが動かない');
 // 移動先・攻撃相手を指定したら選択が外れる。待機・撤退・自由行動でも外れ、失敗と撤退条件の変更では残る（v0.60.1）
 const at=q=>p.evaluate(q=>{const k=cam.z*tiltOf();return[innerWidth/2+(q[0]-cam.x)*cam.z,innerHeight/2+(q[1]-cam.y)*k]},q);
 const sel=()=>p.evaluate(()=>{hide();U.x=U.px=700;U.y=U.py=500;U.order={k:'hold',x:700,y:500};window.E=units.find(u=>u.team===1);E.x=E.px=780;E.y=E.py=500;E.hp=1e4;E.order={k:'hold',x:780,y:500};cmdView={x:700,y:500,zoom:3};multiSelect=false;chosen=[U];pendingCmd=null;refreshCmdbar()}).then(()=>p.waitForTimeout(150));
 const got=()=>p.evaluate(()=>[U.order.k,getSel().length,pendingCmd,U.order.uid===E.id]);
 await sel();await tap(...await at([700,560]));await p.waitForTimeout(100);assert.deepEqual(await got(),['move',0,null,false],name+' 移動で解除');
 await sel();await tap(...await at(await p.evaluate(()=>[E.x,E.y])));await p.waitForTimeout(100);assert.deepEqual(await got(),['attack',0,null,true],name+' 攻撃で解除');
 await sel();await p.locator('#cmdbar [data-k=defend]').click();await tap(...await at([700,560]));await p.waitForTimeout(100);assert.deepEqual(await got(),['defend',0,null,false],name+' 防衛ボタンで解除');
 for(const k of ['hold','retreat','free']){await sel();await p.evaluate(k=>{U.order={k:k==='hold'?'free':'hold',x:U.x,y:U.y}},k);await p.locator(`#cmdbar [data-k=${k}]`).click();assert.deepEqual((await got()).slice(0,3),[k,0,null],name+' '+k+' で解除')}
 await sel();await p.selectOption('#cmdRetreat','50');assert.equal((await got())[1],1,name+' 撤退条件では残る');
 if(!touch){await sel();await p.evaluate(()=>{pendingCmd='retreat';commandTap({x:700,y:560},false,false)});assert.deepEqual((await got()).slice(0,3),['retreat',0,null],'パッドの撤退で解除')}
 await sel();await p.evaluate(()=>{cmdButton('follow');selected=U;commandTap({x:700,y:560},false,false)});assert.deepEqual((await got()).slice(0,3),['hold',1,'follow'],name+' 失敗では残る');
 if(!touch){await sel();await p.keyboard.down('Shift');await tap(...await at([700,560]));await p.keyboard.up('Shift');await p.waitForTimeout(100);assert.deepEqual((await got()).slice(0,2),['move',1],'Shift では残る')}
 // 命令の指定待ちのまま選択ユニットが失われたら取り消す
 await p.evaluate(()=>{chosen=[U];refreshCmdbar();cmdButton('move');U.hp=0});await p.waitForTimeout(250);assert.deepEqual(await p.evaluate(()=>[pendingCmd,cmdbar.classList.contains('idle')]),[null,true]);
 // パッドのカーソルは下端まで行ってもバーに隠れない
 if(!touch){await p.evaluate(()=>{device='pad';window.getPad=()=>({index:0,id:'t',axes:[0,1,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});cursor={x:W/2,y:H-200};cmdView={x:W/2,y:H/2,zoom:3}});await p.waitForTimeout(2500);
  const q=await p.evaluate(()=>[device,cursor.y>=H-1,innerHeight/2+(cursor.y-cam.y)*cam.z*tiltOf(),cmdbar.getBoundingClientRect().top]);assert.equal(q[0],'pad');assert.ok(q[1]&&q[2]<=q[3],'パッドのカーソル '+q)}
 assert.deepEqual(errs,[]);console.log(name,'OK',Math.round(s.h));await ctx.close()}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
