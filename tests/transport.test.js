// 輸送車・輸送ヘリ・輸送船・空母（v0.44.0）: node tests/transport.test.js（SHOT=フォルダ で画像保存）
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
const url=`http://127.0.0.1:${server.address().port}/index.html?net=local`,errors=[];
const open=async(o={viewport:{width:1280,height:800}})=>{const p=await browser.newPage(o);p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForTimeout(700);return p};
const partSim=async()=>{const page=await open();const R=await page.evaluate(()=>{const out={};cfg.fog=false;cfg.funds=200000;cfg.deploy=16;cfg.cap=36;
 const step=(sec,f)=>{for(let k=0;k<sec*30&&running;k++){update(1/30);if(f)f(k)}};
 const setup=(...L)=>{cfg.map='海岸線の攻防';start(true,[0]);money[1]=1e6;shog.forEach(s=>s.id='binwan');units=[];unitMap=new Map();mode='command';selected=null;chosen=[];paused=false;return L.map(([i,t,x,y])=>{const u=spawn(i,t,x,y);u.order={k:'hold',x,y};u.retreatAt=0;return u})};
 out.data=[[14,5000],[15,7000],[16,10000],[17,30000]].every(([i,c])=>T[i][1]===c)&&[14,15,16].every(i=>T[i][3]===T[2][3]&&T[i][5]===T[2][5]&&T[i][6]===T[2][6])&&canHit(17,7)>0&&canHit(17,8)>0&&[0,3,12].every(i=>!canHit(17,i))&&Math.min(...[10,11,12,16,17].map(i=>T[i][4]))>T[13][4];
 out.fac=facType(14)==='工場'&&facType(15)==='空港'&&facType(16)==='港'&&facType(17)==='港';
 // 輸送船のランプ：岸へ向いて止まると出る、沖向き・移動中は収納
 {const y0=(()=>{setup();for(let y=100;y<H-150;y+=10)if(groundAt(2000,y)===6&&groundAt(2000,y+70)!==6)return y})(),run=(u,f)=>{for(let k=0;k<60;k++){elapsed+=1/30;f&&f(k);rampOut(u)}return u.rmp},u={x:2000,y:y0,hull:Math.PI/2};out.ramp=run(u)===1&&(u.hull=-Math.PI/2,run(u)===0)&&(u.hull=Math.PI/2,run(u,k=>u.x+=2)===0)}
 // 載せられる区分・上限2体・載せたものごと載せられない
 const ok={14:[0,1],15:[0,1],16:[0,1,2,3,4,5,6,14],17:[7,8,9,15]};out.types=[14,15,16,17].every(c=>T.every((_,i)=>{const[a,b]=setup([c,0,1000,900],[i,0,1040,900]);return canCarry(a,b)===ok[c].includes(i)}));
 let[c,a,b,d,e]=setup([14,0,1200,1100],[0,0,1240,1100],[1,0,1200,1140],[0,0,1160,1100],[16,0,1200,300]);const n0=deployedCount(0);
 out.load=A('load',c.id)===2&&c.cargo.length===2&&units.length===3&&!unitMap.get(a.id)&&deployedCount(0)===n0;out.full=A('load',c.id)===0;out.nest=!canCarry(e,c);out.enemyLoad=(()=>{const x=spawn(0,1,1210,1100);return!canCarry(c,x)})();units=units.filter(u=>u.team===0);
 c.x=1400;out.unload=A('unload',c.id)===2&&c.cargo.length===0&&dist(a,c)<76&&dist(b,c)<76&&unitMap.get(a.id)===a&&terrainSpeed(0,a.x,a.y)>0&&dist(a,b)>=a.r+b.r;step(1);out.after=units.includes(a)&&!a.aboard;
 // ヘリは海の上では降ろせない／輸送船は沖では降ろせず、岸なら車両も降ろせる
 [c,a]=setup([15,0,1200,900],[0,0,1230,900]);A('load',c.id);c.x=1000;c.y=150;out.heliSea=A('unload',c.id)===0&&c.cargo.length===1;c.y=900;out.heliLand=A('unload',c.id)===1;
 [c,a]=setup([16,0,1000,150],[3,0,1000,240]);board(c,a);out.shipSea=A('unload',c.id)===0;const sh=seaNear({x:900,y:600});c.x=sh.x;c.y=sh.y;out.shipLand=A('unload',c.id)===1&&terrainSpeed(1,a.x,a.y)>0;
 // 空母：戦闘機とヘリを載せて発艦。発艦後は飛べる
 [c,a,b]=setup([17,0,1200,200],[8,0,1230,220],[7,0,1170,200]);out.cv=A('load',c.id)===2;out.deck=JSON.stringify(deckOf(c).sort())==='[7,8]';step(3);out.launch=A('unload',c.id)===2&&deckOf(c).length===0;const x0=a.x,y0=a.y;step(2);out.fly=Math.hypot(a.x-x0,a.y-y0)>20;
 // 対空だけ弱く撃つ
 [c,a]=setup([17,0,1200,200],[7,1,1200,330]);a.cd=99;step(4);out.aa=a.hp<T[7][2]&&a.hp>0;[c,a]=setup([17,0,1200,200],[12,1,1400,200]);a.cd=99;step(4);out.noShip=a.hp===T[12][2];
 [c,a]=setup([14,0,1200,1100],[0,1,1260,1100]);a.cd=99;selected=c;mode='direct';out.armed=shoot(c,0)===true;mode='command';selected=null;
 // 撃破されると一緒に失われる
 [c,a,b]=setup([14,0,1200,1100],[0,0,1230,1100],[0,0,1170,1100]);spawn(0,0,300,1200);A('load',c.id);const L0=(BR[0][0]?.loss)||0;c.hp=0;step(.1);out.lost=units.length===1&&(BR[0][0]?.loss)===L0+2;
 // 命令：離れた歩兵が輸送車へ乗り、指定地点で降りる
 [c,a,b]=setup([14,0,1000,1100],[0,0,1300,1100],[0,0,1300,1140]);chosen=[a,b];out.cmdShown=orderOk('board')&&!orderOk('unload');issueCore('board',{x:c.x,y:c.y});out.cmdBoard=a.order.k==='board'&&b.order.k==='board';step(12);out.boarded=c.cargo.length===2;chosen=[c];out.cmdShown2=orderOk('unload');issueCore('unload',{x:1500,y:1200});step(14,()=>{if(!cargoN(c)&&!out.drop)out.drop=Math.hypot(a.x-1500,a.y-1200)<140});out.drop=!!out.drop;
 // 輸送船：陸の戦車を岸まで迎えに行き、別の岸へ上陸
 [c,a]=setup([16,0,1000,150],[3,0,900,800]);chosen=[a];issueCore('board',{x:c.x,y:c.y});step(40);out.shipBoard=cargoN(c)===1;chosen=[c];issueCore('unload',{x:1700,y:620});let land=null;step(60,()=>{if(!cargoN(c)&&!land)land={x:a.x,y:a.y}});out.shipLanding=!!land&&land.x>1450&&terrainSpeed(1,land.x,land.y)>0;
 // 空母へ着艦の命令、地点を指定して発艦
 [c,a]=setup([17,0,1200,200],[8,0,1700,900]);chosen=[a];issueCore('board',{x:c.x,y:c.y});step(12);out.landing=cargoN(c)===1;chosen=[c];issueCore('unload',{x:600,y:900});step(.5);out.sortie=!cargoN(c)&&a.order.x===600;
 // 直接操作：ボタンとキー。乗ったら輸送車の操作へ移る。載せている間は交代できない
 [c,a]=setup([14,0,1200,1100],[0,0,1240,1100]);selected=a;mode='direct';cargoHud();const lb=document.getElementById('loadBtn'),ub=document.getElementById('unloadBtn');out.btnRide=lb.textContent==='乗る'&&lb.style.display===''&&ub.style.display==='none';lb.onclick();cargoHud();out.ride=selected===c&&cargoN(c)===1&&ub.textContent==='降ろす 1'&&lb.style.display==='none';
 onkeydown({key:'r',preventDefault(){}});onkeyup({key:'r'});out.keyR=cargoN(c)===0;onkeydown({key:'g',preventDefault(){}});onkeyup({key:'g'});out.keyG=cargoN(c)===1;const f=bases.find(b=>b.type==='工場'&&b.team===0);c.x=f.x;c.y=f.y;out.noSwap=swapBase(c)===null;unload(c);out.swapOk=swapBase(c)===f;
 // 自由行動：輸送車が遠い拠点へ歩兵を運ぶ
 const ferry=i=>{const[c,a]=setup([i,0,500,1200],[0,0,500,1250]);bases.forEach(b=>{if(b.x<1900&&b.team<0)b.team=0});c.order={k:'free'};a.order={k:'free'};let got=false,far=0;step(60,()=>{if(cargoN(c))got=true;else if(got&&!far)far=a.x});return got&&far>800};out.ferryTruck=ferry(14);out.ferryHeli=ferry(15);
 // CPUの生産
 {setup([0,1,1900,1100],[0,1,1900,1150],[1,1,1900,1200],[7,1,1900,1000],[10,1,1500,200],[11,1,1600,200],[12,1,1700,200],[8,1,1900,900]);money[1]=1e6;reserve=[[],[]];training=false;out.cpuPick=[autoPick(1,'工場'),autoPick(1,'空港')].join()==='14,15'&&autoPick(1,'港')>15}
 // CPU対戦：輸送役が動き、乗り降りし、艦は海から出ない
 let loads=0,drops=0,bad=0;const kinds=new Set();for(const n of ['海岸線の攻防','内海の制海権']){cfg.map=n;start(false,[0,0,14,15,16,17,3,7],[0,0,14,15,16,17,3,7,8,0]);let prev=new Map();step(240,k=>{if(k%6)return;for(const u of units){if(CARRY[u.i]){const m=cargoN(u),p=prev.get(u.id)||0;if(m>p){loads++;kinds.add(u.i)}if(m<p)drops++;prev.set(u.id,m)}const G=groundAt(u.x,u.y);if(cls(u)===4?G!==6:cls(u)<2&&(G===6||G===7))bad++}if(new Set(units.map(u=>u.id)).size!==units.length)bad++})}
 out.R0={loads,drops,kinds:[...kinds].sort()};out.match=loads>3&&drops>2&&bad===0;running=false;return out});console.log(JSON.stringify(R));return R};
