// 広域表示の固定サイズ兵種アイコンと、選択・命令・視界（PC・スマホ縦横）
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 for(const [name,width,height,touch] of [['pc',1280,720,false],['portrait',390,844,true],['landscape',844,390,true]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto('file://'+path.resolve(__dirname,'../index.html'));
  await page.evaluate(touch=>{cfg.mute=true;cfg.map='果てなき大草原';cfg.fog=false;device=touch?'touch':'pc';start(true,[0]);frozen=true;units=[];unitMap.clear();
   for(let i=0;i<18;i++)spawn(i,0,W*(.23+.105*(i%6)),H*(.34+.14*Math.floor(i/6)));
   window.U=units[0];window.E=spawn(3,1,W*.85,H*.75);E.vis=[false,true];chosen=[];selected=U;cmdView={x:W/2,y:H/2,zoom:1};
   const icons=drawTacticalIcons;drawTacticalIcons=function(vis,tl){window.iconTexts=[];const fill=g.fillText;g.fillText=function(text,...args){const m=g.getTransform();iconTexts.push({text,a:m.a,d:m.d});return fill.call(this,text,...args)};try{icons(vis,tl)}finally{g.fillText=fill}};
   draw();
  },touch);await page.waitForTimeout(250);
  assert.ok(await page.evaluate(()=>tacticalView()&&new Set(iconTexts.map(t=>t.text)).size===18&&iconTexts.every(t=>Math.abs(t.a-1)<1e-6&&Math.abs(t.d-1)<1e-6)),name+' 全18兵種・画面上で一定サイズ');
  const coord=()=>page.evaluate(()=>[innerWidth/2+(U.x-cam.x)*cam.z,innerHeight/2+(U.y-cam.y)*cam.z*tiltOf()]);
  if(touch)await page.touchscreen.tap(...await coord());else await page.mouse.click(...await coord());await page.waitForTimeout(250);
  assert.equal(await page.evaluate(()=>chosen.includes(U)),true,name+' アイコンから選択');
  if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'tactical-'+name+'.png')});
  const checks=await page.evaluate(()=>{
   const out={};const off=units.filter(u=>u.team===0).map(u=>[u.x,u.y,u.r]);
   cfg.fog=true;draw();out.fog=iconTexts.length===18;E.vis[0]=true;draw();out.reveal=iconTexts.length===19;
   cfg.view='真上';draw();out.top=iconTexts.every(t=>Math.abs(t.a-1)<1e-6&&Math.abs(t.d-1)<1e-6);
   cfg.quality='低';draw();out.low=iconTexts.length===19;
   const z=cam.z;cmdView.zoom=.49/z;draw();out.small=tacticalView()&&iconTexts.every(t=>Math.abs(t.a-1)<1e-6);
   cmdView.zoom=.51/z;draw();out.normal=!tacticalView()&&iconTexts.length===0;
   mode='direct';selected=U;draw();out.direct=!tacticalView()&&iconTexts.length===0;
   mode='command';cmdView.zoom=1;draw();out.unchanged=units.filter(u=>u.team===0).every((u,k)=>u.x===off[k][0]&&u.y===off[k][1]&&u.r===off[k][2]);
   device='pad';chosen=[];commandTap({x:U.x,y:U.y},false,false);out.pad=chosen.includes(U);device='pc';
   chosen=[U];issueAt('move',{x:U.x+100,y:U.y+100});out.order=U.order.k==='move'&&chosen.length===0;
   out.fits=document.documentElement.scrollWidth<=innerWidth&&cmdbar.getBoundingClientRect().bottom<=innerHeight;
   return out;
  });
  for(const [k,v] of Object.entries(checks))assert.equal(v,true,name+' '+k);
  assert.deepEqual(errors,[]);console.log(name,'PASS',checks);await ctx.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
