// 試合中のイベント：補給物資の投下・嵐・強い中立部隊。フリーバトル・ランダム戦・連戦・オンラインで起きる（キャンペーン・チュートリアル・トレーニング・今日の戦場・ボス戦では起きない）
// 進行中のイベントは ev（index.html で宣言）。ホストと1人用だけが evTick で進め、参加者はスナップショットの ev を表示する
// ev={k:種類, on:予告が終わって始まったか, t:今の段階の残り秒, x,y:場所, r:補給の中身, by:回収中の軍, p:回収の進み, us:中立部隊, n:中立部隊の残り}
'use strict';
const EV_FIRST=[60,90],EV_GAP=[60,95],EV_WARN={supply:12,storm:10,elite:12},EV_LAST={supply:60,storm:35,elite:120};
const EV_R=60,EV_HOLD=3,EV_HELP=2;// 補給物資を回収できる距離・かかる秒数・自動で取りに行く部隊の数（1軍あたり）
const EV_GOODS={funds:{n:'資金5,000',act:t=>{money[t]+=5000}},repair:{n:'全部隊のHP40%回復',act:t=>{for(const u of units)if(u.team===t&&u.hp>0)for(const v of[u,...(u.cargo||[])])v.hp=Math.min(T[v.i][2],v.hp+T[v.i][2]*.4)}},gauge:{n:'作戦ゲージ+4',act:t=>sgCharge(t,4)}};
const EV_BOUNTY=i=>i===4?5000:2500;// 中立部隊を倒した軍がもらえる資金
const EV_NAME={supply:'補給物資',storm:'嵐',elite:'強い中立部隊'};
TEAM[NEU]={name:'中立',unit:'#b9b2a2',paint:'#6b6257',base:'#87836f',side:'#5c584a',mini:'#f0e6ff',mark:'#4a4550'};
let evSt={bases:null,next:0,last:'',at:null},evVisT=0;
const evOn=()=>cfg.events!==false&&!training&&!tut&&!camp&&!['daily','boss'].includes(rnd?.kind);// 今日の戦場は全員が同じ条件で速さを競い、ボス戦は専用の攻撃があるので起こさない
const evSay=s=>{for(const t of TMS())notify(t,s)};
const evBetween=([a,b])=>a+rand()*(b-a);

// ---------- 進行 ----------
function evTick(dt){
 if(evSt.bases!==bases){evSt={bases,next:evBetween(EV_FIRST),last:'',at:null};ev=null}
 if(!evOn())return;
 if(!ev){if(elapsed>=evSt.next)evBegin(evPick());return}
 ev.t-=dt;
 if(!ev.on){if(ev.t<=0)evLaunch();return}
 if(ev.k==='supply')evSupply(dt);else if(ev.k==='elite')evElite(dt);else if(ev.t<=0){evSay('嵐がおさまりました');evEnd()}}
function evEnd(){ev=null;evSt.next=elapsed+evBetween(EV_GAP)}
// 嵐は航空機か艦船が出ているときだけ。同じ種類は続けて起こさない
function evPick(){const pool=['supply','supply'];if(elapsed>100)pool.push('elite','elite');if(units.some(u=>u.team<NT&&(isAir(u)||cls(u)===4)))pool.push('storm','storm');const L=pool.filter(k=>k!==evSt.last);return L.length?L[Math.floor(rand()*L.length)]:'supply'}
function evBegin(k){
 const p=k==='storm'?{x:W/2,y:H/2}:evSpot();if(!p){evSt.next=elapsed+30;return}
 evSt.last=k;if(k!=='storm')evSt.at=p;const g=Object.keys(EV_GOODS);
 ev={k,on:false,t:EV_WARN[k],x:p.x,y:p.y,r:k==='supply'?g[Math.floor(rand()*g.length)]:'',by:-1,p:0,us:[],n:0};
 evSay(k==='supply'?'まもなく補給物資が届きます':k==='storm'?'嵐が近づいています':'中立部隊が近づいています')}
