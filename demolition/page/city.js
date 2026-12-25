'use strict';
/* Everything that stays put: the blocks around the site, trees, lamps, the crowd behind the barrier. All invented. */
const CITY=(()=>{const R=rng(20261224),B=[],props=[];
const PAL={0:[[.33,.17,.12],[.40,.25,.18],[.29,.18,.14],[.46,.36,.27],[.37,.20,.15]],1:[[.52,.47,.39],[.46,.43,.38],[.56,.52,.45],[.42,.38,.33]],2:[[.10,.12,.14],[.16,.17,.18],[.09,.10,.11],[.22,.2,.17]],3:[[.42,.42,.41],[.52,.50,.47],[.24,.24,.25]],4:[[.45,.40,.35],[.50,.48,.46],[.38,.30,.25]],5:[[.48,.45,.40],[.20,.18,.16],[.36,.33,.29]]};
const solid=[];const box=(x,y,z,sx,sy,sz,st,seed,col)=>B.push(x,y,z,st,sx,sy,sz,seed,...col,0);
const tower=(x,z,w,d,h)=>{const st=h>70?[2,2,5,1,3][R()*5|0]:h>34?[0,1,3,4,1,5][R()*6|0]:[0,0,0,1,4][R()*5|0],seed=R(),p=PAL[st],k=.85+R()*.3,c=p[R()*p.length|0].map(v=>v*k);w-=.4;d-=.4;solid.push([x,z,w,d,h]);let y=0,a=w,b=d;if(h>60&&R()<.7){const q=h*mix(.3,.5,R());box(x,q/2,z,a,q,b,st,seed,c);y=q;a*=.78;b*=.78}box(x,(y+h)/2,z,a,h-y,b,st,seed,c);
 if(a>9&&b>9){box(x+(R()-.5)*a*.3,h+1.5,z+(R()-.5)*b*.3,a*mix(.2,.4,R()),3,b*mix(.2,.4,R()),6,seed,c.map(v=>v*.7));for(let i=0;i<3;i++)box(x+(R()-.5)*a*.7,h+.8,z+(R()-.5)*b*.7,1.5+R()*2.5,1.6,1.5+R()*2.5,6,seed,[.35,.35,.35])}};
/* avenues every 104 m, streets every 82 m; the site block is x -45..45, z -51..12 */
for(let i=-9;i<=9;i++)for(let j=-13;j<=6;j++){const x0=i*104-45,x1=x0+90,z0=j*82-51,z1=z0+63;if(i===0&&j===0)continue;if(j===1&&Math.abs(i)<=0)continue;/* the square across the street */
 const cx=(x0+x1)/2,cz=(z0+z1)/2;for(const[pz,d]of[[z0+15.5,31],[z1-15.5,31]]){let x=x0;while(x<x1-7){let w=Math.min(14+R()*18,x1-x);if(x1-x-w<11)w=x1-x;const px=x+w/2,r=Math.hypot(px,pz);let h=mix(11,24,R());if(r>150){const k=clamp((r-150)/450),hill=Math.exp(-(((px+60)/420)**2+((pz+620)/330)**2));h=mix(12,40,R()*R())*(1+k*.6)+hill*mix(20,190,R())}else if(pz<-60&&r>85)h=mix(16,44,R());else if(pz>30)h=mix(9,15,R());if(R()<.94)tower(px,pz,w,d,h);x+=w}}}
/* the square: trees, lamps, barrier, crowd */
const tree=(x,z,s)=>props.push({k:'tree',x,z,s,a:R()*6.3,c:[.10+.07*R(),.15+.06*R(),.045]});
for(let i=0;i<13;i++)tree(-42+i*7+R(),31.5+R()*.6,.72+R()*.25);for(let i=0;i<46;i++){const x=-44+R()*88,z=48+R()*40;if(Math.abs(x)>9)tree(x,z,.85+R()*.5)}
for(let i=-3;i<=3;i++){if(i)tree(i*14.4+3,11.2,.5+R()*.12)}
for(let i=-4;i<=4;i++)props.push({k:'lamp',x:i*21+8,z:26.4,s:1,a:Math.PI/2,c:[.10,.12,.11]});
for(let x=-40;x<41;x+=2.6)props.push({k:'barrier',x,z:27.6,s:1,a:0,c:[.75,.30,.05]});
for(let i=0;i<120;i++){const c=[[.5,.12,.08],[.08,.14,.3],[.55,.5,.42],[.06,.06,.07],[.12,.25,.2],[.62,.45,.1],[.3,.3,.33]][R()*7|0];props.push({k:'person',x:-38+R()*76,z:28.6+R()*R()*5,s:.94+R()*.12,a:Math.PI/2+(R()-.5)*.8,c})}
/* nobody stands right in front of the crowd camera */
for(let i=props.length;i--;)if(props[i].k==='person'&&Math.hypot(props[i].x+3.2,props[i].z-30.4)<3.6)props.splice(i,1);
return{B:new Float32Array(B),n:B.length/12,props,solid}})();
