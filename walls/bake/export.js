// writes the house as plain binary for the baker. usage: node export.js OUTDIR [density scale]
const fs=require('fs'),H=require('../test/load.js')(['kit','house','stuff','pipes','pack'],',packCharts'),out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const K=new H.Kit();for(const f of['buildHouse','buildLand','buildStuff','buildPipes'])H[f](K);K.done();const LM=H.packCharts(K);
const nv=K.nv,nt=K.I.length/3,run=new Int32Array(nv);K.runs.forEach((r,i)=>{const e=i+1<K.runs.length?K.runs[i+1].v0:nv;for(let v=r.v0;v<e;v++)run[v]=i});
const w=(n,a)=>fs.writeFileSync(out+'/'+n,Buffer.from(a.buffer,a.byteOffset,a.byteLength));
w('pos.bin',new Float32Array(K.P));w('nrm.bin',new Float32Array(K.N));w('col.bin',new Uint8Array(K.C));w('idx.bin',new Uint32Array(K.I));w('run.bin',run);
const isq=new Uint8Array(nv);for(let i=0;i<nv;i++)isq[i]=K.Q[i*3]>=0?1:0;w('isq.bin',isq);
w('runs.bin',new Int32Array(K.runs.flatMap(r=>[r.layer,r.room,r.mov?1:0,/flame|coil|glow|bowl|tank|tub|burner|pud/.test(r.mov)?1:0])));
w('charts.bin',new Float32Array(K.charts.flatMap(c=>[...c.o,...c.a,...c.b,...c.n,c.w,c.h,c.x,c.y,c.run,0])));
w('lights.bin',new Float32Array(K.lights.flatMap(l=>[l.group==='sky'?14:l.group,l.quad?1:0,...(l.quad?l.quad.flat():[...l.p,l.r,0,0,0,0,0]),...l.e,l.down?1:0,0])));
fs.writeFileSync(out+'/meta.txt',[nv,nt,K.runs.length,K.charts.length,K.lights.length,LM.w,LM.h].join(' '));console.log(nv,nt,K.charts.length,LM);
