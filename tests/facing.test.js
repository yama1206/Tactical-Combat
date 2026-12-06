// 夜モードの視界が向いている方向（u.a）への扇形になっているか（判定と描画）
const {chromium}=require('playwright');
const assert=require('assert');
(async()=>{const browser=await chromium.launch();try{const pg=await browser.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));
const r=await pg.evaluate(()=>{cfg.fog=true;cfg.map='平原';start(true,[0]);paused=true;const u=units.find(u=>u.team===0),R=VISION[u.i]*sgVision(0);u.x=1200;u.y=900;u.a=0;
 const e={x:u.x+R*.7,y:u.y};const front=inSight(u,e,R),back=inSight(u,{x:u.x-R*.7,y:u.y},R),near=inSight(u,{x:u.x-50,y:u.y},R),far=inSight(u,{x:u.x+R+10,y:u.y},R),side=inSight(u,{x:u.x,y:u.y+R*.7},R);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');const paint=()=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);drawNightMask(ctx,W,H,1,1,0,0,'t')};const px=(x,y)=>ctx.getImageData(x|0,y|0,1,1).data[0];
 for(const o of units)if(o!==u&&o.team===0){o.x=-5000;o.y=-5000}
 paint();const mFront=px(u.x+R*.6,u.y),mBack=px(u.x-R*.6,u.y),mNear=px(u.x-40,u.y);u.a=Math.PI/2;paint();const mDown=px(u.x,u.y+R*.6),mRight=px(u.x+R*.6,u.y);draw();
 return{front,back,near,far,side,mFront,mBack,mNear,mDown,mRight}});
assert(r.front&&!r.back&&r.near&&!r.far&&!r.side,JSON.stringify(r));
assert(r.mFront===255&&r.mDown===255&&r.mNear===255&&r.mBack<80&&r.mRight<80,JSON.stringify(r));
assert(!errs.length,errs.join('\n'));console.log('facing PASS',r)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
