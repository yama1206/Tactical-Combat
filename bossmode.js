// ボス戦：普通の戦い方では倒せない巨大な敵と戦う。1人でも、部屋を作って最大4人の協力でも遊べる。
// 仕組みはランダム戦場（randommode.js）の rnd に kind:'boss' として乗せる。編成・部屋・設定の退避と復元は共通。
// 戦闘中の状態は boss（index.html で宣言）。ホストかソロだけが計算し、参加者は bossSnap / bossApply で受け取って表示する。
'use strict';
// ---------- ボスのユニット（兵種表 T の末尾に足す。編成・生産・図鑑には出さない） ----------
// T[i].boss：1=本体 2=部位。本体は shut（装甲・障壁で守られている）の間、弾も爆風も通らず、自動の狙いからも外れる
const BU=T.length,B_TANK=BU,B_MAIN=BU+1,B_GUN=BU+2,B_AA=BU+3,B_ENG=BU+4,B_FORT=BU+5,B_AIR=BU+6,B_DOWN=BU+7,B_PROP=BU+8,B_POD=BU+9;
// [名前,HP,攻撃,射程,攻撃間隔,区分,当たり判定,見た目の高さ,相性倍率]
const BOSS_UNITS=[['陸上戦艦ベヒモス',3900,0,0,1,1,58,0,[]],['主砲',700,170,0,1,1,24,.01,[1,1,0,0,1,1,1,1,1,1]],['副砲',560,30,280,1.9,1,18,.01,[1.1,1,0,0,.6,.6,.5,.6,.6,.5]],['対空砲',480,16,330,.4,1,17,.01,[.6,.3,1.8,1.5]],['機関部',560,0,0,1,1,20,.01,[]],
 ['絶対要塞アイギス',3400,0,0,1,1,72,0,[]],['空中要塞リヴァイア',5200,0,0,1,2,62,34,[]],['空中要塞リヴァイア',5200,0,0,1,1,62,0,[]],['エンジン',900,0,0,1,2,20,34.01,[]],['銃座',620,20,310,.7,2,17,34.01,[1.1,1,1.2,.8]]];
const BOSS_HP=BOSS_UNITS.map(b=>b[1]),BOSS_ATK=BOSS_UNITS.map(b=>b[2]),BOSS_R=BOSS_UNITS.map(b=>b[6]);
for(const[n,hp,atk,range,cd,k,r,alt,m]of BOSS_UNITS){const t=[n,1,hp,atk,0,range,cd,1,k];t.boss=r>50?1:2;T.push(t);M.push(m);PRIO.push([1.3,1.2,1,.8,.6]);ENGAGE.push(range);VISION.push(420);ALT.push(alt)}
const bossI=i=>!!T[i]?.boss;
// 部位の並び [兵種,本体の中心からの x,y（右向き）]
const BOSS={
 tank:{n:'陸上戦艦ベヒモス',ic:'艦',core:B_TANK,sg:'vargas',d:'司令部を踏みつぶしに来る、動く要塞です',
  tip:'主砲・副砲・対空砲・機関部をすべて壊すと、炉心がむき出しになって止まります。機関部を先に壊すと、足が遅くなります。',lose:'司令部に着かれて20秒たつと負け',
  parts:[[B_ENG,-88,0],[B_GUN,4,-50],[B_GUN,4,50],[B_AA,-42,0],[B_MAIN,42,0]],open:24,speed:7,path:[[26.5,10.5],[21.5,10.5],[21.5,6.5],[14.5,6.5],[14.5,13.5],[8.5,13.5],[8.5,10.5],[2.9,10.5]]},
 fort:{n:'絶対要塞アイギス',ic:'城',core:B_FORT,sg:'klaus',d:'障壁に守られて、砲弾の雨を降らせる要塞です',
  tip:'障壁は3つの発電所から送られています。歩兵で3つとも占領すると、障壁が消えて砲塔も止まり、攻撃が通ります。',lose:'制限時間になると殲滅砲で司令部が消し飛んで負け',
  parts:[[B_GUN,-62,-62],[B_GUN,62,-62],[B_GUN,-62,62],[B_GUN,62,62],[B_AA,0,-84],[B_AA,0,84]],open:45,speed:0,path:[[22.5,10.5]],limit:960},
 air:{n:'空中要塞リヴァイア',ic:'翼',core:B_AIR,sg:'veronica',d:'地上の砲が届かない空から、爆弾をばらまきます',
  tip:'対空車両や航空機で4つのエンジンを壊すと墜落します。墜落している間だけ、戦車や歩兵でも本体を攻撃できます。',lose:'司令部の真上に25秒いられると負け',
  parts:[[B_PROP,-26,-92],[B_PROP,34,-80],[B_PROP,-26,92],[B_PROP,34,80],[B_POD,78,0],[B_POD,-76,0]],open:26,speed:13,path:[[26.5,10.5],[21.5,4.5],[12.5,4.5],[7.5,14.5],[15.5,16.5],[22.5,13.5],[14.5,9.5],[8.5,5.5],[2.5,10.5]]}};
// 強さ：hp=耐久 atk=攻撃 warn=砲撃の予告の秒数 esc=護衛の数 limit=制限時間の倍率
const BOSS_LV={'初級':{hp:.5,atk:.55,warn:3.8,esc:1,limit:1.25},'中級':{hp:.8,atk:.8,warn:3.1,esc:2,limit:1},'上級':{hp:1.1,atk:1,warn:2.6,esc:3,limit:.95},'最上級':{hp:1.5,atk:1.25,warn:2.2,esc:4,limit:.9}};
const bossLv=()=>BOSS_LV[rnd?.st.diff]||BOSS_LV['中級'],BOSS_JOIN={funds:12000,deploy:3,cap:5};
// 自軍の条件（試合の設定によらず固定）。x=協力で増えた人数
const bossRules=x=>({funds:30000+BOSS_JOIN.funds*x,deploy:8+BOSS_JOIN.deploy*x,cap:20+BOSS_JOIN.cap*x,income:2000,interval:60,repair:2,teams:2});

