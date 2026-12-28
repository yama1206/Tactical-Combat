// 今日の戦場の自動テスト: node tests/daily.test.js（SHOT=出力先 で画像保存）
// 本物のデータベースへは送らない。通信をすべて横取りし、通常はテスト内の簡易サーバー、EMU=http://127.0.0.1:9099 のときは Realtime Database エミュレーターへ流す
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT,EMU=process.env.EMU,sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const NS='?ns=iserog-5ec23-default-rtdb',db={};let mode='ok',clock=Date.now(),posts=0;const seen=[],denied=[401,{error:'Permission denied'}];
const today=()=>Math.floor((Date.now()+324e5)/864e5);
// ルール（daily.rules.txt）と同じ条件の簡易サーバー
function fake(m,p,q,body){const[,,day,,id]=p.split('/');if(m==='GET'){const D=db[day]?.list||{};if(id)return[200,D[id]||null];const n=+q.get('limitToFirst');if(q.get('orderBy')!=='"t"'||!(n>=1&&n<=50))return denied;return[200,Object.fromEntries(Object.entries(D).sort((a,b)=>a[1].t-b[1].t||(a[0]<b[0]?-1:1)).slice(0,n))]}
 const L=Object.keys(body).find(k=>k.includes('/list/')),[d,,i]=L.split('/'),f={...body[L]},key=body[d+'/key/'+i],D=db[d]||={list:{},key:{}},old=D.list[i],now=clock+=1000;if(f.at?.['.sv'])f.at=now;
 if(!/^\d{5}-[0-9a-f]{8}$/.test(d)||parseInt(d)!==today()||!/^[0-9a-f]{32}$/.test(i)||!/^[0-9a-f]{64}$/.test(key||'')||!(Number.isInteger(f.t)&&f.t>=100&&f.t<=99999)||!f.n||f.n.length>12)return denied;
 if(old?f.k!==D.key[i]||key===f.k||!(f.t<old.t&&f.at===now||f.t===old.t&&f.at===old.at):f.at!==now)return denied;D.list[i]=f;D.key[i]=key;return[200,body]}
const emu=async(m,p,q,b)=>{const x=await fetch(EMU+p+'.json'+NS+(q?'&'+q:''),{method:m,body:b||undefined});return[x.status,await x.json()]};
const route=async r=>{const q=r.request(),u=new URL(q.url()),p=decodeURIComponent(u.pathname).replace(/\.json$/,''),b=q.postData(),m=q.method(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};if(m==='OPTIONS')return r.fulfill({status:200,headers:H});seen.push(p);if(m==='PATCH')posts++;
 if(mode==='off')return r.abort();let out=denied;if(mode!=='403')out=EMU?await emu(m,p,u.search.slice(1),b):fake(m,p,u.searchParams,b&&JSON.parse(b));return r.fulfill({status:out[0],headers:H,contentType:'application/json',body:JSON.stringify(out[1])})};
