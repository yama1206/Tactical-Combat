// ランダム戦場のマルチプレイの自動テスト: node tests/random-online.test.js（SHOT=出力先 でスクリーンショット保存）
// ?net=local の複数タブで、協力の連戦（人数による調整・強化の希望・途中参加・離脱・敗北・再挑戦・部屋の作り直し）、協力のランダム戦、対戦用のランダム戦場を確認する。
// ひとり用の連戦の保存・最高記録・全国ランキングに影響しないことも確認する
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream'});r.end(d)})});await new Promise(r=>srv.listen(0,r));
const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`,browser=await chromium.launch(),errs=[],calls=[];
const ready=p=>p.waitForFunction(()=>typeof rndMenu==='function'&&typeof edList==='function'&&BGART.tex.grass&&BGART.obj.tree&&BGART.base.hq&&BGART.tex.water&&BGART.tex.bridge&&BGART.tex.sea);
const open=async(ctx,name)=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(name+' '+e.message));p.on('request',q=>{if(q.url().includes('firebase'))calls.push(q.url())});await p.goto(url);await ready(p);await p.evaluate(n=>{cfg.name=n;cfg.map='峠';cfg.funds=20000;save();menu()},name);return p};
const shot=async(p,n)=>{if(SHOT){await p.waitForTimeout(250);await p.screenshot({path:`${SHOT}/${n}.png`})}},text=p=>p.innerText('#panel'),until=(p,f,a)=>p.waitForFunction(f,a,{timeout:8000});
const join=async(G,H)=>{const code=await H.evaluate(()=>net.code);await G.evaluate(c=>{netJoin(c)},code);await until(G,()=>net.state==='lobby'&&net.seats.length)};
const readyUp=async(p,picks)=>{await until(p,()=>lobbyUp());await p.evaluate(a=>{formPicks=a;renderFormation();netReady()},picks)};
const fits=async(p,n)=>{await shot(p,n);assert.deepEqual(await p.evaluate(()=>{const bad=[];for(const e of panel.querySelectorAll('button,select,img,h2,p')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.left<-1||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2&&e.tagName==='BUTTON')bad.push('横:'+(e.textContent||e.tagName).slice(0,14));if(e.matches('.rndModes button,.rndPerks button,.rndVsBar button,.rndVsBar select')&&r.height<43.5)bad.push('低い:'+e.textContent.slice(0,14))}return bad}),[],n)};
try{
 const ctx=await browser.newContext({viewport:{width:1280,height:800}});
 // 端末ごとに保存を分けたいが、BroadcastChannel は同じコンテキストの中だけなので、保存は共通になる
 const H=await open(ctx,'りょう'),G=await open(ctx,'なかま'),before=await H.evaluate(()=>JSON.stringify(ROOM_KEYS.map(k=>cfg[k])));
 await H.evaluate(()=>{localStorage.tcRunBest='3';localStorage.tcRun='{"solo":1}'});
 // ---- 協力の連戦 ----
 await H.click('[onclick="rndMenu()"]');await shot(H,'menu');await H.click('text=協力で連戦');await until(H,()=>net.role==='host'&&lobbyUp());
 assert.match(await text(H),/協力の連戦　1戦目/);assert.deepEqual(await H.evaluate(()=>[cfg.funds,cfg.deploy,cfg.cap,capD(1)]),[10000,8,20,4]);
 await H.evaluate(()=>{formPicks=[0,0];renderFormation()});await join(G,H);await until(H,()=>rnd.x===1);await until(G,()=>rnd&&cfg.funds===13000);
 assert.deepEqual(await H.evaluate(()=>[cfg.funds,cfg.deploy,cfg.cap,capD(1),formPicks.join()]),[13000,10,24,6,'0,0'],'1人増えた分');
 assert.deepEqual(await G.evaluate(()=>[net.team,rnd.kind,rnd.n,rnd.room,cfg.map]),[0,'run',1,true,'net:room']);assert.equal(await G.evaluate(()=>rnd.st.def.t===curMap().tiles),true);assert.match(await text(G),/協力の連戦　1戦目/);assert(!/Bチーム|試合の設定/.test(await text(G)+await text(H)));await shot(H,'lobby-host');await shot(G,'lobby-guest');
 await H.keyboard.press('Escape');assert(await H.evaluate(()=>rnd&&net.role==='host'&&lobbyUp()),'Escでも部屋は続く');
 await readyUp(H,[3,0]);await until(G,()=>net.seats[0].ready&&/準備完了/.test(panel.textContent));assert.equal(await H.evaluate(()=>running),false);await readyUp(G,[0,0]);await until(G,()=>running&&net.gotSnap);
 assert.deepEqual(await H.evaluate(()=>[units.filter(u=>u.team===0&&u.pl===0).length,units.filter(u=>u.team===0&&u.pl===1).length,units.filter(u=>u.team===1).length>=rnd.st.force.length,SEATS[1],isCpuUnit(units.find(u=>u.team===1)),isCpuUnit(units.find(u=>u.team===0))]),[2,2,true,1,true,false]);
 assert.equal(await G.evaluate(()=>units.filter(u=>u.team===0&&u.pl===1).length),2);await H.waitForTimeout(1200);await shot(G,'battle-guest');
 // 参加者の命令がホストで実行される
 const uid=await G.evaluate(()=>{const u=units.find(u=>u.team===0&&u.pl===1);A('issue','hold',null,[u.id]);return u.id});await until(H,id=>unitMap.get(id)?.order.k==='hold',uid);
 await H.evaluate(()=>end(true));await until(G,()=>!running&&/協力で1連勝！/.test(panel.textContent));await shot(H,'win-host');await shot(G,'win-guest');assert(/なかま/.test(await text(H))&&/CPU/.test(await text(G))&&!/P5/.test(await text(G)));
 // 強化は希望を伝えて、ホストが決める。参加者は決められない
 await G.click('text=部隊の強化へ');const k=await G.evaluate(()=>{const k=rnd.offer[2];rndPick(k);return k});assert.equal(await G.evaluate(()=>rnd.n),1);await H.click('text=部隊の強化へ');await G.locator('.rndPerks button').nth(2).click();await until(H,()=>/希望：なかま/.test(panel.textContent));await shot(H,'perk-host');await shot(G,'perk-guest');
 // 途中参加：強化選びの最中に入ると、同じ画面から始まる
 const G2=await open(ctx,'さんにんめ');await join(G2,H);await until(G2,()=>uiScreen==='部隊の強化');assert.equal(await H.evaluate(()=>uiScreen),'部隊の強化');
 await H.locator('.rndPerks button').nth(2).click();for(const p of[H,G,G2])await until(p,()=>lobbyUp()&&rnd.n===2&&/協力の連戦　2戦目/.test(panel.textContent));
 assert.deepEqual(await G.evaluate(()=>rnd.perks),{[k]:1});assert.equal(await H.evaluate(()=>rnd.x),2);assert.equal(await H.evaluate(()=>formPicks.join()),'3,0','前の編成を覚えている');
 // 生産費の強化は参加者の画面にも出る
 await H.evaluate(()=>{rnd.shogun='nekketsu';rnd.perks={cost:1,atk:1};rnd.st.sg='nekketsu';rndApply();rndNetSync(true)});await readyUp(H,[0]);await readyUp(G,[0]);await readyUp(G2,[]);for(const p of[G,G2])await until(p,()=>running&&net.gotSnap);assert.deepEqual(await G.evaluate(()=>[price(3,0),price(3,1)]),await H.evaluate(()=>[price(3,0),price(3,1)]));assert.equal(await H.evaluate(()=>price(3,0)<price(3,1)),true);
 // 戦闘中に1人抜けても続き、次のロビーでは人数の調整が戻る
 await G2.evaluate(()=>exitBattle());await until(H,()=>net.seats[2].kind==='cpu');assert.equal(await H.evaluate(()=>running&&cfg.deploy),8+4);assert.equal(await G2.evaluate(()=>rnd===null&&net.role===null&&cfg.map),'峠');await G2.close();
 await H.evaluate(()=>end(true));await until(G,()=>/協力で2連勝/.test(panel.textContent));assert.deepEqual(await H.evaluate(()=>[net.seats[2].kind,rnd.x,cfg.funds]),['empty',1,14000]);
 // 部屋を閉じても、部屋を作り直して強化選びから続けられる
 const st=await H.evaluate(()=>[rnd.n,rnd.offer.join()]);await H.click('text=部隊の強化へ');await H.click('text=部屋を出る');await until(G,()=>net.role===null&&rnd===null);assert.equal(await H.evaluate(()=>JSON.stringify(ROOM_KEYS.map(k=>cfg[k]))),before,'設定が戻る');assert.equal(await G.evaluate(()=>JSON.stringify(ROOM_KEYS.map(k=>cfg[k]))),before,'参加者の設定が戻る');
 await H.reload();await ready(H);await H.click('[onclick="rndMenu()"]');await H.click('text=協力の連戦を続ける（2戦目）');await until(H,()=>uiScreen==='部隊の強化'&&net.role==='host');assert.deepEqual(await H.evaluate(()=>[rnd.n,rnd.offer.join()]),st);await join(G,H);await until(G,()=>uiScreen==='部隊の強化');await H.locator('.rndPerks button').first().click();
 // 敗北：参加者はホストを待ち、ホストが始めると1戦目のロビーへ
 await readyUp(H,[0]);await readyUp(G,[0]);await until(G,()=>running&&net.gotSnap);await H.evaluate(()=>end(false));await until(G,()=>/協力の記録 2連勝/.test(panel.textContent));await shot(G,'lose-guest');await G.click('#panel button:has-text("ロビーへ")');assert.match(await text(G),/ホストを待っています/);assert.equal(await H.evaluate(()=>localStorage.tcRunCoop??null),null);
 await H.click('text=もう一度挑戦');await until(G,()=>lobbyUp()&&rnd.n===1&&!Object.keys(rnd.perks).length);
 // ひとり用の記録・途中経過・ランキングには触れていない
 assert.deepEqual(await H.evaluate(()=>[localStorage.tcRunBest,localStorage.tcRunBestSg??null,localStorage.tcRun,localStorage.tcRunBestCoop]),['3',null,'{"solo":1}','2']);assert.deepEqual(calls,[]);
 // 実際に最後まで戦って決着する（ホストは全員分を自動にして早送り）
 await readyUp(H,[0,0,0]);await readyUp(G,[0,0]);await until(G,()=>running&&net.gotSnap);
 const war=await H.evaluate(()=>{paused=true;mode='command';selected=null;const n0=units.filter(u=>terrainSpeed(cls(u),u.x,u.y)===0).length;for(let k=0;k<20*420&&running;k++){if(k%60===0&&money[0]>4000)buy(rand()<.5?0:3,0);update(1/20)}return{n0,end:!running,sec:Math.round(elapsed),foe:lastResult?.rows.some(r=>r.team===1&&r.dmg>0)}});console.log('協力の戦闘',war);assert(war.end&&war.foe&&war.n0===0);await until(G,()=>!running);
 await H.evaluate(()=>netLeave());await until(G,()=>net.role===null);
 // ---- 協力のランダム戦 ----
 await H.evaluate(()=>rndMenu());
 await H.selectOption('.rndModes select[onchange*="front"]','navy');
 await H.evaluate(()=>rndCoop('once'));await until(H,()=>lobbyUp());await join(G,H);await until(G,()=>lobbyUp()&&rnd?.kind==='once'&&rnd.x===1&&cfg.funds===rnd.st.own+3000);assert.match(await text(G),/協力のランダム戦/);
 assert.equal(await G.evaluate(()=>curMap().front),'navy');
 const t0=await G.evaluate(()=>rnd.st.def.t);await readyUp(G,[0]);await until(H,()=>net.seats[1].ready);await H.click('text=戦場を引き直す');await until(G,t=>rnd.st.def.t!==t&&curMap().tiles===rnd.st.def.t&&!net.seats[1].ready,t0);assert.equal(await H.evaluate(()=>cfg.funds-rnd.st.own),3000,'引き直しても人数の分は1回だけ');assert.equal(await G.evaluate(()=>cfg.funds),await H.evaluate(()=>cfg.funds),'参加者にも同じ資金');
 await readyUp(H,[0]);await readyUp(G,[0]);await until(G,()=>running&&net.gotSnap);assert.equal(await G.evaluate(()=>curMap().front),'navy');
 assert.equal(await H.evaluate(()=>rnd.st.force.includes(16)),true);
 const own=await H.evaluate(()=>rnd.st.own),t1=await H.evaluate(()=>{end(true);return rnd.st.def.t});await until(G,()=>/ロビーへ/.test(panel.textContent));await H.click('text=同じ戦場でもう一度');assert.equal(await H.evaluate(()=>rnd.st.def.t),t1);assert.equal(await H.evaluate(()=>rnd.st.own),own,'同じ戦場なら同じ資金');await G.click('#panel button:has-text("ロビーへ")');await until(G,()=>lobbyUp());assert.equal(await H.evaluate(()=>localStorage.tcRunBestCoop),'2');
 await H.evaluate(()=>netLeave());await until(G,()=>net.role===null);
 // ---- ランダム戦場で対戦 ----
 await H.evaluate(()=>rndMenu());await H.click('text=ランダム戦場で対戦');assert(await H.evaluate(()=>cfg.map===RND_VS&&rnd===null));await H.selectOption('.rndVsBar select[onchange*="front"]','air');
 assert.equal(await H.evaluate(()=>curMap().front),'air');
 await shot(H,'vs-setup');const v0=await H.evaluate(()=>curMap().tiles),f0=await H.evaluate(()=>cfg.funds);await H.click('.rndVsBar button');
 const okF=v=>v>=7000&&v<=20000&&v%1000===0,f1=await H.evaluate(()=>cfg.funds);assert(okF(f0)&&okF(f1)&&f0!==f1,'引き直すと資金も変わる');assert((await H.innerText('.rndVsBar')).includes(f1.toLocaleString('ja-JP')));assert.deepEqual(await H.evaluate(()=>{const o=JSON.parse(localStorage.tc);return[o.map,o.funds]}),['峠',20000],'端末には元の設定を残す');assert.notEqual(await H.evaluate(()=>curMap().tiles),v0);await H.evaluate(()=>{setupGo(2);setupNext()});await until(H,()=>net.role==='host'&&uiScreen==='編成');await join(G,H);await until(G,()=>uiScreen==='編成'&&net.team===1);assert.equal(await G.evaluate(()=>curMap().tiles),await H.evaluate(()=>curMap().tiles));assert.equal(await G.evaluate(()=>cfg.funds),f1,'参加者も同じ資金');await shot(G,'vs-lobby');
 await readyUp(H,[0,0]);await readyUp(G,[0,0]);await until(G,()=>running&&net.gotSnap);const v1=await H.evaluate(()=>curMap().tiles);assert.equal(await G.evaluate(()=>curMap().tiles),v1);assert.equal(await G.evaluate(()=>curMap().front),'air');await H.waitForTimeout(600);await shot(G,'vs-battle');
 await H.evaluate(()=>end(true));await until(G,()=>/DEFEAT/.test(panel.textContent));assert.equal(await H.evaluate(()=>curMap().tiles),v1);await G.evaluate(()=>menu());await readyUp(G,[0]);await H.evaluate(()=>menu());await until(G,t=>curMap().tiles!==t&&!net.seats[4].ready,v1);assert.equal(await G.evaluate(()=>curMap().tiles),await H.evaluate(()=>curMap().tiles),'次の試合は新しい戦場');assert.equal(await G.evaluate(()=>curMap().front),'air');const f2=await H.evaluate(()=>cfg.funds);assert(okF(f2)&&f2!==f1,'次の試合は新しい資金');await until(G,f=>cfg.funds===f,f2);
 // 普通のマップへ変えれば、そのまま使える
 await H.evaluate(()=>{setOpt('map','河川')});await until(G,()=>cfg.map==='河川'&&cfg.funds===20000);
 // 選んでいる間に自分で変えた資金はその試合に使い、部屋を出た後も自分の設定として残る
 assert.equal(await H.evaluate(()=>{rndVsRoll();setOpt('funds',30000);return cfg.funds}),30000);await H.evaluate(()=>{rndVsRoll();netLeave()});assert.deepEqual(await H.evaluate(()=>[cfg.map,cfg.funds]),['河川',30000]);await until(G,()=>net.role===null);assert.equal(await G.evaluate(()=>cfg.map),'峠');
 // キャンペーン協力：参加者の画面にも、ほかの人の準備完了がすぐ出る
 await H.evaluate(()=>{campBrief(0);netHost()});await until(H,()=>lobbyUp()&&!!camp);await join(G,H);await readyUp(H,[0]);await until(G,()=>/準備完了/.test(panel.querySelector('.seat').textContent));await readyUp(G,[0]);await until(G,()=>running&&!rnd);await H.evaluate(()=>exitBattle());await until(G,()=>net.role===null);
 await ctx.close();
 // ---- スマホ縦横 ----
 for(const vp of[{width:390,height:844},{width:844,height:390},{width:360,height:640}]){const c=await browser.newContext({viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:2}),a=await open(c,'十二文字のなまえですよお'),b=await open(c,'なかま'),tag='-'+vp.width+'x'+vp.height;
  await a.evaluate(()=>onlineMenu());await fits(a,'online'+tag);await a.evaluate(()=>rndMenu());await fits(a,'menu'+tag);await a.locator('text=協力で連戦').tap();await until(a,()=>lobbyUp());await join(b,a);await until(b,()=>lobbyUp());await fits(a,'lobby-host'+tag);await fits(b,'lobby'+tag);
  await readyUp(a,[0]);await readyUp(b,[0]);await until(b,()=>running&&net.gotSnap);await a.evaluate(()=>end(true));await until(b,()=>!running);await fits(b,'win'+tag);await a.locator('text=部隊の強化へ').tap();await b.locator('text=部隊の強化へ').tap();await b.locator('.rndPerks button').first().tap();await until(a,()=>/希望/.test(panel.textContent));await fits(a,'perk'+tag);await fits(b,'perk-guest'+tag);await a.locator('.rndPerks button').first().tap();await until(b,()=>lobbyUp());
  await a.evaluate(()=>{netLeave();rndMenu()});await fits(a,'menu2'+tag);await a.evaluate(()=>rndVsStart());await fits(a,'vs'+tag);await a.evaluate(()=>netHost());await until(a,()=>uiScreen==='編成');await until(b,()=>net.role===null);await join(b,a);await until(b,()=>uiScreen==='編成');await fits(b,'vs-lobby'+tag);await c.close()}
 assert.deepEqual(errs,[]);console.log('ALL OK')
}finally{await browser.close();srv.close()}})().catch(e=>{console.error(e);process.exit(1)});
