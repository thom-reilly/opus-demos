const S=require('../page/sim.js'),H=require('../page/hand.js');
const [,,name='five',T='.5',v]=process.argv; const L=new S.Lock(S.LOCKS[name]); const h=H.picker(L,{tension:+T}); let k=0; const t0=Date.now(); let el=0;
while(L.t<(+process.env.MAX||25)&&!(L.open&&L.t>el+1)){ if(L.steps%50==0)h.next(); L.step(); if(!L.open)el=L.t; if(!isFinite(L.th)){console.log('NaN');break;}
 if(v&&L.steps%Math.round(50000*+v)==0)console.log(L.t.toFixed(2),'x',(L.th*6.35).toFixed(3),'px',L.px.toFixed(1),'pz',L.pz.toFixed(2),'tz',L.tz.toFixed(2),'F',L.force.toFixed(2),'zd',[...L.zd].map(z=>z.toFixed(2)).join(' '),'zk',[...L.zk].map(z=>z.toFixed(2)).join(' '),'set',[...Array(L.n).keys()].map(i=>+L.isSet(i)).join('')); }
console.log(name,T,'open',L.open,'at',el.toFixed(2),'deg',L.angle().toFixed(1),'sh',L.sh.toFixed(1),'ms/simsec',((Date.now()-t0)/L.t).toFixed(0)); if(process.argv[5])console.log(L.events.map(e=>e.t.toFixed(3)+e.k+e.i+':'+e.v.toFixed(0)).join(' '));
