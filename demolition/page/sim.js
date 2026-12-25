'use strict';
/* Runs the physics (in a worker when the browser allows it) and hands back one packed picture of the building per 1/30 s. */
function SimCore(){let I,W,n;const api={};
 api.init=()=>{if(I)return;const s=atob(SIM_WASM),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);I=new WebAssembly.Instance(new WebAssembly.Module(u),{}).exports};
 api.load=job=>{api.init();W=World(job);I.clear();const mem=()=>new Float32Array(I.memory.buffer,I.inp(),32);let f=mem();
  for(const b of W.B){f.set([...b.p,...b.q,...b.h,b.m,b.fl,b.g]);I.add()}for(const j of W.J){f[14]=0;f.set([...j[2],...j[3],...j.slice(4)]);I.join(j[0],j[1])}n=W.B.length;return W};
 api.plan=(plan,settle=1800)=>{for(const[i,t,kg]of plan)I.charge(i,t,kg);I.rest(4);I.ready(1,settle);for(let g=1;g<W.groups.length+3;g++)I.rest(g)};
 api.pose=()=>new Int16Array(I.memory.buffer,I.outp(),n*8).slice();
 api.frame=()=>{const act=I.frame(),k=I.evn(),e=new Float32Array(I.memory.buffer,I.evp(),k*8).slice();return{act,p:api.pose(),e,fall:I.stat(3),blast:I.stat(4),t:I.stat(5)}};
 api.I=()=>I;api.n=()=>n;api.W=()=>W;return api}
