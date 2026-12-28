// 実績と称号（v0.75.0）。実績を達成すると、同じ名前の称号をプレイヤー名に付けられる。
// 記録は localStorage.tcAch。試合中の集計は achRun（index.html で宣言。トレーニングとチュートリアルは null で対象外）。
// オンラインはホストが席ごとに集計し、end メッセージの ac で配る（net.to で付ける）。実績を増やすときは ACH に1行足すだけでよい
'use strict';
const ACH_UNITS=20,ACH_TANK=[3,4],ACH_AIR=[7,8,9,15],ACH_SHIP=[10,11,12,13,16,17];
const ACH_CATS=['戦歴','戦い方','兵種','挑戦'];
// s=保存データ。by が null なら全兵種による撃破を数える
const achKills=(s,by,vic)=>{let n=0;for(const k in s.p){const[a,b]=k.split('_').map(Number);if((!by||by.includes(a))&&(!vic||vic.includes(b)))n+=s.p[k]}return n};
const achOnly=(f,ok)=>{if(!f.use)return false;for(let i=0;i<31;i++)if(f.use>>>i&1&&!(T[i]&&ok(i)))return false;return true};
const achCamp=(a,b)=>{let n=0;for(let i=a;i<b;i++)if(campWon(i))n++;return n};
// id:[分類,称号,条件,格(1銅・2銀・3金),{v:今の値,max:目標} または {w:勝った試合の判定}]
const ACH={
 tut:[0,'新兵','チュートリアルを最後まで終える',1,{v:()=>{try{return localStorage.tcTut?1:0}catch{return 0}},max:1}],
 win1:[0,'小隊長','試合に勝つ',1,{v:s=>s.win,max:1}],
 win10:[0,'中隊長','10勝する',1,{v:s=>s.win,max:10}],
 win30:[0,'大隊長','30勝する',2,{v:s=>s.win,max:30}],
 win100:[0,'元帥','100勝する',3,{v:s=>s.win,max:100}],
 kill100:[0,'掃討者','敵を合計100体倒す',1,{v:s=>achKills(s),max:100}],
 kill1000:[0,'鬼神','敵を合計1,000体倒す',3,{v:s=>achKills(s),max:1000}],
 cap30:[0,'開拓者','拠点を合計30か所占領する',1,{v:s=>s.cap,max:30}],
 cap150:[0,'制圧者','拠点を合計150か所占領する',2,{v:s=>s.cap,max:150}],
 skill30:[0,'策士','特殊作戦を合計30回使う',2,{v:s=>s.skill,max:30}],
 inf:[1,'歩兵の誇り','歩兵と対戦車歩兵だけで勝つ',2,{w:f=>achOnly(f,i=>T[i][8]===0)}],
 veh:[1,'鋼鉄の騎兵','車両だけで勝つ',2,{w:f=>achOnly(f,i=>T[i][8]===1)}],
 air:[1,'蒼穹の支配者','航空機だけで勝つ',3,{w:f=>achOnly(f,airI)}],
 safe:[1,'完全無欠','味方を1体も失わずに勝つ',2,{w:f=>!f.loss}],
 few:[1,'一騎当千','出撃させた部隊が合計3体以下で勝つ',3,{w:f=>f.n>0&&f.n<=3}],
 fast:[1,'電光石火','3分以内に勝つ',2,{w:()=>elapsed<=180}],
 long:[1,'不屈','20分以上戦って勝つ',2,{w:()=>elapsed>=1200}],
 hq:[1,'本陣強襲','敵の司令部を占領して勝つ',1,{w:f=>f.hq}],
 seal:[1,'包囲の名手','敵の生産拠点をすべて封鎖して勝つ',2,{w:()=>sealWin}],
 low:[1,'起死回生','自軍の拠点が1か所以下になってから勝つ',3,{w:f=>f.low}],
 night:[1,'夜戦の名手','夜モードで勝つ',1,{w:()=>!!cfg.fog}],
 bb:[2,'戦艦狩り','戦艦を合計3隻沈める',2,{v:s=>achKills(s,null,[12]),max:3}],
 cv:[2,'海の覇者','空母を沈める',2,{v:s=>achKills(s,null,[17]),max:1}],
 sub:[2,'深海の狩人','潜水艦で艦船を合計10隻沈める',2,{v:s=>achKills(s,[13],ACH_SHIP),max:10}],
 at:[2,'戦車殺し','対戦車歩兵で戦車を合計20両倒す',2,{v:s=>achKills(s,[1],ACH_TANK),max:20}],
 giant:[2,'大物食い','歩兵で重戦車を倒す',2,{v:s=>achKills(s,[0],[4]),max:1}],
 ace:[2,'撃墜王','戦闘機で航空機を合計20機落とす',3,{v:s=>achKills(s,[8],ACH_AIR),max:20}],
 aa:[2,'空の門番','対空車両か対空ミサイル車両で航空機を合計20機落とす',2,{v:s=>achKills(s,[6,SAM],ACH_AIR),max:20}],
 bomb:[2,'絨毯爆撃','爆撃機で敵を合計30体倒す',2,{v:s=>achKills(s,[9]),max:30}],
 art:[2,'遠雷','自走砲で敵を合計30体倒す',2,{v:s=>achKills(s,[5]),max:30}],
 types:[2,'兵器博士','全20種類のユニットを出撃させる',3,{v:s=>{let n=0;for(let i=0;i<ACH_UNITS;i++)n+=s.use>>>i&1;return n},max:ACH_UNITS}],
 top:[3,'頂点','「最上級」のCPUに勝つ',2,{w:f=>f.cpu&&!camp&&cfg.difficulty==='最上級'}],
 four:[3,'乱世の覇者','4陣営の戦いで最後まで残る',2,{w:()=>NT===4}],
 ch1:[3,'若き英雄','キャンペーン第1章をすべて攻略する',1,{v:()=>achCamp(0,4),max:4}],
 ch3:[3,'反撃の旗手','キャンペーンの作戦を12個攻略する',2,{v:()=>achCamp(0,CAMP.length),max:12}],
 ch6:[3,'大陸の英雄','キャンペーンをすべて攻略する',3,{v:()=>achCamp(0,CAMP.length),max:CAMP.length}],
 run3:[3,'疾風','連戦モードで3連勝する',1,{v:()=>achRunBest(),max:3}],
 run7:[3,'破竹','連戦モードで7連勝する',2,{v:()=>achRunBest(),max:7}],
 run15:[3,'常勝','連戦モードで15連勝する',3,{v:()=>achRunBest(),max:15}],
 day:[3,'一番槍','今日の戦場をクリアする',1,{w:()=>rnd?.kind==='daily'}],
 boss:[3,'巨影を討つ者','ボス戦に勝つ',2,{w:()=>rnd?.kind==='boss'}],
 sg:[3,'将を束ねる者','すべてのショーグンで1回ずつ勝つ',3,{v:s=>s.sg.length,max:SHOGUN_IDS.length}],
 map:[3,'戦場の設計者','自作マップで勝つ',1,{w:()=>String(cfg.map).startsWith('my:')}],
 pal:[3,'戦友','オンラインで、ほかの人と同じチームで勝つ',1,{w:f=>f.ally>0}],
 rival:[3,'好敵手','オンラインで、ほかの人のいるチームに勝つ',2,{w:f=>f.foe>0}],
 all:[3,'伝説','ほかの実績をすべて達成する',3,{v:s=>Object.keys(s.got).filter(k=>k!=='all').length,max:0}]};
