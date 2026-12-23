// offline sound: node sim-wav.js cold|revs|pull|dead|slow|steady   -> test/<name>.wav (what the worklet would play, 48 kHz)
const fs=require('fs'),{_kit}=require('../page/engine-sim.js');
const S={ cold:{warm:0,len:11,ev:[[.4,s=>s.start()],[10,s=>s.stop()]]},
 idle:{warm:1,len:8,ev:[]},
 revs:{warm:1,len:10,ev:[[.8,s=>s.set('throttle',.32)],[1.15,s=>s.set('throttle',0)],[3,s=>s.set('throttle',.6)],[3.4,s=>s.set('throttle',0)],[5.6,s=>s.set('throttle',1)],[6.5,s=>s.set('throttle',0)]]},
 pull:{warm:1,len:10,ev:[[.5,s=>{s.set('throttle',.5);s.set('load',.6)}],[1.5,s=>s.set('throttle',1)]],tick:(s,t)=>{ if(t>1.5&&t<8.5)s.set('dyno',1600+(t-1.5)/7*3900); if(t>1.5)s.set('load',0); if(t>8.5){s.set('dyno',0);s.set('throttle',0);} }},
 dead:{warm:1,len:9,ev:[[2,s=>s.set('kill',[3,1])],[6.5,s=>s.set('kill',[3,0])]]},
 slow:{warm:1,len:16,ev:[[1,(s,r)=>r.target=.2],[3.5,(s,r)=>r.target=.05],[7,(s,r)=>r.target=.01],[14.5,(s,r)=>r.target=1]]},
 steady:{warm:1,len:6,ev:[],tick:(s,t)=>{ s.set('dyno',t<3?2000:4500); s.set('throttle',1); }} };
for(const name of process.argv.slice(2)){ const q=S[name], r=new _kit.Rig({seed:4242}), s=r.sim; if(q.warm){ s.set('coolant',88); s.start(); s.advance(5); } r.sound(1); const out=[],log=[]; let k=0; for(let t=0;t<q.len;t+=.004){ while(k<q.ev.length&&t>=q.ev[k][0])q.ev[k++][1](s,r); if(q.tick)q.tick(s,t); const o=r.pump(.004); s.events=[]; if(o)out.push(o); log.push([t,s.w*9.549]); }
 const n=out.reduce((a,o)=>a+o.n,0), b=Buffer.alloc(44+n*4); b.write('RIFF',0);b.writeUInt32LE(36+n*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(48000,24);b.writeUInt32LE(192000,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*4,40); let p=44,pk=0; for(const o of out)for(let i=0;i<o.n;i++){ pk=Math.max(pk,Math.abs(o.L[i]),Math.abs(o.R[i])); b.writeInt16LE(Math.round(o.L[i]*32767),p);b.writeInt16LE(Math.round(o.R[i]*32767),p+2);p+=4; }
 fs.writeFileSync(__dirname+'/'+name+'.wav',b); fs.writeFileSync(__dirname+'/'+name+'.rpm.json',JSON.stringify(log)); console.log(name,'peak',pk.toFixed(3),'dBFS',(20*Math.log10(pk)).toFixed(2),'rescued',s.rescued||0); }
