// 自動動作テスト（Playwright + Chromium）: node tests/behavior.test.js
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push('CONSOLE '+m.text())});
await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));await pg.waitForTimeout(300);
const R=await pg.evaluate(()=>{const out={};const sim=(sec,step=1/60)=>{for(let k=0;k<sec/step;k++){if(!running){out.endedAt=out.endedAt||[elapsed|0,panel.textContent.slice(0,20),teamAlive(0),teamAlive(1),money.join(),units.length];break}update(step)}};
 const ok=(n,v)=>out[n]=v;
 // formation
 formation(false);formPicks.push(3);renderFormation();ok('formFundsAfterTank',formFunds()===3000);formPicks.push(0,0,0);renderFormation();
 start(false,formPicks.slice());paused=true;mode='command';ok('deployedStart',deployedCount(0)===4&&deployedCount(1)>=1);start(true,[3,0,0,0]);paused=true;mode='command';money[1]=1e7;units.filter(u=>u.team===1).forEach(u=>{u.hp=0});update(1/60);reserve[1]=[];units.filter(u=>u.team===0).forEach(u=>u.order={k:'hold',x:u.x,y:u.y});
 
 // river path for vehicle crosses only via bridge
 buildNav();const p=findPath(1,700,200,1100,200);ok('pathExists',!!p);ok('pathAvoidsRiver',p&&(()=>{let a={x:700,y:200};for(const q of p){for(let t=0;t<=20;t++){const x=a.x+(q.x-a.x)*t/20,y=a.y+(q.y-a.y)*t/20;if(isRiver(x,y))return false}a=q}return true})());
 // command: move
 chosen=units.filter(u=>u.team===0&&cls(u)===1);const tank=chosen[0];issue('move',{x:600,y:300});sim(8);ok('moveArrive',dist(tank,{x:600,y:300})<60);ok('moveIcon',tank.order.k==='move');
 // command hold, retreat thresholds
 chosen=[tank];setRetreat(50);ok('retreatSet',tank.retreatAt===.5);
 tank.hp=T[tank.i][2]*.3;money[0]=50000;sim(0.6);ok('autoRetreat',tank.retreating===true);
 sim(50);ok('tankState',[tank.retreating,tank.hp|0,tank.order.k,Math.round(dist(tank,bases[1])),money[0]|0].join());ok('repairedResumed',!tank.retreating&&tank.hp>=T[tank.i][2]-1&&tank.order.k==='move');
 // direct control never auto-retreats
 selected=tank;mode='direct';tank.hp=T[tank.i][2]*.1;sim(1);ok('directNoRetreat',!tank.retreating);mode='command';tank.hp=T[tank.i][2];
 // follow / capture
 const inf=units.filter(u=>u.team===0&&u.i===0);ok('infCount',inf.length);if(!inf.length){inf.push(spawn(0,0,400,300))}chosen=[inf[0]];const cb=bases.findIndex(b=>b.type==='都市'&&b.x===650);issue('capture',{x:650,y:250});sim(40);ok('captured',bases[cb].team===0);ok('captureToDefend',inf[0].order.k==='defend');
 const fu=units.find(u=>u.team===0&&u!==tank&&u.hp>0);ok('followerExists',!!fu);if(fu){chosen=[fu];issue('follow',{x:tank.x,y:tank.y});sim(8);ok('follow',fu.order.k==='follow'&&dist(fu,tank)<140);ok('followDist',Math.round(dist(fu,tank)))}ok('infAlive',inf.map(u=>u.hp|0).join());
 // overlap check
 let ov=0;for(const a of units)for(const c of units)if(a.id<c.id&&!isAir(a)&&!isAir(c)&&dist(a,c)<a.r+c.r-3)ov++;ok('noOverlap',ov);
 // production: reserve & queue & cancel
 money[0]=100000;const m0=money[0];ok('buy',buy(2,0,1)==='ok');const qid=queue[queue.length-1].id;cancelQ(qid);ok('cancelRefund',money[0]===m0);
 buy(0,0,1);buy(0,0,1);sim(T[0][7]*2+2);ok('fullGoesToReserve',reserve[0].length>=2);
 // kill a unit → permanent loss
 ok('runningBeforeKill',running);const victim=units.find(u=>u.team===0&&u!==tank);const countBefore=rosterCount(0),reserveBefore=reserve[0].length;autoDeploy=false;victim.hp=0;sim(0.1);ok('permanentLoss',!units.includes(victim)&&!unitMap.has(victim.id)&&reserve[0].length===reserveBefore&&rosterCount(0)===countBefore-1);sim(110);ok('noRespawn',!units.includes(victim)&&reserve[0].length===reserveBefore&&rosterCount(0)===countBefore-1);if(!out.permanentLoss||!out.noRespawn)throw Error('Destroyed unit returned');autoDeploy=true;
 // swap at factory
 const fac=bases[1];tank.x=fac.x;tank.y=fac.y;selected=tank;mode='direct';ok('canSwap',!!swapBase(tank));reserve[0].push(resEntry(2,100,0,.25));const rr=reserve[0].find(r=>r.cool<=0&&T[r.i][8]<2);const before=deployedCount(0);swapTo(rr.id);paused=true;ok('swapped',selected.i===rr.i&&deployedCount(0)===before&&reserve[0].some(r=>r.i===tank.i));mode='command';
 // repeat production + auto deploy
 bases[1].repeat=0;sim(30);ok('repeatQueued',queue.some(q=>q.bid===1)||rosterCount(0)>=cfg.cap);bases[1].repeat=-1;
 ok('rosterCap',rosterCount(0)<=cfg.cap);ok('deployCap',deployedCount(0)<=cfg.deploy&&deployedCount(1)<=cfg.deploy);
 // fog
 cfg.fog=true;visTimer=0;sim(.3);ok('fogHides',units.filter(u=>u.team===1).every(e=>seen(e)===units.some(f=>f.team===0&&dist(f,e)<VISION[f.i])||bases.some(b=>b.team===0&&dist(b,e)<240)));cfg.fog=false;
 // long battle stability + vehicles never in river
 start(false,[2,1,0,0]);paused=true;mode='command';let riverHit=0;let maxOv=0;for(let s=0;s<180*30&&running;s++){update(1/30);for(const u of units)if(cls(u)===1&&isRiver(u.x,u.y))riverHit++;if(s%30==0){let ov=0;for(const a of units)for(const c of units)if(a.id<c.id&&!isAir(a)&&!isAir(c)&&dist(a,c)<a.r+c.r-4)ov++;maxOv=Math.max(maxOv,ov)}}ok('maxOverlapDuringBattle',maxOv);ok('battleTime',Math.round(elapsed));ok('battleRunning',running);ok('bases',bases.map(b=>b.team).join());ok('vehInRiver',riverHit);ok('runningOrEnded',true);
 // perf
 start(false,[3,0,0,0]);paused=true;mode='command';for(let k=0;k<16;k++)spawn(k%10,k%2,600+k*40,300+k*30);
 const t0=performance.now();for(let k=0;k<600;k++)update(1/60);const t1=performance.now();for(let k=0;k<60;k++){draw();drawMini()}const t2=performance.now();ok('msPerUpdate',+((t1-t0)/600).toFixed(3));ok('msPerDraw',+((t2-t1)/60).toFixed(3));
 // minimap click
 mode='direct';const r=mini.getBoundingClientRect();out.miniRect=[r.width,r.height,r.top];
 // image fallback with injected sprite
 const cv=document.createElement('canvas');cv.width=64;cv.height=64;cv.getContext('2d').fillRect(10,20,44,24);ART.img[3]={body:cv,turret:cv};draw();paintIcons();ok('artDraw',true);
 return out});
