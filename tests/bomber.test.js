// 爆撃機の自動攻撃（v0.45.2）: node tests/bomber.test.js
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
const url=`http://127.0.0.1:${server.address().port}/index.html?net=local`,errors=[];
const page=await browser.newPage({viewport:{width:1280,height:800}});page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForTimeout(800);
const R=await page.evaluate(()=>{const out={};
 const setup=(...L)=>{cfg.map='平原';cfg.difficulty='中級';start(true,[0]);training=false;bases.forEach(b=>{if(b.type==='都市')b.x=b.y=-999}); // 的の車両に都市の防御（30%減）が掛からないようにする
 terrain=[];NAV.dirty=true;shog.forEach(s=>s.id='binwan');units=[];unitMap=new Map();incoming=[];reserve=[[],[]];money=[0,0];mode='command';selected=null;return L.map(([i,t,x,y])=>{const u=spawn(i,t,x,y);u.retreatAt=0;u.order={k:'hold',x,y};return u})};
 // 30秒を12方向から：平均の投下数と与ダメージ（敵は撃たず、倒れない）。period=往復の秒数（0=静止）
 const run=(team,i,period,order,fog=false,x=900)=>{cfg.fog=fog;let drops=0,dmg=0;for(let k=0;k<12;k++){const an=k*Math.PI/6,[B,v]=setup([9,team,900+Math.cos(an)*380,550+Math.sin(an)*380],[i,1-team,x,550]);seed=k*7919+3;B.hull=an*3;B.order=order?order(v):{k:'free'};const seenB=new Set();
  for(let q=0;q<900;q++){enemyTimer=1e9;v.cd=9;v.hp=1e5;v.tgt=null;if(period)v.order={k:'move',x:v.x+(Math.floor((q+period*15)/(period*30))%2?-300:300),y:v.y};update(1/30);dmg+=1e5-v.hp;for(const s of shots)if(s.kind==='bomb'&&!seenB.has(s)){seenB.add(s);drops++}}}running=false;return{drops:+(drops/12).toFixed(1),dmg:Math.round(dmg/12)}};
 out.still=run(0,4,0);out.stillCpu=run(1,4,0);out.tank=run(0,3,4);out.recon=run(0,2,4);out.far=run(0,3,12);out.edge=run(0,3,0,null,false,40);out.night=run(0,3,4,null,true);
 out.attack=run(0,3,4,v=>({k:'attack',uid:v.id}));out.hold=run(0,4,0,()=>({k:'hold',x:930,y:560}));out.defend=run(0,3,4,()=>({k:'defend',x:900,y:550}));cfg.fog=false;
 // 2機いても、1発で倒れる歩兵に重ねて落とさない
 {const[a,b]=setup([9,0,700,290],[9,0,700,310],[0,1,900,300],[0,1,1150,300]);a.order={k:'free'};b.order={k:'free'};a.hull=b.hull=0;let n=0;const S=new Set();for(let q=0;q<240&&running;q++){update(1/30);for(const s of shots)if(s.kind==='bomb'&&!S.has(s)){S.add(s);n++}}out.noOverkill=n===2&&!units.some(u=>u.team===1)}
 // 移動・撤退の命令は爆撃より優先
 {const[a]=setup([9,0,300,300],[4,1,800,700]);a.order={k:'move',x:1300,y:300};let off=0;for(let q=0;q<210;q++){update(1/30);off=Math.max(off,Math.abs(a.y-300));if(arrived(a,a.order))break}out.moveFirst=off<30&&a.x>1000&&a.order.k==='move'&&!shots.some(s=>s.kind==='bomb')}
 // 直接操作：ボタンを押すまで落とさない
 {const[a]=setup([9,0,700,550],[4,1,900,550]);selected=a;mode='direct';device='pc';mouse.down=false;for(let q=0;q<60;q++)update(1/30);const none=!shots.length;mouse.down=true;update(1/30);mouse.down=false;out.direct=none&&shots.some(s=>s.kind==='bomb');running=false}
 return out});
console.log(JSON.stringify(R));
for(const k of['still','stillCpu','hold'])assert(R[k].drops>=3.7&&R[k].dmg>=1000,k);
assert(R.edge.dmg>=900,'edge');for(const k of['tank','recon','attack','defend'])assert(R[k].dmg>=700,k);for(const k of['far','night'])assert(R[k].dmg>=500,k);
for(const k of['noOverkill','moveFirst','direct'])assert.equal(R[k],true,k);
// 照準の円：今落とせば当たるときだけ赤くなる（PC・スマホ縦横）
for(const[n,w,h]of[['pc',1280,800],['tate',390,844],['yoko',844,390]]){const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:n!=='pc'});p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForTimeout(600);
 const col=await p.evaluate(()=>{cfg.map='平原';cfg.fog=false;start(true,[0]);units=[];unitMap=new Map();const B=spawn(9,0,900,550),v=spawn(4,1,1200,550);selected=B;mode='direct';paused=true;const f=()=>{const S=[],d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'strokeStyle');Object.defineProperty(g,'strokeStyle',{configurable:true,set(x){S.push(x);d.set.call(g,x)},get(){return d.get.call(g)}});drawAim(B,tiltOf());delete g.strokeStyle;return S.includes('#ff5a4a')};const a=f();v.x=920;v.y=560;return[a,f()]});
 assert.deepEqual(col,[false,true],n);if(SHOT){await p.waitForTimeout(300);await p.screenshot({path:path.join(SHOT,'bomber-'+n+'.png')})}await p.close()}
assert.deepEqual(errors,[]);console.log('OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
