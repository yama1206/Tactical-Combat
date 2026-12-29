// ランダム戦・連戦モード。戦場は自作マップと同じパネルの文字列で作り、MAPS['rnd:map'] に登録して遊ぶ。
// 進行中の状態は rnd（index.html で宣言）。試合の設定（ROOM_KEYS）は rnd.saved に退避し、終わったら元へ戻す。
'use strict';
const RND_MAP='rnd:map',RND_PERK_MAX=5;
// 連戦の強化。mul=軍の倍率に1段階ごとに掛ける [項目,倍率]、max=重ねられる回数
const RND_PERKS={
 atk:{n:'火力訓練',ic:'攻',d:'攻撃力 +8%',mul:['atk',1.08]},
 def:{n:'装甲強化',ic:'守',d:'受けるダメージ -7%',mul:['def',.93]},
 spd:{n:'機動訓練',ic:'速',d:'移動速度 +8%',mul:['spd',1.08]},
 cd:{n:'速射訓練',ic:'射',d:'攻撃間隔 -7%',mul:['cd',.93]},
 range:{n:'照準器',ic:'遠',d:'射程 +6%',mul:['range',1.06],max:3},
 cost:{n:'量産体制',ic:'産',d:'戦闘中の生産費 -8%',mul:['cost',.92],max:4},
 inc:{n:'補給線',ic:'収',d:'拠点収入 +15%',mul:['inc',1.15]},
 rep:{n:'整備班',ic:'修',d:'修理速度 +30%',mul:['rep',1.3],max:3},
 cap:{n:'占領部隊',ic:'占',d:'占領速度 +25%',mul:['cap',1.25],max:3},
 funds:{n:'軍資金',ic:'金',d:'毎回の初期資金 +3,000'},
 slot:{n:'増援枠',ic:'隊',d:'同時に出撃できる数 +1、保有上限 +2',max:3},
 gauge:{n:'作戦準備',ic:'策',d:'作戦ゲージ +2 で開始',max:3},
 // 秘策（card）：戦い方が変わる強化。大きな効果 d と代償 b が組で、1つずつ・合わせて RND_CARD_MAX 枚まで。
 // fx=[項目,倍率,対象の兵種]（対象なしは全部隊）。どの秘策でも、歩兵の生産・占領・拠点収入が止まることはない（詰み防止）
 swarm:{n:'人海戦術',ic:'群',card:1,max:1,d:'歩兵系の生産費 -50%・攻撃 +40%、出撃枠 +4',b:'車両の生産費 +40%',fx:[['cost',.5,'inf'],['atk',1.4,'inf'],['cost',1.4,'veh']],deploy:4,cap:4},
 armor:{n:'機甲師団',ic:'甲',card:1,max:1,d:'戦車の生産費 -40%・攻撃 +20%',b:'歩兵系の攻撃 -20%',fx:[['cost',.6,'tank'],['atk',1.2,'tank'],['atk',.8,'inf']]},
 wings:{n:'空の覇者',ic:'空',card:1,max:1,d:'航空機の生産費 -50%・攻撃 +30%',b:'車両の攻撃 -15%',fx:[['cost',.5,'air'],['atk',1.3,'air'],['atk',.85,'veh']]},
 elite:{n:'少数精鋭',ic:'鋭',card:1,max:1,d:'全部隊の攻撃 +50%・受けるダメージ -30%',b:'出撃枠 -4',fx:[['atk',1.5],['def',.7]],deploy:-4},
 blitz:{n:'電撃戦',ic:'雷',card:1,max:1,d:'移動速度 +40%・占領速度 +100%',b:'受けるダメージ +30%',fx:[['spd',1.4],['cap',2],['def',1.3]]},
 glass:{n:'捨て身',ic:'刃',card:1,max:1,d:'全部隊の攻撃 +60%',b:'受けるダメージ +35%',fx:[['atk',1.6],['def',1.35]]},
 fort:{n:'要塞化',ic:'砦',card:1,max:1,d:'自軍の拠点の近くで受けるダメージ -60%',b:'移動速度 -10%',fx:[['spd',.9]]},
 snipe:{n:'遠距離主義',ic:'狙',card:1,max:1,d:'全部隊の射程 +30%',b:'移動速度 -10%',fx:[['range',1.3],['spd',.9]]},
 loot:{n:'戦利品',ic:'奪',card:1,max:1,no:'rush',d:'敵を倒すと、その生産費の50%を獲得',b:'拠点収入 -40%',fx:[['inc',.6]]},
 field:{n:'野戦整備',ic:'癒',card:1,max:1,d:'8秒間攻撃を受けなければ、どこでも無料でHPが回復',b:'拠点での修理速度 -60%',fx:[['rep',.4]]},
 boom:{n:'道連れ',ic:'爆',card:1,max:1,d:'倒された部隊が爆発し、まわりの敵に大ダメージ',b:'受けるダメージ +5%',fx:[['def',1.05]]},
 order:{n:'将軍の本領',ic:'将',card:1,max:1,d:'作戦ゲージが3倍の速さでたまる',b:'全部隊の攻撃 -10%',fx:[['gauge',3],['atk',.9]]},
 rush:{n:'全額前借り',ic:'借',card:1,max:1,no:'loot',d:'毎回の初期資金 +10,000',b:'拠点収入 -50%',fx:[['inc',.5]],funds:10000}};
const RND_CARD_MAX=4,RND_FORT_R=150,RND_BOOM_R=95,RND_CALM=8,RND_GROUP={inf:i=>T[i][8]===0,veh:i=>T[i][8]===1,tank:i=>i===3||i===4,air:i=>airI(i)};
const rndCards=()=>Object.keys(rnd.perks).filter(k=>RND_PERKS[k].card),rndHas=k=>rnd?.kind==='run'&&!!rnd.perks[k];
const RND_ARMY={歩兵部隊:[0,0,1,0,1,2],機動部隊:[2,3,14,0,2],機甲部隊:[3,3,4,3,2],砲兵部隊:[5,5,3,1,6],航空部隊:[7,8,9,7,6],混成部隊:[0,1,2,3,5,6,7],海上部隊:[10,11,12,13,16,10]};
// 地形の種類。n=名前の候補、p=組み合わせる地形の部品（省略時は種類の名前そのもの）、sea=海と港がある、big=24×16以上だけ。最初の9つ（RND_OLD）は v0.86 まで
const RND_THEME={river:{n:['渡河点','大橋','川岸']},twin:{n:['中州','双子川','三角州']},ridge:{n:['峠','関門','尾根']},lakes:{n:['湖畔','沼地','水郷']},forest:{n:['樹海','深い森','木立']},town:{n:['市街','廃都','工業地帯']},plain:{n:['平原','草原','丘']},coast:{n:['海岸','入り江','湾岸'],sea:1,big:1},inland:{n:['内海','環礁湖','海峡'],sea:1,big:1},
 wide:{n:['大河','長江','大川']},peak:{n:['霊峰','独立峰','火山']},riverTown:{n:['水の都','橋の街','川辺の街'],p:['river','town']},riverForest:{n:['密林の川','渓流','清流の森'],p:['river','forest']},riverRidge:{n:['渓谷','峡谷','谷川'],p:['river','ridge']},twinTown:{n:['運河の街','中州の街','水路街'],p:['twin','town']},twinForest:{n:['湿地林','緑の中州','川辺林'],p:['twin','forest']},lakesForest:{n:['湿原','隠れ湖','森の湖'],p:['lakes','forest']},lakesRidge:{n:['高原湖','火口湖','山上湖'],p:['lakes','ridge']},ridgeForest:{n:['山林','深山','樹林帯'],p:['ridge','forest']},ridgeTown:{n:['鉱山町','山城','砦の街'],p:['ridge','town']},peakForest:{n:['神域','聖なる山','山麓'],p:['peak','forest']},wideTown:{n:['大橋の街','川向こうの街','両岸の街'],p:['wide','town']},
 bay:{n:['湾','浦','船だまり'],sea:1},strait:{n:['水道','瀬戸','海の門'],sea:1},isthmus:{n:['地峡','半島','海の回廊'],sea:1,big:1},atoll:{n:['孤島の海','多島海','離れ小島'],p:['inland','isle'],sea:1,big:1},estuary:{n:['河口','河口港','汽水域'],p:['river','coast'],sea:1,big:1},lagoon:{n:['潟','干潟','潟湖'],p:['lakes','coast'],sea:1,big:1},cliff:{n:['断崖','岬','岩壁の海'],p:['ridge','coast'],sea:1,big:1},coastTown:{n:['港町','軍港','貿易港'],p:['coast','town'],sea:1,big:1},coastForest:{n:['海辺の森','防風林','緑の海岸'],p:['coast','forest'],sea:1,big:1},inlandTown:{n:['湾岸都市','内海の港町','環状港'],p:['inland','town'],sea:1,big:1},bayTown:{n:['港湾都市','湾口の街','造船所'],p:['bay','town'],sea:1},bayForest:{n:['隠れ港','静かな湾','森の入り江'],p:['bay','forest'],sea:1},straitTown:{n:['海峡都市','海橋の街','関所の港'],p:['strait','town'],sea:1}};
