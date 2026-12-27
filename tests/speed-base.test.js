// 新1倍＝旧0.5倍。ホストと参加者で時計を合わせ、表示倍率と保存設定を検証する。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const section=(a,b)=>{const from=html.indexOf(a);assert.ok(from>=0,a);const to=html.indexOf(b,from);assert.ok(to>from,b);return html.slice(from,to)};
const ctx=vm.createContext({assert,console});
vm.runInContext(`
 let cfg={},net={role:null},tut=null,running=true,paused=false,elapsed=0;
 let units=[],shots=[],effects=[],selected=null,mode='command',boss=null,samples=[];
 const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 let update=dt=>{elapsed+=dt;samples.push(dt)};
 ${section('const SPEEDS=','function setSpeed(')}
 ${section('function stepGame(','function confirmBattleExit(')}
 ${section('function netGuestTick(','function netInput(')}
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
 for(const role of [null,'host'])for(const value of SPEEDS){
  net.role=role;speed=value;elapsed=0;samples=[];stepGame(1);
  assert.equal(spdNow(),value);close(elapsed,value*.5);assert.ok(samples.every(dt=>dt<=.04));
 }
 // 停止・メニュー・チュートリアル・決着での打ち切りは維持。
 net.role=null;speed=1;elapsed=0;frozen=true;stepGame(1);close(elapsed,0);
 frozen=false;paused=true;stepGame(1);close(elapsed,0);
 net.role='host';stepGame(1);close(elapsed,.5);paused=false;
 net.role=null;tut={};speed=3;elapsed=0;stepGame(1);close(elapsed,.5);assert.equal(spdNow(),1);tut=null;
 update=dt=>{elapsed+=dt;running=false};running=true;elapsed=0;stepGame(1);assert.ok(elapsed>0&&elapsed<=.04);running=true;
 // 参加者側も弾・曲射・爆弾・効果・ボス予告の時間を同じ倍率で進める。
 for(const value of SPEEDS){
  net.role='guest';speed=value;elapsed=0;
  units=[{x:0,y:0,tx:100,ty:0,hull:0,th:0,a:0,ta:0,cd:1}];
  shots=[{x:0,y:0,a:0,speed:540,life:10},{kind:'shell',sx:0,sy:0,tx:100,ty:0,t:0,dur:2,life:1},{kind:'bomb',x:0,y:0,t:0,dur:.5,life:1}];
  effects=[{t:0,dur:1}];boss={zones:[{t:0}]};netGuestTick(.02);const dt=.02*value*.5;
  close(elapsed,dt);close(shots[0].x,540*dt);close(shots[0].life,10-dt);close(shots[1].t,dt);close(shots[1].x,50*dt);close(shots[2].t,dt);close(effects[0].t,dt);close(boss.zones[0].t,dt);close(units[0].cd,1-dt);
  close(units[0].x,28); // 位置の追従・入力は実時間のまま。
 }
 console.log('PASS: all 7 speeds, solo/host/guest/tutorial, pause and projectile clocks');
`,ctx);
const load=section("try{Object.assign(cfg,JSON.parse(localStorage.tc",'// 兵種:');
for(const oldSpeed of [.25,.5,.75,1,1.5,2,3]){
 const localStorage={tc:JSON.stringify({speed:oldSpeed,quality:'低',volume:35}),tcIncome60:'1',tcDeploy4:'1',tcDeploy8:'1'};
 const cfg={};vm.runInNewContext(load,{cfg,localStorage});assert.equal(cfg.speed,1);assert.equal(cfg.volume,35);assert.equal(cfg.quality,'低');assert.equal(JSON.parse(localStorage.tc).speed,1);
 cfg.speed=.75;localStorage.tc=JSON.stringify(cfg);const next={};vm.runInNewContext(load,{cfg:next,localStorage});assert.equal(next.speed,.75);
}
console.log('PASS: old speed settings reset to new 1x once, later preferences preserved');
