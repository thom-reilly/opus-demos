'use strict';
/* The traffic. No car knows there is a jam. Every driver looks at the car in front, one second late, and glances at the lanes beside them.
   Following: the Intelligent Driver Model (Treiber, Hennecke, Helbing 2000), with a reaction time. Changing lanes: MOBIL (Kesting, Treiber, Helbing 2007).
   Units are metres and seconds. x is how far along the ring a car's front bumper is. */
const ROAD={L:2000,lanes:3,w:3.7},STEP=.05,HIST=40;
const HUMAN={v0:30,/* speed they would like */T:1.05,/* seconds they leave to the car in front */s0:2.2,/* gap when standing */a:1.4,b:1.6,/* how hard they like to speed up and brake */lag:1,/* reaction time */wake:1.5,/* seconds to notice that the queue is moving */tired:.3,/* extra gap people leave after a jam */cu:.93,c1:1.4,keen:.5,reach:14/* a steady car keeps this many behind it steady and awake */,brave:8/* how much faster than the next lane they dare to go */};
const TAP={dec:5.5,time:2};
function Traffic(o={}){const L=o.L||ROAD.L,NL=o.lanes||ROAD.lanes,per=o.per||28,R=rng(o.seed||1),P=Object.assign({},HUMAN,o.p);let noise=o.noise||0;/* until someone taps, every driver holds their speed perfectly, so the jam is all yours */
const cars=[],lanes=[];let t=0,id=0,hi=0;
for(let k=0;k<NL;k++){const n=Math.round(per*L/1000),row=[];for(let i=0;i<n;i++){const u=R(),kind=u<.03&&k<2?'semi':u<.09&&k<2?'van':u<.23?'pickup':u<.54?'suv':'sedan';const len={semi:16,van:6.4,pickup:5.6,suv:4.8,sedan:4.6}[kind];
 const f=1+(R()-.5)*.12;row.push({id:id++,kind,len,lane:k,y:k,vy:0,x:0,v:0,a:0,v0:P.v0*f*(kind==='semi'?.93:1),T:P.T*(1+(R()-.5)*.24)*(kind==='semi'?1.2:1),s0:P.s0,am:P.a*(kind==='semi'?.85:1),b:P.b,lag:P.lag*(1+(R()-.5)*.3),n:0,calm:false,me:false,hold:0,wait:R()*10,U:0,br:0,lost:0,dull:0,nap:0,stops:0,st:false,sig:0,seed:R(),col:R(),hs:new Float32Array(HIST),hd:new Float32Array(HIST),f:null})}
 const free=(L-row.reduce((q,c)=>q+c.len,0))/n;let x=R()*20;for(const c of row){x+=c.len+free;c.x=x%L}row.sort((p,q)=>p.x-q.x);lanes.push(row);cars.push(...row)}
const S={cars,lanes,L,P,t:0,ve:0,mean:0,stopped:0,moves:0,lost:0};
const gapTo=(c,f)=>{let d=f.x-c.x;if(d<0)d+=L;if(f===c)d=L;return Math.max(.1,d-f.len)};
const idm=(c,s,dv,v)=>{const ss=c.s0+Math.max(0,v*c.T*(1+P.tired*c.dull)+v*dv/(2*Math.sqrt(c.am*c.b))),r=v/c.v0;return Math.max(-8,c.am*(1-r*r*r*r-(ss/s)*(ss/s)))};
/* a calm driver aims just under the average speed of the whole road instead of at the bumper ahead. A gap opens, and the wave dies in it. They still brake if the gap runs out */
const calm=(c,s,dv,v)=>{const ss=c.s0+Math.max(0,v+v*dv/(2*Math.sqrt(1.92))),want=Math.min(c.U*P.cu+P.c1,Math.max(1.2,(s-4)/1.5));return Math.max(-8,Math.min(clamp((want-v)*.6,-1.1,.9),1.2*(1-(ss/s)*(ss/s))))};
const acc=(c,f,v=c.v)=>(c.calm?calm:idm)(c,gapTo(c,f),v-f.v,v);
/* what the driver does: the same rule, but with the gap and the closing speed they saw a moment ago */
const drive=(c,f)=>{const s=gapTo(c,f),dv=c.v-f.v;if(c.calm)return calm(c,s,dv,c.v);if(c.f!==f){c.f=f;c.hs.fill(s);c.hd.fill(dv)}c.hs[hi]=s;c.hd[hi]=dv;const j=(hi-Math.round(c.lag*(c.led<=P.reach?P.keen:1)/STEP)+HIST*4)%HIST;let a=idm(c,c.hs[j],c.hd[j],c.v);
 /* nobody drives into the car ahead: when it gets truly close they stamp on it */
 if(s<c.s0+c.v*.5||(dv>0&&dv*dv/(2*Math.max(.5,s-1.2))>2.2))a=Math.min(a,-dv*Math.abs(dv)/(2*Math.max(.5,s-1.2)),idm(c,s,dv,c.v));return Math.max(-8,a)};
S.gapTo=gapTo;S.next=c=>{const r=lanes[c.lane],i=r.indexOf(c);return r[(i+1)%r.length]};S.prev=c=>{const r=lanes[c.lane],i=r.indexOf(c);return r[(i-1+r.length)%r.length]};
/* start perfectly even: one speed for everyone, and each driver with exactly the gap they like at that speed */
{const want=(c,v)=>(c.s0+v*c.T)/Math.sqrt(1-Math.pow(v/c.v0,4));let v=P.v0*.4;{let a=1,b=P.v0*.85;for(let i=0;i<50;i++){v=(a+b)/2;let q=0;for(const c of cars)q+=c.len+want(c,v);q>L*NL?b=v:a=v}}S.ve=v;
 for(const r of lanes){let q=0,g=0;for(const c of r){q+=c.len;g+=want(c,v)}const k=(L-q)/g;for(const c of r){/* lanes differ a little in who drives there */let lo=.3,hi2=3;const T0=c.T;for(let i=0;i<40;i++){c.T=T0*(lo+hi2)/2;want(c,v)>k*(c.g0=c.g0||(c.s0+v*T0)/Math.sqrt(1-Math.pow(v/c.v0,4)))?hi2=(lo+hi2)/2:lo=(lo+hi2)/2}}
  let x=R()*20;for(let i=0;i<r.length;i++){const c=r[i];x+=c.len+(i?want(r[i-1],v):0);c.x=x;c.v=v;c.U=v}for(const c of r)c.x=(c.x%L+L)%L;r.sort((p,q)=>p.x-q.x)}}
const find=(k,x)=>{/* first car in lane k in front of x */const r=lanes[k];let lo=0,hi=r.length;while(lo<hi){const m=lo+hi>>1;r[m].x>x?hi=m:lo=m+1}return lo};S.find=find;
/* nobody flies past a lane that has stopped */
const wary=c=>{let a=9;for(const k of[c.lane-1,c.lane+1]){if(k<0||k>=NL)continue;const r=lanes[k],f=r[find(k,c.x)%r.length];if(gapTo(c,f)>35)continue;const v=f.v+P.brave;if(c.v>v)a=Math.min(a,Math.max(-2,(v-c.v)*.35))}return a};
const tryLane=c=>{if(c.calm||c.me)return;const r0=lanes[c.lane],i=r0.indexOf(c),f0=r0[(i+1)%r0.length],b0=r0[(i-1+r0.length)%r0.length];const ac=acc(c,f0);let best=.3,to=-1;
 for(const k of[c.lane-1,c.lane+1]){if(k<0||k>=NL||(c.kind==='semi'&&k===NL-1))continue;const r=lanes[k],j=find(k,c.x),f=r[j%r.length],b=r[(j-1+r.length)%r.length];if(b.calm)continue;const sf=gapTo(c,f);let d=c.x-b.x;if(d<0)d+=L;const sb=d-c.len;if(sf<2+c.v*.25||sb<2+b.v*.35)continue;const an=acc(c,f),bn=acc(b,{x:c.x,len:c.len,v:c.v});if(bn<-1.6||an<-1.2)continue;const g=an-ac+.25*(bn-acc(b,f)+acc(b0,f0)-acc(b0,c));if(g>best){best=g;to=k}}
 if(to>=0){r0.splice(i,1);lanes[to].splice(find(to,c.x),0,c);c.lane=to;c.wait=9+R()*12;c.sig=3.2;S.moves++}};
S.step=()=>{const dt=STEP;t+=dt;S.t=t;hi=(hi+1)%HIST;let mean=0;
 for(const r of lanes){let q=99;for(let j=r.length*2-1;j>=0;j--){const c=r[j%r.length];q=c.calm?0:q+1;c.led=q}}
 for(const r of lanes)for(let i=0;i<r.length;i++){const c=r[i],f=r[(i+1)%r.length];c.a=drive(c,f);c.near=gapTo(c,f);c.fv=f.v;
  c.n+=-c.n*.25*dt+noise*Math.sqrt(dt)*.84*(R()+R()+R()+R()-2);if(!c.calm)c.a+=c.n*Math.min(1,c.v/6);
  if(NL>1&&!c.calm&&c.v>4)c.a=Math.min(c.a,wary(c));
  if(c.hold>0){c.a=Math.min(c.a,-TAP.dec);c.hold-=dt}
  /* stuck in a queue: creep up, and when the car ahead leaves, take a moment to notice */
  if(!c.st){if(!c.calm&&(c.v<1.2&&f.st||c.v<.3)){c.st=true;c.nap=0;c.stops++}}else{if(f.st)c.nap=0;else if(f.v>.8||gapTo(c,f)>9)c.nap+=dt;if(c.nap>P.wake*(.75+.5*c.seed)*(c.led<=P.reach?.4:1)||c.calm)c.st=false;else c.a=Math.min(c.a,(clamp((gapTo(c,f)-2.6)*.3,0,2.5)-c.v)*1.5)}
  mean+=c.v}
 mean/=cars.length;S.mean=mean;let n=0;for(const r of lanes){let q=0;for(const c of r)q+=c.v;q/=r.length;for(const c of r)if(c.calm)c.U+=(q-c.U)*dt/2}
 for(const c of cars){let v=c.v+c.a*dt;if(c.near<.6)v=Math.min(v,c.fv);if(v<0){c.a=-c.v/dt;v=0}c.x+=(c.v+v)*.5*dt;c.v=v;if(c.x>=L)c.x-=L;if(v<.6)n++;
  if(c.led<=P.reach)c.dull+=(0-c.dull)*dt/4;else c.dull+=(clamp(1-v/(S.ve*.72))-c.dull)*dt/(v<S.ve*.5?6:25);/* crawling makes people sluggish for a while */
  const br=c.a<-.5||(v<1.2&&c.a<.25);c.br+=((br?1:0)-c.br)*Math.min(1,dt*9);if(c.sig>0)c.sig-=dt;c.wait-=dt;
  if(S.count&&!c.me){const l=Math.max(0,1-v/(S.ve*.9))*dt;c.lost+=l;S.lost+=l}
  const dy=c.lane-c.y;c.vy+=(dy*1.6-c.vy)*2.6*dt*Math.min(1,v/4+.05);c.y+=c.vy*dt}
 S.stopped=n;
 for(const r of lanes)for(let i=1;i<r.length;i++){let j=i;const c=r[i];while(j>0&&r[j-1].x>c.x){r[j]=r[j-1];j--}r[j]=c}
 if(NL>1)for(const c of cars)if(c.wait<0){c.wait=1.2+R();if(c.v>1)tryLane(c)}};
S.tap=(c,time=TAP.time)=>{noise=.03;c.hold=Math.max(c.hold,time)};
return S}
