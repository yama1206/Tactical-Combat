// 実績と称号の自動テスト: node tests/achievements.test.js（SHOT=出力先 でスクリーンショット保存）
// 達成の判定・試合中の集計・以前の記録の反映・保存・称号の付け外し・オンラインでの共有・スマホ縦横のはみ出しを確認する
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream'});r.end(d)})});await new Promise(r=>srv.listen(0,r));
const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`,browser=await chromium.launch(),errs=[];
const ready=p=>p.waitForFunction(()=>typeof achMenu==='function'&&typeof rndMenu==='function'&&BGART.tex.grass);
const open=async(ctx,init)=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));if(init)await p.addInitScript(init);await p.goto(url);await ready(p);return p};
const shot=async(p,n)=>{if(SHOT){await p.waitForTimeout(400);await p.screenshot({path:`${SHOT}/${n}.png`})}};
const fits=async(p,n)=>{await shot(p,n);assert.deepEqual(await p.evaluate(()=>{const bad=[],box=panel.firstElementChild.getBoundingClientRect();for(const e of panel.querySelectorAll('button,h1,h2,p,.achCard,.achTxt b,.achTag,.achNum,.achUse')){if(e.closest('.reswrap'))continue;const r=e.getBoundingClientRect();if(!r.width)continue;if(r.left<box.left-1||r.right>box.right+1||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2&&e.matches('button,.achCard'))bad.push('横:'+e.textContent.slice(0,16));if(e.matches('button')&&!e.closest('.menuFront')&&e.closest('.achTabs,.achList')&&r.height<43.5)bad.push('低い:'+e.textContent.slice(0,16))}return bad}),[],n)};
// 1フレームずつ進めて、敵を全滅させて勝つ。o={picks,kill:[倒す側の兵種,倒される兵種],...}
const win=(p,o)=>p.evaluate(o=>{Object.assign(cfg,{map:'平原',funds:200000,difficulty:'中級',fog:false},o.cfg||{});start(!!o.training,o.picks,[0]);running=true;update(.02);
 for(const[a,b]of o.kill||[]){const v=spawn(b,1,900,500);hurt(v,1e6,0,undefined,a);update(.02)}
 if(o.lose)units.find(u=>u.team===0).hp=0;if(o.time)elapsed=o.time;update(.6);if(o.end==='lose'){for(const u of units)if(u.team===0)u.hp=0;reserve[0]=[];queue=[];money[0]=0}else{for(const u of units)if(u.team===1)u.hp=0;incoming=[];reserve[1]=[];queue=[];money[1]=0}
 update(.02);if(running)throw new Error('決着していない');return{got:Object.keys(achLoad().got),s:achLoad(),html:panel.innerText,shown:[...panel.querySelectorAll('.achGet [data-ach]')].map(e=>e.dataset.ach)}},o);
try{
 const ctx=await browser.newContext({viewport:{width:1280,height:800}}),p=await open(ctx);
 // 定義：称号の重複なし、分類・格が正しい
 const def=await p.evaluate(()=>({n:ACH_IDS.length,names:new Set(ACH_IDS.map(k=>ACH[k][1])).size,ok:ACH_IDS.every(k=>ACH_CATS[ACH[k][0]]&&[1,2,3].includes(ACH[k][3])&&(ACH[k][4].w||ACH[k][4].max>0)),badge:document.getElementById('achBtn').textContent}));
 assert.equal(def.names,def.n);assert(def.ok);assert.equal(def.badge,'実績と称号');
 // トレーニングは対象外
 let r=await win(p,{picks:[0],training:true,kill:[[0,4]]});assert.deepEqual(r.got,[]);assert.equal(r.s.win,0);
 // 負けても倒した数は残る。勝ちの実績は付かない
 r=await win(p,{picks:[0,0,0,3],kill:[[0,3]],end:'lose'});assert.deepEqual(r.got,[]);assert.equal(r.s.p['0_3'],1);assert.equal(r.s.win,0);
 // 歩兵だけ・損失なし・3体以下・3分以内。同じ試合は1回しか数えない
 r=await win(p,{picks:[0,1],kill:[[0,4],[8,12],[8,7]]});
 for(const k of['win1','inf','safe','few','fast','giant'])assert(r.shown.includes(k)&&r.got.includes(k),k);for(const k of['veh','air','night','long','hq','seal','low','bb','top','pal','rival','four','map'])assert(!r.got.includes(k),k);
 assert.equal(r.s.win,1);assert.equal(r.s.p['8_12'],1);assert(r.html.includes('実績達成'));await fits(p,'result-pc');
 assert.equal(await p.evaluate(()=>{resultHTML(true,[]);return achLoad().win}),1);
 // 味方の損失・兵種の混在・夜・長期戦・最上級
 await p.evaluate(()=>{delete localStorage.tcAch});
 r=await win(p,{picks:[2,3,0,0],lose:true,time:1300,cfg:{fog:true,difficulty:'最上級'},kill:[[1,3],[1,12],[1,12],[1,12],[13,17]]});
 for(const k of['win1','night','long','top','bb','cv'])assert(r.got.includes(k),k);for(const k of['inf','veh','safe','few','fast'])assert(!r.got.includes(k),k);
 assert.equal(r.s.use,1|1<<2|1<<3);
 r=await win(p,{picks:[2,3]});assert(r.got.includes('veh'));r=await win(p,{picks:[7,8]});assert(r.got.includes('air'));
 // 司令部の占領・追い詰められてからの逆転
 r=await p.evaluate(()=>{start(false,[0,0],[0]);update(.6);for(const b of bases)if(b.team===0&&b.type!=='司令部')b.team=1;update(.6);const h=bases.find(b=>b.type==='司令部'&&b.home===1),u=units.find(u=>u.team===0);for(const e of units)if(e.team===1)e.x=e.y=60;u.x=h.x;u.y=h.y;h.by=0;h.p=19.99;update(.02);return{run:running,got:Object.keys(achLoad().got),cap:achLoad().cap}});
 assert(!r.run&&r.got.includes('hq')&&r.got.includes('low')&&r.cap===1,JSON.stringify(r));
 // 目標ちょうどで達成
 r=await p.evaluate(()=>{const s=achLoad();s.p={'3_0':99};s.win=9;achStore(s);return achSync().got.kill100||''});assert.equal(r,'');
 r=await win(p,{picks:[3],kill:[[3,0]]});assert(r.got.includes('kill100')&&r.got.includes('win10'));
 // 称号の付け外しと戦績の表示。達成していないものは付けられない
 await p.evaluate(()=>{cfg.name='りょう';menu();achMenu(1)});await p.click('[data-ach=night]');assert.equal(await p.evaluate(()=>achTt()),'night');assert((await p.innerText('#achNow')).includes('夜戦の名手'));
 await p.evaluate(()=>achEquip('all'));assert.equal(await p.evaluate(()=>achTt()),'night');
 await win(p,{picks:[0]});assert.equal(await p.locator('.res tr.me .achTag').innerText(),'夜戦の名手');assert.equal(await p.locator('.res .achTag').count(),1);
 await p.evaluate(()=>{menu();achMenu(1)});await p.click('[data-ach=night]');assert.equal(await p.evaluate(()=>achTt()),'');
 // 壊れた保存データでも動く
 for(const v of['{','[]','{"got":{"x":1,"constructor":1},"p":{"99_1":5,"1_2":"a"},"sg":["constructor"],"title":"win1","win":-4}'])assert.deepEqual(await p.evaluate(v=>{localStorage.tcAch=v;const s=achLoad();return[Object.keys(s.got).length,Object.keys(s.p).length,s.sg.length,s.title,s.win]},v),[0,0,0,'',0]);
 await p.close();await ctx.close();
 // 以前からの記録（キャンペーン・連戦・チュートリアル）は起動時に反映し、タイトルに新着を出す
 const c2=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),q=await open(c2,()=>{if(!localStorage.tcAch){localStorage.tcCampaign='12';localStorage.tcRunBest='7';localStorage.tcTut='1'}});
 assert.deepEqual(await q.evaluate(()=>Object.keys(achLoad().got).sort()),['ch1','ch3','run3','run7','tut']);assert.equal(await q.innerText('#achBtn'),'実績と称号 新5');
 await fits(q,'title-phone');await q.tap('#achBtn');assert((await q.innerText('.achTabs')).includes('新'));for(let k=0;k<4;k++){await q.evaluate(k=>achMenu(k),k);await fits(q,'phone-'+k)}
 await q.evaluate(()=>menu());assert.equal(await q.innerText('#achBtn'),'実績と称号');
 for(const[w,h]of[[844,390],[360,640],[667,375],[1280,800]]){await q.setViewportSize({width:w,height:h});for(let k=0;k<4;k++){await q.evaluate(k=>achMenu(k),k);await fits(q,w+'-'+k)}await q.evaluate(()=>menu());await fits(q,w+'-title')}
 await q.setViewportSize({width:390,height:844});r=await win(q,{picks:[0,1],kill:[[0,4]]});assert(r.shown.length>=5);await fits(q,'result-phone');
 await c2.close();
 // オンライン：称号が部屋で見え、参加者にも自分の戦果で実績が付く。保存は共通なので、参加者の書き込みだけを見る
 const c3=await browser.newContext({viewport:{width:1000,height:700}}),H=await open(c3),G=await open(c3);
 await H.evaluate(()=>{localStorage.tcAch=JSON.stringify({got:{win1:'2026/1/1',hq:'2026/1/1'},title:'win1'});cfg.map='平原';matchSetup('host')});await H.evaluate(()=>netHost());
 await G.evaluate(()=>{const s=achLoad();s.title='hq';achStore(s)});const code=await H.evaluate(()=>net.code);await G.evaluate(c=>{netJoin(c)},code);await G.waitForFunction(()=>net.state==='lobby'&&net.seats.length);
 const gs=await G.evaluate(()=>net.seat);await H.waitForFunction(k=>net.seats[k].tt==='hq',gs);await G.waitForFunction(()=>net.seats[0].tt==='win1');
 await G.waitForFunction(()=>lobbyUp());const lob=await G.innerText('#panel');assert(lob.includes('小隊長')&&lob.includes('本陣強襲'));
 await G.evaluate(()=>achEquip('win1'));await H.waitForFunction(k=>net.seats[k].tt==='win1',gs);
 for(const x of[H,G])await x.evaluate(()=>{formPicks=[0];renderFormation();netReady()});await H.waitForFunction(()=>running);await G.waitForFunction(()=>running&&units.length);
 await H.evaluate(()=>{delete localStorage.tcAch;achStore=()=>{}});
 // 参加者の軍を勝たせる
 await H.evaluate(k=>{const t=seatTeam(k),v=spawn(12,1-t,900,500);hurt(v,1e6,t,k,9);update(.6);for(const u of units)if(u.team===1-t)u.hp=0;incoming=incoming.filter(s=>s.team===t);reserve[1-t]=[];queue=[];money[1-t]=0;update(.02)},gs);
 await G.waitForFunction(()=>!running&&document.querySelector('.achGet'));const g=await G.evaluate(()=>achLoad());assert.equal(g.win,1);assert.equal(g.p['9_12'],1);assert(g.got.rival&&g.got.win1&&!g.got.pal&&!g.got.top,JSON.stringify(g.got));
 assert.equal(await G.locator('.res .achTag').count(),1+1);
 assert.deepEqual(errs,[]);console.log('PASS achievements',def.n);
}finally{await browser.close();srv.close()}})().catch(e=>{console.error(e);process.exit(1)});
