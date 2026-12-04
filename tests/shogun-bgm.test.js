// ショーグンの曲テスト: node tests/shogun-bgm.test.js（file:// では曲を読めないので、Playwright のルートで擬似サーバーにして確認）
// 試合中は選んだショーグンのテーマ曲（th_*）、特殊作戦中はスキル曲（sk_*）、終わるとテーマ曲に戻る
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
const root=path.resolve(__dirname,'..');const types={html:'text/html',js:'application/javascript',mp3:'audio/mpeg',png:'image/png',json:'application/json'};
await pg.route('http://game.test/**',r=>{const u=new URL(r.request().url());const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:types[f.split('.').pop()]||'application/octet-stream'})});
await pg.goto('http://game.test/index.html');await pg.mouse.click(5,5);await pg.waitForTimeout(500);
await pg.evaluate(()=>{cfg.shogun='gouka';cfg.mute=false;cfg.bgm=60;start(false,[0]);money=[1e6,1e6];window.cpuBuy=()=>{}});
const tr=[];for(let i=0;i<12;i++){await pg.waitForTimeout(250);tr.push(await pg.evaluate(()=>SND.track+'/'+SND.state))}
await pg.evaluate(()=>{shog[0].g=10;sgUse(0)});for(let i=0;i<8;i++){await pg.waitForTimeout(250);tr.push(await pg.evaluate(()=>SND.track))}
await pg.evaluate(()=>{shog[0].t=0.01});for(let i=0;i<8;i++){await pg.waitForTimeout(250);tr.push(await pg.evaluate(()=>SND.track))}
const ok=tr.slice(4,12).every(x=>x.startsWith('th_gouka/'))&&tr.slice(15,20).every(x=>x==='sk_gouka')&&tr.slice(-3).every(x=>x==='th_gouka')&&!errs.length;console.log(tr.join(' '),errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