const RND_CLASSIC=Object.keys(RND_THEME); // v0.92までの日替わり戦場を再現
Object.assign(RND_THEME,{
 airRelay:{front:'air',n:['空の中継地','飛行場列島','空輸航路']},
 airFort:{front:'air',n:['孤立工業島','洋上要塞','空挺作戦']},
 airWings:{front:'air',n:['双翼諸島','南北飛行場','二つの滑走路']},
 navyChain:{front:'navy',sea:1,n:['群島航路','泊地群','中継港']},
 navyFort:{front:'navy',sea:1,n:['要塞島海戦','封鎖海峡','軍港島']},
 navyGulf:{front:'navy',sea:1,n:['大湾海戦','外洋航路','大艦隊戦']}
});
const RND_OLD=['river','twin','ridge','lakes','forest','town','plain','coast','inland'],rndParts=k=>RND_THEME[k]?.p||[k];
const RND_WORD=['暁の','嵐の','霧の','名もなき','北風の','赤土の','静かな','忘れられた','夕映えの','鉄の','白銀の','遠雷の'];
const rndSeed=()=>(Math.random()*4294967296)>>>0;
function rndRng(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rndOf=(R,a)=>a[Math.floor(R()*a.length)];

// ---------- 地形の生成 ----------
// 大きさは TILE_SIZES から読むので、広いサイズが増えてもそのまま使える（道・拠点・森の数は面積に比例）
// 離島戦は陸路の代わりに、本島内の移動・全島への上陸・港間の航路を検査する。
function rndIslandOk(d){
 const [w,h]=TILE_SIZES[d.sz],navy=d.front==='navy',ports=d.b.filter(q=>q[3]===4);
 if(navy?ports.length<4:ports.length)return false;
 const around=i=>[i-w,i+w,i%w?i-1:-1,i%w<w-1?i+1:-1].filter(j=>j>=0&&j<w*h);
 const sea=i=>d.t[i]==='s',land=i=>'.rt'.includes(d.t[i]),idx=([x,y])=>x+w*y;
 function flood(i,ok){
  const seen=new Set([i]);for(const p of seen)for(const j of around(p))if(ok(j))seen.add(j);
  return seen
 }
 const water=flood(d.t.indexOf('s'),sea);
 if(water.size<w*h*.45)return false;
 if(navy){
  // 1マスの水路では船体の余裕がない。2×2の海をずらして全港を結べること。
  const block=i=>[i,i+1,i+w,i+w+1],wide=i=>i%w<w-1&&block(i).every(sea);
  const start=[...water].find(wide);
  if(start===undefined)return false;
  const lanes=new Set();
  for(const i of flood(start,wide))for(const j of block(i))lanes.add(j);
  if(ports.some(b=>!around(idx(b)).some(i=>lanes.has(i))))return false
 }
 for(const t of [0,1]){
  const own=d.b.filter(b=>b[2]===t),home=flood(idx(own.find(b=>b[3]===0)),land);
  if(d.b.some(b=>b[2]!==t&&home.has(idx(b)))||own.some(b=>b[3]===1&&!home.has(idx(b))))return false;
  if(!own.some(b=>b[3]===2&&home.has(idx(b)))||navy&&!own.some(b=>b[3]===4&&home.has(idx(b))))return false;
 }
 // 輸送船を寄せられる海岸と陸続きかを確認する。
 const beach=new Set();
 for(const i of water)for(const j of around(i))if(land(j))beach.add(j);
 for(const i of beach)for(const j of around(i))if(land(j))beach.add(j);
 return d.b.every(b=>beach.has(idx(b)))
}
function rndIslands(R,sz,theme){
 const [w,h]=TILE_SIZES[sz],spec=RND_THEME[theme],navy=spec.front==='navy',half=w/2;
 const int=(a,b)=>a+Math.floor(R()*(b-a+1)),rot=R()<.5,my=y=>rot?h-1-y:y;
 const t=Array(w*h).fill('s'),gd=Array(w*h).fill('g'),b=[];
 const pair=(x,y,fn)=>{fn(x,y,0);fn(w-1-x,my(y),1)};
 const put=(x,y,v)=>pair(x,y,(a,c)=>t[c*w+a]=v);
 const base=(x,y,k,owned=false)=>{put(x,y,'r');pair(x,y,(a,c,m)=>b.push([a,c,owned?m:-1,k]))};
 const small=w===18,mid=(h>>1)+int(-1,1),edge=small?3:w>=30?5:4;
 // 両岸の本島。輸送用の空港・工場と、海戦なら南北の港が陸続きになる。
 const sign=R()<.5?1:-1,reach=Math.max(3,Math.floor(h*.27));
 for(let y=mid-reach;y<=mid+reach;y++){
  const dy=Math.abs(y-mid),right=edge-(dy<=2?0:int(0,1)+Math.floor((dy-2)/3));
  for(let x=dy<=2?0:int(0,1);x<=right;x++)put(x,y,'.')
 }
 for(let y=mid-2;y<=mid+2;y++)put(2,y,'r');
 base(1,mid,0,true);base(2,mid-2*sign,1,true);base(2,mid+2*sign,2,true);
 if(navy)for(const dy of [-1,1]){
  for(let x=2;x<edge;x++)put(x,mid+dy,'r');
  base(edge,mid+dy,4,true)
 }
 // 島ごとに海岸の凹凸を変え、港は本島に向いた浜に置く。中央以外は本島から海を2マス空ける。
 const margin=navy?2:1;
 const isle=(x,y,rx,ry,k,owned=false)=>{
  const left=Math.max(edge+3,x-rx);
  for(let a=left;a<=Math.min(half-1,x+rx);a++)for(let c=Math.max(margin,y-ry);c<=Math.min(h-1-margin,y+ry);c++){
   if(((a-x)/(rx+.35))**2+((c-y)/(ry+.35))**2<.85+R()*.55)put(a,c,'.')
  }
  if(k===4){for(let a=left;a<=x;a++)put(a,y,'r');base(left,y,k,owned)}
  else base(x,y,k,owned)
 };
 const north=int(margin,Math.max(2,Math.floor(h*.23))),south=h-1-int(margin,Math.max(2,Math.floor(h*.23)));
 const a=int(edge+3,Math.max(edge+3,Math.floor(w*.34))),c=half-2;
 const r=small?1:int(1,Math.floor(w/12)),dy=small?1:int(1,h>=20?3:2);
 switch(theme){
  case 'airRelay': // 前進飛行場から中央の空港へ
   isle(a,north,r,1,2,true);isle(c,h>>1,1,dy,2);isle(a,south,r,dy,3);break;
  case 'airFort': // 細長い大島に工場、両端に飛行場
   isle(c,h>>1,Math.min(half-edge-5,3),Math.floor(h*.29),1);
   isle(c,2,r,1,2);isle(c,h-3,r,1,3);break;
  case 'airWings': // 南北に分かれた二正面
   isle(c,north,r,dy,2);isle(c,south,r,dy,2);isle(a,h>>1,1,1,3);break;
  case 'navyChain': // 島伝いに中継港を奪う
   isle(a,north,r,1,4);isle(c,h>>1,1,1,3);isle(a,south,1,dy,4);break;
  case 'navyFort': // 要塞島の両側を回る
   isle(c,h>>1,Math.min(half-edge-5,3),Math.floor(h*.25),4);
   isle(c,2,1,1,1);isle(c,h-3,r,1,3);break;
  case 'navyGulf': // 外洋を横切る広い航路
   isle(c,north,r,dy,4);isle(a,south,r,dy,1);break
 }
 if(w>=30){
  for(const y of [north,south]){
   const x=half-2;
   if(b.every(q=>Math.hypot(x-q[0],y-q[1])>=4))isle(x,y,int(1,2),1,3)
  }
  if(!navy&&theme!=='airRelay')base(2,mid+4*sign,2,true);
 }
 // 森・岩礁・地表も左右対称にする。
 for(let y=0;y<h;y++)for(let x=0;x<half;x++){
  const v=t[y*w+x];
  if(v==='.'&&R()<.25)put(x,y,'t');
  if(v!=='s'&&R()<.24)pair(x,y,(a,c)=>gd[c*w+a]='o');
  if(v==='s'&&x>edge+2&&y>1&&y<h-2&&R()<.035&&b.every(q=>Math.hypot(x-q[0],y-q[1])>3))put(x,y,'x')
 }
 return mapNormalize({id:'rnd',n:rndOf(R,RND_WORD)+rndOf(R,spec.n),sz,front:spec.front,g:'grass',gd:gd.join(''),t:t.join(''),b})
}
function rndMapDef(seed,sz,theme){
 if(RND_THEME[theme].front){
  for(let k=0;k<40;k++){
   const d=rndIslands(rndRng(seed+k*7919),sz,theme);
   if(rndMapOk(d))return d
  }
  // 全サイズで検査済みの同じ主役・地形を予備にする。
  return rndIslands(rndRng(0),sz,theme)
 }
 for(let k=0;k<40;k++){const d=rndTry(rndRng(seed+k*7919),sz,k<30?theme:'plain');if(rndMapOk(d)&&d.b.filter(b=>b[2]<0).length>=4&&(k>=30||!RND_THEME[theme].sea||d.b.some(b=>b[3]===4)))return d}return null}
// 通常戦は全拠点へ車両で行けて、注意も出ないものだけ使う（中立拠点は4か所以上、海の地形は港が必ずある）
function rndMapOk(d){const c=mapCheck(d);if(c.err.length)return false;if(d.front)return rndIslandOk(d);if(c.warn.length)return false;const[cw]=TILE_SIZES[d.sz],hq=d.b.find(b=>b[2]===0&&b[3]===0),seen=new Set([hq[1]*cw+hq[0]]),q=[...seen];for(const i of q){const x=i%cw;for(const j of[x?i-1:-1,x<cw-1?i+1:-1,i-cw,i+cw])if(j>=0&&j<d.t.length&&!seen.has(j)&&!'sxkhwm'.includes(d.t[j])){seen.add(j);q.push(j)}}return d.b.every(b=>seen.has(b[1]*cw+b[0]))}
function rndTry(R,sz,theme){const P=rndParts(theme),has=k=>P.includes(k),shore=has('coast')||has('isthmus'),ring=has('inland')||has('strait')||has('peak'),[cw,ch]=TILE_SIZES[sz],area=cw*ch/198,half=cw>>1,int=(a,b)=>a+Math.floor(R()*(b-a+1)),rot=!shore&&!has('bay')&&R()<.5,t=Array(cw*ch).fill('.'),b=[],at=(x,y)=>x<0||y<0||x>=cw||y>=ch?'':t[y*cw+x];
 // 必ず反対側にも同じ物を置く（左右対称、または180度回した対称）ので、両軍の条件は同じになる
 const py=y=>rot?ch-1-y:y,put=(x,y,v,on)=>{if(!at(x,y)||on&&!on.includes(at(x,y)))return;t[y*cw+x]=v;t[py(y)*cw+cw-1-x]=v},road=(x,y)=>{const v=at(x,y);if(v)put(x,y,v==='w'||v==='s'||v==='b'?'b':v==='f'?'f':'r')},vroad=(x,a,z)=>{for(let y=Math.min(a,z);y<=Math.max(a,z);y++)road(x,y)};
 const ell=(cx,cy,rx,ry,v,on)=>{for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)put(x,y,v,on)},blob=(x,y,n,v,ok)=>{for(;n>0;n--){if(ok(x,y))put(x,y,v,'.');if(R()<.5)x+=R()<.5?1:-1;else y+=R()<.5?1:-1}};
 let y0=0,y1=ch-1,lo=0;// 拠点と道を置く行の範囲（海を除く）。lo=道だけの上端
 // 1 水と山
 if(has('river')){if(rot){let x=half-1;for(let y=Math.ceil(ch/2)-1;y>=0;y--){put(x,y,'w');put(x+1,y,'w');if(R()<.55)x=clamp(x+(R()<.5?1:-1),Math.floor(cw*.38),Math.floor(cw*.58))}}else{let w=1;for(let y=0;y<ch;y++){for(let k=1;k<=w;k++)put(half-k,y,'w');if(R()<.35)w=3-w}}}
 if(has('twin')){const lo=Math.max(6,Math.floor(cw*.27)),hi=Math.max(lo,Math.min(half-3,Math.floor(cw*.38)));let x=int(lo,hi);for(let y=0;y<ch;y++){put(x,y,'w');if(R()<.45){const n=clamp(x+(R()<.5?1:-1),lo,hi);x=n;put(x,y,'w')}}}
 if(has('lakes'))for(let k=Math.round(1+area);k>0;k--)ell(int(6,half-1),int(1,ch-2),1.2+R()*1.6,1+R()*1.4,'w','.');
 if(has('ridge'))for(let k=Math.round(2+area*1.5);k>0;k--)ell(int(Math.max(6,half-Math.round(cw*.2)),half-1),int(0,ch-1),1+R()*1.8,.8+R()*1.3,'m','.');
 if(has('wide')){let w=int(2,3);for(let y=0;y<ch;y++){for(let k=1;k<=w;k++)put(half-k,y,'w');if(R()<.35)w=clamp(w+(R()<.5?1:-1),2,4)}}
 if(has('peak'))ell((cw-1)/2,(ch-1)/2,cw*(.13+R()*.05),ch*(.2+R()*.08),'m','.');
 if(has('coast')){const D=Math.max(4,Math.round(ch*.28));let k=D;for(let x=0;x<half;x++){for(let y=0;y<k;y++)put(x,y,'s');if(R()<.4)k=clamp(k+(R()<.5?1:-1),D-1,D+1)}y0=D+2}
 if(has('inland'))ell((cw-1)/2,(ch-1)/2,cw*.21+R()*cw*.04,ch*.27,'s');
 if(has('isle'))ell((cw-1)/2,(ch-1)/2,cw*(.05+R()*.03),ch*.08,'.','s');
 if(has('bay')){const ry=ch*(.42+R()*.1);ell((cw-1)/2,-.5,cw*(.2+R()*.05),ry,'s');lo=Math.min(ch-3,Math.ceil(ry)+1)}
 if(has('strait')){const a=Math.max(2,Math.round(cw*.12));let w=a;for(let y=0;y<ch;y++){for(let k=1;k<=w;k++)put(half-k,y,'s');if(R()<.4)w=clamp(w+(R()<.5?1:-1),a,a+1)}}
 if(has('isthmus')){const D=Math.max(3,Math.round(ch*.2));for(const top of[true,false]){let k=D;for(let x=0;x<half;x++){for(let y=0;y<k;y++)put(x,top?y:ch-1-y,'s');if(R()<.4)k=clamp(k+(R()<.5?1:-1),D-1,D+1)}}y0=D+1;y1=ch-2-D}
 // 2 司令部・工場・空港と道
 const hx=cw>=24?int(1,2):1,hy=ring||has('isthmus')?(ch>>1)-int(0,1):int(y0+3,ch-4),base=(x,y,m,k)=>{if(TILE_BLOCK.includes(at(x,y)))put(x,y,'.');b.push([x,y,m,k],[cw-1-x,py(y),m<0?-1:1-m,k])},air=R()<.5?1:-1,fx=()=>hx+int(2,3);
 const facY=s=>clamp(hy+s*int(2,3),y0,y1),fac=[[fx(),facY(-air),1],[fx(),facY(air),2]];
 const top=Math.max(y0,lo),rows=y1+1-top,n=Math.max(1,Math.round(rows/6)-int(0,1)),lanes=[];
 if(ring){const a=int(1,Math.max(1,Math.floor(ch*.12)));lanes.push(a,ch-1-a)}
 else if(rot){for(let k=0;k<n>>1;k++){const y=clamp(Math.round((k+.5)*ch/n)+int(-1,1),1,(ch>>1)-2);lanes.push(y,ch-1-y)}if(n%2)lanes.push((ch-1)>>1)}
 else for(let k=0;k<n;k++)lanes.push(clamp(Math.round(top+(k+.5)*rows/n)+int(-1,1),top,Math.min(ch-2,y1)));
 const sx=hx+1;road(hx,hy);vroad(sx,Math.min(hy,...lanes),Math.max(hy,...lanes));
 for(const L of lanes){let a=0,z=0,off=0;if(!ring&&R()<.7&&half>9){a=int(sx+2,half-5);z=int(a+2,half-3);off=(R()<.5?-1:1)*int(1,2);if(L+off<Math.max(1,y0)||L+off>Math.min(ch-2,y1)||[a,z].some(x=>'wsm'.includes(at(x,L))||'wsm'.includes(at(x,L+off))))off=0}
  for(let x=sx;x<half;x++){road(x,off&&x>=a&&x<=z?L+off:L);if(off&&(x===a||x===z))vroad(x,L,L+off)}if(rot&&L===(ch-1)>>1&&ch%2===0)vroad(half-1,L,ch-1-L)}
 for(let k=0;k<Math.round(area/2+R());k++){const x=int(sx+3,half-2),a=Math.min(...lanes),z=Math.max(...lanes);let ok=true;for(let y=a;y<=z;y++)if('wsmb'.includes(at(x,y)))ok=false;if(ok)vroad(x,a,z)}
 if(has('river')||has('twin')||has('wide'))for(let k=int(1,Math.ceil(ch/10));k>0;k--){const y=int(1,ch-2);for(let x=0;x<cw;x++)put(x,y,'f','w')}
 // 工場・空港は道まで縦横につなぐ
 b.push([hx,hy,0,0],[cw-1-hx,py(hy),1,0]);for(const[x,y,k]of fac){for(let q=x;q>=sx;q--)road(q,y);vroad(sx,y,hy);base(x,y,0,k)}
 const pier=(x,m,s)=>{let y=s>0?0:ch-1;while(at(x,y)==='s')y+=s;put(x,y,'.');for(let q=y;at(x,q)&&(q===y||at(x,q)!=='r');q+=s)road(x,q);base(x,y,m,4)};// 岸から道まで伸びる港
 if(has('coast'))for(const[x,m]of[[int(4,Math.min(7,half-4)),0],...(half>11&&R()<.7?[[half-int(2,3),-1]]:[])])pier(x,m,1);
 if(has('isthmus')){const s=R()<.5?1:-1;pier(int(4,Math.min(7,half-4)),0,s);pier(int(4,half-3),-1,-s)}
 if(has('inland')||has('strait')||has('bay')){const y=has('bay')?int(1,Math.max(1,Math.floor(ch*.2))):(ch-1)>>1;let x=sx+1;while(x<half&&at(x+1,y)!=='s')x++;for(let q=sx;q<=x;q++)road(q,y);vroad(sx,y,hy);base(x,y,0,4)}
 // 3 中立拠点：道のとなりに、互いに離して置く
 const far=(x,y)=>Math.min(Math.hypot(cw-1-2*x,py(y)-y),...b.map(q=>Math.hypot(q[0]-x,q[1]-y)));
 for(let k=0,m=Math.min((MAP_BASE_MAX-b.length)>>1,Math.round(1+area*1.1));k<m;k++){let best=null,bd=2.9;for(let q=0;q<30;q++){const x=int(sx+2,half-1),y=int(y0,y1);if(!'.r'.includes(at(x,y))||![[1,0],[-1,0],[0,1],[0,-1]].some(([i,j])=>at(x+i,y+j)==='r'))continue;const d=far(x,y)+R();if(d>bd){bd=d;best=[x,y]}}if(best)base(...best,-1,k===0?3:R()<.3?1:R()<(area>2?.12:0)?2:3)}
 // 4 森・岩・建物。拠点のまわりは空けておく
 const near=(x,y)=>b.some(q=>Math.abs(q[0]-x)<=1&&Math.abs(q[1]-y)<=1),clear=(x,y)=>!near(x,y),onB=(x,y)=>!b.some(q=>q[0]===x&&q[1]===y),many=(n,v,a,z,ok)=>{for(let k=Math.round(n*area);k>0;k--)blob(int(3,half-1),int(y0,y1),int(a,z),v,ok)};
 if(has('town'))for(let y=0;y<ch;y++)for(let x=0;x<half;x++)if(R()<.42&&clear(x,y)&&[-1,0,1].some(i=>[-1,0,1].some(j=>at(x+i,y+j)==='r')))put(x,y,'h','.');
 many(has('forest')?7:has('town')?1:has('plain')?2:3,'t',has('forest')?4:2,has('forest')?10:6,onB);many(has('ridge')?2:R()*1.5,'k',1,2,clear);if(!has('town')&&R()<.5)many(1,'h',1,3,clear);if(R()<.3&&!has('ridge'))many(.8,'m',2,4,clear);
 if(RND_THEME[theme].sea)for(let k=Math.round(area);k>0;k--){const x=int(2,half-1),y=int(2,ch-3);let ok=true;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(at(x+i,y+j)!=='s')ok=false;if(ok)put(x,y,'x')}
 // 5 地面の見た目
 const g=has('town')?'p':has('ridge')||has('peak')||R()<.2?'o':'g',gd=Array(cw*ch).fill(g);for(let k=Math.round(area*3);k>0;k--){const v=g==='g'?'o':'g';let x=int(0,half-1),y=int(0,ch-1);for(let n=int(5,16);n>0;n--){if(at(x,y)){gd[y*cw+x]=v;gd[py(y)*cw+cw-1-x]=v}if(R()<.5)x+=R()<.5?1:-1;else y+=R()<.5?1:-1}}
 const d={id:'rnd',n:rndOf(R,RND_WORD)+rndOf(R,RND_THEME[theme].n),sz,g:GROUND[g][0],gd:gd.join(''),t:t.join(''),b};
 if((has('coast')||has('bay'))&&R()<.5){const fl=s=>Array.from({length:ch},(_,y)=>s.slice((ch-1-y)*cw,(ch-y)*cw)).join('');d.t=fl(d.t);d.gd=fl(d.gd);d.b=b.map(([x,y,m,k])=>[x,ch-1-y,m,k])}
 return mapNormalize(d)}

