// node tests/facility-production.test.js (Playwright + Chromium)
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(404).end();return}
 fs.readFile(file,(err,data)=>{
  if(err){res.writeHead(404).end();return}
  const type={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp'}[path.extname(file)];
  if(type)res.setHeader('Content-Type',type);res.end(data);
 });
});
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const url='http://127.0.0.1:'+server.address().port+'/index.html?net=local',errors=[];
  const open=async ctx=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);return p};
  const solo=await open(await browser.newContext());
  const logic=await solo.evaluate(()=>{
   start(true,[0]);paused=true;autoDeploy=false;cfg.cap=25;money[0]=1e6;
   bases=[{type:'工場',team:0},{type:'工場',team:0},{type:'空港',team:0}];
   const result=[buy(0,0,0),buy(1,0,0),buy(0,0,1),buy(7,0,2),buy(0,0,2)];
   tickProduction(2);const first=queue.map(q=>[q.bid,q.left]);
   tickProduction(6);const second=queue.map(q=>[q.bid,q.left]);
   tickProduction(1);const third=queue.map(q=>[q.bid,q.left]);
   const id=queue.find(q=>q.bid===2).id,before=money[0],paid=queue.find(q=>q.id===id).paid;
   bases[2].team=1;tickProduction(1);
   return {result,first,second,third,refund:money[0]-before===paid,gone:!queue.some(q=>q.id===id),built:reserve[0].map(r=>r.i)};
  });
  assert.deepEqual(logic,{result:['ok','ok','ok','ok','nofac'],first:[[0,4.4],[0,12],[1,4.4],[2,22]],second:[[0,12],[2,16]],third:[[0,11],[2,15]],refund:true,gone:true,built:[0,0]});
  const mobile=await open(await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}));
  const fit=async (p,label)=>assert.deepEqual(await p.evaluate(()=>{
   const card=document.querySelector('.prodPanel'),outer=panel.getBoundingClientRect(),r=card.getBoundingClientRect();
   return [...card.querySelectorAll('button,select')].filter(b=>{
    const q=b.getBoundingClientRect();return q.height<44||q.top<r.top||q.bottom>r.bottom+.5||q.left<r.left||q.right>r.right+.5||q.top<outer.top||q.bottom>outer.bottom+.5;
   }).map(b=>b.innerText).concat(card.scrollHeight>card.clientHeight+1||card.scrollWidth>card.clientWidth+1?['overflow']:[]);
  }),[],label);
  for(const [width,height] of [[390,844],[844,390],[568,320],[320,568]]){
   await mobile.setViewportSize({width,height});
   const {factory,airport}=await mobile.evaluate(()=>{
    cfg.cap=30;start(true,[0]);money[0]=1e6;const base=bases.findIndex(b=>b.team===0&&b.type==='工場');
    const a=bases[base],airport=bases.push({...a,x:a.x+125,type:'空港'})-1;
    const s=units.find(u=>u.team===0);s.x=a.x;s.y=a.y;s.order={k:'hold',x:a.x,y:a.y};selected=s;mode='direct';draw();return {factory:base,airport};
   });
   const point=async id=>mobile.evaluate(id=>{draw();const b=bases[id];return {x:innerWidth/2+(b.x-cam.x)*cam.z,y:innerHeight/2+(b.y-cam.y)*cam.z*tiltOf()}},id);
   let {x,y}=await point(factory);
   if(width===390){
    const cdp=await mobile.context().newCDPSession(mobile);
    for(const [type,touchPoints] of [['touchStart',[{x,y}]],['touchMove',[{x:x+45,y}]],['touchEnd',[]]])await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    assert.ok(await mobile.evaluate(()=>!prodOpen),'a swipe starting on a facility must not open production');
    ({x,y}=await point(factory));
   }
   await mobile.touchscreen.tap(x,y);
   await mobile.locator('.prodPanel').waitFor();assert.equal(await mobile.evaluate(()=>prodBid),factory);
   assert.equal(await mobile.locator('.prodUnits button').count(),10);await fit(mobile,'factory '+width);
   for(let n=0;n<4;n++)await mobile.locator('.prodUnits [data-unit="0"]').tap();
   assert.match(await mobile.locator('#prodStatus').innerText(),/生産中：歩兵/);
   await mobile.getByRole('button',{name:'予約',exact:true}).tap();await fit(mobile,'queue '+width);
   const ids=await mobile.evaluate(()=>queue.filter(q=>q.bid===prodBid).map(q=>q.id));
   await mobile.getByRole('button',{name:'次へ',exact:true}).tap();
   await mobile.getByRole('button',{name:'取消',exact:true}).first().tap();
   assert.ok(await mobile.evaluate(id=>!queue.some(q=>q.id===id),ids[2]));
   await mobile.getByRole('button',{name:'設定',exact:true}).tap();await fit(mobile,'settings '+width);
   await mobile.evaluate(()=>{bases[prodBid].rally={x:100,y:100};prodView('opts')});await fit(mobile,'rally settings '+width);
   await mobile.evaluate(()=>{for(let n=0;n<7;n++)reserve[0].push(resEntry(n,T[n][2],0));autoDeploy=false});
   await mobile.getByRole('button',{name:'倉庫',exact:true}).tap();await fit(mobile,'stock '+width);
   await mobile.getByRole('button',{name:'施設変更',exact:true}).tap();await fit(mobile,'select '+width);
   await mobile.getByRole('button',{name:'戻る',exact:true}).tap();
   ({x,y}=await point(airport));await mobile.touchscreen.tap(x,y);
   assert.equal(await mobile.evaluate(()=>prodBid),airport);
   assert.deepEqual(await mobile.locator('.prodUnits button').evaluateAll(el=>el.map(x=>+x.dataset.unit)),[7,8,9,15]);
   await fit(mobile,'airport '+width);await mobile.getByRole('button',{name:'戻る',exact:true}).tap();
  }
  await solo.evaluate(()=>{start(true,[0]);mode='command';draw()});
  const where=await solo.evaluate(()=>{const b=bases.find(b=>isProdBase(b));return {x:innerWidth/2+(b.x-cam.x)*cam.z,y:innerHeight/2+(b.y-cam.y)*cam.z*tiltOf()}});
  await solo.mouse.click(where.x,where.y);await fit(solo,'desktop');assert.ok(await solo.evaluate(()=>prodOpen));
  await solo.keyboard.press('Escape');assert.ok(await solo.evaluate(()=>!prodOpen));await solo.keyboard.press('b');assert.ok(await solo.evaluate(()=>prodOpen));
  // 指揮モード：ユニット選択中は拠点を押しても生産を開かず移動命令、解除後は開く（スマホ縦横・PC・パッド）
  const setup=p=>p.evaluate(()=>{
   hide();cfg.cap=30;start(true,[0]);const f=bases.findIndex(b=>b.team===0&&b.type==='工場'),B=bases[f];
   const ids=[f,...['空港','港'].map((type,n)=>bases.push({...B,x:B.x+150*(n+1),type})-1)];
   const u=units.find(u=>u.team===0);u.x=u.px=B.x+75;u.y=u.py=B.y+250;const e=units.find(e=>e.team===1);units=[u,e];e.x=e.px=W-60;e.y=e.py=60;e.order={k:'hold',x:e.x,y:e.y};
   window.tu=u;mode='command';cmdView={x:B.x+150,y:B.y,zoom:3};paused=false;return ids});
  const reset=(p,sel)=>p.evaluate(sel=>{hide();tu.order={k:'free'};chosen=sel?[tu]:[];selected=tu;pendingCmd=null;multiSelect=false;refreshCmdbar();draw()},sel);
  const spot=(p,id)=>p.evaluate(id=>{const b=bases[id];cmdView={x:b.x,y:b.y,zoom:3};draw();const x=innerWidth/2+(b.x-cam.x)*cam.z,y=innerHeight/2+(b.y-cam.y)*cam.z*tiltOf();return {x,y,hit:document.elementFromPoint(x,y)===c,el:document.elementFromPoint(x,y)?.outerHTML.slice(0,80)}},id);
  const state=(p,id)=>p.evaluate(id=>({open:prodOpen,k:tu.order.k,near:dist(tu.order,bases[id])<60,sel:getSel().length}),id);
  const check=async (p,label,press)=>{for(const id of await setup(p)){
   await reset(p,true);let s=await spot(p,id);assert.ok(s.hit,label+' base is on the battlefield '+JSON.stringify(s));await press(s,id);
   assert.deepEqual(await state(p,id),{open:false,k:'move',near:true,sel:0},label+' selected');
   await reset(p,false);s=await spot(p,id);await press(s,id);
   assert.equal(await p.evaluate(()=>prodOpen&&prodBid),id,label+' unselected');
  }};
  for(const [width,height] of [[390,844],[844,390]]){await mobile.setViewportSize({width,height});await check(mobile,'touch '+width,s=>mobile.touchscreen.tap(s.x,s.y))}
  await check(solo,'pc',s=>solo.mouse.click(s.x,s.y));
  await check(solo,'pad',(s,id)=>solo.evaluate(id=>{const real=getPad;device='pad';const b=bases[id];cursor={x:b.x,y:b.y};
   const buttons=Array.from({length:17},()=>({pressed:false,value:0}));getPad=()=>({index:0,axes:[0,0,0,0],buttons});pad(.016);
   buttons[0]={pressed:true,value:1};pad(.016);getPad=real;device='pc';prev=[]},id));
  // 実際に工場まで移動でき、解除ボタンのあとはタップで生産が開く。生産ボタンは選択中でも開ける
  await mobile.setViewportSize({width:390,height:844});const [fac]=await setup(mobile);await reset(mobile,true);
  let s=await spot(mobile,fac);await mobile.touchscreen.tap(s.x,s.y);
  assert.ok(await mobile.evaluate(f=>{paused=true;for(let n=0;n<1500&&dist(tu,bases[f])>=60;n++)update(1/30);paused=false;return dist(tu,bases[f])<60},fac),'the unit reaches the factory');
  await reset(mobile,true);await mobile.evaluate(()=>production());assert.ok(await mobile.evaluate(()=>prodOpen));await reset(mobile,true);
  await mobile.evaluate(()=>{tu.x=tu.px=tu.x+75;tu.y=tu.py=tu.y+250});
  await mobile.locator('#cmdbar').getByRole('button',{name:'解除',exact:true}).tap();s=await spot(mobile,fac);await mobile.touchscreen.tap(s.x,s.y);
  assert.ok(await mobile.evaluate(()=>prodOpen),'deselect then tap opens production');
  const ctx=await browser.newContext(),host=await open(ctx),guest=await open(ctx);
  await host.evaluate(()=>netHost());const code=await host.evaluate(()=>net.code);await guest.evaluate(code=>{netJoin(code)},code);
  await guest.waitForFunction(()=>net.state==='lobby');
  await guest.evaluate(()=>netSeat(4));await guest.waitForFunction(()=>net.team===1);
  await host.evaluate(()=>{formPicks=[0];netReady()});await guest.evaluate(()=>{formPicks=[0];netReady()});
  await guest.waitForFunction(()=>running&&bases.some(isProdBase)&&money[0]>=price(0,0));
  const bid=await guest.evaluate(()=>{const k=bases.findIndex(b=>isProdBase(b)&&b.type==='工場');production(k);return k});
  await guest.locator('.prodUnits [data-unit="0"]').click();
  await host.waitForFunction(k=>queue.some(q=>q.bid===k&&q.team===1&&q.i===0),bid);
  await guest.waitForFunction(k=>queue.some(q=>q.bid===k&&q.team===0&&q.i===0&&q.left<T[0][7]),bid);
  await guest.waitForFunction(()=>document.getElementById('prodStatus')?.textContent.includes('生産中：歩兵'));
  assert.match(await guest.locator('#prodStatus').innerText(),/生産中：歩兵/);
  assert.deepEqual(errors,[]);
  console.log('PASS: parallel facilities, sequential orders, refund on capture, mobile taps & no scroll, PC and two-tab guest orders');
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
