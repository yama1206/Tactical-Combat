// 森と霧のテスト: node tests/forest.test.js（森は通れて遅くなる／森の中は近距離でしか見えない／発砲で一時的に露見／CPUにも霧）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:900,height:550}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
const r=await pg.evaluate(()=>{const o={};cfg.map='河川';cfg.fog=true;start(true,[3]);paused=true;units=[];unitMap.clear();
 const F=terrain.filter(t=>t.forest).sort((a,b)=>b.r-a.r)[0];o.forests=terrain.filter(t=>t.forest).length;NAV.dirty=true;buildNav();
 o.navOpen=NAV.grid[1][Math.floor(F.y/NAV.cs)*NAV.cols+Math.floor(F.x/NAV.cs)]>0;o.slow=terrainSpeed(1,F.x,F.y)===.6&&terrainSpeed(0,F.x,F.y)===.85;
 const far=(t,x,y)=>{const u=spawn(3,t,x,y);u.order={k:'hold',x,y};return u};
 const e=far(1,F.x,F.y),p=far(0,F.x-200,F.y);for(const b of bases)b.team=-1;updateVis();o.hiddenAt200=!seen(e);o.notTargetable=pickTarget(p,999)===null;
 p.x=F.x-90;updateVis();o.seenAt90=seen(e);
 p.x=F.x-200;updateVis();e.revealT=0;e.cd=0;shoot(e,Math.PI,null);updateVis();o.revealOnFire=seen(e);
 e.revealT=0;updateVis();updateVis();o.hiddenAgain=!seen(e);
 // CPU fog: player unit in the open, far from CPU unit
 p.x=100;p.y=100;e.x=1700;e.y=1000;updateVis();o.cpuBlind=!visTo(1,p)&&pickTarget(e,9999)===null;
 p.x=1650;p.y=950;updateVis();o.cpuSees=visTo(1,p)&&pickTarget(e,9999)===p;
 p.x=100;p.y=100;updateVis();computeFront(1);o.memory=!visTo(1,p)&&Math.abs(front[1].fx-1650)<1;
 cfg.fog=false;o.noFogAll=seen(e)&&visTo(1,p);return o});
const ok=Object.entries(r).every(([k,v])=>k==='forests'?v>5:v===true)&&!errs.length;console.log(JSON.stringify(r),'ERR',errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