// ---------- 敵と戦場の抽選 ----------
// 同じ資金・部隊種でも、主力と護衛の組み合わせを変える。Rは日替わり・保存再開でも共通の乱数。
const RND_OPENINGS={
 歩兵部隊:[[0,0,0,1],[0,1,2],[0,0,1,1],[0,0,2],[0,1,1],[0,2,2]],
 機動部隊:[[0,2,2],[0,3],[0,14,0],[0,2,1],[0,3,2],[0,14,3,0]],
 機甲部隊:[[0,3],[0,3,3],[0,4],[0,3,6],[0,4,3],[0,3,5],[0,4,6]],
 砲兵部隊:[[0,5],[0,5,3],[0,5,6],[0,5,5],[0,5,1],[0,5,2]],
 航空部隊:[[0,7],[0,8],[0,9],[0,7,6],[0,8,7],[0,9,6],[0,7,7],[0,8,9]],
 混成部隊:[[0,2,1],[0,3],[0,5],[0,6,2],[0,3,7],[0,4,6],[0,3,1,5]],
 海上部隊:[[0,10],[0,11],[0,13],[0,12],[0,10,11],[0,10,13],[0,16,10]]
};
function rndForce(R,army,budget,max){max=Math.max(0,Math.floor(max));if(max<1||budget<T[0][1])return[];
 const cost=p=>p.reduce((s,i)=>s+T[i][1],0),plans=(RND_OPENINGS[army]||[[0]]).filter(p=>p.length<=max&&cost(p)<=budget),best=Math.max(0,...plans.map(cost)),pool=plans.filter(p=>cost(p)>=Math.min(budget*.4,best*.6)),out=pool.length?rndOf(R,pool).slice():[0],L=RND_ARMY[army]||[0];let left=budget-cost(out);
 while(out.length<max){const choices=L.filter(i=>T[i][1]<=left&&(!CARRY[i]||!out.includes(i))&&out.filter(j=>j===i).length<(i===0?Math.max(2,Math.ceil(max*.6)):3));if(!choices.length)break;
  const weight=i=>1/(1+out.filter(j=>j===i).length)**2,total=choices.reduce((s,i)=>s+weight(i),0);let roll=R()*total,i=choices[choices.length-1];for(const j of choices){roll-=weight(j);if(roll<0){i=j;break}}out.push(i);left-=T[i][1]
 }return out}