const ACH_IDS=Object.keys(ACH);ACH.all[4].max=ACH_IDS.length-1;
const achRunBest=()=>Math.max(rndBest(false),rndBest(true)),achOk=id=>typeof id==='string'&&Object.hasOwn(ACH,id)?id:'';

// ---------- 保存 ----------
// 別のタブで更新されていることがあるので、使うたびに読み直す。壊れた値は捨てる
function achLoad(){const s={v:1,got:{},fresh:[],title:'',win:0,cap:0,skill:0,use:0,p:{},sg:[]};let o;try{o=JSON.parse(localStorage.tcAch||'null')}catch{}if(!o||typeof o!=='object')return s;
 for(const k of['win','cap','skill'])s[k]=achInt(o[k]);s.use=achInt(o.use)&2**ACH_UNITS-1;s.p=achPairs(o.p);
 for(const k in o.got||{})if(achOk(k))s.got[k]=String(o.got[k]).slice(0,10);
 if(Array.isArray(o.sg))s.sg=[...new Set(o.sg)].filter(k=>Object.hasOwn(SHOGUN,k));if(Array.isArray(o.fresh))s.fresh=o.fresh.filter(k=>s.got[k]);if(s.got[achOk(o.title)])s.title=o.title;return s}
function achStore(s){try{localStorage.tcAch=JSON.stringify(s)}catch{}}
const achInt=v=>Number.isFinite(+v)?clamp(Math.floor(+v),0,1e9):0;
function achPairs(o){const p={};if(o&&typeof o==='object')for(const k of Object.keys(o).slice(0,900)){const m=/^(\d\d?)_(\d\d?)$/.exec(k),n=achInt(o[k]);if(m&&T[m[1]]&&T[m[2]]&&n)p[k]=n}return p}
// 目標に届いた実績を達成済みにして、新しく達成した id を返す（「伝説」は最後に数える）
function achCheck(s,win){const out=[];for(const id of ACH_IDS){const q=ACH[id][4];if(s.got[id]||!(q.v?q.v(s)>=q.max:win&&q.w(win)))continue;const d=new Date();s.got[id]=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('/');out.push(id)}return out}
// 試合以外で届いたもの（前からのキャンペーン・連戦の記録、チュートリアル）も拾う
function achSync(){const s=achLoad(),a=achCheck(s,null);if(a.length){s.fresh.push(...a);achStore(s)}return s}

