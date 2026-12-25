'use strict';
/* What the engineers do to a drawing. They keep your hills and loops, in your order, but work backward from the riders: at every step
   along the track the bend is chosen so the riders feel a comfortable force at the speed the train will really have there.
   Hills the train can't climb come down. Loops become teardrops, which is what holding the force steady all the way round gives you. */
const isFine=R=>R.ok&&R.st.worst<1.1&&R.st.hi[0]<5.4&&R.st.lo[0]>-1.7&&R.st.side[0]<2.2;
function features(TR){const x=TR.bx,y=TR.by,n=x.length,lp=loopsOf(x,y),o=[];let i=0,dir=1,pk=0,pi=0;const inL=j=>lp.find(l=>j>=l[0]&&j<=l[1]);while(i<n){const l=inL(i);if(l){let hi=0,lo=1;for(let j=l[0];j<=l[1];j++){hi=Math.max(hi,y[j]);lo=Math.min(lo,y[j])}if(dir>0&&pk>lo+.05)o.push({t:'hill',h:pk*HM});if(dir<0||pk>lo+.05)o.push({t:'dip',h:lo*HM});o.push({t:'loop',h:(hi-lo)*HM,y:lo*HM});dir=1;pk=lo;i=l[1]+1;continue}
  if(dir>0){if(y[i]>pk)pk=y[i];else if(y[i]<pk-.045){o.push({t:'hill',h:pk*HM});dir=-1;pk=y[i]}}else{if(y[i]<pk)pk=y[i];else if(y[i]>pk+.045){o.push({t:'dip',h:pk*HM});dir=1;pk=y[i]}}i++}if(dir>0&&pk>.05)o.push({t:'hill',h:pk*HM});while(o.length&&o[0].t!=='hill')o.shift();return o}
function drive(F,q,pad){const Gv=mix(3.9,2.5,q),Gc=mix(-.6,.3,q),ds=.5;let P=[],s={u:0,h:0,v:8.5,t:0,free:false};
 const go=(s,G,keep)=>{const v2=Math.max(s.v*s.v,16);s.t+=(G===null?0:(G-Math.cos(s.t))*G0/v2)*ds;s.u+=Math.cos(s.t)*ds;s.h+=Math.sin(s.t)*ds;if(s.free)s.v=Math.sqrt(Math.max(9,v2-2*G0*Math.sin(s.t)*ds-2*ds*(.0085*G0*1.7+.00022*v2)));if(keep)P.push([s.u,s.h,s.L?1:0])};
 const reach=(s0,G)=>{const s={...s0},sg=Math.sign(s.t);let i=0;while(Math.sign(s.t)===sg&&i++<500)go(s,G);return s.h-s0.h};
 const ang=d=>mix(.42,1.12,clamp((d-8)/42)),run=(m)=>{for(let i=0;i<m/ds;i++)go(s,Math.cos(s.t),true)};
 const h1=Math.max(6,F[0].h);while(s.t<.62&&s.h<h1*.4)go(s,1.45,true);let g=0;while(s.h+reach(s,.55)<h1&&g++<900)go(s,Math.cos(s.t),true);while(s.t>0)go(s,.55,true);s.t=0;run(5);s.free=true;const nd=F.filter(f=>f.t==='dip').length+1;
 const down=(hv,G)=>{const a=ang(s.h-hv);let g=0;while(g++<900){if(s.t<-.02&&s.h+reach(s,G)<=hv)break;if(s.h<hv-3)break;go(s,s.t>-a?(s.v<14?Math.max(Gc,.2):Gc):Math.cos(s.t),true)}while(s.t<0)go(s,G,true);s.t=0};
 for(let i=1;i<F.length;i++){const f=F[i],E=s.h+s.v*s.v/(2*G0);if(f.t==='dip'){down(Math.min(f.h,s.h-3),Gv);run(pad)}else if(f.t==='hill'){const hp=Math.min(f.h,s.h+(E-s.h)*.76);if(hp<s.h+2.5)continue;const a=ang(hp-s.h);let g=0;while(g++<900){if(s.t>.02&&s.h+reach(s,Gc)>=hp)break;go(s,s.t<a?Gv:Math.cos(s.t),true)}while(s.t>0)go(s,Gc,true);s.t=0}
  else{const top=(E-s.h)*.70;let a=2.7,b=5.6;for(let k=0;k<16;k++){const m=(a+b)/2;gLoop(s.v,m)>Math.min(f.h,top)?a=m:b=m}const G=clamp((a+b)/2,2.7,3.8);if(gLoop(s.v,G)>top+1)continue;run(4);s.L=1;let g=0;while(s.t<2*Math.PI&&g++<900)go(s,G,true);s.t=0;s.L=0;run(4+pad*.5)}}
 if(s.h>1)down(0,Gv);return{P,u:s.u,nd}}
function gLoop(v0,G){let y=0,t=0;for(let i=0;i<900&&t<Math.PI;i++){t+=(G-Math.cos(t))*G0/Math.max(v0*v0-2*G0*y,8)*.4;y+=Math.sin(t)*.4}return y}
function fixOnce(D,cut){const TR=layTrack(D);let F=features(TR);if(!F.length)F=[{t:'hill',h:30}];F=F.map((f,i)=>i&&f.t!=='dip'?{...f,h:f.h*cut}:f);const UD=UT-ST-BR-6;while(F.length>2&&drive(F,0,0).u>UD)F.pop();let a=0,b=1,pad=0;if(drive(F,1,16).u<UD){a=1;const r=drive(F,1,16);pad=16+Math.min(30,(UD-r.u)/(r.nd+1))}else for(let i=0;i<14;i++){const m=(a+b)/2;drive(F,m,m*16).u>UD?b=m:a=m;pad=a*16}
 const r=drive(F,a,pad),P=r.P,A=D.A||4;P.push([UT-ST-BR,0,0]);let si=0,sn=0,pu=0;for(const p of P){const du=p[0]-pu;pu=p[0];if(p[2])si+=du;else sn+=du}const kl=Math.min(1/HM,.55*A/Math.max(si,1)),k=(A-si*kl)/sn;let x=0;pu=0;const pts=[],w=[];P.forEach(p=>{const du=p[0]-pu;pu=p[0];x+=p[2]?du*kl:du*k;pts.push([x,clamp(p[1]/HM)]);w.push([p[0],Math.max(0,p[1])])});return{...D,pts,w,smooth:-3}}
const fixDesign=D=>{let c=1,q;for(let i=0;i<7;i++,c*=.92){q=fixOnce(D,c);if(makeRide(q).ok)break}return q};
