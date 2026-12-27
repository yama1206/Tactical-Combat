// ゲームスピードと停止（v0.66.0）: node tests/game-speed.test.js （SHOT=dir で画像保存）
const {chromium}=require('playwright');const path=require('path');const assert=require('node:assert/strict');
const URL='file://'+path.resolve(__dirname,'../index.html'),SHOT=process.env.SHOT;
(async()=>{const b=await chromium.launch();try{
for(const [name,w,h,touch] of [['390x844',390,844,true],['375x667',375,667,true],['844x390',844,390,true],['667x375',667,375,true],['PC',1280,720,false]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(URL);await p.waitForTimeout(300);const shot=n=>SHOT?p.screenshot({path:`${SHOT}/${name}-${n}.png`}):null;
 const press=l=>touch?l.tap():l.click();
 await p.evaluate(t=>{device=t?'touch':'pc';cfg.fog=false;cfg.map='平原';cpuBuy=()=>{};start(false,[3,0],[0]);for(const u of units){u.order={k:'hold',x:u.x,y:u.y};u.cd=1e6}},touch);await p.waitForTimeout(300);
 const stop=p.locator('#hud .stopBtn'),spd=p.locator('#spdBtn');
 assert.equal(await p.evaluate(()=>stopped()),true,name+' 開始時は停止');await press(stop);
 // HUDのボタンが画面内・重ならない・44px
 const fit=()=>p.evaluate(()=>{const v=[...hudEl.children].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect());return{out:v.some(r=>r.left<0||r.right>innerWidth+.5||r.top<0),hit:v.some((a,i)=>v.some((b,j)=>j>i&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)),bottom:hudEl.getBoundingClientRect().bottom}});
 let f=await fit();assert.ok(!f.out&&!f.hit,name+' HUD '+JSON.stringify(f));
 if(touch)for(const l of[stop,spd]){const r=await l.boundingBox();assert.ok(r.width>=44&&r.height>=43.5,name+' 44px '+JSON.stringify(r))}
 // 速さ：ゲーム内の時間が倍率どおり進む
 const rate=()=>p.evaluate(()=>new Promise(res=>{let real=0;const e0=elapsed,f0=update,l0=performance.now();let used=0;const orig=stepGame;stepGame=d=>{used+=d;orig(d)};setTimeout(()=>{stepGame=orig;res((elapsed-e0)/used)},500)}));
 assert.ok(Math.abs(await rate()-.5)<.01,name+' 1倍');
 await press(spd);await p.waitForTimeout(100);const pk=await p.evaluate(()=>{const P=spdPick.getBoundingClientRect(),v=[...spdPick.children].map(e=>e.getBoundingClientRect());return{t:[...spdPick.children].map(e=>e.textContent).join(),in:P.left>=0&&P.right<=innerWidth&&P.top>=hudEl.getBoundingClientRect().bottom,small:v.some(r=>r.width<43.5||r.height<43.5),cut:[...spdPick.children].some(e=>e.scrollWidth>e.clientWidth+1),rows:new Set(v.map(r=>Math.round(r.top))).size}});
 assert.deepEqual(pk,{t:'0.25倍,0.5倍,0.75倍,1倍,1.5倍,2倍,3倍',in:true,small:false,cut:false,rows:1},name+' 一覧');await shot('pick');
 await press(spd);assert.equal(await p.locator('#spdPick').isVisible(),false,name+' もう一度押すと閉じる');await press(spd);await p.evaluate(()=>menu());await p.waitForTimeout(100);assert.equal(await p.locator('#spdPick').isVisible(),false,name+' メニューで閉じる');await p.evaluate(()=>hide());
 await press(spd);const at=[w/2,h*.6];touch?await p.touchscreen.tap(...at):await p.mouse.click(...at);assert.equal(await p.locator('#spdPick').isVisible(),false,name+' 戦場に触れると閉じる');
 for(const v of[.25,.5,.75,2,3,.5]){await press(spd);await press(p.locator('#spdPick button').filter({hasText:new RegExp('^'+v+'倍$')}));assert.equal(await p.locator('#spdPick').isVisible(),false);assert.equal(await spd.textContent(),v+'倍');const q=await rate();assert.ok(Math.abs(q-v*.5)<.01,`${name} ${v}倍 ${q}`)}
 // 停止：時間・資金・ユニットは止まり、生産の予約と命令はできる
 await press(stop);const st=()=>p.evaluate(()=>({e:elapsed,m:money.slice(),q:queue.map(q=>q.left),u:units.map(u=>[u.x,u.y])}));
 const a=await st();await p.waitForTimeout(400);assert.deepEqual(await st(),a,name+' 停止');assert.equal(await stop.textContent(),'再開');assert.match(await p.locator('#hudTime').textContent(),/停止中/);await shot('stopped');
 await p.evaluate(()=>production());await p.waitForTimeout(250);
 const ps=p.locator('.prodPanel .stopBtn');assert.equal(await ps.textContent(),'再開');
 const head=await p.evaluate(()=>{const r=[...document.querySelector('.prodHead').children].map(e=>e.getBoundingClientRect()),P=document.querySelector('.prodPanel');return{over:P.scrollHeight>P.clientHeight+1||P.scrollWidth>P.clientWidth+1,hit:r.some((a,i)=>i&&a.left<r[i-1].right-1),right:r.at(-1).right,wrap:document.querySelector('.prodHead h2').getBoundingClientRect().height}});
 assert.ok(!head.over&&!head.hit&&head.right<=w,name+' 生産画面 '+JSON.stringify(head));await shot('prod');
 const money0=a.m[0];await press(p.locator('.prodPanel [data-unit]').first());const s1=await st();assert.equal(s1.q.length,a.q.length+1,name+' 停止中の予約');assert.ok(s1.m[0]<money0);await p.waitForTimeout(300);assert.deepEqual((await st()).q,s1.q,name+' 停止中は生産が進まない');
 await press(ps);assert.equal(await ps.textContent(),'停止');await p.waitForTimeout(400);assert.ok((await st()).q[0]<s1.q[0],name+' 生産画面から再開');
 await press(ps);await p.evaluate(()=>hide());
 await p.evaluate(()=>{const u=units.find(u=>u.team===0);chosen=[u];window.X=u.x;window.U=u;issue('move',{x:u.x+200,y:u.y})});await p.waitForTimeout(300);
 assert.deepEqual(await p.evaluate(()=>[U.order.k,U.x===X]),['move',true],name+' 停止中の命令');
 // 停止中もカメラは動く。メニューを開いて戻っても停止のまま
 await p.evaluate(()=>{cmdView.zoom=1});await p.evaluate(()=>cycleZoom());await p.waitForTimeout(100);assert.ok(await p.evaluate(()=>cam.z)>0);
 await p.evaluate(()=>menu());await p.waitForTimeout(100);assert.equal(await p.locator('.spdRow button').count(),7);await shot('menu');await press(p.locator('.spdRow button',{hasText:/^2倍$/}));await p.evaluate(()=>hide());
 assert.deepEqual(await p.evaluate(()=>[stopped(),speed]),[true,2],name+' メニュー後も停止');
 await press(stop);await p.waitForTimeout(500);assert.ok(await p.evaluate(()=>U.x!==X),name+' 再開で動く');
 if(!touch){await p.keyboard.press('p');assert.equal(await p.evaluate(()=>stopped()),true);await p.keyboard.press('p');await p.keyboard.press('-');assert.equal(await p.evaluate(()=>speed),1.5);await p.keyboard.press('+');assert.equal(await p.evaluate(()=>speed),2)}
 // 次の試合：速さは引き継ぎ、停止して開始。設定は保存される
 await p.evaluate(()=>{toggleStop();start(false,[3],[0])});assert.deepEqual(await p.evaluate(()=>[stopped(),speed,JSON.parse(localStorage.tc).speed]),[true,2,2]);
 // キャンペーン中に変えても残る
 await p.evaluate(()=>{exitBattle();camp={i:0,m:CAMP[0],saved:{...cfg},pending:[],waves:[],launch:false};setSpeed(3);campRestore()});assert.deepEqual(await p.evaluate(()=>[cfg.speed,JSON.parse(localStorage.tc).speed]),[3,3],name+' キャンペーン');
 // 決着したら余分に進まない
 assert.equal(await p.evaluate(()=>{start(false,[3],[0]);toggleStop();let n=0;const u=update;update=d=>{n++;running=false};stepGame(.04);update=u;return n}),1);
 // チュートリアルは1倍・停止なし
 await p.evaluate(()=>tutStart());await p.waitForTimeout(150);assert.deepEqual(await p.evaluate(()=>{toggleStop();return[spdNow(),stopped(),getComputedStyle(document.querySelector('#hud .stopBtn')).display,getComputedStyle(spdBtn).display]}),[1,false,'none','none'],name+' チュートリアル');
 assert.deepEqual(errs,[]);console.log(name,'OK HUD下端',Math.round(f.bottom));await ctx.close()}
// オンライン：停止なし。ホストの速さが参加者に伝わる
{const p=await b.newPage();await p.goto(URL);await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{cfg.speed=3;net.role='host';start(false,[3],[0]);const s0=speed;setSpeed(2);toggleStop();const a=[s0,speed,frozen,cfg.speed];net.role='guest';speed=1;const sn={sp:2};try{netApply(sn)}catch{}toggleSpdPick();spdHud();return[...a,speed,spdBtn.disabled,getComputedStyle(document.querySelector('#hud .stopBtn')).display]});
 assert.deepEqual(r,[1,2,false,3,2,true,'none']);console.log('online OK')}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
