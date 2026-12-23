// 自作マップの公開。合言葉（8桁の数字）で配るか、「みんなのマップ」に載せる。保存先はランキングと同じ Realtime Database の tcMaps（worlds は別のゲームのデータなので触らない）。
// list/<合言葉> がマップ本体。「みんなのマップ」に載せたものだけ at（公開日時）と p（遊ばれた回数）を持ち、一覧はその2つでしか引けない。
// key/<合言葉> は公開した端末だけが知る鍵で、だれも読めない。更新・取り消しのたびに末尾の x を付け外しして、鍵を知っていることを示す（検査は tests/maps-share.rules.txt）。
'use strict';
const SH={url:'https://iserog-5ec23-default-rtdb.firebaseio.com',col:'tcMaps',page:30,max:90,keep:60000},SH_TITLE='みんなのマップ';
let sh={sort:'at',n:SH.page,lists:{},loading:false,err:'',draft:'',one:null,busy:false,from:'',io:null};
const shUsed=[];// この起動中に遊んだ公開マップ（試合の設定のマップ選択に並べる）
const shRead=(k,d)=>{try{return JSON.parse(localStorage[k])??d}catch{return d}},shWrite=(k,v)=>{try{localStorage[k]=JSON.stringify(v);return true}catch{return false}};
// 公開したマップの控え {マイマップのid:{c:合言葉,k:鍵,x:鍵の末尾にxが付いているか,o:一覧に載せたか,h:送った内容の目印,ok:公開済みか}}
function shMine(){const o=shRead('tcMapShare',{}),r={};if(o&&typeof o==='object')for(const[id,v]of Object.entries(o))if(/^[a-z0-9]{1,16}$/.test(id)&&/^\d{8}$/.test(v?.c)&&/^[0-9a-f]{32}$/.test(v.k))r[id]=v;return r}
function shKeep(id,v){const o=shMine();if(v)o[id]=v;else delete o[id];return shWrite('tcMapShare',o)}
const shCode=c=>c.slice(0,4)+'-'+c.slice(4),shNew=()=>String(crypto.getRandomValues(new Uint32Array(1))[0]%1e8).padStart(8,'0');
const shHash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)};

// ---------- 通信 ----------
async function shApi(path,query='',method='GET',body){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(`${SH.url}/${SH.col}${path?'/'+path:''}.json${query}`,{signal:c.signal,cache:'no-store',method,...(body===undefined?{}:{body:JSON.stringify(body)})});if(!r.ok){const e=new Error('maps '+r.status);e.status=r.status;throw e}return await r.json()}finally{clearTimeout(t)}}
const shDenied=e=>e?.status===401||e?.status===403;
const shWhy=e=>shDenied(e)?'マップの公開は準備中です。':e?.status===429?'今日の利用上限に達しました。時間をおいてお試しください。':'通信できませんでした。電波のよいところでお試しください。';
const shPack=d=>({n:d.n,sz:d.sz,g:d.g,t:d.t,gd:d.gd,b:d.b.map(b=>b.join()).join(';')});
// 受け取ったマップを検査して作り直す。遊べない・壊れているものは null
function shUnpack(c,v){if(!v||typeof v!=='object'||typeof v.b!=='string')return null;const d=mapNormalize({...v,id:'x',b:v.b.split(';').map(s=>s.split(',').map(Number))});if(!d||mapCheck(d).err.length)return null;
 return{c,d,by:cleanName(v.by)||'プレイヤー',o:Number.isFinite(v.at),at:+v.at||0,p:Math.max(0,Math.floor(+v.p)||0)}}
const shKey=c=>'pub:'+c;
function shPut(m){const k=shKey(m.c);if(!MAPS[k]||!running&&!net.role&&shHash(JSON.stringify(shPack(MAPS[k].def)))!==shHash(JSON.stringify(shPack(m.d)))){mapRegister(k,m.d);if(cfg.map===k)mapDirty=miniDirty=true}MAPS[k].d='作った人：'+escName(m.by);return m}
async function shLoad(force){const s=sh.sort,old=sh.lists[s];if(sh.loading||!force&&old&&old.n>=sh.n&&Date.now()-old.t<SH.keep)return;const n=sh.n;sh.loading=true;sh.err='';shPaint();
 try{const j=await shApi('list',`?orderBy="${s}"&startAt=0&limitToLast=${n}`),raw=Object.entries(j||{});sh.lists[s]={n,t:Date.now(),more:raw.length>=n&&n<SH.max,L:raw.map(([c,v])=>shUnpack(c,v)).filter(Boolean).sort((a,b)=>b[s]-a[s]||b.at-a.at).map(shPut)}}
 catch(e){sh.err=shWhy(e)}sh.loading=false;shPaint();if(sh.sort!==s||sh.n!==n)shLoad()}