function evLaunch(){ev.on=true;ev.t=EV_LAST[ev.k];
 if(ev.k==='supply')evSay('補給物資が届きました');
 else if(ev.k==='storm')evSay('嵐になりました');
 else{const set=elapsed<240?[4,3,6]:[4,4,3,6];for(const i of set){const q=evFree(ev,i);if(!q)continue;const u=spawn(i,NEU,q.x,q.y);u.retreatAt=0;ev.us.push(u)}ev.n=ev.us.length;if(!ev.n){evEnd();return}evSay('強い中立部隊が現れました')}}
// 補給物資：1つの軍の地上部隊だけがそばにいる間に進む。両軍がいれば止まり、誰もいなければ戻る
function evSupply(dt){const s=new Set(units.filter(u=>u.team<NT&&u.hp>0&&cls(u)<2&&dist(u,ev)<EV_R).map(u=>u.team));
 if(s.size===1){const t=[...s][0];if(ev.by!==t){ev.by=t;ev.p=0}ev.p+=dt;if(ev.p>=EV_HOLD){const G=EV_GOODS[ev.r];G.act(t);for(const o of TMS())notify(o,o===t?`補給物資を手に入れました（${G.n}）`:'補給物資を敵に取られました');evEnd();return}}
 else if(!s.size){ev.p=Math.max(0,ev.p-dt);if(!ev.p)ev.by=-1}
 if(ev.t<=0&&!s.size){evSay('補給物資は回収されませんでした');evEnd()}}
// 中立部隊：倒した軍に資金。時間が来たら去る
function evElite(){for(const u of ev.us)if(u.hp<=0&&!u.paid){u.paid=true;const t=u.lastBy!=null&&u.lastBy<SEAT_N?seatTeam(u.lastBy):-1;if(t>=0&&t<NT&&!OUT[t]){const m=EV_BOUNTY(u.i);money[t]+=m;notify(t,`中立の${T[u.i][0]}を倒しました（資金+${m.toLocaleString()}）`)}}
 ev.us=ev.us.filter(u=>u.hp>0);ev.n=ev.us.length;if(!ev.n){evSay('中立部隊が全滅しました');evEnd();return}
 if(ev.t<=0){const gone=new Set(ev.us);units=units.filter(u=>!gone.has(u));for(const u of gone)unitMap.delete(u.id);evSay('中立部隊が去りました');evEnd();return}
 if(elapsed>=evVisT||evVisT>elapsed+1){evVisT=elapsed+.2;for(const e of units)(e.vis||(e.vis=TMS().map(()=>false)))[NEU]=e.team===NEU||e.i!==SUB&&ev.us.some(f=>dist(f,e)<(e.forest&&!(e.revealT>0)?FOREST_SEE:VISION[f.i]))}}

// ---------- 場所 ----------
const evOpen=(x,y,r)=>x>r+20&&y>r+20&&x<W-r-20&&y<H-r-20&&[[0,0],[18,0],[-18,0],[0,18],[0,-18]].every(([i,j])=>terrainSpeed(1,x+i,y+j)>0)&&!terrain.some(o=>o.hp>0&&!o.forest&&Math.hypot(o.x-x,o.y-y)<o.r+r);
// 残っている全陣営の司令部からほぼ同じ遠さで、車両で行けて、拠点から離れた場所
function evSpot(){const hq=alive().map(hqOf).filter(Boolean);if(hq.length<2||NAV.dirty)buildNav();const L=[];
 for(let k=0;k<500;k++){const p={x:Math.round(W*(.08+rand()*.84)),y:Math.round(H*(.1+rand()*.8))};if(!evOpen(p.x,p.y,30)||bases.some(b=>dist(b,p)<130)||evSt.at&&dist(evSt.at,p)<200)continue;
  const d=hq.map(b=>dist(b,p)),gap=hq.length>1?(Math.max(...d)-Math.min(...d))/(Math.max(...d)+Math.min(...d)):0;L.push({...p,s:gap<.07?rand()*.07:gap})}
 L.sort((a,b)=>a.s-b.s);for(const p of L.slice(0,6))if(hq.every(b=>findPath(1,b.x,b.y,p.x,p.y)))return{x:p.x,y:p.y};return null}
