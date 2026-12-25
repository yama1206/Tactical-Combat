// 章ごとの曲テスト: node tests/campaign-bgm.test.js
// キャンペーン地図・作戦詳細・勝敗後の会話でその章の曲、戦闘中は将軍のテーマ曲（ch1〜ch6）が流れ、フリー対戦やタイトルでは従来の曲のままか確認
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='warning'&&/SND/.test(m.text()))errs.push(m.text())});
const root=path.resolve(__dirname,'..');const types={html:'text/html',js:'application/javascript',css:'text/css',mp3:'audio/mpeg',png:'image/png',webp:'image/webp'};
await pg.route('http://game.test/**',r=>{const u=new URL(r.request().url());const f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:types[f.split('.').pop()]||'application/octet-stream'})});
await pg.goto('http://game.test/index.html');await pg.mouse.click(5,5);await pg.waitForTimeout(400);
await pg.evaluate(()=>{cfg.mute=false;cfg.bgm=60;localStorage.tcCampaign=24});
const res={};const at=async(k,fn)=>{if(fn)await pg.evaluate(fn);await pg.waitForTimeout(1800);res[k]=await pg.evaluate(()=>SND.track)};
await at('title',()=>menu());
await at('map1',()=>campMenu());
await pg.evaluate(()=>campSelect(0));await at('map1b');
await at('map4',()=>campSelect(12));
await at('map5',()=>campSelect(17));
await at('brief6',()=>campBrief(20));
await at('battle6',()=>{formPicks=[0];campStart();money=[1e6,1e6];window.cpuBuy=()=>{}});
const notes0=await pg.evaluate(()=>SND.stats.bgmNotes);await pg.waitForTimeout(1500);const notes1=await pg.evaluate(()=>SND.stats.bgmNotes);
await at('win',()=>campEnd(true));
await pg.waitForTimeout(7000);res.afterWin=await pg.evaluate(()=>SND.track);
await at('back',()=>{campMenu();menu()});
await at('free',()=>{start(false,[0]);money=[1e6,1e6];window.cpuBuy=()=>{}});
const want={title:'menu',map1:'ch6',map1b:'ch1',map4:'ch4',map5:'ch5',brief6:'ch6',win:'victory',afterWin:'ch6',back:'menu'};
let ok=Object.entries(want).every(([k,v])=>res[k]===v)&&/^th_/.test(res.battle6)&&/^(battle|th_)/.test(res.free)&&!errs.length;
console.log(JSON.stringify(res),'notes+',notes1-notes0,errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
