// 修理中の目印（v0.63.0）: node tests/repair-mark.test.js（SHOT=出力先 で画像保存）
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch(),errors=[];try{
const view=async(name,o)=>{const p=await browser.newPage(o);p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${server.address().port}/index.html?net=local`);await p.waitForTimeout(800);
 await p.evaluate(touch=>{cfg.fog=false;cfg.map='海岸線の攻防';start(true,[0]);
  // 描画だけ動かし、時間は update() を直接回して進める
  const real=update;window.step=s=>{for(let k=0;k<s*30&&running;k++)real(1/30)};update=()=>{};
  money=[1e5,1e5,0,0];if(touch)device='touch';mode='command';window.F=bases.find(b=>b.type==='工場'&&b.team===0);window.Pt=bases.find(b=>b.type==='港');Pt.team=0;units=[];unitMap=new Map();
  const mk=(i,t,x,y,hp)=>{const u=spawn(i,t,x,y);u.x=u.px=x;u.y=u.py=y;u.retreatAt=0;u.hp=T[i][2]*hp;u.order={k:'hold',x,y};return u},D=dockPt(Pt);
  window.A=mk(3,0,F.x-22,F.y,.4);window.B=mk(4,0,F.x+22,F.y+10,.7);window.C=mk(3,0,F.x+150,F.y,.4);window.S=mk(11,0,D.x,D.y,.5);window.E=mk(3,1,W-60,H-60,.5);window.G=mk(0,0,F.x,F.y+30,.5);
  // 札の文字を記録する
  window.drawn=[];const ft=g.fillText.bind(g);g.fillText=(t,...a)=>{drawn.push(String(t));ft(t,...a)};
  window.look=(q,z)=>{cmdView={x:q.x,y:q.y,zoom:z*zoomK()}};chosen=[];look(F,3);refreshCmdbar()},!!o.hasTouch);
 const labels=async()=>{await p.evaluate(()=>{drawn.length=0});await p.waitForTimeout(250);return p.evaluate(()=>[...new Set(drawn.filter(t=>/修理|資金不足/.test(t)))].sort())};
 // 修理中は工場の戦車2台と港の駆逐艦。離れた戦車・工場の歩兵（工場では直らない）・敵には出ない
 assert.deepEqual(await p.evaluate(()=>[A,B,C,S,E,G].map(repairState)),[1,1,0,1,0,0]);
 assert.deepEqual(await labels(),['修理中 40%','修理中 50%','修理中 70%']);
 if(SHOT)await p.screenshot({path:`${SHOT}/repair-${name}-near.png`});
 // 表示が出ているユニットだけ、実際にHPが増える
 const d=await p.evaluate(()=>{const L=[A,B,C,S,G],h=L.map(u=>u.hp);step(1);return L.map((u,i)=>u.hp>h[i])});assert.deepEqual(d,[true,true,false,true,false]);
 // 選択中：命令バーの上に割合。直接操作でも札が出る
 await p.evaluate(()=>{chosen=[A];selected=A;refreshCmdbar()});await p.waitForTimeout(200);assert.match(await p.textContent('#cmdSel'),/を選択中・修理中 \d+%$/);if(SHOT)await p.screenshot({path:`${SHOT}/repair-${name}-pick.png`});
 await p.evaluate(()=>{chosen=[];mode='direct';selected=A});await p.waitForTimeout(400);assert.equal((await labels()).length,3);
 if(SHOT)await p.screenshot({path:`${SHOT}/repair-${name}-direct.png`});
 // 地図全体：札はアイコンだけになる
 await p.evaluate(()=>{mode='command';cmdView.zoom=1});await p.waitForTimeout(500);if(await p.evaluate(()=>cam.z<.36))assert.deepEqual(await labels(),[]);if(SHOT)await p.screenshot({path:`${SHOT}/repair-${name}-far.png`});
 // 資金切れ → 資金不足。資金が戻ると修理中、満タンで修理完了を短く出して消える
 await p.evaluate(()=>{look(F,3);money[0]=0});await p.waitForTimeout(500);assert((await labels()).every(t=>/^資金不足 \d+%$/.test(t)));assert.equal(await p.evaluate(()=>repairState(A)),2);if(SHOT)await p.screenshot({path:`${SHOT}/repair-${name}-nomoney.png`});
 await p.evaluate(()=>{money[0]=1e5;S.hp=T[S.i][2];B.hp=T[B.i][2]*.99});await p.waitForTimeout(100);await p.evaluate(()=>step(2));assert((await labels()).includes('修理完了'));
 await p.waitForTimeout(1700);assert(!(await labels()).includes('修理完了'));
 // 修理のない作戦では出さない
 assert.equal(await p.evaluate(()=>{const c=camp;camp={m:{repair:false}};const r=repairState(A);camp=c;return r}),0);
 console.log(name,'OK');await p.close()};
await view('pc',{viewport:{width:1280,height:800}});await view('portrait',{viewport:{width:390,height:844},hasTouch:true,isMobile:true});await view('landscape',{viewport:{width:844,height:390},hasTouch:true,isMobile:true});
assert.deepEqual(errors,[]);console.log('repair-mark OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