function evFree(p,i){const r=unitR(i);for(let ring=0;ring<7;ring++)for(let k=0;k<(ring?ring*6:1);k++){const a=k/(ring*6||1)*Math.PI*2+ring,x=p.x+Math.cos(a)*ring*38,y=p.y+Math.sin(a)*ring*38;if(evOpen(x,y,r)&&!units.some(v=>!isAir(v)&&Math.hypot(v.x-x,v.y-y)<v.r+r+6))return{x,y}}return null}

// ---------- 自動の部隊 ----------
// think から呼ばれ、true ならこのユニットの行動はここで決まった
function evThink(u,o){if(!ev)return false;
 if(u.team===NEU){runOrder(u,{k:'defend',x:ev.x,y:ev.y});return true}
 if(o.k!=='free'||!evOn())return false;
 // 嵐の間、航空機は一番近い自軍の空港（なければ司令部）へ下がる
 if(evStorm()&&isAir(u)&&!cargoN(u)){const b=near(u,bases.filter(b=>b.team===u.team&&b.type==='空港'))||hqOf(u.team);if(!b)return false;const s=slot(u.id,spacing(u)*.6);u.tgt=null;if(!landAt(u,b.x+s.x,b.y+s.y))setDest(u,b.x+s.x,b.y+s.y,30);return true}
 // 補給物資は、早く着ける地上部隊が取りに行く（拠点を占領中の歩兵・自走砲・輸送車は行かない）
 if(ev.k!=='supply')return false;
 const can=v=>v.team===u.team&&v.hp>0&&cls(v)<2&&v.i!==5&&!isLoader(v)&&v.order.k==='free'&&!v.retreating&&!isDirect(v)&&!(cls(v)===0&&bases.some(b=>b.team!==v.team&&dist(b,v)<60)),eta=v=>dist(v,ev)/T[v.i][4];
 if(!can(u)||eta(u)>30)return false;const mine=eta(u);let n=0;for(const v of units)if(v!==u&&can(v)&&(eta(v)<mine||eta(v)===mine&&v.id<u.id)&&++n>=EV_HELP)return false;
 u.tgt=pickTarget(u,T[u.i][5]*sgMul(u.team,'range'))?.id??null;const s=slot(u.id,14),a=dist(u,ev)<EV_R-12;if(a)clearDest(u);else setDest(u,ev.x+s.x,ev.y+s.y,16);return true}

// ---------- 通信（tm の軍から見た状態） ----------
const evSnap=f=>ev?[ev.k,ev.on?1:0,Math.round(ev.t*10)/10,ev.x,ev.y,ev.r,ev.by<0?-1:f(ev.by),Math.round(ev.p*10)/10,ev.n]:0;
function evApply(a){ev=Array.isArray(a)&&Object.hasOwn(EV_NAME,a[0])&&a.slice(2,5).every(Number.isFinite)?{k:a[0],on:!!a[1],t:a[2],x:a[3],y:a[4],r:Object.hasOwn(EV_GOODS,a[5])?a[5]:'funds',by:a[6]|0,p:+a[7]||0,us:[],n:a[8]|0}:null}

