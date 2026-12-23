// 連戦の全国ランキングの自動テスト: node tests/ranking.test.js（SHOT=出力先 で画像保存）
// 本物のデータベースへは送らない。通信をすべて横取りし、通常はテスト内の簡易サーバー、EMU=http://127.0.0.1:9099 のときは Realtime Database エミュレーターへ流す
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT,EMU=process.env.EMU,sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const NS='?ns=iserog-5ec23-default-rtdb',ADMIN={Authorization:'Bearer owner'},docs={},keys={};let mode='ok',clock=Date.now(),posts=0;const seen=[];
const denied=[401,{error:'Permission denied'}];
// ルール（ranking.rules.txt）と同じ条件の簡易サーバー
function fake(m,p,q,body){if(m==='GET'){if(p!=='/tcRanking/list')return[200,docs[p.split('/').pop()]||null];const n=+q.get('limitToLast');if(q.get('orderBy')!=='"w"'||!(n>=1&&n<=50))return denied;return[200,Object.fromEntries(Object.entries(docs).sort((a,b)=>a[1].w-b[1].w||(a[0]<b[0]?-1:1)).slice(-n))]}
 const L=Object.keys(body).find(k=>k.startsWith('list/')),id=L.slice(5),f={...body[L]},key=body['key/'+id],old=docs[id],now=clock+=1000;if(f.at?.['.sv'])f.at=now;
 if(!/^[0-9a-f]{32}$/.test(id)||!/^[0-9a-f]{64}$/.test(key||'')||!(Number.isInteger(f.w)&&f.w>=1&&f.w<=300)||!f.n||f.n.length>12||f.s.length>20)return denied;
 if(old?f.k!==keys[id]||key===f.k||!(f.w>old.w&&f.at===now||f.w===old.w&&f.at===old.at):f.at!==now)return denied;docs[id]=f;keys[id]=key;return[200,body]}
const emu=async(m,p,q,b)=>{const x=await fetch(EMU+p+'.json'+NS+(q?'&'+q:''),{method:m,body:b||undefined});return[x.status,await x.json()]};
const route=async r=>{const q=r.request(),u=new URL(q.url()),p=decodeURIComponent(u.pathname).replace(/\.json$/,''),b=q.postData(),m=q.method();if(m==='OPTIONS')return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});seen.push(p);if(m==='PATCH')posts++;
 if(mode==='off')return r.abort();let out=denied;if(mode!=='403')out=EMU?await emu(m,p,u.search.slice(1),b):fake(m,p,u.searchParams,b&&JSON.parse(b));
 return r.fulfill({status:out[0],headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify(out[1])})};