// minimap click real event
await pg.evaluate(()=>{paused=false});const mr=await pg.evaluate(()=>{const r=mini.getBoundingClientRect();return[r.left,r.top,r.width,r.height]});
await pg.mouse.click(mr[0]+mr[2]*0.8,mr[1]+mr[3]*0.2);await pg.waitForTimeout(100);
R.miniClick=await pg.evaluate(()=>[mode,Math.round(cmdView.x),Math.round(cmdView.y),cmdView.zoom]);
// command mode click flow via real mouse: select own unit and right click
R.cmdbarVisible=await pg.evaluate(()=>getComputedStyle(cmdbar).display);
// mobile portrait & landscape overlap check
for(const vp of [[390,844],[844,390]]){await pg.setViewportSize({width:vp[0],height:vp[1]});await pg.waitForTimeout(700);R['layout'+vp.join('x')]=await pg.evaluate(()=>{const m=mini.getBoundingClientRect(),cbr=cmdbar.getBoundingClientRect(),h=hudEl.getBoundingClientRect();return{mini:[m.top|0,m.bottom|0,m.left|0],hudBottom:h.bottom|0,cmdTop:cbr.top|0,overlapMiniCmd:!(m.bottom<cbr.top||cbr.width===0)}})}
console.log(JSON.stringify(R,null,1));console.log('ERRORS',errs);await b.close()})();
