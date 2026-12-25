// 夜の森の明るさ: node tests/night-forest.test.js（見つけられる距離まで暗い／近づくと明るい／発砲した敵は照らす／判定と一致）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});let ok=true;
for(const vp of [{width:1280,height:720},{width:390,height:844},{width:844,height:390}]){const pg=await b.newPage({viewport:vp});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
const r=await pg.evaluate(()=>{const o={};cfg.map='河川';cfg.fog=true;start(true,[3]);paused=true;units=[];unitMap.clear();for(const b of bases)b.team=-1;
 const F=terrain.filter(t=>t.forest).sort((a,b)=>b.r-a.r)[0];terrain=[F];const p=spawn(3,0,F.x-200,F.y),e=spawn(3,1,F.x,F.y);p.a=0;
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 const px=(X,Y)=>{updateVis();x.fillStyle='#fff';x.fillRect(0,0,W,H);drawNightMask(x,W,H,1,1,0,0,'test');return x.getImageData(X,Y,1,1).data[0]};
 o.farDark=px(F.x,F.y)<60&&!seen(e);o.groundLit=px(F.x-110,F.y)>240;
 p.x=F.x-80;o.nearLit=px(F.x,F.y)>240&&seen(e);
 p.a=Math.PI;o.behindLit=px(F.x,F.y)>240&&seen(e);
 p.x=F.x-200;p.a=0;e.revealT=2;o.firedLit=px(F.x,F.y)>200&&seen(e);e.revealT=0;o.darkAgain=px(F.x,F.y)<60&&!seen(e);
 bases[0].team=0;bases[0].x=F.x-200;bases[0].y=F.y;p.x=100;p.y=H-50;o.baseDark=px(F.x,F.y)<60;
 cfg.fog=false;o.day=px(F.x,F.y)===255;cfg.fog=true;
 const t0=performance.now();for(let i=0;i<30;i++)draw();o.ms=+((performance.now()-t0)/30).toFixed(1);return o});
const good=Object.entries(r).every(([k,v])=>k==='ms'||v===true)&&!errs.length;ok=ok&&good;console.log(vp.width+'x'+vp.height,JSON.stringify(r),'ERR',errs,good?'PASS':'FAIL');await pg.close()}
await b.close();process.exit(ok?0:1)})();