// ---------- 試合中の集計（ひとり用とホスト） ----------
function achTick(dt){const R=achRun;if(!R.team){R.team=TMS().map(()=>({use:0,ids:new Set(),had:false,low:false}));R.p={};R.t=0}
 for(const u of units)if(u.hp<=0){achSeen(u);for(const v of[u,...(u.cargo||[])])if(u.lastBy!=null&&u.lastI!=null&&seatTeam(u.lastBy)!==v.team){const p=R.p[u.lastBy]||(R.p[u.lastBy]={}),k=u.lastI+'_'+v.i;p[k]=(p[k]||0)+1}}
 if((R.t-=dt)>0)return;R.t=.5;for(const u of units)achSeen(u);
 for(const t of TMS()){const q=R.team[t],n=bases.reduce((a,b)=>a+(b.team===t),0);if(n>1)q.had=true;else if(q.had)q.low=true}}
function achSeen(u){for(const v of[u,...(u.cargo||[])]){const q=achRun.team[v.team];if(q){q.use|=1<<v.i;q.ids.add(v.id)}}}
// 席 k から見た試合の内容
function achFacts(k){const t=seatTeam(k),q=achRun?.team?.[t],men=net.role?net.seats.map((s,i)=>({s,i})).filter(({s,i})=>i!==k&&(s.kind==='host'||s.kind==='guest')):[];if(!q)return null;
 return{use:q.use,n:q.ids.size,low:q.low,hq:bases.some(b=>b.type==='司令部'&&b.home>=0&&b.home!==t&&b.team===t),loss:(BR[t]||[]).reduce((a,r)=>a+(r?r.loss:0),0),cap:ST[k]?.cap||0,p:achRun.p[k]||{},ally:men.filter(({i})=>seatTeam(i)===t).length,foe:men.filter(({i})=>seatTeam(i)!==t).length,cpu:TMS().some(o=>o!==t&&cpuTeam(o))}}
function achRead(o){if(!o||typeof o!=='object')return null;const f={p:achPairs(o.p)};for(const k of['use','n','loss','cap','ally','foe'])f[k]=achInt(o[k]);for(const k of['low','hq','cpu'])f[k]=!!o[k];return f}
// 勝敗画面から1試合に1回だけ呼ばれる：記録して、達成した実績の表示を返す
function achResult(win){const R=achRun;if(!R)return'';const f=achRead(net.role==='guest'?R.got:achFacts(net.role?net.seat:0));achRun=null;if(!f)return'';
 const s=achLoad(),sg=sgOf(0);if(win){s.win++;if(sg&&!s.sg.includes(sg.id))s.sg.push(sg.id)}s.cap+=f.cap;s.skill+=sg?.n||0;s.use|=f.use&2**ACH_UNITS-1;for(const k in f.p)s.p[k]=(s.p[k]||0)+f.p[k];
 const a=achCheck(s,win?f:null);achStore(s);
 return a.length?`<section class="achGet" aria-label="達成した実績"><h2>実績達成</h2><div class="achList">${a.map(id=>achCard(id,s)).join('')}</div></section>`:''}

