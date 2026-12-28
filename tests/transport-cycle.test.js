// 負傷した輸送役の乗降ループ、降車後の自動乗車、正常な輸送・回復・手動操作・通信。
const{chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
for(const[name,width,height,touch]of[['pc',1280,720,false],['portrait',390,844,true],['landscape',844,390,true]]){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>requestAnimationFrame=()=>0);await page.route('**/assets/**',r=>r.abort());
 await page.goto('file://'+path.resolve(__dirname,'../index.html'),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof BOSS==='object');
 const r=await page.evaluate(touch=>{cfg.mute=true;cfg.quality='低';cfg.map='平原';cfg.fog=false;cfg.events=false;cfg.shogunEffects=false;cfg.income=0;start(true,[0]);cpuBuy=()=>{};
  window.scene=(i=14,team=1,hp=1)=>{units=[];unitMap.clear();shots=[];effects=[];terrain=[];incoming=[];queue=[];reserve=[[],[],[],[]];selected=null;chosen=[];mode='command';paused=false;training=false;shog.forEach(s=>s.id='nekketsu');net.role=null;PL.clear();netRD=null;elapsed=0;frontTimer=visTimer=deployTimer=1e6;money=[1e6,1e6];resetNav();
   bases=[{x:1700,y:1000,team,type:'司令部',p:0,by:-1},{x:1400,y:450,team:-1,type:'都市',p:0,by:-1},{x:100,y:1000,team:1-team,type:'司令部',p:0,by:-1},{x:1700,y:900,team,type:i===15?'空港':i===14?'工場':'港',p:0,by:-1}];
   window.C=spawn(i,team,500,450);window.F=spawn(i===17?7:0,team,530,450);window.EN=spawn(0,1-team,1700,150);C.hp=T[i][2]*hp;C.retreatAt=.25;F.retreatAt=0;F.capBid=1;EN.order={k:'hold',x:EN.x,y:EN.y};for(const u of units)u.cd=1e6;for(let t=0;t<2;t++)front[t]={x:900,y:450,dx:t?-1:1,dy:0,fx:t?200:1600,fy:450};device=touch?'touch':'pc';return[C,F]};
  window.step=(sec,observe)=>{for(let i=0;i<sec*50;i++){update(.02);if(observe)observe()}};
  const count=sec=>{let loaded=!!F.aboard,boards=0,drops=0;const x=C.x,y=C.y;step(sec,()=>{const next=!!F.aboard;if(next!==loaded){if(next)boards++;else drops++;loaded=next}});return{boards,drops,moved:Math.hypot(C.x-x,C.y-y)}};
  const out={};out.low={};for(const i of[14,15])for(const team of[0,1]){scene(i,team,.35);const m=count(12);out.low[i+':'+team]=m.boards===0&&m.drops===0&&m.moved>200&&C.transportRecover===true}
  scene(14,1,.35);shog[1].id='sewayaki';const doctrine=count(12);out.repairDoctrine=doctrine.boards===0&&doctrine.drops===0&&doctrine.moved>200;
  scene(14,1,.35);bases=bases.filter(b=>b.type!=='工場');const noRepair=count(12);out.noRepair=noRepair.boards===0&&noRepair.drops===0&&noRepair.moved>140;
  // 既に載せている状態で負傷しても、一度だけ降ろして修理へ動く。
  scene(14,1);board(C,F);C.hp=T[14][2]*.35;C.loadAt=-10;const dropped=count(12);out.loaded=dropped.drops===1&&dropped.boards===0&&dropped.moved>200&&!F.aboard;
  scene();board(C,F);C.loadAt=-10;const danger=spawn(3,0,620,450);danger.order={k:'hold',x:danger.x,y:danger.y};danger.cd=1e6;danger.retreatAt=0;C.thinkT=0;const evac=count(8);out.danger=evac.drops===1&&evac.boards===0&&evac.moved>150&&dist(C,danger)>T[3][5]+90;
  // 健康な輸送車は遠い拠点へ運び、降ろした直後は自動で拾い直さない。
  out.healthy={};for(const i of[14,15]){scene(i,1);let got=false,delivery=null;step(25,()=>{if(F.aboard)got=true;else if(got&&!delivery)delivery={x:C.x,y:C.y,t:elapsed}});out.healthy[i]=got&&!!delivery&&delivery.x>1100&&elapsed>delivery.t&&C.lastUnload?.left===true}
  scene();board(C,F);C.client=F.id;out.unload=unload(C)===1&&C.client===null&&!autoCarryAllowed(C,F);
  elapsed=20;out.stationary=!autoCarryAllowed(C,F);C.x+=160;out.afterLeaving=autoCarryAllowed(C,F);const other=spawn(14,C.team,F.x,F.y);out.passengerDelay=(elapsed=1,!autoCarryAllowed(other,F))&&(elapsed=20,autoCarryAllowed(other,F));
  // 自動命令だけを取り消す。プレイヤーの乗車指示は即座に通る。
  C.x=F.x+25;C.y=F.y;C.pickupAfter=elapsed+8;C.lastUnload={x:C.x,y:C.y,left:false};F.order={k:'board',uid:C.id,auto:true,t:elapsed+30};out.autoWait=!carryWait(C);runOrder(F,F.order);out.autoOrder=F.order.k==='free'&&!F.aboard;
  F.order={k:'board',uid:C.id};out.explicitWait=carryWait(C);runOrder(F,F.order);out.explicit=F.aboard===C.id;
  // 回復を始めたら65%まで再開せず、回復後は通常の輸送へ戻る。
  scene(14,1,.35);carryBehavior(C,front[1],()=>{});C.hp=T[14][2]*.5;carryBehavior(C,front[1],()=>{});out.recoverHold=C.transportRecover&&carryClients(C,1100).length===0;C.hp=T[14][2]*.7;carryBehavior(C,front[1],()=>{});out.recovered=!C.transportRecover&&F.aboard===C.id;
  // 降車に失敗した場合、再乗車待ちを誤って開始しない。
  scene();board(C,F);const saved=dropPt;dropPt=()=>null;out.blocked=unload(C)===0&&cargoN(C)===1&&C.lastUnload==null&&F.lastDropAt==null;dropPt=saved;
  // 2体のうち1体だけ降ろせた場合も、残った貨物と再乗車防止を保つ。
  scene();const second=spawn(1,C.team,500,470);board(C,F);board(C,second);dropPt=(c,u,p)=>u===second?null:saved(c,u,p);out.partial=unload(C)===1&&cargoN(C)===1&&!F.aboard&&second.aboard===C.id&&!autoCarryAllowed(C,F);dropPt=saved;
  // 自動乗車の健康条件は輸送船・空母でも共通。手動の可否は変えない。
  out.types=[14,15,16,17].every(i=>{scene(i,1,.35);return canCarry(C,F)&&!autoCarryAllowed(C,F)});
  // 搭乗状態と出撃数はホスト→参加者で一致し、内部の待ち状態を送らない。
  scene(14,1);const cid=C.id,fid=F.id;board(C,F);const a=netSnap(1);out.packet=a.u.find(u=>u[0]===cid)[13].cg.length===1&&!a.u.some(u=>u[0]===fid);unload(C);const b=netSnap(1);out.dropPacket=!b.u.find(u=>u[0]===cid)[13].cg&&b.u.some(u=>u[0]===fid);net.role='guest';netApply(a);out.guest=cargoN(unitMap.get(cid))===1&&!unitMap.has(fid);netApply(b);out.guestDrop=cargoN(unitMap.get(cid))===0&&unitMap.has(fid);net.role=null;
  // 画面からの手動乗降を確認するための部隊。
  scene(14,0,.35);selected=C;mode='direct';C.order={k:'hold',x:C.x,y:C.y};F.order={k:'hold',x:F.x,y:F.y};draw();layoutUI();commandToolsTick(0);draw();cargoHud();return out;
 },touch);
 for(const[k,v]of Object.entries(r))if(typeof v==='object')for(const[n,ok]of Object.entries(v))assert.equal(ok,true,name+' '+k+' '+n);else assert.equal(v,true,name+' '+k);
 const click=async id=>touch?page.locator('#'+id).tap():page.locator('#'+id).click();
 await click('loadBtn');await page.evaluate(()=>{draw();layoutUI();cargoHud()});assert.equal(await page.evaluate(()=>cargoN(C)),1);
 await click('unloadBtn');await page.evaluate(()=>{draw();layoutUI();cargoHud()});assert.equal(await page.evaluate(()=>cargoN(C)),0);
 await click('loadBtn');await page.evaluate(()=>{draw();layoutUI();cargoHud()});assert.equal(await page.evaluate(()=>cargoN(C)),1,name+' 待ち時間中でも手動は乗せられる');
 assert.ok(await page.evaluate(()=>['loadBtn','unloadBtn'].map(id=>document.getElementById(id)).filter(e=>e.offsetParent).every(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=(device==='touch'?44:32)&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})),name+' 操作領域');
 if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'transport-cycle-'+name+'.png')});
 assert.deepEqual(errors,[]);console.log(name,'transport cycle PASS',r);await ctx.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
