// チュートリアル テスト: node tests/tutorial.test.js（仮想パッドで タイトル→チュートリアル を開始し、移動・攻撃・切替・指揮・命令・全体指示・生産をパッド操作で進め、
// 以降（撃破と保有枠・封鎖・森/霧・占領・修理・勝利条件）は状態を操作して全ステップを完了。ボタン配置の変更が表示に反映されること、PC/タッチ表記、設定が元に戻ることも確認）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1000,height:700}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{const P={id:'virtual',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__pad=P;navigator.getGamepads=()=>[P]});
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
await pg.evaluate(()=>{cfg.fog=false;cfg.map='河川';cfg.repair=2;save()});
const B={x:0,o:1,sq:2,tri:3,L1:4,R1:5,L2:6,R2:7,opt:9,up:12,down:13,left:14,right:15};
const press=async k=>{await pg.evaluate(k=>{__pad.buttons[k].pressed=true},B[k]);await pg.waitForTimeout(80);await pg.evaluate(k=>{__pad.buttons[k].pressed=false},B[k]);await pg.waitForTimeout(80)};
const st=()=>pg.evaluate(()=>({i:tut?tut.i:null,done:tut?tut.done:null,box:tutEl.innerText,shown:tutEl.style.display,panel:panel.style.display!=='none',h:(panel.querySelector('h1,h2')||{}).textContent,focus:padF?padF.textContent.trim():null,mode}));
const waitStep=async(n,ms=8000)=>{const t0=Date.now();while(Date.now()-t0<ms){if((await st()).i===n)return true;await pg.waitForTimeout(100)}return false};
const sim=s=>pg.evaluate(s=>{for(let k=0;k<s*60;k++)update(1/60)},s);
const r={};
// タイトル：パッドで「チュートリアル」を選ぶ
r.titleBtn=await pg.evaluate(()=>[...panel.querySelectorAll('button')].some(e=>e.textContent.startsWith('チュートリアル（はじめて')));
await press('down');for(let i=0;i<8&&!(await st()).focus?.startsWith('チュートリアル');i++)await press('down');await press('x');await pg.waitForTimeout(250);
let s=await st();r.started=s.i===0&&s.shown==='block'&&!s.panel&&s.box.includes('コントローラー')&&s.box.includes('× で次へ');
r.cfgTemp=await pg.evaluate(()=>cfg.map==='平原'&&JSON.parse(localStorage.tc).map==='河川');
await press('x');r.s1=await waitStep(1);
// 1 移動：左スティックで目印へ
r.moveText=(await st()).box.includes('左スティック');
for(let k=0;k<80&&(await st()).i===1;k++){await pg.evaluate(()=>{const s=selected,d=Math.hypot(TUT_P1.x-s.x,TUT_P1.y-s.y)||1;__pad.axes[0]=tut.done?0:(TUT_P1.x-s.x)/d;__pad.axes[1]=tut.done?0:(TUT_P1.y-s.y)/d});await pg.waitForTimeout(100)}
await pg.evaluate(()=>{__pad.axes[0]=__pad.axes[1]=0});r.s2=await waitStep(2);
// 2 攻撃：右スティックで照準、R2で射撃
r.fireText=(await st()).box.includes('R2');
await pg.evaluate(()=>{const e=units.find(u=>u.id===tut.foe),s=selected;__pad.axes[0]=(e.x-s.x)/dist(e,s)*.6;__pad.axes[1]=(e.y-s.y)/dist(e,s)*.6;});
for(let k=0;k<100&&(await st()).i===2;k++){await pg.evaluate(()=>{const e=units.find(u=>u.id===tut.foe),s=selected;if(e){const d=dist(e,s);__pad.axes[2]=(e.x-s.x)/d;__pad.axes[3]=(e.y-s.y)/d;__pad.axes[0]=d>200?(e.x-s.x)/d*.6:0;__pad.axes[1]=d>200?(e.y-s.y)/d*.6:0}__pad.buttons[7].pressed=!!e});await pg.waitForTimeout(100)}
await pg.evaluate(()=>{__pad.buttons[7].pressed=false;__pad.axes.fill(0)});r.s3=await waitStep(3);
// 3 切替 R1
await press('R1');r.s4=await waitStep(4);
// 4 指揮モード：ボタン配置を L2 に変えると表示も変わる → L2 で指揮へ
await pg.evaluate(()=>{padSet('mode',6)});await pg.waitForTimeout(300);r.rebound=(await st()).box.includes('L2 で指揮モード');
await press('L2');r.s5=await waitStep(5);
// 5 命令：カーソル位置（操作ユニット）で×選択 → スティックで移動 → ×
await press('x');await pg.evaluate(()=>{__pad.axes[0]=1});await pg.waitForTimeout(250);await pg.evaluate(()=>{__pad.axes[0]=0});await press('x');r.s6=await waitStep(6);
// 6 全体指示：十字キー → 総攻撃
await press('up');r.ordersPanel=(await st()).h;await pg.evaluate(()=>padFocus([...panel.querySelectorAll('button')].find(e=>e.textContent==='総攻撃')));await press('x');r.s7=await waitStep(7);r.orderReset=await pg.evaluate(()=>order);
// 7 直接操作へ（L2）
await press('L2');r.s8=await waitStep(8);
// 8 生産：□ → 歩兵を× → ○ で閉じる → 完成まで早送り
await press('sq');await pg.evaluate(()=>padFocus(panel.querySelector('.prodUnits button[data-unit="0"]')));await press('x');r.queued=await pg.evaluate(()=>queue.length);await press('o');await sim(9);r.s9=await waitStep(9);
// 9 撃破と保有枠：撃破されたユニットは復活せず保有枠が空く → 生産画面を開いて確認
await sim(.1);r.noRespawn=await pg.evaluate(()=>reserve[0].length===0&&rosterCount(0)===2);await press('sq');r.s10=await waitStep(10);await press('o');
// 10 封鎖：工場が封鎖 → 敵歩兵を倒す
r.sealed=await pg.evaluate(()=>sealed(bases.find(b=>b.type==='工場'&&b.team===0)));await pg.evaluate(()=>{units.find(u=>u.id===tut.foe).hp=0});await sim(.1);r.s11=await waitStep(11);
// 11 森へ（霧オン）
r.fogOn=await pg.evaluate(()=>cfg.fog&&JSON.parse(localStorage.tc).fog===false&&tutEl.innerText.includes(fogName())&&fogName()==='夜モード');await pg.evaluate(()=>{selected.x=TUT_A.x;selected.y=TUT_A.y});r.s12=await waitStep(12);
// 12 森の敵：遠くからは見えない、近づくと見える
r.hidden=await pg.evaluate(()=>{selected.x=TUT_B.x-200;selected.y=TUT_B.y;updateVis();const e=units.find(u=>u.id===tut.foe);const far=!seen(e);selected.x=TUT_B.x-80;updateVis();return far&&seen(e)});
await pg.evaluate(()=>{units.find(u=>u.id===tut.foe).hp=0});await sim(.1);r.s13=await waitStep(13);
// 13 占領：歩兵を都市に置いて早送り
await pg.evaluate(()=>{const c=tutCity(),f=units.find(u=>u.team===0&&cls(u)===0);f.x=c.x;f.y=c.y;f.order={k:'hold',x:c.x,y:c.y}});await sim(11);r.s14=await waitStep(14);
// 14 修理：傷ついた戦車を工場へ
r.damaged=await pg.evaluate(()=>{const u=units.find(u=>u.id===tut.rep);return u&&u.hp<T[u.i][2]*.5&&cfg.repair===10});
await pg.evaluate(()=>{const u=units.find(u=>u.id===tut.rep),f=bases.find(b=>b.type==='工場'&&b.team===0);u.x=f.x+20;u.y=f.y;u.order={k:'hold',x:u.x,y:u.y};if(selected===u)selected=units.find(v=>v.team===0&&v!==u)});await sim(7);r.s15=await waitStep(15);
r.repairBack=await pg.evaluate(()=>cfg.repair===2);
// 表記：PC / タッチ
r.pcText=await pg.evaluate(()=>{device='pc';tutRender();return tutEl.innerText.includes('Enter で次へ')});r.touchText=await pg.evaluate(()=>{device='touch';tutRender();return!!tutEl.querySelector('button')});
await pg.evaluate(()=>{device='pad'});await pg.waitForTimeout(150);
// 15 勝利条件 → × で完了
await press('x');await pg.waitForTimeout(200);s=await st();r.finish=s.h==='チュートリアル完了'&&s.i===null&&s.shown==='none';
r.restored=await pg.evaluate(()=>cfg.map==='河川'&&cfg.fog===false&&cfg.repair===2&&localStorage.tcTut==='1'&&!running);
r.titleAfter=await pg.evaluate(()=>{menu();return[...panel.querySelectorAll('button')].some(e=>e.textContent==='チュートリアル')});
// 一時停止メニューからスキップ・中断
r.pause=await pg.evaluate(()=>{tutStart();const a=tut.i;menu();const has=[...panel.querySelectorAll('button')].map(e=>e.textContent);tutSkip();const b=tut.i;menu();[...panel.querySelectorAll('button')].find(e=>e.textContent==='チュートリアルをやめる').click();[...panel.querySelectorAll('button')].find(e=>e.textContent==='終了してタイトルへ').click();return a===0&&b===1&&has.includes('このステップをとばす')&&!tut&&!running&&cfg.map==='河川'});
await pg.evaluate(()=>padReset());
const ok=Object.values(r).every(v=>v===true||v==='全体指示'||v==='自由行動'||v===1)&&!errs.length;
console.log(JSON.stringify(r),'ERR',errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
