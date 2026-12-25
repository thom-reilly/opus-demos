'use strict';
/* The heavy work, away from the page: cutting the car into pieces, shaping the solid parts, and the crash itself. */
if(typeof Car==='undefined')importScripts('util.js','car.js','dummy.js','mesh.js','skin.js','sim-wasm.js','sim.js');
const W=SimCore();let run=0;
const pack=C=>({N:C.N,X:new Float32Array(C.X.flat()),T:new Uint16Array(C.T.flatMap(t=>[t[0],t[1],t[2]])),parts:C.parts.map(p=>({name:p.name,nu:p.nu,nv:p.nv,n0:p.n0,n1:p.n1,mat:p.mat,glass:!!p.glass,closed:!!p.closed,zone:!!p.zone}))});
self.onmessage=async e=>{const j=e.data;
 if(j.do==='mesh'){const m=Meshes(j.q);postMessage({mesh:m},Object.values(m).flatMap(o=>[o.v.buffer,o.i.buffer]));return}
 if(j.do==='car'){const C=SHELL.get(j.H)||Car(j.H);SHELL.set(j.H,C);const s=Skin(C,j.q),b=pack(C),g=BAG_();postMessage({car:b,skin:s,bag:g},[b.X.buffer,b.T.buffer,s.I4.buffer,s.F.buffer,s.ix.buffer]);return}
 const me=++run;if(j.do==='stop')return;try{W.load(j);for(let i=0;i<j.frames;i++){const o=W.frame();postMessage({id:j.id,i,p:o.p,f:o.f,e:o.e},[o.p.buffer,o.f.buffer,o.e.buffer]);if(i%4===3){await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});if(me!==run)return}}postMessage({id:j.id,done:1})}catch(x){postMessage({id:j.id,err:x.message})}};
postMessage({up:1});
