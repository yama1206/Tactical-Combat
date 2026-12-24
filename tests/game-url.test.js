// 設定の「ゲームのURL」とコピー（v0.79.0）: node tests/game-url.test.js（SHOT=出力先 で画像保存）
const {chromium}=require('playwright');const path=require('path'),fs=require('fs'),http=require('http');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'};
const srv=http.createServer((q,s)=>{let f=decodeURIComponent(q.url.split('?')[0]).replace(/^\/game\//,'/');if(f==='/')f='/index.html';f=path.join(root,f);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.statusCode=404;return s.end()}s.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(s)});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port+'/game/',b=await chromium.launch();try{
for(const [name,w,h,touch] of [['p',390,844,true],['l',844,390,true],['pc',1280,720,false]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,permissions:['clipboard-read','clipboard-write']}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 // index.html や付け足しがあっても、コピーされるのは元のURLだけ
 await p.goto(base+'index.html?x=1#y');await p.waitForTimeout(300);await p.evaluate(()=>settings());
 const btn=p.getByRole('button',{name:'URLをコピー'}),press=()=>touch?btn.tap():btn.click(),msg=()=>p.locator('#gameUrlMsg').textContent(),clip=()=>p.evaluate(()=>navigator.clipboard.readText());
 assert.equal(await p.locator('#gameUrl').textContent(),base);
 await press();await p.waitForTimeout(100);assert.equal(await msg(),'コピーしました');assert.equal(await clip(),base,name+' コピーの中身');
 const g=await p.evaluate(()=>{const R=e=>{const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom,h:r.height}};return{u:R(gameUrl_()),b:R(document.querySelector('.gameUrl button')),pad:uiItems([panel]).some(e=>e.textContent==='URLをコピー'),over:panel.scrollWidth-panel.clientWidth};function gameUrl_(){return document.getElementById('gameUrl')}});
 assert.ok(g.b.h>=44&&g.b.l>=0&&g.b.r<=w&&g.u.l>=0&&g.u.r<=w&&g.u.b<=g.b.t+1&&g.over<=1,name+' はみ出し・重なりなし '+JSON.stringify(g));assert.ok(g.pad,name+' パッドで選べる');
 if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}/url-${name}.png`});
 // 予備のコピー
 await p.evaluate(async()=>{await navigator.clipboard.writeText('前の中身');window.cw=navigator.clipboard.writeText;navigator.clipboard.writeText=()=>Promise.reject(new Error('x'))});
 await press();await p.waitForTimeout(100);assert.equal(await msg(),'コピーしました');assert.equal(await clip(),base,name+' 予備のコピー');
 // どちらも使えないときは、できなかったと伝えてURLを選択したままにする
 await p.evaluate(()=>{document.execCommand=()=>false});await press();await p.waitForTimeout(100);assert.match(await msg(),/^コピーできませんでした/);assert.equal(await p.evaluate(()=>getSelection().toString().trim()),base);
 assert.deepEqual(errs,[]);console.log(name,'OK');await ctx.close()}
const p=await b.newPage();await p.goto('file://'+root+'/index.html');await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>gameUrl()),'https://yama1206.github.io/Tactical-Combat/');console.log('file OK');
}finally{await b.close();srv.close()}})().catch(e=>{console.error(e);process.exitCode=1});