// ---------- 戦場（30×20。毎回同じ） ----------
function bossMap(id){const sz='l',[cw,ch]=TILE_SIZES[sz],t=Array(cw*ch).fill('.'),gd=Array(cw*ch).fill(id==='air'?'g':'o'),put=(x,y,v)=>{if(x>=0&&y>=0&&x<cw&&y<ch)t[y*cw+x]=v},line=(a,b,c,d)=>{for(let x=Math.min(a,c);x<=Math.max(a,c);x++)for(let y=Math.min(b,d);y<=Math.max(b,d);y++)put(x,y,'r')},many=(v,...p)=>{for(const[x,y]of p)if(t[y*cw+x]==='.')put(x,y,v)};
 const b=[[2,10,0,0],[4,6,0,1],[4,14,0,2]];line(2,10,8,10);line(4,6,4,14);
 if(id==='tank'){line(8,10,8,13);line(8,13,14,13);line(14,6,14,13);line(14,6,21,6);line(21,6,21,10);line(21,10,27,10);line(8,6,14,6);line(8,6,8,10);line(14,13,21,13);line(21,10,21,15);
  b.push([27,10,1,0],[26,5,1,1],[26,15,1,2],[8,5,-1,3],[11,14,-1,3],[17,5,-1,3],[17,14,-1,3],[22,16,-1,3]);line(21,15,26,15);line(26,5,26,10);
  many('h',[10,12],[12,12],[15,12],[13,7],[15,5],[19,5],[16,7],[18,7],[9,7],[20,12],[23,9],[23,11]);many('t',[11,8],[11,9],[12,9],[10,9],[17,9],[18,9],[17,10],[18,10],[24,3],[23,3],[24,2],[6,3],[7,3],[6,2],[6,17],[7,17],[8,17],[13,17],[14,17],[18,17],[12,2],[13,2],[19,2],[20,2],[10,16],[25,17]);many('k',[11,3],[16,2],[21,3],[11,18],[16,17],[20,18],[24,13],[24,7],[6,8],[6,12])}
 else if(id==='fort'){line(8,10,17,10);line(8,4,8,16);line(8,4,25,4);line(8,16,25,16);line(4,10,4,10);
  b.push([22,10,1,0],[28,8,1,1],[28,12,1,2],[14,4,1,3],[14,16,1,3],[26,4,1,3],[7,3,-1,3],[7,17,-1,3],[11,9,-1,3],[20,17,-1,3]);line(26,4,26,16);line(26,8,28,8);line(26,12,28,12);
  many('t',[10,6],[11,6],[11,7],[12,6],[10,13],[11,13],[11,14],[12,14],[17,2],[18,2],[19,2],[17,18],[18,18],[16,6],[17,6],[16,14],[17,14],[24,2],[23,2],[24,18],[6,8],[6,12],[23,6],[22,6]);many('h',[13,8],[14,8],[13,12],[14,12],[12,3],[15,3],[12,17],[15,17],[9,9],[9,11],[24,5],[28,4]);many('k',[16,9],[16,11],[10,2],[21,2],[10,18],[22,18],[28,2],[28,17],[2,3],[2,17])}
 else{line(8,10,22,10);line(8,5,8,15);line(8,5,22,5);line(8,15,22,15);line(15,5,15,15);line(22,5,22,15);line(22,10,27,10);
  b.push([27,10,1,0],[26,6,1,1],[26,14,1,2],[8,4,-1,3],[15,4,-1,3],[8,16,-1,3],[15,16,-1,3],[16,11,-1,2],[21,9,-1,3]);line(22,6,26,6);line(22,14,26,14);
  many('t',[10,7],[11,7],[11,8],[12,8],[18,7],[19,7],[18,8],[10,12],[11,12],[11,13],[18,12],[19,12],[19,13],[5,2],[6,2],[12,2],[13,2],[19,2],[24,2],[5,18],[11,18],[12,18],[18,18],[24,18],[25,18],[2,6],[2,14]);many('h',[9,9],[14,8],[14,12],[16,6],[17,16],[21,6],[23,9],[10,4],[10,16]);many('k',[6,7],[6,13],[17,2],[22,2],[17,18],[21,18],[28,3],[28,17])}
 for(let k=0;k<b.length;k++){const[x,y]=b[k];if(TILE_BLOCK.includes(t[y*cw+x]))put(x,y,'.');for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i*i+j*j<5&&x+i>=0&&x+i<cw&&y+j>=0&&y+j<ch)gd[(y+j)*cw+x+i]=b[k][2]===1?'p':'g'}
 return mapNormalize({id:'boss',n:{tank:'踏み荒らされた街道',fort:'障壁の大地',air:'爆煙の平原'}[id],sz,g:id==='air'?'grass':'rough',gd:gd.join(''),t:t.join(''),b})}
const bossStage=(id,diff)=>({boss:id,def:bossMap(id),theme:'plain',diff,fog:false,sg:BOSS[id].sg,army:'機甲部隊',force:[0],funds:0,cap:12});
// 拠点を作った直後（ホストと参加者の両方）：敵の司令部はボスそのものなので消し、工場と空港は中立に、要塞の都市は発電所にする
BASE_KEY['発電所']='city';
function bossField(){const id=rnd.st.boss,L=bossLv(),k=1+.55*(rnd.x||0);BOSS_HP.forEach((hp,j)=>{T[BU+j][2]=Math.round(hp*L.hp*k);T[BU+j][3]=BOSS_ATK[j]*L.atk});
 bases=bases.filter(b=>!(b.type==='司令部'&&b.team===1));for(const b of bases)if(b.team===1){b.home=-1;if(id==='fort'&&b.type==='都市')b.type='発電所';else b.team=-1}}

// ---------- 開始 ----------
function bossStart(){rnd.picks=formPicks.slice();rnd.launch=true;try{start(false,rnd.picks,[],[{team:0,picks:rnd.picks},{team:1,picks:[]}])}finally{rnd.launch=false}bossBegin()}
function bossBegin(){const id=rnd.st.boss,D=BOSS[id],[x,y]=D.path[0];money[1]=0;shog[1]={id:D.sg,g:0,t:0,n:0};
 boss={id,phase:0,open:false,t:0,zones:[],guns:5,hq:0,hqMax:id==='air'?25:20,limit:D.limit?D.limit*bossLv().limit:0,esc:45,pi:1,parts:[],cells:0};
 const c=boss.core=bossSpawn(D.core,x*TILE,y*TILE,1);c.a=c.hull=Math.PI;bossParts(1);bossGuard();notify(0,D.n+'が現れました！')}
