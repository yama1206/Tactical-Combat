// 自作マップの公開の自動テスト: node tests/mapshare.test.js（SHOT=出力先 で画像保存）
// 本物のデータベースへは送らない。通信をすべて横取りし、通常はテスト内の簡易サーバー、EMU=http://127.0.0.1:9099 のときは Realtime Database エミュレーターへ流す
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT,EMU=process.env.EMU,NS='?ns=iserog-5ec23-default-rtdb',ADMIN={Authorization:'Bearer owner'};
const docs={},keys={},denied=[401,{error:'Permission denied'}],seen=[];let mode='ok',clock=Date.now(),lose=false;
// ルール（maps-share.rules.txt）の主な条件をまねた簡易サーバー
function fake(m,p,q,body){const id=p.split('/')[3];if(m==='GET'){if(id)return[200,docs[id]||null];const s=JSON.parse(q.get('orderBy')||'0'),n=+q.get('limitToLast');if(p!=='/tcMaps/list'||!['at','p'].includes(s)||q.get('startAt')!=='0'||!(n>=1&&n<=90))return denied;return[200,Object.fromEntries(Object.entries(docs).filter(([,d])=>d[s]!=null).sort((a,b)=>a[1][s]-b[1][s]).slice(-n))]}
 if(m==='PUT'){if(!docs[id]||docs[id].p==null||!p.endsWith('/p')||body?.['.sv']?.increment!==1)return denied;return[200,++docs[id].p]}
 const K=Object.keys(body).find(k=>k.startsWith('key/')),c=K.slice(4),k=body[K],old=keys[c];if(!/^\d{8}$/.test(c)||!/^[0-9a-f]{32}x?$/.test(k)||old&&k!==old+'x'&&k+'x'!==old)return denied;
 let d=docs[c]&&{...docs[c]};for(const[a,v]of Object.entries(body)){if(a===K)continue;const[,i,f]=a.split('/');if(i!==c)return denied;if(f)d={...d,[f]:v};else d=v&&{...v}}if(d?.at?.['.sv'])d.at=clock+=1000;
 if(d&&(!d.n||d.n.length>16||!d.by||d.by.length>12||(d.at==null)!==(d.p==null)))return denied;if(d)docs[c]=d;else delete docs[c];keys[c]=k;return[200,body]}
const emu=async(m,p,q,b)=>{const x=await fetch(EMU+p+'.json'+NS+(q?'&'+q:''),{method:m,body:b||undefined});return[x.status,await x.json()]};
const send=(m,p,q,b)=>EMU?emu(m,p,q,b):fake(m,p,new URLSearchParams(q),b&&JSON.parse(b));
const route=async r=>{const q=r.request(),u=new URL(q.url()),p=decodeURIComponent(u.pathname).replace(/\.json$/,''),m=q.method(),h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};if(m==='OPTIONS')return r.fulfill({status:200,headers:h});seen.push(m+' '+p);
 if(mode==='off')return r.abort();const out=mode==='403'?denied:await send(m,p,u.search.slice(1),q.postData());if(lose&&m==='PATCH'){lose=false;return r.abort()}return r.fulfill({status:out[0],headers:h,contentType:'application/json',body:JSON.stringify(out[1])})};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream'});r.end(d)})});await new Promise(r=>srv.listen(0,r));
