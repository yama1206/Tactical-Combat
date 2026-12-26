// 自作マップの編集画面。正方形パネルを並べてマップを作り、localStorage.tcMaps に自動保存する。
// マップの定義・検査・描画（mapNormalize / mapCheck / mapRegister / drawTiles）は index.html の「2b 自作マップ」にある。
'use strict';
const ED_TILES=[['g','草地'],['o','荒れ地'],['p','舗装'],['.','消す'],['r','道路'],['t','森'],['k','岩'],['h','建物'],['m','山'],['w','川'],['b','橋'],['f','浅瀬'],['s','海'],['x','岩礁']];
const ED_TIP={'g':'地面を草地にします（見た目だけ変わります）','o':'地面を荒れ地にします（見た目だけ変わります）','p':'地面を舗装にします（見た目だけ変わります）','.':'平地に戻します。拠点も消えます','r':'移動が速くなる道','t':'地上ユニットが隠れられる森。少し遅くなります','k':'壊せない岩。地上は通れません','h':'攻撃で壊せる建物','m':'歩兵だけが登れる山','w':'車両は渡れない川。歩兵は遅くなります','b':'川や海の上を渡れる橋','f':'車両も渡れる浅瀬。遅くなります','s':'艦船が進む海。2マス以上の幅が必要です','x':'艦船も通れない岩礁'};
const ED_TEAMS=[[0,'自軍'],[1,'敵軍'],[-1,'中立']],ED_GROUND=[['grass','草地'],['rough','荒れ地'],['pavement','舗装']];
let ed=null,edFrom='',edNew={sz:'s',g:'grass'};

// ---------- 保存 ----------
function edStore(){try{localStorage.tcMaps=JSON.stringify(myMaps);return true}catch{toast('保存できませんでした（ブラウザの保存領域がいっぱいです）');return false}}
function edCommit(d){const k=myMaps.findIndex(m=>m.id===d.id),n=mapNormalize(d);if(k>=0)myMaps[k]=n;else myMaps.push(n);const key='my:'+n.id;mapRegister(key,n);if(cfg.map===key){if(!MAPS[key].ok){cfg.map='河川';save()}mapDirty=miniDirty=true}return edStore()}

// ---------- 一覧 ----------
function edList(from){if(running||net.role)return;if(from!==undefined)edFrom=from;else if(uiScreen==='TACTICAL COMBAT')edFrom='';ed=null;const full=myMaps.length>=MY_MAP_MAX,shares=typeof shMine==='function'?shMine():{};
 show(`<h2>マイマップ</h2><p>四角いパネルを並べて、自分だけのマップを作れます。</p><div class="edCards">${myMaps.map(d=>{const key='my:'+d.id,ok=MAPS[key].ok,[w,h,n]=TILE_SIZES[d.sz];const pub=shares[d.id];return`<div class="edCard"><img src="${mapThumb(key)}" alt=""><div><b>${escName(d.n)}</b><small>${n} ${w}×${h}・${ok?'遊べます':'<span class="edNg">未完成</span>'}${pub?.ok?'・公開中':''}</small><p>${ok?`<button onclick="edPlay('${d.id}')">遊ぶ</button>`:''}<button onclick="edOpen('${d.id}')">編集</button><button onclick="edCopy('${d.id}')" ${full?'disabled':''}>複製</button>${ok||pub?.ok?`<button onclick="shPage('${d.id}')">公開</button>`:''}<button onclick="edDelAsk('${d.id}')">削除</button></p></div></div>`}).join('')||'<p><small>まだマップがありません</small></p>'}</div><p><button class="on" onclick="edCreate()" ${full?'disabled':''}>＋ 新しいマップ</button><button onclick="shOpen('')">みんなのマップ</button><button onclick="edLeave()">戻る</button></p><p><small>作ったマップはこのブラウザに保存されます（${myMaps.length}/${MY_MAP_MAX}）。オンライン対戦ではホストのマップが参加者にも届きます。</small></p>`)}
