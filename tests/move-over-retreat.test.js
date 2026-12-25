// 移動命令は自動撤退より優先（v0.81.1）: node tests/move-over-retreat.test.js
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch(),errors=[];try{
const p=await browser.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${server.address().port}/index.html?net=local`);await p.waitForTimeout(800);
const out=await p.evaluate(()=>{const real=update;update=()=>{};const step=s=>{for(let k=0;k<s*30&&running;k++)real(1/30)};
 cfg.fog=false;const res={};
 for(const[name,i]of[['tank',3],['heli',7]]){const o=res[name]={};
  const setup=()=>{cfg.map='河川';start(true,[0]);mode='command';money=[1e5,0,0,0];units=[];unitMap=new Map();const f=bases.find(b=>b.type==='工場'&&b.team===0),u=spawn(i,0,f.x+60,f.y);u.retreatAt=.25;selected=u;chosen=[u];const e=spawn(0,1,W-40,H-40);e.order={k:'hold',x:e.x,y:e.y};e.retreatAt=0;return[u,f,T[i][2]]};
  let[u,f,m]=setup();const to={x:f.x+420,y:f.y};
  // 移動中に撤退条件以下まで減り、さらに10%以上減っても、目的地へ進む
  issue('move',to);step(.6);u.hp=m*.24;step(.6);o.hurt=!!u.retreating;u.hp=m*.12;step(.6);o.hurtMore=!!u.retreating;
  step(25);o.arrive=[!!u.retreating,u.order.k,dist(u,to)<100,u.order.go];
  // 着いたあとは、さらに10%被弾で撤退
  u.hp=m*.05;step(.6);o.stay=!!u.retreating;u.hp=m*.01;step(.6);o.after=!!u.retreating;
  // 撤退中に移動命令：すぐ移動に切り替わり、被弾しても撤退に戻らない
  chosen=[u];issue('move',{x:to.x+60,y:to.y+200});o.cancel=!!u.retreating;step(.3);u.hp=m*.03;step(.6);o.keep=!!u.retreating;
  // ほかの命令（攻撃）は今までどおり自動撤退する
  [u,f,m]=setup();issue('attack',{x:f.x+420,y:f.y});step(.3);u.hp=m*.2;step(.6);o.attack=!!u.retreating}
 return res});
for(const k of['tank','heli'])assert.deepEqual(out[k],{hurt:false,hurtMore:false,arrive:[false,'move',true,undefined],stay:false,after:true,cancel:false,keep:false,attack:true},k+' '+JSON.stringify(out[k]));
assert.deepEqual(errors,[]);console.log('move-over-retreat OK')}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
