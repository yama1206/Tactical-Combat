// 自動動作テスト（Playwright + Chromium）: node tests/production.test.js
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));
console.log(JSON.stringify(await pg.evaluate(()=>{const o={};const sim=s=>{for(let k=0;k<s*60&&running;k++)update(1/60)};
 start(true,[0]);paused=true;mode='command';money[1]=1e7;units.filter(u=>u.team===1).forEach(u=>u.hp=0);update(1/60);reserve[1]=[];units[0].order={k:'hold',x:units[0].x,y:units[0].y};
 // exit blocked: fill exits of factory with dummy enemy-proof own units (hold)
 const f=bases[1];const blockers=[];for(const [x,y] of [[55,0],[55,-42],[55,42],[0,55],[0,-55],[-55,0],[40,75],[40,-75]]){const u=spawn(0,0,f.x+x,f.y+y);u.order={k:'hold',x:u.x,y:u.y};blockers.push(u)}
 cfg.deploy=20;buy(3,0,1);let seenWait=false;for(let k=0;k<(T[3][7]+2)*60;k++){update(1/60);if(queue[0]&&queue[0].wait)seenWait=true}o.exitWait=seenWait;
 blockers.forEach(u=>{u.x+=0;});blockers.forEach(u=>u.hp=0);update(1/60);reserve[0]=[];sim(1+SORTIE_T);o.exitReleased=queue.length===0&&units.some(u=>u.i===3);
 // rally then defend
 f.rally={x:600,y:350};f.after='defend';buy(2,0,1);sim(12);const rc=units.find(u=>u.i===2);o.rallyOrder=rc&&JSON.stringify(rc.order);sim(10);o.afterRally=rc&&rc.order.k+' '+Math.round(dist(rc,{x:600,y:350}));
 // attack specific enemy
 const en=spawn(4,1,900,200);en.order={k:'hold',x:900,y:200};const lt=units.find(u=>u.i===3);chosen=[lt];issue('attack',{x:900,y:200});o.attackOrder=lt.order.k+' uid='+(lt.order.uid===en.id);const hp0=en.hp;sim(15);o.enemyDamaged=en.hp<hp0;
 // artillery splash
 const art=spawn(5,0,400,800);art.order={k:'hold',x:400,y:800};const tgt=spawn(0,1,750,800);tgt.order={k:'hold',x:750,y:800};sim(6);o.artyHit=tgt.hp<100||!units.includes(tgt);
 // bomber
 const bm=spawn(9,0,200,900);const g1=spawn(1,1,600,950),g2=spawn(1,1,620,960);[g1,g2].forEach(u=>u.order={k:'hold',x:u.x,y:u.y});sim(12);o.bomberHit=(g1.hp<100||!units.includes(g1))+','+(g2.hp<100||!units.includes(g2));
 o.running=running;return o})));console.log('ERR',errs);await b.close()})();
