// node tests/battle-report.test.js (Playwright + Chromium)
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname;
 const file=path.resolve(root,'.'+decodeURIComponent(name));
 if(!file.startsWith(root+path.sep)){res.writeHead(404).end();return}
 fs.readFile(file,(err,data)=>{
  if(err){res.writeHead(404).end();return}
  const type={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[path.extname(file)];
  if(type)res.setHeader('Content-Type',type);res.end(data);
 });
});
(async()=>{
 let browser;const errors=[];
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const url='http://127.0.0.1:'+server.address().port+'/index.html?net=local';
  const ctx=await browser.newContext();
  const open=async context=>{const page=await context.newPage();page.on('pageerror',err=>errors.push(err.message));await page.goto(url);return page};
  const host=await open(ctx);
  const solo=await host.evaluate(()=>{
   start(false,[0],[2]);paused=true;
   const city=bases.find(b=>b.team<0),inf=units.find(u=>u.team===0),foe=units.find(u=>u.team===1);
   inf.x=city.x;inf.y=city.y;inf.order={k:'hold',x:city.x,y:city.y};city.p=9.99;city.by=0;
   foe.hp=17;hurt(foe,999,0,0,0);hurt(foe,999,0,0,0);
   update(1/60);
   const data=[brRows(0),brRows(1)];
   if(running)end(true);
   const shown=panel.querySelector('.brTypes').textContent;
   const oldTable=!!panel.querySelector('table.res');
   start(false,[0],[2]);paused=true;const cleared=brRows(0).length===0&&brRows(1).length===0;
   running=false;menu();
   return {data,shown,oldTable,cleared};
  });
  assert.deepEqual(solo.data,[[[0,17,1,0]],[[2,0,0,1]]]);assert.match(solo.shown,/歩兵/);assert.ok(solo.oldTable&&solo.cleared);
  const guest=await open(ctx);
  await host.evaluate(()=>netHost());const code=await host.evaluate(()=>net.code);
  await guest.evaluate(code=>{netJoin(code)},code);
  await guest.waitForFunction(()=>net.state==='lobby');
  // Move to the opposing team so the two clients must show different reports.
  await guest.evaluate(()=>netSeat(4));await guest.waitForFunction(()=>net.team===1);
  await host.evaluate(()=>{formPicks=[0];netReady()});await guest.evaluate(()=>{formPicks=[2];netReady()});
  await guest.waitForFunction(()=>running&&units.length>0);
  await host.evaluate(()=>{brAdd(0,0,'cap',2);brAdd(1,2,'dmg',37);end(true)});
  await guest.waitForSelector('.battleReport');
  assert.match(await host.locator('.brTypes').innerText(),/歩兵/);
  assert.match(await guest.locator('.brTypes').innerText(),/偵察車/);
  assert.deepEqual(await guest.locator('.brSummary b').allTextContents(),['37','0','0']);
  assert.doesNotMatch(await guest.locator('.brTypes').innerText(),/歩兵/);
  const coop=await browser.newContext();
  const ch=await open(coop),cg=await open(coop);
  await ch.evaluate(()=>{campBrief(0);return netHost()});
  const campCode=await ch.evaluate(()=>net.code);
  await cg.evaluate(code=>campJoin(code),campCode);
  await cg.waitForFunction(()=>net.state==='lobby'&&camp?.i===0);
  await ch.evaluate(()=>{formPicks=[0];netReady()});
  await cg.evaluate(()=>{formPicks=[0];netReady()});
  await cg.waitForFunction(()=>running&&units.length>0);
  await ch.evaluate(()=>{brAdd(0,0,'dmg',42);brAdd(1,2,'dmg',99);end(true)});
  await cg.waitForSelector('.battleReport');
  for(const client of [ch,cg]){
   assert.deepEqual(await client.locator('.brSummary b').allTextContents(),['42','0','0']);
   assert.match(await client.locator('#panel').innerText(),/作戦成功/);
   assert.ok(await client.evaluate(()=>campWon(0)));
  }
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await open(mobile);
  for(const [width,height] of [[390,844],[844,390],[1200,750]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>{show(resultHTML(true,[],T.map((_,i)=>[i,12345,3,2]).filter(([i])=>!T[i].boss)))});
   assert.equal(await page.locator('.brTypes li').count(),18);
   assert.ok(await page.evaluate(()=>{
    const report=document.querySelector('.battleReport'),pan=report.closest('#panel>div'),bounds=report.getBoundingClientRect();
    return bounds.left>=0&&bounds.right<=innerWidth&&report.scrollWidth<=report.clientWidth+1&&pan.clientHeight<=innerHeight;
   }),width+'x'+height+' report must fit');
   await page.getByRole('button',{name:'タイトルへ',exact:true}).tap();
   await page.getByRole('heading',{name:'TACTICAL COMBAT',exact:true}).waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: actual HP, capture, loss, reset; two-client versus and campaign co-op; phone portrait/landscape and desktop; touch return; no runtime errors');
 } finally {if(browser)await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