function edLeave(){if(edFrom==='setup')renderSetup();else menu()}
function edPlay(id){const key='my:'+id;if(!MAPS[key]?.ok)return;if(edFrom!=='setup'){matchSetup('free')}pickMap(key);if(uiScreen!=='試合の設定')renderSetup()}
function edCopy(id){const d=myMaps.find(m=>m.id===id);if(!d||myMaps.length>=MY_MAP_MAX)return;edCommit({...d,id:edId(),n:[...d.n].slice(0,12).join('')+'のコピー'});edList()}
function edDelAsk(id){const d=myMaps.find(m=>m.id===id);if(d)show(`<h2>マップを削除しますか？</h2><p>「${escName(d.n)}」を削除します。元には戻せません。${shMine()[id]?'公開も取り消します。':''}</p><button onclick="edDel('${id}')">削除する</button><button onclick="edList()">キャンセル</button>`)}
async function edDel(id){if(shMine()[id]){if(!await shRemove(id)||!myMaps.some(m=>m.id===id))return}myMaps=myMaps.filter(m=>m.id!==id);delete MAPS['my:'+id];delete mapThumbCache['my:'+id];if(cfg.map==='my:'+id){cfg.map='河川';save()}edStore();if(!running&&!net.role&&(uiScreen==='マップを削除しますか？'||uiScreen==='マイマップ'))edList()}
const edId=()=>Math.random().toString(36).slice(2,10).padEnd(8,'0');
function edCreate(){const pick=(k,list)=>list.map(([v,n])=>`<button class="${edNew[k]===v?'on':''}" onclick="edNew.${k}='${v}';edCreate()">${n}</button>`).join('');
 show(`<h2>新しいマップ</h2><h3>大きさ</h3><p>${pick('sz',Object.entries(TILE_SIZES).map(([k,[w,h,n]])=>[k,`${n}<br><small>${w}×${h}マス</small>`]))}</p><h3>地面</h3><p>${pick('g',ED_GROUND)}</p><p><button class="on" onclick="edMake()">作り始める</button><button onclick="edList()">戻る</button></p>`)}
// 最初から遊べるように、両軍の司令部・工場・空港と中央の道・都市を置いておく
function edMake(){const[w,h]=TILE_SIZES[edNew.sz],y=h>>1,t=Array(w*h).fill('.');for(let x=1;x<w-1;x++)t[y*w+x]='r';const b=[];for(const m of[0,1]){const X=v=>m?w-1-v:v;b.push([X(1),y,m,0],[X(3),y-2,m,1],[X(3),y+2,m,2],[X((w>>1)-3),m?y+3:y-3,-1,3])}
 let n=1;while(myMaps.some(m=>m.n==='マイマップ'+n))n++;const d={id:edId(),n:'マイマップ'+n,sz:edNew.sz,g:edNew.g,t:t.join(''),b};edCommit(d);edOpen(d.id)}