// ---------- 画面 ----------
const evBtn=document.getElementById('evBtn');let evKey='',evPlaceT=0;
const evSec=()=>Math.max(0,Math.ceil(ev.t));
function evText(){const s=evSec();return ev.k==='supply'?[ev.on?'補給物資':'補給物資が届きます',EV_GOODS[ev.r].n+(ev.on?s?`　残り${s}秒`:'':`　あと${s}秒`)]:ev.k==='storm'?[ev.on?'嵐':'嵐が近づいています',ev.on?`航空機は攻撃・出撃不可　残り${s}秒`:`あと${s}秒`]:[ev.on?'強い中立部隊':'中立部隊が近づいています',ev.on?`倒すと資金　残り${ev.n}体・${s}秒`:`倒すと資金　あと${s}秒`]}
function evHud(dt){const show=running&&ev&&!tut&&panel.style.display==='none';if(!show){if(evBtn.style.display!=='none')evBtn.style.display='none';evKey='';return}
 const[a,b]=evText(),key=ev.k+ev.on;setHud('evName',a);setHud('evSub',b);const first=evBtn.style.display!=='flex';if(first)evBtn.style.display='flex';
 if(key!==evKey){evKey=key;evBtn.className=ev.k+(ev.on?' on':'');evBtn.querySelector('i').textContent={supply:'補',storm:'嵐',elite:'強'}[ev.k];evBtn.setAttribute('aria-label',ev.k==='storm'?'嵐の説明':EV_NAME[ev.k]+'の場所を見る');evPlaceT=0}
 if(first||(evPlaceT-=dt)<=0){evPlaceT=.2;evPlace()}}
// 将軍の顔とミニマップの間。入らなければ顔の下。占領の警告が出ていればその下
function evPlace(){const f=document.getElementById('sgFace').getBoundingClientRect(),m=(mini.style.display==='block'?mini:miniBtn).getBoundingClientRect(),w=evBtn.offsetWidth,cap=capBtn.style.display==='flex'?capBtn.getBoundingClientRect():null,l=(f.width?f.right:0)+8,r=Math.min(m.width?m.left:innerWidth,rangeBtn.style.display==='block'?rangeBtn.getBoundingClientRect().left:innerWidth)-8,fit=r-l>=w;
 let top=hudEl.getBoundingClientRect().bottom+6;if(!fit)top=Math.max(top,f.bottom+6);if(cap)top=Math.max(top,cap.bottom+6);
 evBtn.style.left=Math.round(fit?innerHeight<=480?r-w:clamp((innerWidth-w)/2,l,r-w):clamp(f.left||8,0,Math.max(0,innerWidth-w-8)))+'px';evBtn.style.top=Math.round(top)+'px'}
function evGo(){if(!ev||!running)return;if(ev.k==='storm'){toast('嵐の間は、航空機は攻撃も出撃もできず、動きが半分になります。艦船も遅くなります');return}
 capHold=performance.now()+600;if(mode!=='command')switchMode();if(cmdView.zoom<2*zoomK())cmdView.zoom=2*zoomK();focusCmd(ev);cursor.x=ev.x;cursor.y=ev.y}
// 地図の上の目印（draw の世界座標の中で呼ぶ）
function evDraw(tl){if(!ev||!running||ev.k==='storm')return;const px=1/cam.z,ph=.5+.5*Math.sin(performance.now()/220),sup=ev.k==='supply',col=sup?'#ffd95a':'#d9a8ff',R=sup?EV_R:70;
 g.save();g.translate(ev.x,ev.y);
 if(sup||!ev.on){g.beginPath();g.arc(0,0,R,0,7);g.fillStyle=col;g.globalAlpha=.1+.08*ph;g.fill();g.globalAlpha=.9;g.lineWidth=5*px;g.strokeStyle='#0009';g.stroke();g.lineWidth=2.5*px;g.strokeStyle=col;g.setLineDash([9*px,6*px]);g.stroke();g.setLineDash([])}
 if(sup){if(ev.p>0&&ev.by>=0){g.globalAlpha=1;g.lineWidth=6*px;g.strokeStyle=tc(ev.by).mark;g.beginPath();g.arc(0,0,R,-Math.PI/2,-Math.PI/2+Math.min(1,ev.p/EV_HOLD)*Math.PI*2);g.stroke()}
  const fall=ev.on?0:clamp(ev.t/4,0,1);if(ev.on||ev.t<4){g.globalAlpha=.35;g.fillStyle='#000';g.beginPath();g.ellipse(4,8,20,11,0,0,7);g.fill();g.globalAlpha=1;g.scale(1,1/tl);evCrate(g,-fall*230,fall>0)}}
 g.restore();
 const txt=sup?ev.on?ev.p>0?'回収中':'3秒で回収':`補給物資 ${evSec()}秒`:ev.on?'':`中立部隊 ${evSec()}秒`;if(!txt)return;
 g.save();g.translate(ev.x,ev.y-R-16*px/tl);g.scale(px,px/tl);g.font='bold 13px sans-serif';const w=g.measureText(txt).width+18;g.beginPath();g.roundRect(-w/2,-12,w,24,12);g.fillStyle='#1b1a12e6';g.fill();g.lineWidth=2;g.strokeStyle=col;g.stroke();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,0,1);g.restore()}
