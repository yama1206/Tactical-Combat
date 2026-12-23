// 戦闘画面をスッキリ（v0.68.0）: node tests/clean-hud.test.js（SHOT=出力先 で画像保存）
const {chromium}=require('playwright');const path=require('path');const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
for(const [name,w,h,touch] of [['p',390,844,true],['s',375,667,true],['l',844,390,true],['pc',1280,720,false]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(300);
 await p.evaluate(t=>{device=t?'touch':'pc';cfg.fog=false;cfg.map='平原';cpuBuy=()=>{};start(true,[3,0],[0]);for(const u of units)u.order={k:'hold',x:u.x,y:u.y};window.U=units.find(u=>u.team===0&&u.i===3);U.x=U.px=800;U.y=U.py=500;U.order={k:'hold',x:800,y:500};paused=false},touch);await p.waitForTimeout(600);
 const shot=n=>process.env.SHOT?p.screenshot({path:`${process.env.SHOT}/clean-${name}-${n}.png`}):0;
 const st=()=>p.evaluate(()=>{const v=(r)=>[...r.querySelectorAll('button')].filter(e=>e.offsetParent).map(e=>e.innerText.trim()),r=cmdbar.getBoundingClientRect();return{hud:v(hudEl),bar:v(cmdbar),mode,sel:selected&&selected.id===U.id,h:r.height,in:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,prod:prodOpen}});
 const at=(x,y)=>p.evaluate(([x,y])=>[innerWidth/2+(x-cam.x)*cam.z,innerHeight/2+(y-cam.y)*cam.z*tiltOf()],[x,y]);
 const press=async(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y),btn=n=>{const l=p.locator('#hud button:visible,#cmdbar button:visible',{hasText:n});return touch?l.tap():l.click()};
 let s=await st();assert.equal(s.mode,'command');for(const n of ['指揮','指揮へ','生産','切替'])assert.ok(!s.hud.includes(n),name+' 上のバーに'+n+'なし '+s.hud);
 assert.deepEqual(s.bar,touch?[]:['複数選択','全選択','ズーム'],name+' 未選択のバー');await shot('0');
 await press(...await at(800,500));await p.waitForTimeout(400);s=await st();assert.ok(s.bar.includes('直接操作')&&s.bar.includes('移動')&&s.in,name+' 選択で直接操作が出る');assert.equal(s.bar.includes('ズーム'),!touch);assert.ok(!touch||s.h<=(h>w?112:62),name+' 高さ '+s.h);await shot('1');
 await btn('直接操作');await p.waitForTimeout(400);s=await st();assert.equal(s.mode,'direct');assert.ok(s.sel&&s.hud.includes('指揮へ')&&s.hud.includes('切替')&&!s.hud.includes('生産'),name+' 直接操作 '+s.hud);assert.deepEqual(s.bar,[]);await shot('2');
 await btn('指揮へ');await p.waitForTimeout(300);s=await st();assert.equal(s.mode,'command');assert.ok(!s.hud.includes('指揮へ'));
 // 全選択のあとは直接操作を出さない・解除でバーが消える
 await btn('全選択');await p.waitForTimeout(150);s=await st();assert.ok(!s.bar.includes('直接操作')&&s.bar.includes('移動'),name+' 複数では出ない');await btn('解除');await p.waitForTimeout(150);assert.equal((await st()).bar.includes('移動'),false);
 // 生産は工場を押して開く（全体表示のまま・指揮、直接操作の両方）
 const B=await p.evaluate(()=>{const b=bases.find(b=>b.team===0&&b.type==='工場');return[b.x,b.y]});await press(...await at(...B));await p.waitForTimeout(150);assert.ok((await st()).prod,name+' 工場を押して生産');await p.evaluate(()=>hide());
 if(touch){await p.evaluate(([x,y])=>{U.x=U.px=x+110;U.y=U.py=y;selected=U;mode='direct'},B);await p.waitForTimeout(600);await press(...await at(...B));await p.waitForTimeout(200);assert.ok((await st()).prod,name+' 直接操作中も工場で生産');await p.evaluate(()=>{hide();mode='command';chosen=[]});
  // コントローラー操作中はズームなどを出す
  await p.evaluate(()=>{document.body.classList.add('pad');pad=()=>{}});await p.waitForTimeout(150);assert.ok((await st()).bar.includes('ズーム'),name+' パッドではズームあり')}
 assert.deepEqual(errs,[]);console.log(name,'OK',Math.round(s.h));await ctx.close()}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
