// 試合中のイベント（補給物資・嵐・強い中立部隊）: node tests/events.test.js（SHOT=出力先 で画像保存）
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
const P={viewport:{width:390,height:844},hasTouch:true,isMobile:true},L={viewport:{width:844,height:390},hasTouch:true,isMobile:true};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch(),errors=[],url=`http://127.0.0.1:${server.address().port}/index.html?net=local`;
const open=async(o,ctx)=>{const p=await(ctx||browser).newPage(ctx?undefined:o);p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>typeof evTick==='function'&&typeof SND!=='undefined'&&typeof rndMenu==='function');return p};
// 時間は update() を直接回して進める。lone=両軍の戦車1体ずつだけにして、考えさせない
const setup=(p,teams=2)=>p.evaluate(teams=>{cfg.fog=false;cfg.events=true;cfg.map='河川';setOpt('teams',teams);start(false,[0]);shoot=window.realShoot||(window.realShoot=shoot);const real=window.realUpdate||(window.realUpdate=update),rt=window.realThink||(window.realThink=think);update=()=>{};think=rt;
 window.step=s=>{for(let k=0;k<Math.round(s*30)&&running;k++)real(1/30)};window.mk=(i,t,x,y)=>{const u=spawn(i,t,x,y);u.order={k:'hold',x,y};return u};
 window.realDeploy=window.realDeploy||deployTick;window.lone=()=>{think=u=>{if(u.team===NEU)rt(u)};deployTick=()=>{};cpuBuy=()=>{};units=[];unitMap=new Map();incoming=[];queue=[];reserve=noTeams();money=[1e4,1e4,1e4,1e4];for(const t of TMS()){const h=hqOf(t);mk(3,t,h.x,h.y)}};
 window.force=k=>{ev=null;evSt.next=1e9;step(.1);const r=evPick;evPick=()=>k;evSt.next=0;step(.05);evPick=r;return ev&&ev.k===k}},teams);