function evCrate(m,y,chute){m.save();m.translate(0,y);if(chute){m.strokeStyle='#f4efdf';m.lineWidth=1.2;m.beginPath();for(const x of[-26,-9,9,26]){m.moveTo(x,-44);m.lineTo(x*.4,-14)}m.stroke();m.beginPath();m.moveTo(-30,-42);m.quadraticCurveTo(-28,-74,0,-75);m.quadraticCurveTo(28,-74,30,-42);m.quadraticCurveTo(20,-50,10,-42);m.quadraticCurveTo(0,-50,-10,-42);m.quadraticCurveTo(-20,-50,-30,-42);m.fillStyle='#f0ede2';m.fill();m.strokeStyle='#55503f';m.lineWidth=2;m.stroke();m.beginPath();m.moveTo(-10,-42);m.quadraticCurveTo(-9,-70,0,-75);m.quadraticCurveTo(9,-70,10,-42);m.quadraticCurveTo(0,-50,-10,-42);m.fillStyle='#e0703a';m.fill();m.stroke()}
 m.lineWidth=2.5;m.strokeStyle='#33230f';m.fillStyle='#c08a45';m.beginPath();m.rect(-17,-15,34,27);m.fill();m.stroke();m.fillStyle='#dba85c';m.beginPath();m.rect(-17,-15,34,9);m.fill();m.stroke();m.fillStyle='#fff';m.fillRect(-3,-4,6,14);m.fillRect(-7,0,14,6);m.restore()}
// 嵐：画面全体の暗さ・雨・稲光（画面座標で呼ぶ）。動きを減らす設定では雨を止め、光らせない
const evCalm=matchMedia('(prefers-reduced-motion:reduce)');
function evRain(w,h){if(!ev||!running||ev.k!=='storm')return;const k=ev.on?Math.min(1,(EV_LAST.storm-ev.t)/2,Math.max(0,ev.t)/2):.35*(1-ev.t/EV_WARN.storm);if(k<=0)return;const now=evCalm.matches?0:performance.now()/1000;
 g.save();g.fillStyle='#0c1a2c';g.globalAlpha=.34*k;g.fillRect(0,0,w,h);g.globalAlpha=.42*k;g.strokeStyle='#cfe4ff';g.lineWidth=1.2;g.beginPath();const n=Math.round((cfg.quality==='低'?.35:1)*clamp(w*h/7000,40,170));
 for(let j=0;j<n;j++){const s=.7+(j%5)*.12,x=((j*137.5+now*-260*s)%(w+60)+w+60)%(w+60)-20,y=((j*89.3+now*1050*s)%(h+40)+h+40)%(h+40)-20;g.moveTo(x,y);g.lineTo(x-5*s,y+20*s)}g.stroke();
 const f=now%7.3;if(ev.on&&!evCalm.matches&&f<.35){g.globalAlpha=.2*(1-f/.35);g.fillStyle='#e8f2ff';g.fillRect(0,0,w,h)}g.restore()}
function evMini(sx,sy,k){if(!ev||ev.k==='storm')return;const s=(3+1.5*Math.abs(Math.sin(performance.now()/300)))*k,x=ev.x*sx,y=ev.y*sy;mg.beginPath();mg.moveTo(x,y-s);mg.lineTo(x+s,y);mg.lineTo(x,y+s);mg.lineTo(x-s,y);mg.closePath();mg.fillStyle=ev.k==='supply'?'#ffd95a':'#d9a8ff';mg.fill();mg.lineWidth=Math.max(1,k*.7);mg.strokeStyle='#15130a';mg.stroke()}