// 前と同じ部品を含む地形は続けて出さない。old=v0.86 までの9種類だけ（今日の戦場の切り替え日より前の日に使う）
const rndMinFunds=front=>front?T[0][1]+T[front==='navy'?16:15][1]:0;
const rndThemes=(sz,prev,old,front='',budget=Infinity)=>{
 const [cw,ch]=TILE_SIZES[sz],sea=cw>=24&&ch>=16,was=prev?rndParts(prev):[];
 const all=old===true?RND_OLD:old==='classic'?RND_CLASSIC:Object.keys(RND_THEME);
 return all.filter(k=>(sea||!RND_THEME[k].big)&&(!front||RND_THEME[k].front===front)&&
  rndMinFunds(RND_THEME[k].front)<=budget&&!rndParts(k).some(q=>was.includes(q)))
};
// 離島への第一便を必ず用意し、残った予算で護衛・増援を選ぶ。
function rndLandingForce(R,front,funds,cap){
 const navy=front==='navy',f=[0,navy?16:15],pool=navy?[10,11,13,12,10]:[7,8,9,7];
 let left=funds-rndMinFunds(front);
 while(f.length<cap){
  const choices=pool.filter(i=>T[i][1]<=left&&f.filter(v=>v===i).length<2);
  const i=choices.length?rndOf(R,choices):0;
  if(T[i][1]>left||i===0&&f.filter(v=>v===0).length>=2)break;
  f.push(i);left-=T[i][1]
 }
 return f
}
// o={seed:省略時はランダム,all:未解放のショーグンも出す,sz,diff,funds:敵の資金,cap:敵の出撃枠,prev:前の地形,old:古い9種類だけ}
function rndStage(o){
 const seed=o.seed??rndSeed(),R=rndRng(seed),budget=o.cap<2?0:Math.min(o.funds,o.own??Infinity);
 const front=rndMinFunds(o.front)<=budget?o.front:'';
 const theme=rndOf(R,rndThemes(o.sz,o.prev,o.old,front,budget)),def=rndMapDef(seed,o.sz,theme);
 const port=def.b.some(b=>b[3]===4),openingBudget=o.funds*rndOf(R,[.75,.85,1]);
 if(def.front)return{def,theme,diff:o.diff,fog:R()<.25,sg:rndOf(R,o.all?SHOGUN_IDS:SHOGUN_IDS.filter(sgUnlocked)),
  army:def.front==='air'?'航空部隊':'海上部隊',force:rndLandingForce(R,def.front,o.funds,o.cap),funds:o.funds,cap:o.cap};
 const army=rndOf(R,Object.keys(RND_ARMY).filter(k=>k==='海上部隊'?port&&openingBudget>=6000:k==='航空部隊'?openingBudget>=13000:k==='機甲部隊'?openingBudget>=8000:k==='砲兵部隊'?openingBudget>=10000:true));
 return{def,theme:port||!RND_THEME[theme].sea?theme:'plain',diff:o.diff,fog:R()<.25,sg:rndOf(R,o.all?SHOGUN_IDS:SHOGUN_IDS.filter(sgUnlocked)),army,force:rndForce(R,army,openingBudget,o.cap),funds:o.funds,cap:o.cap}}
