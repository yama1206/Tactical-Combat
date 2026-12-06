// node tests/shogun-unlocks.test.js (Playwright + Chromium)
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const errors=[];
 try{
  const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  const expected=await p.evaluate(()=>{
   localStorage.removeItem('tcCampaign');localStorage.removeItem('tcCampaignClears');
   const ids=SHOGUN_IDS.filter(id=>!sgUnlocked(id));
   cfg.shogun='klaus';cfg.foeShogun='alicia';
   setupKind='free';setupStep=1;setupSgSide='foeShogun';renderSetup();
   return ids.map(id=>[id,SHOGUN[id].name.split('｜')[0],CPU_DOCTRINES[id].label]);
  });
  assert.ok(expected.length>0);
  for(const [width,height] of [[390,844],[844,390]]){
   await p.setViewportSize({width,height});
   for(const side of ['自軍','CPU軍']){
    await p.getByRole('button',{name:new RegExp(side)}).tap();
    const grid=p.locator('.setupGenerals'), locked=grid.locator('button.lockedGeneral');
    assert.equal(await locked.count(),expected.length);
    for(const card of await locked.all()){
     assert.ok(await card.isDisabled());assert.match(await card.innerText(),/？/);
     assert.equal(await card.locator('img').count(),0);
     assert.equal(await card.getAttribute('onclick'),null);
     assert.ok(await card.evaluate(el=>{const r=el.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth}));
    }
    const markup=await p.locator('#panel').innerHTML();
    for(const [id,name,plan] of expected)for(const secret of [id,name,plan])assert.ok(!markup.includes(secret),'locked detail leaked: '+secret);
    assert.match(await p.locator('.sgSides').innerText(),/ランダム/);
   }
  }
  const choices=await p.evaluate(()=>{
   setupGo(2);
   const noReviewLeak=!panel.querySelector('.setupReview').textContent.includes(SHOGUN.alicia.name);
   cfg.foeShogun='random';setOpt('foeShogun','alicia');
   const directRejected=cfg.foeShogun==='random';
   cfg.foeShogun='alicia';
   const old=Math.random,draw=[],initial=SHOGUN_IDS.filter(sgUnlocked);
   try{
    for(let i=0;i<48;i++){Math.random=()=>i/48;sgInit();draw.push(sgOf(1).id)}
   }finally{Math.random=old}
   start(false,[0],[0]);paused=true;
   const battleUnlocked=sgUnlocked(sgOf(1).id);
   running=false;menu();
   campBrief(0);sgInit();
   const campaignPreserved=sgOf(1).id===(CAMP[0].foe||'klaus');
   campRestore();net.role='host';cfg.foeShogun='alicia';sgInit();
   const onlinePreserved=sgOf(1).id==='alicia';net.role=null;
   campRecord(ENEMY_UNLOCK.alicia-1);
   cfg.foeShogun='random';setupKind='free';setupStep=1;setupSgSide='foeShogun';renderSetup();
   const allUnlocked=draw.every(id=>initial.includes(id))&&new Set(draw).size===initial.length;
   return {noReviewLeak,directRejected,allUnlocked,battleUnlocked,campaignPreserved,onlinePreserved};
  });
  for(const [k,v] of Object.entries(choices))assert.ok(v,k);
  await p.locator('.setupGenerals').getByRole('button',{name:/アリシア/}).tap();
  assert.match(await p.locator('.cpuPlan').innerText(),/分散占領/);
  assert.ok(await p.evaluate(()=>{sgInit();return sgOf(1).id==='alicia'}));
  assert.deepEqual(errors,[]);
  console.log('PASS: both sides masked in portrait/landscape; locked selection and random blocked; unlock works; campaign and online unchanged');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
