// CPUの強さ（難易度）テスト（Playwright + Chromium）: node tests/difficulty.test.js
// 編成画面の選択ボタン・パッド操作・難易度ごとの命中率と生産を確認する
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+require('path').resolve(__dirname,'../index.html'));
const r=await pg.evaluate(()=>{const o={};
 matchSetup('free');setupNext();setupNext();const btns=[...document.querySelectorAll('.diff button')];o.buttons=btns.map(e=>e.textContent).join(',');
 btns[2].click();o.picked=cfg.difficulty;o.highlighted=document.querySelector('.diff button.on')?.textContent;
 o.padReachable=uiItems([panel]).some(e=>e.textContent==='最上級');
 matchSetup('train');setupNext();setupNext();o.hiddenInTraining=!document.querySelector('.diff');
 // 命中率：同じ距離・横移動する敵に対して、CPUの戦車が何発当てるか
 const cb=cpuBuy;cpuBuy=()=>{};cfg.fog=false;const hits={};for(const k of DIFF_KEYS){cfg.difficulty=k;start(false,[0]);money=[1e6,1e6];units.forEach(u=>u.hp=0);update(1/60);reserve=[[],[]];queue=[];
  const sh=spawn(3,1,900,500);sh.order={k:'hold',x:900,y:500};let hp=0,shots=0;
  for(let n=0;n<40;n++){const tg=spawn(2,0,720,420+(n%5)*40);tg.order={k:'move',x:720,y:tg.y+(n%2?300:-300)};let dmg=false;for(let f=0;f<90;f++){const c=sh.cd;update(1/60);if(sh.cd>c)shots++;sh.hp=T[3][2];if(tg.hp<T[2][2]){dmg=true;hp++;tg.hp=T[2][2]}if(!running)break}tg.hp=0;update(1/60);reserve=[[],[]]}
  hits[k]=hp+'/'+shots;running=false}cpuBuy=cb;
 o.hits=hits;
 // 生産：60秒でCPUが何体買うか（資金は十分）
 const bought={};cfg.cap=99;for(const k of DIFF_KEYS){cfg.difficulty=k;start(false,[0]);money[1]=1e6;const m0=money[1];let n=0;const ob=buy;buy=(...a)=>{if(a[1]===1)n++;return ob(...a)};for(let f=0;f<60*60&&running;f++)update(1/60);buy=ob;bought[k]=n;running=false}
 o.bought=bought;
 o.retreat=DIFF_KEYS.map(k=>{cfg.difficulty=k;return spawn(0,1,1,1).retreatAt}).join(',');
 return o});
console.log(JSON.stringify(r,null,1));console.log('ERR',errs);
const ok=r.buttons==='初級,中級,上級,最上級'&&r.picked==='上級'&&r.highlighted==='上級'&&r.padReachable&&r.hiddenInTraining&&['中級','上級','最上級'].every(k=>parseInt(r.hits['初級'])<parseInt(r.hits[k]))&&r.bought['初級']<r.bought['最上級']&&!errs.length;
console.log(ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