const seed=async(n,w,i)=>{const id=sha('seed'+i).slice(0,32),b={['list/'+id]:{n,w,s:i%3?'yarikuri':'nekketsu',v:'0.56.1',c:1,k:'',at:{'.sv':'timestamp'}},['key/'+id]:sha('x'+i)},r=EMU?await emu('PATCH','/tcRanking','',JSON.stringify(b)):fake('PATCH','/tcRanking',null,b);assert.equal(r[0],200)};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream'});r.end(d)})});await new Promise(r=>srv.listen(0,r));
const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`,browser=await chromium.launch(),errs=[];
const open=async o=>{const c=await browser.newContext(o);await c.route('https://*.firebaseio.com/**',route);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await ready(p);return p},ready=p=>p.waitForFunction(()=>typeof rndMenu==='function'&&typeof rankOpen==='function');
const shot=async(p,n)=>{if(SHOT){await p.waitForTimeout(200);await p.screenshot({path:`${SHOT}/${n}.png`})}};
const win=(p,n=1)=>p.evaluate(n=>{if(!rnd||rnd.kind!=='run')rndRunNew();rnd.n=n;formPicks=[0];rndStart();end(true)},n),idle=p=>p.waitForFunction(()=>!rankSending&&!rankLoading),txt=(p,s='#panel')=>p.innerText(s);
try{
 if(EMU){const rules='{"rules":{'+fs.readFileSync(path.join(__dirname,'ranking.rules.txt'),'utf8')+'"worlds":{".read":false}}}';for(const[p,m,b]of[['/.settings/rules','PUT',rules],['/','DELETE']])assert.equal((await fetch(EMU+p+'.json'+NS,{method:m,headers:ADMIN,body:b})).status,200)}
 const p=await open({viewport:{width:1280,height:800}});
 // 記録がないうちは登録できない。空の一覧
 await p.evaluate(()=>rndMenu());await p.click('text=全国ランキング');await idle(p);assert.match(await txt(p),/1勝すると、ランキングに登録できます/);assert.match(await txt(p),/まだ記録がありません/);
 await p.click('text=戻る');assert.equal(await p.evaluate(()=>uiScreen),'ランダム戦場');
 // 参加しないかぎり何も送らない
 await win(p,2);assert.match(await txt(p),/ランキングに登録/);assert.equal(posts,0);
 // 勝敗画面 → 登録（名前が未設定なら先に名前）→ 戻ると強化選びへ進める
 await p.click('text=ランキングに登録');await idle(p);await p.click('#rankMe >> text=ランキングに登録');assert.equal(await p.evaluate(()=>uiScreen),'プレイヤー名');assert.equal(posts,0);await p.fill('#nameIn','テスト');await p.click('text=決定');await p.click('#rankMe >> text=ランキングに登録');
 await p.waitForFunction(()=>/現在 1位/.test(panel.innerText));assert.match(await txt(p,'#rankList'),/テスト[\s\S]*2連勝/);assert.equal(posts,1);
 await p.click('text=戻る');assert.match(await txt(p),/2連勝！/);assert.match(await txt(p,'#rankNote'),/最新/);await p.click('text=部隊の強化を選ぶ');await p.locator('.rndPerks button').first().click();assert.equal(await p.evaluate(()=>rnd.n),3);
 // 記録を更新すると自動で送る。更新でなければ送らない
 await win(p,3);await idle(p);assert.equal(posts,2);await win(p,1);await idle(p);assert.equal(posts,2);
 // 送れなかった記録は、次に開いたときに送り直す（送信済みだが返事だけ届かなかった場合も含めて、鍵の順番がずれない）
 mode='off';await win(p,4);await idle(p);assert.match(await txt(p,'#rankNote'),/送れませんでした/);mode='ok';await p.evaluate(()=>rankOpen());await p.waitForFunction(()=>/4連勝[\s\S]*現在 1位/.test(panel.innerText));
 await p.evaluate(()=>{const o=rankMe();o.w=1;rankStore(o)});let n0=posts;await p.evaluate(()=>rankShow());await idle(p);assert.equal(posts,n0);assert.equal(await p.evaluate(()=>rankMe().w),4);
 // 名前だけ変えても達成日時は変わらない
 const at=await p.evaluate(()=>rankList[0].at);await p.click('text=名前を変更');await p.fill('#nameIn','あ'.repeat(12));await p.click('text=決定');await p.waitForFunction(()=>rankList[0].n==='あ'.repeat(12)&&!rankLoading);assert.equal(await p.evaluate(()=>rankList[0].at),at);
 // 負けたとき
 await p.evaluate(()=>{rndRunNew();rnd.n=6;formPicks=[0];rndStart();end(false)});await idle(p);assert.match(await txt(p),/5連勝　最高記録/);await p.evaluate(()=>rankOpen());await p.waitForFunction(()=>rankList?.[0].w===5&&!rankLoading);
 // 再読み込みしても同じ人として続く
 await p.reload();await ready(p);await p.evaluate(()=>{localStorage.tcRunBest='7';rankOpen()});await p.waitForFunction(()=>rankList?.length===1&&rankList[0].w===7&&!rankLoading);
 // 上位50人・同じ連勝数は同じ順位（先に達成した人が上）・危ない文字
 for(let i=0;i<54;i++)await seed(i===0?'<b>x</b>':'ななしの司令官'+i,i<2?12:i<4?7:3,i);
 await p.evaluate(()=>rankLoad(true));await idle(p);const L=await p.evaluate(()=>[...document.querySelectorAll('.rankRows li')].map(e=>[+e.querySelector('i').textContent,e.querySelector('b').textContent,e.classList.contains('me'),e.querySelectorAll('b').length]));
 assert.equal(L.length,50);assert.deepEqual(L.slice(0,6).map(x=>x[0]),[1,1,3,3,3,6]);assert.equal(L[2][2],true);assert.equal(L[0][1],'bx/b');assert(L.every(x=>x[3]===1));await shot(p,'rank-pc');
 // 圏外、準備中（ルール未設定）、通信なし
 mode='403';await p.evaluate(()=>rankLoad(true));await idle(p);assert.match(await txt(p),/準備中/);mode='off';await p.click('text=もう一度読み込む');await idle(p);assert.match(await txt(p),/通信できませんでした/);mode='ok';await p.click('text=もう一度読み込む');await idle(p);assert.equal(await p.locator('.rankRows li').count(),50);
 // セーブデータ（別のゲーム worlds）には触れない
 assert(seen.every(s=>/^\/tcRanking(\/list(\/[0-9a-f]{32})?)?$/.test(s)));
 // スマホ縦横
 for(const vp of[{width:390,height:844},{width:844,height:390},{width:360,height:640},{width:667,height:375}]){const q=await open({viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:2}),tag=vp.width+'x'+vp.height;
  const fits=async n=>{await shot(q,n+'-'+tag);assert.deepEqual(await q.evaluate(()=>{const bad=[];for(const e of panel.querySelectorAll('button,li,li *,h2,p')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.left<-1||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2&&e.tagName==='BUTTON')bad.push('横:'+e.textContent.slice(0,14));if(e.matches('#rankMe button,.rndModes button')&&r.height<43.5)bad.push('低い:'+e.textContent)}const d=panel.firstElementChild,s=[panel,d].some(x=>x.scrollHeight>x.clientHeight+1&&/auto|scroll/.test(getComputedStyle(x).overflowY)),z=[...d.querySelectorAll('button')].pop().getBoundingClientRect();if(z.bottom>innerHeight+1&&!s)bad.push('スクロールできない');return bad}),[],n+tag)};
  await q.evaluate(()=>{cfg.name='';rndMenu()});await fits('menu');await win(q,8);await fits('win');await q.locator('text=ランキングに登録').tap();await idle(q);await fits('join');await q.evaluate(()=>{cfg.name='レムレムレムレムレムレム'});await q.locator('#rankMe >> text=ランキングに登録').tap();await q.waitForFunction(()=>/現在 \d+位/.test(panel.innerText)&&!rankLoading);await fits('rank');await q.locator('[onclick="rankClose()"]').tap();assert.match(await txt(q),/8連勝！/);await q.context().close()}
 // 仮想パッド：×で開く、○で戻る
 {const q=await open({viewport:{width:1280,height:720}});await q.evaluate(()=>{window.vp={connected:true,index:0,id:'v',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.vp]});const press=async i=>{await q.evaluate(i=>{vp.buttons[i]={pressed:true,value:1}},i);await q.waitForTimeout(60);await q.evaluate(i=>{vp.buttons[i]={pressed:false,value:0}},i);await q.waitForTimeout(60)};
  await press(12);await q.evaluate(()=>{rndMenu();padFocus(panel.querySelector('[onclick="rankOpen()"]'))});await press(0);assert.equal(await q.evaluate(()=>uiScreen),'全国ランキング');await idle(q);await press(1);assert.equal(await q.evaluate(()=>uiScreen),'ランダム戦場')}
 assert.deepEqual(errs,[]);console.log('ranking OK'+(EMU?'（エミュレーター）':''))
}finally{await browser.close();srv.close()}})().catch(e=>{console.error(e);process.exit(1)});
