// 対空ミサイル車両の画像・編成・工場・射撃・AI。手動ロック音と通信は fighter-lock で検証。
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch();try{
 for(const [width,height] of [[1280,720],[390,844],[844,390],[568,320],[320,568]]){
  const mobile=width<1000,page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.resolve(__dirname,'../index.html'));
  await page.waitForFunction(()=>typeof BOSS==='object'&&ART.img[SAM].turret);
  const press=async el=>mobile?el.tap():el.click();
  const shot=async tag=>{if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'sam-'+tag+width+'.png')})};
  await page.evaluate(()=>{Object.assign(cfg,{mute:true,funds:13000,shogunEffects:false,map:'平原',fog:false});formation(false)});
  await press(page.locator('.units button').filter({hasText:'対空ミサイル車両'}));
  assert.deepEqual(await page.evaluate(()=>[formPicks,formFunds()]),[[18],0]);
  await page.evaluate(()=>{start(false,formPicks,[7,9]);frozen=true;money[0]=13000;production(bases.findIndex(b=>b.team===0&&b.type==='工場'))});
  const btn=page.locator('[data-unit="18"]');
  await shot('factory');
  const box=await btn.boundingBox();
  assert.ok(box.height>=44&&box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,JSON.stringify({width,box}));
  await press(btn);
  assert.deepEqual(await page.evaluate(()=>[queue[0]?.i,queue[0]?.left,money[0]]),[18,28,0]);
  const checks=await page.evaluate(()=>{
   hide();autoDeploy=false;tickProduction(28);
   const U=units.find(u=>u.i===SAM),out={produced:reserve[0][0].i===SAM,matchups:T.every((t,i)=>t.boss||!!canHit(SAM,i)===airI(i)),factory:facType(SAM)==='工場'};
   units=[];unitMap.clear();terrain=[];reserve[0]=[];training=true;money[0]=13000;
   const H=spawn(7,1,1150,550),B=spawn(9,1,1200,580);
   out.cpu=autoPick(0,'工場')===SAM;
   cfg.fog=true;B.vis=[false,true];out.fog=autoPick(0,'工場',true)!==SAM;cfg.fog=false;
   units.push(U);unitMap.set(U.id,U);U.x=U.px=800;U.y=U.py=550;U.hull=.55;U.a=0;
   const tank=spawn(3,1,950,550);terrain=[{x:980,y:550,r:40,hp:100}];
   out.air=pickTarget(U,460)===H;U.tgt=H.id;act(U,.01);
   const p=shots[0];out.lock=p?.lock===H.id;
   for(const v of units){v.order={k:'hold',x:v.x,y:v.y};v.cd=100;v.thinkT=100}
   H.y=H.py=610;frozen=false;paused=false;
   for(let j=0;j<70;j++)update(.01);
   out.hit=H.hp===100&&tank.hp===300&&terrain[0].hp===100;
   frozen=true;U.cd=0;selected=U;chosen=[U];mode='command';cmdView={x:U.x,y:U.y,zoom:4};draw();
   return out
  });
  await shot('field');console.log(width,checks);for(const [k,v]of Object.entries(checks))assert.ok(v,k);
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
