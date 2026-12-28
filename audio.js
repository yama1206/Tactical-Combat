'use strict';
/* =====================================================================
   サウンド（効果音・BGM）  audio.js
   - 効果音は OpenGameArt の CC0 素材、BGM は PeriTune の曲（CC BY 4.0）と、りょうさん作の将軍5人の曲。出どころは assets/audio/SOURCES.md
     （「音楽：PeriTune」の表示と設定の「音のクレジット」は消さない。2026年3月以降の PeriTune の曲は規約が違うので、足す前に確かめる）
   - 戦闘機の捕捉・ロック完了は短いオリジナル電子音を合成し、操作中の本人にだけ鳴らす
   - 音声ファイルが読めないとき（通信の失敗・file:// で開いたとき）だけ、Web Audio API の合成音とオリジナル曲で代わりに鳴らす
   - ゲーム本体には手を入れず、毎フレーム SND.frame(dt) で状態を見て鳴らす：
       射撃 = ユニットの攻撃待ち時間 cd が増えた瞬間 / 爆発 = effects に新しい爆発（自軍が大物を倒したら exXL） / 占領 = 拠点の持ち主の変化 / 警報 = 自軍拠点が占領されそうな間（capAlarms） / 収入 = 収入間隔の区切り
     オンラインのゲスト側でもスナップショットから同じ判定で鳴る（霧で見えない敵の音は鳴らない）
   - 同時発音数の上限・同種の連打まとめ・画面外の減衰で、スマホでも重くならないようにしている
   - 音量：cfg.volume（全体）/ cfg.bgm / cfg.sfx / cfg.mute（設定画面）
   - 最初のクリック・タップ・キー入力で音が出るようになる（ブラウザの自動再生制限。iOS Safari も同じ）
   - 音の差し替え：素材を tools/build-audio.py で加工して assets/audio/ に置き、下の FILES と SONGS（1周の秒数）を直す
   ===================================================================== */