function rndSize(big){const k=Object.keys(TILE_SIZES);return k[Math.floor(Math.random()*(big?k.length:Math.min(2,k.length)))]}
// 連戦 n 戦目の敵：資金・出撃枠・CPUの強さが上がり、8戦目からは攻撃と守りも少しずつ伸びる
const rndLevel=n=>({diff:DIFF_KEYS[n<2?0:n<4?1:n<7?2:3],funds:Math.min(50000,7000+2500*(n-1)),cap:Math.min(12,3+n)});
const rndRunStage=(n,prev)=>rndStage({...rndLevel(n),sz:n===1?Object.keys(TILE_SIZES)[0]:rndSize(n>3),prev});
// 戦闘中の倍率（index.html の sgMul / sgUnit から呼ばれる）
function rndMul(t,k,i){if(rnd.kind!=='run'||!running)return 1;if(t===1){const x=Math.min(15,Math.max(0,rnd.n-7));return k==='atk'?1+x*.04:k==='def'?1/(1+x*.04):1}let m=1;for(const id in rnd.perks){const q=RND_PERKS[id];if(q.mul&&q.mul[0]===k)m*=q.mul[1]**rnd.perks[id];if(q.fx)for(const[f,x,g]of q.fx)if(f===k&&(!g||T[i]&&RND_GROUP[g](i)))m*=x}return m}
// 位置で決まる被ダメージの倍率（index.html の hurt から）。要塞化：自軍の拠点の近く
const rndGuard=v=>v.team===0&&rndHas('fort')&&bases.some(b=>b.team===0&&dist(b,v)<RND_FORT_R)?.4:1;
// 毎フレーム、撃破の処理の直前に呼ばれる（ひとり用とホストだけ）
function rndTick(dt){if(rnd.kind!=='run')return;
 if(rndHas('field'))for(const u of units){if(u.team!==0||u.hp<=0)continue;const mx=T[u.i][2];u.calm=u.hp<(u.calmHp??u.hp)?0:(u.calm||0)+dt;if(u.calm>=RND_CALM&&u.hp<mx)u.hp=Math.min(mx,u.hp+mx*.015*dt);u.calmHp=u.hp}
 if(rndHas('boom'))for(const u of units){if(u.team!==0||u.hp>0||u.boom)continue;u.boom=1;effects.push({x:u.x,y:u.y,h:ALT[u.i]*(u.landed?0:1),r:RND_BOOM_R,t:0,dur:.9,blast:1,vt:vtOf(u)});for(const v of units)if(v.team!==0&&v.hp>0&&isAir(v)===isAir(u)&&dist(u,v)<RND_BOOM_R+v.r)hurt(v,50+T[u.i][2]*.25,u.team,u.pl,u.i)}
 if(rndHas('loot')){let got=0;for(const u of units)if(u.team===1&&u.hp<=0&&u.lastBy!=null&&seatTeam(u.lastBy)===0)got+=T[u.i][1]*.5;if(got){money[0]+=got;notify(0,'戦利品　資金 +'+got.toLocaleString())}}}
const RND_GROW=1000;// 連戦で1勝するごとに増える自軍の初期資金
// 連勝数と強化を入れた自軍の資金・出撃枠・保有上限（今日の戦場は全員同じ条件で、資金はその日の額 dayStage().funds）
function rndOwn(){const p=k=>rnd.perks[k]||0,add=f=>rndCards().reduce((s,k)=>s+(RND_PERKS[k][f]||0),0);return{funds:(rnd.kind==='daily'?rnd.day.funds:10000)+(rnd.kind==='run'?RND_GROW*(rnd.n-1):0)+3000*p('funds')+add('funds'),deploy:8+p('slot')+add('deploy'),cap:20+2*p('slot')+add('cap')}}

// ---------- 状態・保存 ----------
let rndOpt={sz:'',diff:'',sg:'',front:''};
const rndFronts=[['air','空軍'],['navy','海軍']];
const rndFrontHint=front=>front==='navy'?'海軍向け・輸送船で歩兵を上陸':front==='air'?'空軍向け・輸送ヘリで歩兵を空輸':'';
function rndRestore(){if(rnd){Object.assign(cfg,rnd.saved);rnd=null;mapDirty=miniDirty=true}}
function rndEnter(o){rndRestore();rnd={...o,saved:Object.fromEntries(ROOM_KEYS.map(k=>[k,cfg[k]]))};rndApply()}
function rndApply(){const s=rnd.st,M=mapRegister(RND_MAP,s.def);M.d=rnd.kind==='boss'?BOSS[s.boss].d:'';Object.assign(cfg,{map:RND_MAP,fog:s.fog,difficulty:s.diff,shogun:rnd.shogun,foeShogun:s.sg});if(rnd.kind==='boss')Object.assign(cfg,bossRules(0));else if(rnd.kind==='once')cfg.funds=s.own;else Object.assign(cfg,{...rndOwn(),income:1000,interval:60,repair:2});rndScale();mapDirty=miniDirty=true}
// 協力（部屋）の記録と途中経過は別の場所に置く。全国ランキングに送るのは、ひとり用の tcRunBest だけ
const rndKey=(k,coop=rnd?.room)=>k+(coop?'Coop':''),rndBest=coop=>{try{return Math.max(0,Math.floor(+localStorage[rndKey('tcRunBest',!!coop)])||0)}catch{return 0}};
function rndStore(){const{kind,n,perks,shogun,picks,st,offer}=rnd;if(kind==='run')try{localStorage[rndKey('tcRun')]=JSON.stringify({v:1,n,perks,shogun,picks,st,offer})}catch{}}
function rndClear(){try{delete localStorage[rndKey('tcRun')]}catch{}}
// 保存データ・ホストから届いた状態を検査して読み込む。壊れていれば null
function rndLoad(coop){try{return rndRead(JSON.parse(localStorage[rndKey('tcRun',!!coop)]||'null'))}catch{return null}}
function rndRead(o){try{if(!o||o.v!==1||!Number.isInteger(o.n)||o.n<1)return null;const s=o.st,def=mapNormalize(s.def),perks={};if(!def||mapCheck(def).err.length||!RND_THEME[s.theme]||!DIFF[s.diff]||!SHOGUN[s.sg]||!SHOGUN[o.shogun]||!RND_ARMY[s.army]||!Array.isArray(s.force)||!s.force.length||!s.force.every(i=>T[i])||![s.funds,s.cap].every(Number.isFinite))return null;for(const k in RND_PERKS){const v=Math.floor(+o.perks?.[k])||0;if(v>0)perks[k]=Math.min(v,RND_PERKS[k].max||RND_PERK_MAX)}
 const offer=Array.isArray(o.offer)?o.offer.filter(k=>Object.hasOwn(RND_PERKS,k)):[];if(o.kind==='boss'&&!Object.hasOwn(BOSS,s.boss))return null;return{kind:o.kind==='once'||o.kind==='boss'?o.kind:'run',n:o.n,perks,shogun:o.shogun,picks:Array.isArray(o.picks)?o.picks.filter(i=>T[i]):[],st:{...s,def,fog:!!s.fog},offer:offer.length?offer:null}}catch{return null}}

