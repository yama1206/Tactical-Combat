// 連戦モードの全国ランキング。保存先は Realtime Database の tcRanking（同じ場所の worlds は別のゲーム「イセログ」のデータなので触らない）。
// 参加を選んだ人だけ、名前・最高連勝・ショーグンを送る。ログインの代わりに使い捨ての鍵で本人の記録だけ更新できるようにする：
// 次の鍵は読み取り禁止の key/ に置き、更新のときに今の鍵を見せて、同時に次の鍵へ替える（検査は tests/ranking.rules.txt のルール側）。鍵の元 key はこの端末だけに保存する。
'use strict';
const RANK={url:'https://iserog-5ec23-default-rtdb.firebaseio.com',col:'tcRanking',top:50,max:300,keep:60000};
const RANK_TITLE='全国ランキング';
let rankList=null,rankAt=0,rankErr='',rankLoading=false,rankSending=null,rankSendErr='',rankBack=null;
const rankHex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('');
const rankSha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
// 端末の登録情報 {id,key,w:送信済みの連勝,n:送信済みの名前}。未参加・壊れているときは null
function rankMe(){try{const o=JSON.parse(localStorage.tcRank||'null');return o&&/^[0-9a-f]{32}$/.test(o.id)&&/^[0-9a-f]{64}$/.test(o.key)?o:null}catch{return null}}
const rankStore=o=>{try{localStorage.tcRank=JSON.stringify(o);return true}catch{return false}};
const rankWins=()=>Math.min(RANK.max,rndBest());
const rankSg=()=>{try{return Object.hasOwn(SHOGUN,localStorage.tcRunBestSg)?localStorage.tcRunBestSg:''}catch{return''}};
const rankPending=me=>rankWins()>(me.w||0)||playerName()!==me.n;

// ---------- 通信 ----------
async function rankApi(path,query='',patch,col=RANK.col){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(`${RANK.url}/${col}${path?'/'+path:''}.json${query}`,{signal:c.signal,cache:'no-store',...(patch?{method:'PATCH',body:JSON.stringify(patch)}:{})});if(!r.ok){const e=new Error('rank '+r.status);e.status=patch?0:r.status;throw e}return await r.json()}finally{clearTimeout(t)}}
const rankWhy=e=>e?.status===401||e?.status===403?'ランキングは準備中です。':e?.status===429?'今日の利用上限に達しました。時間をおいてお試しください。':'通信できませんでした。電波のよいところでお試しください。';
function rankRow(id,d){const w=Math.floor(+d?.w)||0;return{id,n:cleanName(d?.n)||'プレイヤー',w:Math.max(0,Math.min(RANK.max,w)),s:Object.hasOwn(SHOGUN,d?.s)?d.s:'',at:+d?.at||0,c:Math.floor(+d?.c)||0}}
async function rankLoad(force){if(rankLoading||!force&&rankList&&Date.now()-rankAt<RANK.keep)return;rankLoading=true;rankErr='';rankPaint();
 try{const j=await rankApi('list',`?orderBy="w"&limitToLast=${RANK.top}`);rankList=Object.entries(j||{}).map(([id,d])=>rankRow(id,d)).filter(r=>r.w>0).sort((a,b)=>b.w-a.w||a.at-b.at);rankAt=Date.now()}
 catch(e){rankErr=rankWhy(e)}rankLoading=false;rankPaint()}
// 端末の最高記録と名前を送る。送信中に記録が伸びたら、終わってからもう一度送る。失敗しても次に開いたとき・次の試合後に送り直す
function rankSync(){if(rankSending)return rankSending;const me=rankMe();if(!me||!rankWins()||!rankPending(me))return Promise.resolve(true);rankSendErr='';
 rankSending=(async()=>{for(let k=0;k<4&&rankPending(me);k++)await rankPut(me);return true})().catch(e=>{rankSendErr=rankWhy(e);return false}).then(ok=>{rankSending=null;rankPaint();return ok});rankPaint();return rankSending}
async function rankPut(me){const best=rankWins(),name=playerName(),d=await rankApi('list/'+me.id),old=d&&rankRow(me.id,d),up=!old||best>old.w,w=up?best:old.w,c=(old?.c||0)+1,key=n=>rankSha(me.key+':'+n);
 if(up||old.n!==name){await rankApi('','',{['list/'+me.id]:{n:name,w,s:up?rankSg():old.s,v:VERSION,c,k:old?await key(old.c):'',at:up?{'.sv':'timestamp'}:old.at},['key/'+me.id]:await key(c)});rankAt=0}
 me.w=w;me.n=name;rankStore(me)}