const partView=async vp=>{const p=await open({viewport:vp,hasTouch:vp.width!==1280,isMobile:vp.width!==1280});
 await p.evaluate(()=>{cfg.map='海岸線の攻防';cfg.funds=200000;cfg.deploy=8;formation(false);[14,15,16,17].forEach(i=>formPicks.push(i));renderFormation()});await p.waitForTimeout(100);if(SHOT)await p.screenshot({path:`${SHOT}/tform-${vp.width}.png`});
 await p.evaluate(()=>{start(true,[0]);units=[];unitMap=new Map();money=[90000,1e6];const S=(i,x,y)=>{const u=spawn(i,0,x,y);u.order={k:'hold',x,y};return u};S(17,900,330);S(16,1080,400);S(14,1000,760);S(15,1080,700);S(0,1040,790);S(1,970,800);S(8,860,300);S(3,1200,760);selected=units.find(u=>u.i===14);board(selected,units.find(u=>u.i===1));units.forEach(u=>u.thinkT=99);if(innerWidth!==1280)device='touch';mode='direct'});await p.waitForTimeout(350);
 const box=()=>p.evaluate(()=>['loadBtn','unloadBtn'].map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return{t:e.textContent,ok:r.width>40&&r.left>=0&&r.right<=innerWidth&&(innerWidth===1280||r.height>=44)}}));const B=await box();assert.deepEqual(B.map(b=>b.t),['乗せる','降ろす 1']);assert(B.every(b=>b.ok),JSON.stringify(B));if(SHOT)await p.screenshot({path:`${SHOT}/truck-${vp.width}.png`});
 await p.evaluate(()=>{selected=units.find(u=>u.i===17)});await p.waitForTimeout(300);assert.equal((await box())[0].t,'着艦させる');await p.evaluate(()=>{const H=spawn(7,0,860,340);board(selected,units.find(u=>u.i===8));board(selected,H)});await p.waitForTimeout(200);if(SHOT)await p.screenshot({path:`${SHOT}/cv-${vp.width}.png`});
 await p.evaluate(()=>{mode='command';chosen=units.filter(u=>u.i===14||u.i===0);refreshCmdbar()});await p.waitForTimeout(300);assert(await p.evaluate(()=>['board','unload'].every(k=>{const r=cmdbar.querySelector(`[data-k=${k}]`).getBoundingClientRect();return r.width>20&&r.right<=innerWidth&&r.bottom<=innerHeight})));if(SHOT)await p.screenshot({path:`${SHOT}/tcmd-${vp.width}.png`});
 for(const ty of['港','工場']){await p.evaluate(ty=>production(bases.findIndex(b=>b.type===ty&&b.team===0)),ty);await p.waitForTimeout(100);if(SHOT)await p.screenshot({path:`${SHOT}/tprod-${ty}-${vp.width}.png`});assert(await p.evaluate(()=>{const e=panel.firstElementChild,r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1&&e.scrollHeight<=e.clientHeight+1}),ty+vp.width)}
 await p.close()};