function bossSpawn(i,x,y,bs){const u=spawn(i,1,x,y);u.bs=bs;u.r=BOSS_R[i-BU];u.retreatAt=0;if(net.role)u.pl=4;return u}
function bossParts(f){for(const p of boss.parts)p.hp=0;units=units.filter(u=>{if(u.bs===2&&u.hp<=0){unitMap.delete(u.id);return false}return true});boss.parts=BOSS[boss.id].parts.map(([i,x,y])=>{const u=bossSpawn(i,boss.core.x,boss.core.y,2);u.off=[x,y];u.hp=T[i][2]*f;u.cd=1+Math.random();return u});boss.core.shut=true;bossPlace()}
function bossPlace(){const c=boss.core,ca=Math.cos(c.hull),sa=Math.sin(c.hull);for(const p of boss.parts){p.x=c.x+ca*p.off[0]-sa*p.off[1];p.y=c.y+sa*p.off[0]+ca*p.off[1];p.hull=c.hull}}
// 護衛：地上を歩ける所へ出す
function bossEscort(list,x,y){const cap=2+bossLv().esc+2*(rnd.x||0)+(boss.id==='fort'?2:0);if(NAV.dirty)buildNav();for(const i of list){if(units.filter(u=>u.team===1&&!u.bs).length>=cap)return;const a=Math.random()*6.28,q=clampPt({x:x+Math.cos(a)*(40+Math.random()*50),y:y+Math.sin(a)*(40+Math.random()*50)}),L=T[i][8]===1?1:0;let k=cellIdx(q.x,q.y);if(!airI(i)&&!(NAV.grid[L][k]>0))k=nearestOpen(L,k);if(k<0)continue;const p=airI(i)?q:cellPt(k),u=spawn(i,1,p.x,p.y);if(net.role)u.pl=4;bossDuty(u);effects.push({x:p.x,y:p.y,r:16,t:0,dur:.5,hit:1})}}
// 護衛の役目：ボスについて行く。要塞では、取られた発電所を取り返すか、残っている発電所を守る（自軍の工場へは向かわない）
function bossDuty(u){if(boss.id!=='fort'){u.order={k:'follow',uid:boss.core.id};return}const P=bases.map((b,k)=>({b,k})).filter(({b})=>b.type==='発電所'),lost=P.filter(({b})=>b.team!==1),L=lost.length?lost:P,{k}=L[Math.floor(Math.random()*L.length)];u.order=lost.length?{k:'capture',bid:k}:{k:'defend',bid:k}}
// 発電所の守備隊
function bossGuard(){if(boss.id!=='fort')return;for(const b of bases)if(b.type==='発電所'){b.team=1;b.by=-1;b.p=0;bossEscort([0,...(bossLv().esc>2?[1]:[])],b.x,b.y);for(const u of units)if(u.team===1&&!u.bs&&dist(u,b)<110)u.order={k:'defend',bid:bases.indexOf(b)}}miniDirty=true}

// ---------- 毎回の更新（ホスト・ソロ） ----------
// ボス本体と部位は普通の思考・移動をしない。自由行動の味方は、砲撃の予告から逃げる（命令中・直接操作中は逃げない）
function bossUnit(u,dt){if(u.bs){return true}const d=u.dodge;if(!d||u.team!==0)return false;if(elapsed>d.t||isDirect(u)||effOrder(u).k!=='free'||Math.hypot(d.x-u.x,d.y-u.y)<8){u.dodge=null;return false}if(elapsed<d.at)return false;move(u,d.x-u.x,d.y-u.y,dt);u.goalPt=null;return true}
function bossDodge(z){for(const u of units){if(u.team!==0||isAir(u)&&!z.air||effOrder(u).k!=='free')continue;const dx=u.x-z.x,dy=u.y-z.y,l=Math.hypot(dx,dy)||1,R=z.r+u.r+14;if(l>R)continue;const p=clampPt({x:z.x+dx/l*R,y:z.y+dy/l*R});u.dodge={...p,at:elapsed+.5+Math.random()*.7,t:elapsed+z.dur}}}
function bossZone(x,y,r,dmg,delay=0){const p=clampPt({x,y}),z={x:p.x,y:p.y,r,t:-delay,dur:bossLv().warn,dmg:dmg*bossLv().atk};boss.zones.push(z);bossDodge(z)}
function bossBlast(z){for(let k=0;k<5;k++)effects.push({x:z.x+(k?Math.cos(k*1.57)*z.r*.5:0),y:z.y+(k?Math.sin(k*1.57)*z.r*.5:0),r:z.r*(k?.45:.8),t:0,dur:.8,blast:1});
 for(const v of units){if(v.team!==0||isAir(v))continue;const d=bodyDist(v,z.x,z.y);if(d<z.r+v.r*.5)hurt(v,z.dmg*(1-.45*clamp(d/z.r,0,1)),1,net.role?4:null,B_MAIN)}
 bossCrush(z.x,z.y,z.r*.7)}
// 建物・木・岩をつぶす
function bossCrush(x,y,r){let n=0;for(const o of terrain)if(o.hp>0&&!o.forest&&Math.hypot(o.x-x,o.y-y)<r+o.r*.5){o.hp=0;n++}if(n)terrainBroken()}
function bossGunsFire(){const c=boss.core,D=boss.id,n=1+boss.phase,own=units.filter(u=>u.team===0&&!isAir(u)&&u.hp>0),pick=max=>{const L=own.filter(u=>dist(u,c)<max);if(!L.length)return null;let b=null,bs=-1;for(let k=0;k<4;k++){const u=L[Math.floor(Math.random()*L.length)],s=L.filter(v=>dist(u,v)<100).length+Math.random();if(s>bs){bs=s;b=u}}return b},near=(u,r)=>[u.x+(Math.random()-.5)*r+u.vx*1.2,u.y+(Math.random()-.5)*r+u.vy*1.2];
 if(D==='tank'){boss.guns=9.5-boss.phase;if(!boss.parts.some(p=>p.i===B_MAIN&&p.hp>0))return;for(let k=0;k<n;k++){const u=pick(1000);if(u)bossZone(...near(u,k?150:30),95,170,k*.45)}const m=boss.parts.find(p=>p.i===B_MAIN),z=boss.zones.at(-1);if(m&&z){m.a=Math.atan2(z.y-m.y,z.x-m.x);m.cd=1;m.lk=0}}
 else if(D==='fort'){boss.guns=13-boss.phase*1.5;for(let k=0;k<n+1;k++){const u=pick(9999);if(u)bossZone(...near(u,k?190:40),85,140,k*.35)}}
 else{boss.guns=7-boss.phase*.8;const a=c.hull;for(let k=0;k<2+n;k++)bossZone(c.x+Math.cos(a)*(k*105+20)+(Math.random()-.5)*60,c.y+Math.sin(a)*(k*105+20)+(Math.random()-.5)*110,75,130,k*.4)}}