const seed=async(day,n,t,i)=>{const id=sha('seed'+i).slice(0,32),b={[day+'/list/'+id]:{n,t,v:'0',c:1,k:'',at:{'.sv':'timestamp'}},[day+'/key/'+id]:sha('x'+i)},r=EMU?await emu('PATCH','/tcDaily','',JSON.stringify(b)):fake('PATCH','/tcDaily',null,b);assert.equal(r[0],200)};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream'});r.end(d)})});await new Promise(r=>srv.listen(0,r));
const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`,browser=await chromium.launch(),errs=[];
const ready=p=>p.waitForFunction(()=>typeof rndMenu==='function'&&typeof rankOpen==='function'&&typeof dailyOpen==='function'),open=async o=>{const c=await browser.newContext(o);await c.route('https://*.firebaseio.com/**',route);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await ready(p);return p};
const shot=async(p,n)=>{if(SHOT){await p.waitForTimeout(250);await p.screenshot({path:`${SHOT}/${n}.png`})}},txt=(p,s='#panel')=>p.innerText(s),idle=p=>p.waitForFunction(()=>!daySending&&!Object.values(dayList).some(L=>L.busy));
// クリアまで sec 秒かかったことにして終える
const play=(p,sec,win=true)=>p.evaluate(([sec,win])=>{dailyOpen();formPicks=[0,0];rndStart();elapsed=sec;end(win)},[sec,win]);
try{
 if(EMU){const R=n=>fs.readFileSync(path.join(__dirname,n),'utf8'),A={Authorization:'Bearer owner'};for(const[p,m,b]of[['/.settings/rules','PUT','{"rules":{'+R('daily.rules.txt')+R('ranking.rules.txt')+'"worlds":{".read":false}}}'],['/','DELETE']])assert.equal((await fetch(EMU+p+'.json'+NS,{method:m,headers:A,body:b})).status,200)}
 const p=await open({viewport:{width:1280,height:800}}),before=await p.evaluate(()=>JSON.stringify(ROOM_KEYS.map(k=>cfg[k])));
 // ---- 全員が同じ戦場：解放状況・個人の設定・端末が違っても一致し、日が変わると変わる ----
 const days=q=>q.evaluate(()=>{const n=dayNo(),a=[];for(let k=0;k<40;k++){const D=dayStage(n+k),s=D.st;a.push([D.key,D.shogun,s.sg,s.theme,s.army,s.diff,s.fog,s.funds,s.def.sz,rndMapOk(s.def),D.funds])}return a}),A=await days(p),q0=await open({viewport:{width:390,height:844}});
 await q0.evaluate(()=>{localStorage.tcCampaign='99';Object.assign(cfg,{funds:50000,cap:40,deploy:20,income:5000,interval:10,repair:9,difficulty:'初級',fog:true,teams:4})});const custom=await q0.evaluate(()=>JSON.stringify(ROOM_KEYS.map(k=>cfg[k])));
 assert.deepEqual(await days(q0),A);assert.equal(new Set(A.map(x=>x[0])).size,40);assert(A.every(x=>x[9]&&x[1]!==x[2]));assert(new Set(A.map(x=>x[1])).size>5);
 // 地形が増える日（DAY_NEW）より前は、v0.86.1 と同じ戦場のまま（その日のランキングを分けない）。以後は新しい地形も出る
 assert.deepEqual(await p.evaluate(()=>[dayStage(20814).key,dayStage(20815).key]),['20814-c61032a6','20815-172f07b0']);assert.deepEqual(await p.evaluate(()=>{let a=0,b=0;for(let k=1;k<=60;k++){if(!RND_OLD.includes(dayStage(DAY_NEW-k).st.theme))a++;if(!RND_OLD.includes(dayStage(DAY_NEW+k-1).st.theme))b++}return[a,b>15]}),[0,true]);
 // 自軍の初期資金：DAY_NEW から日替わり（7000〜20000、前の日と必ず違う）。前の日までは10000
 {const F=await p.evaluate(()=>Array.from({length:401},(_,k)=>dayStage(DAY_NEW-1+k).funds));assert.equal(F[0],10000);const G=F.slice(1);assert(G.every((f,i)=>f>=7000&&f<=20000&&f%1000===0&&f!==G[i-1]));assert.equal(new Set(G).size,14)}
 // 出撃した直後の状態も同じ（資金・枠・両軍のショーグン・配置・建物）
 const begin=q=>q.evaluate(()=>{dailyOpen();formPicks=[0,2,3];rndStart();const r=JSON.stringify([cfg.funds,cfg.cap,cfg.deploy,cfg.income,cfg.interval,cfg.repair,cfg.fog,cfg.difficulty,cfg.map,teamsN(),money,shog.map(s=>s.id),units.map(u=>[u.i,u.team,u.x,u.y]),bases.map(b=>[b.x,b.y,b.type,b.team]),terrain.map(o=>[o.x,o.y,o.r,o.hp]),seed]);exitBattle();return r});
 for(const q of[p,q0])await q.evaluate(()=>{const N=Date.now;Date.now=()=>N()+864e5;try{dailyOpen();const f=dayStage().funds;if(cfg.funds!==f||!panel.innerText.includes('初期資金 '+f.toLocaleString()))throw Error('翌日の初期資金 '+cfg.funds+'/'+f);formPicks=[0];rndStart();if(money[0]!==f-1000)throw Error('出撃後の資金 '+money[0]);exitBattle()}finally{Date.now=N}});const a=await begin(p);assert.equal(a,await begin(q0));const D0=await p.evaluate(()=>dayStage());const g=JSON.parse(a);assert.deepEqual(g.slice(0,6),[D0.funds,20,8,1000,60,2]);assert.deepEqual(g[11],[D0.shogun,D0.st.sg]);
 // 終わったら元の設定に戻る
 assert.equal(await p.evaluate(()=>JSON.stringify(ROOM_KEYS.map(k=>cfg[k]))),before);assert.equal(await q0.evaluate(()=>JSON.stringify(ROOM_KEYS.map(k=>cfg[k]))),custom);await q0.context().close();
 // 日本時間の0時に切り替わる
 assert.deepEqual(await p.evaluate(()=>{const N=Date.now;try{return['2026-12-23T14:59:59Z','2026-12-23T15:00:00Z'].map(s=>{Date.now=()=>Date.parse(s);return dayDate(dayNo())+' '+dayLeft()})}finally{Date.now=N}}),['12月23日 1分','12月24日 24時間0分']);
 // ---- 入口・自分の記録 ----
 await p.evaluate(()=>menu());await p.click('text=今日の戦場');assert.match(await txt(p),/まだクリアしていません/);await shot(p,'daily-pc');await p.click('text=編成へ');await p.click('text=戻る');assert.equal(await p.evaluate(()=>uiScreen),'今日の戦場');
 await p.click('text=今日のランキング');await idle(p);assert.match(await txt(p),/クリアすると、ランキングに登録できます/);await p.click('#panel >> text=戻る');
 await play(p,100,false);assert.match(await txt(p),/まだクリアしていません/);assert.equal(await p.evaluate(()=>dayBest(dayStage())),0);
 await play(p,192.34);assert.match(await txt(p),/クリアタイム 3:12\.4　初クリア！/);assert.equal(posts,0);
 // 連戦の記録・途中経過には触れない
 assert.equal(await p.evaluate(()=>[localStorage.tcRun,localStorage.tcRunBest].join()),',');
 // ---- 登録（名前が先）→ 自動送信 ----
 await p.click('text=ランキングに登録');await idle(p);await p.click('#dayMe >> text=ランキングに登録');assert.equal(await p.evaluate(()=>uiScreen),'プレイヤー名');assert.equal(posts,0);await p.fill('#nameIn','テスト');await p.click('text=決定');await p.click('#dayMe >> text=ランキングに登録');await p.waitForFunction(()=>/現在 1位/.test(panel.innerText));assert.match(await txt(p,'#dayRows'),/テスト[\s\S]*3:12\.4/);assert.equal(posts,1);
 await p.click('#panel >> text=戻る');assert.match(await txt(p),/クリアタイム 3:12\.4/);
 await play(p,200);await idle(p);assert.match(await txt(p),/自己ベスト 3:12\.4/);assert.equal(posts,1);await play(p,150);await idle(p);assert.match(await txt(p),/2:30\.0　自己ベスト更新！/);assert.equal(posts,2);assert.match(await txt(p,'#dayNote'),/最新/);
 // 送れなかった記録は次に開いたときに送り直す
 mode='off';await play(p,140);await idle(p);assert.match(await txt(p,'#dayNote'),/送れませんでした/);mode='ok';await p.evaluate(()=>dayRankOpen());await p.waitForFunction(()=>/2:20\.0[\s\S]*現在 1位/.test(panel.innerText));
 // 名前だけの変更、再読み込み後の更新
 await p.click('text=名前を変更');await p.fill('#nameIn','あ'.repeat(12));await p.click('text=決定');await p.waitForFunction(()=>/あ{12}/.test(document.getElementById('dayRows')?.innerText||''));await p.reload();await ready(p);await play(p,130);await idle(p);assert.match(await txt(p,'#dayNote'),/最新/);
 // 上位50人・同じ記録は同じ順位・危ない文字・昨日の表示
 for(let i=0;i<54;i++)await seed(D0.key,i?'ななしの司令官'+i:'<b>x</b>',i<2?1000:2000+i,i);await p.evaluate(()=>{dayRankOpen();dayLoad(dayStage(),true)});await p.waitForFunction(()=>document.querySelectorAll('.rankRows li').length===50);
 const L=await p.evaluate(()=>[...document.querySelectorAll('.rankRows li')].map(e=>[+e.querySelector('i').textContent,e.querySelector('b').textContent,e.classList.contains('me')]));assert.deepEqual(L.slice(0,3).map(x=>x[0]),[1,1,3]);assert.equal(L[0][1],'bx/b');assert.equal(L[2][2],true);await shot(p,'daily-rank-pc');
 await p.click('text=昨日');await idle(p);assert.match(await txt(p),/昨日の記録はありません/);
 mode='403';await p.evaluate(()=>dayLoad(dayTabD(),true));await idle(p);assert.match(await txt(p),/準備中/);mode='off';await p.click('text=もう一度読み込む');await idle(p);assert.match(await txt(p),/通信できませんでした/);mode='ok';
 assert(seen.every(s=>/^\/tcDaily(\/\d{5}-[0-9a-f]{8}\/list(\/[0-9a-f]{32})?)?$/.test(s)),seen.join());
 // 日付をまたいだ試合：記録はその日のものとして残り、次の戦場へ案内する
 await p.evaluate(()=>{dailyOpen();formPicks=[0];rndStart();window.N=Date.now;Date.now=()=>N()+864e5;elapsed=120;end(true)});assert.match(await txt(p),/新しい今日の戦場へ/);await p.click('text=新しい今日の戦場へ');assert.notEqual(await p.evaluate(()=>rnd.day.key),D0.key);assert.match(await txt(p),/まだクリアしていません/);await p.evaluate(()=>{Date.now=N});
 // ---- スマホ縦横 ----
 for(const vp of[{width:390,height:844},{width:844,height:390},{width:360,height:640},{width:667,height:375}]){const q=await open({viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:2}),tag=vp.width+'x'+vp.height;
  const fits=async n=>{await shot(q,n+'-'+tag);assert.deepEqual(await q.evaluate(()=>{const bad=[];for(const e of panel.querySelectorAll('button,li,li *,h2,p')){const r=e.getBoundingClientRect();if(!r.width||e.closest('.reswrap'))continue;if(r.left<-1||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2&&e.tagName==='BUTTON')bad.push('横:'+e.textContent.slice(0,14));if(e.matches('#dayMe button,.dayTabs button')&&r.height<43.5)bad.push('低い:'+e.textContent)}const d=panel.firstElementChild,s=[panel,d].some(x=>x.scrollHeight>x.clientHeight+1&&/auto|scroll/.test(getComputedStyle(x).overflowY)),z=[...d.querySelectorAll('button')].pop().getBoundingClientRect();if(z.bottom>innerHeight+1&&!s)bad.push('スクロールできない');return bad}),[],n+tag)};
  await q.evaluate(()=>menu());await fits('title');await q.locator('text=今日の戦場').tap();await fits('daily');await play(q,95);await fits('win');await q.evaluate(()=>{cfg.name='レムレムレムレムレムレム'});await q.locator('text=ランキングに登録').tap();await idle(q);await fits('join');await q.locator('#dayMe >> text=ランキングに登録').tap();await q.waitForFunction(()=>/現在 \d+位/.test(panel.innerText));await idle(q);await fits('rank');await q.locator('[onclick="dayRankClose()"]').tap();assert.match(await txt(q),/クリアタイム 1:35\.0/);await q.context().close()}
 // ---- 仮想パッド：×で開く、○で戻る ----
 {const q=await open({viewport:{width:1280,height:720}});await q.evaluate(()=>{window.vp={connected:true,index:0,id:'v',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.vp]});const press=async i=>{await q.evaluate(i=>{vp.buttons[i]={pressed:true,value:1}},i);await q.waitForTimeout(60);await q.evaluate(i=>{vp.buttons[i]={pressed:false,value:0}},i);await q.waitForTimeout(60)},at=()=>q.evaluate(()=>uiScreen);
  await press(12);await q.evaluate(()=>{menu();padFocus(panel.querySelector('[onclick="dailyOpen()"]'))});await press(0);assert.equal(await at(),'今日の戦場');await q.evaluate(()=>padFocus(panel.querySelector('[onclick="dayRankOpen()"]')));await press(0);assert.equal(await at(),'今日のランキング');await idle(q);await press(1);assert.equal(await at(),'今日の戦場');await press(1);assert.equal(await at(),'TACTICAL COMBAT')}
 assert.deepEqual(errs,[]);console.log('daily OK'+(EMU?'（エミュレーター）':''))
}finally{await browser.close();srv.close()}})().catch(e=>{console.error(e);process.exit(1)});
