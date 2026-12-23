// 戦闘中の将軍表示テスト（Playwright + Chromium）: node tests/shogun-show.test.js
// v0.31.0 ①特殊作戦のカットイン ②HUDの将軍の顔（表情変化） ④勝敗画面の勝利将軍＋決めゼリフ を PC・スマホ横・スマホ縦で確認
const {chromium}=require('playwright');const path=require('path');
const VIEWS=[['PC',1280,720,false],['スマホ横',844,390,true],['スマホ縦',390,844,true]];
(async()=>{const b=await chromium.launch();let fails=0;
for(const [name,w,h,touch] of VIEWS){const pg=await b.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
await pg.evaluate(()=>{cfg.fog=false;cfg.map='平原';cfg.shogun='klaus';cfg.foeShogun='veronica';cpuBuy=()=>{};start(false,[0,3],[0,3]);shog[0].id='klaus';shog[1].id='veronica';paused=false});
await pg.waitForTimeout(400);
const o=await pg.evaluate(async()=>{const o={},sim=s=>{for(let k=0;k<s*60;k++)update(1/60)},tick=()=>{sgBannerTick();sgFaceTick()},src=sel=>(document.querySelector(sel)?.getAttribute('src')||'');
 for(const u of units)u.order={k:'hold',x:u.x,y:u.y};
 tick();const F=document.getElementById('sgFace');o.faceShown=getComputedStyle(F).display==='flex';o.ownNormal=src('#sgFace .own img').includes('klaus/normal.png');o.foeNormal=src('#sgFace .foe img').includes('veronica/normal.png');
 // 位置：HUD の下、ミニマップ・スティックと重ならない
 const r=F.getBoundingClientRect(),hud=document.getElementById('hud').getBoundingClientRect(),ov=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
 o.belowHud=r.top>=hud.bottom-1;o.inScreen=r.right<=innerWidth&&r.bottom<=innerHeight;
 o.noMini=!ov(r,document.getElementById('mini').getBoundingClientRect())||getComputedStyle(document.getElementById('mini')).display==='none';
 o.noStick=[...document.querySelectorAll('#touch .stick')].every(e=>getComputedStyle(document.getElementById('touch')).display==='none'||!ov(r,e.getBoundingClientRect()));
 // 拠点占領 → 自軍は笑顔、取られた敵は悔しがる
 const city=bases.find(b=>b.team<0);city.team=0;tick();o.capSmile=src('#sgFace .own img').includes('klaus/smile.png');
 // 自軍拠点を取られる → 悔しがる（優先度が同じなら新しい方）
 city.team=1;tick();o.lostDefeat=src('#sgFace .own img').includes('klaus/defeat.png')&&src('#sgFace .foe img').includes('veronica/smile.png');
 // ユニット撃破（爆発つきで消える）→ 撃破された側は悔しがる
 sgFx.ev=[{f:'',p:0,until:0},{f:'',p:0,until:0}];tick();const v=units.find(u=>u.team===1);v.hp=0;sim(1/60);tick();o.killFace=src('#sgFace .foe img').includes('veronica/defeat.png')&&src('#sgFace .own img').includes('klaus/smile.png');
 // 交代（爆発なしで消える）では表情は変わらない
 sgFx.ev=[{f:'',p:0,until:0},{f:'',p:0,until:0}];tick();const m=units.find(u=>u.team===0);units=units.filter(u=>u!==m);unitMap.delete(m.id);tick();o.swapNoFace=src('#sgFace .own img').includes('klaus/normal.png');
 // 特殊作戦 → カットイン（立ち絵・作戦名・台詞）、顔は発動顔＋光る
 shog[0].g=10;sgUse(0);tick();const B=document.getElementById('sgBanner');o.cutShown=B.style.display==='block'&&!B.classList.contains('foe');o.cutImg=src('#sgBanner .cutImg').includes('klaus/skill.png');o.cutTxt=B.textContent.includes('鉄血の進軍')&&B.textContent.includes('味方');
 o.faceSkill=src('#sgFace .own img').includes('klaus/skill.png')&&document.querySelector('#sgFace .own').classList.contains('act');
 const ci=document.querySelector('#sgBanner .cutImg');await ci.decode().catch(()=>{});o.cutLoaded=ci.naturalWidth===512;
 // 敵の特殊作戦は反対側から
 shog[1].g=10;sgUse(1);tick();o.foeCut=B.classList.contains('foe')&&src('#sgBanner .cutImg').includes('veronica/skill.png')&&B.textContent.includes('敵軍');
 o.cutLay=(()=>{const a=document.querySelector('#sgBanner .cutImg').getBoundingClientRect(),t=document.querySelector('#sgBanner .cutTxt').getBoundingClientRect();return a.width>0&&t.width>0&&t.right<=innerWidth+innerWidth*.05})();
 return o});
await pg.waitForTimeout(1200);if(name==='スマホ横')await pg.screenshot({path:'/tmp/tc-cutin-'+w+'x'+h+'.png'});
await pg.waitForTimeout(1500);o.cutHidden=await pg.evaluate(()=>document.getElementById('sgBanner').style.display==='none');
const o2=await pg.evaluate(async()=>{const o={},src=sel=>(document.querySelector(sel)?.getAttribute('src')||'');
 end(true);sgFaceTick();o.winBig=src('#panel .sgWin img').includes('klaus/victory.png')&&SG_WIN.klaus.some(x=>panel.textContent.includes(x))&&panel.textContent.startsWith('VICTORY');o.faceHidden=getComputedStyle(document.getElementById('sgFace')).display==='none';
 const im=document.querySelector('#panel .sgWin img');await im.decode().catch(()=>{});o.winLoaded=im.naturalWidth===512;
 const r=document.querySelector('#panel .sgWin').getBoundingClientRect();o.winFits=r.left>=0&&r.right<=innerWidth;
 show(resultHTML(false,statRows()));o.loseBig=src('#panel .sgWin img').includes('veronica/victory.png')&&SG_WIN.veronica.some(x=>panel.textContent.includes(x))&&src('#panel .sgdialog img').includes('klaus/defeat.png')&&SG_LOSE.klaus.some(x=>panel.textContent.includes(x));
 o.btnVisible=(()=>{const bt=[...panel.querySelectorAll('button')].find(e=>e.textContent.includes('タイトル'));return !!bt})();return o});
Object.assign(o,o2);if(name==='PC'){await pg.evaluate(()=>show(resultHTML(true,statRows())));await pg.waitForTimeout(700);await pg.screenshot({path:'/tmp/tc-result-'+w+'x'+h+'.png'})}
const bad=Object.entries(o).filter(([k,v])=>v!==true).map(([k])=>k);if(errs.length)bad.push('errors:'+errs.join('|'));
console.log(name,w+'x'+h,bad.length?'FAIL '+bad.join(', '):'PASS ('+Object.keys(o).length+'項目)');if(bad.length)fails++;await pg.close()}
await b.close();process.exit(fails?1:0)})();
