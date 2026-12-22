// 背景・拠点画像のテスト: node tests/background.test.js（一時フォルダへ複製し、仮の地形・拠点PNGを置いて検証。画像なしの従来描画も確認）
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');
const RP=fs.mkdtempSync(path.join(os.tmpdir(),'tcbg-'));fs.cpSync(path.resolve(__dirname,'..'),RP,{recursive:true,filter:p=>!p.includes('.git')});
const RN=fs.mkdtempSync(path.join(os.tmpdir(),'tcbg0-'));fs.cpSync(path.resolve(__dirname,'..'),RN,{recursive:true,filter:p=>!p.includes('.git')&&!/assets[\/\\](terrain|bases)/.test(p)});
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:900,height:550}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('about:blank');
const imgs=await pg.evaluate(()=>{const mk=(f,s=256)=>{const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');f(x,s);return c.toDataURL()},tex=col=>mk((x,s)=>{x.fillStyle=col;x.fillRect(0,0,s,s);x.fillStyle='#0003';for(let i=0;i<s;i+=32)x.fillRect(i,0,4,s)}),blob=col=>mk((x,s)=>{x.fillStyle=col;x.beginPath();x.arc(s/2,s/2,s*.4,0,7);x.fill()}),o={};
 [['grass','#5c8a3a'],['rough','#8a6f4a'],['pavement','#9a978c'],['road','#c9b27a'],['water','#2a7fb0'],['bridge','#7a5530']].forEach(([n,c])=>o['terrain/'+n]=tex(c));
 [['tree','#2f6a2a'],['rock','#777'],['building','#aaa'],['rubble','#6a5a4a']].forEach(([n,c])=>o['terrain/'+n]=blob(c));
 ['hq','factory','airport','city'].forEach(n=>{o['bases/'+n]=mk((x,s)=>{x.fillStyle='#666';x.fillRect(s*.1,s*.1,s*.8,s*.8)},512);o['bases/'+n+'_team']=mk((x,s)=>{x.fillStyle='#fff';x.fillRect(s*.1,s*.1,s*.8,s*.2)},512)});return o});
for(const[k,v]of Object.entries(imgs)){const f=path.join(RP,'assets',k+'.png');fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,Buffer.from(v.split(',')[1],'base64'))}
const run=async(root,map)=>{await pg.goto('file://'+path.join(root,'index.html'));await pg.waitForTimeout(700);return pg.evaluate(m=>{cfg.map=m;start(true,[3]);paused=true;mode='command';cmdView.zoom=1;draw();const o={tex:Object.keys(BGART.tex).length,obj:Object.keys(BGART.obj).length,base:Object.keys(BGART.base).length};
 o.sprites=bases.map(b=>!!baseSprite(b)).every(x=>x);bases[6].team=1;draw();o.teamCache=Object.keys(BGART.baseCv).sort().join(',');o.mapLayer=!!mapLayer&&!mapDirty;
 const t=terrain[0];if(t){t.hp=0;terrainBroken();draw();o.rebuilt=!mapDirty}return o},map)};
const r={};r.withArt=await run(RP,'河川');r.city=await run(RP,'市街地');r.mountain=await run(RP,'山岳');r.noArt=await run(RN,'河川');
const ok=r.withArt.tex===9&&r.withArt.obj===7&&r.withArt.base===10&&r.withArt.sprites&&r.withArt.teamCache.includes('city_1')&&r.withArt.teamCache.includes('city_-1')&&r.withArt.rebuilt&&r.noArt.tex===0&&r.noArt.base===0&&r.noArt.sprites===false&&r.noArt.mapLayer&&!errs.length;
console.log(JSON.stringify(r),'ERR',errs,ok?'PASS':'FAIL');await b.close();fs.rmSync(RP,{recursive:true});fs.rmSync(RN,{recursive:true});process.exit(ok?0:1)})();