// ---------- 画面 ----------
// ショーグンの顔・名前・効果。id が空ならランダム
const rndSgInfo=(id,face)=>{const d=SHOGUN[id];return d?`${sgPortrait(id,face)}<span class="rndSgTxt"><b>${d.name}</b><small>常時：${d.passive}</small><small>特殊作戦「${d.skill}」：${d.sdesc}</small></span>`:`<span class="sgportrait rndSgAny">？</span><span class="rndSgTxt"><b>ランダム</b><small>始めるときに、使えるショーグンから1人決まります</small></span>`};
let rndSgBack='rndMenu()';// ショーグン選びから戻る画面（ボス戦と共用）
function rndSgMenu(back='rndMenu()'){rndSgBack=back;const ids=SHOGUN_IDS.filter(sgUnlocked),lock=SHOGUN_IDS.length-ids.length;show(`<h2>ショーグンを選ぶ</h2><div class="rndSgList">${['',...ids].map(id=>`<button class="rndSg${rndOpt.sg===id?' on':''}" aria-pressed="${rndOpt.sg===id}" onclick="rndOpt.sg='${id}';${rndSgBack}">${rndSgInfo(id)}</button>`).join('')}</div>${lock?`<p><small>あと${lock}人は、キャンペーンを進めると選べるようになります。</small></p>`:''}<button onclick="${rndSgBack}">戻る</button>`)}
function rndMenu(){if(running||net.role)return;rndRestore();if(!rndOpt.sg&&rndOpt.sg0===undefined){rndOpt.sg0=1;if(sgCanChoose('shogun',cfg.shogun,false))rndOpt.sg=cfg.shogun}const s=rndLoad(),best=rndBest(),sel=(k,n,a)=>`<label class="rndOpt">${n} <select onchange="rndOpt.${k}=this.value"><option value="">おまかせ</option>${a.map(([v,l])=>`<option value="${v}" ${rndOpt[k]===v?'selected':''}>${l}</option>`).join('')}</select></label>`;
 show(`<h2>ランダム戦場</h2><p>地形も敵も、挑むたびに変わります。ランダム戦は初期資金も変わります。</p><button class="rndSg" onclick="rndSgMenu()" aria-label="ショーグンを変更">${rndSgInfo(rndOpt.sg)}<i>変更</i></button><div class="rndModes"><section><h3>ランダム戦</h3><p>1戦ごとに遊び切り。気に入らなければ何度でも引き直せます。</p>${sel('sz','広さ',Object.entries(TILE_SIZES).map(([k,[w,h,n]])=>[k,`${n}（${w}×${h}）`]))}${sel('front','主役',rndFronts)}${sel('diff','敵の強さ',DIFF_KEYS.map(k=>[k,k]))}<button class="on" onclick="rndOnce()">戦場を決める</button></section><section><h3>連戦モード</h3><p>勝つたびに敵が強くなります。1勝ごとに自軍の初期資金が${RND_GROW.toLocaleString()}増え、部隊の強化も1つ選べます。負けるまで何連勝できるかに挑みます。</p><p>最高記録 <b class="rndBest">${best}連勝</b></p>${s?`<button class="on" onclick="rndResume()">続きから（${s.n}戦目）</button><button onclick="rndRunAsk()">最初から</button>`:'<button class="on" onclick="rndRunNew()">連戦を始める</button>'}<button onclick="rankOpen()">全国ランキング</button></section>${rndTeamHTML()}</div><button onclick="menu()">戻る</button>`)}
const rndOptSize=()=>TILE_SIZES[rndOpt.sz]?rndOpt.sz:rndSize(true);
// ランダム戦・対戦のランダム戦場の初期資金：7000〜20000 の1000刻み。直前の額 prev とは必ず違う額にする
const rndFunds=(prev,front)=>rndOf(Math.random,Array.from({length:14},(_,i)=>7000+1000*i).filter(v=>v!==prev&&v>=rndMinFunds(front)));
// own=自軍の初期資金。戦場と一緒に決まり、同じ戦場でもう一度戦うときは変わらない。敵の資金はその80〜140%
function rndOnceStage(){
 const base=rnd?rnd.saved:cfg,front=rndOpt.front,own=rndFunds(rnd?.st.own,front);
 const funds=Math.max(rndMinFunds(front),Math.round(own*(.8+Math.random()*.6)/1000)*1000);
 return{...rndStage({sz:rndOptSize(),diff:rndOpt.diff||rndOf(Math.random,DIFF_KEYS),funds,own,front,cap:base.deploy,prev:rnd?.st.theme}),own}
}
function rndOnce(){const st=rndOnceStage();rndEnter({kind:'once',n:1,perks:{},shogun:rnd?.shogun||sgPick(rndOpt.sg),picks:rnd?.picks||[],st});rndBrief()}
function rndRunNew(){rndEnter({kind:'run',n:1,perks:{},shogun:sgPick(rndOpt.sg),picks:[],offer:null,st:rndRunStage(1)});rndStore();rndBrief()}
function rndRunAsk(coop){show('<h2>最初から始めますか？</h2><p>途中の'+(coop?'協力の':'')+'連戦は消えます。最高記録は残ります。</p><button onclick="'+(coop?"rndCoop('run')":'rndRunNew()')+'">最初から始める</button><button onclick="rndMenu()">キャンセル</button>')}
function rndResume(){const s=rndLoad();if(!s){rndMenu();return}rndEnter(s);if(s.offer)rndPickShow();else rndBrief()}
const rndPerkText=q=>`<span>${q.d}</span>${q.b?`<span class="rndCost">代償：${q.b}</span>`:''}`;
const rndPerkList=()=>Object.entries(rnd.perks).map(([k,v])=>RND_PERKS[k].card?`<span class="rndTag rndCard"><b>秘策 ${RND_PERKS[k].n}</b>${rndPerkText(RND_PERKS[k])}</span>`:`<span class="rndTag" title="${RND_PERKS[k].d}">${RND_PERKS[k].n}${v>1?' ×'+v:''}</span>`).join('')||'<small>まだありません</small>';
// 戦場・両軍・強化の説明（ソロの確認画面と、協力の部屋のロビーで共通）
function rndBriefHTML(){if(rnd.kind==='boss')return bossBriefHTML();const s=rnd.st,run=rnd.kind==='run',f=SHOGUN[s.sg],[w,h,n]=TILE_SIZES[s.def.sz];
 return`<div class="rndBrief"><img src="${mapThumb(cfg.map)}" alt="今回の戦場の配置図"><div><h3>${escName(s.def.n)}</h3><p><small>${s.def.front?`<b class="rndBest">${rndFrontHint(s.def.front)}</b><br>`:""}広さ ${n}（${w}×${h}）・拠点${s.def.b.length}か所${s.fog?'・<b>夜モード</b>':''}<br>青：自軍　赤：敵軍　白：中立拠点</small></p></div></div><div class="rndSides"><div class="rndFoe rndOwn">${sgPortrait(rnd.shogun)}<div><small>自軍</small><b>${SHOGUN[rnd.shogun].name}</b><p>初期資金 <b>${cfg.funds.toLocaleString()}</b><br><small>常時：${SHOGUN[rnd.shogun].passive}<br>特殊作戦「${SHOGUN[rnd.shogun].skill}」：${SHOGUN[rnd.shogun].sdesc}</small></p></div></div><div class="rndFoe">${sgPortrait(s.sg,'serious')}<div><small>敵軍</small><b>${f.name}</b><p>${s.army}・強さ <b>${s.diff}</b>・資金 ${(s.funds+RND_JOIN.funds*(rnd.x||0)).toLocaleString()}<br><small>${CPU_DOCTRINES[s.sg]?'作戦「'+CPU_DOCTRINES[s.sg].label+'」・':''}${f.passive}</small></p></div></div></div>${run?`<p>部隊の強化 ${rndPerkList()}</p>`:''}`}
