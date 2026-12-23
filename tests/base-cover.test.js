// 拠点の防御（車両＝都市・工場・司令部、艦船＝港、航空機は対象外）: node tests/base-cover.test.js
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch();try{
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${server.address().port}/index.html?net=local`);await page.waitForTimeout(800);
 const R=await page.evaluate(()=>{cfg.map='海岸線の攻防';start(true,[0]);paused=true;shog.forEach(s=>s.id=null);buildNav();const out={};
  // 実際に hurt で100ダメージを与え、減ったHPを測る
  const loss=(i,x,y)=>{const u=spawn(i,0,x,y);u.x=x;u.y=y;u.hp=1000;hurt(u,100,1,null,3);const d=Math.round(1000-u.hp);units=units.filter(v=>v!==u);unitMap.delete(u.id);return d};
  const at=ty=>bases.find(b=>b.type===ty),veh=T.map((_,i)=>i).filter(i=>T[i][8]===1),ship=T.map((_,i)=>i).filter(i=>T[i][8]===4),air=T.map((_,i)=>i).filter(i=>airI(i));
  out.n=[veh.length,ship.length,air.length];
  for(const ty of['都市','工場','司令部','空港','港']){const b=at(ty);out[ty]={veh:[...new Set(veh.map(i=>loss(i,b.x,b.y)))],air:[...new Set(air.map(i=>loss(i,b.x,b.y)))]}}
  const f=at('工場');out.owner=[-1,0,1].map(t=>{const k=f.team;f.team=t;const d=loss(3,f.x,f.y);f.team=k;return d});
  out.edge=[loss(3,f.x+54,f.y),loss(3,f.x+56,f.y)];
  const D=dockPt(at('港'));out.ship=[...new Set(ship.map(i=>loss(i,D.x,D.y)))];out.airDock=[...new Set(air.map(i=>loss(i,D.x,D.y)))];
  let far=null;for(let x=50;x<W&&!far;x+=50)for(let y=50;y<H&&!far;y+=50)if(groundAt(x,y)===6&&bases.every(b=>dist({x,y},b)>300&&(b.type!=='港'||dist({x,y},dockPt(b))>300)))far={x,y};
  out.shipFar=[...new Set(ship.map(i=>loss(i,far.x,far.y)))];
  const c=at('都市');out.inf=[loss(0,c.x,c.y),loss(1,c.x,c.y),loss(0,f.x,f.y)];running=false;return out});
 console.log(JSON.stringify(R));
 for(const ty of['都市','工場','司令部'])assert.deepEqual(R[ty],{veh:[70],air:[100]},ty);
 for(const ty of['空港','港'])assert.deepEqual(R[ty],{veh:[100],air:[100]},ty);
 assert.deepEqual(R.owner,[70,70,70]);assert.deepEqual(R.edge,[70,100]);assert.deepEqual(R.ship,[70]);assert.deepEqual(R.shipFar,[100]);assert.deepEqual(R.airDock,[100]);assert.deepEqual(R.inf,[40,40,100]);assert.deepEqual(errors,[]);
 console.log('base-cover OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