function bossOpen(){const c=boss.core;boss.open=true;boss.t=BOSS[boss.id].open;c.shut=false;boss.zones=[];effects.push({x:c.x,y:c.y,r:120,t:0,dur:1,blast:1});
 if(boss.id==='air'){c.i=B_DOWN;c.r=BOSS_R[B_DOWN-BU];for(const p of boss.parts)p.hp=0;bossCrush(c.x,c.y,90);notify(0,'リヴァイアが墜落！ 地上部隊も本体を攻撃できます')}
 else notify(0,boss.id==='tank'?'炉心がむき出しに！ 本体を攻撃しましょう':'障壁と砲塔が止まりました！ 本体を攻撃しましょう')}
function bossClose(next){const c=boss.core,D=boss.id,L=bossLv();boss.open=false;if(next)boss.phase++;if(D==='air'){c.i=B_AIR;for(const u of units)if(u.team===0&&u.tgt===c.id)u.tgt=null;if(next)boss.pi=Math.max(1,boss.pi-3)}bossParts(next?.85:.55);boss.guns=4;bossGuard();
 const add=D==='tank'?[0,3,1,3]:D==='fort'?[3,1,4,3]:[7,3,7,2];bossEscort(add.slice(0,L.esc+boss.phase-1),c.x+(D==='fort'?-130:60),c.y);notify(0,next?`${T[c.i][0]}が${D==='air'?'再び浮上':'再起動'}！ 攻撃が激しくなります`:D==='air'?'リヴァイアが再び浮上しました':D==='tank'?'炉心が閉じました。もう一度部位を壊しましょう':'障壁が戻りました。もう一度発電所を占領しましょう')}
// 戻り値 true=決着
function bossTick(dt){money[1]=0;/* 敵は拠点を取っても生産しない */const c=boss.core,D=BOSS[boss.id],max=T[c.i][2],HQ=bases.find(b=>b.type==='司令部'&&b.home===0),floor=max*(2-boss.phase)/3;
 if(boss.open&&boss.phase<2&&c.hp<=floor){c.hp=floor;bossClose(true)}
 if(c.hp<=0){for(let k=0;k<7;k++)effects.push({x:c.x+(Math.random()-.5)*150,y:c.y+(Math.random()-.5)*110,r:70+Math.random()*40,t:-k*.02,dur:1.2,blast:1});for(const u of units)if(u.bs)u.hp=0;end(true);return true}
 // 移動
 const alive=boss.parts.filter(p=>p.hp>0),eng=boss.id!=='tank'||alive.some(p=>p.i===B_ENG);let hx=0,hy=0;
 if(D.speed&&!boss.open&&boss.pi<D.path.length){const[x,y]=D.path[boss.pi],dx=x*TILE-c.x,dy=y*TILE-c.y,l=Math.hypot(dx,dy);if(l<6)boss.pi++;else{const w=Math.atan2(dy,dx),da=angDiff(w,c.hull);c.hull+=clamp(da,-.35*dt,.35*dt);if(Math.abs(da)<.5){const s=D.speed*(eng?1:.4)*(1+.18*boss.phase)*dt;hx=dx/l*s;hy=dy/l*s;c.x+=hx;c.y+=hy;c.odo=(c.odo||0)+s}}}
 bossPlace();
 // 踏みつぶし・押しのけ
 if(boss.id!=='air'||boss.open)for(const v of units){if(v.bs||isAir(v))continue;const d=dist(v,c),R=c.r+v.r+2;if(d<R){const a=d>1?Math.atan2(v.y-c.y,v.x-c.x):v.id;v.x=clamp(c.x+Math.cos(a)*R,15,W-15);v.y=clamp(c.y+Math.sin(a)*R,15,H-15);if(v.team===0&&(hx||hy))hurt(v,45*bossLv().atk*dt,1,net.role?4:null,B_TANK)}}
 if(boss.id==='tank'&&(boss.cells-=dt)<0){boss.cells=.4;bossCrush(c.x,c.y,c.r+8)}
 // 部位の射撃
 if(!boss.open)/* 障壁が消えると砲塔も止まる */for(const p of alive){if(!T[p.i][5])continue;if((p.scan=(p.scan||0)-dt)<0){p.scan=.4;p.tgt=pickTarget(p,T[p.i][5])?.id??null}const e=p.tgt!=null&&unitMap.get(p.tgt);if(e&&e.hp>0&&dist(p,e)<T[p.i][5]){const q=lead(e,dist(p,e)/shotSpd(p.i)*.6);p.a+=clamp(angDiff(Math.atan2(q.y-p.y,q.x-p.x),p.a),-4*dt,4*dt);if(Math.abs(angDiff(Math.atan2(q.y-p.y,q.x-p.x),p.a))<.15)shoot(p,p.a)}}
 // 砲撃の予告と着弾
 if(!boss.open&&(boss.guns-=dt)<=0)bossGunsFire();for(const z of boss.zones){z.t+=dt;if(z.t>=z.dur)bossBlast(z)}boss.zones=boss.zones.filter(z=>z.t<z.dur);
 // 守りが破れたか
 if(!boss.open){const down=boss.id==='fort'?!bases.some(b=>b.type==='発電所'&&b.team===1):!alive.some(p=>boss.id==='tank'||p.i===B_PROP);if(down)bossOpen()}else if((boss.t-=dt)<=0)bossClose(false);
 // 護衛
 if((boss.esc-=dt)<=0){const L=bossLv();boss.esc=80-L.esc*8;const all={tank:[0,1,3,0],fort:[0,3,0,1],air:[0,7,0,3]}[boss.id].slice(0,Math.min(4,Math.ceil(L.esc/2)+(boss.phase>1?1:0)));const at=boss.id==='fort'?{x:c.x-120,y:c.y}:c;bossEscort(all,at.x,at.y)}
 // 自由行動の味方の集まる所：むき出しの本体、または動くボスの手前
 if((boss.open||boss.id!=='fort')&&HQ){const d=dist(HQ,c)||1,ax=(c.x-HQ.x)/d,ay=(c.y-HQ.y)/d,k=Math.min(d*.6,boss.open?250:320);front[0]={x:c.x-ax*k,y:c.y-ay*k,dx:ax,dy:ay,fx:c.x,fy:c.y}}
 // 発電所は中立の拠点と同じ10秒で占領できる
 for(const b of bases)if(b.type==='発電所'){if(b.team===1&&b.by===0&&b.p>(b.was||0))b.p+=dt;b.was=b.p}
 // 負け：司令部にとりつかれる／制限時間
 if(HQ&&boss.id!=='fort'){if(!boss.open&&dist(c,HQ)<150){if(!boss.hq)notify(0,'司令部が攻撃されています！ ボスを止めてください');boss.hq+=dt;HQ.by=1}else boss.hq=Math.max(0,boss.hq-dt*.5);if(boss.hq>0){HQ.by=1;HQ.p=Math.min(19.9,boss.hq/boss.hqMax*20)}if(boss.hq>=boss.hqMax){boss.why='司令部がボスに破壊されました';end(false);return true}}
 if(boss.limit){const was=boss.limit;boss.limit-=dt;for(const s of[180,60,30])if(was>s&&boss.limit<=s)notify(0,`殲滅砲の発射まで あと${s>=60?s/60+'分':s+'秒'}！`);if(boss.limit<=0){boss.why='殲滅砲で司令部が消し飛びました';end(false);return true}}
 return false}
