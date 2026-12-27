// 艦船・港・海戦マップ（v0.40.0）: node tests/naval.test.js
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
const names=['海岸線の攻防','内海の制海権'];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
const url=`http://127.0.0.1:${server.address().port}/index.html?net=local`,errors=[];
const partSim=async()=>{const page=await browser.newPage({viewport:{width:1280,height:800}});page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForTimeout(800);
const R=await page.evaluate(names=>{const out={},R0={};window.R0=R0;cfg.fog=false;cfg.funds=200000;cfg.deploy=16;cfg.cap=36;
 const step=(sec,f)=>{for(let k=0;k<sec*30&&running;k++){update(1/30);if(f)f(k)}};
 out.tempo=T[10][4]===110*.8&&T[12][6]===4/.8;out.art=[[10,'radar'],[10,'turret'],[11,'radar'],[11,'tubes'],[11,'turret'],[12,'turret'],[12,'bridge'],[12,'mast'],[12,'radar'],[12,'secondary'],[13,'periscope'],[14,'wheel'],[15,'rotor'],[15,'tail_rotor'],[16,'ramp'],[17,'radar']].every(([i,n])=>ART.img[i].main&&(i>=15||ART.img[i].mark)&&ART.img[i][n])&&!!BGART.base.port&&!!BGART.base.port_team;
 // 港の無いマップでは編成・生産できない
 cfg.map='平原';formation(false);out.noShipForm=panel.querySelectorAll('.units .ub').length===12;start(false,[12,0]);out.noShipStart=units.filter(u=>u.team===0).length===1&&units[0].i===0;running=false;
 for(const n of names){const r=out[n]={};cfg.map=n;formation(false);r.form=panel.querySelectorAll('.units .ub').length===18;
  start(false,[10,11,12,13,12,12,0,3,3]);paused=true;buildNav();
  r.spawnSea=units.filter(u=>shipI(u.i)&&u.team===0).length===6&&units.filter(u=>shipI(u.i)).every(u=>seaOk(u.x,u.y,u.r));
  r.noOverlap=units.every((u,i)=>units.slice(i+1).every(v=>layI(u.i)!==layI(v.i)||dist(u,v)>=u.r+v.r));
  r.ports=bases.filter(b=>b.type==='港').every(b=>terrainSpeed(1,b.x,b.y)>0&&terrainSpeed(0,b.x,b.y)>0&&dist(dockPt(b),b)<200&&seaExit(b,12)!==undefined);
  r.portTurn=bases.filter(b=>b.type==='港').map(portTurn).join()===(n===names[0]?'3,3,3':'0,2');
  r.land=[0,1].every(L=>bases.every(b=>findPath(L,bases[1].x,bases[1].y,b.x,b.y)?.length));
  const docks=bases.filter(b=>b.type==='港').map(dockPt);r.seaPath=docks.every(d=>findPath(2,docks[0].x,docks[0].y,d.x,d.y)?.length);
  // CPU同士で240秒：艦船は海から出ない、陸の部隊は海に入らない
  let bad=0,stuck=0,fired=0;const pos=new Map(),keep=end;window.__end=0;
  units.forEach(u=>{if(u.team===0)u.order={k:'free'}});
  step(240,k=>{if(k%15)return;for(const u of units){const g=groundAt(u.x,u.y);if(cls(u)===4?g!==6:cls(u)<2&&(g===6||g===7))bad++;if(cls(u)===4){if(u.cd>0)fired++;const q=pos.get(u.id);if(u.dest&&q&&Math.hypot(q.x-u.x,q.y-u.y)<2&&u.tgt==null){q.n++;stuck=Math.max(stuck,q.n)}else pos.set(u.id,{x:u.x,y:u.y,n:0})}}});
  r.bad=bad;r.stuckHalfSec=stuck;r.fired=fired;r.t=Math.round(elapsed);running=false}
 // 個別の仕組み
 const setup=(...L)=>{cfg.map='海岸線の攻防';start(true,[0]);money[1]=1e6;shog.forEach(s=>s.id='binwan');units=[];unitMap=new Map();mode='command';return L.map(([i,t,x,y])=>{const u=spawn(i,t,x,y);u.order={k:'hold',x,y};u.retreatAt=0;return u})};
 let[s,d]=setup([13,1,1200,200],[12,0,1000,200]);updateVis();const far=seen(s);[s,d]=setup([13,1,1200,200],[11,0,1050,200]);updateVis();out.subHidden=!far&&seen(s);
 [s,d]=setup([13,1,1200,200],[12,0,1000,200]);s.revealT=2;updateVis();out.subReveal=seen(s);
 out.subHit=[1,3,4,5,7,9,10,11,12,13].every(i=>canHit(i,13)>0)&&[0,2,6,8].every(i=>[10,11,12,13].every(j=>!canHit(i,j)))&&canHit(13,12)>0&&!canHit(13,3);
 // 見えない潜水艦に戦艦の弾は当たらず、見えていれば当たる
 const shellAt=vis=>{const[s,d]=setup([13,1,1200,200],[12,0,900,200]);updateVis();if(vis){s.revealT=2;updateVis()}d.order={k:'hold',x:900,y:200};splash(1200,200,48,0,12);return s.hp<T[13][2]};out.subUnseen=!shellAt(false)&&shellAt(true);
 // 相性：射程内で向かい合って撃ち合う（中央値ではなく6回中の勝ち数）
 const duel=(a,b,D)=>{let w=0;const ts=[];for(let k=0;k<6;k++){const[u,v]=setup([a,0,1200-D/2,200],[b,1,1200+D/2,200]);let t=0;while(u.hp>0&&v.hp>0&&t<120){update(1/30);t+=1/30;if(!running)break}if(u.hp>0&&v.hp<=0)w++;ts.push(Math.round(t))}return[w,ts.join()]};
 R0.duel={'駆逐艦>潜水艦':duel(11,13,220),'潜水艦>戦艦':duel(13,12,220),'戦艦>駆逐艦':duel(12,11,280),'駆逐艦>巡視艇':duel(11,10,210),'戦艦>巡視艇':duel(12,10,210),'駆逐艦>ヘリ':duel(11,7,200)};out.triangle=Object.values(R0.duel).every(x=>x[0]>=5);
 // 戦艦は距離に応じた時間、自走砲は追加1.5倍で約1.11秒
 out.shellTime=[[12,640/(485*1.2),640],[12,420/(485*1.2),420],[5,2/1.2/1.5,400]].every(([i,sec,D])=>{const[u]=setup([i,0,400,200],[12,1,1300,150]);shots=[];shoot(u,0,{x:400+D,y:200});const p=shots[0];let t=0;while(p.life>0&&t<5){update(1/30);t+=1/30}return Math.abs(t-sec)<.07});
 // 同じ時間走らせると潜水艦が一番進まない
 {const run=i=>{const[u]=setup([i,0,1000,200]);selected=u;mode='direct';keys={d:1};step(4);keys={};const m=u.x-1000;selected=null;mode='command';return Math.round(m)};R0.run=[10,11,12,13].map(run);out.subSlow=R0.run[3]>60&&R0.run.slice(0,3).every(m=>m>R0.run[3]*1.3)}
 {const[a,b]=setup([12,0,400,250],[12,1,1020,250]);b.cd=999;step(8);out.bbRange=T[12][5]===640&&T.every((t,i)=>i===12||t[5]<640)&&b.hp<900}
 out.airBal=canHit(11,7)>canHit(10,7)&&canHit(11,8)>canHit(10,8);
 // 巡視艇は駆逐艦から離れ、戦艦は潜水艦より駆逐艦を狙う。CPUは見えている敵艦に強い艦を選ぶ
 {const[p,x]=setup([10,0,1200,200],[11,1,1010,200]);p.order={k:'free'};x.cd=99;updateVis();step(6);R0.flee=[p.hp,p.x,p.y];out.patrolFlee=dist(p,x)>250}
 {const[b]=setup([12,0,1200,200],[13,1,1400,200],[11,1,1000,200]);units[1].revealT=2;updateVis();out.target=pickTarget(b,400)?.i===11}
 {const pk=i=>{setup([i,0,1200,200],[12,1,1290,200]);const o=units[1];o.i=0;units[0].revealT=2;units[0].vis=[true,true];reserve=[[],[]];return autoPick(1,'港')};out.counter=[13,12,11].map(pk).join()==='11,13,12'}
 [s,d]=setup([13,0,1020,200],[12,1,1200,200]);step(8);out.torpedo=d.hp<T[12][2];
 [s,d]=setup([12,0,1100,250],[4,1,1100,560]);d.hp=600;step(12);out.bombard=d.hp<600;
 [s,d]=setup([12,1,1000,150]);const h0=s.hp;shots.push({x:s.x-55,y:s.y-40,h:0,a:Math.PI/2,team:0,i:11,life:1,speed:450});s.hull=0;step(1);out.bowHit=s.hp<h0;
 // 命令・直接操作・修理・交代・生産・占領
 [s]=setup([11,0,700,200]);chosen=[s];issueCore('move',{x:1300,y:250});step(25);out.move=dist(s,{x:1300,y:250})<60;
 chosen=[s];issueCore('move',{x:1500,y:900});step(20);out.landOrder=groundAt(s.x,s.y)===6;
 [s]=setup([12,0,1200,300]);selected=s;mode='direct';keys={s:1};step(40);keys={};out.direct=groundAt(s.x,s.y)===6&&s.y>330;selected=null;mode='command';
 [s]=setup([12,0,700,200]);s.hp=300;s.order={k:'retreat'};cfg.repair=10;step(60);out.repair=s.hp>=T[12][2]-1;cfg.repair=2;Object.assign(s,dockPt(bases.find(b=>b.type==='港'&&b.team===0)));
 const port=bases.findIndex(b=>b.type==='港'&&b.team===0);selected=s;out.swapBase=swapBase(s)===bases[port];selected=null;
 out.buy=buy(11,0,port)==='ok'&&buy(3,0,port)==='nofac'&&buy(11,0,1)==='nofac';step(45);out.made=units.some(u=>u.i===11&&u.team===0);
 [s]=setup([0,1,bases[port].x,bases[port].y]);out.seal=sealed(bases[port]);
 const mid=bases.findIndex(b=>b.type==='港'&&b.team<0);[s]=setup([0,0,bases[mid].x,bases[mid].y]);step(11);out.capture=bases[mid].team===0;
 production(port);out.ui=panel.querySelectorAll('.prodUnits .ub').length===6;hide();book();out.book=panel.textContent.includes('潜水艦');running=false;
 return out},names);
console.log(JSON.stringify(R),JSON.stringify(await page.evaluate(()=>R0),null,1));return R};
// 表示：PC・スマホ縦横
const partView=async vp=>{const p=await browser.newPage({viewport:vp,hasTouch:vp.width!==1280});p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForTimeout(700);
 for(const n of names){await p.evaluate(n=>{running=false;cfg.quality='高';matchSetup('free');pickMap(n)},n);await p.waitForTimeout(80);if(SHOT&&n===names[0])await p.screenshot({path:`${SHOT}/setup-${vp.width}.png`});
  await p.evaluate(()=>{cfg.funds=200000;cfg.deploy=8;formation(false);[10,11,12,13].forEach(i=>formPicks.push(i));renderFormation()});await p.waitForTimeout(80);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(SHOT&&n===names[0])await p.screenshot({path:`${SHOT}/form-${vp.width}.png`});
  await p.evaluate(()=>{start(false,[10,11,12,13,3,0]);for(let k=0;k<30*14;k++)update(1/30)});await p.waitForTimeout(300);if(SHOT)await p.screenshot({path:`${SHOT}/cmd-${vp.width}-${names.indexOf(n)}.png`});
  await p.evaluate(()=>{selected=units.find(u=>u.i===12&&u.team===0)||selected;mode='direct'});await p.waitForTimeout(300);if(SHOT)await p.screenshot({path:`${SHOT}/direct-${vp.width}-${names.indexOf(n)}.png`});
  await p.evaluate(()=>{production(bases.findIndex(b=>b.type==='港'&&b.team===0))});await p.waitForTimeout(100);assert(await p.evaluate(()=>{const r=panel.firstElementChild.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&panel.querySelectorAll('.prodUnits .ub').length===6}));if(SHOT&&n===names[0])await p.screenshot({path:`${SHOT}/prod-${vp.width}.png`})}
 await p.close()}