function rndBrief(){if(rnd.kind==='boss'){bossMenu();return}if(rnd.kind==='daily'){dailyOpen();return}const run=rnd.kind==='run';show(`<h2>${run?`連戦モード　${rnd.n}戦目`:'ランダム戦'}</h2>${rndBriefHTML()}<p><button class="on" onclick="rndForm()">編成へ</button>${run?'':'<button onclick="rndOnce()">引き直す</button>'}<button onclick="rndMenu()">戻る</button></p>`)}
function rndForm(){formTraining=false;formPicks=(rnd.picks||[]).slice(0,cfg.deploy);renderFormation()}
function rndStart(){if(rnd.kind==='boss'){bossStart();return}rnd.picks=formPicks.slice();rndStore();const s=rnd.st;rnd.launch=true;try{start(false,rnd.picks,s.force)}finally{rnd.launch=false}money[1]=Math.max(0,s.funds-s.force.reduce((a,i)=>a+T[i][1],0));shog[0].g=Math.min(GAUGE_MAX,2*(rnd.perks.gauge||0));if(rnd.kind==='daily')seed=rnd.day.no;if(rnd.kind==='run')toast(`連戦 ${rnd.n}戦目`)}
// 3択：秘策を1つ（3勝ごとは2つ）混ぜ、残りは普通の強化。秘策を上限まで持ったら普通の強化だけ
function rndOffer(){const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},own=rndCards(),a=mix(Object.keys(RND_PERKS).filter(k=>(rnd.perks[k]||0)<(RND_PERKS[k].max||RND_PERK_MAX))),base=a.filter(k=>!RND_PERKS[k].card),card=own.length<RND_CARD_MAX?a.filter(k=>RND_PERKS[k].card&&!own.includes(RND_PERKS[k].no)):[],n=Math.min(card.length,rnd.n%3?1:2);return[...base.slice(0,3-n),...card.slice(0,n)]}
function rndEnd(win,rows,report){if(net.role){rndNetEnd(win,rows,report);return}running=false;rows=rows||statRows();lastResult={win,rows};if(rnd.kind==='daily'){dayEnd(win,rows,report);return}let foot;
 if(rnd.kind==='boss')foot=bossEndHTML(win)+'<p><button class="on" onclick="rndForm()">もう一度挑戦</button><button onclick="bossMenu()">ボスを選ぶ</button></p>';
 else if(rnd.kind==='once')foot='<p><button class="on" onclick="rndOnce()">新しい戦場へ</button><button onclick="rndBrief()">同じ戦場でもう一度</button></p>';
 else{const wins=win?rnd.n:rnd.n-1,old=rndBest(),rec=wins>old;if(rec)try{localStorage.tcRunBest=String(wins);localStorage.tcRunBestSg=rnd.shogun}catch{}
  rankSync();
  if(win){rnd.offer=rndOffer();rndStore();foot=`<h2>${wins}連勝！${rec?'　最高記録を更新':''}</h2><button class="on" onclick="${rnd.offer.length?'rndPickShow()':'rndPick()'}">${rnd.offer.length?'部隊の強化を選ぶ':'次の戦場へ'}</button>${rankResult()}`}
  else{rndClear();foot=`<h2>連戦の記録 ${wins}連勝${rec?'　最高記録！':''}</h2><p><small>最高記録 ${Math.max(old,wins)}連勝</small></p><button class="on" onclick="rndRunNew()">もう一度挑戦</button>${rankResult()}`}}
 rankFrom=resultHTML(win,rows,report,foot);show(rankFrom)}
function rndPickShow(){const room=!!net.role,guest=net.role==='guest',by=k=>Object.entries(rnd.votes||{}).filter(([,v])=>v===k).map(([q])=>escName(seatName(+q))).join('・');
 show(`<h2>部隊の強化</h2><p>${rnd.n}連勝中。${guest?'欲しい強化を押すと、みんなに伝わります。決めるのはホストです。':'次の戦いに向けて1つ選んでください。連戦が終わるまで続きます。'}<br>勝利のほうびで、次の初期資金も +${RND_GROW.toLocaleString()}。${rnd.offer.some(k=>RND_PERKS[k].card)?`<br><b class="rndCost">秘策</b>は効果が大きい代わりに代償があります。${RND_CARD_MAX}枚まで持てます。`:''}</p>${room&&!guest?'<p><small>仲間が押した強化には、その人の名前が出ます。</small></p>':''}<div class="rndPerks">${rnd.offer.map(k=>{const q=RND_PERKS[k],v=rnd.perks[k]||0,w=by(k);return`<button class="${q.card?'rndCard ':''}${guest&&rnd.votes?.[net.seat]===k?'on':''}" onclick="${guest?'rndVote':'rndPick'}('${k}')"><i>${q.ic}</i><b>${q.n}</b>${rndPerkText(q)}<small>${q.card?`秘策（${rndCards().length}/${RND_CARD_MAX}枚）`:v?`今 ${v}段階`:'新しい強化'}${w?`<br><b class="rndBest rndWish">希望：${w}</b>`:''}</small></button>`}).join('')}</div><p>今の強化 ${rndPerkList()}</p>${room?`<button onclick="netLeave()">部屋を出る</button>${guest?'':'<p><small>部屋を出ても、「ランダム戦・連戦モード」から部屋を作り直して続けられます。</small></p>'}`:'<button onclick="menu()">中断してタイトルへ</button><p><small>中断しても、タイトルの「ランダム戦・連戦モード」から続けられます。</small></p>'}`)}
function rndPick(k){if(net.role==='guest'||!rnd?.offer||k&&!rnd.offer.includes(k)||!k&&rnd.offer.length)return;if(k)rnd.perks[k]=(rnd.perks[k]||0)+1;rnd.offer=null;rnd.n++;rnd.st=rndRunStage(rnd.n,rnd.st.theme);rnd.votes={};rndApply();rndStore();if(net.role)rndNetSync(true);else rndBrief()}

// ---------- みんなで遊ぶ：協力（連戦・ランダム戦） ----------
// ホストが部屋を作り、味方は最大4人・敵は1つのCPU軍。rnd.room=部屋で遊ぶ状態。参加者の rnd はホストの状態の写しで、表示と生産費の計算にだけ使う
// 進み方：ロビー →（全員準備完了）→ 戦闘 → 勝敗 → offer（強化選び）→ 次のロビー。over=連戦が終わった・1戦が終わった
const RND_JOIN={funds:3000,deploy:2,cap:4},RND_WAIT=['部隊の強化','ホストを待っています'];// 味方が1人増えるごとに、両軍の資金と出撃枠（自軍は保有上限も）へ足す
let rndMine=null;// この端末で前に使った編成
function rndTeamHTML(){const s=rndLoad(true),best=rndBest(true);return`<section class="rndTeam"><h3>みんなで遊ぶ（オンライン）</h3><p>協力は味方が最大4人で、敵はCPUです。1人増えるごとに、両軍の資金が3,000、出撃枠が2体ずつ増えます。対戦はチームに分かれて、ランダムな戦場で戦います。ランダム戦と対戦では、ここで選んだ広さと主役を使います。</p>${best?`<p>協力の最高記録 <b class="rndBest">${best}連勝</b></p>`:''}<div>${s?`<button class="on" onclick="rndCoopResume()">協力の連戦を続ける（${s.n}戦目）</button><button onclick="rndRunAsk(1)">協力の連戦を最初から</button>`:`<button class="on" onclick="rndCoop('run')">協力で連戦</button>`}<button onclick="rndCoop('once')">協力でランダム戦</button><button onclick="rndVsStart()">ランダム戦場で対戦</button><button onclick="onlineMenu()">部屋コードで参加</button></div></section>`}
function rndCoop(kind){if(running||net.role)return;rndRestore();const st=kind==='run'?rndRunStage(1):rndOnceStage();rndEnter({kind,room:true,n:1,perks:{},shogun:sgPick(rndOpt.sg),picks:[],offer:null,votes:{},st});rndStore();rndMine=null;netHost()}
function rndCoopResume(){if(running||net.role)return;const s=rndLoad(true);if(!s){rndMenu();return}rndEnter({...s,room:true,votes:{}});rndMine=null;netHost().then(()=>{if(rnd?.offer&&net.role==='host')rndNetGo()})}
// 人数に合わせて自軍の資金・出撃枠・保有上限を決め直す（戦闘中は変えない）
function rndScale(){if(!rnd?.room||running)return;const x=rnd.x=coopHumans()-1;if(rnd.kind==='boss'){Object.assign(cfg,bossRules(x));return}const b=rnd.kind==='run'?rndOwn():{...rnd.saved,funds:rnd.st.own};Object.assign(cfg,{funds:b.funds+RND_JOIN.funds*x,deploy:b.deploy+RND_JOIN.deploy*x,cap:b.cap+RND_JOIN.cap*x})}
const rndOut=()=>{const{kind,n,perks,shogun,st,offer,over,x,votes,wins}=rnd;return{v:1,kind,n,perks,shogun,st,offer,over:!!over,x,votes,wins}};
const rndVotes=v=>Object.fromEntries(Object.entries(v&&typeof v==='object'?v:{}).filter(([q,k])=>/^[1-3]$/.test(q)&&Object.hasOwn(RND_PERKS,k)));
// 参加者：ホストの状態を受け取る
function rndNetRead(o){const s=o&&rndRead(o);if(!s)return;const num=(v,a)=>clamp(Math.floor(+v)||0,0,a);rnd={...s,room:true,over:!!o.over,x:num(o.x,3),wins:num(o.wins,9999),votes:rndVotes(o.votes),saved:net.backup}}
// ホスト：人数・戦場・強化が変わったことを全員へ送り、開いている画面を更新する
function rndNetSync(unready){if(net.role!=='host'||!rnd||running)return;if(unready)coopUnready();rndScale();net.all({t:'rnd',rnd:rndOut(),cfg:roomCfg()});lobbyBroadcast();if(rnd.offer||rnd.over){if(uiScreen===RND_WAIT[0]&&rnd.offer?.length)rndPickShow()}else rndNetGo()}
// 部屋の今の段階に合う画面を開く
function rndNetGo(){if(!rnd||!net.role||running)return;const host=net.role==='host';
 if(rnd.offer){if(rnd.offer.length)rndPickShow();else rndPick();return}
 if(rnd.over){if(host)rndNetAgain();else show(`<h2>${RND_WAIT[1]}</h2><p>${rnd.kind==='run'?`連戦の記録 <b class="rndBest">${rnd.wins}連勝</b>`:'1戦が終わりました。'}</p><p>ホストが次の戦いを始めると、編成の画面に変わります。</p><button onclick="netLeave()">部屋を出る</button>`);return}
 formTraining=false;if(!lobbyUp())formPicks=(rndMine||[]).slice(0,cfg.deploy);renderFormation()}
