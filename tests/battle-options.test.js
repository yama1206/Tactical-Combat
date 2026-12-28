// 生産短縮・ショーグン設定・停止スタート（PC・スマホ縦横）
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
 for(const [name,width,height,touch] of [['pc',1280,720,false],['portrait',390,844,true],['landscape',844,390,true]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto('file://'+path.resolve(__dirname,'../index.html'));
  await page.evaluate(touch=>{cfg.mute=true;cfg.map='平原';device=touch?'touch':'pc';settings()},touch);
  await page.getByLabel('ショーグンのスキルカットイン（1.2秒）',{exact:true}).uncheck();
  await page.getByLabel('ショーグン効果（両軍）',{exact:true}).uncheck();
  assert.deepEqual(await page.evaluate(()=>{const c=JSON.parse(localStorage.tc);return[c.sgCutin,c.shogunEffects,roomCfg().shogunEffects,ROOM_KEYS.includes('sgCutin')]}),[false,false,false,false],name+' 設定の保存・試合ルールと個人演出の分離');
  await page.reload();await page.evaluate(()=>{cfg.map='平原';start(false,[0,3],[0]);window.unit0=units.find(u=>u.team===0);unit0.order={k:'move',x:unit0.x+200,y:unit0.y};window.x0=unit0.x;buy(0,0)});
  await page.waitForTimeout(350);
  assert.deepEqual(await page.evaluate(()=>[stopped(),elapsed,unit0.x===x0,queue[0].left,document.querySelector('#hud .stopBtn').textContent]),[true,0,true,6.4,'再開'],name+' 開始から時間・移動・生産が停止');
  const tests=await page.evaluate(()=>{
   const out={},close=(a,b)=>Math.abs(a-b)<1e-8;
   const oldProd=[8,15,15,22,45,30,22,30,45,52,18,34,60,38,15,20,28,60,35,25];
   out.production=T.slice(0,20).every((t,i)=>close(t[7],oldProd[i]*.8));
   out.noEffects=SHOGUN_IDS.every(id=>{shog[0]={id,g:10,t:20,n:0};return ['atk','def','spd','range','cd','cost','cap','rep','flank'].every(k=>sgMul(0,k)===1)&&[0,3,7].every(i=>sgUnit(0,'atk',i)===1&&sgUnit(0,'spd',i)===1)&&!sgActive(0)&&!sgUse(0)});
   cfg.fog=true;shog[0].id='binwan';out.noVision=sgVision(0)===1;cfg.fog=false;
   shog[0].g=0;sgCharge(0,2);sgTick(1);out.noGauge=shog[0].g===0;
   shog[0].id='gouka';shots=[];shoot({...unit0,i:3,cd:0,hp:T[3][2]},0);out.noElite=shots[0].elite===1;shots=[];
   shog[0].id='yarikuri';training=false;out.noDiscount=price(3,0)===T[3][1];
   sgHud();out.noSkillButton=document.getElementById('skillBtn').style.display==='none';
   const keepRnd=rnd,keepMul=rndMul;rnd={};rndMul=()=>1.2;out.perks=close(sgMul(0,'range'),1.2)&&close(sgUnit(0,'atk',3),1.2);rnd=keepRnd;rndMul=keepMul;
   cfg.shogunEffects=true;shog[0]={id:'klaus',g:10,t:0,n:0};cfg.sgCutin=true;sgBannerPrev=[0,0,0,0];sgUse(0);sgBannerTick();
   const banner=document.getElementById('sgBanner');out.shortCut=sgBannerUntil-performance.now()>1000&&sgBannerUntil-performance.now()<=1200&&parseFloat(getComputedStyle(banner.querySelector('.cutBand')).animationDuration)===1.2;
   setSgCutin(false);out.cutOff=banner.style.display==='none'&&sgActive(0);
   shog[0].t=0;shog[0].g=10;sgUse(0);sgBannerTick();setSgCutin(true);sgBannerTick();out.noReplay=banner.style.display==='none';
   out.skillOn=sgMul(0,'cd')<1;
   // 生産予約そのものも全兵種・両軍で短縮済み。完了するまでの実時間を施設ごとに確認。
   cfg.map='海岸線の攻防';cfg.shogunEffects=false;start(true,[0]);cfg.cap=100;cfg.deploy=1;money=[1e7,1e7];autoDeploy=false;
   out.queue=true;for(const team of[0,1])for(let i=0;i<20;i++){queue=[];if(buy(i,team)!=='ok'){out.queue=false;continue}const q=queue[0];out.queue&&=close(q.total,oldProd[i]*.8)&&q.left===q.total;const total=q.left;tickProduction(total-.01);out.queue&&=queue.includes(q);tickProduction(.02);out.queue&&=!queue.includes(q)}
   net.role='host';start(false,[0],[0]);out.online=!stopped()&&!frozen;net.role=null;
   tutStart();out.tutorial=!stopped();tutEnd();running=false;
   settings();out.cutinReachable=uiItems([panel]).includes(panel.querySelector('input[onchange="setSgCutin(this.checked)"]'));
   out.touchArea=[...panel.querySelectorAll('.sgEffectOption,.sgCutinOption')].every(e=>e.getBoundingClientRect().height>=44);out.fits=document.documentElement.scrollWidth<=innerWidth;
   return out;
  });
  for(const [k,v] of Object.entries(tests))assert.equal(v,true,name+' '+k);
  await page.evaluate(()=>{cfg.map='平原';start(false,[0],[0]);cpuBuy=()=>{}});await page.locator('#hud .stopBtn').click();await page.waitForTimeout(300);
  assert.ok(await page.evaluate(()=>elapsed>0&&!stopped()),name+' 再開ボタン');
  assert.deepEqual(errors,[]);console.log(name,'PASS',tests);await ctx.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
