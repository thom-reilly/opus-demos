// Records shots of the page frame by frame with Playwright and pipes them into ffmpeg.
// usage: node clip/rec.js OUTDIR WxH EVERY shot...   (EVERY=1 is 60 fps video; larger = sparse jpg stills for checking)
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
(async()=>{const root=path.join(__dirname,'../page');
const srv=http.createServer((q,r)=>{const f=path.join(root,path.basename(q.url.split('?')[0])||'index.html');fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.dat')?'application/octet-stream':'text/html','cache-control':'no-store'});r.end(d)})}).listen(0);
const[out,wh,every,...shots]=process.argv.slice(2),[w,h]=wh.split('x').map(Number),E=+every;fs.mkdirSync(out,{recursive:true});
const code=fs.readFileSync(path.join(__dirname,'clip.js'),'utf8');
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
if(process.env.NOFONTS)await p.route(/googleapis|gstatic/,r=>r.abort());
await p.goto(`http://localhost:${srv.address().port}/index.html?rec`);
await p.waitForFunction(()=>window.__heart&&__heart.ready,null,{timeout:180000});
await p.evaluate(()=>document.fonts.load('800 78px "Inter Tight"').then(()=>document.fonts.ready));
await p.evaluate(c=>(0,eval)(c),code);
for(const name of shots){const t0=Date.now();
 const n=await p.evaluate(x=>__set(x),name);const tl=Date.now()-t0;
 const ff=E===1?spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','60','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','13','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',path.join(out,name+'.mp4')],{stdio:['pipe','inherit','inherit']}):null;
 const A=+(process.env.START||0);if(A)await p.evaluate(a=>__f(a),A);
 for(let i=A;i<n;i+=E){await p.evaluate(e=>__f(e),E);
  const d=await p.screenshot({type:'jpeg',quality:ff?97:85,timeout:120000});
  if(ff){if(!ff.stdin.write(d))await new Promise(r=>ff.stdin.once('drain',r))}else fs.writeFileSync(path.join(out,`${name}_${String(i).padStart(4,'0')}.jpg`),d)}
 if(ff){ff.stdin.end();const c=await new Promise(r=>ff.on('close',r));if(c)throw Error('ffmpeg '+c)}
 fs.writeFileSync(path.join(out,name+'.json'),await p.evaluate(()=>__ev()));
 console.log(name,n,'frames, load+setup',(tl/1000).toFixed(0)+'s, total',((Date.now()-t0)/1000).toFixed(0)+'s')}
await b.close();srv.close()})().catch(e=>{console.log('STOPPED',e.message.slice(0,500));process.exit(1)});
