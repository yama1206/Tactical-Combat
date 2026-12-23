// 自動の部隊が守りの固い場所から戦う（v0.55.0）: node tests/cover-ai.test.js
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve(__dirname,'../index.html'));
 const R=await page.evaluate(()=>{const out={};cpuBuy=()=>{};
  const reset=(map='平原',ter=[])=>{cfg.map=map;cfg.fog=false;start(false,[0],[0]);paused=true;shog.forEach(s=>s.id=null);units=[];unitMap=new Map();terrain=ter;reserve=[[],[]];queue=[];money=[0,0];resetNav();buildNav()};
  const wood=(x,y,r=60)=>({x,y,r,hp:100,rock:false,forest:true});
  // 的は動かず撃たず、倒れない。u を sec 秒動かし、的を撃てたか・守りの場所にいるかを見る
  const run=(u,e,sec=12)=>{e.order={k:'hold',x:e.x,y:e.y};let shots=0,cd=u.cd;const max=T[u.i][2];for(let f=0;f<sec*60&&running;f++){u.hp=max;e.hp=1e6;e.cd=9;update(1/60);if(u.cd>cd)shots++;cd=u.cd}return{m:terrainDamageMultiplier(u),shots,d:Math.round(dist(u,e)),x:Math.round(u.x),y:Math.round(u.y)}};
  const pair=(i,ux,uy,j,ex,ey,o)=>{const u=spawn(i,0,ux,uy),e=spawn(j,1,ex,ey);u.retreatAt=0;if(o)u.order=typeof o==='function'?o(e):o;return[u,e]};
  const M=(n,...a)=>out[n]=run(...a);
  // 森：対戦車歩兵が敵車両を森から撃つ（自由行動・攻撃命令・防衛命令）
  for(const[n,o]of[['forestFree',{k:'free'}],['forestAttack',e=>({k:'attack',uid:e.id})],['forestDefend',{k:'defend',x:700,y:300}]]){reset('平原',[wood(760,360)]);M(n,...pair(1,680,300,3,880,300,o))}
  // 待機・移動は指示した場所を守る
  reset('平原',[wood(760,360)]);M('hold',...pair(1,740,270,3,880,300,{k:'hold',x:740,y:270}));
  // 近くに守りの場所がないとき、遠すぎるときは今までどおり
  reset('平原',[wood(300,900)]);M('none',...pair(1,680,300,3,880,300));
  // 車両：都市の脇から撃つ。真ん中は空けておく
  reset();const c=bases.find(b=>b.type==='都市');for(const i of[3,4,6]){reset();const b=bases.find(b=>b.type==='都市'&&b.x===c.x&&b.y===c.y);const r=run(...pair(i,b.x-90,b.y-20,i===6?0:3,b.x+150,b.y));r.cd=Math.round(Math.hypot(r.x-b.x,r.y-b.y));out['city'+i]=r}
  // 同じ森に2体：重ならない
  reset('平原',[wood(760,360)]);{const[u,e]=pair(1,680,300,3,880,300),v=spawn(1,0,680,330);v.retreatAt=0;const r=run(u,e);out.two={a:r.m,b:terrainDamageMultiplier(v),gap:Math.round(dist(u,v)),need:u.r+v.r}}
  // 占領に向かう歩兵は寄り道しない
  reset('平原',[wood(760,360)]);{const u=spawn(0,0,700,320);u.order={k:'free'};think(u);const b=bases[u.capBid];out.capture=!!b&&dist(u.goalPt,b)<30}
  // 岩で射線が切れる守りの場所は使わない
  reset('平原',[wood(760,360,40),{x:820,y:330,r:40,hp:100,rock:true,forest:false}]);M('blocked',...pair(1,700,220,3,880,300));
  // 艦船：港の近く
  reset('海岸線の攻防',[]);{terrain=[];const port=bases.find(b=>b.type==='港'&&b.team===0),D=dockPt(port);let q=null,e=null;for(let a=0;a<6.3&&!q;a+=.2){const p={x:D.x+Math.cos(a)*175,y:D.y+Math.sin(a)*175},r={x:D.x+Math.cos(a)*330,y:D.y+Math.sin(a)*330};if(seaOk(p.x,p.y,45)&&seaOk(r.x,r.y,45)){q=p;e=r}}out.shipSetup=!!q;M('ship',...pair(11,q.x,q.y,11,e.x,e.y),20)}
  // 通れない場所・入れない場所を選ばない：全マップで候補を調べる
  let bad=0,miss=0,n=0,slow=0;for(const k of Object.keys(MAPS)){cfg.map=k;start(false,[0],[0]);paused=true;resetNav();buildNav();for(const i of[1,3,11]){const u={i,team:0,x:0,y:0,r:unitR(i)},t0=performance.now(),G=coverGrid(u);slow=Math.max(slow,performance.now()-t0);const gr=NAV.grid[navL(u)];for(let c=0;c<NAV_N;c++)if(gr[c]>0){const p=cellPt(c),q={i,x:p.x,y:p.y},m=terrainDamageMultiplier(q);if(G[c]<1){n++;if(Math.abs(m-G[c])>.001)bad++}else if(m<1&&i!==3&&[[7,0],[-7,0],[0,7],[0,-7]].every(([a,b])=>terrainDamageMultiplier({i,x:p.x+a,y:p.y+b})<1))miss++}}}
  out.grid={bad,miss,n,ms:Math.round(slow)};running=false;return out});
 console.log(JSON.stringify(R,null,1));
 for(const k of['forestFree','forestAttack','forestDefend'])assert.ok(R[k].m===.5&&R[k].shots>=2&&R[k].d<=180,k);
 assert.ok(R.hold.m===1&&Math.hypot(R.hold.x-740,R.hold.y-270)<15,'hold');
 assert.ok(R.none.m===1&&R.none.shots>=2,'none');
 for(const i of[3,4,6])assert.ok(R['city'+i].m===.7&&R['city'+i].shots>=2&&R['city'+i].cd>=25,'city'+i);
 assert.ok(R.two.a===.5&&R.two.b===.5&&R.two.gap>=R.two.need-1,'two');
 assert.ok(R.capture,'capture');assert.ok(R.blocked.shots>=2,'blocked');
 assert.ok(R.shipSetup&&R.ship.m===.7&&R.ship.shots>=2,'ship');
 assert.ok(R.grid.n>500&&R.grid.bad===0&&R.grid.miss===0,'grid');assert.deepEqual(errors,[]);
 console.log('cover-ai OK')}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