function rndLobbyHTML(){if(rnd.kind==='boss')return bossLobbyHTML();const run=rnd.kind==='run';return`<h2>${run?`協力の連戦　${rnd.n}戦目`:'協力のランダム戦'}</h2><p class="coopBanner">味方どうしで力を合わせて、CPUの軍と戦います。${run?'負けるまで何連勝できるかに挑みます。':''}${net.role==='host'?`<br>部屋コード <b class="rndBest">${net.code}</b>（参加する人に伝えてください）`:''}</p>${rndBriefHTML()}${run||net.role!=='host'?'':'<p><button onclick="rndNetAgain()">戦場を引き直す</button></p>'}`}
// ホスト：新しい戦場（ランダム戦）／1戦目から（連戦）
function rndNetAgain(){if(net.role!=='host'||!rnd||running)return;if(rnd.kind==='boss'){rnd.over=false;rndNetSync(true);return}if(rnd.kind==='run'){if(!rnd.over)return;Object.assign(rnd,{n:1,perks:{},offer:null,st:rndRunStage(1,rnd.st.theme)})}else rnd.st=rndOnceStage();rnd.over=false;rnd.votes={};rndApply();rndStore();rndNetSync(true)}
function rndNetSame(){if(net.role!=='host'||!rnd?.over||running||rnd.kind!=='once')return;rnd.over=false;rndNetSync(true)}
function rndVote(k){if(net.role!=='guest'||!rnd?.offer?.includes(k))return;rnd.votes={...rnd.votes,[net.seat]:k};net.send({t:'vote',k});rndPickShow()}
function rndVoteIn(seat,k){if(!rnd?.offer?.includes(k)||running)return;rnd.votes={...rnd.votes,[seat]:k};net.all({t:'votes',v:rnd.votes});if(uiScreen===RND_WAIT[0])rndPickShow()}
function rndNetStart(){if(rnd.offer||rnd.over)return;const men=net.seats.map((s,k)=>({s,k})).filter(({s,k})=>k<4&&(s.kind==='host'||s.kind==='guest')),cost=a=>a.reduce((x,i)=>x+T[i][1],0),picks=men.flatMap(({s})=>s.picks||[]);
 if(!picks.length||picks.length>cfg.deploy||cost(picks)>cfg.funds){coopUnready();notify(0,picks.length?'出撃枠と資金の中で編成し直してください':'だれか1人は部隊を編成してください');lobbyBroadcast();return}
 const st=rnd.st,x=rnd.x||0,foe=rnd.kind==='boss'?[]:[...st.force,...(x?rndForce(Math.random,st.army,RND_JOIN.funds*x,RND_JOIN.deploy*x):[])];net.seats[4].kind='cpu';
 rnd.launch=true;try{start(false,picks,foe,[...men.map(({s,k})=>({team:0,pl:k,picks:s.picks||[]})),{team:1,pl:4,picks:foe}])}finally{rnd.launch=false}
 money[1]=Math.max(0,st.funds+RND_JOIN.funds*x-cost(foe));shog[0].g=Math.min(GAUGE_MAX,2*(rnd.perks.gauge||0));if(rnd.kind==='boss')bossBegin();coopUnready();side=newSides();PL=new Map();net.sentTv=[-1,-1,-1,-1];net.snapT=0;selected=units.find(u=>u.team===0&&u.pl===0)||selected;
 for(const k of net.conns.keys()){PL.set(k,{team:0,sel:units.find(u=>u.team===0&&u.pl===k)?.id??null,mode:'command',in:{}});net.to(k,{t:'start',team:0,seat:k,seats:[1,1],ter:terrain.map(o=>({x:o.x,y:o.y,r:o.r,hp:o.hp,rock:!!o.rock,forest:!!o.forest,bld:!!o.bld})),cfg:roomCfg()})}
 if(rnd.kind==='run')notify(0,`協力の連戦 ${rnd.n}戦目`)}
function rndNetEnd(win,rows,report){running=false;const host=net.role==='host',run=rnd.kind==='run';rows=rows||statRows();lastResult={win,rows};
 if(host){rnd.wins=run?win?rnd.n:rnd.n-1:0;rnd.votes={};if(run&&win){rnd.offer=rndOffer();rndStore()}else{rnd.over=true;if(run)rndClear()}
  const br=brRows(0);for(const s of net.seats)if(s.kind==='cpu')s.kind='empty';rndScale();for(const k of net.conns.keys())net.to(k,{t:'end',seal:sealWin,win,e:elapsed,st:rows,br,rnd:rndOut()})}
 const wins=rnd.wins||0,old=rndBest(true),rec=run&&wins>old;if(rec)try{localStorage.tcRunBestCoop=String(wins)}catch{}
 const b=(t,f,on)=>`<button ${on?'class="on" ':''}onclick="${f}">${t}</button>`;
 show(resultHTML(win,rows,report,rnd.kind==='boss'?bossEndHTML(win)+(host?b('ロビーへ（ボスを選び直せます）','rndNetAgain()',1):b('ロビーへ','rndNetGo()',1)):!run?host?`<p>${b('新しい戦場へ','rndNetAgain()',1)}${b('同じ戦場でもう一度','rndNetSame()')}</p>`:b('ロビーへ','rndNetGo()',1):win?`<h2>協力で${wins}連勝！${rec?'　最高記録を更新':''}</h2>${b('部隊の強化へ','rndNetGo()',1)}`:`<h2>協力の記録 ${wins}連勝${rec?'　最高記録！':''}</h2><p><small>協力の最高記録 ${Math.max(old,wins)}連勝</small></p>${b(host?'もう一度挑戦':'ロビーへ',host?'rndNetAgain()':'rndNetGo()',1)}`,b('部屋を出る','netLeave()')))}

// ---------- みんなで遊ぶ：対戦 ----------
// 「試合の設定」のマップの1つとして選ぶ。左右対称の戦場なので両チームの条件は同じ。1試合ごとに新しい戦場へ変わる（rndVsNext）
const rndVsUp=()=>setupKind==='host'||setupKind==='lobby';
let rndVsTheme='';
function rndVsStart(){if(running||net.role)return;rndRestore();matchSetup('host');rndVsRoll()}
function rndVsRoll(){if(running||net.role==='guest'||rnd)return;const seed=rndSeed(),sz=rndOptSize();rndVsTheme=rndOf(rndRng(seed),rndThemes(sz,rndVsTheme,false,rndOpt.front));const m=mapRegister(RND_VS,rndMapDef(seed,sz,rndVsTheme));m.d=rndFrontHint(m.front)||'1試合ごとに、戦場と初期資金が新しく変わります';if(cfg.map!==RND_VS){rndVsPrev=cfg.map;rndVsFunds=cfg.funds}cfg.funds=rndFunds(cfg.map===RND_VS?cfg.funds:0,m.front);if(net.role==='host')coopUnready();setOpt('map',RND_VS);if(net.role==='host')lobbyBroadcast()}
const rndVsCard=()=>rndVsUp()?`<button class="mapCard rndVs${cfg.map===RND_VS?' on':''}" onclick="rndVsRoll()" aria-pressed="${cfg.map===RND_VS}">${cfg.map===RND_VS?`<img src="${mapThumb(RND_VS)}" alt="">`:'<b>？</b>'}<span>ランダム戦場</span></button>`:'';
const rndVsBar=()=>rndVsUp()&&cfg.map===RND_VS?`<div class="rndVsBar"><label class="rndOpt">広さ <select onchange="rndOpt.sz=this.value;rndVsRoll()"><option value="">おまかせ</option>${Object.entries(TILE_SIZES).map(([k,[w,h,n]])=>`<option value="${k}" ${rndOpt.sz===k?'selected':''}>${n}（${w}×${h}）</option>`).join('')}</select></label><label class="rndOpt">主役 <select onchange="rndOpt.front=this.value;rndVsRoll()"><option value="">おまかせ</option>${rndFronts.map(([k,n])=>`<option value="${k}" ${rndOpt.front===k?'selected':''}>${n}</option>`).join('')}</select></label><span>初期資金 <b class="rndBest">${cfg.funds.toLocaleString()}</b>（両チーム同じ）</span><button onclick="rndVsRoll()">引き直す</button></div>`:'';
