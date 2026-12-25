'use strict';
/* Runs air.cpp (in a worker when the browser allows it) and hands back one picture of the air at a time. */
function AirCore(){let I;
/* a thin bright skin across square cells shows as stair steps; blur by about one cell, down the columns and along the rows */
function soft(px){const W=208*4,q=new Uint16Array(W*208);for(let y=0;y<208;y++){const u=(y?y-1:0)*W,v=y*W,w=(y<207?y+1:207)*W;for(let x=0;x<W;x++)q[v+x]=px[u+x]+2*px[v+x]+px[w+x]}for(let y=0;y<208;y++)for(let x=0;x<W;x++){const v=y*W;px[v+x]=(q[v+(x<4?x:x-4)]+2*q[v+x]+q[v+(x<W-4?x+4:x)]+8)>>4}}
const api={init(){if(I)return I;const s=atob(AIR_WASM),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return I=new WebAssembly.Instance(new WebAssembly.Module(u),{}).exports},
 start(job){api.init();new Float32Array(I.memory.buffer,I.inp(),64).set(job.f);I.init();new Float32Array(I.memory.buffer,I.statp(),16).fill(0);api.job=job;api.i=0},
 rec(k){return new Float32Array(I.memory.buffer,I.rec(k),api.job.n).slice()},
 step(){const t=api.job.times[api.i];while(!I.run(t,400));I.snap();const st=new Float32Array(I.memory.buffer,I.statp(),16).slice(),px=new Uint8Array(I.memory.buffer,I.outp(),208*208*8).slice();soft(px);/* columns and rows with something to see in them */let a=-1,b=-1,c=999;for(let y=0;y<208;y++)for(let x=0;x<208;x++){const k=(y*208+x)*4;if(px[k]>62||px[k+1]>12||px[k+2]>45||px[k+3]>8){if(x>a)a=x;b=y;if(y<c)c=y}}return{i:api.i++,t,bb:[a,b,c],st,px,arr:api.rec(0),peak:api.rec(1),umax:api.rec(2),pos:api.rec(3),v:[0,1,2,3].map(c=>api.rec(10+c))}},
 grid(){return{r:api.rec(4),z:api.rec(5)}}};return api}
if(typeof module!=='undefined')module.exports={AirCore};