// 命令「攻撃」の相手が守られている（または届かない）本体のとき：壊せる部位へ切り替え、無ければ近くで待つ
function bossAssault(u,e){const q=pickTarget(u,900,e,280);if(q){u.tgt=q.id;engagePos(u,q);return}u.tgt=pickTarget(u,T[u.i][5]*sgMul(u.team,'range'))?.id??null;const a=Math.atan2(u.y-e.y,u.x-e.x),R=e.r+190;if(dist(u,e)>R+60){const p=clampPt({x:e.x+Math.cos(a)*R,y:e.y+Math.sin(a)*R});setDest(u,p.x,p.y,30)}else if(u.tgt==null)clearDest(u)}
// 参加者へ送る状態
function bossSnap(){return[boss.id,boss.phase,boss.open?1:0,r1(boss.t),boss.core.id,r1(boss.hq),Math.ceil(boss.limit),boss.zones.map(z=>[Math.round(z.x),Math.round(z.y),z.r,r2(z.t),z.dur])]}
function bossApply(a){if(!Array.isArray(a)||!Object.hasOwn(BOSS,a[0]))return;const[id,phase,open,t,cid,hq,limit,zs]=a;boss={id,phase,open:!!open,t,hq,limit,hqMax:id==='air'?25:20,core:unitMap.get(cid)||boss?.core||null,zones:(zs||[]).map(([x,y,r,t,dur])=>({x,y,r,t,dur})),parts:[]};for(const u of units)if(bossI(u.i)){u.bs=T[u.i].boss;u.r=BOSS_R[u.i-BU];if(u.bs===2)boss.parts.push(u);u.shut=u.bs===1&&!boss.open}}