// ---------- 編集画面 ----------
function edOpen(id){const d=myMaps.find(m=>m.id===id);if(!d)return;const[cw,ch]=TILE_SIZES[d.sz];ed={d:structuredClone(d),t:[...d.t],gd:[...d.gd],cw,ch,undo:[],redo:[],tool:'r',base:-1,team:0,sym:false,hand:false,z:0,x:0,y:0,layer:null,dirty:true,ptr:new Map(),last:null,snap:null,pinch:null,cur:null,pad:false,padPaint:false};edRender()}
function edRender(){const e=ed;show(`<h2>マップ作成</h2><div class="edTop"><button onclick="edList()">戻る</button><button class="edName" onclick="edRename()" aria-label="名前を変更"><span>${escName(e.d.n)}</span> ✎</button><button id="edUndo" onclick="edUndo()">取り消す</button><button id="edRedo" onclick="edUndo(1)">やり直す</button><button id="edPlayB" class="on" onclick="edPlay('${e.d.id}')">遊ぶ</button></div><div class="edStage"><canvas id="edC"></canvas><div class="edZoom"><button onclick="edZoom(1.4)" aria-label="拡大">＋</button><button onclick="edZoom(1/1.4)" aria-label="縮小">－</button><button id="edHand" onclick="ed.hand=!ed.hand;edSync()">移動</button></div></div><div class="edSide"><div id="edStat" class="edStat" role="status"></div><div class="edPal" aria-label="地形パネル">${ED_TILES.map(([k,n])=>`<button class="edT" data-t="${k}" onclick="edTool('${k}')"><canvas width="72" height="72"></canvas><span>${n}</span></button>`+(k==='p'?'<button class="edT" id="edFill" onclick="edFill()"><b>▦</b><span>全面</span></button>':'')).join('')}</div><div class="edOwn"><button id="edSym" onclick="ed.sym=!ed.sym;edSync()">左右対称</button><span class="edTeams">${ED_TEAMS.map(([v,n])=>`<button data-m="${v}" onclick="edTeam(${v})">${n}</button>`).join('')}</span></div><div class="edPal edBases" aria-label="拠点パネル">${TILE_BASES.map((n,k)=>`<button class="edT" data-b="${k}" onclick="edBase(${k})"><canvas width="72" height="72"></canvas><span>${n}</span></button>`).join('')}</div></div>`);
 const hint=panel.querySelector('.padhint');if(hint)hint.textContent=`パネルを選んで${PN('ok')}で盤面へ / 盤面：${DN()} 移動・${PN('ok')} 置く（押しながら連続）・L1/R1 パネル切替・${PN('back')} パネル選びへ`;
 const cv=document.getElementById('edC');cv.addEventListener('pointerdown',edDown);cv.addEventListener('pointermove',edMove);for(const n of['pointerup','pointercancel'])cv.addEventListener(n,edUp);cv.addEventListener('wheel',v=>{v.preventDefault();edZoom(v.deltaY<0?1.15:1/1.15,v.offsetX,v.offsetY)},{passive:false});cv.addEventListener('contextmenu',v=>v.preventDefault());
 if(e.ro)e.ro.disconnect();e.ro=new ResizeObserver(()=>{if(ed===e){edFit();edDraw()}});e.ro.observe(cv.parentElement);edIcons();edSync();edCheck();edFit();edDraw()}
function edRename(){show(`<h2>マップの名前</h2><div class="textEntry"><input aria-label="マップの名前" id="edNameIn" maxlength="16" value="${escName(ed.d.n)}" autocomplete="off"><small>16文字まで</small></div><button class="on" onclick="edNameOk()">決定</button><button onclick="edRender()">キャンセル</button>`);const i=document.getElementById('edNameIn');i.addEventListener('keydown',v=>{v.stopPropagation();if(v.key==='Enter'&&!v.isComposing)edNameOk()});if(device!=='pad')i.focus()}
function edNameOk(){const v=document.getElementById('edNameIn').value.trim();if(v)ed.d.n=v;edSave();edRender()}

// 今の盤面を MAPS と同じ形にして描画に使う
function edMap(){const M=ed.M||(ed.M={cols:ed.cw,rows:ed.ch,w:ed.cw*TILE,h:ed.ch*TILE});M.tiles=ed.t.join('');M.g=ed.d.g;M.gd=ed.gd.join('');M.bases=ed.d.b.map(([x,y,m,k])=>[(x+.5)*TILE,(y+.5)*TILE,m,TILE_BASES[k]]);return M}
function edPaintMap(m,M){if(!texFill(m,M.g,0,0,M.w,M.h)){m.fillStyle=M.g==='rough'?'#8a8068':M.g==='pavement'?'#9a958a':'#778a56';m.fillRect(0,0,M.w,M.h)}drawTiles(m,M,true,0);drawTiles(m,M,true,1);drawObstacles(m,tileObstacles(M),M,true);
 for(const[x,y,team,type]of M.bases){const im=baseSprite({type,team});if(im)m.drawImage(im,x-50,y-50,100,100);else{m.fillStyle=team<0?'#ddd':tc(team).base;m.fillRect(x-40,y-40,80,80);m.fillStyle='#111';m.font='bold 24px sans-serif';m.textAlign='center';m.fillText(type,x,y+8)}m.strokeStyle=team<0?'#e8e3cf':tc(team).base;m.lineWidth=5;m.strokeRect(x-47,y-47,94,94)}}
