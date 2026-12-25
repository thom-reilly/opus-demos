// checks the wave solver: node test/wave.js [periods]
const fs=require('fs');const W=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(__dirname+'/../src/wave.wasm')),{}).exports;
const OX=68,NY=42,NZ=68,C=OX*NY*NZ,E=new Float32Array(W.memory.buffer,W.cell_eps(),C),S=new Float32Array(W.memory.buffer,W.cell_sig(),C),Q=new Float32Array(W.memory.buffer,W.heat(),C);
const e0=8.854e-12,om=2*Math.PI*2.45e9,at=(x,y,z)=>(x*NY+y)*NZ+z;
const setup=(load)=>{for(let x=0;x<OX;x++)for(let y=0;y<NY;y++)for(let z=0;z<NZ;z++){let e=1,s=om*e0/1500;const X=x-33.5,Z=z-33.5,r=Math.hypot(X,Z)/2;if(y===4&&r<14){e=5.5;s=om*e0*5.5*.006}if(load&&load(X/2,y/2+.25,Z/2)){e=45;s=om*e0*14}const i=at(x,y,z);E[i]=e;S[i]=s}W.materials()};
const P=()=>{let p=0;for(let i=0;i<C;i++)p+=.5*S[i]*Q[i]*1.25e-7;return p};
W.init(1000);const n=+process.argv[2]||60;
for(const[name,l]of[['empty',null],['mug',(x,y,z)=>Math.hypot(x,z)<4&&y>2.5&&y<11],['burrito',(x,y,z)=>Math.hypot(y-5,z)<2.6&&Math.abs(x)<7.5]]){setup(l);W.clear();let t=Date.now();console.log(name);for(let k=0;k<n;k+=10){W.run(44*9);W.measure();let m=0;for(let i=0;i<C;i++)m=Math.max(m,Q[i]);let pl=0;for(let x=0;x<OX;x++)for(let z=0;z<NZ;z++)pl=Math.max(pl,Q[at(x,5,z)]);console.log(k+10,'waves absorbed W',P().toFixed(0),'max kV/m',(Math.sqrt(m)/1e3).toFixed(1),'on plate',(Math.sqrt(pl)/1e3).toFixed(1))}console.log((Date.now()-t),'ms');
let o='';for(let z=2;z<NZ;z+=4){for(let x=1;x<OX;x+=2)o+=' .:-=+*#%@'[Math.min(9,Math.sqrt(Q[at(x,5,z)])/3000|0)]+'';o+='\n'}console.log(o)}
