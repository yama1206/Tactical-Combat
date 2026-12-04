// パーツ画像の組み立てテスト: node tests/parts.test.js（一時フォルダへリポジトリを複製し、仮のパーツPNGを置いて検証）
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');const RP=fs.mkdtempSync(path.join(os.tmpdir(),'tc-'));fs.cpSync(path.resolve(__dirname,'..'),RP,{recursive:true,filter:p=>!p.includes('.git')});
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:800,height:500}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
// make part pngs
await pg.goto('about:blank');
const imgs=await pg.evaluate(()=>{const mk=(f)=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');f(x);return c.toDataURL()};return{
 hull:mk(x=>{x.fillStyle='#6b7350';x.fillRect(66,146,380,220)}),tracks:mk(x=>{x.fillStyle='#333';for(let i=0;i<512;i+=32){x.fillRect(i,120,16,40);x.fillRect(i,352,16,40)}}),
 turret:mk(x=>{x.fillStyle='#889060';x.beginPath();x.arc(256,256,80,0,7);x.fill()}),barrel:mk(x=>{x.fillStyle='#222';x.fillRect(180,246,150,20)}),mark:mk(x=>{x.fillStyle='#fff';x.fillRect(200,150,40,212)})}});
fs.mkdirSync(path.join(RP,'assets/units/light_tank'),{recursive:true});for(const[k,v]of Object.entries(imgs))fs.writeFileSync(path.join(RP,'assets/units/light_tank',k+'.png'),Buffer.from(v.split(',')[1],'base64'));
await pg.goto('file://'+path.join(RP,'index.html'));await pg.waitForTimeout(800);
const r=await pg.evaluate(()=>{const o={};const L=ART.img[3];o.loaded=['main','hull','tracks','turret','barrel','mark'].map(k=>k+':'+!!L[k]).join(' ');o.noArtOthers=!ART.img[4].main;
 start(true,[3]);paused=true;mode='command';window.U=units.find(v=>v.i===3);U.hull=0;U.a=0;U.cd=0;U.odo=0;cmdView.zoom=4;cmdView.x=U.x;cmdView.y=U.y;draw();return o});
const clip={x:300,y:150,width:200,height:200};const shot=async f=>{await pg.evaluate(f);await pg.evaluate(()=>draw());return (await pg.screenshot({clip})).toString('base64')};
const a0=await shot(()=>{});const a1=await shot(()=>{U.a=1.5});const a2=await shot(()=>{U.cd=T[3][6]});const a3=await shot(()=>{U.cd=0;U.odo=13});
r.turretRotates=a0!==a1;r.recoilChanges=a1!==a2;r.tracksScroll=a2!==a3;
r.teamPaint=await pg.evaluate(()=>{for(let t=1;t<8;t++)spawn(3,t,U.x+40*t,U.y);draw();paintIcons();book();const L=ART.img[3];return [0,1,2,7].every(t=>L['hull_p'+t]&&L['mark_t'+t]&&L['turret_d'+t])});
console.log(JSON.stringify(r),'ERR',errs);
await pg.evaluate(()=>{const u=units.find(v=>v.i===3);u.a=u.hull+.6;cmdView.zoom=4;cmdView.x=u.x+20;cmdView.y=u.y;draw()});await b.close()})();
