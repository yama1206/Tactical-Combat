// スマホのミニマップ開閉（v0.61.0）: node tests/minimap-toggle.test.js（SHOT=出力先 で画像保存）
const {chromium}=require('playwright');const path=require('path');const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
for(const [name,w,h,touch] of [['p',390,844,true],['s',375,667,true],['l',844,390,true],['pc',1280,720,false]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(300);
 const start=()=>p.evaluate(()=>{cfg.map='平原';cpuBuy=()=>{};start(true,[3,0],[0]);paused=false});await start();await p.waitForTimeout(700);
 const st=()=>p.evaluate(()=>{const R=e=>{const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}};return{map:R(mini),btn:R(miniBtn),hud:R(hudEl),bar:R(cmdbar),mode,x:cmdView.x,y:cmdView.y,zoom:cmdView.zoom,W,H,open:miniOpen}});
 let s=await st();
 if(!touch){assert.ok(s.map.w>0&&s.btn.w===0,'PCは常に表示');assert.deepEqual(errs,[]);console.log(name,'OK');await ctx.close();continue}
 assert.ok(s.map.w===0&&s.btn.w>=44&&s.btn.h>=44,name+' アイコンだけ');assert.ok(s.btn.r<=w-7&&s.btn.r>w-20&&s.btn.t>=s.hud.b,name+' 右上');
 if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/mini-${name}-0.png`});
 for(const m of ['direct','command']){
  await p.evaluate(m=>{if(mode!==m)switchMode()},m);await p.locator('#miniBtn').tap();await p.waitForTimeout(300);s=await st();
  assert.ok(s.open&&s.map.w>140,name+' 開く');assert.ok(s.map.l>=0&&s.map.r<=s.btn.l&&s.map.t>=s.hud.b&&s.map.b<=h,name+' はみ出し・重なりなし '+JSON.stringify(s.map));
  assert.ok(await p.evaluate(()=>[...mg.getImageData(0,0,mini.width,mini.height).data].some(v=>v>150)),name+' 描かれている');
  if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/mini-${name}-${m}.png`});
  await p.locator('#miniBtn').tap();await p.waitForTimeout(150);s=await st();assert.ok(!s.open&&s.map.w===0&&s.mode===m,name+' アイコンで閉じる');
 }
 await p.evaluate(()=>{switchMode()});await p.locator('#miniBtn').tap();await p.waitForTimeout(200);s=await st();
 await p.touchscreen.tap(s.map.l+s.map.w*.6,s.map.t+s.map.h*.5);await p.waitForTimeout(200);s=await st();
 assert.ok(!s.open&&s.map.w===0&&s.mode==='command'&&Math.abs(s.x-s.W*.6)<s.W*.02&&s.zoom>=2,name+' 場所を選ぶと移動して閉じる '+JSON.stringify([s.x,s.W,s.mode]));
 await p.locator('#miniBtn').tap();await p.evaluate(()=>production());await p.waitForTimeout(150);s=await st();assert.ok(s.map.w===0&&s.btn.w===0,name+' メニュー中は隠す');await p.evaluate(()=>hide());await p.waitForTimeout(150);s=await st();assert.ok(s.map.w>0&&s.btn.w>0);await p.locator('#miniBtn').tap();
 // パッドのボタン操作でも選べる・次の試合は閉じて始まる
 assert.ok(await p.evaluate(()=>uiItems([document.getElementById('miniWrap')]).length===1));
 await p.locator('#miniBtn').tap();await p.evaluate(()=>{exitBattle()});await p.waitForTimeout(200);assert.deepEqual(await p.evaluate(()=>[miniOpen,miniBtn.style.display]),[false,'none']);
 await start();await p.waitForTimeout(200);assert.equal((await st()).open,false);
 assert.deepEqual(errs,[]);console.log(name,'OK');await ctx.close()}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