// ---------- 称号 ----------
const achTt=()=>achLoad().title,achTag=id=>achOk(id)?`<em class="achTag g${ACH[id][3]}">${ACH[id][1]}</em>`:'';
const achTagOf=r=>r.cpu?'':achTag(net.role?net.seats[r.k]?.tt:achTt());
// 選び直すと外れる。部屋にいるときは全員に伝える
function achEquip(id){const s=achLoad();if(id&&!s.got[id])return;s.title=s.title===id?'':id;achStore(s);
 if(net.role==='guest')net.send({t:'title',tt:s.title});else if(net.role==='host'){net.seats[0].tt=s.title;lobbyBroadcast()}
 for(const b of panel.querySelectorAll('[data-ach]')){const on=b.dataset.ach===s.title;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.querySelector('.achUse').textContent=achUse(on)}
 const e=panel.querySelector('#achNow');if(e)e.innerHTML=achNow(s);toast(s.title?'称号：'+ACH[s.title][1]:'称号を外しました')}
const achUse=on=>on?'使用中':'称号にする',achNow=s=>`${escName(playerName())} ${s.title?achTag(s.title):'<small>称号なし</small>'}`;

// ---------- 画面 ----------
let achCat=0;
const ACH_MEDAL='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 2h5l3 9h-5zM23 2h-5l-3 9h5z"/><circle cx="16" cy="20" r="9"/><path class="s" d="m16 14.500 1.700 3.500 3.900.500-2.800 2.700.700 3.800-3.500-1.800-3.500 1.800.700-3.800-2.800-2.700 3.900-.500z"/></svg>';
function achCard(id,s){const[,n,d,g,q]=ACH[id],got=s.got[id],on=s.title===id,v=got||!q.v?0:Math.min(q.max,q.v(s)),body=`<i class="achMedal g${got?g:0}">${ACH_MEDAL}</i><span class="achTxt"><b>${n}</b><small>${d}</small>`;
 if(got)return`<button class="achCard${on?' on':''}" data-ach="${id}" aria-pressed="${on}" onclick="achEquip('${id}')">${body}<small class="achDate">${escName(got)} 達成</small></span><span class="achUse">${achUse(on)}</span></button>`;
 return`<div class="achCard lock">${body}${q.v&&q.max>1?`<span class="achBar"><i style="width:${v/q.max*100}%"></i></span>`:''}</span><span class="achNum">${q.v&&q.max>1?v.toLocaleString()+' / '+q.max.toLocaleString():'未達成'}</span></div>`}
function achMenu(c){if(running)return;if(c==null)achCat=0;else achCat=c;const s=achSync(),n=Object.keys(s.got).length,fresh=s.fresh;
 show(`<h2>実績と称号</h2><p class="achHead"><span id="achNow">${achNow(s)}</span><span>達成 <b>${n}</b> / ${ACH_IDS.length}</span></p><p><small>達成した実績を押すと、その名前を称号として使えます。称号は戦績とオンラインの部屋で、名前と一緒に表示されます。トレーニングは対象外です。</small></p><div class="achTabs">${ACH_CATS.map((t,k)=>{const a=ACH_IDS.filter(id=>ACH[id][0]===k),nw=a.some(id=>fresh.includes(id));return`<button class="${k===achCat?'on':''}" aria-pressed="${k===achCat}" onclick="achMenu(${k})">${t}<small>${a.filter(id=>s.got[id]).length}/${a.length}${nw?' <b>新</b>':''}</small></button>`}).join('')}</div><div class="achList">${ACH_IDS.filter(id=>ACH[id][0]===achCat).map(id=>achCard(id,s)).join('')}</div><button onclick="menu()">戻る</button>`);
 if(fresh.some(id=>ACH[id][0]===achCat)){s.fresh=fresh.filter(id=>ACH[id][0]!==achCat);achStore(s)}}
// タイトルのボタンに、まだ見ていない達成の数を出す
function achBadge(){const b=document.getElementById('achBtn');if(!b)return;const n=achSync().fresh.length;b.innerHTML='実績と称号'+(n?` <b class="achNew">新${n}</b>`:'')}
achBadge();