function edIcons(){const one=(b,tiles,cols,bases,ox,g=ed.d.g)=>{const m=b.querySelector('canvas').getContext('2d');m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,72,72);m.scale(.72,.72);m.translate(-ox,0);edPaintMap(m,{cols,rows:1,w:cols*TILE,h:TILE,tiles,g,gd:groundKey(g).repeat(cols),bases});return m};
 for(const b of panel.querySelectorAll('[data-t]')){const k=b.dataset.t;if(GROUND[k]){one(b,'.',1,[],0,GROUND[k][0]);continue}const m=one(b,k==='b'?'.b.':k,k==='b'?3:1,[],k==='b'?100:0);if(k==='.'){for(const[w,col]of[[20,'#000a'],[10,'#ff9a80']]){m.lineCap='round';m.lineWidth=w;m.strokeStyle=col;m.beginPath();m.moveTo(26,26);m.lineTo(74,74);m.moveTo(74,26);m.lineTo(26,74);m.stroke()}}}for(const b of panel.querySelectorAll('[data-b]'))one(b,'.',1,[[50,50,ed.team,TILE_BASES[+b.dataset.b]]],0)}
function edSync(){const on=(el,v)=>{if(el){el.classList.toggle('on',v);el.setAttribute('aria-pressed',v)}};for(const b of panel.querySelectorAll('[data-t]'))on(b,ed.base<0&&b.dataset.t===ed.tool);for(const b of panel.querySelectorAll('[data-b]'))on(b,+b.dataset.b===ed.base);for(const b of panel.querySelectorAll('[data-m]'))on(b,+b.dataset.m===ed.team);on(document.getElementById('edSym'),ed.sym);on(document.getElementById('edHand'),ed.hand);
 const u=document.getElementById('edUndo'),r=document.getElementById('edRedo');if(u)u.disabled=!ed.undo.length;if(r)r.disabled=!ed.redo.length}
function edTool(k){ed.tool=k;ed.base=-1;ed.hand=false;edSync();edTip(ED_TIP[k]);edPadIn()}
function edBase(k){ed.base=k;ed.hand=false;if(k===0&&ed.team<0)ed.team=0,edIcons();edSync();edTip(k===0?'司令部は軍に1つだけ。置くと前の場所から移ります':k===4?'港のとなりには2×2以上の海が必要です':ED_TEAMS.find(t=>t[0]===ed.team)[1]+'の'+TILE_BASES[k]+'を置きます');edPadIn()}
function edTeam(m){ed.team=m;if(m<0&&ed.base===0)ed.base=3;if(ed.base<0)ed.base=m<0?3:1;ed.hand=false;edIcons();edSync()}
function edTip(s){const el=document.getElementById('edStat');if(!el||!s)return;el.className='edStat';el.textContent=s;clearTimeout(ed.tipT);const e=ed;ed.tipT=setTimeout(()=>{if(ed===e)edCheck()},2600)}
function edCheck(){const el=document.getElementById('edStat'),r=mapCheck({...ed.d,t:ed.t.join('')});if(el){el.className='edStat '+(r.err.length?'ng':r.warn.length?'warn':'ok');el.textContent=r.err.length?`あと${r.err.length}つ：${r.err[0]}`:r.warn[0]||'遊べます（自動で保存しています）'}const p=document.getElementById('edPlayB');if(p)p.disabled=!!r.err.length}