const shFindIn=c=>sh.one?.c===c?sh.one:Object.values(sh.lists).flatMap(l=>l.L).find(m=>m.c===c);
async function shFind(v){const c=String(v??'').replace(/[０-９]/g,x=>String.fromCharCode(x.charCodeAt(0)-65248)).replace(/\D/g,'');if(c.length!==8){toast('8桁の合言葉を入力してください');return}if(sh.busy)return;sh.busy=true;toast('マップを探しています…');
 try{const v=await shApi('list/'+c),m=v&&shUnpack(c,v);if(!m)toast(v?'このマップは今のバージョンでは開けません':'その合言葉のマップは見つかりません');else{sh.one=shPut(m);if(uiScreen===SH_TITLE&&!running&&!net.role)shOne()}}
 catch(e){toast(shWhy(e))}sh.busy=false}

// ---------- 公開・更新・取り消し ----------
// 鍵を見せながら書き込む。返事が届かなかった前回の書き込みで x の有無がずれていても、もう一方を試して直す
async function shWriteAs(id,s,patch){for(const x of[!s.x,!!s.x])try{await shApi('','','PATCH',{...patch,['key/'+s.c]:s.k+(x?'x':'')});s.x=x;shKeep(id,s);return}catch(e){if(!shDenied(e)||x===!!s.x)throw e}}
async function shPublish(id,open){const d=myMaps.find(m=>m.id===id);if(!d||sh.busy||!MAPS['my:'+id]?.ok)return;if(!cleanName(cfg.name)){nameEditor(()=>shPage(id));return}sh.busy=true;shPage(id);const body=shPack(d),h=shHash(JSON.stringify(body));let err=null;
 try{for(let k=0;k<3;k++){let s=shMine()[id];
   // 前回の返事だけ届かなかった場合：同じ合言葉で載っていれば公開済みとして扱う
   if(s&&!s.ok){const v=await shApi('list/'+s.c);if(v&&v.t===body.t&&v.b===body.b&&v.n===body.n&&Number.isFinite(v.at)===open){s.ok=true;s.h=h;s.o=open;shKeep(id,s);break}shKeep(id,s=null)}
   s={c:shNew(),k:rankHex(16),x:false,o:open,h,ok:false};if(!shKeep(id,s)){err={msg:'この端末に保存できないため、公開できません。'};break}
   try{await shApi('','','PATCH',{['list/'+s.c]:{...body,by:playerName(),v:VERSION,...(open?{at:{'.sv':'timestamp'},p:0}:{})},['key/'+s.c]:s.k});s.ok=true;shKeep(id,s);err=null;break}catch(e){err=e;if(!shDenied(e))break;shKeep(id,null)}}}
 catch(e){err=e}
 sh.busy=false;sh.lists={};shAfter(id,err,'公開しました')}
async function shUpdate(id){const d=myMaps.find(m=>m.id===id),s=shMine()[id];if(!d||!s||sh.busy||!MAPS['my:'+id]?.ok)return;sh.busy=true;shPage(id);let err=null,msg='公開中のマップを更新しました';const body=shPack(d);
 try{if(!await shApi('list/'+s.c)){shKeep(id,null);msg='このマップの公開は終わっていました。もう一度公開できます'}else{await shWriteAs(id,s,Object.fromEntries(Object.entries({...body,by:playerName(),v:VERSION}).map(([k,v])=>[`list/${s.c}/${k}`,v])));s.h=shHash(JSON.stringify(body));shKeep(id,s)}}catch(e){err=e}
 sh.busy=false;sh.lists={};shAfter(id,err,msg)}
// 公開をやめる。済んだら true（公開していなければそのまま true）
async function shRemove(id){const s=shMine()[id];if(!s)return true;if(sh.busy)return false;sh.busy=true;let err=null;
 try{if(await shApi('list/'+s.c))await shWriteAs(id,s,{['list/'+s.c]:null});shKeep(id,null);sh.lists={};if(sh.one?.c===s.c)sh.one=null}catch(e){err=e}
 sh.busy=false;if(err)toast('公開を取り消せませんでした。'+shWhy(err));return!err}
function shAfter(id,err,msg){const at=uiScreen==='マップの公開';if(at)shPage(id,err?(err.msg||shWhy(err)):'');if(!err)toast(msg);else if(!at)toast('マップを公開できませんでした')}

