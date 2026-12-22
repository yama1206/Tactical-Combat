// 自作マップ（パネル式）の自動テスト: node tests/mapeditor.test.js（SHOT=出力先 でスクリーンショット保存）
// 作成→パネル配置（マウス・タッチ・仮想パッド）→保存→再読み込み→対戦、壊れたデータ、オンラインの地形同期、表示のはみ出しを確認する
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),SHOT=process.env.SHOT;
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream'});r.end(d)})});await new Promise(r=>srv.listen(0,r));
const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`,browser=await chromium.launch(),errs=[];
const open=async(ctx)=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await p.waitForFunction(()=>typeof edList==='function'&&BGART.tex.grass&&BGART.obj.tree&&BGART.base.hq&&BGART.tex.water&&BGART.tex.bridge&&BGART.tex.sea&&BGART.tex.ford&&BGART.tex.sand);return p};
const cell=(p,x,y)=>p.evaluate(([x,y])=>{const r=document.getElementById('edC').getBoundingClientRect();return[r.left+(x+.5-ed.x)*ed.z,r.top+(y+.5-ed.y)*ed.z]},[x,y]);
const at=(p,x,y)=>p.evaluate(([x,y])=>ed.t[y*ed.cw+x],[x,y]);
const fits=p=>p.evaluate(()=>{const bad=[];for(const e of panel.querySelectorAll('button,.edStage,.edStat')){const r=e.getBoundingClientRect(),s=e.closest('.edSide');if(!r.width)continue;if(r.left<-1||r.right>innerWidth+1||(!s||s.scrollHeight<=s.clientHeight+1)&&(r.top<-1||r.bottom>innerHeight+1))bad.push(e.textContent.slice(0,12));if(e.tagName==='BUTTON'&&r.height<43.5)bad.push('低い:'+e.textContent.slice(0,12))}const g=[...panel.querySelectorAll('.mapEd button')].map(e=>[e,e.getBoundingClientRect()]);for(const[a,p]of g)for(const[b,q]of g)if(a!==b&&p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-1&&q.top<p.bottom-1&&!(a.closest('.edSide')&&!b.closest('.edSide')))bad.push('重なり:'+a.textContent+'/'+b.textContent);return bad});
try{
 // ---- PC：作成と配置 ----
 const ctx=await browser.newContext({viewport:{width:1280,height:800}}),p=await open(ctx);
 await p.click('[onclick="mapMenu()"]');await p.click('[onclick="edCreate()"]');await p.click('[onclick="edMake()"]');
 assert.equal(await p.evaluate(()=>mapCheck(ed.d).err.length+mapCheck(ed.d).warn.length),0,'初期配置で遊べる');
 const drag=async(a,b)=>{const[x,y]=await cell(p,...a),[u,v]=await cell(p,...b);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:3});await p.mouse.up()};
 await p.click('[data-t="w"]');await drag([8,0],[8,10]);assert.equal(await p.evaluate(()=>ed.t.filter(v=>v==='w').length),11,'飛ばさず線で置ける');
 assert.match(await p.innerText('#edStat').then(async t=>{await p.evaluate(()=>edCheck());return p.innerText('#edStat')}),/車両が敵の司令部へ/);
 await p.click('[data-t="b"]');await drag([8,5],[8,5]);assert.equal(await p.evaluate(()=>mapCheck(ed.d).warn.length),0,'橋でつながる');
 await p.click('#edSym');await p.click('[data-t="t"]');await drag([5,1],[6,2]);assert.equal(await at(p,12,1),'t');assert.equal(await at(p,11,2),'t');
 await p.click('[data-t="m"]');await drag([4,9],[5,9]);await p.click('[data-t="k"]');await drag([6,8],[6,8]);await p.click('[data-t="h"]');await drag([7,3],[7,3]);await p.click('[data-t="f"]');await drag([8,8],[8,8]);
 await p.click('[data-t="m"]');await drag([1,5],[1,5]);assert.equal(await at(p,1,5),'r','拠点の上に山は置けない');
 // 拠点：司令部は移動、対称側は敵軍
 await p.click('[data-m="0"]');await p.click('[data-b="0"]');await drag([2,5],[2,5]);assert.deepEqual(await p.evaluate(()=>ed.d.b.filter(b=>b[3]===0).map(b=>b.slice(0,3).join()).sort()),['15,5,1','2,5,0']);
 // 港は海が要る
 await p.click('[data-b="4"]');await drag([3,1],[3,1]);assert.match(await p.evaluate(()=>{edCheck();return document.getElementById('edStat').textContent}),/港/);assert(await p.isDisabled('#edPlayB'));
 await p.click('[data-t="s"]');await drag([0,0],[2,0]);await drag([0,1],[2,1]);assert.equal(await p.evaluate(()=>mapCheck(ed.d).err.length),0);
 await p.click('#edUndo');assert.equal(await at(p,1,1),'.');await p.click('#edRedo');assert.equal(await at(p,1,1),'s');
 await p.waitForTimeout(100);if(SHOT)await p.screenshot({path:SHOT+'/ed-pc.png'});assert.deepEqual(await fits(p),[]);
 // 地面：1マスずつ・全面・取り消し。川は消え、森は残る
 await p.click('[data-t="p"]');await drag([10,1],[12,1]);assert.equal(await p.evaluate(()=>ed.gd.filter(v=>v==='p').length),6,'左右対称で6マス');assert.equal(await at(p,12,1),'t');
 await p.click('[data-t="o"]');await drag([8,1],[8,1]);assert.equal(await at(p,8,1),'.');await p.click('#edUndo');assert.equal(await at(p,8,1),'w');
 await p.click('#edFill');assert(await p.evaluate(()=>ed.gd.every(v=>v==='o')));await p.click('#edUndo');await drag([4,8],[6,10]);assert.equal(await p.evaluate(()=>{const M=MAPS['my:'+ed.d.id];return M.gd===ed.gd.join('')&&/^[gop]+$/.test(M.gd)&&M.gd.includes('p')&&M.gd.includes('o')}),true);await p.waitForTimeout(100);if(SHOT)await p.screenshot({path:SHOT+'/ground.png'});
 // 名前（HTMLを入れても文字として出る）
 await p.click('.edName');await p.fill('#edNameIn','<b>川 と港');await p.click('[onclick="edNameOk()"]');assert.equal(await p.innerText('.edName span'),'<b>川 と港');
 // 再読み込みしても残り、試合の設定から選んで遊べる
 await p.reload();await p.waitForFunction(()=>typeof edList==='function');await p.evaluate(()=>matchSetup('free'));await p.click('.myMap');assert(await p.evaluate(()=>MAPS[cfg.map].gd.includes('p')));assert.equal(await p.innerText('.mapIntro strong'),'<b>川 と港');if(SHOT)await p.screenshot({path:SHOT+'/setup.png'});
 const play=()=>p.evaluate(()=>{cfg.fog=false;const D=Date.now;Date.now=()=>1e12;start(false,[3,3,1,0,0,2,7,10],[3,3,1,0,0,2,7]);Date.now=D;const r={spawn:units.filter(u=>!isAir(u)&&terrainSpeed(cls(u),u.x,u.y)===0).length,ground:units.filter(u=>cls(u)<2).length,ships:units.filter(u=>cls(u)===4).length,wet:0,maxStuck:0,captured:0};paused=true;mode='command';buildNav();
  r.paths=bases.filter(b=>b.type!=='港').every(b=>findPath(1,bases[0].x,bases[0].y,b.x,b.y));units.filter(u=>u.team===0).forEach(u=>u.order={k:'free'});const pos=new Map(),t0=performance.now();let n=0;
  for(let k=0;k<120*30&&running;k++){update(1/30);n++;r.captured=Math.max(r.captured,bases.filter(b=>b.type==='都市'&&b.team>=0).length);if(k%30===0)for(const u of units){if(cls(u)!==1)continue;if(terrainSpeed(1,u.x,u.y)===0)r.wet++;const l=pos.get(u.id);if(u.dest&&l&&Math.hypot(l.x-u.x,l.y-u.y)<3)r.maxStuck=Math.max(r.maxStuck,++l.n);else pos.set(u.id,{x:u.x,y:u.y,n:0})}}
  r.ms=(performance.now()-t0)/n;mapDirty=miniDirty=true;buildMapLayer();drawMini();return r});
 let r=await play();console.log('battle',r);assert.equal(r.spawn,0);assert.equal(r.wet,0);assert(r.ground>=5&&r.ships>=1&&r.paths&&r.maxStuck<15&&r.captured>0);
 await p.evaluate(()=>{hide();start(false,[3,3,1,0,0,2,7,10])});await p.waitForTimeout(400);if(SHOT)await p.screenshot({path:SHOT+'/battle.png'});
 if(SHOT)fs.writeFileSync(SHOT+'/layer.png',Buffer.from((await p.evaluate(()=>{buildMapLayer();return mapLayer.toDataURL()})).split(',')[1],'base64'));
 // 大きいマップを障害物で埋めても固まらない。司令部を右下寄り・水に囲まれた所へ置いても地上に出る
 r=await p.evaluate(()=>{running=false;const[w,h]=TILE_SIZES.l,t=Array(w*h).fill('t');for(let i=0;i<t.length;i++)if(i%3===0)t[i]='k';for(let x=0;x<w;x++)for(const y of[9,10,11])t[y*w+x]='.';for(const[x,y]of[[28,9],[28,10]])t[y*w+x]='w';const d=mapNormalize({id:'big',n:'大',sz:'l',g:'rough',t:t.join(''),b:[[29,10,0,0],[26,9,0,1],[26,11,0,2],[0,10,1,0],[3,9,1,1],[3,11,1,2]]});mapRegister('my:big',d);cfg.map='my:big';start(false,[3,3,0,0]);const n=performance.now();buildNav();const nav=performance.now()-n;const m=performance.now();buildMapLayer();return{nav,layer:performance.now()-m,bad:units.filter(u=>cls(u)<2&&terrainSpeed(cls(u),u.x,u.y)===0||u.x<0||u.x>W).length,overlap:units.some(a=>units.some(b=>a.id<b.id&&dist(a,b)<a.r+b.r))}});console.log('big',r);assert.equal(r.bad,0);assert(!r.overlap&&r.nav<1500);
 // 壊れた保存データで起動が止まらない
 assert.deepEqual(await p.evaluate(()=>[mapNormalize(null),mapNormalize({sz:'constructor',t:'',b:[]}),mapNormalize({sz:'s',t:'z'.repeat(198),b:[]}),mapNormalize({sz:'s',t:'.'.repeat(197),b:[]})]),[null,null,null,null]);
 assert.equal(await p.evaluate(()=>mapNormalize({sz:'s',g:'rough',t:'.'.repeat(198),b:[]}).gd),'o'.repeat(198),'前の版のマップも開ける');
 await p.evaluate(()=>{localStorage.tcMaps='[{"sz":"s"},5]';localStorage.tc=JSON.stringify({...cfg,map:'my:none'})});await p.reload();await p.waitForFunction(()=>typeof edList==='function');assert.equal(await p.evaluate(()=>cfg.map+myMaps.length),'河川0');
 // 削除・複製・未完成
 r=await p.evaluate(()=>{edNew.sz='s';edMake();const id=ed.d.id;edCopy(id);const n=myMaps.length;cfg.map='my:'+id;edDel(id);edOpen(myMaps[0].id);ed.d.b=ed.d.b.filter(b=>b[3]!==0);edSave();matchSetup('free');return[n,myMaps.length,cfg.map,document.querySelectorAll('.myMap').length].join()});assert.equal(r,'2,1,河川,0');
 await ctx.close();
 // ---- スマホ：タッチ、2本指、縦横 ----
 for(const vp of [{width:390,height:844},{width:844,height:390},{width:360,height:640},{width:667,height:375}]){const c=await browser.newContext({viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:2}),q=await open(c),tag=vp.width+'x'+vp.height;
  await q.evaluate(()=>{device='touch';edNew.sz='s';edMake()});await q.waitForTimeout(200);await q.locator('[data-t="w"]').tap();const[x,y]=await cell(q,9,2);await q.touchscreen.tap(x,y);assert.equal(await at(q,9,2),'w',tag);
  // 2本指：書きかけを取り消して拡大
  const s=await c.newCDPSession(q),z0=await q.evaluate(()=>ed.z),T=(type,pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))}),before=await q.evaluate(()=>ed.t.join('')+ed.undo.length);
  await T('touchStart',[[x-20,y+20]]);await T('touchMove',[[x-22,y+22]]);await T('touchStart',[[x-22,y+22],[x+20,y+20]]);await T('touchMove',[[x-60,y+22],[x+60,y+20]]);await T('touchEnd',[]);
  assert(await q.evaluate(()=>ed.z)>z0*1.5,tag+' 拡大');assert.equal(await q.evaluate(()=>ed.t.join('')+ed.undo.length),before,tag+' 2本指では置かない');
  await q.evaluate(()=>edZoom(.01));await q.waitForTimeout(100);console.log(tag,'1マス',await q.evaluate(()=>Math.round(ed.fit)),'px');assert.deepEqual(await fits(q),[],tag);if(SHOT)await q.screenshot({path:`${SHOT}/ed-${tag}.png`});
  await q.evaluate(()=>edList());assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tag);if(SHOT)await q.screenshot({path:`${SHOT}/list-${tag}.png`});
  // 画面回転
  await q.evaluate(()=>edOpen(myMaps[0].id));await q.setViewportSize({width:vp.height,height:vp.width});await q.waitForTimeout(200);assert.deepEqual(await fits(q),[],tag+' 回転');await c.close()}
 // ---- 仮想パッド ----
 {const c=await browser.newContext({viewport:{width:1280,height:720}});await c.addInitScript(()=>{window.vp={connected:true,index:0,id:'v',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[window.vp]});const q=await open(c);
  const press=async(i,ms=60)=>{await q.evaluate(i=>{vp.buttons[i]={pressed:true,value:1}},i);await q.waitForTimeout(ms);await q.evaluate(i=>{vp.buttons[i]={pressed:false,value:0}},i);await q.waitForTimeout(60)};
  await press(12);await q.evaluate(()=>{edMake()});await q.waitForTimeout(80);await q.evaluate(()=>padFocus(panel.querySelector('[data-t="m"]')));await press(0);assert(await q.evaluate(()=>ed.pad),'盤面へ移る');
  assert.equal(await q.evaluate(()=>ed.undo.length),0,'決定しただけでは置かない');const s=await q.evaluate(()=>({...ed.cur}));await press(12);await press(0);assert.equal(await at(q,s.x,s.y-1),'m');
  await press(5);assert.equal(await q.evaluate(()=>ed.tool),'w');await press(1);assert(!await q.evaluate(()=>ed.pad));assert.equal(await q.evaluate(()=>uiScreen+padF.dataset.t),'マップ作成w');await press(1);assert.equal(await q.evaluate(()=>uiScreen),'マイマップ');await c.close()}
 // ---- オンライン：自作マップがゲストへ届き、地形が一致。退出後はゲストの設定が戻る ----
 {const c=await browser.newContext(),H=await open(c),G=await open(c);await H.evaluate(()=>{edNew.sz='s';edMake();ed.t[2*ed.cw+9]='h';ed.t[3*ed.cw+9]='w';edSave();cfg.map='my:'+ed.d.id;ed.gd[5]='p';edSave();matchSetup('host');setupNext();setupNext();setupNext()});await H.waitForTimeout(200);
  await G.evaluate(()=>{cfg.map='平原'});await G.evaluate(k=>netJoin(k),await H.evaluate(()=>net.code));await G.waitForTimeout(600);assert.equal(await G.evaluate(()=>cfg.map+panel.textContent.includes('マイマップ1')),'net:roomtrue');
  await H.evaluate(()=>{matchSetup('lobby');pickMap('峠')});await G.waitForTimeout(200);assert.equal(await G.evaluate(()=>cfg.map),'峠');await H.evaluate(()=>{pickMap('my:'+myMaps[0].id);setupNext();setupNext();setupNext()});await G.waitForTimeout(200);
  for(const q of[H,G])await q.evaluate(()=>{formPicks=[3,0];netReady()});await G.waitForTimeout(1200);const sig=q=>q.evaluate(()=>running&&[curMap().tiles,curMap().gd,W,H,groundAt(950,350),terrain.map(o=>[o.x,o.y,!!o.bld]).join(),bases.map(b=>b.type+b.x).join()].join('|'));const a=await sig(H);assert(a);assert.equal(await sig(G),a);
  await G.evaluate(()=>{exitBattle()});await G.waitForTimeout(300);assert.equal(await G.evaluate(()=>cfg.map+myMaps.length),'平原0','ゲスト側には保存しない');await c.close()}
 assert.deepEqual(errs,[]);console.log('ALL OK')
}finally{await browser.close();srv.close()}})().catch(e=>{console.error(e);process.exit(1)});
