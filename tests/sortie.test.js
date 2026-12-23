// 出撃と生産中の表示テスト: node tests/sortie.test.js（生産中は出口に薄いユニット／完成・倉庫からは待たずに出撃／薄いユニットの場所から出る／封鎖・取消・占領／夜モードの視界／通信／敵増援の予告は5秒のまま）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(1500);
const r=await pg.evaluate(()=>{const o={};cfg.map='平原';cfg.fog=false;start(true,[3]);paused=true;mode='command';money[0]=1e7;cfg.deploy=20;
 const F=bases.findIndex(b=>b.team===0&&b.type==='工場'),B=bases[F];for(const u of units)u.order={k:'hold',x:u.x,y:u.y};
 const sim=s=>{for(let k=0;k<Math.round(s*60);k++)update(1/60)},mine=()=>units.filter(u=>u.team===0).length,gh=()=>prodGhosts().filter(s=>s.team===0);
 // 生産中：今作っている1体だけが薄く出る。出撃枠には数えない
 const n0=mine(),d0=deployedCount(0);buy(0,0,F);buy(3,0,F);sim(T[0][7]/2);
 let G=gh();o.ghost=G.length===1&&G[0].i===0&&Math.abs(G[0].k-.5)<.05&&dist(G[0],B)<120;o.notCounted=deployedCount(0)===d0&&mine()===n0;draw();
 const alphas=[],di=g.drawImage;g.drawImage=function(im,...a){if(im===ghostSprite(0,0,0))alphas.push(g.globalAlpha);return di.call(g,im,...a)};draw();delete g.drawImage;o.faint=alphas.length===1&&alphas[0]<.6;
 // 薄い絵が端で切れない（全兵種・左右）
 o.fits=T.every((q,i)=>q.boss||[0,Math.PI].every(h=>{const cv=ghostSprite(i,0,h),n=cv.width,d=cv.getContext('2d').getImageData(0,0,n,n).data;let any=false;for(let k=0;k<n;k++){if(d[k*4+3]||d[((n-1)*n+k)*4+3]||d[k*n*4+3]||d[(k*n+n-1)*4+3])return false}for(let k=3;k<d.length&&!any;k+=4)any=d[k]>0;return any}));
 // 完成したら待たずに、薄いユニットの場所から出る
 const at={x:G[0].x,y:G[0].y};sim(T[0][7]/2-.1);o.notYet=mine()===n0;const ids=new Set(units.map(u=>u.id));let born=null;for(let k=0;k<20&&!born;k++){update(1/60);born=units.find(u=>u.team===0&&!ids.has(u.id))}
 o.instant=!!born&&born.i===0&&incoming.length===0;o.samePlace=!!born&&dist(born,at)<8;
 // 次の1体に切り替わる
 G=gh();o.next=G.length===1&&G[0].i===3;
 // 取消で消える
 cancelQ(queue[0].id);o.cancelGone=gh().length===0;
 // 薄いユニットの場所がふさがっていたら別の出口から出る
 buy(2,0,F);sim(.1);const g2=gh()[0],bl=spawn(3,0,g2.x,g2.y);bl.order={k:'hold',x:bl.x,y:bl.y};sim(T[2][7]+.2);const u2=units.find(u=>u.team===0&&u.i===2);o.otherExit=!!u2&&queue.length===0;
 // 倉庫からもすぐ出る
 reserve[0].push(resEntry(3,50,0,.4,null,0));const n1=mine();o.deploy=deployEntry(0,reserve[0].length-1)==='ok'&&mine()===n1+1&&units[units.length-1].hp===50&&units[units.length-1].retreatAt===.4&&incoming.length===0;
 // 封鎖中は進まず、出撃もしない
 for(const u of units)if(u.team===0)u.hp=0;update(1/60);reserve[0]=[];queue=[];{const k=spawn(1,0,60,60);k.order={k:'hold',x:60,y:60}}buy(3,0,F);sim(1);const inf=spawn(0,1,B.x+5,B.y+5);inf.hp=1e9;inf.order={k:'hold',x:inf.x,y:inf.y};queue[0].left=1;sim(3);o.sealed=gh().length===1&&gh()[0].pz===1&&!units.some(u=>u.team===0&&u.i===3);draw();
 inf.hp=0;sim(1.5);o.afterSeal=units.some(u=>u.team===0&&u.i===3);
 // 施設を奪われたら消えて返金
 buy(2,0,F);const m=money[0];B.team=1;sim(.05);o.captured=!queue.some(q=>q.team===0)&&money[0]>m;B.team=0;
 // 夜モード：視界外の敵の生産は見えず、視界内なら見える
 cfg.fog=true;for(const u of units)u.hp=0;update(1/60);const E=bases.findIndex(b=>b.team===1&&b.type==='工場'),EB=bases[E];queue=[];money[1]=1e7;buy(4,1,E);updateVis();const eg=()=>prodGhosts().find(s=>s.team===1);o.fogHidden=eg().vis[0]===false;
 // 通信：参加者（敵側）には自軍として届き、視界のない相手には届かない
 o.snapOwn=netSnap(1).gh.some(a=>a[0]===4&&a[1]===0);o.snapHidden=!netSnap(0).gh.length;
 mirror(1);o.mirror=prodGhosts()[0].team===0&&prodGhosts()[0].vis[0]===true&&prodGhosts()[0].vis[1]===false;mirror(1);
 const sc=spawn(0,0,EB.x-150,EB.y);sc.order={k:'hold',x:sc.x,y:sc.y};updateVis();o.fogSeen=eg().vis[0]===true;draw();
 // 敵増援の予告は5秒のまま
 const es=beginSortie(1,4,{x:EB.x-90,y:EB.y+60},E);sim(SORTIE_T-1);o.wave=incoming.includes(es);sim(1.3);o.waveOut=!incoming.includes(es);
 // 参加者側：反映して描ける
 const sn=netSnap(0);net.role='guest';netApply(sn);o.guest=prodGhosts().length===sn.gh.length&&sn.gh.length>0;draw();net.role=null;
 return o});
const ok=Object.values(r).every(v=>v===true)&&!errs.length;console.log(JSON.stringify(r),'ERR',errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
