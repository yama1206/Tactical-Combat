// 効果音とBGMのファイル: node tests/sound-files.test.js（SHOT=出力先 で画像保存）
// 全ファイルの読み込み・頭の無音・つなぎ目、場面ごとの曲、勝敗の曲が1回で終わること、使うメモリ、読めないときの合成音、「音楽：PeriTune」とクレジットの表示（PC・スマホ縦横）
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),types={html:'text/html',js:'application/javascript',css:'text/css',mp3:'audio/mpeg',png:'image/png',webp:'image/webp'};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const bad=[],ck=(k,v,x='')=>{console.log(v?'ok':'NG',k,x);if(!v)bad.push(k)};
const open=async(viewport,noAudio)=>{const pg=await b.newPage({viewport});pg.on('pageerror',e=>bad.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()==='warning'&&/SND/.test(m.text()))bad.push(m.text())});
 await pg.route('http://game.test/**',r=>{const u=new URL(r.request().url()),f=path.join(root,decodeURIComponent(u.pathname));if(!fs.existsSync(f)||noAudio&&f.endsWith('.mp3'))return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:types[f.split('.').pop()]||'application/octet-stream'})});
 await pg.goto('http://game.test/index.html');await pg.waitForFunction(()=>typeof SND!=='undefined');await pg.mouse.click(3,3);await pg.evaluate(()=>{cfg.mute=false;cfg.bgm=60;cfg.sfx=80;localStorage.tcCampaign=24});return pg};
