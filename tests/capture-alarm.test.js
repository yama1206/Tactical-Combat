// 拠点が占領されそうなときの警告（v0.64.0）: node tests/capture-alarm.test.js（SHOT=出力先 で画像保存）
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch(),errors=[];try{
const view=async(name,o,teams=2)=>{const p=await browser.newPage(o);p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${server.address().port}/index.html?net=local`);await p.waitForTimeout(600);
 if(o.hasTouch)for(let k=0;k<2;k++){await p.touchscreen.tap(5,5);await p.waitForTimeout(300)}else await p.mouse.click(5,5);await p.waitForTimeout(800);
 const shot=n=>SHOT?p.screenshot({path:`${SHOT}/cap-${name}-${n}.png`}):null,wait=async ms=>{await p.waitForTimeout(ms);await p.evaluate(async()=>{for(let k=0;k<3;k++)await new Promise(requestAnimationFrame)})};
 await p.evaluate(([touch,teams])=>{cfg.fog=false;if(teams>2)setOpt('teams',teams);start(false,[0]);
  // 描画だけ動かし、時間は update() を直接回して進める。敵味方とも考えさせず、その場に立たせる
  const real=update;window.step=s=>{for(let k=0;k<s*30&&running;k++)real(1/30)};update=()=>{};think=()=>{};act=()=>{};shoot=()=>{};
  device=touch?'touch':'pc';mode='command';chosen=[];units=[];unitMap=new Map();
  window.mk=(i,t,b,dx=0)=>{const u=spawn(i,t,b.x+dx,b.y);u.x=u.px=b.x+dx;u.y=u.py=b.y;u.order={k:'hold',x:u.x,y:u.y};return u};window.rm=u=>{units=units.filter(v=>v!==u);unitMap.delete(u.id)};
  window.F=bases.find(b=>b.team===0&&b.type==='工場');window.HQ=bases.find(b=>b.team===0&&b.type==='司令部');window.N=bases.find(b=>b.team<0);window.EF=bases.find(b=>b.team===1&&b.type==='工場');
  // CPUの出撃・生産を止め、決着しないよう遠くに両軍の戦車を置く
  deployTick=()=>{};incoming=[];queue=[];money=[1e4,0,0,0];mk(3,0,HQ,140);for(const t of TMS().slice(1))mk(3,t,bases.find(b=>b.team===t&&b.type==='司令部'));window.alarms=()=>SND.stats.played.alarm||0},[!!o.hasTouch,teams]);
 const st=()=>p.evaluate(()=>({n:capAlarms().length,vis:capBtn.style.display==='flex',txt:capBtn.innerText.replace(/\s+/g,' '),a:alarms()}));
 await wait(300);let s=await st();assert.deepEqual([s.n,s.vis,s.a],[0,false,0]);assert.equal(await p.evaluate(()=>SND.state),'running');
 // 中立の拠点を敵が取る・自軍が敵の拠点を取る・敵の車両が乗る：警告しない
 await p.evaluate(()=>{window.L=[mk(0,1,N),mk(0,0,EF),mk(3,1,F)];step(1)});await wait(200);s=await st();assert.deepEqual([s.n,s.vis,s.a],[0,false,0]);
 // 敵歩兵が自軍の工場に乗る：音・画面の札
 await p.evaluate(()=>{L.forEach(rm);window.E=mk(0,1,F);step(5)});await wait(300);s=await st();assert.equal(s.n,1);assert(s.vis);assert.match(s.txt,/工場 #\d+ 占領されそう 2[45]%/);assert.equal(s.a,1);await shot('far');
 // はみ出し・重なりなし、押せる大きさ
 const box=await p.evaluate(()=>{const q=e=>{const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}},B=q(capBtn);return{B,W:innerWidth,H:innerHeight,hit:[hudEl,mini,miniBtn,document.getElementById('sgFace'),cmdbar].filter(e=>{const r=q(e);return r.w&&r.h&&r.l<B.r&&B.l<r.r&&r.t<B.b&&B.t<r.b}).map(e=>e.id)}});
 assert(box.B.l>=0&&box.B.r<=box.W&&box.B.t>=0&&box.B.b<=box.H&&box.B.h>=44,JSON.stringify(box));assert.deepEqual(box.hit,[]);
 // 続いている間は約3.5秒ごとに鳴る
 await wait(3700);assert.equal((await st()).a,2);
 // 押すとその拠点が映る（直接操作中でも）
 await p.evaluate(()=>{selected=units.find(u=>u.team===0);mode='direct'});await wait(200);await shot('direct');await (o.hasTouch?p.tap('#capBtn'):p.click('#capBtn'));await wait(400);
 assert(await p.evaluate(()=>mode==='command'&&Math.hypot((F.x-cam.x)*cam.z,(F.y-cam.y)*cam.z*tiltOf())<60));assert(await p.evaluate(()=>{const r=capBtn.getBoundingClientRect(),x=(F.x-cam.x)*cam.z+innerWidth/2,y=(F.y-cam.y)*cam.z*tiltOf()+innerHeight/2;return x<r.left||x>r.right||y<r.top||y>r.bottom}));await shot('near');
 // 味方歩兵が乗って止まっている間は続く
 await p.evaluate(()=>{window.ally=mk(0,0,F,20);step(1)});await wait(200);assert.equal((await st()).n,1);
 // 敵を倒して味方の歩兵だけが残る（進み具合は減らずに止まる）：消える
 await p.evaluate(()=>{rm(E);step(.5)});await wait(1500);assert(await p.evaluate(()=>F.p>4));s=await st();assert.deepEqual([s.n,s.vis],[0,false]);
 await p.evaluate(()=>{rm(ally);window.E=mk(0,1,F);step(1)});await wait(200);assert.equal((await st()).n,1);
 // 敵がいなくなり、減り始めたら消えて鳴りやむ
 await p.evaluate(()=>{rm(E);step(.5)});await wait(200);s=await st();assert.deepEqual([s.n,s.vis],[0,false]);const a0=s.a;await wait(2500);assert.equal((await st()).a,a0);
 // 複数：司令部を先に出し、件数を付ける
 await p.evaluate(()=>{window.E=mk(0,1,F);window.E2=mk(0,1,HQ);step(1)});await wait(300);s=await st();assert.equal(s.n,2);assert.match(s.txt,/^! 司令部\s+ほか1 占領されそう/);assert(s.a>a0);await shot('two');
 // メニュー中は札を隠し、一時停止なら音も止まる
 await p.evaluate(()=>menu());await wait(200);const a1=(await st()).a;assert.equal((await st()).vis,false);await wait(2300);assert.equal((await st()).a,a1);await p.evaluate(()=>{hide();paused=false});
 // 取られたら消える
 await p.evaluate(()=>{rm(E2);HQ.p=0;step(20)});await wait(300);s=await st();assert.equal(await p.evaluate(()=>F.team),1);assert.deepEqual([s.n,s.vis],[0,false]);
 // 試合を抜けたら消える
 await p.evaluate(()=>{rm(E);mk(0,1,HQ);step(1)});await wait(200);assert.equal((await st()).n,1);await p.evaluate(()=>exitBattle());await wait(200);s=await st();assert.deepEqual([s.n,s.vis],[0,false]);
 console.log(name,'OK');await p.close()};
const P={viewport:{width:390,height:844},hasTouch:true,isMobile:true},L={viewport:{width:844,height:390},hasTouch:true,isMobile:true};
await view('pc',{viewport:{width:1280,height:800}});await view('portrait',P);await view('landscape',L);await view('small',{...P,viewport:{width:375,height:667}});await view('four',P,4);
assert.deepEqual(errors,[]);console.log('capture-alarm OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
