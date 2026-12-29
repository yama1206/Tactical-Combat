// 今日の戦場。日本時間の日付を種にして、全員が同じ地形・敵・条件で1日1つの戦場に挑み、クリアの速さを競う。
// 戦場はランダム戦の仕組み（randommode.js）で作り、rnd.kind='daily' として遊ぶ。保存先は Realtime Database の tcDaily/日付-戦場の印（ルールは tests/daily.rules.txt）。
// 速さは試合の中の時間（elapsed）で測る。ゲームスピードと停止は記録に影響しない。ランキングへ送るのは、登録を選んだ人だけ。
'use strict';
const DAY={col:'tcDaily',top:50,min:100,max:99999,ms:86400000,jst:32400000},DAY_TITLE='今日の戦場',DAY_RANK='今日のランキング';
const dayNo=()=>Math.floor((Date.now()+DAY.jst)/DAY.ms),dayDate=no=>{const d=new Date(no*DAY.ms);return`${d.getUTCMonth()+1}月${d.getUTCDate()}日`};
const dayFmt=t=>`${Math.floor(t/600)}:${String(Math.floor(t%600/10)).padStart(2,'0')}.${t%10}`;// t は 0.1秒単位
const dayLeft=()=>{const m=Math.ceil((DAY.ms-(Date.now()+DAY.jst)%DAY.ms)/60000);return m>=60?`${Math.floor(m/60)}時間${m%60}分`:`${m}分`};
const DAY_ISLAND=20817;// 12月30日から離島戦を抽選に加える
const dayCache=new Map(),DAY_NEW=20816;// この日（12月29日）から地形の種類が増え、自軍の初期資金も日替わりになった。前の日の戦場とランキングを変えないため、それより前は古い種類と資金10000を使う
// その日の戦場と印。印は中身から作るので、更新で戦場の作り方が変わったときは別のランキングになる（違う戦場の記録を混ぜない）
function dayStage(no=dayNo()){if(!dayCache.has(no)){const R=rndRng(Math.imul(no,2654435761)>>>0),st=rndStage({old:no<DAY_NEW?true:no<DAY_ISLAND?'classic':false,seed:Math.floor(R()*4294967296),all:true,sz:rndOf(R,['m','m','l']),diff:rndOf(R,['中級','中級','上級']),funds:9000+1000*Math.floor(R()*6),cap:6+Math.floor(R()*3)}),own=rndOf(R,SHOGUN_IDS.filter(id=>id!==st.sg)),
  // 12月30日以降の離島戦も前日と重ならない偶奇を保ち、初手で輸送できる額にする。
  baseFunds=no<DAY_NEW?10000:7000+1000*(no%2)+2000*Math.floor(R()*7),
  funds=baseFunds+2000*Math.max(0,Math.ceil((rndMinFunds(st.def.front)-baseFunds)/2000));// 自軍の初期資金 7000〜20000。偶数日と奇数日で候補を分け、前の日と必ず違う額にする
  let h=2166136261;for(const c of JSON.stringify(no<DAY_NEW?[st,own]:[st,own,funds]))h=Math.imul(h^c.codePointAt(0),16777619);dayCache.set(no,{no,st,shogun:own,funds,key:no+'-'+(h>>>0).toString(16).padStart(8,'0')})}return dayCache.get(no)}

// ---------- 端末の記録 {on:登録したか, key:鍵の元, b:{戦場の印:{t:最速, s:送信済みの記録, n:送信済みの名前}}} ----------
function dayMe(){let o=null;try{o=JSON.parse(localStorage.tcDaily||'null')}catch{}const b={};for(const[k,v]of Object.entries(o?.b||{}))if(/^\d{5}-[0-9a-f]{8}$/.test(k)&&Number.isInteger(v?.t)&&v.t>=DAY.min)b[k]={t:v.t,s:+v.s||0,n:String(v.n||'')};const ok=/^[0-9a-f]{64}$/.test(o?.key);return{on:!!o?.on&&ok,key:ok?o.key:'',b}}
function dayStore(o){const no=dayNo();o.b=Object.fromEntries(Object.entries(o.b).filter(([k])=>parseInt(k)>=no-1));try{localStorage.tcDaily=JSON.stringify(o);return true}catch{return false}}
const dayBest=D=>dayMe().b[D.key]?.t||0,dayPend=(o,D)=>{const r=o.b[D.key];return!!r&&r.t<=DAY.max&&(!r.s||r.t<r.s||r.n!==playerName())};
const dayId=async(o,D)=>(await rankSha(o.key+':id:'+D.key)).slice(0,32);// 日ごとに別の番号にして、日をまたいだ追跡をできなくする

