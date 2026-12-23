// ボス戦の自動テスト: node tests/boss.test.js（SHOT=出力先 でスクリーンショット保存）
// 戦場の成立、弱点の仕組み（本体は守られ、条件を満たすとむき出し→3段階→撃破）、負けの条件、記録、設定の復元、スマホ縦横・パッド、協力（2タブ）を確認する
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream'});r.end(d)})});await new Promise(r=>srv.listen(0,r));
const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`,browser=await chromium.launch(),errs=[];
const ready=p=>p.waitForFunction(()=>typeof bossMenu==='function'&&typeof edList==='function'&&BGART.tex.grass&&BGART.obj.tree&&BGART.base.hq),open=async ctx=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await ready(p);return p};
const shot=async(p,n)=>{if(SHOT){await p.waitForTimeout(250);await p.screenshot({path:`${SHOT}/${n}.png`})}},until=(p,f,a)=>p.waitForFunction(f,a,{timeout:8000}),text=p=>p.innerText('#panel');
const go=(p,id,diff,picks)=>p.evaluate(([id,diff,picks])=>{bossOpt={id,diff};bossMenu();bossGo();formPicks=picks;rndStart();paused=true;mode='command';selected=null},[id,diff,picks]);
try{
 const ctx=await browser.newContext({viewport:{width:1280,height:800}}),p=await open(ctx);
 const before=await p.evaluate(()=>{cfg.map='峠';cfg.funds=20000;cfg.income=500;save();menu();return JSON.stringify(ROOM_KEYS.map(k=>cfg[k]))});
 // ---- 戦場：注意なし・全拠点へ車両で行ける・ボスの通り道は地図の中 ----
 assert.deepEqual(await p.evaluate(()=>Object.keys(BOSS).filter(id=>{const d=bossMap(id);if(!rndMapOk(d))return true;return BOSS[id].path.some(([x,y])=>x<1||y<1||x>29||y>19)})),[]);
 // ---- 編成・生産・図鑑に出ない ----
 assert.equal(await p.evaluate(()=>T.some((t,i)=>t.boss&&facType(i)!=='')),false,'生産画面に出ない');assert.deepEqual(await p.evaluate(()=>[T.some((t,i)=>t.boss&&unitOk(i)),(book(),/ベヒモス|主砲|機関部/.test(panel.textContent))]),[false,false]);await p.evaluate(()=>menu());
 await p.click('[onclick="bossMenu()"]');await shot(p,'boss-menu');assert.equal(await p.locator('.bossCard').count(),3);await p.locator('.bossCard').nth(1).click();assert.match(await text(p),/倒し方\s+障壁は/);
 // ---- 仕組み ----
 for(const id of['tank','fort','air']){await go(p,id,'中級',[3,6,0,1]);
  const r=await p.evaluate(id=>{const c=boss.core,o={};for(const u of units)if(!u.bs)u.hp=u.team===0?1e6:0;const step=(s,f)=>{for(let k=0;k<s*20&&running;k++){for(const u of units)if(u.team===0)u.hp=1e6;if(f)f();update(1/20)}};
   o.hq=bases.filter(b=>b.type==='司令部').map(b=>b.team).join();o.funds=[cfg.funds,cfg.deploy,money[1]];o.parts=boss.parts.length;
   // 守られている間は、弾も爆風も本体に通らず、狙いにもならない
   const h=c.hp;splash(c.x,c.y,55,0,9,0);shots.push({x:c.x-c.r-20,y:c.y,h:0,a:0,team:0,i:4,elite:1,life:1,speed:450});for(const q of boss.parts)q.hp=T[q.i][2];step(.4);o.safe=c.hp===h&&c.shut;o.aim=(()=>{const u=units.find(u=>u.team===0&&u.i===3);u.x=c.x-200;u.y=c.y;u.vis=null;updateVis();const t=pickTarget(u,900);return!t||t.bs!==1})();
   // 予告つきの砲撃：予告が先に出て、着弾で傷つく
   const v=units.find(u=>u.team===0&&u.i===0);v.x=300;v.y=1000;v.order={k:'hold',x:300,y:1000};boss.zones=[];bossZone(300,1000,95,170);const z=boss.zones[0];o.warn=z.dur>=3;let hit=false;for(let k=0;k<20*4;k++){const b=v.hp;update(1/20);if(v.hp<b&&!boss.zones.includes(z))hit=true;v.hp=1e6}o.hit=hit;
   // 弱点をふさぐ→むき出し→3段階で撃破
   o.open=[];for(let ph=0;ph<3;ph++){if(id==='fort'){for(const b of bases)if(b.type==='発電所'){for(const u of units)if(u.team===1&&!u.bs)u.hp=0;const w=units.find(u=>u.team===0&&u.i===0);w.x=b.x;w.y=b.y;w.order={k:'hold',x:b.x,y:b.y};step(10.6,()=>{w.x=b.x;w.y=b.y;for(const u of units)if(u.team===1&&!u.bs)u.hp=0});if(b.team!==0&&!boss.open)o.open.push('占領できない')}}else for(const q of boss.parts)q.hp=0;
    step(.1);o.open.push(boss.open&&!c.shut&&boss.phase===ph&&canHit(4,c.i)>0);const m=T[c.i][2];hurt(c,1e5*0+m*.34,0,0,4);step(.1)}
   o.end=[running,lastResult?.win,localStorage.tcBoss!==undefined];return o},id);
  console.log(id,JSON.stringify(r));assert.deepEqual(r,{hq:'0',funds:[30000,8,0],parts:{tank:5,fort:6,air:6}[id],safe:true,aim:true,warn:true,hit:true,open:[true,true,true],end:[false,true,true]});assert.match(await text(p),/撃破！[\s\S]*撃破タイム[\s\S]*最速記録！/);await shot(p,'boss-win-'+id)}
 // ---- 時間切れで装甲が戻る・段階は進まない ----
 await go(p,'tank','初級',[3]);assert.deepEqual(await p.evaluate(()=>{for(const u of units)if(u.team===0)u.hp=1e6;for(const q of boss.parts)q.hp=0;for(let k=0;k<20*26;k++)update(1/20);return[boss.open,boss.phase,boss.core.shut,boss.parts.every(q=>q.hp>0)]}),[false,0,true,true]);
 // ---- 負け：司令部へ着かれる・時間切れ・歩兵では司令部を取られない ----
 const lose=async(id,f)=>{await go(p,id,'中級',[3]);return p.evaluate(([id,f])=>{for(const u of units)if(u.team===0){u.hp=1e6;u.x=60;u.y=1900;u.order={k:'hold',x:60,y:1900}}new Function(f)();for(let k=0;k<20*60&&running;k++){for(const u of units)if(u.team===0)u.hp=1e6;update(1/20)}return[running,lastResult.win,boss.why]},[id,f])};
 assert.deepEqual(await lose('tank','boss.core.x=390;boss.core.y=1050;boss.pi=99'),[false,false,'司令部がボスに破壊されました']);assert.match(await text(p),/ボスの残りHP\s+100%/);
 assert.deepEqual(await lose('fort','boss.limit=20'),[false,false,'殲滅砲で司令部が消し飛びました']);
 assert.equal(await p.evaluate(()=>{bossOpt={id:'fort',diff:'初級'};bossMenu();bossGo();formPicks=[3];rndStart();paused=true;const q=spawn(0,1,250,1050);q.order={k:'hold',x:250,y:1050};for(const u of units)if(u.team===0){u.x=60;u.y=1900;u.hp=1e6;u.order={k:'hold',x:60,y:1900}}for(let k=0;k<20*25;k++){q.hp=120;update(1/20)}return running&&bases[0].team}),0);
 // ---- 守られた本体への攻撃命令は、壊せる部位へ切り替わる。自由行動の味方は予告から逃げる ----
 await go(p,'tank','中級',[3,3]);assert.deepEqual(await p.evaluate(()=>{const[u,v]=units.filter(u=>u.team===0);u.x=boss.core.x-260;u.y=boss.core.y;u.order={k:'attack',uid:boss.core.id};updateVis();think(u);const a=unitMap.get(u.tgt)?.bs;v.order={k:'free'};v.x=900;v.y=600;boss.zones=[];bossZone(900,600,95,170);boss.guns=99;v.hp=1e6;for(let k=0;k<20*2.9;k++)update(1/20);return[a,Math.hypot(v.x-900,v.y-600)>90]}),[2,true]);
 await p.evaluate(()=>exitBattle());assert.equal(await p.evaluate(()=>JSON.stringify(ROOM_KEYS.map(k=>cfg[k]))),before,'設定が戻る');
 // 普通の試合に影響しない
 assert.equal(await p.evaluate(()=>{start(false,[3]);const r=boss===null&&bossEl.style.display!=='block';for(let k=0;k<100;k++)update(.05);exitBattle();return r}),true);await ctx.close();
 // ---- スマホ縦横・PC：はみ出し、札の重なり、タッチで開始 ----
 await Promise.all([[390,844],[844,390],[360,640],[667,375]].map(async([width,height])=>{const c=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),q=await open(c),tag=width+'x'+height;await q.locator('[onclick="bossMenu()"]').tap();await shot(q,'boss-menu-'+tag);
  assert.deepEqual(await q.evaluate(()=>{const bad=[];for(const e of panel.querySelectorAll('button,canvas,h2,p')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.left<-1||r.right>innerWidth+1||e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2)bad.push('横:'+e.textContent.slice(0,14));if(e.tagName==='BUTTON'&&r.height<43.5)bad.push('低い:'+e.textContent.slice(0,14))}return bad}),[],tag);
  await q.locator('.bossCard').nth(1).tap();await q.locator('.bossLv button').nth(1).tap();assert.deepEqual(await q.evaluate(()=>[bossOpt.id,bossOpt.diff]),['fort','中級']);await q.locator('text=編成へ').tap();await q.evaluate(()=>{formPicks=[3,0];renderFormation()});await q.locator('text=出撃開始').tap();await q.waitForTimeout(700);await shot(q,'boss-'+tag);
  assert.deepEqual(await q.evaluate(()=>{toast('テストのお知らせです');const R=e=>e.getBoundingClientRect(),hit=(a,b)=>a.width&&b.width&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1,B=R(bossEl),bad=[];if(!B.width||B.left<0||B.right>innerWidth)bad.push('札');for(const[n,e]of[['HUD',hudEl],['顔',document.getElementById('sgFace')],['地図',miniBtn],['お知らせ',toastEl]])if(hit(B,R(e)))bad.push(n);for(const e of bossEl.querySelectorAll('span,.bbTop'))if(e.scrollWidth>e.clientWidth+1)bad.push('文字:'+e.textContent);return bad}),[],tag);await c.close()}));
 // ---- 仮想パッド：選んで出撃、○で戻る ----
 {const c=await browser.newContext({viewport:{width:1280,height:720}});await c.addInitScript(()=>{window.vp={connected:true,index:0,id:'v',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.vp]});const q=await open(c),press=async i=>{await q.evaluate(i=>{vp.buttons[i]={pressed:true,value:1}},i);await q.waitForTimeout(60);await q.evaluate(i=>{vp.buttons[i]={pressed:false,value:0}},i);await q.waitForTimeout(60)},at=async s=>{await q.evaluate(s=>padFocus(panel.querySelector(s)),s);await press(0)};
  await press(12);await at('[onclick="bossMenu()"]');await at('.bossCard:nth-child(3)');assert.equal(await q.evaluate(()=>bossOpt.id),'air');await at('[onclick="bossGo()"]');assert.equal(await q.evaluate(()=>uiScreen),'編成');await press(1);assert.equal(await q.evaluate(()=>uiScreen),'ボス戦');await press(1);assert.equal(await q.evaluate(()=>uiScreen+(rnd===null)),'TACTICAL COMBATtrue');await c.close()}
 // ---- 協力 ----
 {const c=await browser.newContext({viewport:{width:1100,height:760}}),H=await open(c),G=await open(c);await H.evaluate(()=>{bossOpt={id:'air',diff:'初級'};bossMenu();bossCoop()});await until(H,()=>net.role==='host'&&lobbyUp());const code=await H.evaluate(()=>net.code);await G.evaluate(c=>{netJoin(c)},code);await until(G,()=>rnd?.kind==='boss'&&cfg.funds===42000&&/協力のボス戦/.test(panel.textContent));assert.equal(await G.locator('.bossCard').count(),0);
  await H.locator('.bossCard').nth(0).click();await until(G,()=>rnd.st.boss==='tank'&&/ベヒモス/.test(panel.textContent));await shot(H,'boss-lobby');
  for(const[q,a]of[[H,[3,3]],[G,[6,0]]])await q.evaluate(a=>{formPicks=a;renderFormation();netReady()},a);await until(G,()=>running&&net.gotSnap&&boss?.core&&boss.parts.length===5);
  assert.deepEqual(await G.evaluate(()=>[T[boss.core.i][2],bases.filter(b=>b.type==='司令部').length,boss.core.shut]),await H.evaluate(()=>[T[boss.core.i][2],1,true]));await H.evaluate(()=>{bossZone(900,900,95,10)});await until(G,()=>boss.zones.length>0);
  await H.evaluate(()=>{for(const q of boss.parts)q.hp=0});await until(G,()=>boss.open&&!boss.core.shut&&/炉心がむき出し/.test(bossEl.textContent));await shot(G,'boss-guest');await H.evaluate(()=>{boss.phase=2;boss.core.hp=0});await until(G,()=>!running&&/撃破！/.test(panel.textContent));assert.match(await text(H),/撃破！/);assert.equal(await H.evaluate(()=>JSON.parse(localStorage.tcBoss).tankCoop['初級']>0),true);
  await H.click('text=ロビーへ');await until(H,()=>lobbyUp());await G.click('#panel button:has-text("ロビーへ")');await until(G,()=>lobbyUp());await H.evaluate(()=>netLeave());await until(G,()=>net.role===null&&rnd===null);await c.close()}
 assert.deepEqual(errs,[]);console.log('ALL OK')
}finally{await browser.close();srv.close()}})().catch(e=>{console.error(e);process.exit(1)});
