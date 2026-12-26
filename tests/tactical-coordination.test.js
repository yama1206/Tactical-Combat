// 戦術連携・輸送役の自衛・自走砲（v0.82.0）
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch();try{
 for(const [width,height] of [[1280,720],[390,844],[844,390]]){
  const page=await browser.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.resolve(__dirname,'../index.html'));await page.waitForTimeout(200);
  const r=await page.evaluate(()=>{
   start(true,[0]);cfg.fog=false;units=[];unitMap=new Map();training=false;
   const tank=spawn(3,1,1000,900),gun=spawn(5,1,1050,900),enemy=spawn(3,0,1150,900);
   const F={x:1050,y:900,dx:-1,dy:0,fx:1050,fy:900};
   const guard=coordinatedPlan(tank,F),destination=!!tank.dest;
   tank.order={k:'hold',x:tank.x,y:tank.y};const respects=!coordinatedPlan(tank,F);
   const armed=[14,15,16].every(i=>T[i][3]===15&&T[i][5]===150&&canHit(i,0)>0);
   const ship=canHit(16,12)>0;
   const carrier=canHit(17,0)===0;
   const artillery=T[5][2]===220&&T[5][3]===130;
   const car=spawn(14,0,1200,900),foe=spawn(0,1,1270,900);car.cd=0;
   car.order={k:'hold',x:car.x,y:car.y};think(car);act(car,1/60);
   return {guard,destination,respects,armed,ship,carrier,artillery,fire:car.cd>0};
  });assert.ok(Object.values(r).every(Boolean),JSON.stringify(r));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('tactical coordination OK');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