// 通信：参加者も艦船を受け取り、敵の潜水艦は届かない
const partNet=async()=>{const ctx=await browser.newContext(),h=await ctx.newPage(),g=await ctx.newPage();for(const p of[h,g]){p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url)}
await h.evaluate(()=>{cfg.map='内海の制海権';cfg.fog=false;cfg.funds=50000;netHost()});await h.waitForFunction(()=>net.state==='open');const code=await h.evaluate(()=>net.code);await g.evaluate(c=>netJoin(c),code);await g.waitForFunction(()=>net.state==='lobby');
await h.evaluate(()=>{formPicks=[13,0];netReady()});await g.evaluate(()=>{formPicks=[11,0];netReady()});await g.waitForFunction(()=>running&&net.gotSnap&&selected);await g.waitForTimeout(600);
const net=await g.evaluate(()=>({own:units.some(u=>u.i===11&&u.team===0),sub:units.some(u=>u.i===13),port:bases.filter(b=>b.type==='港').map(b=>b.team)}));console.log('net',net);
await g.evaluate(()=>{selected=units.find(u=>u.i===11);mode='direct';keys.w=true});await g.waitForTimeout(1500);const moved=await h.evaluate(()=>{const u=units.find(u=>u.i===11),d=dockPt(bases.find(b=>b.type==='港'&&b.team===1));return dist(u,d)});console.log('guest moved',moved);
assert(net.own&&!net.sub);assert.deepEqual(net.port,[1,0]);assert(moved>15)};
const[R]=await Promise.all([partSim(),partNet(),...[{width:1280,height:800},{width:390,height:844},{width:844,height:390}].map(partView)]);
assert.deepEqual(errors,[]);
const walk=(o,p='')=>{for(const[k,v]of Object.entries(o)){if(v&&typeof v==='object')walk(v,p+k+'.');else if(k==='bad')assert.equal(v,0,p+k);else if(k==='stuckHalfSec')assert(v<30,p+k+v);else if(k==='fired')assert(v>0,p+k);else if(k!=='t')assert.equal(v,true,p+k)}};walk(R);
console.log('ALL OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