// ---------- パネルを置く ----------
const edSnap=()=>({t:ed.t.join(''),gd:ed.gd.join(''),b:structuredClone(ed.d.b)});
function edRestore(s){ed.t=[...s.t];ed.gd=[...s.gd];ed.d.b=structuredClone(s.b);ed.dirty=true}
function edSave(){ed.d.t=ed.t.join('');ed.d.gd=ed.gd.join('');edCommit(ed.d)}
function edBegin(){ed.snap=edSnap();ed.last=null}
function edEnd(){const s=ed.snap;ed.snap=null;ed.last=null;if(!s)return;const n=edSnap();if(s.t===n.t&&s.gd===n.gd&&JSON.stringify(s.b)===JSON.stringify(n.b))return;ed.undo.push(s);if(ed.undo.length>60)ed.undo.shift();ed.redo=[];edSave();edSync();edCheck()}
function edUndo(re){const a=re?ed.redo:ed.undo,b=re?ed.undo:ed.redo;if(!a.length)return;b.push(edSnap());edRestore(a.pop());edSave();edSync();edCheck();edDraw()}
function edPut(x,y,team=ed.team){if(x<0||y<0||x>=ed.cw||y>=ed.ch)return;const i=y*ed.cw+x,B=ed.d.b,k=B.findIndex(b=>b[0]===x&&b[1]===y);
 if(ed.base>=0){const K=ed.base;if(k>=0&&B[k][2]===team&&B[k][3]===K)return;const old=K===0?B.findIndex(b=>b[2]===team&&b[3]===0):-1;if(old<0&&k<0&&B.length>=MAP_BASE_MAX){edTip('拠点は'+MAP_BASE_MAX+'か所までです');return}ed.d.b=B.filter((_,j)=>j!==k&&j!==old);ed.d.b.push([x,y,team,K]);if(TILE_BLOCK.includes(ed.t[i]))ed.t[i]='.'}
 else if(GROUND[ed.tool]){ed.gd[i]=ed.tool;if('rwbfmsx'.includes(ed.t[i]))ed.t[i]='.'}// 森・岩・建物は残して地面だけ替える
 else{if(k>=0){if(ed.tool==='.')ed.d.b=B.filter((_,j)=>j!==k);else if(TILE_BLOCK.includes(ed.tool)){edTip('拠点の上には置けません。先に「消す」で拠点を消してください');return}}if(ed.t[i]===ed.tool&&k<0)return;ed.t[i]=ed.tool}ed.dirty=true}
function edFill(){if(ed.base>=0||!GROUND[ed.tool]){edTip('先に草地・荒れ地・舗装のどれかを選んでください');return}edBegin();ed.gd.fill(ed.tool);ed.dirty=true;edEnd();edDraw()}
function edStroke(x,y){const a=ed.last||{x,y},n=ed.base>=0?0:Math.max(Math.abs(x-a.x),Math.abs(y-a.y));if(ed.last&&a.x===x&&a.y===y)return;for(let k=n?1:0;k<=n;k++){const px=n?Math.round(a.x+(x-a.x)*k/n):x,py=n?Math.round(a.y+(y-a.y)*k/n):y;edPut(px,py);if(ed.sym)edPut(ed.cw-1-px,py,ed.team<0?-1:1-ed.team)}ed.last={x,y};edDraw()}