const partNet=async()=>{const ctx=await browser.newContext(),h=await ctx.newPage(),g=await ctx.newPage();for(const p of[h,g]){p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url)}
 await h.evaluate(()=>{cfg.map='海岸線の攻防';cfg.fog=false;cfg.funds=90000;netHost()});await h.waitForFunction(()=>net.state==='open');const code=await h.evaluate(()=>net.code);await g.evaluate(c=>netJoin(c),code);await g.waitForFunction(()=>net.state==='lobby');
 await h.evaluate(()=>{formPicks=[0];netReady()});await g.evaluate(()=>{formPicks=[14,0,3];netReady()});await g.waitForFunction(()=>running&&net.gotSnap&&selected);
 await h.evaluate(()=>{const c=units.find(u=>u.i===14);unload(c);const a=units.find(u=>u.i===0&&u.team===1);c.client=null;for(const u of units)u.order={k:'hold',x:u.x,y:u.y};a.x=c.x+30;a.y=c.y+30;a.order={k:'hold',x:a.x,y:a.y}});await g.waitForTimeout(500);
 // 参加者：歩兵から乗る→輸送車の操作へ→降ろす
 await g.evaluate(()=>{selected=units.find(u=>u.i===0&&u.team===0);mode='direct'});await g.waitForTimeout(300);await g.evaluate(()=>loadUse());await g.waitForTimeout(600);
 const on={h:await h.evaluate(()=>{const c=units.find(u=>u.i===14);return[c.team,cargoN(c),c.cargo[0]?.team,units.some(u=>u.i===0&&u.team===1)]}),g:await g.evaluate(()=>[selected?.i,cargoN(selected),deployedCount(0),document.getElementById('unloadBtn').textContent])};
 await g.evaluate(()=>unloadUse());await g.waitForTimeout(600);const off={h:await h.evaluate(()=>{const c=units.find(u=>u.i===14),a=units.find(u=>u.i===0&&u.team===1);return[cargoN(c),!!a,a&&a.team]}),g:await g.evaluate(()=>[selected?.i,cargoN(selected),units.filter(u=>u.team===0).length])};
 console.log('net',JSON.stringify({on,off}));assert.deepEqual(on,{h:[1,1,1,false],g:[14,1,3,'降ろす 1']});assert.deepEqual(off,{h:[0,true,1],g:[14,0,3]});
 // ホストの空母に載せた機体が、参加者の画面でも甲板に出る（中身の詳細は送らない）
 await h.evaluate(()=>{const c=spawn(17,0,1200,200),a=spawn(8,0,1230,220);c.order={k:'hold',x:1200,y:200};board(c,a)});await g.waitForTimeout(600);
 assert.deepEqual(await g.evaluate(()=>{const c=units.find(u=>u.i===17);return[c.team,deckOf(c),cargoN(c)]}),[1,[8],0])};
const[R]=await Promise.all([partSim(),partNet(),...[{width:1280,height:800},{width:390,height:844},{width:844,height:390}].map(partView)]);
assert.deepEqual(errors,[]);for(const[k,v]of Object.entries(R))if(k!=='R0')assert.equal(v,true,k);
console.log('ALL OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