const SND=(()=>{
 // 名前:ファイル名（assets/audio/）。se_*=効果音、bgm_*=PeriTune の曲
 // ショーグンの曲：th_*=試合中のテーマ曲、sk_*=特殊作戦中の曲（shogun_*.mp3 は producer-wars から流用・りょうさん作）
 const FILES={sk_nekketsu:'shogun_nekketsu.mp3',sk_binwan:'shogun_binwan.mp3',sk_sewayaki:'shogun_sewayaki.mp3',sk_gouka:'shogun_gouka.mp3',sk_yarikuri:'shogun_yarikuri.mp3',
  th_nekketsu:'shogun_nekketsu_theme.mp3',th_binwan:'shogun_binwan_theme.mp3',th_sewayaki:'shogun_sewayaki_theme.mp3',th_gouka:'shogun_gouka_theme.mp3',th_yarikuri:'shogun_yarikuri_theme.mp3',
  menu:'bgm_menu.mp3',battle:'bgm_battle.mp3',victory:'bgm_victory.mp3',defeat:'bgm_defeat.mp3',ch1:'bgm_ch1.mp3',ch2:'bgm_ch2.mp3',ch3:'bgm_ch3.mp3',ch4:'bgm_ch4.mp3',ch5:'bgm_ch5.mp3',ch6:'bgm_ch6.mp3',
  sk_victor:'bgm_sk_heavy.mp3',sk_klaus:'bgm_sk_heavy.mp3',sk_vargas:'bgm_sk_heavy.mp3',sk_allen:'bgm_sk_speed.mp3',sk_veronica:'bgm_sk_speed.mp3',sk_frederica:'bgm_sk_elegant.mp3',sk_alicia:'bgm_sk_elegant.mp3'};
 for(const id of['victor','klaus','allen','frederica','veronica','alicia','vargas'])FILES['th_'+id]='bgm_th_'+id+'.mp3';
 const SE=['rifle','mg','aa','rocket','heli','missile','cannon','heavy','artillery','bomb','exS','exM','exL','exXL','click','move','capture','lost','alarm','event','income','ready'];
 for(const n of SE)FILES[n]='se_'+n+'.mp3';
 // PeriTune の曲：ファイル:[1周の秒数（0=くり返さない）, 曲名, 配布ページ, 使う場面]。ファイルは1周の前後に LOOP_PAD 秒ずつ余分がある
 const LOOP_PAD=.25,PT='https://peritune.com/blog/';
 const SONGS={
  'bgm_menu.mp3':[67.5,'Strategy4',PT+'2017/01/08/strategy4/','タイトル・編成・設定'],
  'bgm_battle.mp3':[84.507,'Strategy3',PT+'2016/07/28/strategy3/','将軍の曲がない戦闘'],
  'bgm_victory.mp3':[0,'Win&Lose1-3（Win1）',PT+'2016/11/12/winlose1-3/','勝利'],
  'bgm_defeat.mp3':[0,'Win&Lose1-3（Lose1）',PT+'2016/11/12/winlose1-3/','敗北'],
  'bgm_ch1.mp3':[109.44,'Strategy2',PT+'2016/02/16/strategy2/','第1章 開戦'],
  'bgm_ch2.mp3':[86.7097,'Crisis',PT+'2015/09/04/crisis/','第2章 戦火の拡大'],
  'bgm_ch3.mp3':[91.88,'OverWorld_Orchestra',PT+'2021/11/04/overworld_orchestra/','第3章 反撃の狼煙'],
  'bgm_ch4.mp3':[157.3333,'Rapid4',PT+'2018/11/27/rapid4/','第4章 紅翼の空'],
  'bgm_ch5.mp3':[93.8182,'Obsession',PT+'2022/07/01/obsession/','第5章 白薔薇と氷刃'],
  'bgm_ch6.mp3':[117.3333,'EpicBattle2',PT+'2021/05/31/epicbattle2/','第6章 鉄血の戦場'],
  'bgm_th_victor.mp3':[110.36,'Strategy5',PT+'2017/12/30/strategy5/','ヴィクトル'],
  'bgm_th_klaus.mp3':[105.6,'Steam_Fortress',PT+'2020/05/15/steam_fortress/','クラウス'],
  'bgm_th_allen.mp3':[123.4286,'Swift_Strike',PT+'2025/02/16/swift_strike/','アレン'],
  'bgm_th_frederica.mp3':[151.954,'Frozen_Fjord',PT+'2023/12/31/frozen_fjord/','フレデリカ'],
  'bgm_th_veronica.mp3':[119.1241,'Soaring',PT+'2021/01/01/soaring/','ヴェロニカ'],
  'bgm_th_alicia.mp3':[70,'Royal_Baroque',PT+'2019/02/04/royal_baroque/','アリシア'],
  'bgm_th_vargas.mp3':[105,'Breakthrough',PT+'2016/07/03/breakthrough/','バルガス'],
  'bgm_sk_heavy.mp3':[97.3913,'EpicBattle',PT+'2020/08/28/epicbattle/','特殊作戦（ヴィクトル・クラウス・バルガス）'],
  'bgm_sk_speed.mp3':[120,'Rapid5',PT+'2021/03/15/rapid5/','特殊作戦（アレン・ヴェロニカ）'],
  'bgm_sk_elegant.mp3':[82.2857,'Dramatic5',PT+'2020/06/10/dramatic5/','特殊作戦（フレデリカ・アリシア）']};
 const MAX_VOICES=16;
 let ac=null,sr=48000,out,master,sfxBus,bgmBus,bgmFade,noiseBuf=null,unlocked=false,lastTry=0;
 const buf={},fileBuf={},lastAt={},stats={played:{},dropped:0,voices:0,maxVoices:0,bgmNotes:0,genMs:0};
 let voices=0;

 // ---------- 効果音の合成（サンプル単位） ----------
 let rs=12345;const rnd=()=>{rs=(Math.imul(rs,1103515245)+12345)>>>0;return rs/2147483648-1};
 const lpA=fc=>1-Math.exp(-2*Math.PI*fc/sr);
 function make(dur,fn){const n=Math.ceil(dur*sr),d=new Float32Array(n);fn(d,n);let pk=0;for(let k=0;k<n;k++){const v=Math.abs(d[k]);if(v>pk)pk=v}if(pk>0){const s=.9/pk;for(let k=0;k<n;k++)d[k]*=s}
  const fade=Math.min(n,Math.floor(sr*.01));for(let k=0;k<fade;k++)d[n-1-k]*=k/fade;return d}
 // 銃声：高い破裂音＋胴鳴り＋短い残響
 const gun=(dur,crackDecay,bodyCut,bodyDecay,thumpF,thumpAmt,tail)=>make(dur,(d,n)=>{let lp1=0,lp2=0,lp3=0;const a1=lpA(1800),a2=lpA(bodyCut),a3=lpA(600);
  for(let k=0;k<n;k++){const t=k/sr,x=rnd();lp1+=a1*(x-lp1);lp2+=a2*(x-lp2);lp3+=a3*(x-lp3);
   d[k]=Math.tanh(1.6*((x-lp1)*Math.exp(-t*crackDecay)*1.1+lp2*Math.exp(-t*bodyDecay)*2.2+Math.sin(2*Math.PI*thumpF*t*(1-t*2))*Math.exp(-t*40)*thumpAmt+lp3*Math.exp(-t*9)*tail*(t>.02?1:t/.02)))}});
 // 砲声：低い衝撃（周波数が下がる正弦波）＋こもった爆風＋初めの破裂音＋長い余韻
 const cannon=(dur,f0,f1,dropRate,bodyDecay,crack,rumble,drive)=>make(dur,(d,n)=>{let ph=0,lp=0,lpt=0,hp=0;const at=lpA(180);
  for(let k=0;k<n;k++){const t=k/sr,x=rnd(),f=f1+(f0-f1)*Math.exp(-t*dropRate);ph+=2*Math.PI*f/sr;const cut=200+2400*Math.exp(-t*14);lp+=lpA(cut)*(x-lp);lpt+=at*(x-lpt);hp+=lpA(2500)*(x-hp);
   d[k]=Math.tanh(drive*(Math.sin(ph)*Math.exp(-t*bodyDecay)*1.0+lp*Math.exp(-t*bodyDecay*1.2)*2.4+(x-hp)*Math.exp(-t*70)*crack+lpt*rumble*4*Math.exp(-t*2.2)*(1-Math.exp(-t*30))))}});
 // ロケット・ミサイル：発射の破裂音＋上がっていくシュー音
 const whoosh=(dur,c0,c1,q,pop,rise)=>make(dur,(d,n)=>{let lo=0,bp=0,lpP=0;const ap=lpA(900);
  for(let k=0;k<n;k++){const t=k/sr,x=rnd(),fc=c0+(c1-c0)*Math.min(1,t/dur),f=2*Math.sin(Math.PI*Math.min(fc,sr/6)/sr);const hi=x-lo-q*bp;bp+=f*hi;lo+=f*bp;lpP+=ap*(x-lpP);
   const env=Math.min(1,t/rise)*Math.exp(-Math.max(0,t-rise)*3.2);d[k]=Math.tanh(1.4*(bp*env*1.6+lpP*Math.exp(-t*30)*pop*3))}});
 // 爆発：こもったノイズ＋低い衝撃＋パチパチ（大きい爆発のみ）
 const blast=(dur,cut0,decay,low,crackle)=>make(dur,(d,n)=>{let lp=0,lp2=0,ph=0;const a2=lpA(90);
  for(let k=0;k<n;k++){const t=k/sr,x=rnd();lp+=lpA(150+cut0*Math.exp(-t*5))*(x-lp);lp2+=a2*(x-lp2);ph+=2*Math.PI*(32+60*Math.exp(-t*9))/sr;
   const cr=crackle&&rnd()>.9985-.001*Math.exp(-t*3)?rnd()*crackle*Math.exp(-t*2.5):0;
   d[k]=Math.tanh(1.8*(lp*2.6*Math.exp(-t*decay)*(1-Math.exp(-t*400))+Math.sin(ph)*low*Math.exp(-t*decay*.8)+lp2*5*Math.exp(-t*decay*.6)+cr))}});
 const tone=(dur,notes,shape,decay,vol=1)=>make(dur,(d,n)=>{for(const[t0,f,len]of notes){const s0=Math.floor(t0*sr),s1=Math.min(n,s0+Math.floor((len||dur)*sr));for(let k=s0;k<s1;k++){const t=(k-s0)/sr,p=2*Math.PI*f*t,e=Math.min(1,t/.004)*Math.exp(-t*decay);
  d[k]+=vol*e*(shape==='bell'?Math.sin(p)+.35*Math.sin(2*p)+.12*Math.sin(3.01*p):shape==='sq'?Math.tanh(3*Math.sin(p))*.6:Math.sin(p))}}});
 const GEN={
  rifle:()=>gun(.22,55,900,28,160,.5,.25),          // 歩兵
  mg:()=>gun(.18,60,700,32,120,.7,.2),              // 偵察車の機関銃
  aa:()=>gun(.26,45,1200,20,230,.9,.3),             // 対空機関砲
  rocket:()=>whoosh(.75,500,2600,.6,1,.06),         // 対戦車ロケット
  heli:()=>whoosh(.5,700,2200,.7,.8,.04),           // ヘリのロケット
  missile:()=>whoosh(1.0,900,3400,.5,.6,.1),        // 戦闘機のミサイル
  cannon:()=>cannon(1.0,120,40,9,5.5,.7,.25,1.6),   // 軽戦車
  heavy:()=>cannon(1.4,95,30,7,4,.8,.4,2.0),        // 重戦車
  artillery:()=>cannon(1.8,80,26,6,3.2,.9,.6,2.2),  // 自走砲
  bomb:()=>make(.7,(d,n)=>{let ph=0;for(let k=0;k<n;k++){const t=k/sr,f=1500-900*t/.7+12*Math.sin(t*40);ph+=2*Math.PI*f/sr;d[k]=Math.sin(ph)*Math.min(1,t/.25)*.6+rnd()*.05*Math.min(1,t/.3)}}), // 爆弾の落下音
  exS:()=>blast(.6,1600,7,.6,0),                    // 歩兵の撃破
  exM:()=>blast(1.1,2200,4.5,.9,.5),                // 曲射・範囲の着弾
  exL:()=>blast(1.8,2600,3,1.2,1),                  // 車両・航空機の撃破、爆撃
  // 大物を倒した音：重い衝撃＋長く響く爆風＋金属がきしむ余韻
  exXL:()=>{const a=cannon(2.8,105,24,5,1.9,1,.8,2.2),z=blast(2.8,3000,2,1.5,1.4);return make(2.8,(d,n)=>{for(let k=0;k<n;k++){const t=k/sr;d[k]=Math.tanh(1.3*(a[k]+z[k]*.8+(Math.sin(2*Math.PI*187*t)+.6*Math.sin(2*Math.PI*293*t))*.12*Math.exp(-t*3)*(1-Math.exp(-t*60))))}})},
  click:()=>tone(.07,[[0,1250,.07]],'sin',60),
  move:()=>tone(.04,[[0,880,.04]],'sin',90),
  capture:()=>tone(.9,[[0,1046.5],[.09,1318.5],[.18,1568],[.3,2093]],'bell',5),
  lost:()=>tone(.9,[[0,392,.42],[.45,311,.45]],'sq',2.5),
  alarm:()=>tone(.72,[[0,932,.17],[.18,698,.17],[.36,932,.17],[.54,698,.17]],'sq',3), // 拠点が占領されそう（高低2音のサイレン）
  event:()=>tone(1,[[0,659.3,.16],[.16,880,.16],[.32,1174.7,.5]],'sq',3), // 試合中のイベントの予告
  income:()=>tone(.4,[[0,987.8,.12],[.08,1318.5]],'bell',9),
  lockScan:()=>tone(.055,[[0,850,.055]],'sin',24), // 照準の捕捉中：短い電子音（オリジナル）
  lockReady:()=>tone(.24,[[0,1600,.09],[.12,1600,.1]],'sin',7), // ロック完了：高い二連音
  ready:()=>tone(.3,[[0,784,.1],[.1,1175]],'bell',12)
 };
 const VOL={lockScan:.18,lockReady:.3,rifle:.32,mg:.3,aa:.36,rocket:.5,heli:.42,missile:.45,cannon:.72,heavy:.9,artillery:.9,bomb:.35,exS:.45,exM:.75,exL:.95,exXL:1.15,click:.22,move:.12,capture:.5,lost:.45,alarm:.55,event:.4,income:.32,ready:.35};
 // 音声ファイルの大きさ合わせ（VOL は合成音に合わせた値なので、同じくらいに聞こえるように掛ける）
 const FILE_GAIN={aa:1.9,alarm:2,artillery:1.5,bomb:2.2,cannon:1.7,capture:.8,click:2.5,event:1.5,exL:1.8,exM:1.3,exS:1.5,exXL:1.4,heavy:1.6,income:.9,lost:1.6,mg:1.5,missile:1.2,move:2.2,ready:.8,rifle:1.2};
 const PRIO={lockScan:3,lockReady:3,cannon:2,heavy:2,artillery:2,exM:2,exL:3,exXL:4,exS:1,capture:3,lost:3,alarm:3,event:3,income:3,click:3,move:3,ready:3,bomb:1};
 const GAP={lockScan:.12,lockReady:.2,rifle:.035,mg:.035,aa:.04,move:.02};
 // 兵種ごとの発射音（T の並び：歩兵,対戦車歩兵,偵察車,軽戦車,重戦車,自走砲,対空車両,戦闘ヘリ,戦闘機,爆撃機）
 const WEAPON=['rifle','rocket','mg','cannon','heavy','artillery','aa','heli','missile','bomb','mg','cannon','heavy','missile','rifle','rifle','rifle','aa','missile','ready'];
 function getBuf(name){if(fileBuf[name])return fileBuf[name];if(FILES[name]&&ac&&want(name)==='loading')return null;if(buf[name])return buf[name];if(!GEN[name]||!ac)return null;const t0=performance.now();const d=GEN[name]();const b=ac.createBuffer(1,d.length,sr);b.copyToChannel?b.copyToChannel(d,0):b.getChannelData(0).set(d);buf[name]=b;stats.genMs+=performance.now()-t0;return b}

 // ---------- 初期化・解除（最初の操作で） ----------
 function init(){if(ac)return true;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  try{ac=new AC({latencyHint:'interactive'})}catch{try{ac=new AC()}catch{return false}}sr=ac.sampleRate;
  out=ac.createDynamicsCompressor();out.threshold.value=-14;out.knee.value=10;out.ratio.value=4;out.attack.value=.003;out.release.value=.2;out.connect(ac.destination);
  master=ac.createGain();master.connect(out);sfxBus=ac.createGain();sfxBus.connect(master);bgmBus=ac.createGain();bgmBus.connect(master);bgmFade=ac.createGain();bgmFade.connect(bgmBus);
  noiseBuf=ac.createBuffer(1,sr,sr);{const d=noiseBuf.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=rnd()}
  applyVol(true);
  // file:// では音声ファイルを読めないので、合成音を少しずつ用意して（1フレームに1種類）初回の射撃で引っかからないようにする
  if(location.protocol==='file:'){const names=Object.keys(GEN);let k=0;const step=()=>{if(k<names.length){getBuf(names[k++]);setTimeout(step,16)}};setTimeout(step,30)}
  loadFiles();
  setInterval(sched,50);
  return true}
 function unlock(){const now=performance.now();if(!ac&&!init())return;if(ac.state!=='running'&&now-lastTry>200){lastTry=now;
   try{const s=ac.createBufferSource();s.buffer=ac.createBuffer(1,1,sr);s.connect(ac.destination);s.start(0)}catch{}// iOS Safari 向け：操作中に無音を鳴らして解除
   try{const p=ac.resume();if(p&&p.catch)p.catch(()=>{})}catch{}}
  if(ac.state==='running')unlocked=true}
 for(const ev of['pointerdown','touchend','keydown','mousedown'])addEventListener(ev,unlock,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(!ac)return;try{if(document.hidden)ac.suspend();else if(unlocked)ac.resume()}catch{}});
 // ---------- 音声ファイルの読み込み ----------
 // want(名前)：なければ読み込みを始め、'ok'（使える）・'loading'・'fail'（合成音で代わりに鳴らす）を返す。失敗したら20秒後からやり直せる
 // 曲は広げると1曲40MBほどになるので、使うときに読み、合計 BGM_MEM を超えたら長く使っていない曲から捨てる（iPhone のメモリ対策）
 const loadSt={},failAt={},usedAt={},BGM_MEM=100e6;
 function want(name){if(!FILES[name]||location.protocol==='file:')return'fail';usedAt[name]=performance.now();const st=loadSt[name];
  if(st==='ok'||st==='loading'||st==='fail'&&performance.now()-failAt[name]<2e4)return st;loadSt[name]='loading';load(name);return'loading'}
 async function load(name){try{const r=await fetch('assets/audio/'+FILES[name]+'?v='+(typeof VERSION!=='undefined'?VERSION:''));if(!r.ok)throw 0;const b=await ac.decodeAudioData(await r.arrayBuffer());
   // 効果音：mp3 の頭に入る無音を飛ばして、撃った瞬間に鳴らす
   if(GEN[name]){const d=b.getChannelData(0);let k=0;while(k<d.length&&Math.abs(d[k])<.02)k++;b._lead=k<d.length?Math.max(0,k/b.sampleRate-.001):0}
   fileBuf[name]=b;loadSt[name]='ok';if(!GEN[name])trimBgm()}catch{loadSt[name]='fail';failAt[name]=performance.now()}}
 function trimBgm(){const size=n=>fileBuf[n].length*fileBuf[n].numberOfChannels*4,L=Object.keys(fileBuf).filter(n=>!GEN[n]).sort((a,b)=>usedAt[a]-usedAt[b]);let sum=L.reduce((a,n)=>a+size(n),0);
  for(const n of L){if(sum<=BGM_MEM)break;if(n===curName||n===pendingName||performance.now()-usedAt[n]<2000)continue;sum-=size(n);delete fileBuf[n];delete loadSt[n]}}
 function loadFiles(){for(const n of SE)want(n)}

 // ---------- 音量 ----------
 let volKey='';
 function applyVol(force){if(!ac)return;const C=typeof cfg!=='undefined'?cfg:{},m=C.mute?0:(C.volume??50)/100,b=(C.bgm??60)/100,s=(C.sfx??80)/100,duck=typeof running!=='undefined'&&running&&typeof paused!=='undefined'&&paused&&!(typeof net!=='undefined'&&net.role)?.45:1;
  const key=m+','+b+','+s+','+duck;if(key===volKey&&!force)return;volKey=key;const t=ac.currentTime;
  master.gain.setTargetAtTime(m*m*1.2,t,.03);bgmBus.gain.setTargetAtTime(b*b*.5*duck,t,.08);sfxBus.gain.setTargetAtTime(s*s,t,.03)}

 // ---------- 効果音の再生（画面位置で左右・距離減衰） ----------
 function play(name,o={}){if(!ac||ac.state!=='running')return false;const C=typeof cfg!=='undefined'?cfg:{};if(C.mute||!(C.sfx??80)||!(C.volume??50))return false;
  const now=ac.currentTime;if(GAP[name]&&now-(lastAt[name]||-1)<GAP[name])return false;
  let g=(o.vol??1)*(VOL[name]||.5),pan=0;
  if(o.x!=null){const sp=spatial(o.x,o.y);if(!sp)return false;g*=sp[0];pan=sp[1]}
  if(g<.015)return false;
  const pr=PRIO[name]||0;if(voices>=MAX_VOICES&&pr<2||voices>=MAX_VOICES+6){stats.dropped++;return false}
  const b=getBuf(name);if(!b)return false;lastAt[name]=now;
  try{const s=ac.createBufferSource();s.buffer=b;s.playbackRate.value=(o.rate||1)*(1+(Math.random()-.5)*.08);const gn=ac.createGain();gn.gain.value=g*(fileBuf[name]&&FILE_GAIN[name]||1);s.connect(gn);
   let node=gn;if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;gn.connect(p);node=p}node.connect(sfxBus);
   voices++;stats.voices=voices;if(voices>stats.maxVoices)stats.maxVoices=voices;s.onended=()=>{voices--;stats.voices=voices;try{node.disconnect()}catch{}};s.start(now,b._lead||0)}catch{return false}
  stats.played[name]=(stats.played[name]||0)+1;return true}
 // 画面中央からの位置：画面内は少しだけ減衰、画面外は離れるほど小さく（遠すぎると鳴らさない）。左右に振り分け
 function spatial(x,y){if(typeof cam==='undefined'||typeof c==='undefined')return[1,0];const w=c.clientWidth||800,h=c.clientHeight||600,tl=typeof tiltOf==='function'?tiltOf():1;
  const sx=(x-cam.x)*cam.z+w/2,sy=(y-cam.y)*cam.z*tl+h/2,ox=Math.max(0,-sx,sx-w),oy=Math.max(0,-sy,sy-h),o=Math.hypot(ox,oy)/Math.max(w,h);if(o>1.3)return null;
  const cx=(sx-w/2)/(w/2),cy=(sy-h/2)/(h/2),inner=1-.25*Math.min(1,Math.hypot(cx,cy)/1.4);
  return[inner/((1+o*3.5)*(1+o*3.5))*(.7+.3*Math.min(1,cam.z)),clamp01(cx)*.65]}
 const clamp01=v=>Math.max(-1,Math.min(1,v));

 // ---------- ゲーム状態の監視（毎フレーム） ----------
 const fxSeen=new Map();let evWas='',baseT=null,alarmT=0,alarmOn=new Set(),incomeN=-1,wasRunning=false,padTry=0,focusEl=null,fxClock=0;
 function watch(dt){
  if(!running){wasRunning=false;baseT=null;return}
  const fresh=!wasRunning;wasRunning=true;fxClock+=dt;
  // 射撃：攻撃待ち時間 cd が増えた＝撃った（ホスト・ソロは update 内、ゲストはスナップショットで更新）
  for(const u of units){const cd=u.cd,p=u._sndCd;u._sndCd=cd;if(p==null||fresh||!(cd>p+.05))continue;
   if(u.team!==0&&typeof seen==='function'&&!seen(u))continue;const me=u===selected&&mode==='direct';
   play(WEAPON[u.i]||'rifle',me?{vol:1.05}:{x:u.x,y:u.y,vol:u.team===0?.9:.8})}
  // 爆発：effects に新しく現れた爆発（発射炎は除く）。ゲストは毎回作り直されるので位置と長さで重複を判定
  for(const e of effects){if(e.flash||e.t>.25)continue;const key=Math.round(e.x)+','+Math.round(e.y)+','+e.dur;const old=fxClock-(fxSeen.get(key)??-1e9)<1.5;fxSeen.set(key,fxClock);if(old)continue;if(fresh)continue;
   const name=typeof myBig==='function'&&myBig(e)?'exXL':e.dur>=.55?(e.r>25?'exL':'exS'):(e.r>45?'exL':'exM');play(name,{x:e.x,y:e.y})}
  if(fxSeen.size>40)for(const[k,t]of fxSeen)if(fxClock-t>1.5)fxSeen.delete(k);
  // 占領：拠点の持ち主の変化
  if(!baseT||fresh||baseT.length!==bases.length)baseT=bases.map(b=>b.team);
  else bases.forEach((b,k)=>{if(b.team!==baseT[k]){if(b.team===0)play('capture');else if(baseT[k]===0)play('lost');baseT[k]=b.team}});
  // 警報：占領され始めたら鳴らし、続いている間は3.5秒ごと（司令部・残りわずかは2秒ごと）。司令部は少し高い音
  if(typeof capAlarms==='function'&&!(paused&&!net.role)&&!(typeof stopped==='function'&&stopped())){const L=capAlarms();alarmT-=dt;const add=L.some(b=>!alarmOn.has(b));if(L.length&&(alarmT<=0||add&&alarmT<2.8)){const hq=L[0].type==='司令部';play('alarm',{rate:hq?1.2:1});alarmT=hq||L.some(b=>b.p>=14)?2:3.5}alarmOn=new Set(L);if(!L.length)alarmT=Math.min(alarmT,1)}
  // イベント：予告が出たときと始まったとき（始まったときは少し高い音）
  if(typeof ev!=='undefined'){const k=ev?ev.k+(ev.on?1:0):'';if(k!==evWas){evWas=k;if(k&&!fresh)play('event',{rate:ev.on?1.25:1})}}
  // 収入：収入間隔の区切り
  const n=Math.floor(elapsed/Math.max(1,cfg.interval||60));if(fresh||incomeN<0||n<incomeN)incomeN=n;else if(n>incomeN){incomeN=n;play('income')}}
 // 操作中の戦闘機だけに通知。消音中も状態を追い、過去の完了音を鳴らさない。
 let lockKey='',lockDone=false,lockWait=0;
 function watchFighterLock(dt){const s=typeof fighterLock!=='undefined'?fighterLock:null;if(!s||s.target==null||!running||paused||mode!=='direct'||!selected||!manualLock(selected.i)||s.owner!==selected.id||typeof stopped==='function'&&stopped()){lockKey='';lockDone=false;lockWait=0;return}const key=s.rev+':'+s.owner+':'+s.target;if(key!==lockKey){lockKey=key;lockDone=false;lockWait=0}if(s.ready){if(!lockDone)play('lockReady');lockDone=true;return}lockDone=false;if((lockWait-=dt)<=0){play('lockScan');lockWait=.18}}
 // パッドでのフォーカス移動音
 function watchFocus(){const f=typeof padF!=='undefined'?padF:null;if(f!==focusEl){if(f)play('move');focusEl=f}}
 // クリック音（ボタン・選択肢。パッドの×決定も click として届く）
 addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('button,select,input[type=checkbox]');if(t&&!t.disabled)play('click')},true);

 // ---------- 予備のBGM（オリジナル・その場で演奏。曲のファイルが読めないときだけ） ----------
 // 音名→周波数
 const hz=m=>440*Math.pow(2,(m-69)/12);
 function note(type,m,t,dur,vol,o={}){const os=ac.createOscillator(),g=ac.createGain();os.type=type;os.frequency.value=hz(m);if(o.det)os.detune.value=o.det;let n=os;
  if(o.cut){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=o.cut;f.Q.value=o.q||.7;if(o.cutEnv){f.frequency.setValueAtTime(o.cut,t);f.frequency.exponentialRampToValueAtTime(o.cutEnv,t+Math.max(.02,dur*.8))}os.connect(f);n=f}
  const a=o.a||.005,r=o.r||.06;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+a);g.gain.setValueAtTime(vol,t+Math.max(a,dur-r));g.gain.linearRampToValueAtTime(0,t+dur);
  n.connect(g);g.connect(bgmFade);os.start(t);os.stop(t+dur+.02);os.onended=()=>{try{g.disconnect()}catch{}};stats.bgmNotes++}
 function noise(t,dur,vol,type,freq,q=1){const s=ac.createBufferSource();s.buffer=noiseBuf;const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=ac.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(bgmFade);s.start(t,Math.random()*.5);s.stop(t+dur+.02);s.onended=()=>{try{g.disconnect()}catch{}};stats.bgmNotes++}
 function kick(t,v=.9){const os=ac.createOscillator(),g=ac.createGain();os.frequency.setValueAtTime(130,t);os.frequency.exponentialRampToValueAtTime(42,t+.12);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);os.connect(g);g.connect(bgmFade);os.start(t);os.stop(t+.34);os.onended=()=>{try{g.disconnect()}catch{}};stats.bgmNotes++}
 const snare=(t,v=.5)=>{noise(t,.16,v,'bandpass',1900,.8);note('triangle',55,t,.07,v*.5)};
 const hat=(t,v=.18,open)=>noise(t,open?.16:.04,v,'highpass',7500);
 // コード：[ベースの音, パッドの和音]（MIDI番号）
 const CH={Em:[40,[55,59,64,67]],C:[36,[55,60,64,67]],D:[38,[57,62,66,69]],B:[35,[54,59,63,66]],Am:[45,[57,60,64,69]],G:[43,[55,59,62,67]],
  Dm:[38,[57,60,65,69]],Bb:[34,[58,62,65,70]],F:[41,[57,60,65,69]],Csus:[36,[55,60,65,67]],Gm:[43,[55,58,62,67]],A:[45,[57,61,64,69]]};
 // 戦闘：Eマイナー 132BPM 8小節ループ。前半はリズムとアルペジオ、後半に主旋律
 const BATTLE_LEAD=[ // [16分の位置, 音, 長さ(16分)]  小節5〜8
  [0,76,3],[3,79,3],[6,81,2],[8,83,6],[14,81,2], [16,79,3],[19,78,3],[22,74,2],[24,76,8],
  [32,72,3],[35,74,3],[38,76,2],[40,79,4],[44,78,2],[46,76,2], [48,75,3],[51,78,3],[54,83,2],[56,81,4],[60,78,4]];
 const LEAD_AT=new Map(BATTLE_LEAD.map(x=>[x[0],x]));
 const ARP=[0,2,1,2,3,2,1,2,0,2,1,3,2,1,2,1];
 const TRACKS={
  battle:{bpm:132,bars:8,prog:['Em','C','D','B','Em','C','Am','B'],step(s,t,sp){const bar=s>>4,i=s&15,[bs,pd]=CH[this.prog[bar]];
    if(i===0)for(const m of pd)note('sawtooth',m,t,sp*16,.035,{cut:1100,a:.25,r:.4,det:(m%3-1)*9});
    if(i%4===0||i===10)kick(t,i===0?.95:.75);if(i===4||i===12)snare(t,.42);if(bar===7&&i>=12)snare(t,.18+.06*(i-12));hat(t,i%2?.08:.15,i===14);
    if(i%2===0||i===7||i===15)note('sawtooth',bs+(i===6||i===14?12:0),t,sp*(i%2?1:1.7),.2,{cut:520,cutEnv:240,q:4,r:.03});
    if(bar<4||bar===7)note('square',pd[ARP[i]%4]+(ARP[i]===3?12:12),t,sp*.9,.035,{cut:2400,r:.03});
    if(bar>=4){const L=LEAD_AT.get(s-64);if(L){note('sawtooth',L[1],t,sp*L[2],.075,{cut:2600,a:.02,r:.08,det:-6});note('square',L[1]-12,t,sp*L[2],.03,{cut:1500,a:.02,r:.08})}}}},
  menu:{bpm:84,bars:8,prog:['Dm','Bb','F','Csus','Dm','Gm','Bb','A'],step(s,t,sp){const bar=s>>4,i=s&15,[bs,pd]=CH[this.prog[bar]];
    if(i===0)for(const m of pd)note('triangle',m,t,sp*16,.05,{a:.6,r:.8});if(i===0)note('sawtooth',m0(pd),t,sp*16,.018,{cut:700,a:.8,r:.8,det:7});
    if(i===0||i===8)note('triangle',bs,t,sp*7,.22,{r:.3});
    if(i%2===0)note('triangle',pd[[0,1,2,3,2,1,3,2][(i>>1)]]+12,t,sp*1.6,.045,{r:.15});
    // 遠くで鳴る行進の小太鼓
    if([0,6,8,12,14].includes(i))snare(t,i===0?.12:.06);if(i===0&&bar%2===0)kick(t,.35)}},
  victory:{bpm:120,bars:3,once:true,step(s,t,sp){const P={0:[72,2],2:[76,2],4:[79,2],6:[84,10],16:[81,2],18:[84,2],20:[88,12]};const L=P[s];
    if(L){note('sawtooth',L[0],t,sp*L[1],.11,{cut:3000,a:.02,r:.1});note('sawtooth',L[0]-12,t,sp*L[1],.05,{cut:1800,a:.02,r:.1,det:5})}
    if(s===0||s===16){const[bs,pd]=CH[s?'F':'C'];for(const m of pd)note('sawtooth',m,t,sp*14,.035,{cut:1600,a:.05,r:.3});note('triangle',bs+12,t,sp*14,.2)}
    if(s===32){for(const m of[60,64,67,72])note('sawtooth',m,t,sp*16,.04,{cut:2000,a:.05,r:1});note('triangle',48,t,sp*16,.22,{r:1})}
    if(s%4===0&&s<32)snare(t,.25);if(s===6||s===20||s===32)kick(t,.8)}},
  defeat:{bpm:66,bars:2,once:true,step(s,t,sp){const P={0:[69,4],4:[67,4],8:[64,4],12:[62,6],18:[60,2],20:[57,12]};const L=P[s];if(L)note('triangle',L[0],t,sp*L[1],.14,{a:.03,r:.2});
    if(s===0||s===16){const[bs,pd]=CH[s?'F':'Am'];for(const m of pd)note('sawtooth',m-12,t,sp*16,.03,{cut:600,a:.4,r:.8});note('triangle',bs-12,t,sp*16,.22,{r:.8})}if(s===0)kick(t,.5)}}
 };
 function m0(pd){return pd[0]-12}
 // ---------- キャンペーンの章ごとの曲（v0.27.0・オリジナル） ----------
 // 章の物語（作戦説明・会話）に合わせた6曲。キャンペーン地図・作戦詳細・編成・戦闘中・勝敗後の会話で、その章の曲が流れる（特殊作戦中はスキル曲を優先）
 // 書き方：prog=小節ごとのコード、lead='音名:長さ(16分)'、r=休符、bass/kick/snare/hat/arp=1小節ぶんのリズム（x強 o弱 .なし、bass は x根音 o1オクターブ上 5五度）
 const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 const nm=s=>{const m=s.match(/^([A-G])([#b]?)(-?\d)$/);return 12*(+m[3]+1)+PC[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)};
 function chord(name){const m=name.match(/^([A-G][#b]?)(m?)$/),pc=(nm(m[1]+'4')%12+12)%12,third=m[2]?3:4,base=55+((pc-7+12)%12);return[33+((pc-9+12)%12),[base,base+third,base+7,base+12]]}
 function story(o){const spb=o.spb||16,lead=new Map();let pos=0;for(const tok of o.lead.trim().split(/\s+/)){const[n,l]=tok.split(':');if(n!=='r')lead.set(pos,[nm(n),+l]);pos+=+l}
  const P=o.prog.map(chord),hit=(str,i)=>str&&str[i]!=null?str[i]:'.';
  return{bpm:o.bpm,bars:o.prog.length,spb,step(s,t,sp){const bar=Math.floor(s/spb),i=s%spb,[bs,pd]=P[bar];
   if(o.pad==='waltz'){if(i===4||i===8)for(const m of pd.slice(1))note('triangle',m,t,sp*3,.04,{r:.1})}
   else if(i===0)for(const m of pd)note(o.padWave||'sawtooth',m-(o.padLow?12:0),t,sp*spb,o.padVol||.032,{cut:o.padCut||1000,a:o.padA||.3,r:.5,det:(m%3-1)*8});
   const b=hit(o.bass,i);if(b!=='.')note(o.bassWave||'sawtooth',bs+(b==='o'?12:b==='5'?7:0),t,sp*(o.bassLen||1.6),o.bassVol||.2,{cut:o.bassCut||520,cutEnv:240,q:3,r:.03});
   const k=hit(o.kick,i);if(k!=='.')kick(t,k==='x'?.9:.55);
   const n=hit(o.snare,i);if(n!=='.')snare(t,n==='x'?.4:.16);
   if(o.roll&&bar===P.length-1&&i>=spb-4)snare(t,.14+.07*(i-spb+4));
   const h=hit(o.hat,i);if(h!=='.')hat(t,h==='x'?.13:.07,h==='O');
   const a=hit(o.arp,i);if(a!=='.')note(o.arpWave||'square',pd[+a%4]+(o.arpUp??12),t,sp*.9,o.arpVol||.03,{cut:o.arpCut||2400,r:.03});
   const L=lead.get(s);if(L){note(o.leadWave||'sawtooth',L[0],t,sp*L[1],o.leadVol||.07,{cut:o.leadCut||2600,a:.02,r:.08,det:-6});
    if(o.leadOct!==false)note(o.octWave||'square',L[0]-12,t,sp*L[1],o.octVol||.028,{cut:1500,a:.02,r:.08})}}}}
 const STORY={
  // 第1章 開戦：Dマイナーの行進曲。小太鼓と遠いラッパで、国境に響く最初の砲声
  ch1:story({bpm:116,prog:['Dm','Bb','C','A','Dm','Bb','Gm','A'],roll:true,
   kick:'x.......x.......',snare:'x..o.oo.x..o.o.o',hat:'..x...x...x...x.',bass:'x...5...x...5.o.',bassLen:3,arp:'',
   lead:'A4:2 A4:2 D5:12 r:16 G4:2 G4:2 C5:12 C#5:8 E5:8 A4:4 D5:4 F5:6 E5:2 D5:4 F5:4 Bb5:6 A5:2 G5:4 F5:2 E5:2 D5:4 Bb4:4 A4:4 C#5:4 E5:8',leadWave:'triangle',leadVol:.11,octVol:.03}),
  // 第2章 戦火の拡大：Cマイナー144。刻み続けるベースと弦の連打で、広がる戦線の焦り
  ch2:story({bpm:144,prog:['Cm','Cm','Ab','Ab','Fm','G','Cm','G'],
   kick:'x...x...x...x.x.',snare:'....x.......x...',hat:'x.o.x.o.x.o.x.oO',bass:'x.x.o.x.x.x.o.x.',bassLen:1,arp:'0120312001203120',arpVol:.025,arpCut:1800,
   lead:'r:16 r:8 G4:2 C5:2 Eb5:2 G5:2 Ab5:6 G5:2 F5:4 Eb5:4 C5:12 r:4 F5:4 Ab5:4 C6:6 Bb5:2 B5:6 G5:2 D5:4 F5:4 Eb5:6 D5:2 C5:4 G4:4 B4:4 D5:4 G5:8'}),
  // 第3章 反撃の狼煙：B♭メジャー126。明るい金管の主旋律で、反撃に転じる高揚
  ch3:story({bpm:126,prog:['Bb','F','Gm','Eb','Bb','F','Eb','F'],roll:true,
   kick:'x.....x.x.......',snare:'....x.......x..o',hat:'x.x.x.x.x.x.x.xO',bass:'x..o..x.x..o..5.',arp:'0.1.2.3.2.1.0.1.',arpWave:'triangle',arpVol:.05,
   lead:'F4:2 Bb4:2 D5:4 F5:8 Eb5:4 D5:4 C5:8 D5:4 G5:4 F5:4 D5:4 Eb5:4 D5:2 C5:2 Bb4:8 F5:4 Bb5:6 A5:2 Bb5:4 C6:6 Bb5:2 A5:4 F5:4 G5:4 Bb5:4 Eb6:4 D6:2 C6:2 C6:4 A5:4 F5:4 C5:4',leadVol:.075}),
  // 第4章 紅翼の空：Aマイナー152。高く駆け上がるアルペジオと速い旋律で、空中戦の疾走感
  ch4:story({bpm:152,prog:['Am','F','C','G','Am','F','G','E'],
   kick:'x...x...x...x...',snare:'....x.......x...',hat:'oxoxoxoxoxoxoxox',bass:'x.o.x.o.x.o.x.o.',bassLen:1,arp:'0123210301232103',arpUp:24,arpVol:.022,arpCut:3200,padCut:1600,padVol:.026,
   lead:'E5:2 A5:2 B5:2 C6:6 B5:2 A5:2 A5:6 G5:2 F5:4 E5:4 G5:2 C6:2 D6:2 E6:6 D6:2 C6:2 D6:8 B5:8 A5:4 C6:4 E6:6 D6:2 C6:4 A5:4 F6:6 E6:2 D6:4 B5:4 G5:4 D6:4 E6:8 G#5:8',leadVol:.06,leadCut:3400}),
  // 第5章 白薔薇と氷刃：F#マイナーの3拍子。鈴のような旋律と弦のピチカートで、気高く冷たい敵将たち
  ch5:story({bpm:104,spb:12,prog:['F#m','D','Bm','C#','F#m','D','E','C#'],pad:'waltz',
   kick:'x...........',hat:'....o...o...',bass:'x...........',bassWave:'triangle',bassVol:.26,bassLen:3,bassCut:900,arp:'',
   lead:'C#6:6 A5:2 F#5:4 F#5:4 A5:4 D6:4 D6:6 C#6:2 B5:4 G#5:8 F5:4 A5:6 B5:2 C#6:4 D6:4 F#6:4 E6:2 D6:2 E6:6 D6:2 B5:4 C#6:12',
   leadWave:'sine',leadVol:.12,leadCut:5000,octWave:'triangle',octVol:.04}),
  // 第6章 鉄血の戦場：Cマイナー92の重い行進。刻む低音と金管の合唱で、最終決戦の重圧
  ch6:story({bpm:92,prog:['Cm','Cm','Ab','Bb','Cm','Fm','G','G'],roll:true,padLow:true,padVol:.04,padCut:800,
   kick:'x.....x.x.....x.',snare:'........x.......',hat:'x...x...x...x...',bass:'x.xxx.xxx.xxx.xx',bassLen:.9,bassVol:.17,arp:'',
   lead:'C5:8 G4:4 C5:4 Eb5:6 D5:2 C5:8 Ab4:4 C5:4 Eb5:8 D5:6 F5:2 Bb5:8 G5:8 Eb5:4 C5:4 F5:6 Ab5:2 C6:8 B5:6 Ab5:2 G5:4 F5:4 D5:4 F5:4 G5:8',leadVol:.08,leadCut:1800,octVol:.045})
 };
 Object.assign(TRACKS,STORY);
 // ---------- 音声ファイルのない将軍のテーマ曲（v0.28.0・オリジナル合成） ----------
 // th_<id>=試合中のテーマ曲、sk_<id>=特殊作戦中（同じ曲を速く・打楽器を厚くした版）
 const SG_THEME={
  // ヴィクトル｜歴戦の司令官：E♭メジャー100。ゆったりした金管の合唱で、崩れない守りの風格
  victor:{bpm:100,prog:['Eb','Bb','Cm','Ab','Eb','Bb','Ab','Bb'],padVol:.038,
   kick:'x.......x.......',snare:'........x.......',hat:'..o...o...o...o.',bass:'x.......5.......',bassLen:7,bassWave:'triangle',bassVol:.24,bassCut:900,arp:'0.1.2.3.2.1.0.1.',arpWave:'triangle',arpVol:.03,
   lead:'Bb4:4 Eb5:4 G5:8 F5:6 D5:2 Bb4:8 C5:4 Eb5:4 G5:6 F5:2 Eb5:12 r:4 G5:4 Bb5:4 Eb6:8 D6:6 C6:2 Bb5:8 C6:4 Ab5:4 Eb5:4 F5:4 F5:8 D5:8',leadVol:.075,leadCut:2000},
  // クラウス｜鉄血の将軍：Eマイナー108。刻む低音と低い主旋律で、退かない鉄の軍勢
  klaus:{bpm:108,prog:['Em','Em','C','D','Em','Em','C','B'],padLow:true,padVol:.036,padCut:800,
   kick:'x..x..x.x..x..x.',snare:'....x.......x...',hat:'x...x...x...x...',bass:'xxx.xxx.xxx.x.x.',bassLen:.8,bassVol:.17,arp:'',
   lead:'E4:4 G4:4 B4:8 C5:6 B4:2 A4:4 G4:4 E5:8 D5:4 C5:4 B4:6 A4:2 F#4:8 E5:4 G5:4 B5:8 C6:6 B5:2 A5:4 G5:4 G5:4 E5:4 C5:4 E5:4 D#5:8 F#5:4 B4:4',leadCut:1600,octVol:.05},
  // アレン｜電撃の指揮官：Dマイナー168。駆ける低音と速い旋律で、電撃戦の速さ
  allen:{bpm:168,prog:['Dm','Dm','C','C','Bb','Bb','A','A'],
   kick:'x...x...x...x...',snare:'....x.......x..o',hat:'xoxoxoxoxoxoxoxo',bass:'x.xxo.xxx.xxo.xx',bassLen:.9,arp:'',
   lead:'D5:2 E5:2 F5:2 A5:6 F5:2 D5:2 A5:4 G5:2 F5:2 E5:4 D5:4 E5:2 F5:2 G5:2 C6:6 G5:2 E5:2 G5:8 r:8 F5:2 G5:2 Bb5:2 D6:6 C6:2 Bb5:2 C6:4 Bb5:4 A5:4 G5:4 A5:4 C#6:4 E6:4 C#6:4 A5:12 r:4',leadVol:.065,leadCut:3000},
  // フレデリカ｜氷麗の女将軍：Bマイナー96。澄んだ鈴の旋律と高いアルペジオで、遠くを射抜く冷たさ
  frederica:{bpm:96,prog:['Bm','G','D','A','Bm','G','Em','F#'],padVol:.024,padCut:700,
   kick:'o.........o.....',hat:'....o.......o...',bass:'x.......o.......',bassLen:7,bassWave:'triangle',bassVol:.22,bassCut:900,arp:'0.2.1.3.0.2.1.3.',arpWave:'triangle',arpUp:24,arpVol:.03,
   lead:'F#5:8 D5:4 B4:4 B5:8 A5:4 G5:4 F#5:6 E5:2 D5:8 C#5:12 r:4 B5:4 C#6:4 D6:8 E6:6 D6:2 B5:8 G5:4 F#5:4 E5:4 G5:4 F#5:8 A#5:8',leadWave:'sine',leadVol:.12,leadCut:5000,octWave:'triangle',octVol:.04},
  // ヴェロニカ｜紅翼の撃墜王：Gマイナー160。跳ねる角ばった音色の旋律で、空を楽しむ撃墜王
  veronica:{bpm:160,prog:['Gm','Eb','F','D','Gm','Eb','F','D'],
   kick:'x..x..x.x..x..x.',snare:'....x.......x...',hat:'xoxoxoxoxoxoxoxO',bass:'x..xo..xx..xo.x.',bassLen:1.2,arp:'',
   lead:'G5:2 r:2 G5:2 Bb5:2 D6:4 C6:2 Bb5:2 G5:4 Eb5:4 r:4 Bb4:4 F5:2 r:2 F5:2 A5:2 C6:4 Bb5:2 A5:2 F#5:8 D5:8 Bb5:2 C6:2 D6:4 G6:4 F6:2 D6:2 Eb6:6 D6:2 C6:4 Bb5:4 A5:2 Bb5:2 C6:4 F6:4 Eb6:2 C6:2 D6:8 A5:4 F#5:4',leadWave:'square',leadVol:.05,leadCut:3000,octVol:.02},
  // アリシア｜白薔薇の策士：Eマイナー112。チェンバロ風の分散和音で、優雅に盤面を操る策士
  alicia:{bpm:112,prog:['Em','Am','D','G','C','Am','B','B'],padVol:.02,padCut:900,
   kick:'o.......o.......',snare:'....o.......o...',hat:'',bass:'x...o...x...o...',bassLen:3,bassWave:'triangle',bassVol:.22,bassCut:900,arp:'0123012301230123',arpVol:.03,arpCut:3200,
   lead:'B5:4 G5:2 E5:2 B5:4 E6:4 C6:4 B5:2 A5:2 E5:8 F#5:4 A5:4 D6:6 C6:2 B5:8 G5:8 E6:4 D6:2 C6:2 G5:4 C6:4 A5:4 C6:4 E6:6 D6:2 D#6:6 C6:2 B5:4 A5:4 F#5:8 D#5:8',leadWave:'triangle',leadVol:.1,leadCut:4000,octWave:'sine',octVol:.035},
  // バルガス｜鋼鉄の猛将：Aマイナー120。重い太鼓と押し出す低音で、戦車隊の猛進
  vargas:{bpm:120,prog:['Am','Am','F','G','Am','Am','F','E'],padLow:true,padVol:.034,padCut:800,
   kick:'x..x..x.x..x..x.',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',bass:'x..x..x.x..x..x.',bassLen:2.5,bassVol:.22,arp:'',
   lead:'A4:6 C5:2 E5:4 A4:4 G4:4 A4:4 C5:8 F5:6 E5:2 C5:4 A4:4 B4:6 D5:2 G5:8 A5:6 G5:2 E5:4 C5:4 D5:4 E5:4 A5:8 C6:6 A5:2 F5:4 C5:4 B4:4 D5:4 G#5:8',leadCut:1500,octVol:.05}
 };
 for(const[id,o]of Object.entries(SG_THEME)){TRACKS['th_'+id]=story(o);const spb=o.spb||16;
  TRACKS['sk_'+id]=story({...o,bpm:Math.round(o.bpm*1.12),roll:true,kick:spb===16?'x...x...x.x.x...':o.kick,snare:spb===16?'....x.......x.oo':o.snare,hat:'xoxoxoxoxoxoxoxO'.slice(0,spb),padVol:(o.padVol||.032)*1.2})}
 // 今いる章（キャンペーン中＝その作戦の章、キャンペーン地図＝選んでいる作戦の章）
 function campChapter(){try{if(typeof camp!=='undefined'&&camp&&Number.isInteger(camp.i))return Math.floor(camp.i/4);if(typeof uiScreen!=='undefined'&&uiScreen==='キャンペーン'&&typeof campSelected!=='undefined')return Math.floor(campSelected/4)}catch{}return -1}
 let jingleDone='',cur=null,curName='',step=0,nextT=0,pendingName=null,switchAt=0;
 // 読み込み中の曲は、使えるようになるまで今の曲を続ける
 function setTrack(name){if(!name||want(name)==='loading')return;if(name===curName&&!pendingName||name===pendingName)return;pendingName=name;const t=ac.currentTime;bgmFade.gain.cancelScheduledValues(t);bgmFade.gain.setTargetAtTime(0,t,.12);switchAt=t+.45}
 function sched(){if(!ac||ac.state!=='running')return;const t0=ac.currentTime;
  if(pendingName!=null&&t0>=switchAt){curName=pendingName;pendingName=null;cur=FILES[curName]&&fileBuf[curName]?null:TRACKS[curName]||null;step=0;nextT=t0+.08;bgmFade.gain.cancelScheduledValues(t0);bgmFade.gain.setValueAtTime(1,t0);playFileBgm()}
  if(!cur)return;if(nextT<t0-.1)nextT=t0+.05;
  const sp=60/cur.bpm/4;while(nextT<t0+.3){if((typeof cfg==='undefined'||(cfg.bgm??60)>0)&&!(typeof cfg!=='undefined'&&cfg.mute))cur.step(step,nextT,sp);nextT+=sp;step++;if(step>=cur.bars*(cur.spb||16)){step=0;if(cur.once){cur=null;jingleDone=curName;break}}}}
 let fileSrc=null;function playFileBgm(){const old=fileSrc;fileSrc=null;try{old&&old.stop()}catch{}const b=fileBuf[curName];if(!b)return;const s=ac.createBufferSource(),len=(SONGS[FILES[curName]]||[])[0],once=curName==='victory'||curName==='defeat',name=curName;
  s.buffer=b;s.loop=!once;let at=0;if(len&&len+LOOP_PAD<b.duration){at=s.loopStart=LOOP_PAD;s.loopEnd=LOOP_PAD+len}
  s.onended=()=>{if(fileSrc===s&&once)jingleDone=name};s.connect(bgmFade);s.start(0,at);fileSrc=s;setTimeout(trimBgm,3e3)}
 function wantTrack(){const scr=typeof uiScreen!=='undefined'?uiScreen:'',ch=campChapter(),story=ch>=0&&TRACKS['ch'+(ch+1)]?'ch'+(ch+1):null;
  // 戦闘中：特殊作戦中＝スキル曲、それ以外＝自分の将軍のテーマ曲（音声ファイル→合成曲の順）。どちらもなければ章曲・通常の戦闘曲
  if(running){want('victory');want('defeat');const s=typeof shog!=='undefined'&&shog[0];
   if(s){const th='th_'+s.id,sk='sk_'+s.id,a=want(th),b=want(sk),can=(n,st)=>st==='ok'||st==='fail'&&!!TRACKS[n];
    if(s.t>0&&can(sk,b))return sk;if(can(th,a))return th;if(a==='loading')return null}
   return story||'battle'}
  // 勝敗の短い曲が終わったら、その章の曲に戻して作戦後の会話を流す
  if(scr==='VICTORY'||scr==='DEFEAT'){const j=scr==='VICTORY'?'victory':'defeat';return story&&jingleDone===j?story:j}jingleDone='';return story||'menu'}

 return{
  frame(dt){watchFighterLock(dt);if(!ac){if(typeof device!=='undefined'&&device==='pad'&&(padTry-=dt)<=0){padTry=1;unlock()}return}
   if(ac.state!=='running'){if(typeof device!=='undefined'&&device==='pad'&&(padTry-=dt)<=0){padTry=1;unlock()}return}
   unlocked=true;applyVol();try{watch(dt);watchFocus();setTrack(wantTrack())}catch(e){if(!SND._err){SND._err=1;console.warn('SND',e)}}},
  play,unlock,stats,
  get bgmBytes(){return Object.keys(fileBuf).filter(n=>!GEN[n]).reduce((a,n)=>a+fileBuf[n].length*fileBuf[n].numberOfChannels*4,0)},
  get songs(){return Object.values(SONGS).map(([,title,url,scene])=>({title,url,scene}))},get fromFile(){return!!fileSrc},
  get state(){return ac?ac.state:'none'},get gains(){return ac?[master.gain.value,bgmBus.gain.value,sfxBus.gain.value]:null},get track(){return pendingName||curName},
  _gen:GEN,_buf:getBuf
 }
})();