// ---------- 描画 ----------
// 絵は assets/bosses/<名前>.png（右向き・透過）を BOSS_ART に書くと差し替わる。無い間はコードで描く（ASSETS.md「ボス」）
const BOSS_ART={},bossImg={};for(const n in BOSS_ART){const im=new Image();im.onload=()=>bossImg[n]=im;im.src='assets/bosses/'+n+'.png?v='+VERSION}
const BK='#171a1c',bPoly=(x,p,f,lw=3)=>{x.beginPath();p.forEach(([a,b],k)=>k?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=f;x.fill();if(lw){x.strokeStyle=BK;x.lineWidth=lw;x.lineJoin='round';x.stroke()}},bBox=(x,a,b,w,h,f,lw=2,r=3)=>{x.beginPath();x.roundRect(a,b,w,h,r);x.fillStyle=f;x.fill();if(lw){x.strokeStyle=BK;x.lineWidth=lw;x.stroke()}},bDisc=(x,a,b,r,f,lw=2)=>{x.beginPath();x.arc(a,b,r,0,7);x.fillStyle=f;x.fill();if(lw){x.strokeStyle=BK;x.lineWidth=lw;x.stroke()}},bGrad=(x,h,...c)=>{const q=x.createLinearGradient(0,-h,0,h);c.forEach((v,k)=>q.addColorStop(k/(c.length-1),v));return q},bRivet=(x,p)=>{x.fillStyle='#0006';for(const[a,b]of p){x.beginPath();x.arc(a,b,1.6,0,7);x.fill()}},bStripe=(x,a,b,w,h)=>{x.save();x.beginPath();x.rect(a,b,w,h);x.clip();x.fillStyle='#d9a62c';x.fillRect(a,b,w,h);x.strokeStyle='#22231f';x.lineWidth=5;for(let k=-h;k<w+h;k+=13){x.beginPath();x.moveTo(a+k,b+h);x.lineTo(a+k+h,b);x.stroke()}x.restore();x.strokeStyle=BK;x.lineWidth=1.5;x.strokeRect(a,b,w,h)};
const BOSS_DRAW={
 [B_TANK](x){// 履帯4本・箱形の車体・赤い装甲・炉心の井戸
  for(const s of[-1,1]){for(const[a,w]of[[-92,82],[-2,92]]){bBox(x,a,s*62-17,w,34,'#2b2c2a',3,8);x.fillStyle='#45463f';for(let k=a+6;k<a+w-6;k+=9)x.fillRect(k,s*62-14,4,28)}}
  bPoly(x,[[104,-22],[104,22],[84,46],[-92,46],[-104,30],[-104,-30],[-92,-46],[84,-46]],bGrad(x,46,'#8b8d86','#6d6f69','#4e504b'));
  for(const s of[-1,1]){bPoly(x,[[92,s*18],[74,s*41],[20,s*43],[20,s*30],[66,s*28],[80,s*12]],'#a13529',2);bPoly(x,[[-20,s*43],[-86,s*43],[-97,s*30],[-97,s*22],[-20,s*24]],'#a13529',2);bBox(x,-14,s*37-6,28,12,'#54564f',2)}
  bStripe(x,92,-16,9,32);bBox(x,-34,-20,66,40,'#5d605a',2,6);bDisc(x,-4,0,17,'#33332f',3);x.strokeStyle='#ffffff20';x.lineWidth=2;x.beginPath();x.moveTo(-88,-42);x.lineTo(80,-42);x.stroke();bRivet(x,[[-84,-14],[-84,14],[-66,-36],[-46,-36],[-66,36],[-46,36],[40,-37],[60,-36],[40,37],[60,36],[88,0]])},
 [B_FORT](x){const o=(r,q=0)=>Array.from({length:8},(_,k)=>[Math.cos(k*.7854+.3927+q)*r,Math.sin(k*.7854+.3927+q)*r]);
  bPoly(x,o(112),bGrad(x,110,'#7d7c74','#5f5e58','#45443f'),4);bPoly(x,o(98),'#8d8b80',2);for(let k=0;k<4;k++){x.save();x.rotate(k*Math.PI/2+.7854);bBox(x,64,-23,46,46,'#6a6962',3,6);bBox(x,70,-17,34,34,'#4f4e49',2,4);x.restore()}
  for(let k=0;k<4;k++){x.save();x.rotate(k*Math.PI/2);bPoly(x,[[60,-26],[101,-18],[101,18],[60,26]],'#a13529',2);bBox(x,76,-9,20,18,'#54534d',2);x.restore()}
  bPoly(x,o(64),bGrad(x,64,'#a5a398','#7a786f'),3);bPoly(x,o(48),'#5b5a55',2);bStripe(x,-46,-6,14,12);bStripe(x,32,-6,14,12);bDisc(x,0,0,27,'#33332f',3);bRivet(x,[[0,-56],[0,56],[56,0],[-56,0],[40,-40],[-40,40],[40,40],[-40,-40]])},
 [B_AIR](x){// 気嚢ではなく装甲の飛行船：細長い胴・左右の翼・尾翼
  for(const s of[-1,1]){bPoly(x,[[62,s*20],[48,s*88],[-46,s*102],[-40,s*22]],bGrad(x,100,'#6f7680','#565c66','#6f7680'));bPoly(x,[[40,s*70],[36,s*84],[-40,s*95],[-40,s*80]],'#a13529',2);bPoly(x,[[-70,s*12],[-98,s*52],[-116,s*52],[-108,s*10]],'#5c626c',2)}
  bPoly(x,[[118,0],[106,-19],[70,-33],[-60,-33],[-106,-18],[-116,0],[-106,18],[-60,33],[70,33],[106,19]],bGrad(x,34,'#a4abb5','#7b828d','#525862'));
  x.strokeStyle='#0003';x.lineWidth=2;for(const a of[-62,-30,34,64]){x.beginPath();x.moveTo(a,-31);x.lineTo(a,31);x.stroke()}bPoly(x,[[-88,-5],[-88,5],[-26,10],[-26,-10]],'#a13529',2);bPoly(x,[[106,-9],[111,0],[106,9],[94,11],[94,-11]],'#9fd0dd',2);bDisc(x,2,0,21,'#33353a',3);bStripe(x,44,-7,14,14);bRivet(x,[[-70,-22],[-70,22],[24,-26],[24,26],[80,-20],[80,20]])}};
BOSS_DRAW[B_DOWN]=BOSS_DRAW[B_AIR];
const bossCv={};function bossBody(i){if(bossCv[i])return bossCv[i];const c=document.createElement('canvas');c.width=c.height=520;const x=c.getContext('2d');x.scale(2,2);x.translate(130,130);BOSS_DRAW[i](x);return bossCv[i]=c}
const BOSS_ART_KEY=i=>['tank','tank_main','gun','aa','tank_engine','fort','air','air','air_engine','air_gun'][i-BU];
function bossShape(x,i,hull,a,u){const im=bossImg[BOSS_ART_KEY(i)],full=T[i].boss===1,s=full?260:im?70:0;if(full||im){x.save();x.rotate(full||i===B_ENG||i===B_PROP?hull:a);if(im)x.drawImage(im,-s/2,-s/2,s,s);else x.drawImage(bossBody(i),-130,-130,260,260);if(full&&i===B_DOWN){x.fillStyle='#0004';x.beginPath();x.ellipse(0,0,112,30,0,0,7);x.fill()}x.restore();if(full)bossCoreGlow(x,u);return}
 const kick=u&&T[i][6]?clamp((u.cd/T[i][6]-.7)/.3,0,1)*5:0;x.save();
 if(i===B_ENG){x.rotate(hull);bBox(x,-20,-26,38,52,'#4a4b47',3,6);for(const s of[-14,0,14]){bBox(x,-15,s-5,28,10,'#22231f',1.5,4);x.fillStyle=`rgba(255,${120+40*Math.sin(elapsed*9+s)|0},40,.85)`;x.fillRect(-12,s-2,18,4)}bBox(x,-28,-20,9,11,'#33332f',2);bBox(x,-28,9,9,11,'#33332f',2)}
 else if(i===B_PROP){x.rotate(hull);bBox(x,-20,-12,42,24,'#5b616b',3,9);bBox(x,-26,-7,9,14,'#e08a33',2,3);x.fillStyle='#a13529';x.fillRect(-4,-10,7,20);x.save();x.translate(22,0);x.globalAlpha*=.5;x.fillStyle='#dfe8ee';x.beginPath();x.ellipse(0,0,4,26,0,0,7);x.fill();x.globalAlpha*=1.6;x.fillStyle='#20262b';const w=Math.sin(elapsed*31)*25;x.fillRect(-2,-Math.abs(w),4,Math.abs(w)*2);x.restore()}
 else{x.rotate(a);x.translate(-kick,0);if(i===B_MAIN){for(const s of[-9,9]){bBox(x,16,s-5,62,10,'#5a5c57',2.5,2);bBox(x,70,s-6.5,13,13,'#3b3c38',2.5,2)}bPoly(x,[[26,-17],[26,17],[8,27],[-22,24],[-29,12],[-29,-12],[-22,-24],[8,-27]],bGrad(x,27,'#9b9d95','#6f716b','#50524d'));bPoly(x,[[2,-18],[2,18],[-17,16],[-17,-16]],'#a13529',2);bDisc(x,-6,0,7,'#3b3c38',2)}
  else if(i===B_AA){for(const s of[-10,-4,4,10])bBox(x,8,s-1.5,27,3,'#33342f',1,1);bDisc(x,0,0,17,bGrad(x,17,'#92948c','#5a5c57'),3);bBox(x,-9,-9,17,18,'#a13529',2);bDisc(x,-1,0,4,'#9fd0dd',1.5)}
  else{bBox(x,10,-4,34,8,'#5a5c57',2,2);if(i===B_POD)bBox(x,10,5,27,5,'#3b3c38',1.5,2);bDisc(x,0,0,18,bGrad(x,18,'#9b9d95','#5a5c57'),3);bPoly(x,[[9,-9],[9,9],[-10,11],[-10,-11]],'#a13529',2);bDisc(x,-1,0,4,'#33332f',1.5)}}
 x.restore()}
// 炉心：守られている間は暗い赤、むき出しの間は明るく脈打つ
function bossCoreGlow(x,u){const open=!!u&&!u.shut,ph=.5+.5*Math.sin(elapsed*(open?9:2.5)),r=open?25+5*ph:13,q=x.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,open?'#fff6c8':'#b0402a');q.addColorStop(.45,open?'#ffb13b':'#7a2418');q.addColorStop(1,'#ff3a0000');x.save();x.globalAlpha=open?1:.7+.3*ph;x.fillStyle=q;x.beginPath();x.arc(0,0,r,0,7);x.fill();x.restore()}
// 地面：影・砲撃の予告（外側の輪に向かって内側が満ちたら着弾）・要塞の送電線
function bossGround(tl){const c=boss.core;if(!c||c.hp<=0)return;const px=1/cam.z;g.save();if(boss.id==='air'&&!boss.open){g.fillStyle='#0005';g.beginPath();g.ellipse(c.x+18,c.y+24,112,70,0,0,7);g.fill()}
 if(boss.id==='fort')for(const b of bases)if(b.type==='発電所'&&b.team===1){g.strokeStyle='#59d8ff';g.globalAlpha=.35+.2*Math.sin(elapsed*5+b.x);g.lineWidth=Math.max(3,3*px);g.setLineDash([16,12]);g.lineDashOffset=-elapsed*40;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(c.x,c.y);g.stroke();g.setLineDash([])}
 for(const z of boss.zones){if(z.t<0)continue;const k=clamp(z.t/z.dur,0,1),bl=k>.7&&Math.sin(elapsed*30)>0;g.globalAlpha=.2;g.fillStyle='#ff2a14';g.beginPath();g.arc(z.x,z.y,z.r,0,7);g.fill();g.globalAlpha=.34;g.beginPath();g.arc(z.x,z.y,z.r*k,0,7);g.fill();g.globalAlpha=1;g.lineWidth=Math.max(3,2.5*px);g.strokeStyle=bl?'#fff':'#ff4a30';g.beginPath();g.arc(z.x,z.y,z.r,0,7);g.stroke()}g.restore()}
