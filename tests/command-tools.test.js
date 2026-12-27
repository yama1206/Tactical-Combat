// 長押し選択・ジェスチャーの維持・自軍撃破マーカーと通信（PC・スマホ縦横）。
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
for(const [name,width,height,touch] of [['pc',1280,720,false],['portrait',390,844,true],['landscape',844,390,true]]){
 if(process.env.VIEW&&name!==process.env.VIEW)continue;
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve(__dirname,'../index.html'),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof bossHud==='function');
 await page.evaluate(touch=>{cfg.mute=true;cfg.quality='低';cfg.map='平原';cfg.fog=false;start(true,[0]);units=[];unitMap.clear();mode='command';device=touch?'touch':'pc';window.A1=spawn(3,0,800,500);window.A2=spawn(0,0,820,500);window.A3=spawn(5,0,810,520);window.FAR=spawn(2,0,1500,900);spawn(3,1,815,510);spawn(0,1,1650,900);for(const u of units){u.order={k:'hold',x:u.x,y:u.y};u.cd=1e6}selected=A1;chosen=[];frozen=true;cmdView={x:W/2,y:H/2,zoom:1};draw();layoutUI();draw()},touch);
 const pos=()=>page.evaluate(()=>[c.clientWidth/2+(A1.x-cam.x)*cam.z,c.clientHeight/2+(A1.y-cam.y)*cam.z*tiltOf()]);
 const cdp=touch?await ctx.newCDPSession(page):null;
 const down=async(x,y)=>touch?cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]}):page.mouse.move(x,y).then(()=>page.mouse.down());
 const up=async()=>touch?cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):page.mouse.up();
 await down(...await pos());await page.waitForFunction(()=>!!unitPickerState).catch(async error=>{console.log(name,await page.evaluate(()=>({running,paused,mode,point:[c.clientWidth/2+(A1.x-cam.x)*cam.z,c.clientHeight/2+(A1.y-cam.y)*cam.z*tiltOf()],ptrs:[...ptrs],drag,hold:!!unitHold,target:document.elementFromPoint(c.clientWidth/2+(A1.x-cam.x)*cam.z,c.clientHeight/2+(A1.y-cam.y)*cam.z*tiltOf())?.outerHTML.slice(0,180)})));if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'command-failed-'+name+'.png')});throw error});await up();assert.ok(await page.evaluate(()=>!!unitPickerState),name+' 長押しを離しても一覧は開いたまま');
 const visible=await page.locator('#unitPicker [data-unit]').count();assert.equal(visible,3,name+' 周辺の味方のみ');
 assert.equal(await page.evaluate(()=>paused),false,name+' 一覧で一時停止しない');
 await page.evaluate(()=>{A2.hp=61});await page.waitForFunction(()=>document.querySelector('[data-unit="'+A2.id+'"]')?.textContent.includes('61/120')).catch(async error=>{console.log('HP refresh',name,await page.evaluate(()=>({state:unitPickerState,hidden:unitPicker.hidden,selected:selected?.id,chosen:chosen.map(u=>u.id),hp:A2.hp,html:unitPicker.innerHTML,paused,running})),errors);if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'command-refresh-'+name+'.png')});throw error});
 const box=await page.locator('#unitPicker').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+.5&&box.y+box.height<=height+.5,name+' 一覧が画面内');
 assert.ok(await page.evaluate(()=>[...unitPicker.querySelectorAll('button')].every(e=>e.getBoundingClientRect().height>=44)),name+' 44px');
 if(process.env.SHOT)await page.screenshot({path:path.join(process.env.SHOT,'command-list-'+name+'.png')});
 const id=await page.evaluate(()=>A2.id);await page.locator('#unitPicker [data-unit="'+id+'"]').click();assert.deepEqual(await page.evaluate(()=>[getSel().map(u=>u.id),selected.id,unitPicker.hidden]),[[id],id,true],name+' 一覧から1体を選ぶ');
 // タッチはボタンで範囲選択を開始。PCは従来どおりドラッグする。
 if(touch)await page.locator('#rangeBtn').tap();
 const [x,y]=await pos();await page.evaluate(([x,y,touch])=>{const emit=(type,cx,cy)=>c.dispatchEvent(new PointerEvent(type,{pointerId:99,pointerType:touch?'touch':'mouse',clientX:cx,clientY:cy,button:0,bubbles:true}));emit('pointerdown',x-18,y-18);emit('pointermove',x+45,y+45)},[x,y,touch]);
 await page.waitForTimeout(550);assert.equal(await page.evaluate(()=>!!unitPickerState),false,name+' ドラッグで長押し取消');await page.evaluate(([x,y,touch])=>c.dispatchEvent(new PointerEvent('pointerup',{pointerId:99,pointerType:touch?'touch':'mouse',clientX:x+45,clientY:y+45,button:0,bubbles:true})),[x,y,touch]);assert.ok(await page.evaluate(()=>getSel().length>=2),name+' 範囲選択');if(touch)assert.equal(await page.evaluate(()=>touchRange),false,name+' 選択後は画面移動へ戻る');
 if(touch){await down(x,y);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1},{x:x+70,y:y+10,id:2}]});await page.waitForTimeout(550);assert.equal(await page.evaluate(()=>!!unitPickerState),false,name+' 2本指で長押し取消');await up()}
 const result=await page.evaluate(()=>{const out={};closeUnitPicker();mode='command';pendingCmd=null;chosen=[];
  net.role='host';PL.set(1,{team:0,mode:'direct',sel:A3.id});openUnitPicker(A1);out.busy=!unitPicker.querySelector('[data-unit="'+A3.id+'"]');PL.clear();net.role=null;
  menu();out.menu=unitPicker.hidden;hide();mode='command';
  const deadId=A1.id,x=A1.x,y=A1.y;A1.hp=0;update(.01);commandToolsTick(0);out.loss=lossMarks.length===1&&lossMarks[0].id===deadId&&lossMarks[0].x===x&&lossMarks[0].y===y&&lossMarks[0].i===3;
  commandToolsTick(0);out.once=lossMarks.length===1;
  const snap=netSnap(0),other=netSnap(1),ownEf=snap.ef.find(e=>e[9]===deadId),foeEf=other.ef.find(e=>e[9]===deadId);out.packet=ownEf?.[10]===1&&ownEf[11]===3&&foeEf?.[10]===0&&foeEf[11]===null;
  frozen=true;commandToolsTick(100);out.freeze=lossMarks.length===1&&lossMarks[0].left===6;
  frozen=false;commandToolsTick(7);out.expire=lossMarks.length===0;commandToolsTick(0);out.noReplay=lossMarks.length===0;
  commandToolsReset();net.role='guest';netApply(snap);commandToolsTick(0);out.guest=lossMarks.length===1;netApply(snap);commandToolsTick(0);out.guestOnce=lossMarks.length===1;
  commandToolsReset();netApply(other);commandToolsTick(0);out.enemy=lossMarks.length===0;net.role=null;
  netApply(snap);commandToolsReset();frozen=true;commandToolsTick(0);draw();
  device='pad';cursor={x:A2.x,y:A2.y};commandToolsTick(0);out.pad=squadBtn.style.display==='block'&&openUnitPicker(cursor)&&uiItems([unitPicker]).length>=2;closeUnitPicker();device='pc';commandToolsTick(0);
  out.noTypes=!document.querySelector('#unitPicker [data-type]');return out;
 });for(const[k,v] of Object.entries(result))assert.equal(v,true,name+' '+k);
 if(process.env.SHOT){await page.evaluate(()=>{toastEl.style.opacity='0';drawMini();draw()});await page.screenshot({path:path.join(process.env.SHOT,'command-loss-'+name+'.png')})}
 assert.deepEqual(errors,[]);console.log(name,'PASS',result);await ctx.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
