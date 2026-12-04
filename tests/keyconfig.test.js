// キーコンフィグ テスト: node tests/keyconfig.test.js（仮想パッドだけで 設定→ボタン配置→割り当て変更→入れ替え→保存→再読み込み→戦闘で反映→初期化 を確認）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1000,height:700}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{const P={id:'virtual',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__pad=P;navigator.getGamepads=()=>[P]});
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
const B={x:0,o:1,sq:2,tri:3,L1:4,R1:5,L2:6,R2:7,opt:9,up:12,down:13,left:14,right:15};
const press=async k=>{await pg.evaluate(k=>{__pad.buttons[k].pressed=true},B[k]);await pg.waitForTimeout(80);await pg.evaluate(k=>{__pad.buttons[k].pressed=false},B[k]);await pg.waitForTimeout(80)};
const st=()=>pg.evaluate(()=>({h:(panel.querySelector('h1,h2')||{}).textContent,panel:panel.style.display!=='none',focus:padF?padF.textContent.trim():null,binding:padBinding&&padBinding.k,map:cfg.padMap,mode,running}));
const r={};
const go=async(t,dirs=['down','right'])=>{for(let i=0;i<40&&!(await st()).focus?.startsWith(t);i++){const f=(await st()).focus;await press(dirs[0]);if((await st()).focus===f)await press(dirs[1])}};
// 設定画面をパッドで開き、↓ を押してキーコンフィグボタンへ
await go('設定');await press('x');r.settings=(await st()).h;
await go('ボタン配置');await press('x');r.cfg=(await st()).h;
// 「指揮モード／直接操作 切替」を選んで L2 を割り当て（指揮モードの「前の命令」L2 と重なる → 前の命令は △ に入れ替わる）
await go('指揮モード／');await press('x');r.wait=(await st()).binding;await press('L2');r.after1=(await st()).map;
// 決定を □ に（指揮モードで □=生産 と重なる → 生産が × に）。以降は □ で決定できるか
await go('決定',['up','left']);await press('x');await press('sq');r.after2=(await st()).map;
r.labels=await pg.evaluate(()=>[...panel.querySelectorAll('.keycfg b')].map(e=>e.textContent).slice(0,3));
// 時間切れで取消
await press('sq');r.wait2=(await st()).binding;await pg.waitForTimeout(5300);r.cancel=(await st()).binding;
// ○ 戻る → 設定、保存確認 → 再読み込み
await press('o');r.back=(await st()).h;r.saved=await pg.evaluate(()=>JSON.parse(localStorage.tc).padMap);
await pg.reload();await pg.waitForTimeout(300);r.reloaded=(await st()).map;
// 戦闘開始（新しい決定=□）→ L2 で指揮モード
await pg.evaluate(()=>{start(true,[1,2])});await pg.waitForTimeout(200);await press('L2');r.modeAfterL2=(await st()).mode;await press('tri');r.modeAfterTri=(await st()).mode;
r.guide=await pg.evaluate(()=>{pendingCmd=null;return guideText()});
// 初期化
await pg.evaluate(()=>padReset());r.reset=(await st()).map;
const ok=r.settings==='設定'&&r.cfg==='ボタン配置'&&r.wait==='mode'&&r.after1.mode+''==='6'&&r.after1.prevc+''==='3'&&r.after2.ok+''==='2'&&r.after2.prod+''==='0'&&r.labels[0]==='□'&&r.wait2==='ok'&&r.cancel===null&&r.back==='設定'&&r.saved.mode+''==='6'&&r.reloaded.ok+''==='2'&&r.modeAfterL2==='command'&&r.modeAfterTri==='command'&&r.guide.includes('□ 決定')&&JSON.stringify(r.reset)==='{}'&&!errs.length;
console.log(JSON.stringify(r),'ERR',errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