const until=(pg,name)=>pg.waitForFunction(n=>SND.track===n&&SND.fromFile,name,{timeout:15000}).then(()=>true,()=>false);
const pg=await open({width:1280,height:720});
ck('タイトルの曲',await until(pg,'menu'));
// 効果音：全種類がファイルから鳴る・撃った瞬間に鳴る（頭の無音は飛ばす）
const se=await pg.evaluate(()=>Object.keys(SND._gen).map(n=>{const x=SND._buf(n);if(!x)return n+':none';const d=x.getChannelData(0);let pk=0,k=0;for(const v of d)pk=Math.max(pk,Math.abs(v));while(Math.abs(d[k])<.02)k++;const lead=x._lead??(['lockScan','lockReady'].includes(n)?0:-9),wait=k/x.sampleRate-lead;return lead>=0&&wait<.003&&pk>.5&&pk<1.2?null:n+':'+pk.toFixed(2)+'/'+wait}).filter(Boolean));
ck('既存の効果音ファイルとロック電子音',!se.length,se.join(' '));
// 曲：1周の長さの後ろと頭がつながっているか（loopStart と loopEnd の前後が同じ波形）
const list=[...fs.readFileSync(root+'/audio.js','utf8').matchAll(/'(bgm_\w+\.mp3)':\[([\d.]+)/g)].map(m=>[m[1],+m[2]]);
const seam=[];for(const[f,len]of list){const r=await pg.evaluate(async([f,len])=>{const ac=new OfflineAudioContext(2,1,32000),x=await ac.decodeAudioData(await(await fetch('assets/audio/'+f)).arrayBuffer());if(!len)return x.duration;
  const d=x.getChannelData(0),a=Math.round(.25*32000),e=Math.round((.25+len)*32000),w=1600;let best=0;for(let lag=-2;lag<=2;lag++){let sab=0,saa=0,sbb=0;for(let k=-w;k<w;k++){const p=d[a+k],q=d[e+k+lag]||0;sab+=p*q;saa+=p*p;sbb+=q*q}best=Math.max(best,saa+sbb<1e-3?1:sab/Math.sqrt(saa*sbb))}return best},[f,len]);seam.push([f,+r.toFixed(3)]);if(len?r<.9:!(r>4&&r<12))bad.push('つなぎ目 '+f)}
ck('曲 '+list.length+'本のつなぎ目',list.length===20&&!bad.length,JSON.stringify(seam));
// 場面ごとの曲
await pg.evaluate(()=>campMenu());for(const[i,c]of[[0,1],[4,2],[8,3],[12,4],[16,5],[20,6]]){await pg.evaluate(i=>campSelect(i),i);ck('第'+c+'章',await until(pg,'ch'+c))}
for(const id of['victor','klaus','allen','frederica','veronica','alicia','vargas','nekketsu']){await pg.evaluate(id=>{campMenu();menu();cfg.shogun=id;start(false,[0]);money=[1e6,1e6];window.cpuBuy=()=>{}},id);ck(id,await until(pg,'th_'+id));
 await pg.evaluate(()=>{shog[0].g=10;sgUse(0)});ck(id+' 特殊作戦',await until(pg,'sk_'+id))}
await pg.waitForTimeout(4000);ck('曲のメモリが上限内',await pg.evaluate(()=>SND.bgmBytes)<=100e6,await pg.evaluate(()=>Math.round(SND.bgmBytes/1e6)+'MB'));
await pg.evaluate(()=>{campMenu();campSelect(0);campBrief(0);formPicks=[0];campStart();window.cpuBuy=()=>{}});await pg.waitForTimeout(500);await pg.evaluate(()=>campEnd(true));
ck('勝利の曲',await until(pg,'victory'));ck('勝利の曲は1回で終わり章の曲へ',await until(pg,'ch1'));
// 読めないとき：合成音で代わりに鳴る。前の検査用ページは閉じ、音声コンテキストを解放する。
await pg.close();
const p2=await open({width:800,height:600},true);await p2.waitForFunction(()=>SND.track==='menu'&&!SND.fromFile&&SND.stats.bgmNotes>0&&SND._buf('cannon'),null,{timeout:10000}).catch(()=>{});
const fallback=await p2.evaluate(()=>({track:SND.track,file:SND.fromFile,notes:SND.stats.bgmNotes,state:SND.state,play:SND.play('cannon')}));ck('読めないときは合成音',fallback.track==='menu'&&!fallback.file&&fallback.notes>0&&fallback.play,JSON.stringify(fallback));
await p2.evaluate(()=>{cfg.shogun='gouka';start(false,[0])});await p2.waitForTimeout(1500);ck('自作曲も読めないとき',await p2.evaluate(()=>SND.track==='battle'));await p2.close();
// 表示
for(const[w,h]of[[1280,720],[390,844],[844,390]]){const q=await open({width:w,height:h});const over=()=>q.evaluate(()=>{const p=document.querySelector('#panel>div');return p.scrollWidth<=p.clientWidth+1&&[...p.querySelectorAll('.musicBy,.musicBy *,.songList li>*')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.height>0})});
 await q.evaluate(()=>menu());ck(w+'×'+h+' タイトルに表示',await q.evaluate(()=>panel.innerText.includes('音楽：PeriTune'))&&await over());
 if(process.env.SHOT){await q.evaluate(()=>document.querySelector('.musicBy').scrollIntoView({block:'end'}));await q.screenshot({path:`${process.env.SHOT}/title-${w}.png`})}
 await q.evaluate(()=>settings());ck(w+'×'+h+' 設定に表示',await q.evaluate(()=>panel.innerText.includes('音楽：PeriTune'))&&await over());
 await q.evaluate(()=>document.querySelector('.musicBy button').click());ck(w+'×'+h+' クレジット',await q.evaluate(()=>document.querySelectorAll('.songList li').length===20&&[...document.querySelectorAll('.songList a')].every(a=>/^https:\/\/peritune\.com\/blog\/20/.test(a.href)&&a.getBoundingClientRect().height>=44))&&await over());
 if(process.env.SHOT)await q.screenshot({path:`${process.env.SHOT}/credits-${w}.png`});await q.close()}
console.log(bad.length?'FAIL '+bad.join(' | '):'PASS');await b.close();process.exit(bad.length?1:0)})();
