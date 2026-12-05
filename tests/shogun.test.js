// ショーグンテスト（Playwright + Chromium）: node tests/shogun.test.js
// 試合の設定での選択・常時効果（攻撃/防御/速度/収入/生産費/修理）・作戦ゲージ・特殊作戦・キー/パッド/HUDボタン・CPUの発動・通信スナップショット
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1000,height:640}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{const P={id:'virtual',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__pad=P;navigator.getGamepads=()=>[P]});
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(200);
const r=await pg.evaluate(()=>{const o={},near=(a,b)=>Math.abs(a-b)<1e-6;cfg.fog=false;
 // 試合の設定
 matchSetup('free');setupNext();const bs=[...panel.querySelectorAll('.sgpick button')];o.setupButtons=bs.length;bs.find(e=>e.getAttribute('onclick')==="setOpt('shogun','binwan')").click();o.pickedMine=cfg.shogun;
 o.padReach=uiItems([panel]).some(e=>e.getAttribute('onclick')==="setOpt('shogun','yarikuri')");setupSgChooseSide('foeShogun');panel.querySelector('.sgpick button').click();o.foeRandom=cfg.foeShogun;
 o.summary=/ショーグン/.test(setupSummaryHTML());
 const cb=cpuBuy;cpuBuy=()=>{};
 // ランダムは5人のどれか
 start(false,[0]);o.randomOk=SHOGUN_IDS.includes(shog[1].id)&&shog[0].id==='binwan';
 // 攻撃・防御の倍率
 cfg.shogun='nekketsu';cfg.foeShogun='gouka';start(false,[0]);money=[1e6,1e6];const v=spawn(4,1,900,500),hp0=v.hp;hurt(v,100,0);o.atk=hp0-v.hp;// 100*1.15*0.8=92
 shog[0].g=10;o.useOk=A('skill');o.active=shog[0].t===20&&shog[0].g===5;v.hp=hp0;hurt(v,100,0);o.atkBoost=hp0-v.hp;// 100*1.15*1.4*0.8
 for(let i=0;i<60*21;i++)update(1/60);o.expired=shog[0].t===0;
 o.useFail=(shog[0].g=1,A('skill'))===false;
 // ゲージは与ダメ・被ダメで溜まる
 shog[0].g=0;shog[1].g=0;const v2=spawn(4,1,900,600);hurt(v2,150/1.15/0.8,0);o.gDeal=Math.round(shog[0].g*100)/100;o.gTake=Math.round(shog[1].g*100)/100;
 // 生産費用（豪華+15%/やりくり-15%）と返金
 cfg.shogun='gouka';cfg.foeShogun='yarikuri';start(false,[0]);o.priceG=price(3,0);o.priceY=price(3,1);money[0]=20000;buy(3,0);const q=queue.find(q=>q.team===0);o.paid=20000-money[0];cancelQ(q.id);o.refund=money[0];
 // やりくり：資金1.2倍（最大+5000）
 money[1]=10000;shog[1].g=3;sgUse(1);o.money=money[1];money[1]=100000;shog[1].g=3;sgUse(1);o.moneyCap=money[1];
 // 敏腕：収入+10%、鼓舞で速度+25%
 cfg.shogun='binwan';cfg.foeShogun='nekketsu';start(false,[0]);money=[0,0];income=cfg.interval-.001;update(1/60);o.incomeRatio=money[0]/money[1];
 const u=spawn(3,0,500,500),x0=u.x;move(u,1,0,1);const d0=u.x-x0;u.x=x0;shog[0].g=10;sgUse(0);move(u,1,0,1);o.speedRatio=Math.round((u.x-x0)/d0*100)/100;
 // 世話焼き：補給でHP30%回復・修理2倍
 cfg.shogun='sewayaki';start(false,[0]);const h=spawn(4,0,500,500);h.hp=100;shog[0].g=4;sgUse(0);o.heal=h.hp;
 // キーボード F・パッド R3・HUDボタン
 cfg.shogun='nekketsu';start(false,[0]);shog[0].g=10;dispatchEvent(new KeyboardEvent('keydown',{key:'f'}));o.keyF=shog[0].n===1;
 shog[0].t=0;document.getElementById('skillBtn').click();o.hudBtn=shog[0].n===2;shog[0].t=0;shog[0].g=3;
 draw();o.hudShown=document.getElementById('skillBtn').style.display!=='none'&&/■/.test(document.getElementById('skillTxt').textContent);
 // 通信：スナップショットにゲージ、Bチーム視点では入れ替わる
 const sn=netSnap(1);o.snap=sn.sg&&sn.sg[0][0]===shog[1].id&&sn.sg[1][0]===shog[0].id;mirror();o.mirror=shog[0].id===sn.sg[0][0];mirror();
 cpuBuy=cb;
 // CPU：敵と交戦していないときは温存し、交戦中に自分で特殊作戦を使う
 cfg.shogun='nekketsu';cfg.foeShogun='nekketsu';start(false,[0]);cpuBuy=()=>{};money=[1e5,1e5];units.forEach(u=>u.hp=0);update(1/60);running=true;const e1=spawn(3,1,1000,500),e2=spawn(3,1,1000,560);shog[1].g=10;sgTick(.01);o.cpuWait=shog[1].n===0;
 spawn(3,0,900,500);spawn(3,0,900,560);sgTick(.01);o.cpuUsed=shog[1].n;cpuBuy=cb;running=false;
 return o});
// パッド R3（ボタン11）で発動
await pg.evaluate(()=>{cfg.shogun='nekketsu';start(false,[0]);shog[0].g=10;device='pad'});
await pg.evaluate(()=>{__pad.buttons[11].pressed=true});await pg.waitForTimeout(150);await pg.evaluate(()=>{__pad.buttons[11].pressed=false});await pg.waitForTimeout(100);
r.padR3=await pg.evaluate(()=>shog[0].n===1&&shog[0].t>0);
console.log(JSON.stringify(r,null,1));console.log('ERR',errs);
const ok=r.setupButtons>=10&&r.pickedMine==='binwan'&&r.foeRandom==='random'&&r.padReach&&r.summary&&r.randomOk&&Math.round(r.atk)===92&&Math.round(r.atkBoost)===129&&r.useOk&&r.active&&r.expired&&r.useFail&&r.gDeal===1&&r.gTake===0.5
 &&r.priceG===8100&&r.priceY===6000&&r.paid===8100&&r.refund===20000&&r.money===12000&&r.moneyCap===105000&&Math.abs(r.incomeRatio-1.1)<.01&&r.speedRatio===1.25&&r.heal===295&&r.keyF&&r.hudBtn&&r.hudShown&&r.snap&&r.mirror&&r.cpuWait&&r.cpuUsed===1&&r.padR3&&!errs.length;
console.log(ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