try{
 const p=await open({viewport:{width:1280,height:800}});await setup(p);
 // 最初のイベントは60〜90秒。予告→開始→終わりの順で、同じ種類は続かない
 let r=await p.evaluate(()=>{lone();step(59);const early=!!ev;const log=[];let last='';for(let k=0;k<1500&&running;k++){step(.5);const s=ev?ev.k+(ev.on?'!':'?'):'';if(s!==last){log.push(s);last=s}}return{early,log,first:evSt.next}});
 assert.equal(r.early,false);const seq=r.log.filter(s=>s.endsWith('?')).map(s=>s.slice(0,-1));assert(seq.length>=4,r.log.join());seq.forEach((k,i)=>i&&assert.notEqual(k,seq[i-1]));assert(!seq.includes('storm'));assert(seq.includes('supply')&&seq.includes('elite'));
 // 場所：全マップで両司令部からほぼ同じ遠さ、車両で行ける
 r=await p.evaluate(()=>MAP_NAMES.filter(n=>mapSides(n)===2).map(n=>{cfg.map=n;start(false,[0]);const a=[];for(let k=0;k<4;k++){const q=evSpot();if(!q)return[n,null];const d=[0,1].map(t=>dist(hqOf(t),q));a.push(Math.abs(d[0]-d[1])/(d[0]+d[1]));if(!(terrainSpeed(1,q.x,q.y)>0))return[n,'bad']}return[n,Math.max(...a)]}));
 console.log(r.map(([n,v])=>n+':'+(typeof v==='number'?v.toFixed(2):v)).join(' '));for(const[n,v]of r)assert(typeof v==='number'&&v<.15,n+v);
 r=await p.evaluate(()=>MAP_NAMES.filter(n=>mapSides(n)===4).map(n=>{cfg.teams=4;cfg.map=n;start(false,[0]);const q=evSpot();return[n,NT,!!q]}));assert(r.length&&r.every(x=>x[1]===4&&x[2]),JSON.stringify(r));
 // 補給物資：3秒で回収、敵がいると止まる、3種類の中身
 await setup(p);r=await p.evaluate(()=>{const out={};for(const g of Object.keys(EV_GOODS)){lone();shoot=()=>{};force('supply');ev.r=g;step(13);out[g]={on:ev.on};const a=mk(0,0,ev.x-20,ev.y);a.hp=50;shog[0].g=0;const m=money[0];step(1);const e=mk(0,1,ev.x+20,ev.y);const p1=ev.p;step(2);out[g].stop=Math.abs(ev.p-p1)<.05;units=units.filter(u=>u!==e);unitMap.delete(e.id);step(2.5);Object.assign(out[g],{end:!ev,m:Math.round(money[0]-m),hp:a.hp,g:shog[0].g})}return out});
 for(const g in r){assert(r[g].on&&r[g].stop&&r[g].end,g+JSON.stringify(r[g]))}assert(r.funds.m>=5000&&r.repair.m<5000&&r.gauge.m<5000);assert(r.repair.hp>=97&&r.funds.hp<97,JSON.stringify(r));assert(r.gauge.g>=4&&r.funds.g<1);
 // 航空機では回収できない。誰も取らなければ消える
 r=await p.evaluate(()=>{lone();force('supply');step(13);mk(7,0,ev.x,ev.y);step(5);const a=ev.p;step(60);return[a,!!ev]});assert.deepEqual(r,[0,false]);
 // 自動の部隊は取りに行く（両軍とも。直接の命令が出ている部隊は動かない）
 await setup(p);r=await p.evaluate(()=>{lone();think=realThink;const n=nextId;force('supply');const q=[-1,1].map((d,t)=>{const u=spawn(3,t,clamp(ev.x+d*260,60,W-60),ev.y);return u});const h=mk(3,0,clamp(ev.x-200,60,W-60),clamp(ev.y+90,60,H-60));const hx=h.x;let near=[1e9,1e9];for(let k=0;k<60&&ev;k++){step(.5);if(ev)q.forEach((u,t)=>near[t]=Math.min(near[t],dist(u,ev)))}return{near,held:Math.abs(h.x-hx)<40}});assert(Math.min(...r.near)<60,JSON.stringify(r));assert(r.held);
 // 嵐：航空機は攻撃・出撃できず、動きは半分。終わると戻る
 await setup(p);r=await p.evaluate(()=>{lone();const h=mk(7,0,500,500);force('storm');const w=ev.on;const fire=()=>{h.cd=0;return shoot(h,0)};const f0=fire();const d=()=>{h.x=500;move(h,1,0,.5);return h.x-500};const d0=d();step(11);const on=evStorm(),f1=fire(),d1=d(),tank=units.find(u=>u.i===3);tank.cd=0;const ft=shoot(tank,0);const n=i=>units.filter(u=>u.team===0&&u.i===i).length,a0=n(7),g0=n(3),r0=n(2);reserve[0]=[resEntry(7,250),resEntry(2,180)];money[0]=1e5;buy(7,0,bases.findIndex(b=>b.team===0&&b.type==='空港'));buy(3,0,bases.findIndex(b=>b.team===0&&b.type==='工場'));for(const q of queue)q.left=.1;
  deployTick=realDeploy;const man=deployEntry(0,0);step(4);const held=n(7)===a0,label=prodTime(queue.find(q=>q.i===7)),went=n(3)>g0&&n(2)>r0;step(36);return{w,f0,on,f1,ft,ratio:d1/d0,held,went,man,label,after:evStorm(),f2:fire(),out:n(7)>=a0+2}});
 assert.deepEqual({...r,ratio:Math.round(r.ratio*10)/10},{w:false,f0:true,on:true,f1:false,ft:true,ratio:.5,held:true,went:true,man:'storm',label:'嵐で待機',after:false,f2:true,out:true});
 // 嵐の間、自動の航空機は空港へ下がる
 r=await p.evaluate(()=>{lone();const b=bases.find(b=>b.team===0&&b.type==='空港');const h=mk(8,0,900,500),q=mk(7,0,900,400);h.order={k:'free'};q.order={k:'free'};force('storm');step(10.2);think=realThink;const d0=[dist(h,b),dist(q,b)];step(20);return{d0,d1:[dist(h,b),dist(q,b)],land:h.landed}});assert(r.d1.every((d,i)=>d<120),JSON.stringify(r));
 // 中立部隊：両軍を攻撃し、倒した軍に資金。戦績・勝敗・占領に影響しない
 await setup(p);r=await p.evaluate(()=>{lone();force('elite');step(13);const n=ev.n,us=ev.us;const t=us.map(u=>u.team);const a=[mk(4,0,clamp(ev.x-150,40,W-40),ev.y),mk(4,1,clamp(ev.x+150,40,W-40),ev.y)],h=a.map(u=>u.hp);step(12);const hurtBoth=a.map((u,i)=>u.hp<h[i]);const m=[...money],heavy=us.find(u=>u.i===4&&u.hp>0);hurt(heavy,1e6,1,undefined,4);step(.1);const gain=money.map((x,i)=>Math.round(x-m[i]));const tm=statRows().map(r=>r.k);const left=us.filter(u=>u.hp>0);for(const u of left)hurt(u,1e6,0,undefined,4);step(.1);return{n,t,hurtBoth,gain,tm,end:!ev,left:units.some(u=>u.team===NEU),run:running}});
 assert.equal(r.n,3);assert(r.t.every(x=>x===9));assert(r.hurtBoth.some(Boolean),JSON.stringify(r));assert(r.gain[1]>=5000&&r.gain[0]<1000,JSON.stringify(r));assert(r.tm.every(k=>k<8));assert(r.end&&!r.left&&r.run);
 // 時間が来たら去る（撃破には数えない）
 r=await p.evaluate(()=>{lone();force('elite');step(13);const n=units.length;step(121);return{n,after:units.length,ev:!!ev,neu:units.some(u=>u.team===NEU)}});assert.deepEqual([r.n-r.after,r.ev,r.neu],[3,false,false]);
 // 夜モードでも中立部隊は見える相手を撃つ
 r=await p.evaluate(()=>{cfg.fog=true;lone();force('elite');step(13);const u=mk(4,0,clamp(ev.x-140,40,W-40),ev.y),h=u.hp;step(8);cfg.fog=false;return u.hp<h});assert(r);
 // 起きないモード：設定なし・トレーニング・キャンペーン・チュートリアル
 r=await p.evaluate(()=>{const o=[];cfg.events=false;start(false,[0]);lone();step(200);o.push(!!ev);cfg.events=true;start(true,[0]);step(200);o.push(!!ev);camp={i:0,m:CAMP[0],saved:{...cfg},pending:[],waves:[],launch:true};o.push(evOn());camp=null;tut={};o.push(evOn());tut=null;o.push(evOn());training=false;rnd={kind:'daily'};o.push(evOn());rnd={kind:'boss'};o.push(evOn());rnd=null;o.push(evOn());return o});assert.deepEqual(r,[false,false,false,false,false,false,false,true]);
 // 本物のCPU戦を通しで回してもエラーが出ない（ランダム戦も）
 r=await p.evaluate(()=>{const o=[];for(const m of['河川','海岸線の攻防','rnd']){if(m==='rnd'){rndRunNew();rnd.launch=true;start(false,[0,3],rnd.st.force);rnd.launch=false}else{rndRestore();cfg.map=m;start(false,[0,3,7])}const s=new Set();for(let k=0;k<800&&running;k++){step(.5);if(ev)s.add(ev.k+ev.on)}o.push([m,Math.round(elapsed),[...s].join()])}rndRestore();return o});console.log(JSON.stringify(r));assert(r.some(x=>x[2]));
 await p.close();
 // 画面：はみ出し・重なりなし、押すと場所が映る、警告音
 for(const[name,o]of[['pc',{viewport:{width:1280,height:800}}],['portrait',P],['landscape',L],['small',{...P,viewport:{width:375,height:667}}]]){const p=await open(o),shot=n=>SHOT?p.screenshot({path:`${SHOT}/ev-${name}-${n}.png`}):null;
  if(o.hasTouch)await p.touchscreen.tap(5,5);else await p.mouse.click(5,5);await p.waitForTimeout(500);await setup(p);await p.evaluate(t=>{device=t?'touch':'pc';lone();mode='command'},!!o.hasTouch);
  for(const k of['supply','storm','elite'])for(const cap of[0,1]){
   if(!cap){await p.evaluate(k=>{ev=null;lone();if(k==='storm')mk(7,0,600,500);force(k)},k);await p.waitForTimeout(350);assert(await p.evaluate(()=>SND.stats.played.event>0));if(k==='supply')await p.evaluate(()=>step(10.5));await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>ev.k),k);await shot(k+'-warn');await p.evaluate(()=>step(ev.t+3))}
   await p.evaluate(cap=>{const F=bases[1];units=units.filter(u=>!u.capT);if(cap){const u=mk(0,1,F.x,F.y);u.capT=1;step(.5)}},cap);await p.waitForTimeout(400);
   const b=await p.evaluate(()=>{const q=e=>{const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}},B=q(evBtn);return{B,W:innerWidth,H:innerHeight,cap:capBtn.style.display,hit:[hudEl,mini,miniBtn,document.getElementById('sgFace'),cmdbar,capBtn].filter(e=>{const r=q(e);return r.w&&r.h&&r.l<B.r&&B.l<r.r&&r.t<B.b&&B.t<r.b}).map(e=>e.id)}});
   assert(b.B.w&&b.B.l>=0&&b.B.r<=b.W&&b.B.t>=0&&b.B.b<=b.H&&b.B.h>=44,name+k+JSON.stringify(b));assert.deepEqual(b.hit,[],name+k+cap+JSON.stringify(b));assert.equal(b.cap==='flex',!!cap);if(!cap||k==='supply')await shot(k+(cap?'-cap':''))}
  await p.evaluate(()=>{ev=null;lone();force('supply');step(13)});await p.waitForTimeout(300);await(o.hasTouch?p.tap('#evBtn'):p.click('#evBtn'));await p.waitForTimeout(400);
  assert(await p.evaluate(()=>{const x=(ev.x-cam.x)*cam.z+innerWidth/2,y=(ev.y-cam.y)*cam.z*tiltOf()+innerHeight/2;return cmdView.zoom>1&&x>0&&x<innerWidth&&y>0&&y<innerHeight}));await shot('near');
  await p.evaluate(()=>menu());await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>evBtn.style.display),'none');
  await p.evaluate(()=>{exitBattle();matchSetup('free');setupGo(2)});await p.waitForTimeout(200);await shot('setup');await p.evaluate(()=>[...panel.querySelectorAll('button')].find(b=>b.textContent==='なし').click());assert.equal(await p.evaluate(()=>cfg.events),false);assert(await p.evaluate(()=>panel.scrollWidth<=innerWidth));
  console.log(name,'OK');await p.close()}
 // 通信：参加者にも同じイベントが見え、軍の向きが入れ替わる
 const p2=await open({});r=await p2.evaluate(()=>{cfg.events=true;start(false,[0]);ev={k:'supply',on:true,t:20,x:900,y:500,r:'repair',by:0,p:1.5,us:[],n:0};const s=JSON.parse(JSON.stringify(netSnap(1)));spawn(4,NEU,900,500);const s2=JSON.parse(JSON.stringify(netSnap(1)));netApply(s2);const o=[s.ev,ev.by,ev.k,ev.r,units.filter(u=>u.team===NEU).length];evApply(['__proto__',1,1,1,1]);o.push(ev);evApply(0);o.push(ev);return o});
 assert.deepEqual(r.slice(1),[1,'supply','repair',1,null,null]);assert.equal(r[0][6],1);await p2.close();
 assert.deepEqual(errors,[]);console.log('events OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
