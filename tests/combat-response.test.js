// 弾速・空軍速度・ヘリ追尾の実着弾・通信・被弾反応・不利な交戦からの離脱。
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/assets/**',r=>r.abort());
await page.goto('file://'+path.resolve(__dirname,'../index.html'),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof BOSS==='object');
const result=await page.evaluate(()=>{
 cfg.mute=true;cfg.quality='低';cfg.map='平原';cfg.fog=false;cfg.shogunEffects=false;start(true,[0]);frozen=true;cpuBuy=()=>{};
 const out={},close=(a,b)=>Math.abs(a-b)<1e-7;
 const scene=()=>{units=[];unitMap.clear();shots=[];effects=[];terrain=[];bases=[];reserve=[[],[],[],[]];queue=[];incoming=[];selected=null;chosen=[];mode='command';training=true;net.role=null;cfg.fog=false;elapsed=0;visTimer=frontTimer=deployTimer=1e6;NAV.dirty=true;for(let t=0;t<2;t++)front[t]={x:900,y:500,dx:t?-1:1,dy:0,fx:t?0:W,fy:500}};
 const unit=(i,t,x,y)=>{const u=spawn(i,t,x,y);u.order={k:'hold',x,y};u.cd=1e6;u.retreatAt=0;return u};
 const step=s=>{for(let t=0;t<s;t+=.02)update(.02)};
 out.air=true;for(const [i,old]of [[7,130],[8,220],[9,160],[15,140]])for(const team of [0,1]){scene();const u=unit(i,team,600,450),x=u.x;move(u,1,0,1);out.air&&=close(u.x-x,old*.8*1.2)&&close(T[i][4],old*.8*1.2)}
 out.speeds=true;for(let i=0;i<18;i++){scene();const u=unit(i,0,500,450);u.cd=0;shoot(u,0,{x:800,y:450});const p=shots[0];
  if(i===5)out.speeds&&=close(p.dur,2/1.2/1.5);else if(i===12)out.speeds&&=close(p.dur,300/(485*1.2));else if(i===9)out.speeds&&=close(p.dur,.5);else out.speeds&&=close(p.speed,(i===13?200:450)*1.2*(i===7?1:1.2))&&close(p.speed*p.life,T[i][5]);
  out.speeds&&=close(u.cd,T[i][6])}
 scene();let h=unit(7,0,500,450),e=unit(2,1,680,450);h.cd=0;shoot(h,0,e);let p=shots[0];out.lock=p.lock===e.id;const life=p.life;e.y+=50;e.py=e.y;h.cd=1e6;const hp=e.hp;step(.42);out.hit=e.hp<hp;out.range=close(life*shotSpd(7),T[7][5]);
 scene();h=unit(7,0,500,450);e=unit(3,1,680,470);h.cd=0;shoot(h,0);out.manual=shots[0].lock===e.id;
 scene();h=unit(7,0,500,450);e=unit(3,1,350,450);h.cd=0;shoot(h,0);out.noBehind=shots[0].lock===null;
 scene();h=unit(7,0,500,450);e=unit(3,1,680,450);cfg.fog=true;e.vis=[false,true];h.cd=0;shoot(h,0,e);out.noHidden=shots[0].lock===null;cfg.fog=false;
 h.cd=0;shots=[];shoot(h,0,e);p=shots[0];e.hp=0;guideMissile(p,.02);out.dead=p.lock===null&&Number.isFinite(p.a);
 // 同期先に見える標的だけIDを送る。参加者も同じ曲がり方で補間する。
 scene();h=unit(7,0,500,450);e=unit(3,1,680,450);h.cd=0;shoot(h,0,e);const snap=netSnap(0);out.packet=snap.sh[0][9]===e.id&&snap.sh[0].length===10;net.role='guest';netApply(snap);let ge=unitMap.get(e.id);ge.y=ge.ty=500;const a=shots[0].a;netGuestTick(.04);out.guest=shots[0].a>a&&shots[0].lock===e.id;net.role=null;
 cfg.fog=true;ge.vis=[false,true];out.hiddenPacket=netSnap(0).sh[0][9]===null;
 // 後方の視界外から本物の弾を受けると、その発射地点へ向いて索敵する。
 scene();cfg.fog=true;let s=unit(3,0,600,450),v=unit(3,1,760,450);s.a=0;v.a=0;updateVis();out.wasHidden=!visTo(1,s);s.cd=0;shoot(s,0);s.cd=1e6;const before=v.hp;step(.4);out.react=v.hp<before&&v.hitAlert?.x===600&&Math.abs(Math.abs(v.a)-Math.PI)<.01;updateVis();out.find=visTo(1,s);
 v.tgt=null;setDest(v,900,450);act(v,.1);out.keepFacing=Math.abs(Math.abs(v.a)-Math.PI)<.03;
 selected=v;mode='direct';v.a=0;v.hitAlert=null;hurt(v,1,0,null,3,{ox:600,oy:450});out.direct=close(v.a,0)&&!v.hitAlert;
 mode='command';selected=null;v.hitAlert={x:600,y:450,t:elapsed+4};v.i=9;act(v,.02);out.bomberFacing=Math.abs(Math.abs(v.a)-Math.PI)<.1;v.i=3;v.hitAlert=null;hurt(v,0,0,null,3,{ox:600,oy:450});out.noDamage=!v.hitAlert;
 scene();s=unit(5,0,500,450);v=unit(3,1,800,450);s.cd=0;shoot(s,0,v);s.cd=1e6;const old=v.hp;step(1.2);out.shellReact=v.hp<old&&v.hitAlert?.x===500;
 // 少し離れただけで再接近せず、相手の射程外で数秒待つ。
 out.escape={};for(const [i,j,d,seconds]of [[3,4,180,5],[2,1,140,4],[7,6,180,4],[8,6,180,4],[5,0,150,6]]){
  scene();const u=unit(i,0,650,450),foe=unit(j,1,650+d,450);u.order={k:'free'};u.thinkT=0;const initial=dist(u,foe);step(seconds);const far=dist(u,foe),safe=T[j][5]+90;step(1);out.escape[i+'v'+j]=far>=safe&&dist(u,foe)>=safe-5&&far>initial;
 }
 scene();let r=unit(2,0,650,450),l=unit(3,1,480,450),rr=unit(3,1,820,450);r.order={k:'free'};r.thinkT=0;step(5);out.twoThreats=dist(r,l)>310&&dist(r,rr)>310;
 scene();let w=unit(2,0,500,450),wf=unit(3,1,650,450);terrain=[{x:300,y:450,r:90,hp:99999,rock:true,forest:false}];NAV.dirty=true;w.order={k:'free'};w.thinkT=0;step(6);out.wall=dist(w,wf)>310&&Math.hypot(w.x-300,w.y-450)>w.r+90;
 scene();let slow=unit(0,0,650,450),cannon=unit(5,1,950,450);slow.order={k:'free'};evadeFrom(slow,cannon);cfg.fog=true;cannon.vis=[false,true];slow.thinkT=0;step(10);out.slowMemory=dist(slow,cannon)>590;
 scene();let u=unit(2,0,35,450),foe=unit(1,1,170,450);u.order={k:'free'};u.thinkT=0;step(5);out.edge=dist(u,foe)>T[1][5]+90&&u.x>=15&&u.y>=15;
 scene();u=unit(3,0,650,450);foe=unit(4,1,820,450);u.order={k:'free'};autoBehavior(u);const last=u.evade.x;cfg.fog=true;foe.vis=[false,true];foe.x+=500;continueEvade(u);out.memory=u.evade.x===last;u.order={k:'move',x:700,y:450,go:1};think(u);out.command=!u.evade&&u.order.k==='move'&&u.dest?.x===700;
 scene();u=unit(2,0,650,450);foe=unit(0,1,800,450);out.good=!badMatch(u,foe);
 return out;
});for(const[k,v]of Object.entries(result))if(k==='escape')for(const[match,ok]of Object.entries(v))assert.equal(ok,true,match);else assert.equal(v,true,k);
assert.deepEqual(errors,[]);console.log('Combat response PASS',result);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
