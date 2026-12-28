// 大規模戦の設定・編成・全マップ初期配置・満員時の交代。SHOT=出力先 で表示を保存。
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 const errors=[];
 for(const [width,height] of [[1280,720],[390,844],[844,390]]){
  const touch=width<1000,p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
  const press=async el=>touch?el.tap():el.click();
  const shot=async tag=>{if(process.env.SHOT)await p.screenshot({path:path.join(process.env.SHOT,tag+width+'.png')})};
  await p.goto('file://'+path.resolve(__dirname,'../index.html'));
  await p.evaluate(()=>{Object.assign(cfg,{mute:true,map:'平原',events:false,shogunEffects:false});matchSetup('free');setupGo(2)});
  for(const [k,v] of [['funds',500000],['deploy',48],['cap',108]]){
   const el=p.locator('select[onchange*="'+k+'"]');
   assert.equal(await el.locator('option').last().getAttribute('value'),String(v));
   await el.selectOption(String(v));
  }
  assert.deepEqual(await p.evaluate(()=>{const c=JSON.parse(localStorage.tc);return [c.funds,c.deploy,c.cap]}),[500000,48,108]);
  await p.locator('.setupRules').scrollIntoViewIfNeeded();await shot('rules');
  await press(p.locator('.setupAdvance'));
  await p.evaluate(()=>{formPicks=Array(47).fill(3);renderFormation()});
  await press(p.locator('.units button').filter({hasText:'軽戦車'}));
  assert.equal(await p.locator('.form button').count(),1);
  assert.deepEqual(await p.evaluate(()=>[formPicks.length,formFunds()]),[48,164000]);await shot('army');
  await press(p.locator('.form button'));assert.equal(await p.evaluate(()=>formPicks.length),47);
  await press(p.locator('.units button').filter({hasText:'軽戦車'}));
  await press(p.getByRole('button',{name:'出撃開始',exact:true}));
  assert.deepEqual(await p.evaluate(()=>{
   const c=[deployedCount(0),deployedCount(1),money[0]];
   autoDeploy=false;for(let j=0;j<60;j++)reserve[0].push(resEntry(j===0?18:2,125));
   const f=bases[1];selected.x=selected.px=f.x;selected.y=selected.py=f.y;selected.hp=173;
   chosen=[selected];draw();return [...c,rosterCount(0),buy(0,0),deployEntry(0,0)]
  }),[48,48,164000,108,'cap','full']);
  assert(await p.evaluate(()=>{const e=document.getElementById('hudCount');return e.textContent==='48/48・108'&&e.scrollWidth<=e.clientWidth}),'HUD '+width);
  await press(p.locator('#swapBtn'));await press(p.getByRole('button',{name:'戻る',exact:true}));
  await p.evaluate(()=>production(1));await press(p.getByRole('button',{name:'倉庫',exact:true}));await shot('stock');
  assert(await p.evaluate(()=>{const el=document.querySelector('.prodPanel');return el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1&&[...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44)}),'stock fit '+width);
  await p.getByLabel('ページ',{exact:true}).selectOption('29');
  assert.equal(await p.evaluate(()=>prodPage),29);
  await p.getByLabel('ページ',{exact:true}).selectOption('0');
  await press(p.locator('.swapStock').first());await shot('exchange');
  await press(p.locator('[data-swap-unit]').first());
  assert.deepEqual(await p.evaluate(()=>[selected.i,selected.hp,chosen[0].id===selected.id,reserve[0].at(-1).hp,rosterCount(0),deployedCount(0)]),[18,125,true,173,108,48]);
  for(const [map,i,j,btype] of [['平原',7,8,'空港'],['群青の多島海',10,11,'港']]){
   await p.evaluate(([map,i,j,btype])=>{
    cfg.map=map;cfg.deploy=4;start(false,[i,0,0,0],[0]);mode='direct';
    const b=bases.find(b=>b.team===0&&b.type===btype),d=i===10?dockPt(b):b;
    selected.x=selected.px=d.x;selected.y=selected.py=d.y;reserve[0].push(resEntry(j,137));draw()
   },[map,i,j,btype]);
   if(touch)await press(p.locator('#swapBtn'));else await p.keyboard.press('e');
   await press(p.locator('[data-swap-unit]'));
   assert.deepEqual(await p.evaluate(()=>[selected.i,selected.hp,reserve[0][0].i,deployedCount(0)]),[j,137,i,4]);
  }
  assert(await p.evaluate(()=>{cfg.map='平原';start(false,[14,0],[0]);const b=bases[1],u=selected;
   u.x=b.x;u.y=b.y;const r=resEntry(3,110);reserve[0].push(r);const v=spawn(0,1,b.x,b.y);
   const blocked=!swapCore(r.id);v.x+=150;u.cargo=[{i:0}];const loaded=!swapCore(r.id);
   u.cargo=[];u.x+=160;return blocked&&loaded&&!swapCore(r.id)&&reserve[0].length===1}));
  console.log('controls PASS',width);
  if(!touch)for(const name of await p.evaluate(()=>MAP_NAMES)){
   const checks=await p.evaluate(name=>{
    Object.assign(cfg,{map:name,teams:mapSides(name),funds:500000,deploy:48,cap:108});const out=[];
    for(const i of hasPort()?[3,10]:[3]){
     start(false,Array(48).fill(i));
     out.push(units.length===48*NT&&units.every((u,k)=>u.x>=20&&u.y>=20&&u.x<=W-20&&u.y<=H-20&&terrainSpeed(cls(u),u.x,u.y)>0&&
       units.slice(k+1).every(v=>layI(u.i)!==layI(v.i)||dist(u,v)>=u.r+v.r)));
     update(.03);draw()
    }return out
   },name);
   assert(checks.every(Boolean),name+' '+checks);
  }
  await p.close()
 }
 assert.deepEqual(errors,[]);console.log('large battles PASS')
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
