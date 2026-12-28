// 戦闘機と対空ミサイル車両の追尾弾・手動ロック・電子音・解除・ホストと参加者（PCとスマホ縦横）。
const{chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
for(const shooter of [8,18])for(const[name,width,height]of[['pc',1280,720],['portrait',390,844],['landscape',844,390]]){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:name!=='pc',isMobile:name!=='pc'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/assets/**',r=>r.abort());
 await page.goto('file://'+path.resolve(__dirname,'../index.html'),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof SND!=='undefined'&&typeof BOSS==='object');
 await page.mouse.click(2,2);await page.evaluate(()=>{window.requestAnimationFrame=()=>0;cfg.mute=true;cfg.bgm=0;cfg.quality='低';cfg.map='平原';cfg.fog=false;cfg.shogunEffects=false;start(true,[0]);frozen=false});
 await page.waitForTimeout(120);await page.waitForFunction(()=>SND.state==='running');
 const r=await page.evaluate(shooter=>{
  window.scene=(team=0,targetI=7)=>{resetFighterLock();units=[];unitMap.clear();shots=[];effects=[];terrain=[];bases=[];reserve=[[],[],[],[]];queue=[];incoming=[];selected=null;chosen=[];mode='command';training=true;net.role=null;netRD=null;PL.clear();cfg.fog=false;paused=false;frozen=false;speed=1;elapsed=0;visTimer=frontTimer=deployTimer=1e6;NAV.dirty=true;
   window.F=spawn(shooter,team,650,450);window.E=spawn(targetI,1-team,850,450);for(const u of units){u.order={k:'hold',x:u.x,y:u.y};u.cd=1e6;u.retreatAt=0}F.a=F.hull=0;mouse.down=fire=touchFire=false;joy=[0,0];keys={};aim=[1,0];mouse.x=E.x;mouse.y=E.y;return[F,E]};
  window.manual=(deviceName='pc')=>{scene();device=deviceName;selected=F;mode='direct';mouse.x=E.x;mouse.y=E.y;aim=[1,0]};
  const out={},close=(a,b)=>Math.abs(a-b)<1e-8;
  out.auto=true;out.hit=true;out.stats=true;for(const team of[0,1]){scene(team);F.tgt=E.id;F.cd=0;act(F,.001);const p=shots[0],old=E.hp,startA=p.a;out.auto&&=p.lock===E.id;out.stats&&=p.speed===648&&close(p.life*p.speed,T[shooter][5])&&(shooter===SAM?T[SAM][5]===460&&T[SAM][3]===150&&T[SAM][6]===2&&T[SAM][4]===48:T[8][5]===300&&T[8][3]===100&&close(T[8][6],1.25)&&close(T[8][4],211.2));E.y+=50;E.py=E.y;F.cd=1e6;let bent=false;for(let t=0;t<.45;t+=.01){update(.01);if(Math.abs(p.a-startA)>.03)bent=true}out.hit&&=bent&&E.hp<old}
  out.airTypes=[7,8,9,15].every(i=>{scene(0,i);F.cd=0;shoot(F,0,E);return shots[0].lock===E.id});
  out.noGround=[0,3,10].every(i=>{scene(0,i);F.cd=0;shoot(F,0,E);return shots[0].lock===null});
  scene();cfg.fog=true;E.vis=[false,true];F.cd=0;shoot(F,0,E);out.hidden=shots[0].lock===null;
  scene();E.x=F.x-120;F.cd=0;shoot(F,0);out.behind=shots[0].lock===null;
  scene();E.x=F.x+500;F.cd=0;shoot(F,0,E);out.range=shots[0].lock===null;
  out.release=['hp','aboard','shut','team','i','missing'].every(k=>{scene();F.cd=0;shoot(F,0,E);const p=shots[0],life=p.life;if(k==='hp')E.hp=0;if(k==='aboard')E.aboard=1;if(k==='shut')E.shut=true;if(k==='team')E.team=F.team;if(k==='i')E.i=3;if(k==='missing')unitMap.delete(E.id);guideMissile(p,.03);return p.lock===null&&p.life===life&&Number.isFinite(p.a)});
  out.controls=true;for(const dev of['pc','pad','touch']){manual(dev);F.cd=0;shoot(F,0);out.controls&&=shots[0].lock===null;shots=[];F.cd=0;for(let i=0;i<5;i++)fighterLockTick(.1);out.controls&&=!fighterLock.ready;fighterLockTick(.1);out.controls&&=fighterLock.ready;mouse.down=fire=touchFire=true;update(.001);out.controls&&=shots[0]?.lock===E.id;mouse.down=fire=touchFire=false}
  manual();fighterLockTick(.3);E.y=F.y+200;fighterLockTick(.1);out.lost=fighterLock.target==null&&!fighterLock.ready;
  manual();fighterLockTick(.1);paused=true;fighterLockTick(.1);out.pause=fighterLock.owner===null;paused=false;
  manual();fighterLockTick(.1);frozen=true;fighterLockTick(.1);out.freeze=fighterLock.owner===null;frozen=false;
  manual();for(let i=0;i<6;i++)fighterLockTick(.1);switchMode();out.mode=fighterLock.owner===null;
  // ホストも参加者の入力から捕捉時間を計算し、完了後にだけ誘導する。
  scene(1);net.role='host';net.seats[4]={team:1,kind:'guest',name:'P2'};const peer={team:1,sel:F.id,mode:'direct',in:{a:0,dx:0,dy:0,f:0,lk:true}};PL.set(4,peer);
  for(let i=0;i<16;i++)update(.02);out.host=peer.aimLock?.ready;peer.in.f=1;F.cd=0;update(.01);out.hostShot=shots[0]?.lock===E.id;peer.in.f=0;
  const id=E.id,snap=netSnap(1);out.packet=snap.sh[0][9]===id&&snap.sh[0].length===10;const fid=F.id;net.role='guest';netApply(snap);selected=unitMap.get(fid);mode='direct';const target=unitMap.get(id);target.y=target.ty=500;const before=shots[0].a;netGuestTick(.04);out.guest=shots[0].a>before;
  out.enabled=netInput().lk===true;paused=true;out.disabled=netInput().lk===false;paused=false;
  cfg.fog=true;target.vis=[false,true];out.safePacket=netSnap(0).sh[0][9]===null;
  // 実際のサウンドバッファは短い電子音で、音程・長さが異なる。
  manual();SND.unlock();out.buffers=['lockScan','lockReady'].every(n=>{const b=SND._buf(n),d=b.getChannelData(0);return b.duration<.3&&d.every(Number.isFinite)&&d.some(v=>Math.abs(v)>.5)});
  const scan=SND._buf('lockScan'),done=SND._buf('lockReady');out.distinct=done.duration>scan.duration*3;
  cfg.mute=false;cfg.volume=50;cfg.sfx=80;cfg.bgm=0;return out;
 },shooter);for(const[k,v]of Object.entries(r))assert.equal(v,true,name+' '+k+' '+JSON.stringify(r));
 await page.evaluate(dev=>{device=dev;commandToolsTick(0);layoutUI();draw();layoutUI();draw()},name==='pc'?'pc':'touch');
 // 捕捉音→完了音は一度だけ。保持中の連打や消音解除後の再生を防ぐ。
 const counts=()=>page.evaluate(()=>[SND.stats.played.lockScan||0,SND.stats.played.lockReady||0]);
 let before=await counts();await page.evaluate(()=>{fighterLockTick(.1);SND.frame(.1)});await page.waitForTimeout(210);
 await page.evaluate(()=>{fighterLockTick(.1);SND.frame(.2)});await page.waitForTimeout(210);
 await page.evaluate(()=>{for(let i=0;i<4;i++)fighterLockTick(.1);SND.frame(.1)});const after=await counts();assert.ok(after[0]>=before[0]+2,name+' 捕捉音');assert.equal(after[1],before[1]+1,name+' 完了音は一度');
 await page.evaluate(()=>{for(let i=0;i<10;i++)SND.frame(.1);draw()});assert.deepEqual(await counts(),after,name+' 完了保持中は鳴らし続けない');
 const labels=await page.evaluate(()=>{const text=[],f=g.fillText;g.fillText=function(s,x,y,...args){text.push([s,x,y]);return f.call(this,s,x,y,...args)};try{draw()}finally{g.fillText=f}return text.filter(t=>t[0]==='ロック完了')});assert.ok(labels.length&&labels.every(([,x,y])=>x>=0&&x<=width&&y>=0&&y<=height),name+' ロック表示');
 if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,(shooter===8?'fighter-lock-':'sam-lock-')+name+'.png')});
 before=await counts();await page.evaluate(()=>{cfg.mute=true;resetFighterLock();for(let i=0;i<6;i++)fighterLockTick(.1);SND.frame(.1);cfg.mute=false;SND.frame(.1)});assert.deepEqual(await counts(),before,name+' 消音解除で完了音を再生しない');
 before=await counts();await page.evaluate(()=>{cfg.sfx=0;resetFighterLock();fighterLockTick(.1);SND.frame(.1);for(let i=0;i<5;i++)fighterLockTick(.1);SND.frame(.2)});assert.deepEqual(await counts(),before,name+' 効果音量ゼロ');
 assert.deepEqual(errors,[]);console.log(name,shooter,'lock PASS',r);await ctx.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
