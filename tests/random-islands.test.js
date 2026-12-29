// node tests/random-islands.test.js  離島の自動生成、初期編成、実際の経路探索とCPUの輸送・占領。
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.resolve(__dirname,'../index.html'));
  const themes=await page.evaluate(()=>{
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   check(dayStage(20816).key==='20816-9332d685','12月29日のランキングが変わった');
   const days=new Set();
   for(let i=20817;i<20997;i++){
    const {st,funds}=dayStage(i);
    days.add(st.def.front);
    check(funds>=rndMinFunds(st.def.front)&&st.funds>=rndMinFunds(st.def.front),'日替わり資金 '+i)
   }
   for(const front of ['air','navy']){
    check(days.has(front),'日替わり '+front);
    for(const sz in TILE_SIZES){
     const opts=rndThemes(sz,null,false,front);
     check(opts.length===3&&opts.every(k=>rndThemes(sz).includes(k)),front+sz);
     for(const k of opts){
      check(rndMapOk(rndIslands(rndRng(0),sz,k)),'予備地形 '+k+sz);
      const unique=new Set();
      for(let j=0;j<150;j++){
       const d=rndMapDef(7+j*104729,sz,k);
       check(d?.front===front&&rndMapOk(d)&&mapCheck(d).warn.length===1,[k,sz,j].join('/'));
       unique.add(d.t)
      }
      check(unique.size>=148,'地形の偏り '+k+sz)
     }
    }
    for(let i=0;i<100;i++){
     const funds=rndMinFunds(front)+1000*(i%20),cap=4+i%5;
     const st=rndStage({seed:i,sz:'s',front,cap,funds});
     check(st.force.includes(0)&&st.force.includes(front==='air'?15:16),'初期輸送 '+front);
     check(st.force.length<=cap&&st.force.reduce((s,i)=>s+T[i][1],0)<=funds,'編成の上限')
    }
   }
   rndMenu();
   return Object.keys(RND_THEME).filter(k=>RND_THEME[k].front)
  });
  assert.equal(themes.length,6);
  for(const [width,height,front,hint] of [[390,844,'navy','輸送船'],[844,390,'air','輸送ヘリ']]){
   await page.setViewportSize({width,height});
   await page.selectOption('.rndModes select[onchange*="front"]',front);
   await page.tap('[onclick="rndOnce()"]');
   assert((await page.innerText('.rndBrief')).includes(hint));
   assert.equal(await page.evaluate(()=>curMap().front),front);
   await page.tap('[onclick="rndOnce()"]');
   assert.equal(await page.evaluate(()=>curMap().front),front);
   await page.evaluate(()=>{rndMenu();rndRestore()})
  }
  for(const k of themes){
   const results=await page.evaluate(k=>{
    Object.assign(cfg,{quality:'低',events:false,shogunEffects:false,teams:2,cap:20,deploy:8,fog:false,funds:18000,map:RND_MAP,mute:true});
    const failed=[];
    for(const sz in TILE_SIZES)for(let i=0;i<5;i++){
     const d=rndMapDef(i*7919+81,sz,k),navy=d.front==='navy';
     mapRegister(RND_MAP,d);start(false,[0],navy?[0,16,0,10]:[0,15,0]);money[1]=0;
     const ports=bases.filter(b=>b.type==='港'),a=ports.length&&dockPt(ports[0]);
     for(const b of ports){
      const q=dockPt(b);
      if(dist(q,b)>130||!findPath(2,a.x,a.y,q.x,q.y)||!seaExit(b,11))failed.push([sz,i,'port',b.x,b.y])
     }
     for(const b of bases.filter(b=>b.team!==1)){
      const q=seaNear(b);
      if(!q||!dropPt({...q,i:16,team:1,hull:0},{i:0,r:8,team:1},b))failed.push([sz,i,'drop',b.x,b.y])
     }
     if(i===0&&(sz==='s'||sz==='xl')){
      const count=()=>bases.filter(b=>b.team===1).length,n=count();
      let boarded=false;
      for(let j=0;j<3000&&running&&count()===n;j++){
       update(.05);
       if(units.some(u=>u.team===1&&u.i===(navy?16:15)&&u.cargo?.length))boarded=true
      }
      if(!boarded||count()<=n)failed.push([sz,i,'capture',boarded,count()-n])
     }
     running=false
    }
    return failed
   },k);
   assert.deepEqual(results,[],k+JSON.stringify(results));
   console.log(k,'OK')
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
