// ショーグンの掛け合いテスト（Playwright + Chromium）: node tests/shogun-talk.test.js
// 全組み合わせのセリフがあるか、開戦・逆転で出るか、吹き出しが画面や警告と重ならないか、オンライン参加者でも出るかを確認
const {chromium}=require('playwright');const path=require('path');
const VIEWS=[['PC',1280,720,false],['スマホ横',844,390,true],['スマホ縦',390,844,true],['小さい縦',360,640,true]];
const url='file://'+path.resolve(__dirname,'..','index.html');
(async()=>{const b=await chromium.launch();let fails=0;const report=(name,o,errs)=>{const bad=Object.entries(o).filter(([,v])=>v!==true).map(([k,v])=>k+'='+JSON.stringify(v));if(errs.length)bad.push('errors:'+errs.join('|'));console.log(name,bad.length?'FAIL '+bad.join(', '):'PASS ('+Object.keys(o).length+'項目)');if(bad.length)fails++};
await Promise.all(VIEWS.map(async([name,w,h,touch],n)=>{const pg=await b.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto(url);await pg.waitForFunction(()=>typeof sgtTick==='function'&&typeof RND_PERKS==='object');
 const o=await pg.evaluate(()=>{const o={},ids=SHOGUN_IDS;last=1e15;/* 画面の自動更新を止め、sgtTick を手で進める */
  const miss=[];for(const a of ids){if(!SG_LINES[a]||SG_WIN[a]?.length!==3||SG_LOSE[a]?.length!==3||SGT_TURNED[a]?.length!==2)miss.push(a);for(const c of ids){const x=sgtOpen(a,c);if(x.length!==2||x.some(l=>!l[1]))miss.push('open '+a+' '+c);if(!SGT_TURN[a][c])miss.push('turn '+a+' '+c)}}
  o.allLines=miss.length?miss:true;o.count=Object.keys(SGT_OPEN).length===78;
  const all=[...Object.values(SGT_OPEN).flat(),...Object.values(SGT_TURN).flatMap(x=>Object.values(x))];o.unique=new Set(all).size===all.length||all.filter((x,i)=>all.indexOf(x)!==i);
  o.order=(()=>{const a=sgtOpen('gouka','victor'),c=sgtOpen('victor','gouka');return a[0][0]===0&&c[0][0]===1&&a[0][1]===c[0][1]})();
  cfg.fog=false;cfg.map='平原';cpuBuy=()=>{};start(false,[0,3],[0,3]);shog[0].id='klaus';shog[1].id='veronica';paused=false;sgtReset();sgFaceTick();
  const E=document.getElementById('sgTalk'),shown=()=>E.style.display==='block',step=s=>{for(let k=0;k<s*20;k++)sgtTick(.05)},R=e=>e.getBoundingClientRect(),ov=(a,c)=>a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom;
  const fits=()=>{const r=R(E);return r.left>=0&&r.right<=innerWidth&&r.bottom<innerHeight&&!ov(r,R(document.getElementById('sgFace')))&&!ov(r,R(hudEl))};
  step(1);o.open1=shown()&&E.textContent.includes('ヴェロニカ')&&E.textContent.includes('空の上に階級')&&E.classList.contains('foe');o.fits1=fits();o.noBlock=getComputedStyle(E).pointerEvents==='none';
  o.face=document.querySelector('#sgFace .foe').classList.contains('talk');
  show('<h2>x</h2>');step(3);o.hideMenu=!shown();hide();step(.1);o.resume=shown()&&E.textContent.includes('階級');
  step(4);o.open2=shown()&&E.textContent.includes('クラウス')&&E.textContent.includes('撃ち落として');o.fits2=fits();step(6);o.openEnd=!shown();
  // いちばん長いセリフでも収まる
  let bad=[];for(const s of [...all,...Object.values(SGT_TURNED).flat()].sort((a,c)=>c.length-a.length).slice(0,12)){for(const t of[0,1]){sgt.q=[];sgt.left=0;sgtSay(t,s,'smile');step(.1);if(!fits())bad.push(s);sgt.left=0;sgt.cur=null}}o.longest=bad.length?bad:true;sgtHide();
  // 逆転：負けていた側が上回った時だけ。拮抗からの1つ差では出ない
  const mine=bases.filter(x=>x.team===0).length,free=bases.filter(x=>x.team<0);step(.1);if(free.length){free[0].team=0;step(.2);o.noSmall=!shown();free[0].team=-1}else o.noSmall=true;
  const save=bases.map(x=>x.team),set=(k)=>bases.forEach((x,i)=>x.team=i<k?0:1);
  set(1);step(.2);o.behindSilent=!shown();set(bases.length-1);step(.2);o.turn1=shown()&&E.textContent.includes(SGT_TURN.klaus.veronica);step(4);o.turn2=shown()&&SGT_TURNED.veronica.some(x=>E.textContent.includes(x));step(6);
  set(1);step(.2);o.cooldown=!shown();elapsed+=60;set(bases.length-1);step(.2);set(bases.length-1);step(12);elapsed+=60;set(1);step(.2);o.foeTurn=shown()&&E.textContent.includes(SGT_TURN.veronica.klaus)&&E.classList.contains('foe');
  // 占領の警告が出ていても重ならない
  capBtn.style.display='flex';setHud('capName','工場');setHud('capPct','占領されそう 50%');placeCap();sgt.pos=0;step(.05);o.noCap=!ov(R(E),R(capBtn));evBtn.style.display='flex';setHud('evName','補給物資が届きます');setHud('evSub','資金　あと10秒');evPlace();sgt.pos=0;step(.05);o.noEvent=!ov(R(E),R(evBtn))&&!ov(R(E),R(capBtn))&&R(E).bottom<innerHeight;evBtn.style.display='none';capBtn.style.display='none';
  end(true);step(.1);o.hideEnd=!shown();o.stable=resultHTML(true,[])===resultHTML(true,[]);
  // トレーニングでは出ない
  start(true);paused=false;step(2);o.noTrain=!shown();running=false;training=false;step(.1);return o});
 // 4陣営・キャンペーンと、画面写真
 const o2=await pg.evaluate(()=>{const o={},E=document.getElementById('sgTalk'),step=s=>{for(let k=0;k<s*20;k++)sgtTick(.05)};localStorage.tcCampaign='4';campBrief(4);cpuBuy=()=>{};formPicks=[0];campStart();paused=false;step(1);o.camp=E.style.display==='block'&&/ミーナ|アレン/.test(E.textContent);running=false;step(.1);campRestore();
  campBrief(4);campEnd(true,[]);o.campAfter=panel.textContent.includes('全員見つけました')&&panel.textContent.includes('作戦成功');campBrief(0);campEnd(false,[]);o.campFail=panel.textContent.includes('地図を広げろ');campRestore();
  o.after=CAMP.every(m=>m.after.split('\n').every(l=>{const x=l.match(/^([^：\[]+)(?:\[([a-z]+)\])?：(.+)$/);return x&&SHOGUN_IDS.some(k=>SHOGUN[k].name===x[1])&&(!x[2]||SG_FACES.includes(x[2]))}));return o});
 Object.assign(o,o2);
 if(process.env.SHOT){await pg.evaluate(()=>{cfg.map='平原';cfg.shogun='nekketsu';cfg.foeShogun='allen';show('');hide();start(false,[0,3],[0,3]);shog[0].id='nekketsu';shog[1].id='allen';paused=false;last=performance.now()});await pg.waitForTimeout(1900);await pg.screenshot({path:'/tmp/talk-'+n+'.png'})}
 report(name+' '+w+'x'+h,o,errs);await pg.close()}));
// オンライン：参加者（席は敵側）にも、本当のショーグンどうしの同じ掛け合いが出る
{const http=require('http'),fs=require('fs'),root=path.resolve(__dirname,'..'),srv=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.js')?'text/javascript':'image/png'});r.end(d)}));
 await new Promise(r=>srv.listen(0,r));const c=await b.newContext(),errs=[],op=async()=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?net=local`);await p.waitForFunction(()=>typeof sgtTick==='function');await p.evaluate(()=>{window.L=[];const o=sgtShow;sgtShow=l=>{const r=o(l);L.push([sgOf(l.t).id,l.s,l.t].join());return r}});return p};
 const H=await op(),G=await op(),wait=ms=>H.waitForTimeout(ms);await H.evaluate(()=>{cfg.map='平原';cfg.shogun='gouka';cfg.foeShogun='victor';netHost()});await wait(200);await G.evaluate(c=>netJoin(c),await H.evaluate(()=>net.code));await wait(600);
 await H.evaluate(()=>{cpuBuy=()=>{};formPicks=[0,0];netReady()});await G.evaluate(()=>{formPicks=[0,0];netReady()});await wait(1000);
 for(const p of[H,G]){await p.bringToFront();await p.waitForFunction(()=>L.length>=2,null,{timeout:15000}).catch(()=>{})}
 const h=await H.evaluate(()=>L),g=await G.evaluate(()=>L),x=await H.evaluate(()=>SGT_OPEN['gouka victor']);
 report('オンライン',{host:h.slice(0,2).join('|')===`gouka,${x[0]},0|victor,${x[1]},1`||h,guest:g.slice(0,2).join('|')===`gouka,${x[0]},1|victor,${x[1]},0`||g},errs);srv.close()}
await b.close();process.exit(fails?1:0)})();
