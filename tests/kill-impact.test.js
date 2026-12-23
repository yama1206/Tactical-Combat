// 大物を倒した手ごたえ（v0.78.0）: node tests/kill-impact.test.js （SHOT=dir で画像保存）
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const URL='file://'+path.resolve(__dirname,'../index.html'),SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});try{
for(const[name,w,h,touch]of[['390x844',390,844,true],['844x390',844,390,true],['PC',1280,720,false]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(URL);await p.waitForTimeout(400);await p.mouse.click(5,5);
 // frame を止めて、1コマずつ進める
 await p.evaluate(t=>{requestAnimationFrame=()=>0;window.T0=performance.now();window.step=(n=1)=>{for(let k=0;k<n;k++)frame(T0+=20)};
  window.setup=(foe,by=0,o={})=>{device=t?'touch':'pc';cfg.fog=!!o.fog;cfg.map='平原';cfg.shake=o.shake??50;cfg.killSlow=o.slow??true;cfg.speed=o.speed||1;cpuBuy=()=>{};think=()=>{};act=()=>{};start(false,[3,3],[3,3,3]);step(2);
   const e=units.find(u=>u.team===1);e.i=foe;e.r=unitR(foe);e.hp=T[foe][2];e.x=o.x??W/2;e.y=H/2;e.px=e.x;e.py=e.y;for(const u of units)if(u.team===0)u.x=u.px=300;if(o.far){mode='command';cmdView={x:300,y:H/2,zoom:4}}else{mode='command';cmdView={x:W/2,y:H/2,zoom:1}}step(2);window.E=e;return e};
  window.kill=(by=0)=>{E.hp=0;E.lastBy=by;step(1)};window.rate=()=>{const a=elapsed,b=T0;step(1);return Math.round((elapsed-a)/((T0-b)/1000)*100)/100}},touch);
 const q=f=>p.evaluate(f);
 // 重戦車・戦艦はスローと揺れ。時間がたつと元の速さに戻る
 let r=await q(()=>{setup(4);kill();const a=[rate(),shakeXY().some(v=>v)];step(60);return[...a,rate(),shakeXY().join()]});assert.deepEqual(r,[.25,true,1,'0,0'],name+' 重戦車');
 r=await q(()=>{setup(3);kill();return[rate(),hitFx.sh]});assert.deepEqual(r,[1,0],name+' 軽戦車は演出なし');
 r=await q(()=>{setup(4,0,{speed:2});kill();const a=rate();step(60);return[a,rate(),speed]});assert.deepEqual(r,[.5,2,2],name+' 2倍と両立');
 assert.deepEqual(await q(()=>[T.findIndex(t=>t.boss===1),T.findIndex(t=>t.boss===2),0,3,4,8,12,17].map(bigOf)),[2,1,0,0,1,1,2,2],name+' 大物の基準');
 // 相手どうし・自分側の損失・画面外・見えない敵・設定オフ
 r=await q(()=>{setup(4);E.team=0;kill(4);return[rate(),hitFx.sh]});assert.deepEqual(r,[1,0],name+' 自軍の損失');
 r=await q(()=>{setup(4,0,{far:true,x:W-100});kill();return[rate(),hitFx.sh]});assert.deepEqual(r,[1,0],name+' 画面外');
 r=await q(()=>{setup(4,0,{fog:true});kill();return[rate(),hitFx.sh]});assert.deepEqual(r,[1,0],name+' 見えない敵');
 r=await q(()=>{setup(4,0,{slow:false});kill();const a=[rate(),hitFx.sh>0];setup(4,0,{shake:0});kill();return[...a,rate(),shakeXY().join()]});assert.deepEqual(r,[1,true,.25,'0,0'],name+' 設定オフ');
 // 続けて倒してもスローは続かない
 r=await q(()=>{setup(4);kill();step(40);const u=units.find(u=>u.team===1);u.i=4;u.x=W/2;u.y=H/2;E=u;kill();return[rate(),hitFx.sh>0]});assert.deepEqual(r,[1,true],name+' 連続');
 // 停止・メニュー中は演出の残り時間も止まり、照準の基準（cam）は揺れない
 r=await q(()=>{setup(4);const x=cam.x;kill();const c0=cam.x===x;toggleStop();const a=hitFx.slow,e=elapsed;step(30);const s=hitFx.slow===a&&elapsed===e;toggleStop();const k=rate();menu();const m=hitFx.slow;step(30);const t=hitFx.slow===m;hide();return[c0,s,k,t]});assert.deepEqual(r,[true,true,.25,true],name+' 停止・メニュー');
 // 次の試合に残らない
 r=await q(()=>{setup(4);kill();exitBattle();step(1);return[hitFx.slow,hitFx.sh,hitFx.ids.size]});assert.deepEqual(r,[0,0,0],name+' 終了後');
 // オンライン：ホストはスローなしで揺れだけ。参加者へは倒した側にだけ「自分の撃破」と伝わる
 r=await q(()=>{setup(4);net.role='host';net.seats=[];kill();const out=[killSlow(),hitFx.sh>0,...[0,1].map(t=>netSnap(t).ef.find(e=>e[7]).slice(7,9).join())];const sn=netSnap(0);net.role=null;effects=sn.ef.map(a=>({x:a[0],y:a[1],r:a[2],t:a[3],dur:a[4],big:a[7]||0,by:a[8],kid:a[9]}));out.push(effects.filter(e=>myBig(e)).length);return out});assert.deepEqual(r,[1,true,'1,0','1,-1',1],name+' オンライン');
 // 音
 if(await p.evaluate(()=>typeof SND!=='undefined')){r=await q(async()=>{await new Promise(r=>setTimeout(r,1500));const n=()=>SND.stats.played.exXL||0;const a=n();setup(12,0,{x:W/2+60});kill();const b=n();step(5);return[b-a,n()-b,SND.state]});assert.deepEqual(r.slice(0,2),[1,0],name+' 音は1回 '+JSON.stringify(r))}
 if(SHOT){await q(()=>{cfg.speed=1;setup(12);cmdView.zoom=2.5;step(2);kill();step(16)});await p.screenshot({path:`${SHOT}/${name}-kill.png`})}
 // 設定画面
 await q(()=>{exitBattle();settings()});const lab=p.locator('#panel label',{hasText:'大物を倒した時のスロー'});await lab.scrollIntoViewIfNeeded();const bx=await lab.boundingBox();assert.ok(bx.x>=0&&bx.x+bx.width<=w,name+' 設定のはみ出し');await lab.locator('input').click();assert.equal(await q(()=>JSON.parse(localStorage.tc).killSlow),!(await q(()=>!cfg.killSlow)),name);
 if(SHOT)await p.screenshot({path:`${SHOT}/${name}-settings.png`});
 assert.deepEqual(errs,[]);console.log(name,'OK');await ctx.close()}
// 「視差効果を減らす」の端末では揺らさない
{const ctx=await b.newContext({reducedMotion:'reduce'}),p=await ctx.newPage();await p.goto(URL);assert.equal(await p.evaluate(()=>calmFx.matches),true);console.log('reduced OK')}
// 2つの画面をつないだオンライン：参加者が倒したら参加者だけ揺れ、時間はどちらも遅くならない
{const fs=require('fs'),root=path.resolve(__dirname,'..'),srv=require('http').createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(e?'':d)}));await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 try{const ctx=await b.newContext(),H=await ctx.newPage(),G=await ctx.newPage(),errs=[];for(const p of[H,G]){p.setDefaultTimeout(15000);p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?net=local`)}
 await H.evaluate(()=>{cfg.map='平原';cfg.fog=false;cfg.funds=50000;netHost()});await H.waitForFunction(()=>net.state==='open');const code=await H.evaluate(()=>net.code);await G.evaluate(c=>netJoin(c),code);await H.waitForFunction(()=>net.seats.some(s=>s.kind==='guest'));await G.waitForFunction(()=>net.state==='lobby');
 for(const p of[H,G])await p.evaluate(()=>{formPicks=[4,3,0];netReady()});await G.waitForFunction(()=>running&&net.gotSnap);
 for(const p of[H,G])await p.evaluate(()=>{mode='command';cmdView={x:W/2,y:H/2,zoom:1};window.mx=0;window.slow=0;const f=hitTick;hitTick=d=>{f(d);mx=Math.max(mx,hitFx.sh);if(killSlow()<1)slow++}});
 await H.evaluate(()=>{const u=units.find(u=>u.team===0&&u.i===4);u.lastBy=net.seats.findIndex(s=>s.kind==='guest');u.hp=0});await G.waitForFunction(()=>mx>0);await H.waitForTimeout(500);
 assert.deepEqual([await H.evaluate(()=>[mx,slow]),await G.evaluate(()=>[mx>0,slow,hitFx.ids.size])],[[0,0],[true,0,1]],'2画面');assert.deepEqual(errs,[]);console.log('2画面オンライン OK')}finally{srv.close()}}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
