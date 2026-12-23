// stop -> hold to wind -> must self-start; slow motion; every view at tiny size, no errors
const {chromium}=require('playwright');const http=require('http'),fs=require('fs');const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json'};
const srv=http.createServer((q,r)=>{const p=__dirname+'/../page'+q.url.split('?')[0].replace(/\/$/,'/index.html');if(!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(p));}).listen(8140);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:360,height:300}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log('CE',m.text()));await p.goto('http://localhost:8140/?still&q');await p.waitForFunction(()=>window.__drawn>1,null,{timeout:40000});
const R=()=>p.evaluate(()=>['am','bt','pw','note'].map(i=>document.getElementById(i).textContent).join(' | '));
for(let i=0;i<1;i++){await p.evaluate(i=>document.getElementById('view'+i).click(),i);await p.waitForTimeout(300);}
console.log('run',await R());await p.evaluate(()=>document.getElementById('dead').click());await p.waitForTimeout(2500);console.log('stopped',await R());
await p.evaluate(()=>{const w=document.getElementById('wind');w.dispatchEvent(new KeyboardEvent('keydown',{key:' '}))});for(let i=0;i<7;i++){await p.waitForTimeout(2500);console.log('winding',(i+1)*2.5,await R());}
await p.evaluate(()=>document.getElementById('wind').dispatchEvent(new KeyboardEvent('keyup',{key:' '})));await p.evaluate(()=>{document.getElementById('snd').click();document.getElementById('speed1').click()});await p.waitForTimeout(9000);console.log('1/200',await R());
console.log('overflow',await p.evaluate(()=>document.documentElement.scrollWidth));await b.close();srv.close();})();
