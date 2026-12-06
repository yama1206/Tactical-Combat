// node tests/cpu-doctrine.test.js (Playwright + Chromium)
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const errors=[];
 try {
  const page=await browser.newPage({viewport:{width:1200,height:750}});
  page.on('pageerror',e=>errors.push(e.message));
  const url=pathToFileURL(path.join(__dirname,'../index.html')).href;
  await page.goto(url);
  const tested=await page.evaluate(()=>{
   localStorage.tcCampaign=24; // Test all earned commanders, including the final unlock.
   const reset=(id)=>{cfg.fog=false;cfg.map='平原';cfg.foeShogun=id;start(false,[0],[3]);paused=true;units=[];unitMap=new Map();terrain=[];front[1]={x:970,y:550,dx:-1,dy:0,fx:200,fy:550};NAV.dirty=true;money[1]=10000};
   const position=(name,i)=>{reset(name);const u=spawn(i,1,1400,550);think(u);return u.goalPt};
   const points={front:position('nekketsu',3),flank:position('binwan',3),range:position('frederica',3),factory:position('klaus',3),rush:position('allen',3),air:position('veronica',7),armor:position('vargas',3),fresh:position('gouka',3)};
   reset('alicia');const a=spawn(0,1,960,540),b=spawn(0,1,960,555);
   think(a);think(b);const split=a.capBid!=null&&b.capBid!=null&&bases[a.capBid].team<0&&bases[b.capBid].team<0&&a.capBid!==b.capBid;
   reset('yarikuri');const econ=spawn(0,1,1450,550);think(econ);const city=bases[econ.capBid]?.type==='都市';
   reset('victor');const guard=spawn(3,1,1400,545),other=spawn(3,1,1400,580);think(guard);think(other);
   const defense=bases.some(b=>b.team===1&&dist(guard.goalPt,b)<75)&&dist(guard.goalPt,other.goalPt)>120;
   reset('sewayaki');const hurt=spawn(3,1,1300,550,160);think(hurt);
   const repair=bases.some(b=>b.team===1&&REPAIR_AT[1].includes(b.type)&&dist(hurt.goalPt,b)<75);
   reset('nekketsu');const forced=spawn(3,1,1400,550);forced.order={k:'move',x:1220,y:760};think(forced);
   const manual=forced.goalPt.x===1220&&forced.goalPt.y===760;
   const human=spawn(3,0,300,500);const soloHuman=cpuDoctrine(human)===null;
   training=true;const trainingOff=cpuDoctrine(forced)===null;training=false;
   net.role='host';newSeats();net.seats[4].kind='guest';forced.pl=4;
   const hostHuman=cpuDoctrine(forced)===null;net.seats[4].kind='cpu';const onlineCpu=cpuDoctrine(forced)?.key==='assault';
   net.role='guest';const guestOff=cpuDoctrine(forced)===null;net.role=null;
   return {complete:SHOGUN_IDS.length===12&&SHOGUN_IDS.every(k=>CPU_DOCTRINES[k]),points,split,city,defense,repair,manual,soloHuman,trainingOff,hostHuman,onlineCpu,guestOff};
  });
  for(const [k,v] of Object.entries(tested))if(k!=='points')assert.ok(v,k);
  const p=tested.points;
  assert.ok(Object.values(p).every(x=>x&&Number.isFinite(x.x)&&Number.isFinite(x.y)));
  assert.ok(Math.abs(p.flank.y-p.front.y)>140&&p.range.x-p.front.x>500&&Math.abs(p.factory.y-p.front.y)>120);
  assert.ok(new Set(Object.values(p).map(({x,y})=>Math.round(x/20)+','+Math.round(y/20))).size>=7);
  const mobile=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const m=await mobile.newPage();m.on('pageerror',e=>errors.push(e.message));await m.goto(url);
  for(const [width,height] of [[390,844],[844,390]]){
   await m.setViewportSize({width,height});
   await m.evaluate(()=>{localStorage.tcCampaign=24;setupKind='free';setupStep=1;setupSgSide='foeShogun';cfg.foeShogun='alicia';renderSetup()});
   const row=m.locator('.cpuPlan');assert.match(await row.innerText(),/分散占領/);
   assert.ok(await row.evaluate(el=>{const b=el.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1}));
   await m.getByRole('button',{name:/CPU軍/}).tap();
   await m.getByRole('button',{name:/ヴィクトル/}).tap();
   assert.match(await m.locator('.cpuPlan').innerText(),/拠点防衛/);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: 12 commander profiles; varied movement, capture, defense and repair; player/training/network boundaries; portrait and landscape strategy label');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