// ---------- 通信（鍵の仕組みは ranking.js と同じ） ----------
let dayList={},daySending=null,daySendErr='',dayTab=0,dayBack=null,dayFrom='';
async function dayLoad(D,force){const L=dayList[D.key]||(dayList[D.key]={rows:null,at:0});if(L.busy||!force&&L.rows&&Date.now()-L.at<RANK.keep)return;L.busy=true;L.err='';dayPaint();
 try{const o=dayMe(),j=await rankApi(D.key+'/list',`?orderBy="t"&limitToFirst=${DAY.top}`,null,DAY.col);L.me=o.on?await dayId(o,D):'';L.rows=Object.entries(j||{}).map(([id,d])=>({id,n:cleanName(d?.n)||'プレイヤー',t:Math.floor(+d?.t)||0,at:+d?.at||0})).filter(r=>r.t>=DAY.min).sort((a,b)=>a.t-b.t||a.at-b.at);L.at=Date.now()}
 catch(e){L.err=rankWhy(e)}L.busy=false;dayPaint()}
async function dayPut(D){const o=dayMe(),r=o.b[D.key],id=await dayId(o,D),name=playerName(),old=await rankApi(D.key+'/list/'+id,'',null,DAY.col),up=!old||r.t<old.t,t=up?r.t:old.t,c=(+old?.c||0)+1,key=n=>rankSha(o.key+':'+D.key+':'+n);
 if(up||old.n!==name){await rankApi('','',{[D.key+'/list/'+id]:{n:name,t,v:VERSION,c,k:old?await key(old.c):'',at:up?{'.sv':'timestamp'}:old.at},[D.key+'/key/'+id]:await key(c)},DAY.col);if(dayList[D.key])dayList[D.key].at=0}
 const now=dayMe(),q=now.b[D.key];if(q){q.s=t;q.n=name;q.t=Math.min(q.t,t);dayStore(now)}}
// 送れなかった記録は、次に開いたときか次のクリア後に送り直す
function daySync(D){if(daySending)return daySending;const o=dayMe();if(!o.on||!dayPend(o,D))return Promise.resolve(true);daySendErr='';
 daySending=(async()=>{for(let k=0;k<4&&dayPend(dayMe(),D);k++)await dayPut(D);return true})().catch(e=>{daySendErr=rankWhy(e);return false}).then(ok=>{daySending=null;dayPaint();return ok});dayPaint();return daySending}
function dayJoin(){const D=dayStage(),o=dayMe();if(o.on||!o.b[D.key])return;if(!cleanName(cfg.name)){nameEditor(dayRankShow);return}o.on=true;o.key=o.key||rankHex(32);if(!dayStore(o)||!dayMe().on){toast('この端末に保存できないため、登録できません');return}daySync(D).then(ok=>{if(ok&&uiScreen===DAY_RANK)dayLoad(D,true)})}

// ---------- 画面 ----------
function dailyOpen(){if(running||net.role)return;const D=dayStage();if(rnd?.kind!=='daily'||rnd.day.key!==D.key)rndEnter({kind:'daily',n:1,perks:{},shogun:D.shogun,picks:[],day:D,st:D.st});
 const best=dayBest(D);show(`<h2>${DAY_TITLE}</h2><p><b class="rndBest">${dayDate(D.no)}の戦場</b>　次の戦場まで あと${dayLeft()}</p><p>全国のみんなが、同じ地形・敵・ショーグン・初期資金で挑みます。勝つまでの速さを競い、何度でも挑戦できます。</p><p>今日の自己ベスト <b class="rndBest">${best?dayFmt(best):'まだクリアしていません'}</b></p><p><button class="on" onclick="rndForm()">編成へ</button><button onclick="dayRankOpen()">${DAY_RANK}</button><button onclick="menu()">戻る</button></p>${rndBriefHTML()}<p><small>速さは試合の中の時間で測ります。ゲームスピードを変えても、停止しても、記録には影響しません。ショーグンは、まだ解放していない人でも使えます。</small></p>`)}
function dayRankOpen(back){dayBack=typeof back==='function'?back:dailyOpen;dayTab=0;dayRankShow()}
function dayRankClose(){const b=dayBack||dailyOpen;dayBack=null;b()}
const dayTabD=()=>dayStage(dayNo()-dayTab);
function dayTabSet(k){dayTab=k;dayRankShow()}
function dayRankShow(){const D=dayTabD();show(`<h2>${DAY_RANK}</h2><p class="dayTabs">${['今日','昨日'].map((n,k)=>`<button class="${dayTab===k?'on':''}" aria-pressed="${dayTab===k}" onclick="dayTabSet(${k})">${n}（${dayDate(dayNo()-k)}）</button>`).join('')}</p><div id="dayMe" class="rankMe"></div><button onclick="dayRankClose()">戻る</button><div id="dayRows"></div>`);dayPaint();
 if(!dayTab&&dayMe().on&&dayPend(dayMe(),D))daySync(D).then(()=>{if(uiScreen===DAY_RANK)dayLoad(D,true)});else dayLoad(D)}
