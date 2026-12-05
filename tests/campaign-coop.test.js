// キャンペーン協力の自動テスト（Playwright + Chromium）: node tests/campaign-coop.test.js
// ?net=local（BroadcastChannel）の2タブで、ホストがキャンペーン画面から協力部屋を作り、参加者はキャンペーン画面の「協力部屋に参加」から入る。
// ロビーがキャンペーン協力と分かる表示か、資金・出撃枠の分け方、Escでキャンペーン状態が消えないこと、作戦（敵CPU・マップ）で始まり両方が勝利を記録することを確認する。
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const url=`http://127.0.0.1:${srv.address().port}/index.html?net=local`;
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:700}});const errs=[],out={};
const open=async n=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+' '+e.message));await p.goto(url);await p.waitForTimeout(300);return p};
const H=await open('host'),G=await open('guest'),w=ms=>H.waitForTimeout(ms);
const click=(P,txt)=>P.evaluate(t=>{const x=[...panel.querySelectorAll('button')].find(b=>b.textContent.includes(t));if(!x)return false;x.click();return true},txt);
await H.evaluate(()=>campMenu());out.mapHasHost=await click(H,'協力部屋を作る');await w(300);
const code=await H.evaluate(()=>net.code);out.hostLobbyIsCampaign=await H.evaluate(()=>!!camp&&panel.textContent.includes('キャンペーン協力')&&!panel.textContent.includes('試合の設定を変更')&&!panel.textContent.includes('CPUで人数をそろえる'));
// Esc（menu）を押してもキャンペーン状態は消えない
await H.evaluate(()=>menu());await w(100);out.escKeepsCamp=await H.evaluate(()=>!!camp&&net.role==='host'&&panel.textContent.includes('キャンペーン協力'));
await G.evaluate(()=>campMenu());out.mapHasJoin=await click(G,'協力部屋に参加');await G.evaluate(c=>{document.getElementById('roomCode').value=c},code);await click(G,'参加する');await w(700);
out.guestSeesCampaign=await G.evaluate(()=>!!camp&&camp.i===0&&panel.textContent.includes('キャンペーン協力')&&panel.textContent.includes(CAMP[0].name)&&!panel.textContent.includes('Bチーム'));
out.guestSeatA=await G.evaluate(()=>net.team===0&&net.seat>=1&&net.seat<4);
out.share=await H.evaluate(()=>[coopDeploy(),coopFunds()].join('/'))+' '+await G.evaluate(()=>[coopDeploy(),coopFunds()].join('/'));
out.shareOK=out.share==='2/'+(await H.evaluate(()=>Math.floor(CAMP[0].fund/2)))+' 2/'+(await G.evaluate(()=>Math.floor(CAMP[0].fund/2)));
// 4体ずつ選ぼうとしても2体に切り詰められる
out.trim=await G.evaluate(()=>{formPicks=[0,0,0,0];renderFormation();return formPicks.length})===2;
await H.evaluate(()=>{formPicks=[0,0];netReady()});await G.evaluate(()=>{formPicks=[0,0];netReady()});await w(1200);
out.running=await H.evaluate(()=>running)&&await G.evaluate(()=>running);
out.campaignBattle=await H.evaluate(()=>!!camp&&cfg.map===CAMP[0].map&&units.filter(u=>u.team===0).length===4&&units.some(u=>u.team===1)&&net.seats.slice(4).every(s=>s.kind==='empty'));
out.guestKnows=await G.evaluate(()=>net.campIndex===0);
await H.evaluate(()=>{for(const u of units)if(u.team===1)u.hp=0;camp.pending=[];camp.waves=[]});await w(1500);
out.hostWon=await H.evaluate(()=>!running&&campWon(0)&&panel.textContent.includes('作戦成功'));out.guestWon=await G.evaluate(()=>!running&&campWon(0)&&panel.textContent.includes('作戦成功'));
await G.evaluate(()=>campMenu());out.guestBackClean=await G.evaluate(()=>!net.role&&!camp&&!!panel.querySelector('.campaignScreen'));
out.errors=errs.join(' | ')||'none';
const keys=Object.keys(out).filter(k=>typeof out[k]==='boolean'),bad=keys.filter(k=>!out[k]);
console.log(JSON.stringify(out,null,1));console.log(bad.length?'FAIL '+bad.join(','):'PASS '+keys.length+' checks');
await b.close();srv.close();process.exit(bad.length||errs.length?1:0)})();
