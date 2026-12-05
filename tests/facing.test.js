// 夜モードで味方ユニットの向き（u.a）に扇形が描かれるか
const {chromium}=require('playwright');
const assert=require('assert');
(async()=>{const browser=await chromium.launch();try{const pg=await browser.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));
const r=await pg.evaluate(()=>{start(true,[0]);paused=true;const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');const u=units.find(u=>u.team===0);u.x=900;u.y=500;u.a=0;
 const paint=()=>{ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);drawFacingFans(ctx)};const px=(x,y)=>ctx.getImageData(x,y,1,1).data[2];
 cfg.fog=true;paint();const front=px(u.x+60,u.y),back=px(u.x-60,u.y);u.a=Math.PI/2;paint();const down=px(u.x,u.y+60),right=px(u.x+60,u.y);cfg.fog=false;paint();const off=px(u.x+60,u.y);draw();return{front,back,down,right,off}});
assert(r.front>0&&r.back===0&&r.down>0&&r.right===0&&r.off===0,JSON.stringify(r));assert(!errs.length,errs.join('\n'));console.log('facing PASS',r)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