// 上：守りの膜・注意の印
function bossOver(tl){const c=boss.core;if(!c||c.hp<=0||!running)return;const px=1/cam.z,y=c.y-ALT[c.i]/tl;g.save();g.translate(c.x,y);
 if(!boss.open&&boss.id==='fort'){const ph=.5+.5*Math.sin(elapsed*3),q=g.createRadialGradient(0,0,60,0,0,132);q.addColorStop(0,'#59d8ff00');q.addColorStop(1,'#59d8ff66');g.fillStyle=q;g.beginPath();g.arc(0,0,132,0,7);g.fill();g.strokeStyle='#bff2ff';g.globalAlpha=.5+.4*ph;g.lineWidth=Math.max(3,2*px);g.stroke()}
 if(boss.open){const ph=(elapsed*1.2)%1;g.strokeStyle='#ffdf70';g.globalAlpha=1-ph;g.lineWidth=Math.max(4,3*px);g.beginPath();g.arc(0,0,60+ph*70,0,7);g.stroke()}g.restore();
 // 壊す相手の印：引いた画面でも分かるよう、画面上の大きさを一定にする
 const mark=(x,y)=>{const b=4*Math.abs(Math.sin(elapsed*3));g.save();g.translate(x,y);g.scale(px,px/tl);g.translate(0,-b);g.beginPath();g.moveTo(0,0);g.lineTo(-8,-12);g.lineTo(8,-12);g.closePath();g.fillStyle='#ffdf70';g.strokeStyle='#2a1a08';g.lineWidth=3;g.stroke();g.fill();g.restore()};
 if(boss.open)mark(c.x,y-70);else if(boss.id==='fort'){for(const b of bases)if(b.type==='発電所'&&b.team===1)mark(b.x,b.y-58)}else for(const p of boss.parts)if(p.hp>0&&(boss.id==='tank'||p.i===B_PROP))mark(p.x,p.y-ALT[p.i]/tl-p.r-14)}
function bossMini(sx,sy,k){const c=boss.core;for(const z of boss.zones)if(z.t>=0){mg.strokeStyle='#ff4a30';mg.lineWidth=k;mg.beginPath();mg.arc(z.x*sx,z.y*sy,z.r*sx,0,7);mg.stroke()}if(!c||c.hp<=0)return;const r=5*k;mg.fillStyle=boss.open?'#ffdf70':'#ff3a28';mg.strokeStyle='#15130a';mg.lineWidth=1.5*k;mg.beginPath();for(let j=0;j<10;j++){const a=j*.6283-1.571,q=j%2?r*.5:r*1.15;mg.lineTo(c.x*sx+Math.cos(a)*q,c.y*sy+Math.sin(a)*q)}mg.closePath();mg.stroke();mg.fill()}
// 画面上の札：名前・残りHP（3段階の目盛り）・今やること。将軍の顔とミニマップの間、狭ければ顔の下
const bossEl=document.getElementById('bossBar');let bossPos=0;
bossBarEnd=()=>bossEl.style.display==='block'?bossEl.getBoundingClientRect().bottom:0;
const bossClock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function bossGoal(){if(boss.hq>0&&!boss.open)return['司令部が破壊されるまで '+Math.max(0,Math.ceil(boss.hqMax-boss.hq))+'秒','warn'];if(boss.open)return[(boss.id==='tank'?'炉心がむき出し！':boss.id==='fort'?'障壁が消えた！':'墜落中！')+' 本体を攻撃 あと'+Math.ceil(boss.t)+'秒','open'];
 if(boss.id==='fort'){const n=bases.filter(b=>b.type==='発電所'&&b.team===1).length;return[`歩兵で発電所を占領 残り${n}`,'']}const need=boss.parts.filter(p=>p.hp>0&&(boss.id==='tank'||p.i===B_PROP)).length;return[(boss.id==='tank'?'部位をすべて壊す 残り':'エンジンを壊す 残り')+need,'']}
bossHud=function(){const c=boss&&boss.core,on=running&&c&&panel.style.display==='none';if(!on){if(bossEl.style.display!=='none')bossEl.style.display='none';return}
 if(!bossEl.firstChild)bossEl.innerHTML='<div class="bbTop"><b></b><i></i></div><div class="bbHp"><u></u></div><span></span>';const[t,k]=bossGoal(),set=(e,v)=>{if(e.textContent!==v)e.textContent=v},q=s=>bossEl.querySelector(s),pc=clamp(c.hp/T[c.i][2],0,1);
 set(q('b'),BOSS[boss.id].n);set(q('i'),boss.limit?'殲滅砲 '+bossClock(boss.limit):Math.ceil(pc*100)+'%');q('u').style.width=pc*100+'%';set(q('span'),t);if(bossEl.className!==k)bossEl.className=k;const now=performance.now(),first=bossEl.style.display!=='block';if(first)bossEl.style.display='block';
 if(first||now-bossPos>300){bossPos=now;const f=document.getElementById('sgFace').getBoundingClientRect(),m=(mini.style.display==='block'?mini:miniBtn).getBoundingClientRect(),top=hudEl.getBoundingClientRect().bottom+6,l=(f.width?f.right:0)+8,r=Math.min(m.width?m.left:innerWidth,rangeBtn.style.display==='block'?rangeBtn.getBoundingClientRect().left:innerWidth)-8,fit=r-l>=200,w=Math.min(420,fit?r-l:innerWidth-16);bossEl.style.width=w+'px';bossEl.style.left=(fit?clamp((innerWidth-w)/2,l,r-w):(innerWidth-w)/2)+'px';bossEl.style.top=(fit?top:Math.max(top,f.bottom+6,m.bottom+6))+'px'}};

