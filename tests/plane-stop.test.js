// 飛行機が自軍の空港の上で止まる（v0.54.0）: node tests/plane-stop.test.js
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
const url=`http://127.0.0.1:${server.address().port}/index.html?net=local`,errors=[];
const page=await browser.newPage({viewport:{width:1280,height:800}});page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForTimeout(800);
const R=await page.evaluate(()=>{const out={},AP=()=>bases.find(b=>b.team===0&&b.type==='空港');
 const setup=(...L)=>{cfg.map='平原';cfg.difficulty='中級';cfg.fog=false;start(true,[0]);training=false;terrain=[];NAV.dirty=true;units=[];unitMap=new Map();incoming=[];queue=[];reserve=[[],[]];money=[0,0];mode='command';selected=null;order='自由行動';keys={};joy=[0,0];device='pc';mouse.down=false;paused=true;return L.map(([i,t,x,y,h])=>{const u=spawn(i,t,x,y);u.retreatAt=0;u.hull=h||0;return u})};
 const run=(sec,f)=>{paused=false;for(let q=0;q<sec*30;q++){enemyTimer=0;deployTimer=9;f&&f(q);update(1/30)}paused=true};
 const drift=(u,sec=2)=>{const x=u.x,y=u.y;let m=0;run(sec,()=>{m=Math.max(m,Math.hypot(u.x-x,u.y-y))});return Math.round(m)};
 const res=u=>({landed:!!u.landed,off:Math.round(dist(u,AP())),drift:drift(u),hp:u.hp});
 for(const i of[7,8,9])for(const team of[0]){const n='u'+i;
  // 直接操作：入力なしで空港の上に来ると止まり、入力すると飛び立つ
  let[u]=setup([i,team,AP()?.x??300,750]);u.x=AP().x-150;u.y=AP().y;selected=u;mode='direct';if(i===7){keys.d=1;run(4,()=>{if(u.x>AP().x)keys={}})}run(3);out[n+'direct']=res(u);
  keys={d:1};run(.7);out[n+'leave']=Math.round(u.x-AP().x);keys={};const f=u.x;run(.5);out[n+'fly']=Math.round(u.x-f);
  // 空港の近くを入力しながら通るときは止まらない
  u.x=AP().x-60;u.y=AP().y;keys={d:1};run(1);out[n+'pass']=Math.round(u.x-AP().x);keys={};
  // 命令：移動・待機・防衛
  for(const k of['move','hold','defend'])for(const h of[0,Math.PI,1.5]){[u]=setup([i,0,600,500,h]);u.order=k==='defend'?{k,bid:bases.indexOf(AP())}:{k,x:AP().x+20,y:AP().y+10};run(12);out[n+k+h]=res(u)}
  // 修理される
  u.hp=100;money=[9999,0];run(2);out[n+'rep']=u.hp>100;
  // 空港以外では止まらない・空港を奪われたら飛び立つ
  [u]=setup([i,0,600,500]);u.order={k:'move',x:900,y:500};run(8);out[n+'other']=drift(u);
  [u]=setup([i,0,300,700]);u.order={k:'move',x:AP().x,y:AP().y};run(6);const b=AP();b.team=1;run(1);out[n+'lost']=drift(u);
  selected=u;mode='direct';out[n+'enemyBase']=(u.x=b.x,u.y=b.y,drift(u,1));
  // 遠隔の操作（オンラインの参加者）
  [u]=setup([i,0,300,700]);u.x=AP().x;u.y=AP().y;{const keep=remoteDirect;net.role='host';remoteDirect=()=>new Map([[u.id,{in:{dx:0,dy:0,a:0}}]]);selected=null;mode='command';run(3);const x=u.x;run(1);out[n+'remote']=[!!u.landed,Math.round(Math.abs(u.x-x))];remoteDirect=keep;net.role=null}}
 // 防衛中は敵が来たら飛び立って迎え撃つ
 {let[a,e]=setup([8,0,400,700],[7,1,1700,100]);a.order={k:'defend',bid:bases.indexOf(AP())};run(6,()=>{e.x=1700;e.y=100});const was=a.landed;e.x=AP().x+330;e.y=AP().y;e.order={k:'hold',x:e.x,y:e.y};const hp=e.hp;let up=false;run(6,()=>{e.cd=9;if(!a.landed)up=true});out.scramble=[was,up,e.hp<hp]}
 {let[a,e]=setup([9,0,400,700],[3,1,1700,100]);a.order={k:'hold',x:AP().x,y:AP().y};e.order={k:'hold',x:1700,y:100};run(6);const was=a.landed;e.x=AP().x+220;e.y=AP().y;e.order={k:'hold',x:e.x,y:e.y};const hp=e.hp;run(14,()=>{e.cd=9});out.bombHold=[was,e.hp<hp]}
 // 2機に同じ空港への移動を命じても重ならない
 {let L=setup([8,0,500,500],[9,0,500,600]);chosen=L;issueCore('move',{x:AP().x,y:AP().y});run(10);out.two=[L.every(u=>u.landed),Math.round(dist(L[0],L[1]))]}
 running=false;return out});