// ---------- 公開の画面 ----------
function shPage(id,err=''){const d=myMaps.find(m=>m.id===id);if(!d||running||net.role)return;const s=shMine()[id],on=s?.ok,key='my:'+id,ok=MAPS[key].ok,dis=sh.busy?'disabled':'',changed=on&&s.h!==shHash(JSON.stringify(shPack(d)));
 show(`<h2>マップの公開</h2><div class="shHead"><img src="${mapThumb(key)}" alt=""><div><b>${escName(d.n)}</b><small>作った人：${escName(playerName())}</small></div></div>${err?`<p class="edNg" role="alert">${err}</p>`:''}${sh.busy?'<p role="status">通信しています…</p>':''}`+
 (on?`<p>${s.o?'「みんなのマップ」に公開中':'合言葉を知っている人だけに公開中'}</p><div class="shCode"><small>合言葉</small><b>${shCode(s.c)}</b></div><p><button class="on" onclick="shSend('${id}')">友だちに送る</button><button onclick="shCopy('${s.c}')">合言葉をコピー</button></p>${changed?`<p><small>公開したあとに編集されています。</small><br><button onclick="shUpdate('${id}')" ${dis||(ok?'':'disabled')}>今の内容に更新する</button></p>`:''}<p><button onclick="shStopAsk('${id}')" ${dis}>公開をやめる</button><button onclick="edList()">戻る</button></p>`
 :`<div class="shPick"><button class="on" onclick="shPublish('${id}',true)" ${dis}><b>みんなのマップに載せる</b><small>だれでも一覧から見つけて遊べます。合言葉も出ます</small></button><button onclick="shPublish('${id}',false)" ${dis}><b>合言葉だけで配る</b><small>一覧には載らず、合言葉を教えた人が遊べます</small></button></div><p><button onclick="nameEditor(()=>shPage('${id}'))">名前を変更</button><button onclick="edList()">戻る</button></p><p><small>マップと、マップの名前・あなたの名前が公開されます。あとから更新も取り消しもできます（公開したこの端末だけ）。</small></p>`))}
function shStopAsk(id){const d=myMaps.find(m=>m.id===id);if(d)show(`<h2>公開をやめますか？</h2><p>「${escName(d.n)}」は合言葉でも一覧でも開けなくなります。マイマップには残ります。</p><button onclick="shStop('${id}')">公開をやめる</button><button onclick="shPage('${id}')">キャンセル</button>`)}
async function shStop(id){const p=shRemove(id);shPage(id);if(await p)toast('公開をやめました');if(uiScreen==='マップの公開')shPage(id)}
const shLink=c=>location.origin+location.pathname+'?map='+c;
async function shCopy(c,text){try{await navigator.clipboard.writeText(text||c);toast(text?'招待の文をコピーしました':'合言葉をコピーしました')}catch{toast('コピーできませんでした。合言葉を控えてください')}}
async function shSend(id){const s=shMine()[id],d=myMaps.find(m=>m.id===id);if(!s||!d)return;const text=`タクティカルコンバットのマップ「${d.n}」で遊ぼう！\n合言葉：${shCode(s.c)}\n（マップ作成 →「みんなのマップ」で入力）\n${shLink(s.c)}`;if(navigator.share)try{await navigator.share({text});return}catch(e){if(e?.name==='AbortError')return}shCopy(s.c,text)}

// ---------- みんなのマップ ----------
function shOpen(from){if(running||net.role)return;if(from!==undefined)sh.from=from;sh.one=null;sh.n=SH.page;shShow();shLoad()}
function shLeave(){if(sh.from==='setup')renderSetup();else edList()}
function shDigit(d){sh.draft=d==='del'?sh.draft.slice(0,-1):(sh.draft+d).slice(0,8);const el=document.getElementById('shIn');if(el)el.value=sh.draft}
function shShow(){const pad=device==='pad'?`<div class="kb">${[...'1234567890'].map(d=>`<button onclick="shDigit('${d}')">${d}</button>`).join('')}<button onclick="shDigit('del')">消す</button></div>`:'';
 show(`<h2>${SH_TITLE}</h2><div class="shFind"><label for="shIn">合言葉</label><input id="shIn" inputmode="numeric" maxlength="9" autocomplete="off" placeholder="8桁の数字" value="${sh.draft}" oninput="sh.draft=this.value.replace(/\\D/g,'').slice(0,8)"><button onclick="shFind(document.getElementById('shIn').value)">開く</button></div>${pad}<div class="shTabs"><button data-s="at" onclick="shSort('at')">新しい順</button><button data-s="p" onclick="shSort('p')">人気順</button><button onclick="shLeave()">戻る</button></div><div id="shList"></div>`);
 document.getElementById('shIn').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing)shFind(e.target.value)});shPaint()}
