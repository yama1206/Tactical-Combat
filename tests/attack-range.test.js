// 選択時の範囲表示と全18兵種の弾速（PC・スマホ縦横）
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 for(const [name,width,height,touch] of [['pc',1280,720,false],['portrait',390,844,true],['landscape',844,390,true]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto('file://'+path.resolve(__dirname,'../index.html'));await page.waitForTimeout(300);
  await page.evaluate(touch=>{cfg.mute=true;cfg.map='平原';cfg.fog=false;device=touch?'touch':'pc';start(true,[3,0],[0]);frozen=true;
   window.U=units.find(u=>u.team===0&&u.i===3);U.x=U.px=800;U.y=U.py=500;cmdView={x:800,y:500,zoom:2};
   const drawRanges=drawAttackRanges;drawAttackRanges=function(){window.rangeArcs=[];const arc=g.arc;g.arc=function(x,y,r,...args){rangeArcs.push([x,y,r]);return arc.call(this,x,y,r,...args)};try{drawRanges()}finally{g.arc=arc}};
  },touch);await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(()=>rangeArcs),[],name+' 未選択');
  const at=await page.evaluate(()=>[innerWidth/2+(U.x-cam.x)*cam.z,innerHeight/2+(U.y-cam.y)*cam.z*tiltOf()]);
  if(touch)await page.touchscreen.tap(...at);else await page.mouse.click(...at);await page.waitForTimeout(300);
  assert.ok(await page.evaluate(()=>rangeArcs.some(([x,y,r])=>x===U.x&&y===U.y&&r===T[U.i][5]*sgMul(U.team,'range'))),name+' クリック・タップで表示');
  const button=page.locator('#cmdbar').getByRole('button',{name:'直接操作',exact:true});await button.click();await page.waitForTimeout(200);
  assert.ok(await page.evaluate(()=>mode==='direct'&&rangeArcs.length>0),name+' 直接操作');
  const checks=await page.evaluate(()=>{
   const out={},close=(a,b)=>Math.abs(a-b)<1e-8;shog.forEach(s=>s.id='binwan');
   const record=()=>{drawAttackRanges();return rangeArcs.map(a=>a[2])};mode='command';chosen=[U];
   U.i=5;out.artillery=record().includes(120)&&record().includes(T[5][5]*sgMul(0,'range'));
   U.i=12;out.battleship=record().includes(120)&&record().includes(T[12][5]*sgMul(0,'range'));
   U.i=9;out.bomb=record().every(r=>r===55);
   U.i=3;shog[0].id='frederica';out.bonus=record().includes(T[3][5]*sgMul(0,'range'))&&sgMul(0,'range')>1;shog[0].id='binwan';
   const other=units.find(u=>u.team===0&&u!==U);chosen=[U,other];out.multi=record().length===4;
   chosen=[];out.cleared=record().length===0;chosen=[U];U.hp=0;out.dead=record().length===0;U.hp=T[3][2];U.aboard=1;out.cargo=record().length===0;delete U.aboard;
   const foe=units.find(u=>u.team===1);chosen=[foe];out.enemy=record().length===0;
   // 両軍の全兵種で実際に発射。直射は speed × life が射程を維持し、曲射と爆弾は時間だけ短縮する。
   out.projectiles=true;out.cooldowns=true;
   for(const team of [0,1])for(let i=0;i<18;i++){
    const u={...U,i,team,cd:0,hp:T[i][2]};shots=[];shoot(u,0,{x:u.x+300,y:u.y});const p=shots[0];
    out.cooldowns&&=close(u.cd,T[i][6]*sgMul(team,'cd'));
    if(isArc(i)){const old=i===12?300/485:2;out.projectiles&&=p.kind==='shell'&&close(p.dur,old/1.2/(i===5?1.5:1))}
    else if(i===9)out.projectiles&&=p.kind==='bomb'&&close(p.dur,.5);
    else out.projectiles&&=close(p.speed,(i===13?200:450)*1.2*(i===7?1:1.2))&&close(p.speed*p.life,T[i][5]*sgMul(team,'range'));
   }
   out.shortShell=close(arcT(12,120),.35/1.2);
   // 同期データも更新済みの速度・着弾時間を使う。
   shots=[];for(const i of [3,5,9,12,13])shoot({...U,i,cd:0},0,{x:U.x+300,y:U.y});
   const snap=netSnap(0);out.sync=snap.sh.length===5&&snap.sh[0][8]===648&&snap.sh[4][8]===288&&close(snap.sh[1][7],2/1.2/1.5)&&close(snap.sh[2][5],.5);
   shots=[];U.i=5;chosen=[U];selected=U;cmdView={x:U.x,y:U.y,zoom:2};refreshCmdbar();draw();
   out.fits=document.documentElement.scrollWidth<=innerWidth&&cmdbar.getBoundingClientRect().bottom<=innerHeight;
   return out;
  });
  for(const [key,ok] of Object.entries(checks))assert.equal(ok,true,name+' '+key);
  if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'attack-range-'+name+'.png')});
  assert.deepEqual(errors,[]);console.log(name,'PASS',checks);await ctx.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