const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`,browser=await chromium.launch(),errs=[];
const ready=p=>p.waitForFunction(()=>typeof edList==='function'&&typeof shOpen==='function'&&typeof rankHex==='function');
const open=async(o={},x='')=>{const c=await browser.newContext(o);await c.route('https://*.firebaseio.com/**',route);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url+x);await ready(p);return p};
const shot=async(p,n)=>{if(SHOT){await p.waitForTimeout(400);await p.screenshot({path:`${SHOT}/${n}.png`})}},idle=p=>p.waitForFunction(()=>!sh.busy&&!sh.loading),txt=(p,s='#panel')=>p.innerText(s),code=async p=>(await txt(p,'.shCode b')).replace('-','');
try{
 if(EMU){const f=n=>fs.readFileSync(path.join(__dirname,n),'utf8'),rules='{"rules":{'+f('maps-share.rules.txt')+f('ranking.rules.txt')+'"worlds":{".read":false}}}';for(const[p,m,b]of[['/.settings/rules','PUT',rules],['/','DELETE']])assert.equal((await fetch(EMU+p+'.json'+NS,{method:m,headers:ADMIN,body:b})).status,200)}
 // ---- 作る人：公開（名前が未設定なら先に聞く）----
 const A=await open({viewport:{width:1280,height:800}});await A.click('[onclick="mapMenu()"]');await A.click('[onclick="edCreate()"]');await A.click('[onclick="edMake()"]');
 await A.evaluate(()=>{ed.t[2*ed.cw+9]='t';ed.t[5*ed.cw+9]='b';ed.gd[4]='p';ed.d.n='<b>川の戦い';edSave();edList()});assert(!seen.length,'開いただけでは通信しない');
 await A.click('text=公開 >> nth=0').catch(()=>{});await A.evaluate(()=>shPage(myMaps[0].id));await A.click('text=みんなのマップに載せる');assert.equal(await A.evaluate(()=>uiScreen),'プレイヤー名');await A.fill('#nameIn','りょう');await A.click('text=決定');await A.click('text=みんなのマップに載せる');await A.waitForSelector('.shCode');
 const c1=await code(A);assert.match(c1,/^\d{8}$/);await shot(A,'published');
 // 合言葉だけ
 await A.evaluate(()=>{edCopy(myMaps[0].id);myMaps[1].n='ひみつ';edCommit(myMaps[1]);shPage(myMaps[1].id)});await A.click('text=合言葉だけで配る');await A.waitForSelector('.shCode');assert.match(await txt(A),/知っている人だけ/);const c2=await code(A);
 // ---- 遊ぶ人：一覧には公開したものだけ。HTMLは文字として出る ----
 const B=await open({viewport:{width:1280,height:800}});await B.click('[onclick="mapMenu()"]');await B.click('text=みんなのマップ');await idle(B);assert.equal(await B.locator('.edCard').count(),1);assert.match(await txt(B,'#shList'),/<b>川の戦い[\s\S]*りょう[\s\S]*0回遊ばれた/);await shot(B,'list1');
 // 合言葉で開く（ハイフン・全角も可）、見つからない、桁不足
 await B.fill('#shIn',c2.slice(0,4)+'-'+c2.slice(4));await B.keyboard.press('Enter');await B.waitForFunction(()=>uiScreen==='マップが見つかりました');assert.match(await txt(B),/ひみつ/);assert.doesNotMatch(await txt(B),/遊ばれた/);await shot(B,'found');
 await B.click('text=戻る');await B.fill('#shIn','00000000');await B.click('text=開く');await idle(B);assert.match(await B.evaluate(()=>toastEl.textContent),/見つかりません/);await B.fill('#shIn','12');await B.click('text=開く');assert.match(await B.evaluate(()=>toastEl.textContent),/8桁/);
 // 遊ぶ → 設定のマップ選択に並び、対戦が始まる。遊ばれた回数は1台1回
 await B.locator('#shList >> text=遊ぶ').first().click();assert.equal(await B.evaluate(()=>uiScreen+cfg.map),'試合の設定pub:'+c1);assert.match(await txt(B),/作った人：りょう/);assert.equal(await B.locator('.myMap.on').count(),1);await shot(B,'setup');
 assert.equal(await B.evaluate(()=>{start(false,[3,3,1,0]);for(let k=0;k<300;k++)update(1/30);return running&&curMap().tiles===MAPS[cfg.map].tiles&&units.length>3}),true);await B.waitForTimeout(300);await B.evaluate(()=>{start(false,[3])});await B.waitForTimeout(300);
 assert.equal((await send('GET','/tcMaps/list/'+c1))[1].p,1);await B.evaluate(()=>exitBattle());
 // 保存すると自分のマップになり、再読み込みしても残る。公開マップを選んだまま開き直しても壊れない
 await B.evaluate(()=>{shOpen('')});await idle(B);await B.locator('#shList >> text=保存').click();assert.equal(await B.evaluate(()=>myMaps[0].n+myMaps[0].t.length),'<b>川の戦い198');await B.evaluate(c=>{cfg.map='pub:'+c;save()},c1);await B.reload();await ready(B);assert.equal(await B.evaluate(()=>cfg.map+myMaps.length),'河川1');
 // ---- 編集して更新：回数は残る。鍵のずれ（返事だけ届かない）からも直る ----
 const id1=await A.evaluate(()=>myMaps[0].id);await A.evaluate(id=>{edOpen(id);ed.t[3*ed.cw+9]='k';edSave();shPage(id)},id1);lose=true;await A.click('text=今の内容に更新する');await idle(A);assert.match(await txt(A),/通信できませんでした/);await A.click('text=今の内容に更新する');await idle(A);assert.doesNotMatch(await txt(A),/編集されています/);
 let d=(await send('GET','/tcMaps/list/'+c1))[1];assert.equal(d.t[3*18+9]+d.p,'k1');
 await A.evaluate(id=>{edOpen(id);ed.t[3*ed.cw+9]='t';edSave();shPage(id)},id1);await A.click('text=今の内容に更新する');await idle(A);assert.equal((await send('GET','/tcMaps/list/'+c1))[1].t[3*18+9],'t');
 // 公開の返事だけ届かなかったとき、二重に載らない
 await A.evaluate(()=>{edCopy(myMaps[0].id);shPage(myMaps[2].id)});lose=true;await A.click('text=みんなのマップに載せる');await idle(A);assert.match(await txt(A),/通信できませんでした/);await A.click('text=みんなのマップに載せる');await A.waitForSelector('.shCode');assert.equal(Object.keys((await send('GET','/tcMaps/list','orderBy="at"&startAt=0&limitToLast=90'))[1]).length,2);
 // 公開をやめる。通信できないときはマイマップも消さない
 await A.click('text=公開をやめる');await A.click('text=公開をやめる');await idle(A);await A.waitForSelector('.shPick');mode='off';await A.evaluate(()=>edDelAsk(myMaps[0].id));assert.match(await txt(A),/公開も取り消します/);await A.click('text=削除する');await idle(A);assert.equal(await A.evaluate(()=>myMaps.length),3);mode='ok';await A.click('text=削除する');await A.waitForFunction(()=>myMaps.length===2);assert.equal((await send('GET','/tcMaps/list/'+c1))[1],null);
 // 招待のリンクから開く
 {const q=await open({},'&map='+c2);await q.waitForFunction(()=>uiScreen==='マップが見つかりました');assert.equal(await q.evaluate(()=>location.search),'?net=local');await q.context().close()}
 // ---- 一覧：並べ替え・もっと見る・壊れたデータ・準備中・通信なし ----
 const base=await A.evaluate(()=>({...shPack(myMaps[0]),v:'0'}));for(let i=0;i<34;i++){const c=String(10000000+i),r=await send('PATCH','/tcMaps','',JSON.stringify({['list/'+c]:{...base,...(i===33?{b:'1,1,0,0'}:{}),n:'マップ'+i,by:'ななしの司令官',at:{'.sv':'timestamp'},p:0},['key/'+c]:'a'.repeat(32)}));assert.equal(r[0],200);if(EMU)await new Promise(r=>setTimeout(r,3))}
 for(let i=0;i<3;i++)await send('PUT','/tcMaps/list/10000005/p','','{".sv":{"increment":1}}');
 await B.evaluate(()=>shOpen(''));await idle(B);const names=()=>B.locator('#shList .edCard b').allInnerTexts();let L=await names();assert.equal(L.length,29,'遊べないマップは出さない');assert.equal(L[0],'マップ32');await B.click('text=もっと見る');await idle(B);assert.equal((await names()).length,33);assert.equal(await B.locator('text=もっと見る').count(),0);
 await B.click('text=人気順');await idle(B);assert.equal((await names())[0],'マップ5');await B.waitForTimeout(200);assert(await B.evaluate(()=>[...document.querySelectorAll('#shList img')].filter(i=>i.src).length)<33,'縮小図は見えるものだけ描く');await shot(B,'list-pc');
 mode='403';await B.evaluate(()=>{sh.lists={};shLoad()});await idle(B);assert.match(await txt(B),/準備中/);mode='off';await B.click('text=もう一度読み込む');await idle(B);assert.match(await txt(B),/通信できませんでした/);mode='ok';await B.click('text=もう一度読み込む');await idle(B);assert.equal(await B.locator('.edCard').count(),29);
 // ---- オンライン：公開マップで部屋を作ると参加者に届く ----
 {const c=B.context(),G=await c.newPage();G.on('pageerror',e=>errs.push(e.message));await G.goto(url);await ready(G);await B.evaluate(()=>{matchSetup('host');shOpen('setup')});await idle(B);await B.locator('#shList >> text=遊ぶ').first().click();assert.equal(await B.evaluate(()=>setupKind+uiScreen),'host試合の設定');await B.evaluate(()=>{setupNext();setupNext();setupNext()});await B.waitForTimeout(200);await G.evaluate(k=>netJoin(k),await B.evaluate(()=>net.code));await G.waitForTimeout(600);assert.equal(await G.evaluate(()=>cfg.map),'net:room');assert.equal(await G.evaluate(()=>curMap().tiles),await B.evaluate(()=>curMap().tiles))}
 // ---- スマホ縦横 ----
 for(const vp of[{width:390,height:844},{width:844,height:390},{width:360,height:640},{width:667,height:375}]){const q=await open({viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:2}),tag=vp.width+'x'+vp.height;
  const fits=async n=>{await shot(q,n+'-'+tag);assert.deepEqual(await q.evaluate(()=>{const bad=[];for(const e of panel.querySelectorAll('button,input,h2,p,b,small')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.left<-1||r.right>innerWidth+1||e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2)bad.push('横:'+e.textContent.slice(0,14));if(e.tagName==='BUTTON'&&e.id!=='mapPlanToggle'&&!e.closest('.setupWizard')&&r.height<(e.closest('.menuFront')?35.5:43.5))bad.push('低い:'+e.textContent)}const d=panel.firstElementChild,s=[panel,d].some(x=>x.scrollHeight>x.clientHeight+1&&/auto|scroll/.test(getComputedStyle(x).overflowY)),z=[...d.querySelectorAll('button')].pop().getBoundingClientRect();if(z.bottom>innerHeight+1&&!s)bad.push('スクロールできない');return bad}),[],n+tag)};
  await fits('title');await q.evaluate(()=>{device='touch';cfg.name='レムレムレムレムレムレム';edMake();ed.d.n='あ'.repeat(16);edSave();edList()});await fits('mine');await q.locator('.edCard >> text=公開').tap();await fits('page');await q.locator('text=合言葉だけで配る').tap();await q.waitForSelector('.shCode');await fits('code');await q.evaluate(()=>edList());await q.locator('text=みんなのマップ').tap();await idle(q);await fits('list');await q.locator('#shIn').fill('10000003');await q.locator('text=開く').tap();await q.waitForFunction(()=>uiScreen==='マップが見つかりました');await fits('found');await q.locator('text=遊ぶ').first().tap();await fits('setup');await q.context().close()}
 // ---- 仮想パッド：画面の数字ボタンで入れて開き、○で戻る ----
 {const q=await open({viewport:{width:1280,height:720}});await q.evaluate(()=>{window.vp={connected:true,index:0,id:'v',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.vp]});const press=async i=>{await q.evaluate(i=>{vp.buttons[i]={pressed:true,value:1}},i);await q.waitForTimeout(60);await q.evaluate(i=>{vp.buttons[i]={pressed:false,value:0}},i);await q.waitForTimeout(60)};
  await press(12);await q.evaluate(()=>shOpen(''));await idle(q);for(const n of'10000003'){await q.evaluate(n=>padFocus(panel.querySelector(`[onclick="shDigit('${n}')"]`)),n);await press(0)}assert.equal(await q.inputValue('#shIn'),'10000003');await shot(q,'pad');await q.evaluate(()=>padFocus(panel.querySelector('.shFind button')));await press(0);await q.waitForFunction(()=>uiScreen==='マップが見つかりました');await press(1);assert.equal(await q.evaluate(()=>uiScreen),'みんなのマップ');await press(1);assert.equal(await q.evaluate(()=>uiScreen),'マイマップ')}
 // ほかの場所（worlds・ランキング）には触れない
 assert(seen.every(s=>/^(GET|PATCH|PUT) \/tcMaps(\/list(\/\d{8}(\/p)?)?)?$/.test(s)),seen.find(s=>!/tcMaps/.test(s)));
 assert.deepEqual(errs,[]);console.log('mapshare OK'+(EMU?'（エミュレーター）':''))
}finally{await browser.close();srv.close()}})().catch(e=>{console.error(e);process.exit(1)});
