// フレンド機能の自動テスト（Playwright + Chromium）: node tests/friends.test.js
// 同じブラウザの3タブを ?net=local（BroadcastChannel）でつなぐ。別々のブラウザの代わりに、タブごとに localStorage のフレンドIDを書き換えて別人として扱う。
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.js')?'text/javascript':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`;
const b=await chromium.launch();const errs=[],out={};
// タブごとに別の「ブラウザ」（コンテキスト）にして localStorage を分ける。BroadcastChannel は同一コンテキスト内だけなので、1コンテキスト＋IDの書き換えで別人にする
const ctx=await b.newContext({viewport:{width:1000,height:700}});
const open=async(n,id,name)=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+' PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(n+' CONSOLE '+m.text())});await p.goto(url);await p.waitForTimeout(300);
 await p.evaluate(([id,name])=>{FR.id=id;FR.list=[];FR.pending=[];cfg.name=name;friendsMenu(menu)},[id,name]);return p};
const A=await open('A','11111111','レム'),B=await open('B','22222222','ラム'),C=await open('C','33333333','スバル');const wait=ms=>A.waitForTimeout(ms);
out.idShown=await A.evaluate(()=>panel.textContent.includes('11111111'));
// B が A に申請（数字ボタンで入力）→ A に申請が届く → 承認
await B.evaluate(()=>{for(const d of '11111111')frDigit(d);frAdd(fr.idDraft)});await wait(800);
out.pendingAtA=await A.evaluate(()=>FR.pending.map(p=>p.id+':'+p.name).join());out.pendingShown=await A.evaluate(()=>panel.textContent.includes('フレンド申請')&&panel.textContent.includes('ラム'));
await A.evaluate(()=>frAccept('22222222'));await wait(800);
out.listA=await A.evaluate(()=>FR.list.map(f=>f.name).join());out.listB=await B.evaluate(()=>FR.list.map(f=>f.id+':'+f.name).join());
out.savedA=await A.evaluate(()=>JSON.parse(localStorage.tcFriend).list.length>=1);
// 状態：B から見て A はオンライン
await B.evaluate(()=>frProbeAll());await wait(800);out.statusOnline=await B.evaluate(()=>fr.stat.get('11111111').s);
// 知らない人（C）からの招待は無視、申請していない相手の状態は「承認待ち」
await C.evaluate(()=>{FR.list.push({id:'11111111',name:''});frProbeAll()});await wait(800);out.strangerStatus=await C.evaluate(()=>fr.stat.get('11111111').s);
// A が部屋を作る → B から「部屋あり」→ 参加ボタンでコード入力なしに参加
await A.evaluate(()=>netHost());await wait(400);await B.evaluate(()=>frProbeAll());await wait(800);
out.roomVisible=await B.evaluate(()=>{const s=fr.stat.get('11111111');return!!(s&&s.room)});const code=await A.evaluate(()=>net.code);
out.joinBtn=await B.evaluate(()=>!!panel.querySelector(`button[onclick="frJoin('${fr.stat.get('11111111').room}')"]`));
await B.evaluate(()=>frJoin(fr.stat.get('11111111').room));await wait(800);out.joined=await B.evaluate(()=>[net.role,net.state,net.code].join())==='guest,lobby,'+code;
// 招待：B が抜けて、A が招待 → B の画面に招待 → 参加
await B.evaluate(()=>netLeave());await wait(400);await B.evaluate(()=>menu());
await A.evaluate(()=>friendsMenu(()=>formation(false)));await wait(200);out.inviteBtn=await A.evaluate(()=>panel.textContent.includes('招待'));
await A.evaluate(()=>frInvite('22222222'));await wait(800);out.invitePrompt=await B.evaluate(()=>panel.textContent.includes('招待')&&panel.textContent.includes('レム'));
await B.evaluate(()=>{const b=[...panel.querySelectorAll('button')].find(x=>x.textContent==='参加する');b.click()});await wait(800);out.joinedByInvite=await B.evaluate(()=>[net.role,net.state].join())==='guest,lobby';
out.lobbyHasFriend=await A.evaluate(()=>net.seats.some(s=>s.name==='ラム'));
// 他人の招待は無視：C（Aのフレンドではない）から A への招待は届かない
const before=await A.evaluate(()=>fr.invites.length);await C.evaluate(()=>{net.role='host';net.code='123456';net.state='lobby';frInvite('11111111');net.role=null});await wait(800);out.strangerInviteIgnored=await A.evaluate(n=>fr.invites.length===n,before);
// 削除
await B.evaluate(()=>{netLeave();frRemove('11111111')});out.removed=await B.evaluate(()=>FR.list.length===0&&JSON.parse(localStorage.tcFriend).list.length===0);
console.log(JSON.stringify(out,null,1));console.log('ERR',errs);
const fail=Object.entries(out).filter(([k,v])=>v===false);console.log(fail.length||errs.length?'FAIL '+JSON.stringify(fail):'PASS');
await b.close();srv.close();process.exit(fail.length||errs.length?1:0)})();
