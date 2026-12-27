const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{const browser=await chromium.launch();try{
 for(const [width,height] of [[1280,800],[390,844],[844,390]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width!==1280});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.resolve(__dirname,'../index.html'));
  const result=await page.evaluate(()=>{
   cfg.map='平原';cfg.shogun='nekketsu';cfg.foeShogun='nekketsu';start(true,[0]);paused=true;
   const commandStart=mode==='command';chosen=[units.find(u=>u.team===0)];draw();refreshCmdbar();layoutUI();
   const commandVisible=getComputedStyle(cmdbar).display!=='none';
   const baseSpeed=[55,40,120,90,40,45,80,130,220,160],baseInterval=[.4,2,.3,1.5,3,4,.3,1.5,1,5];
   const close=(a,b)=>Math.abs(a-b)<1e-8;terrain=[];units=[];unitMap.clear();
   const checks=[];
   for(const team of [0,1])for(let i=0;i<baseSpeed.length;i++){// 艦船は海でしか動けないので naval.test.js で確認
    units=[];const u=spawn(i,team,500,550);move(u,1,0,1);
    checks.push(close(u.x-500,baseSpeed[i]*.8*(i>=7?1.2:1)*terrainSpeed(T[i][8],500,550)));
    shoot(u,0,{x:700,y:550});checks.push(close(u.cd,baseInterval[i]/.8));
    checks.push(!shoot(u,0,{x:700,y:550}));
   }
   start(false,[0]);paused=true;const freeStart=mode==='command';switchMode();const direct=mode==='direct';switchMode();const back=mode==='command';
   tutStart();paused=true;const tutorial=mode==='direct';tutEnd();
   netGuestStart({team:0,seat:1,seats:[1,1],ter:[]});paused=true;const guest=mode==='command';
   return{commandStart,commandVisible,freeStart,direct,back,tutorial,guest,checks:checks.every(Boolean)};
  });
  for(const [name,ok] of Object.entries(result))assert.equal(ok,true,`${width}x${height}: ${name}`);
  assert.deepEqual(errors,[]);console.log(`${width}x${height} PASS`,result);await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
