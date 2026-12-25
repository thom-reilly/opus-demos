'use strict';
/* Ready-made drawings: x runs 0 to 4, height 0 to 1. LOOP draws one loop: x of the bottom, height, width, shape (0 round, 1 teardrop). */
const LOOP=(x,h,w,sh=1,y0=.02)=>{const o=[];for(let i=0;i<=28;i++){const t=i/28*2*Math.PI,s=Math.sin(t),c=(1-Math.cos(t))/2;const nar=sh?mix(1.25,.72,c):1;o.push([x+s*w*.5*nar+(sh?(i/28-.5)*w*.35:(i/28-.5)*w*.12),y0+h*c])}return o};
const HILL=(a,b,h,y0=.04)=>{const o=[];for(let i=1;i<12;i++){const t=i/12;o.push([mix(a,b,t),y0+h*(1-Math.cos(t*2*Math.PI))/2])}return o};
const READY={
 starter:{name:'Starter',pts:[[.05,.02],[.55,.88],[.66,.93],[.78,.84],[1.02,.10],[1.10,.03],...LOOP(1.32,.46,.44),[1.56,.03],...HILL(1.62,2.12,.52),...HILL(2.14,2.52,.36),...LOOP(2.70,.30,.30),...HILL(2.90,3.24,.27),...HILL(3.26,3.56,.20),...HILL(3.58,3.82,.13),[3.92,.03]]},
 air:{name:'All airtime',plan:'oval',pts:[[.05,.02],[.6,.93],[.70,.97],[.82,.86],[1.08,.03],...HILL(1.1,1.52,.62),...HILL(1.52,1.90,.56),...HILL(1.90,2.25,.50),...HILL(2.25,2.57,.43),...HILL(2.57,2.86,.36),...HILL(2.86,3.12,.30),...HILL(3.12,3.36,.24),...HILL(3.36,3.58,.18),[3.8,.03]]},
 round:{name:'Round loop, like 1895',plan:'oval',pts:[[.05,.02],[.6,.56],[.72,.60],[.86,.50],[1.2,.04],[1.4,.02],...LOOP(1.62,.30,.30,0),[1.9,.02],[2.3,.16],[2.7,.03],[3.2,.10],[3.7,.02]]},
 loops:{name:'Five loops',pts:[[.05,.02],[.6,.97],[.70,.99],[.8,.9],[1.05,.06],[1.12,.03],...LOOP(1.36,.54,.48),...LOOP(1.86,.47,.42),...LOOP(2.32,.40,.36),...LOOP(2.74,.33,.32),...LOOP(3.14,.27,.28),[3.4,.03],...HILL(3.42,3.76,.12),[3.9,.03]]},
 big:{name:'Second hill too tall',pts:[[.05,.02],[.5,.60],[.62,.66],[.74,.56],[1.0,.04],[1.1,.03],[1.5,.80],[1.62,.86],[1.75,.76],[2.1,.04],...HILL(2.2,2.8,.4),...HILL(2.8,3.3,.25),[3.8,.03]]}};
