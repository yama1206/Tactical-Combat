// 歩兵と対戦車歩兵の基礎性能（v0.82.1）
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const ctx=vm.createContext({});
vm.runInContext(between('const T=[','// 艦船（')+'\n'+between('const SUB_HIT=','const shotHits=')+'\nglobalThis.data={T,canHit}',ctx);
const {T,canHit}=ctx.data;
assert.equal(T[0][5],T[1][5]);assert.ok(T[0][4]>T[1][4]);
assert.equal(canHit(0,1),.9);assert.equal(canHit(1,0),1);
assert.equal(canHit(0,0),1);assert.equal(canHit(1,1),.5);
assert.equal(canHit(0,3),.1);assert.equal(canHit(1,3),1);
// 同時射撃・地形補正なし。初弾は時刻0、全軍共通の攻撃間隔補正は1.25倍。
const killTime=(i,j)=>(Math.ceil(T[j][2]/(T[i][3]*canHit(i,j)))-1)*T[i][6]*1.25;
const infantry=killTime(0,1),anti=killTime(1,0);
assert.ok(anti<infantry&&infantry-anti<=1,{infantry,anti});
console.log('歩兵性能 OK', {infantry,anti});
