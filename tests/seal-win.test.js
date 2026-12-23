// 全封鎖で決着: node tests/seal-win.test.js（SHOT=出力先 で勝敗画面を保存）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
const r=await pg.evaluate(()=>{const o={};
 // loser 側を0体にし、相手の歩兵を loser の生産拠点（skip 個を除く）に乗せる
 const setup=(loser,{skip=0,cls0=0,map='平原'}={})=>{cfg.map=map;cfg.fog=false;start(false,[0],[0]);paused=true;mode='command';units=[];unitMap.clear();incoming=[];queue=[];reserve=[[],[]];money=[50000,50000];enemyTimer=-1e9;
  for(const x of bases){x.auto=false;x.repeat=-1}
  const f=bases.filter(x=>x.team===loser&&isFac(x));for(const x of f.slice(skip)){const u=spawn(cls0,1-loser,x.x,x.y);u.order={k:'hold',x:x.x,y:x.y}}return f};
 const step=()=>update(1/60),txt=()=>document.body.innerText;
 let f=setup(1);o.multi=f.length>1;reserve[1].push(resEntry(0,T[0][2],0));step();o.win=!running&&lastResult.win===true;o.reason=txt().includes('生産拠点をすべて封鎖しました');
 f=setup(0);reserve[0].push(resEntry(0,T[0][2],0));step();o.lose=!running&&lastResult.win===false&&txt().includes('すべて封鎖されました');
 f=setup(1);beginSortie(1,0,{x:f[0].x-55,y:f[0].y},bases.indexOf(f[0]),{});step();o.ghost=!running&&lastResult.win===true;
 f=setup(1,{skip:1});step();o.oneOpen=running;
 f=setup(1);const e=spawn(0,1,W/2,H/2);e.order={k:'hold',x:e.x,y:e.y};step();o.unitLeft=running;e.hp=0;step();o.thenWin=!running&&lastResult.win===true;
 f=setup(1,{cls0:3});step();o.vehicleNo=running;
 const sea=Object.keys(MAPS).find(k=>makeBases(k).some(x=>x.team===1&&x.type==='港'));f=setup(1,{map:sea});o.hasPort=f.some(x=>x.type==='港');step();o.port=!running&&lastResult.win===true;
 setup(1,{skip:9});step();o.reset=running&&!sealWin;
 return o});
const c=await pg.evaluate(()=>{const o={};// キャンペーン：目標に関わらず決着
 for(const goal of['kill','hold','city','hq'])for(const loser of[1,0]){const i=CAMP.findIndex(m=>m.goal===goal&&m.map!=='x');campBriefForce(i);
  function campBriefForce(i){campRestore();const m=CAMP[i];camp={i,m,saved:{...cfg},pending:[0,0],waves:[[1e9,0]],launch:false};cfg.map=m.map;formPicks=[0];campStart()}
  paused=true;units=[];unitMap.clear();incoming=[];for(const x of bases)if(x.team===loser&&isFac(x)){const u=spawn(0,1-loser,x.x,x.y);u.order={k:'hold',x:x.x,y:x.y}}
  update(1/60);const t=document.body.innerText;o[goal+loser]=!running&&t.includes(loser?'作戦成功':'作戦失敗')&&t.includes('生産拠点をすべて封鎖')}
 campRestore();return o});
// 勝敗画面のはみ出し
const ui={};for(const[w,h]of[[390,844],[844,390],[1280,720]]){await pg.setViewportSize({width:w,height:h});
 await pg.evaluate(()=>{camp=null;cfg.map='平原';start(false,[0],[0]);sealWin=true;end(true)});await pg.waitForTimeout(200);
 ui[w]=await pg.evaluate(()=>{const p=[...document.querySelectorAll('p')].find(p=>p.innerText.includes('すべて封鎖')),q=p.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth&&q.height>0});
 if(process.env.SHOT)await pg.screenshot({path:process.env.SHOT+'/seal-'+w+'.png'})}
// オンライン：ホストが全封鎖で負け → ゲストの画面は勝ちと理由を表示
const net1=await (async()=>{const http=require('http'),fs=require('fs'),root=path.resolve(__dirname,'..');
 const sv=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(e?'':d)}));await new Promise(r=>sv.listen(0,'127.0.0.1',r));
 try{const x=await b.newContext(),h=await x.newPage(),g=await x.newPage();for(const p of[h,g]){p.setDefaultTimeout(10000);p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://127.0.0.1:${sv.address().port}/index.html?net=local`,{waitUntil:'domcontentloaded'})}
 await h.evaluate(()=>{cfg.map='平原';netHost()});await h.waitForFunction(()=>net.state==='open');await g.evaluate(c=>netJoin(c),await h.evaluate(()=>net.code));
 await h.waitForFunction(()=>net.seats.some(s=>s.kind==='guest'));await g.waitForFunction(()=>net.state==='lobby');
 for(const p of[h,g])await p.evaluate(()=>{formPicks=[0];netReady()});await g.waitForFunction(()=>running&&net.gotSnap);
 await h.evaluate(()=>{units=[];unitMap.clear();incoming=[];for(const f of bases)if(f.team===0&&isFac(f)){const u=spawn(0,1,f.x,f.y);u.order={k:'hold',x:f.x,y:f.y}}});
 await g.waitForFunction(()=>document.body.innerText.includes('敵の部隊が戦場から消え'));return{onlineGuest:await g.evaluate(()=>lastResult.win===true),onlineHost:await h.evaluate(()=>lastResult.win===false)}}finally{sv.close()}})();
const all={...r,...c,...ui,...net1},ok=Object.values(all).every(v=>v===true)&&!errs.length;console.log(JSON.stringify(all),'ERR',errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
