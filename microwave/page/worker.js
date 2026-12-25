'use strict';
/* Heavy work off the page's own thread: the microwaves, and working out each pop ahead of time. */
const SEEDS=[3,8,12,21,34];
if(typeof importScripts==='function'){importScripts('util.js','pop.js','foam-wasm.js','meshes.js','wave-wasm.js','oven.js');let W,F;
onmessage=e=>{const m=e.data;
 if(m.pop!==undefined){F=F||Foam();const r=makePop(F,m.pop);postMessage({pop:m.pop,r})}
 else if(m.solve){W=Waves();W.fill(null);for(let k=0;k<26;k++){W.I.run(PER*9);W.I.measure();postMessage({tray:W.tray(),n:k})}W=null}
 else if(m.live!==undefined){if(!W||m.live===0){W=W||Waves();W.fill(null);W.I.clear()}W.I.run(m.live);const v=W.view().slice();postMessage({view:v},[v.buffer])}}}
/* one variety of kernel: how it bursts, its hull in pieces, and what is left at the end */
function makePop(F,v){const seed=SEEDS[v],P=popKernel(seed);return{P,hull:hullMesh(seed),done:foamMesh(F,P)}}
