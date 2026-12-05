// 出撃予告テスト: node tests/sortie.test.js（生産・倉庫からの出撃は5秒の予告後に出る／予告中も出撃枠に数える／封鎖中は止まる／施設を奪われたら倉庫へ／夜モードで敵の予告は視界外なら見えない／描画エラーなし）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
const r=await pg.evaluate(()=>{const o={};cfg.map='平原';cfg.fog=false;start(true,[3]);paused=true;mode='command';money[0]=1e7;cfg.deploy=20;
 const F=bases.findIndex(b=>b.team===0&&b.type==='工場'),B=bases[F];for(const u of units)u.order={k:'hold',x:u.x,y:u.y};
 const sim=s=>{for(let k=0;k<Math.round(s*60);k++)update(1/60)};
 // 生産完了 → 予告 → 5秒後に出撃
 const n0=units.filter(u=>u.team===0).length,d0=deployedCount(0);buy(0,0,F);sim(T[0][7]+.2);
 o.ghost=incoming.length===1&&incoming[0].i===0&&units.filter(u=>u.team===0).length===n0;o.countsDeploy=deployedCount(0)===d0+1;
 o.draw=(()=>{draw();return true})();sim(SORTIE_T-1);o.notYet=units.filter(u=>u.team===0).length===n0;sim(1.2);o.arrived=incoming.length===0&&units.filter(u=>u.team===0).length===n0+1;
 // 倉庫から出撃 → 予告
 reserve[0].push(resEntry(3,T[3][2],0,.25,null,0));const rid=reserve[0][0].id;o.deploy=deployEntry(0,0)==='ok'&&incoming.length===1;
 // 封鎖中は止まる
 const inf=spawn(0,1,B.x+5,B.y+5);inf.hp=1e9;inf.order={k:'hold',x:inf.x,y:inf.y};const t0=incoming[0].t;sim(2);o.pausedSeal=Math.abs(incoming[0].t-t0)<1e-6;
 inf.hp=0;sim(SORTIE_T+.5);o.afterSeal=incoming.length===0&&units.some(u=>u.team===0&&u.i===3&&dist(u,B)<120);
 // 施設を奪われたら倉庫へ戻る
 reserve[0].push(resEntry(2,T[2][2],0,.25,null,0));deployEntry(0,reserve[0].length-1);const s=incoming[0];B.team=1;sim(.1);o.cancel=incoming.length===0&&reserve[0].some(r=>r.i===2);B.team=0;
 // 夜モード：視界外の敵予告は見えない
 cfg.fog=true;const EB=bases.find(b=>b.team===1&&b.type==='工場');const es=beginSortie(1,4,{x:EB.x-55,y:EB.y},bases.indexOf(EB),{quiet:1});updateVis();o.fogHidden=es.vis[0]===false;
 const sc=spawn(0,0,EB.x-150,EB.y);sc.order={k:'hold',x:sc.x,y:sc.y};updateVis();o.fogSeen=es.vis[0]===true;draw();
 // 通信スナップショットに含まれ、相手側（tm=1）でも自軍として見える
 const snap=netSnap(1);o.snap=snap.inc.some(a=>a[0]===es.id&&a[2]===0);
 // 参加者側：スナップショットを反映すると予告が届き、描画できる
 const sn=netSnap(0);netApply(sn);o.guestApply=incoming.some(s=>s.id===es.id&&s.team===1);draw();
 return o});
const ok=Object.values(r).every(v=>v===true)&&!errs.length;console.log(JSON.stringify(r),'ERR',errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
