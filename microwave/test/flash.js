// the waves must never flash: node test/flash.js   plays the first 9 seconds after Start and counts how often the light swings
const fs=require('fs'),vm=require('vm');for(const f of['util','pop','wave-wasm','oven'])vm.runInThisContext(fs.readFileSync(__dirname+'/../page/'+f+'.js','utf8'));
const src=fs.readFileSync(__dirname+'/../page/main.js','utf8'),a=src.indexOf('const c=liveN/PER;'),b=src.indexOf('live(n)}}',a);if(a<0||b<0)throw Error('pacing code moved, fix this test');
vm.runInThisContext(`(()=>{const W=Waves();W.fill(null);W.I.clear();let liveN=0,liveBusy=false;const S={},live=n=>{W.I.run(n);liveN+=n},sum=[],pace=dt=>{${src.slice(a,b)}live(n)}};let most=0,t0=Date.now();
for(let i=0;i<540;i++){const l=liveN;pace(1/60);most=Math.max(most,liveN-l);if(i%2)continue;const v=W.view();let e=0;for(let j=0;j<v.length;j+=14)e+=v[j];sum.push(e)}
const top=Math.max(...sum);let worst=0,last=[],dir=0,ext=sum[0],at=0;/* a flash is a swing of a tenth of full brightness, up and back down */
for(let i=1;i<sum.length;i++){if(dir>=0&&sum[i]<ext-top*.1){dir=-1;last.push(i/30);ext=sum[i]}else if(dir<=0&&sum[i]>ext+top*.1){dir=1;ext=sum[i]}else if(dir>=0?sum[i]>ext:sum[i]<ext)ext=sum[i]}
for(const t of last)worst=Math.max(worst,last.filter(x=>x>=t&&x<t+1).length);
console.log(sum.filter((x,i)=>i%6===0).map(x=>(x/top*99|0)).join(' '));console.log('filled',(liveN/PER).toFixed(0),'waves, most steps in one frame',most,(Date.now()-t0)/540|0,'ms a frame');console.log(worst<=3?'ok  ':'FAIL','most flashes in any second',worst)})()`);