// ---------- 画面 ----------
let bossOpt={id:'tank',diff:'初級'};
const bossRec=()=>{try{const o=JSON.parse(localStorage.tcBoss||'{}');return o&&typeof o==='object'?o:{}}catch{return{}}},bossBest=(id,diff,coop)=>{const v=+bossRec()[id+(coop?'Coop':'')]?.[diff];return v>0?v:0};
function bossPaint(){for(const e of panel.querySelectorAll('canvas[data-boss]')){const D=BOSS[e.dataset.boss],x=e.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,e.width,e.height);x.translate(e.width/2,e.height/2);x.scale(e.width/270,e.width/270);x.save();bossShape(x,D.core,0,0,{shut:true});x.restore();for(const[i,a,b]of D.parts){x.save();x.translate(a,b);bossShape(x,i,0,0,null);x.restore()}}}
const bossPick=(host='')=>`<div class="bossCards">${Object.entries(BOSS).map(([k,D])=>{const on=(host?rnd.st.boss:bossOpt.id)===k;return`<button class="bossCard${on?' on':''}" aria-pressed="${on}" onclick="bossSet('id','${k}')"><canvas data-boss="${k}" width="300" height="230"></canvas><b>${D.n}</b><small>${DIFF_KEYS.map(d=>bossBest(k,d,!!host)?`${d} ${bossClock(bossBest(k,d,!!host))}`:'').filter(Boolean).join('・')||'未撃破'}</small></button>`}).join('')}</div><div class="bossLv" role="group" aria-label="ボスの強さ">${DIFF_KEYS.map(d=>{const on=(host?rnd.st.diff:bossOpt.diff)===d;return`<button class="${on?'on':''}" aria-pressed="${on}" onclick="bossSet('diff','${d}')">${d}</button>`}).join('')}</div>`;
const bossInfo=id=>{const D=BOSS[id];return`<div class="bossInfo"><h3>${D.n}</h3><p>${D.d}。</p><p><b>倒し方</b>　${D.tip}</p><p><b>負け</b>　${D.lose}。部隊が全滅して、もう出せないときも負けです。</p></div>`};
// 選んだボス・強さ。部屋ではホストだけが変えられる
function bossSet(k,v){if(running)return;if(net.role){if(net.role!=='host'||rnd?.kind!=='boss')return;rnd.st=bossStage(k==='id'?v:rnd.st.boss,k==='diff'?v:rnd.st.diff);bossOpt={id:rnd.st.boss,diff:rnd.st.diff};rndApply();rndNetSync(true);return}bossOpt[k]=v;bossMenu()}
function bossMenu(){if(running||net.role)return;const sg=rnd?.kind==='boss'?rnd.shogun:'';rndRestore();if(!rndOpt.sg&&rndOpt.sg0===undefined){rndOpt.sg0=1;if(sgCanChoose('shogun',cfg.shogun,false))rndOpt.sg=cfg.shogun}
 show(`<h2>ボス戦</h2><p>巨大な敵に挑みます。資金30,000・出撃8体で始まり、弱点を突かないと倒せません。</p>${bossPick()}${bossInfo(bossOpt.id)}<button class="rndSg" onclick="rndSgMenu('bossMenu()')" aria-label="ショーグンを変更">${rndSgInfo(rndOpt.sg)}<i>変更</i></button><p class="bossGo"><button class="on" onclick="bossGo()">編成へ</button><button onclick="bossCoop()">協力部屋を作る</button><button onclick="onlineMenu()">部屋コードで参加</button><button onclick="menu()">戻る</button></p>`);bossPaint()}
function bossGo(){const picks=bossOpt.picks||[];rndEnter({kind:'boss',n:1,perks:{},shogun:sgPick(rndOpt.sg),picks,st:bossStage(bossOpt.id,bossOpt.diff)});rndForm()}
function bossCoop(){if(running||net.role)return;rndRestore();rndEnter({kind:'boss',room:true,n:1,perks:{},shogun:sgPick(rndOpt.sg),picks:[],offer:null,votes:{},st:bossStage(bossOpt.id,bossOpt.diff)});rndMine=null;netHost()}
const bossBriefHTML=()=>bossInfo(rnd.st.boss);
function bossLobbyHTML(){const host=net.role==='host';setTimeout(bossPaint);return`<h2>協力のボス戦</h2><p class="coopBanner">味方が最大4人で、1体のボスに挑みます。1人増えるごとに資金が12,000、出撃枠が3体増え、ボスも硬くなります。${host?`<br>部屋コード <b class="rndBest">${net.code}</b>（参加する人に伝えてください）`:''}</p>${host?bossPick('host'):`<p>強さ <b>${rnd.st.diff}</b></p>`}${bossInfo(rnd.st.boss)}`}
// 結果：撃破タイムの記録は、ソロと協力で別
function bossEndHTML(win){const s=rnd.st,coop=!!net.role,D=BOSS[s.boss],t=Math.max(1,Math.floor(elapsed)),head=`<h2>${D.n}（${s.diff}）${win?'撃破！':'に敗北'}</h2>`;bossOpt.picks=coop?bossOpt.picks:rnd.picks;
 if(!win){const pc=boss?.core?Math.ceil(clamp(boss.core.hp/T[boss.core.i][2],0,1)*100):0;return head+`<p>${boss?.why?boss.why+'。':''}ボスの残りHP <b class="rndBest">${pc}%</b></p>`}
 const old=bossBest(s.boss,s.diff,coop),rec=!old||t<old;if(rec)try{const o=bossRec(),k=s.boss+(coop?'Coop':'');o[k]={...o[k],[s.diff]:t};localStorage.tcBoss=JSON.stringify(o)}catch{}
 return head+`<p>撃破タイム <b class="rndBest">${bossClock(t)}</b>${rec?'　最速記録！':`<br><small>最速記録 ${bossClock(old)}</small>`}</p>`}