function shSort(s){sh.sort=s;sh.n=SH.page;shPaint();shLoad()}
function shMore(){sh.n=Math.min(SH.max,sh.n+SH.page);shLoad()}
const shOwn=c=>Object.values(shMine()).some(v=>v.c===c);
function shCard(m,lazy=true){const[w,h,n]=TILE_SIZES[m.d.sz],full=myMaps.length>=MY_MAP_MAX;return`<div class="edCard"><img ${lazy?`data-k="${shKey(m.c)}"`:`src="${mapThumb(shKey(m.c))}"`} alt=""><div><b>${escName(m.d.n)}</b><small>${escName(m.by)}${shOwn(m.c)?'（あなた）':''}・${n} ${w}×${h}${m.o?`<br>${m.p}回遊ばれた`:''}</small><p><button onclick="shPlay('${m.c}')">遊ぶ</button><button onclick="shSave('${m.c}')" ${full?'disabled':''} aria-label="マイマップに保存">保存</button></p></div></div>`}
function shPaint(){if(uiScreen!==SH_TITLE||panel.style.display==='none')return;const el=document.getElementById('shList');if(!el)return;for(const b of panel.querySelectorAll('.shTabs [data-s]')){b.classList.toggle('on',b.dataset.s===sh.sort);b.setAttribute('aria-pressed',b.dataset.s===sh.sort)}
 const l=sh.lists[sh.sort],html=(l?l.L.length?`<div class="edCards">${l.L.map(m=>shCard(m)).join('')}</div>`:'<p>まだ公開されたマップがありません。最初の1つを載せてみませんか？</p>':'')+(sh.err?`<p>${sh.err}</p><button onclick="shLoad(true)">もう一度読み込む</button>`:sh.loading?'<p>読み込んでいます…</p>':l?.more?'<button onclick="shMore()">もっと見る</button>':'');
 if(el.dataset.h===html)return;el.dataset.h=html;el.innerHTML=html;padF=null;
 // 縮小図は画面に入ったものから描く
 sh.io?.disconnect();sh.io=new IntersectionObserver(E=>{for(const e of E)if(e.isIntersecting){sh.io.unobserve(e.target);if(MAPS[e.target.dataset.k])e.target.src=mapThumb(e.target.dataset.k)}},{rootMargin:'150px'});for(const i of el.querySelectorAll('[data-k]'))sh.io.observe(i)}
function shOne(){const m=sh.one;show(`<h2>マップが見つかりました</h2><div class="edCards">${shCard(m,false)}</div><p><button onclick="shShow();shLoad()">戻る</button></p>`)}
function shPlay(c){const m=shFindIn(c);if(!m||running||net.role)return;shPut(m);if(!shUsed.includes(c))shUsed.unshift(c);if(sh.from!=='setup')matchSetup('free');if(teamsN()!==2)setOpt('teams',2);pickMap(shKey(c));renderSetup()}
function shSave(c){const m=shFindIn(c);if(!m||myMaps.length>=MY_MAP_MAX)return;if(edCommit({...m.d,id:edId()}))toast('マイマップに保存しました');else return;if(uiScreen===SH_TITLE)shPaint();else shOne()}
const shUsedCards=()=>shUsed.map(shKey).filter(k=>MAPS[k]?.ok).map(k=>`<button class="mapCard myMap${k===cfg.map?' on':''}" onclick="pickMap('${k}')" aria-pressed="${k===cfg.map}"><img src="${mapThumb(k)}" alt=""><span>${mapLabel(k)}</span></button>`).join('');
// 試合の開始時：一覧に載っているマップなら、1台につき1回だけ「遊ばれた回数」を足す。失敗しても試合には影響しない
function shPlayed(){const c=/^pub:(\d{8})$/.exec(cfg.map)?.[1],m=c&&shFindIn(c);if(!m?.o||net.role==='guest'||shOwn(c))return;const L=shRead('tcMapPlayed',[]);if(!Array.isArray(L)||L.includes(c)||!shWrite('tcMapPlayed',[...L,c].slice(-300)))return;shApi(`list/${c}/p`,'','PUT',{'.sv':{increment:1}}).then(()=>{m.p++},()=>{})}
// 招待のリンク（?map=合言葉）から開いたとき
{const c=new URLSearchParams(location.search).get('map');if(/^\d{8}$/.test(c||'')){const q=new URLSearchParams(location.search);q.delete('map');try{history.replaceState(history.state,'',location.pathname+(q+''?'?'+q:''))}catch{}const go=()=>{if(typeof edList!=='function'||typeof rankHex!=='function'){setTimeout(go,50);return}if(running||net.role)return;sh.draft=c;shOpen('');shFind(c)};go()}}