// ---------- 表示と入力 ----------
// z=1マスの表示px、x,y=画面左上に見えている盤面の位置（マス）
function edFit(){const s=document.querySelector('.edStage');if(!s)return;const cv=document.getElementById('edC'),w=cv.clientWidth,h=cv.clientHeight,r=Math.min(2,devicePixelRatio||1);if(!w||!h)return;cv.width=Math.round(w*r);cv.height=Math.round(h*r);ed.vw=w;ed.vh=h;const f=Math.min(w/ed.cw,h/ed.ch);if(!ed.z||ed.z<f||ed.fitted)ed.z=f,ed.fitted=true;ed.fit=f;edClamp()}
function edClamp(){const f=(p,n,v)=>v/ed.z>=n?(n-v/ed.z)/2:clamp(p,0,n-v/ed.z);ed.x=f(ed.x,ed.cw,ed.vw);ed.y=f(ed.y,ed.ch,ed.vh)}
function edZoom(k,px=ed.vw/2,py=ed.vh/2){const wx=ed.x+px/ed.z,wy=ed.y+py/ed.z;ed.z=clamp(ed.z*k,ed.fit,Math.max(90,ed.fit));ed.fitted=ed.z<=ed.fit*1.001;ed.x=wx-px/ed.z;ed.y=wy-py/ed.z;edClamp();edDraw()}
let edRaf=0;function edDraw(){if(!edRaf)edRaf=requestAnimationFrame(()=>{edRaf=0;edPaint()})}
function edPaint(){const cv=document.getElementById('edC');if(!ed||!cv||!ed.z)return;const e=ed,g2=cv.getContext('2d'),r=cv.width/e.vw,S=48;
 if(e.dirty||!e.layer){e.layer=e.layer||document.createElement('canvas');e.layer.width=e.cw*S;e.layer.height=e.ch*S;const m=e.layer.getContext('2d');m.scale(S/TILE,S/TILE);edPaintMap(m,edMap());e.dirty=false}
 g2.setTransform(r,0,0,r,0,0);g2.fillStyle='#0c1216';g2.fillRect(0,0,e.vw,e.vh);const X=x=>(x-e.x)*e.z,Y=y=>(y-e.y)*e.z;g2.imageSmoothingQuality='high';g2.drawImage(e.layer,X(0),Y(0),e.cw*e.z,e.ch*e.z);
 g2.beginPath();for(let x=0;x<=e.cw;x++){g2.moveTo(X(x),Y(0));g2.lineTo(X(x),Y(e.ch))}for(let y=0;y<=e.ch;y++){g2.moveTo(X(0),Y(y));g2.lineTo(X(e.cw),Y(y))}g2.strokeStyle='#0000002e';g2.lineWidth=1;g2.stroke();
 if(e.sym){g2.setLineDash([6,5]);g2.strokeStyle='#ffe0a3';g2.lineWidth=2;g2.beginPath();g2.moveTo(X(e.cw/2),Y(0));g2.lineTo(X(e.cw/2),Y(e.ch));g2.stroke();g2.setLineDash([])}
 const c=e.cur;if(c&&(e.pad||device==='pc')){const box=(x,y)=>{g2.strokeStyle='#000';g2.lineWidth=5;g2.strokeRect(X(x),Y(y),e.z,e.z);g2.strokeStyle='#ffdf70';g2.lineWidth=2.5;g2.strokeRect(X(x),Y(y),e.z,e.z)};if(e.sym){g2.globalAlpha=.6;box(e.cw-1-c.x,c.y);g2.globalAlpha=1}box(c.x,c.y)}}
const edCell=v=>({x:Math.floor(ed.x+v.offsetX/ed.z),y:Math.floor(ed.y+v.offsetY/ed.z)});
function edDown(v){v.preventDefault();if(!ed)return;device=v.pointerType==='touch'?'touch':'pc';ed.pad=false;try{v.target.setPointerCapture(v.pointerId)}catch{}ed.ptr.set(v.pointerId,{x:v.offsetX,y:v.offsetY});
 // 2本目の指が触れたら、書きかけを取り消して移動・拡大に切り替える
 if(ed.ptr.size>=2){if(ed.snap){edRestore(ed.snap);ed.snap=null;ed.last=null}ed.pinch=edSpan();ed.pan=false;edDraw();return}
 ed.pan=ed.hand||v.button===1||v.button===2;if(ed.pan)return;edBegin();const c=edCell(v);edStroke(c.x,c.y)}
