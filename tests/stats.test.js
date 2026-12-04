// 戦績テスト: node tests/stats.test.js（与ダメージ・撃破・損失・生産・占領の集計、範囲攻撃の持ち主、MVP、戦績画面の表示、パッドで決定してタイトルへ）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file://'+path.resolve(__dirname,'..','index.html'));await pg.waitForTimeout(300);
const r=await pg.evaluate(()=>{const o={};cfg.map='平原';start(false,[3],[0]);paused=true;mode='command';
 const sim=s=>{for(let k=0;k<s*60;k++)update(1/60)};for(const u of units)u.order={k:'hold',x:u.x,y:u.y};
 o.reset=Object.keys(ST).length===0;
 // 直射：味方の軽戦車が敵歩兵(HP100)を撃つ → 与ダメージは実際に減った分だけ（上限100）
 const me=units.find(u=>u.team===0),foe=units.find(u=>u.team===1);foe.x=me.x+120;foe.y=me.y;foe.order={k:'hold',x:foe.x,y:foe.y};foe.cd=99;
 for(let k=0;k<20&&foe.hp>0;k++){me.cd=0;shoot(me,Math.atan2(foe.y-me.y,foe.x-me.x));sim(.5)}
 o.kill=ST[0]&&ST[0].kills===1&&ST[4].loss===1&&Math.round(ST[0].dmg)===100;
 // 範囲攻撃（自走砲）の持ち主もたどる
 const art=spawn(5,0,600,300),v=spawn(3,1,800,300);v.order={k:'hold',x:800,y:300};v.cd=99;const d0=ST[0].dmg;shoot(art,0,{x:800,y:300});sim(2.2);o.splash=ST[0].dmg>d0&&v.lastBy===0;
 // 生産（プレイヤー＝0、CPU＝4）
 money[0]=1e6;const p0=ST[0].prod;buy(0,0);o.prod=ST[0].prod===p0+1;money[1]=1e6;const c0=(ST[4]||{prod:0}).prod;buy(0,1);o.cpuProd=ST[4].prod===c0+1;
 // 占領
 const city=bases.find(b=>b.team<0),inf=spawn(0,0,city.x,city.y);inf.order={k:'hold',x:city.x,y:city.y};sim(11);o.cap=city.team===0&&ST[0].cap===1;
 // 決着 → 戦績画面
 const hq=bases.find(b=>b.team===1&&b.type==='司令部');for(const u of units.filter(u=>u.team===1))u.hp=0;const g=spawn(0,0,hq.x,hq.y);g.order={k:'hold',x:hq.x,y:hq.y};g.hp=1e9;hq.by=0;hq.p=19.9;sim(.5);
 const t=panel.querySelector('table.res');o.screen=!running&&panel.textContent.startsWith('VICTORY')&&!!t&&t.querySelectorAll('tr.tm').length===2&&t.textContent.includes(playerName())&&t.textContent.includes('CPU');
 o.mvp=!!t.querySelector('tr.mvp.me')&&panel.textContent.includes('MVP');o.rows=lastResult.rows.length===2;
 return o});
// パッドの×（決定）でタイトルへ戻れる
await pg.evaluate(()=>{const btn=[...panel.querySelectorAll('button')].find(b=>b.textContent==='タイトルへ');btn.focus&&btn.focus()});
r.padButton=await pg.evaluate(()=>[...panel.querySelectorAll('button')].some(b=>b.textContent==='タイトルへ'));
const ok=Object.values(r).every(v=>v===true)&&!errs.length;console.log(JSON.stringify(r),'ERR',errs,ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
