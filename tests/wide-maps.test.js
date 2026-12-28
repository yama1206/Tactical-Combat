const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch();try{
const url='file://'+path.resolve(__dirname,'../index.html');
for(const viewport of [{width:1280,height:800},{width:390,height:844},{width:844,height:390}]){
 const page=await browser.newPage({viewport,hasTouch:viewport.width!==1280}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForTimeout(150);
 const names=await page.evaluate(()=>MAP_NAMES.filter(n=>MAPS[n].w));assert.equal(names.length,20);
 for(const name of names){
  await page.evaluate(n=>{running=false;matchSetup('free');pickMap(n)},name);
  await page.locator('.mapCard.on').scrollIntoViewIfNeeded();
  assert.equal(await page.locator('.mapCard.on').innerText(),name);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const result=await page.evaluate(()=>{
   cfg.deploy=16;start(true,Array(16).fill(3));paused=true;buildNav();layoutUI();draw();drawMini();refreshCmdbar();
   const dims=[W,H],actual=bases.map(b=>[b.x,b.y,b.team,b.type]);
   const nonoverlap=units.every((u,i)=>units.slice(i+1).every(v=>dist(u,v)>=u.r+v.r));
   const inBounds=units.every(u=>u.x>0&&u.x<W&&u.y>0&&u.y<H&&terrainSpeed(cls(u),u.x,u.y)>0);
   const paths=curMap().islands?findPath(1,bases[1].x,bases[1].y,bases[2].x,bases[2].y)?.length&&!findPath(1,bases[1].x,bases[1].y,bases[4].x,bases[4].y):bases.every(b=>findPath(1,bases[1].x,bases[1].y,b.x,b.y)?.length);
   const all=mapThumb('平原');const stable=W===dims[0]&&H===dims[1];
   const ready=mode==="command"&&actual.length===baseLayout(cfg.map).length;
   const layer=Math.max(mapLayer.width,mapLayer.height)<=2048;
   let neutral=bases.findIndex(b=>b.team<0&&b.type==='工場');let production=false;
   if(neutral<0&&curMap().islands)neutral=bases.findIndex(b=>b.team===0&&b.type==='工場');
   if(neutral>=0){bases[neutral].team=0;cfg.cap=36;production=buy(0,0,neutral)==='ok'}
   const canZoom=(()=>{cycleZoom();draw();return cmdView.zoom>1})();
   const msg={cfg:{map:cfg.map},team:1,seat:4,seats:[1,1],ter:terrain};netGuestStart(msg);paused=true;
   const guest=actual.every((b,i)=>bases[i].x===b[0]&&bases[i].y===b[1]&&bases[i].team===(b[2]<0?b[2]:1-b[2]))&&W===dims[0]&&H===dims[1];
   cfg.map='平原';start(true,[0]);paused=true;const reset=W===1800&&H===1100&&NAV_N===72*44&&bases.length===9;
   return{nonoverlap,inBounds,paths,stable,ready,layer,production,canZoom,guest,reset};
  });
  for(const [k,v]of Object.entries(result))assert(v,`${name} ${viewport.width}: ${k}`);
 }
 assert.deepEqual(errors,[]);console.log('wide maps PASS',viewport);await page.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
