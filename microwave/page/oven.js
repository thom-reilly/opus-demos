'use strict';
/* The oven: its microwaves (wave.wasm) and how a tray of kernels warms up in them. */
const GX_=68,GY_=42,GZ_=68,PER=44,EPS0=8.8541878e-12,OMEGA=2*Math.PI*2.45e9,CELL=1.25e-7;
/* Ovens are rated by how much power a liter of water soaks up. A bare pipe wastes a lot back up itself, so the power is turned up until a liter gets 700 W. */
const MATCH=4.27;
function Waves(){const s=atob(WAVE_WASM),u=Uint8Array.from(s,c=>c.charCodeAt(0)),I=new WebAssembly.Instance(new WebAssembly.Module(u),{}).exports,C=GX_*GY_*GZ_,F=p=>new Float32Array(I.memory.buffer,p,C);I.init(1000);
 const api={I,
  /* what is inside: air with a trace of wall loss, the glass tray, and food(x,y,z in cm) -> [permittivity, loss] */
  fill(food){const E=F(I.cell_eps()),S=F(I.cell_sig());let i=0;for(let x=0;x<GX_;x++)for(let y=0;y<GY_;y++)for(let z=0;z<GZ_;z++,i++){const X=(x+.5)/2-17,Y=(y+.5)/2,Z=(z+.5)/2-17;let e=1,l=1/500;if(y===4&&Math.hypot(X,Z)<14){e=5.5;l=.033}const f=food&&food(X,Y,Z);if(f){e=f[0];l=f[1]}E[i]=e;S[i]=OMEGA*EPS0*l}I.materials()},
  heat:()=>F(I.heat()),loss:()=>F(I.cell_sig()),
  /* watts going into each cell that food() claimed */
  watts(){const Q=F(I.heat()),S=F(I.cell_sig()),o=new Float32Array(C);for(let i=0;i<C;i++)o[i]=.5*S[i]*Q[i]*CELL*MATCH;return o},
  /* field strength squared where the kernels lie, 68 x 68 */
  tray(){const Q=F(I.heat()),o=new Float32Array(GX_*GZ_);for(let z=0;z<GZ_;z++)for(let x=0;x<GX_;x++){const a=x*GY_*GZ_+z;o[z*GX_+x]=(Q[a+5*GZ_]*.7+Q[a+6*GZ_]*.3)*MATCH}return o},
  view(full=12500){I.snap(full);return new Uint8Array(I.memory.buffer,I.view_ptr(),C*2)}};return api}
const trayAt=(T,x,z)=>{const u=clamp((x+17)*2-.5,0,GX_-1.001),v=clamp((z+17)*2-.5,0,GZ_-1.001),i=u|0,j=v|0,a=u-i,b=v-j;return mix(mix(T[j*GX_+i],T[j*GX_+i+1],a),mix(T[(j+1)*GX_+i],T[(j+1)*GX_+i+1],a),b)};
/* one kernel: 0.17 g with about 14% water. Dry corn takes in microwaves weakly, more so as it gets hot. */
const KV=1.3e-7,KC=.17*2.2;
const kernelWatts=(E2,T)=>{const e=3.2,l=.38+.0036*(T-20),k=3/(e+2);return .5*OMEGA*EPS0*l*k*k*E2*KV};
const warm=(k,E2,dt)=>{k.T+=(kernelWatts(E2,k.T)-.0026*(k.T-22))/KC*dt};
/* steam pressure in the hull, in bar, from the boiling curve of water */
const steamBar=T=>1.013*Math.exp(40700/8.314*(1/373.15-1/(T+273.15)));
const SPIN=2*Math.PI/10; /* one turn in 10 seconds */
/* scatter kernels on the tray without overlaps */
function scatter(n,seed=4){const R=rng(seed),o=[];for(let t=0;t<20000&&o.length<n;t++){const r=12.6*Math.sqrt(R()),a=R()*6.2832,x=r*Math.cos(a),z=r*Math.sin(a);if(o.every(k=>Math.hypot(k.x-x,k.z-z)>1.02))o.push({x,z,yaw:R()*6.2832,v:o.length%5,T:20,at:180+(R()+R()-1)*7,popped:-1,s:.93+.14*R()})}return o}
