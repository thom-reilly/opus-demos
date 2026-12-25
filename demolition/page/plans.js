'use strict';
/* Ready-made wiring. A plan is a list of [column number, wave]. Waves go off half a second apart. */
var WAVES=[0,.5,1,1.5,2,2.5],T0=.7,KG=1.2;
var PLANS={hotel:{
 newguy:W=>pick(W,c=>c.f<=1&&c.i<=2?c.i:-1),
 straight:W=>pick(W,c=>[0,1,5].includes(c.f)?Math.min(2,Math.floor(Math.abs(c.i-2.5)))+(c.f===5?1:0):-1),
 street:W=>pick(W,c=>c.f<=1&&c.k>=2?3-c.k:-1),
 church:W=>pick(W,c=>c.f<=1&&c.i>=3?5-c.i:-1)
}};
function pick(W,f){const o=[];W.cols.forEach((c,i)=>{const w=f(c);if(w>=0)o.push([i,w])});return o}
function toCharges(W,plan){return plan.map(([i,w])=>[W.cols[i].id,T0+WAVES[w],KG])}
