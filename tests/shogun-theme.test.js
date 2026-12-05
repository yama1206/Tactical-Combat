// 合成テーマ曲テスト: node tests/shogun-theme.test.js
// 音声ファイルのない7人の将軍：試合中=th_<id>、特殊作戦中=sk_<id>、終わるとth_<id>に戻り、実際に音符が鳴っているか
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const IDS=['victor','klaus','allen','frederica','veronica','alicia','vargas'];
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='warning'&&/SND/.test(m.text()))errs.push(m.text())});
const root=path.resolve(__dirname,'..');const types={html:'text/html',js:'application/javascript',css:'text/css',mp3:'audio/mpeg',png:'image/png',webp:'image/webp'};
await pg.route('http://game.test/**',r=>{const u=new URL(r.request().url());const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:types[f.split('.').pop()]||'application/octet-stream'})});
await pg.goto('http://game.test/index.html');await pg.mouse.click(5,5);await pg.waitForTimeout(400);
await pg.evaluate(()=>{localStorage.tcCampaign=24;cfg.mute=false;cfg.bgm=60});
const res={};let ok=true;
for(const id of IDS){await pg.evaluate(id=>{cfg.shogun=id;start(false,[0]);money=[1e6,1e6];window.cpuBuy=()=>{}},id);await pg.waitForTimeout(800);
 const n0=await pg.evaluate(()=>SND.stats.bgmNotes);await pg.waitForTimeout(1000);const th=await pg.evaluate(()=>SND.track),n1=await pg.evaluate(()=>SND.stats.bgmNotes);
 await pg.evaluate(()=>{shog[0].g=10;sgUse(0)});await pg.waitForTimeout(900);const sk=await pg.evaluate(()=>SND.track);
 await pg.evaluate(()=>{shog[0].t=0.01});await pg.waitForTimeout(900);const back=await pg.evaluate(()=>SND.track);
 res[id]=[th,sk,back,n1-n0];if(th!=='th_'+id||sk!=='sk_'+id||back!=='th_'+id||!(n1>n0))ok=false}
await pg.evaluate(()=>{cfg.shogun='gouka';start(false,[0])});await pg.waitForTimeout(1500);res.gouka=await pg.evaluate(()=>SND.track);if(res.gouka!=='th_gouka')ok=false;
ok=ok&&!errs.length;console.log(JSON.stringify(res),errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
