// 新しい空軍・海軍マップ。島の上陸地点、港からの航路、チーム別の開幕配置と同期を検証。
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch();try{
 const p=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.goto('file://'+path.resolve(__dirname,'../index.html'));
 await p.waitForFunction(()=>typeof BOSS==='object'&&BGART.tex.sea);
 const names=await p.evaluate(()=>MAP_NAMES.filter(n=>MAPS[n].islands));assert.equal(names.length,6);
 for(const name of names){
  const checks=await p.evaluate(name=>{
   Object.assign(cfg,{map:name,teams:2,funds:30000,deploy:16,cap:32,events:false,mute:true,fog:false,shogunEffects:false});
   const M=curMap(),navy=M.front==='navy',picks=navy?[0,10,11,16]:[0,7,8,15];
   const forces=[0,1,4,5].map(pl=>({pl,team:pl<4?0:1,picks}));
   start(false,null,null,forces);frozen=true;draw();const out={};
   out.fair=bases.every(b=>bases.some(v=>v.type===b.type&&v.team===(b.team<0?-1:1-b.team)&&Math.abs(v.x+b.x-W)<1&&v.y===b.y));
   out.space=bases.every(b=>bases.every(v=>v===b||dist(b,v)>=145));
   out.dry=bases.every(b=>terrainSpeed(1,b.x,b.y)>0);
   out.separate=!findPath(1,bases[0].x,bases[0].y,bases[3].x,bases[3].y);
   out.size=W>=5200&&H>=3200&&mapLayer.width<=2048;
   out.teams=units.length===16&&units.every(u=>terrainSpeed(cls(u),u.x,u.y)>0);
   const strike=units.filter(u=>u.i===(navy?11:7)&&u.team===0);
   out.split=strike.length===2&&dist(...strike)>350;
   out.open=[5000,10000,20000,30000,50000].every(m=>{const a=cpuFormation(m);return a.length&&a.every(unitOk)&&a.reduce((s,i)=>s+T[i][1],0)<=m});
   const ports=bases.filter(b=>b.type==='港');
   out.air=bases.filter(b=>b.team===0&&b.type==='空港').length>=(navy?1:2);
   out.navy=navy?ports.length>=4:ports.length===0;
   out.docks=ports.every(b=>dist(b,dockPt(b))<=DOCK_R&&seaExit(b,11));
   out.routes=ports.every(b=>{const a=dockPt(ports[0]),q=dockPt(b);return findPath(2,a.x,a.y,q.x,q.y)?.length});
   out.landing=bases.filter(b=>b.team<0).every(b=>{const q=seaNear(b);return q&&dropPt({...q,i:16,team:0,hull:0},{i:0,r:8,team:0},b)});
   const team=bases.map(b=>b.team),s=netSnap(1);netGuestStart({team:1,seat:4,seats:[2,2],ter:terrain,cfg:roomCfg()});netApply(s);
   out.sync=cfg.map===name&&units.length===16&&bases.every((b,i)=>b.team===(team[i]<0?-1:1-team[i]));
   return out
  },name);
  console.log(name,Object.entries(checks).filter(([,v])=>!v));
  if(process.env.SHOT)await p.screenshot({path:path.join(process.env.SHOT,'sea'+names.indexOf(name)+'.png')});
  for(const [k,v] of Object.entries(checks))if(!v)errors.push(name+' '+k);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