const edSpan=()=>{const[a,b]=[...ed.ptr.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
function edMove(v){if(!ed)return;const p=ed.ptr.get(v.pointerId);if(!p){if(v.pointerType==='mouse'){const c=edCell(v),in0=c.x>=0&&c.y>=0&&c.x<ed.cw&&c.y<ed.ch;if(c.x!==ed.cur?.x||c.y!==ed.cur?.y){ed.cur=in0?c:null;edDraw()}}return}
 const dx=v.offsetX-p.x,dy=v.offsetY-p.y;p.x=v.offsetX;p.y=v.offsetY;
 if(ed.pinch){if(ed.ptr.size<2)return;const o=ed.pinch,n=edSpan();ed.x-=(n.x-o.x)/ed.z;ed.y-=(n.y-o.y)/ed.z;ed.pinch=n;edZoom(n.d/o.d,n.x,n.y);return}
 if(ed.pan){ed.x-=dx/ed.z;ed.y-=dy/ed.z;edClamp();edDraw();return}
 if(ed.snap){const c=edCell(v);if(v.pointerType==='mouse')ed.cur=c;edStroke(c.x,c.y)}}
function edUp(v){if(!ed)return;ed.ptr.delete(v.pointerId);if(ed.pinch){if(!ed.ptr.size)ed.pinch=null;return}ed.pan=false;edEnd()}

// ---------- パッド ----------
// パネルを決定すると盤面のカーソルへ移る。戻るボタンでパネル選びへ
function edPadIn(){if(device!=='pad')return;ed.pad=true;ed.padPaint=false;ed.cur=ed.cur||{x:ed.cw>>1,y:ed.ch>>1};ed.rep=0;ed.dir='';padFocus(null);edReveal();edDraw()}
function edReveal(){const c=ed.cur,w=ed.vw/ed.z,h=ed.vh/ed.z;if(c.x<ed.x+1)ed.x=c.x-1;if(c.x>ed.x+w-2)ed.x=c.x-w+2;if(c.y<ed.y+1)ed.y=c.y-1;if(c.y>ed.y+h-2)ed.y=c.y-h+2;edClamp()}
function edPad(dt,a,b){if(!ed?.pad)return false;const hit=i=>b[i]&&!prev[i];
 if(PE('back',b)){edEnd();ed.pad=ed.padPaint=false;const el=panel.querySelector(ed.base>=0?`[data-b="${ed.base}"]`:`[data-t="${ed.tool}"]`);if(el)padFocus(el);edDraw();return true}
 if(hit(4)||hit(5)){edEnd();ed.padPaint=false;const all=[...ED_TILES.map(t=>t[0]),0,1,2,3,4],k=ed.base>=0?ED_TILES.length+ed.base:ED_TILES.findIndex(t=>t[0]===ed.tool),n=all[(k+(b[5]?1:-1)+all.length)%all.length];if(typeof n==='number')edBase(n);else edTool(n)}
 const d=Math.max(cfg.dead/100,.4),dx=P('left',b)||a[0]<-d?-1:P('right',b)||a[0]>d?1:0,dy=P('up',b)||a[1]<-d?-1:P('down',b)||a[1]>d?1:0,dir=dx+','+dy;
 if(!dx&&!dy)ed.dir='';else if(dir!==ed.dir||(ed.rep-=dt)<=0){ed.rep=dir===ed.dir?.08:.3;ed.dir=dir;ed.cur={x:clamp(ed.cur.x+dx,0,ed.cw-1),y:clamp(ed.cur.y+dy,0,ed.ch-1)};edReveal();if(ed.padPaint)edStroke(ed.cur.x,ed.cur.y);edDraw()}
 if(Math.abs(a[3]||0)>d)edZoom(1-a[3]*dt*1.5,(ed.cur.x+.5-ed.x)*ed.z,(ed.cur.y+.5-ed.y)*ed.z);
 if(PE('ok',b)){edBegin();ed.padPaint=true;edStroke(ed.cur.x,ed.cur.y)}else if(ed.padPaint&&!P('ok',b)){ed.padPaint=false;edEnd()}
 return true}
