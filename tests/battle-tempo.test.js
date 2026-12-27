// Headless logic regression checks: node tests/battle-tempo.test.js
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const ctx=vm.createContext({assert,console});
vm.runInContext(`
 let W=1800,H=1100;const REVEAL_T=2;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let units=[],terrain=[],shots=[],effects=[],nextId=1,unitMap=new Map(),cpuSave=new Map(),camp=null,rnd=null,boss=null,tut=null;
 const cfg={funds:10000,deploy:8,retreat:25,map:'平原'},net={role:null};
 const terrainSpeed=()=>1,sgUnit=()=>1,sgMul=()=>1,sgOf=()=>null,rand=()=>0,diff=()=>({retreat:.25}),seen=()=>true,visTo=()=>true,muzzle=u=>({...u,h:0});
 const isDirect=()=>false,bump=()=>{},buildNav=()=>{},coverGrid=()=>{},cpuFormation=()=>[0],resetNav=()=>{},genObstacles=()=>[],sgInit=()=>{},computeFront=()=>{},hide=()=>{},spdHud=()=>{},campRestore=()=>{},tutEnd=()=>{},hitReset=()=>{};
 let ev=null;const evStorm=()=>false;const lastSeen=[new Map(),new Map()],NAV={},CAMP=[];
 ${section('const T=','const ORDERS=')}
 ${section('const airI=','const cls=')}
 const hasPort=()=>false,unitOk=i=>!shipI(i),buildSea=()=>{};
 ${section('const MX=','const inShape=')}
 ${section('function spawn(','function bump(')}
 ${section('function move(','// 自走砲は地点指定')}
 ${section('function shoot(','function splash(')}
 ${section('function start(','// ---------- 8b')}
 ${section('function netGuestStart(','// 画面が裏に回る')}
 const speeds=[55,40,120,90,40,45,80,130,220,160],intervals=[.4,2,.3,1.5,3,4,.3,1.5,1,5];
 for(const team of [0,1])for(let i=0;i<10;i++){
  units=[];const u=spawn(i,team,500,550);move(u,1,0,1);
  assert.ok(Math.abs(u.x-500-speeds[i]*.8*(i>=7?1.2:1))<1e-8);
  assert.equal(shoot(u,0,{x:700,y:550}),true);assert.ok(Math.abs(u.cd-intervals[i]/.8)<1e-8);
  assert.equal(shoot(u,0,{x:700,y:550}),false);u.cd=0;assert.equal(shoot(u,0,{x:700,y:550}),true);
 }
 for(const tr of [false,true]){start(tr,[0]);assert.equal(mode,'command');assert.equal(selected.team,0);assert.equal(cmdView.zoom,1);assert.equal(pendingCmd,null)}
 start(false,null,null,[{team:0,pl:0,picks:[0]},{team:0,pl:1,picks:[3]},{team:1,pl:4,picks:[0]}]);assert.equal(mode,'command');
 netGuestStart({team:0,seat:1,seats:[1,1],ter:[]});assert.equal(mode,'command');assert.equal(selected,null);
 console.log('PASS: 20 unit/team movement and firing cases; solo, training, host and guest command starts');
`,ctx);