console.log(JSON.stringify(R));
for(const i of[7,8,9]){const n='u'+i,pl=i!==7;assert(R[n+'direct'].off<=46&&R[n+'direct'].drift<=1,n+'direct');if(pl)assert(R[n+'direct'].landed);assert(R[n+'leave']>50,n+'leave');assert(pl?R[n+'fly']>40:R[n+'fly']<=1,n+'fly');assert(R[n+'pass']>40,n+'pass');
 for(const k of['move','hold','defend'])for(const h of[0,Math.PI,1.5]){const q=R[n+k+h];assert(q.drift<=2,n+k+h);if(pl)assert(q.landed&&q.off<=46,n+k+h)}
 assert(R[n+'rep'],n+'rep');if(pl){assert(R[n+'other']>50,n+'other');assert(R[n+'lost']>50,n+'lost');assert(R[n+'enemyBase']>50,n+'enemyBase');assert(R[n+'remote'][0])}assert(R[n+'remote'][1]<=1,n+'remote')}
assert.deepEqual(R.scramble,[true,true,true]);assert.deepEqual(R.bombHold,[true,true]);assert(R.two[0]&&R.two[1]>=25,'two');
// スマホ縦横：左手を離したら空港の上で止まり、触ると飛び立つ
for(const[w,h]of[[390,844],[844,390]]){const cx=await browser.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true}),p=await cx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForTimeout(800);
 await p.evaluate(()=>{cfg.map='平原';cfg.fog=false;start(true,[0]);terrain=[];NAV.dirty=true;units=[];unitMap=new Map();incoming=[];queue=[];reserve=[[],[]];const b=bases.find(b=>b.team===0&&b.type==='空港');window.B=b;const u=spawn(8,0,b.x-120,b.y);spawn(3,1,1700,100).order={k:'hold',x:1700,y:100};selected=u;mode='direct';device='touch'});
 await p.waitForTimeout(2500);const s=()=>p.evaluate(()=>({l:!!selected.landed,d:Math.round(dist(selected,B)),x:selected.x,dev:device}));const a=await s();await p.waitForTimeout(400);const b=await s();assert(a.l&&b.l&&Math.abs(a.x-b.x)<1,JSON.stringify([w,a,b]));
 if(SHOT)await p.screenshot({path:`${SHOT}-${w}.png`});
 const cd=await cx.newCDPSession(p),X=w*.25,Y=h*.65;await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:X,y:Y}]});for(let k=1;k<6;k++)await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:X+k*12,y:Y}]});await p.waitForTimeout(700);const m=await s();assert(!m.l&&m.x>b.x+60,JSON.stringify([w,b,m]));await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cx.close()}
assert.deepEqual(errors,[]);console.log('plane-stop ok')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
