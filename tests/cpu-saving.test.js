const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const s=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
let buys=0;
const c={Map,SAM:18,curMap:()=>({}),T:[[],[null,10000]],CARRY:{},money:[0,1000],bases:[{team:1,type:'工場'}],units:[],diff:()=>({smart:1}),sealed:()=>false,rand:()=>0,unitOk:()=>true,facType:()=> '工場',autoPick:()=>1,price:()=>10000,rosterCount:()=>0,capR:()=>10,buy:()=>{buys++;return 'ok'}};
vm.runInNewContext(s.slice(s.indexOf('const cpuSave='),s.indexOf('function autoPick('))+';globalThis.run=cpuBuy;globalThis.saved=cpuSave',c);
assert.equal(c.run(1),'wait');assert.equal(c.saved.get(1),1);assert.equal(buys,0);
c.money[1]=10000;assert.equal(c.run(1),'ok');assert.equal(buys,1);assert.equal(c.saved.has(1),false);
console.log('CPU資金待ち OK');
