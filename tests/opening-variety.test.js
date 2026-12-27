// 連戦の初期編成：同じ予算で変化し、資金・枠・再現性を守る。
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),source=fs.readFileSync(path.join(__dirname,'../randommode.js'),'utf8');
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const ctx=vm.createContext({assert,console});
vm.runInContext(slice(html,'const T=[','// 艦船（')+'\n'+slice(html,'const CARRY=','// 歩兵と対戦車')+'\n'+slice(source,'const RND_ARMY=','const RND_THEME=')+'\n'+slice(source,'function rndRng(','// ---------- 地形の生成')+'\n'+slice(source,'const RND_OPENINGS=','const rndThemes=')+`\n
const cost=p=>p.reduce((s,i)=>s+T[i][1],0),results={};
for(const army of Object.keys(RND_ARMY)){
 const variants=new Set();
 for(const budget of [1000,5000,7000,10000,16000,30000,50000])for(const cap of [1,2,4,8,12])for(let seed=1;seed<=80;seed++){
  const a=rndForce(rndRng(seed),army,budget,cap),b=rndForce(rndRng(seed),army,budget,cap);
  assert.deepEqual(a,b);assert.ok(a.length>0&&a.length<=cap);assert.equal(a[0],0);assert.ok(cost(a)<=budget);
  for(const i of a)assert.ok(T[i]);for(const i of Object.keys(CARRY).map(Number))assert.ok(a.filter(j=>j===i).length<=1);
  if(budget===30000&&cap===8)variants.add(a.slice().sort((a,b)=>a-b).join(','));
 }
 assert.ok(variants.size>=4,army+' '+variants.size);results[army]=variants.size;
 assert.deepEqual(rndForce(rndRng(1),army,999,8),[]);assert.deepEqual(rndForce(rndRng(1),army,10000,0),[]);
}
console.log('Opening variety PASS',results);
`,ctx);