const dayPlace=(L,r)=>L.rows.findIndex(x=>x.t===r.t)+1;
function dayMeHTML(){const D=dayTabD(),L=dayList[D.key],o=dayMe(),best=o.b[D.key]?.t,mine=L?.rows?.find(r=>r.id===L.me),head=`<p>名前 <b>${escName(playerName())}</b>　自己ベスト <b class="rndBest">${best?dayFmt(best):'なし'}</b></p>`;
 if(dayTab)return head+(mine?`<p>結果 <b class="rndBest">${dayPlace(L,mine)}位</b></p>`:'');
 if(!best)return'<p>今日の戦場をクリアすると、ランキングに登録できます。</p>';
 const name='<button onclick="nameEditor(dayRankShow)">名前を変更</button>';
 if(!o.on)return head+name+'<button class="on" onclick="dayJoin()">ランキングに登録</button><p><small>名前とクリアの速さが、だれでも見られるランキングに載ります。登録すると、次の日からもクリアするたびに自動で送ります。</small></p>';
 return head+name+(daySending?'<p>記録を送っています…</p>':daySendErr?`<p>記録を送れませんでした。${daySendErr}</p><button onclick="dayRankShow()">もう一度送る</button>`:mine?`<p>登録済み・現在 <b class="rndBest">${dayPlace(L,mine)}位</b></p>`:`<p>登録済み${L?.rows&&!L.busy?`・${DAY.top}位以内をめざしましょう`:''}</p>`)}
function dayRowsHTML(){const D=dayTabD(),L=dayList[D.key];if(L?.err)return`<p>${L.err}</p><button onclick="dayLoad(dayTabD(),true)">もう一度読み込む</button>`;if(!L?.rows)return'<p>読み込んでいます…</p>';if(!L.rows.length)return`<p>${dayTab?'昨日の記録はありません。':'まだ記録がありません。最初の1人になれます。'}</p>`;
 return`<ol class="rankRows">${L.rows.map(r=>{const p=dayPlace(L,r);return`<li class="${r.id===L.me?'me':''}${p<4?' top'+p:''}"><i>${p}</i><span><b>${escName(r.n)}</b></span><strong>${dayFmt(r.t)}</strong></li>`}).join('')}</ol>`}
const dayNoteHTML=D=>!dayMe().on?'':daySending?'<small>ランキングへ記録を送っています…</small>':daySendErr||dayPend(dayMe(),D)?'<small>ランキングへ送れませんでした。次の機会に送り直します。</small>':'<small>ランキングの記録は最新です</small>';
function dayPaint(){if(panel.style.display==='none')return;if(uiScreen===DAY_RANK)for(const[k,h]of[['dayMe',dayMeHTML()],['dayRows',dayRowsHTML()]]){const el=document.getElementById(k);if(el&&el.dataset.h!==h){el.innerHTML=el.dataset.h=h;padF=null}}
 const el=document.getElementById('dayNote');if(el&&rnd?.day)el.innerHTML=dayNoteHTML(rnd.day)}
// 試合の終わり（randommode.js の rndEnd から）
function dayEnd(win,rows,report){const D=rnd.day,t=Math.max(DAY.min,Math.ceil(elapsed*10)),o=dayMe(),old=o.b[D.key]?.t||0,rec=win&&(!old||t<old),today=D.no===dayNo();let foot;
 if(rec){o.b[D.key]={...(o.b[D.key]||{s:0,n:''}),t};dayStore(o);daySync(D)}
 const btn=`<button class="on" onclick="rndForm()">もう一度挑戦</button><button onclick="dayFromResult()">${dayMe().on||!win&&!old?DAY_RANK:'ランキングに登録'}</button>`;
 if(win)foot=`<h2>クリアタイム ${dayFmt(t)}${rec?old?'　自己ベスト更新！':'　初クリア！':''}</h2>${rec?'':`<p><small>自己ベスト ${dayFmt(old)}</small></p>`}<p id="dayNote">${dayNoteHTML(D)}</p>`;else foot=`<p>${old?`自己ベスト ${dayFmt(old)}`:'今日の戦場は、まだクリアしていません。'}</p>`;
 dayFrom=resultHTML(win,rows,report,foot+(today?btn:'<p><small>日付が変わり、次の戦場になりました。</small></p><button class="on" onclick="dailyOpen()">新しい今日の戦場へ</button>'));show(dayFrom)}
function dayFromResult(){const html=dayFrom;dayRankOpen(()=>{show(html);dayPaint()})}
