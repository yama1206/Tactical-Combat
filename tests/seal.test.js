// 封鎖テスト: node tests/seal.test.js（敵歩兵が工場の上にいる間は生産完了しても出てこない／倉庫からの出撃は別の施設へ／交代不可／歩兵が離れると出てくる／味方歩兵では封鎖されない）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
const r=await pg.evaluate(()=>{const o={};cfg.map='平原';start(true,[3]);paused=true;mode='command';money[0]=1e7;cfg.deploy=20;
 const F=bases.findIndex(b=>b.team===0&&b.type==='工場'),B=bases[F];for(const u of units)u.order={k:'hold',x:u.x,y:u.y};
 const sim=s=>{for(let k=0;k<s*60;k++)update(1/60)};
 const own=spawn(0,0,B.x,B.y);own.order={k:'hold',x:B.x,y:B.y};o.ownNotSeal=!sealed(B);
 const inf=spawn(0,1,B.x+5,B.y+5);inf.hp=1e9;inf.order={k:'hold',x:inf.x,y:inf.y};o.sealed=sealed(B);
 const n0=units.filter(u=>u.team===0).length;buy(2,0,F);sim(T[2][7]+3);o.stuck=units.filter(u=>u.team===0).length===n0&&queue.length===1&&queue[0].wait;
 o.label=(()=>{draw();return true})();selected=own;o.noSwap=swapBase(own)===null;
 inf.hp=0;sim(1.5+SORTIE_T);o.released=queue.length===0&&units.some(u=>u.team===0&&u.i===2);
 const tank=spawn(3,1,B.x,B.y);o.vehicleNoSeal=!sealed(B);return o});
const ok=Object.values(r).every(v=>v===true)&&!errs.length;console.log(JSON.stringify(r),'ERR',errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