function rankJoin(){if(!rankWins()||rankMe())return;if(!cleanName(cfg.name)){nameEditor(rankShow);return}if(!rankStore({id:rankHex(16),key:rankHex(32),w:0,n:''})||!rankMe()){toast('この端末に保存できないため、登録できません');return}rankSync().then(ok=>{if(ok&&uiScreen===RANK_TITLE)rankLoad(true)});rankPaint()}

// ---------- 画面 ----------
function rankOpen(back){rankBack=typeof back==='function'?back:rndMenu;rankShow()}
function rankClose(){const b=rankBack||rndMenu;rankBack=null;b()}
function rankShow(){show(`<h2>${RANK_TITLE}</h2><p><small>連戦モードの最高連勝。上位${RANK.top}人を表示します。</small></p><div id="rankMe" class="rankMe"></div><button onclick="rankClose()">戻る</button><div id="rankList"></div>`);rankPaint();const me=rankMe();if(me&&rankWins()&&rankPending(me))rankSync().then(()=>{if(uiScreen===RANK_TITLE)rankLoad(true)});else rankLoad()}
const rankPlace=r=>rankList.findIndex(x=>x.w===r.w)+1;// 同じ連勝数は同じ順位
function rankMeHTML(){const me=rankMe(),w=rankWins(),mine=me&&rankList?.find(r=>r.id===me.id),name=`<p>名前 <b>${escName(playerName())}</b>　最高記録 <b class="rndBest">${w}連勝</b></p><button onclick="nameEditor(rankShow)">名前を変更</button>`;
 if(!w)return'<p>連戦モードで1勝すると、ランキングに登録できます。</p>';
 if(!me)return name+`<button class="on" onclick="rankJoin()">ランキングに登録</button><p><small>名前・連勝数・使ったショーグンが、だれでも見られるランキングに載ります。登録すると、次からは記録を更新するたびに自動で送ります。</small></p>`;
 return name+`<p>${rankSending?'記録を送っています…':rankSendErr?`記録を送れませんでした。${rankSendErr}</p><button onclick="rankShow()">もう一度送る</button><p>`:mine?`登録済み・現在 <b class="rndBest">${rankPlace(mine)}位</b>`:rankList&&!rankLoading?`登録済み・${RANK.top}位以内をめざしましょう`:'登録済み'}</p>`}
function rankListHTML(){if(rankErr)return`<p>${rankErr}</p><button onclick="rankLoad(true)">もう一度読み込む</button>`;if(!rankList)return'<p>読み込んでいます…</p>';if(!rankList.length)return'<p>まだ記録がありません。最初の1人になれます。</p>';const id=rankMe()?.id;
 return`<ol class="rankRows">${rankList.map(r=>{const p=rankPlace(r);return`<li class="${r.id===id?'me':''}${p<4?' top'+p:''}"><i>${p}</i><span><b>${escName(r.n)}</b><small>${r.s?SHOGUN[r.s].name:'ショーグン不明'}</small></span><strong>${r.w}連勝</strong></li>`}).join('')}</ol>`}
function rankPaint(){if(panel.style.display==='none')return;if(uiScreen===RANK_TITLE)for(const[k,h]of[['rankMe',rankMeHTML()],['rankList',rankListHTML()]]){const el=document.getElementById(k);if(el&&el.dataset.h!==h){el.innerHTML=el.dataset.h=h;padF=null}}
 const el=document.getElementById('rankNote');if(el)el.innerHTML=rankNoteHTML()}
// 連戦の勝敗画面に出す1行。参加していれば送信の状況、していなければ登録への入り口
let rankFrom='';
const rankNoteHTML=()=>!rankMe()?'':rankSending?'<small>ランキングへ記録を送っています…</small>':rankSendErr||rankPending(rankMe())?'<small>ランキングへ送れませんでした。次の機会に送り直します。</small>':'<small>ランキングの記録は最新です</small>';
function rankResult(){const html=rankWins()?`<p id="rankNote">${rankNoteHTML()}</p><button onclick="rankFromResult()">${rankMe()?RANK_TITLE:'ランキングに登録'}</button>`:'';return html}
function rankFromResult(){const html=rankFrom;rankOpen(()=>{show(html);rankPaint()})}
