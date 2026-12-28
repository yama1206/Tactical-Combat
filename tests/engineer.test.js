// node tests/engineer.test.js   SHOT=... で工場・防壁設置後を保存
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch();try{
 for(const [width,height] of [[1280,720],[390,844],[844,390]]){
  const touch=width<1000,p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('file://'+path.resolve(__dirname,'../index.html'));
  await p.waitForFunction(()=>typeof BOSS==='object'&&ART.img[ENGINEER].blade);
  const press=el=>touch?el.tap():el.click();
  const shot=async tag=>{if(process.env.SHOT)await p.screenshot({path:path.join(process.env.SHOT,'engineer-'+tag+width+'.png')})};
  await p.evaluate(()=>{Object.assign(cfg,{map:'平原',events:false,shogunEffects:false,mute:true,funds:6000,fog:false});formation(false)});
  await press(p.locator('.units button').filter({hasText:'工作車'}));
  assert.deepEqual(await p.evaluate(()=>[formPicks,formFunds()]),[[19],0]);
  await p.evaluate(()=>{start(true,formPicks,[3]);money[0]=6000;production(bases.findIndex(b=>b.team===0&&b.type==='工場'))});
  await shot('factory');await press(p.locator('[data-unit="19"]'));
  assert.deepEqual(await p.evaluate(()=>[queue[0].i,queue[0].left,money[0]]),[19,20,0]);
  await p.evaluate(()=>{hide();queue=[];window.U=units.find(u=>u.i===ENGINEER);U.x=U.px=650;U.y=U.py=550;
   U.hull=U.a=0;chosen=[U];selected=U;cmdView={x:720,y:550,zoom:touch?3:2};refreshCmdbar();draw()});
  const button=p.locator('#cmdbar [data-k="wall"]');
  const point=async()=>p.evaluate(()=>[innerWidth/2+(750-cam.x)*cam.z,innerHeight/2+(550-cam.y)*cam.z*tiltOf()]);
  for(const n of [1,0]){
   await press(button);const pos=await point();if(touch)await p.touchscreen.tap(...pos);else await p.mouse.click(...pos);
   const check=await p.evaluate(()=>{const k=U.order.k;think(U);chosen=[U];refreshCmdbar();draw();return[k,walls.length,U.order.k]});
   assert.deepEqual(check,['wall',n,'hold']);if(n)await shot('wall');
  }
  const checks=await p.evaluate(()=>{
   const r={};U.cd=0;U.a=0;directWall(U,true);directWall(U,true);
   r.once=walls.length===1&&U.cd===8;directWall(U,false);directWall(U,true);r.remove=!walls.length;
   r.cool=!!workAt(U,{x:750,y:550});U.cd=0;r.far=!!workAt(U,{x:1050,y:550});
   r.blocked=!!wallSite(0,bases[0])&&!!wallSite(0,U)&&!!wallSite(0,{x:NaN,y:0});
   for(const a of [0,Math.PI/2,Math.PI]){U.cd=0;workAt(U,{x:650+92*Math.cos(a),y:550+92*Math.sin(a)})}
   r.cap=walls.length===3&&!!wallSite(0,{x:650,y:450});
   const b=walls[0];walls.slice(1).forEach(v=>destroyWall(v));const snap=netSnap(1);
   r.mirror=snap.walls[0][1]===1;cfg.fog=true;r.fog=!netSnap(1).walls.length;cfg.fog=false;
   const N=spawn(3,1,795,550);move(N,-1,0,.1);r.stops=N.x===795;N.team=0;move(N,-1,0,.1);r.pass=N.x<795;
   N.team=1;N.x=N.px=940;N.order={k:'hold',x:N.x,y:N.y};U.order={k:'hold',x:U.x,y:U.y};
   const path=findPath(1,940,550,620,550,1);r.detour=path.some(q=>Math.abs(q.y-550)>48)&&lineClear(1,N,U,wallGrid(1,0));
   N.cd=0;shoot(N,Math.PI);for(let i=0;i<25;i++)update(.02);
   r.shield=b.hp===250&&U.hp===260;
   splash(b.x,b.y,32,1,5);r.splash=b.hp===120;
   N.cd=0;breachWall(N,U,.03);r.breach=shots.some(s=>s.team===1);
   hitWall(b,120);r.destroy=walls.length===0&&lineClear(1,N,U,wallGrid(1,1));
   U.cd=0;setOrder(U,{k:'wall',x:970,y:340});for(let i=0;i<400&&U.order.k==='wall';i++)update(.025);
   r.travel=walls.length===1&&U.order.k==='hold'&&dist(U,walls[0])<=120;
   net.role='guest';netApply(snap);r.sync=walls.length===1&&walls[0].team===1&&walls[0].hp===300;
   net.role=null;start(true,[0]);r.reset=!walls.length;return r
  });
  console.log(width,checks);for(const [k,v] of Object.entries(checks))assert.ok(v,k);
  assert.deepEqual(errors,[]);await p.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
