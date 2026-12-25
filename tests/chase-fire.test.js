// 攻撃命令で敵を追う間も、射程内のほかの敵を撃つ: node tests/chase-fire.test.js
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve(__dirname,'../index.html'));
 const R=await page.evaluate(()=>{const out={};cpuBuy=()=>{};
  // 自軍の i が (400,300) から、遠くの敵 far へ攻撃命令。near は道の途中にいる別の敵
  const run=(i,nearI,farI,near,sec=6,far={x:1400,y:300},order)=>{cfg.map='平原';cfg.fog=false;start(false,[0],[0]);paused=true;shog.forEach(s=>s.id=null);units=[];unitMap=new Map();terrain=[];reserve=[[],[]];queue=[];money=[0,0];resetNav();buildNav();
   const u=spawn(i,0,400,300),n=spawn(nearI,1,near.x,near.y),f=spawn(farI,1,far.x,far.y);u.retreatAt=0;u.order=order||{k:'attack',uid:f.id};
   const hold=e=>{e.order={k:'hold',x:e.x,y:e.y}};hold(n);hold(f);let atNear=0,atFar=0,late=0,cd=u.cd;const x0=u.x;
   for(let s=0;s<sec*60&&running;s++){u.hp=T[i][2];n.hp=f.hp=1e6;n.cd=f.cd=9;const inF=inFire(u,f);update(1/60);if(u.cd>cd){const da=e=>Math.abs(angDiff(Math.atan2(e.y-u.y,e.x-u.x),u.a));if(da(n)<da(f)){atNear++;if(inF)late++}else atFar++}cd=u.cd}
   return{atNear,atFar,late,dx:Math.round(u.x-x0),order:u.order.k,uid:u.order.uid===f.id}};
  out.tank=run(3,3,3,{x:480,y:420});            // 戦車：追いながら横の敵を撃つ
  out.infantry=run(0,0,0,{x:440,y:380});
  out.heli=run(7,3,3,{x:480,y:420});
  out.arcClose=run(5,3,3,{x:400,y:360},1);      // 自走砲：近すぎる敵は撃てないので撃たない
  out.cannotHit=run(3,8,3,{x:480,y:420});       // 当てられない敵（戦闘機）は狙わない
  out.prefer=run(3,3,3,{x:480,y:400},6,{x:500,y:220}); // 指示した敵が射程内なら、そちらだけを撃つ
  out.reach=run(3,3,3,{x:700,y:400},25,{x:900,y:300}); // 近づいたら指示した敵へ切り替える
  return out});
 console.log(JSON.stringify(R));
 for(const k of['tank','infantry','heli']){assert.ok(R[k].atNear>0,k+' fires on the way');assert.ok(R[k].dx>60,k+' keeps chasing');assert.ok(R[k].uid,k+' keeps order')}
 assert.equal(R.arcClose.atNear,0,'arc');assert.equal(R.cannotHit.atNear,0,'cannot hit');
 assert.ok(R.prefer.atFar>0&&R.prefer.atNear===0,'prefer');assert.ok(R.reach.atNear>0&&R.reach.atFar>0&&R.reach.late===0,'reach');
 assert.deepEqual(errors,[]);console.log('chase-fire OK')}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
