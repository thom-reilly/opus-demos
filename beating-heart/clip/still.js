// one clean still for the site card: node clip/still.js out/still.png
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),p=require('path');
const DIR=p.join(__dirname,'..','page');
const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.dat':'application/octet-stream','.png':'image/png'};
const srv=http.createServer((q,r)=>{let f=p.join(DIR,q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';
  fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':MT[p.extname(f)]||'application/octet-stream'});r.end(b)}})});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
const b=await chromium.launch({args:['--use-angle=swiftshader','--no-sandbox']});
const pg=await b.newPage({viewport:{width:1200,height:675},deviceScaleFactor:1});
await pg.route('**fonts.googleapis.com**',r=>r.abort());
await pg.addInitScript('window.__d='+(process.env.D||30));await pg.goto(`http://127.0.0.1:${port}/?rec`,{waitUntil:'load'});
await pg.waitForFunction('window.__heart&&window.__heart.ready',null,{timeout:120000});
await pg.addStyleTag({content:`header,nav,main,#cutbar,footer{display:none!important}
#stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;margin:0!important}
#dash{transform:scale(1.5);transform-origin:100% 50%}`});
await pg.evaluate(()=>{const K=window.__heart,S=K.S,H=K.H;const $=q=>document.querySelector(q);
S.cutA=Math.PI;K.setCut(true);S.az=Math.PI;S.el=.13;S.r=18.2;S.oy=.36;S.spin=0;S.play=true;
const e=$('#depth');e.value=61;e.dispatchEvent(new Event('input'));
for(let i=0;i<60*4;i++)K.step(1/60);
const n=H.S.fired;for(let k=0;k<900;k++){K.step(1/240);if(H.S.fired!==n)break}
for(let k=0;k<(+window.__d||30);k++)K.step(1/240);K.frame()});
await pg.screenshot({path:process.argv[2]||'still.png',timeout:90000});
await b.close();srv.close();console.log('ok')})();
