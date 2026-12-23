// ホーム画面用アイコン（v0.65.0）: node tests/home-icon.test.js
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>fs.readFile(path.join(root,decodeURIComponent(q.url.split('?')[0])),(e,b)=>{r.writeHead(e?404:200,{'Content-Type':q.url.includes('.html')?'text/html; charset=utf-8':q.url.includes('.css')?'text/css':'application/octet-stream'});r.end(e?'':b)}));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch(),errors=[];try{
 const p=await browser.newPage({viewport:{width:390,height:844}});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(`http://127.0.0.1:${server.address().port}/index.html?net=local`);await p.waitForTimeout(600);
 const icons=await p.evaluate(()=>Promise.all([...document.querySelectorAll('link[rel="apple-touch-icon"],link[rel="icon"]')].map(async l=>{
  const im=new Image();im.src=l.href;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
  const d=x.getImageData(0,0,c.width,c.height).data;let clear=0;for(let k=3;k<d.length;k+=4)if(d[k]<255)clear++;return{rel:l.rel,sizes:l.sizes.value,real:im.width+'x'+im.height,clear}})));
 assert.deepEqual(icons.map(i=>[i.rel,i.sizes]),[['apple-touch-icon','180x180'],['icon','192x192'],['icon','32x32']]);
 for(const i of icons){assert.equal(i.real,i.sizes);assert.equal(i.clear,0)}
 assert.match(await p.evaluate(()=>panel.innerText),/TACTICAL COMBAT/);assert.deepEqual(errors,[]);console.log('home-icon OK');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
