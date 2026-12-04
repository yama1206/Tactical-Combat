// サウンドの自動テスト（Playwright + Chromium）: node tests/audio.test.js
// 実際の音の聞こえ方は確認できない。合成波形の健全性・解除・各イベントで鳴るか・発音数上限・音量設定・BGMの切替・負荷を確認する
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push('CONSOLE '+m.text())});
await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));await pg.waitForTimeout(400);
const out={};
out.beforeGesture=await pg.evaluate(()=>SND.state);
await pg.mouse.click(640,40);await pg.waitForTimeout(800);
Object.assign(out,await pg.evaluate(()=>({afterGesture:SND.state,menuTrack:SND.track,menuNotes:SND.stats.bgmNotes>0})));
// 合成波形：NaN なし・ピーク0.9前後・長さ
Object.assign(out,await pg.evaluate(()=>{const r={};let bad=[];const t0=performance.now();for(const n of Object.keys(SND._gen)){const d=SND._buf(n).getChannelData(0);let pk=0,nan=0,rms=0;for(const v of d){if(!Number.isFinite(v))nan++;pk=Math.max(pk,Math.abs(v));rms+=v*v}rms=Math.sqrt(rms/d.length);if(nan||pk>.95||pk<.5||rms<.01)bad.push(n+':'+pk.toFixed(2)+'/'+rms.toFixed(3))}
 r.waveBad=bad.join(' ')||'none';r.genMsTotal=Math.round(SND.stats.genMs);return r}));
// 戦闘：両軍を近づけて実時間で戦わせる
await pg.evaluate(()=>{formation(false);formPicks=[0,3,4,5];start(false,formPicks.slice());hide();paused=false;mode='command';
 const mine=units.filter(u=>u.team===0),foe=units.filter(u=>u.team===1);mine.forEach((u,k)=>{u.x=820+k*25;u.y=520+k*15});foe.forEach((u,k)=>{u.x=1000+k*25;u.y=540+k*15});
 for(const i of[1,2,6,7,8,9]){const u=spawn(i,1,1050,500+i*8);}for(const i of[1,2,6,7,8])spawn(i,0,800,480+i*8);cmdView={x:900,y:520,zoom:1.2}});
await pg.waitForTimeout(9000);
Object.assign(out,await pg.evaluate(()=>({battleTrack:SND.track,played:JSON.stringify(SND.stats.played),maxVoices:SND.stats.maxVoices,dropped:SND.stats.dropped})));
out.weaponKinds=Object.keys(JSON.parse(out.played)).filter(k=>['rifle','rocket','mg','cannon','heavy','artillery','aa','heli','missile','bomb'].includes(k)).length;
out.explosions=/"ex[SML]"/.test(out.played);
// 占領・失陥・収入
Object.assign(out,await pg.evaluate(async()=>{const p=SND.stats.played,c0=p.capture||0,l0=p.lost||0,i0=p.income||0;const nb=bases.find(b=>b.team<0)||bases.find(b=>b.type==='都市');const was=nb.team;nb.team=0;await new Promise(r=>setTimeout(r,200));nb.team=1;await new Promise(r=>setTimeout(r,200));
 elapsed=Math.ceil((elapsed+.5)/cfg.interval)*cfg.interval+.01;await new Promise(r=>setTimeout(r,200));nb.team=was;
 return{captureSnd:(p.capture||0)>c0,lostSnd:(p.lost||0)>l0,incomeSnd:(p.income||0)>i0}}));
// 負荷：SND.frame の時間（ユニット多数）
out.frameMs=await pg.evaluate(()=>{for(let k=0;k<20;k++)spawn(k%10,k%2,600+k*20,400);const t0=performance.now();for(let k=0;k<600;k++)SND.frame(1/60);return +((performance.now()-t0)/600).toFixed(4)});
// 音量・消音
Object.assign(out,await pg.evaluate(async()=>{settings();const labels=[...panel.querySelectorAll('label')].map(l=>l.textContent);const r={settingsHasSound:['音量（全体）','BGM','効果音','消音'].every(n=>labels.some(l=>l.includes(n)))};
 cfg.mute=true;await new Promise(res=>setTimeout(res,400));r.mutedMaster=SND.gains[0]<.01;cfg.mute=false;cfg.bgm=0;await new Promise(res=>setTimeout(res,600));r.bgmZero=SND.gains[1]<.01;cfg.bgm=60;cfg.sfx=80;cfg.volume=70;await new Promise(res=>setTimeout(res,600));r.restored=SND.gains.every(g=>g>.05);hide();return r}));
await pg.keyboard.press('m');out.mKeyMutes=await pg.evaluate(()=>cfg.mute===true);await pg.keyboard.press('m');out.mKeyUnmutes=await pg.evaluate(()=>cfg.mute===false);
// ボタンのクリック音
out.clickSnd=await pg.evaluate(async()=>{const c0=SND.stats.played.click||0;menu();panel.querySelector('button').click();await new Promise(r=>setTimeout(r,50));return (SND.stats.played.click||0)>c0});
// 勝敗のBGM
await pg.evaluate(()=>{start(false,[0]);hide();end(true)});await pg.waitForTimeout(800);out.victoryTrack=await pg.evaluate(()=>SND.track);
await pg.evaluate(()=>menu());await pg.waitForTimeout(800);out.backToMenu=await pg.evaluate(()=>SND.track);
out.errors=errs.join(' | ')||'none';
console.log(JSON.stringify(out,null,1));await b.close()})();
