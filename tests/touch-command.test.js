// 一本指の画面移動、二本指の拡大縮小、ボタンから一度だけ範囲選択。
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
for(const [name,width,height] of [['portrait',390,844],['landscape',844,390]]){
 if(process.env.VIEW&&process.env.VIEW!==name)continue;
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/assets/**',r=>r.abort());
 await page.goto('file://'+path.resolve(__dirname,'../index.html'),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof BOSS==='object'&&typeof evHud==='function');
 await page.evaluate(()=>{cfg.mute=true;cfg.quality='低';cfg.map='平原';cfg.fog=false;start(true,[0]);frozen=true;device='touch';
  window.fixture=()=>{closeUnitPicker();units=[];unitMap.clear();chosen=[];selected=null;mode='command';pendingCmd=null;rallyPick=-1;cmdView={x:W/2,y:H/2,zoom:2};refreshCmdbar();draw();layoutUI();draw();
   const x=c.clientWidth/2,y=(hudEl.getBoundingClientRect().bottom+guide.getBoundingClientRect().top)/2,k=cam.z*tiltOf(),p=worldAt(x,y);
   window.UA=spawn(3,0,p.x-20/cam.z,p.y-10/k);window.UB=spawn(0,0,p.x+20/cam.z,p.y+10/k);window.UC=spawn(5,0,p.x,p.y+18/k);window.UF=spawn(2,0,p.x+100/cam.z,p.y);spawn(3,1,p.x,p.y);for(const u of units){u.order={k:'hold',x:u.x,y:u.y};u.cd=1e6}selected=UA;commandToolsTick(0);return{x,y,cam:{...cam},box:[x-38,y-32,x+38,y+32],ids:[UA.id,UB.id,UC.id]}};
  window.pe=(type,id,x,y)=>c.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',bubbles:true,clientX:x,clientY:y,button:0,buttons:type==='pointerup'?0:1}));
 });
 const cdp=await ctx.newCDPSession(page),send=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([id,x,y])=>({id,x,y}))});
 let f=await page.evaluate(()=>fixture());
 // 通常の一本指移動では、選択や保留中の命令を変えない。
 await page.evaluate(()=>{chosen=[UA];pendingCmd='attack';refreshCmdbar();draw();layoutUI();draw()});f=await page.evaluate(()=>({x:c.clientWidth/2,y:(hudEl.getBoundingClientRect().bottom+guide.getBoundingClientRect().top)/2,cam:{...cam},anchor:worldAt(c.clientWidth/2,(hudEl.getBoundingClientRect().bottom+guide.getBoundingClientRect().top)/2)}));
 await send('touchStart',[[1,f.x,f.y]]);await send('touchMove',[[1,f.x+48,f.y+20]]);await page.waitForFunction(()=>drag?.pan);
 assert.equal(await page.evaluate(()=>!!unitPickerState),false);
 const pan=await page.evaluate(([x,y])=>({cam:{...cam},point:worldAt(x,y),chosen:getSel().map(u=>u.id),pending:pendingCmd,order:UA.order.k}),[f.x+48,f.y+20]);
 assert.ok(pan.cam.x<f.cam.x);assert.equal(pan.cam.z,f.cam.z);assert.ok(Math.abs(pan.point.x-f.anchor.x)<.01&&Math.abs(pan.point.y-f.anchor.y)<.01);
 await send('touchEnd',[]);assert.deepEqual(await page.evaluate(()=>[chosen.length,pendingCmd,UA.order.k]),[1,'attack','hold']);
 // 通常タップは単体選択、二本指は倍率とカメラだけを変える。
 f=await page.evaluate(()=>fixture());const at=await page.evaluate(()=>[c.clientWidth/2+(UA.x-cam.x)*cam.z,c.clientHeight/2+(UA.y-cam.y)*cam.z*tiltOf()]);
 await send('touchStart',[[1,...at]]);await send('touchEnd',[]);assert.deepEqual(await page.evaluate(()=>getSel().map(u=>u.id)),[f.ids[0]]);
 f=await page.evaluate(()=>fixture());
 await send('touchStart',[[1,f.x-30,f.y],[2,f.x+30,f.y]]);await send('touchMove',[[1,f.x-50,f.y+8],[2,f.x+70,f.y+8]]);
 await page.waitForFunction(()=>cmdView.zoom>3);
 assert.equal(await page.evaluate(()=>getSel().length),0);assert.equal(await page.evaluate(()=>!!unitPickerState),false);
 await send('touchEnd',[[1,f.x-50,f.y+8]]);await send('touchMove',[[1,f.x-35,f.y+8]]);await send('touchEnd',[]);
 assert.deepEqual(await page.evaluate(()=>[getSel().length,UA.order.k,ptrs.size,!!drag]),[0,'hold',0,false]);
 // ボタンは未選択でも押せる。枠を描く間はカメラ・倍率を保つ。
 f=await page.evaluate(()=>fixture());await page.waitForFunction(()=>rangeBtn.style.display==='block');
 const button=await page.locator('#rangeBtn').boundingBox();assert.ok(button.height>=44&&button.width>=44&&button.x>=0&&button.x+button.width<=width&&button.y+button.height<=height);
 await page.locator('#rangeBtn').tap();assert.equal(await page.evaluate(()=>touchRange),true);
 const [x0,y0,x1,y1]=f.box;await send('touchStart',[[1,x0,y0]]);await send('touchMove',[[1,x1,y1]]);await page.waitForFunction(()=>drag?.box);
 assert.equal(await page.evaluate(()=>!!unitHold||!!unitPickerState),false);assert.deepEqual(await page.evaluate(()=>({...cam})),f.cam);
 if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'touch-range-'+name+'.png')});
 await send('touchEnd',[]);assert.deepEqual(await page.evaluate(()=>getSel().map(u=>u.id).sort((a,b)=>a-b)),f.ids);
 assert.equal(await page.evaluate(()=>touchRange),false);assert.equal(await page.locator('#rangeBtn').getAttribute('aria-pressed'),'false');
 // 続く一本指は画面移動へ自動復帰し、選んだ部隊へ誤命令しない。
 await send('touchStart',[[1,f.x,f.y]]);await send('touchMove',[[1,f.x-35,f.y]]);await send('touchEnd',[]);
 assert.deepEqual(await page.evaluate(()=>getSel().map(u=>u.id).sort((a,b)=>a-b)),f.ids);assert.equal(await page.evaluate(()=>UA.order.k),'hold');
 // 逆向きの枠、取消・割込み、残った指の解除で選択や命令が発生しない。
 const edge=await page.evaluate(()=>{const out={};const p=fixture(),[a,b,cx,d]=p.box;
  toggleTouchRange();pe('pointerdown',41,cx,d);pe('pointermove',41,a,b);pe('pointerup',41,a,b);out.reverse=chosen.length===3&&!touchRange;
  const cancel=type=>{toggleTouchRange();pe('pointerdown',42,a,b);pe('pointermove',42,cx,d);pe(type,42,cx,d);return chosen.length===3&&!touchRange&&!drag&&ptrs.size===0};
  out.cancel=cancel('pointercancel');out.capture=cancel('lostpointercapture');
  toggleTouchRange();toggleTouchRange();out.buttonCancel=!touchRange&&chosen.length===3;
  toggleTouchRange();pe('pointerdown',43,a,b);pe('pointerdown',44,cx,d);pe('pointermove',44,cx+10,d);pe('pointerup',44,cx+10,d);pe('pointerup',43,a,b);out.pinchCancel=!touchRange&&chosen.length===3&&!drag;
  toggleTouchRange();pe('pointerdown',45,a,b);pe('pointermove',45,cx,d);menu();hide();pe('pointerup',45,cx,d);out.menu=!touchRange&&!drag&&chosen.length===3;
  toggleTouchRange();switchMode();out.mode=!touchRange&&!drag&&mode==='direct';switchMode();
  toggleTouchRange();window.dispatchEvent(new Event('blur'));out.blur=!touchRange&&!drag;
  toggleTouchRange();cmdButton('move');out.command=!touchRange&&pendingCmd==='move';pendingCmd=null;
  toggleTouchRange();selectAll();out.all=!touchRange&&chosen.length===4;
  chosen=[UA];selected=UA;goDirect();const yy=(hudEl.getBoundingClientRect().bottom+innerHeight-70)/2,lx=innerWidth*.25,rx=innerWidth*.75;
  pe('pointerdown',71,lx,yy);pe('pointermove',71,lx+35,yy);pe('pointerdown',72,rx,yy);pe('pointermove',72,rx+70,yy);out.direct=joy[0]>.1&&touchFire&&!touchRange;pe('pointerup',71,lx+35,yy);pe('pointerup',72,rx+70,yy);out.directEnd=!touchFire&&joy[0]===0;switchMode();fixture();
  const separate=(a,b)=>a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom,rect=()=>rangeBtn.getBoundingClientRect();commandToolsTick(0);
  boss={id:'tank',core:{i:BOSS.tank.core,hp:T[BOSS.tank.core][2]},parts:[],hq:0,open:false,limit:0};bossHud();out.boss=separate(rect(),document.getElementById('bossBar').getBoundingClientRect());boss=null;bossHud();
  ev={k:'storm',on:false,t:10};evHud(1);evPlace();out.event=separate(rect(),evBtn.getBoundingClientRect());ev=null;evHud(0);
  capBtn.style.display='flex';placeCap();out.cap=separate(rect(),capBtn.getBoundingClientRect());capBtn.style.display='none';
  setMini(true);draw();layoutUI();commandToolsTick(0);const rr=rect();out.mini=separate(rr,mini.getBoundingClientRect())&&separate(rr,document.getElementById('sgFace').getBoundingClientRect())&&rr.bottom<innerHeight;setMini(false);commandToolsTick(0);
  fixture();pe('pointerdown',51,a,b);pe('pointerdown',52,cx,d);pe('pointerdown',53,cx+10,d+10);for(const id of [53,52,51])pe('pointerup',id,cx,d);out.third=chosen.length===0&&ptrs.size===0&&!drag;
  return out});for(const[k,v]of Object.entries(edge))assert.equal(v,true,name+' '+k);
 // 画面回転で描きかけの枠を取り消す。
 await page.evaluate(()=>{fixture();toggleTouchRange();pe('pointerdown',61,innerWidth/2,innerHeight/2)});
 await page.setViewportSize({width:height,height:width});await page.waitForFunction(()=>!touchRange&&!drag&&ptrs.size===0);
 assert.deepEqual(errors,[]);console.log(name,'touch gestures PASS',edge);await ctx.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
