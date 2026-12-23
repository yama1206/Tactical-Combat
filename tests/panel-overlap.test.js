// メニュー・生産画面に、ショーグンの顔とお知らせが重ならない（v0.62.1）: node tests/panel-overlap.test.js（SHOT=出力先 で画像保存）
const {chromium}=require('playwright');const path=require('path');const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
for(const [name,w,h,touch] of [['p',390,844,true],['s',375,667,true],['l',844,390,true],['ls',667,375,true],['pc',1280,720,false]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.resolve(__dirname,'../index.html'));await p.waitForTimeout(300);
 await p.evaluate(()=>{cfg.map='平原';cfg.shogun='nekketsu';cfg.foeShogun='nekketsu';cpuBuy=()=>{};start(true,[3,0],[0]);paused=false});await p.waitForTimeout(500);
 const st=()=>p.evaluate(()=>{const R=e=>{const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom}},hit=(a,b)=>a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b,T=R(toastEl),q=s=>[...panel.querySelectorAll(s)].filter(e=>e.offsetParent).map(R);return{face:getComputedStyle(document.getElementById('sgFace')).visibility==='visible'&&document.getElementById('sgFace').style.display!=='none',T,box:panel.firstElementChild&&R(panel.firstElementChild),stats:q('.prodStats').some(r=>hit(r,T)),btn:q('button').some(r=>hit(r,T))}});
 let s=await st();assert.ok(s.face,name+' 戦闘中は顔が出る');const y0=s.T.t;
 await p.evaluate(()=>{const k=bases.findIndex(b=>b.team===0&&b.type==='工場');production(k);toast('空港の封鎖が解けました')});await p.waitForTimeout(450);s=await st();console.log(name,JSON.stringify(s));
 if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/ov-${name}.png`});
 if(!process.env.PROBE){assert.ok(!s.face,name+' 生産画面では顔を隠す');assert.ok(!s.stats,name+' お知らせが資金に重ならない');assert.ok(!s.btn,name+' お知らせがボタンに重ならない');assert.ok(s.T.t>=0&&s.T.b<=h&&s.T.l>=0&&s.T.r<=w,name+' はみ出しなし');
 await p.evaluate(()=>{hide();toast('空港の封鎖が解けました')});await p.waitForTimeout(200);s=await st();assert.ok(s.face,name+' 閉じたら顔が戻る');assert.ok(Math.abs(s.T.t+s.T.b-2*h*.36)<3,name+' お知らせは元の位置');
 await p.evaluate(()=>menu());await p.waitForTimeout(150);s=await st();assert.ok(!s.face,name+' メニューでも隠す')}
 assert.deepEqual(errs,[]);await ctx.close()}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
