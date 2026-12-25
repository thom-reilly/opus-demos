'use strict';
/* What happens to the asteroid: the fall, the breakup, the crater, the quake. Formulas are from Collins, Melosh & Marcus 2005,
   "Earth Impact Effects Program" (Meteoritics & Planetary Science 40, 817). Eq. numbers below are theirs. SI units. */
const KT=4.184e12,G0=9.81,RE=6371e3,MADE={ice:{rho:1000,name:'ice'},stone:{rho:3300,name:'stone'},iron:{rho:7800,name:'iron'}};
function Impact(o){/* o: L size in m, v speed in m/s, mat */const {rho}=MADE[o.mat],L0=o.L,v0=o.v,th=(o.angle||45)*Math.PI/180,sn=Math.sin(th),CD=2,rhoA=1.225,H=8000,m=rho*Math.PI/6*L0**3,E=.5*m*v0*v0;
 /* fall, step by step (Eq. 5 to 8, 13, 14). Strength from Eq. 9. After it breaks it spreads like a pancake until 7 times as wide */
 const Y=10**(2.107+.0624*Math.sqrt(rho)),air=z=>rhoA*Math.exp(-z/H);let z=100e3,v=v0,L=L0,dL=0,broke=-1,burst=-1,t=0;const path=[[0,z,v,L]],dep=[];
 while(z>0){const dz=Math.min(z,Math.max(4,z>50e3?200:20+z*.002)),r=air(z);if(broke<0&&r*v*v>Y)broke=z;if(broke>=0){/* L'' in height */const k=CD*r/(rho*sn*sn);dL+=k/L*dz;L+=dL*dz}const v1=v*Math.exp(-3*r*CD/(4*rho*sn)*L*L/L0**3*dz);const vt=Math.sqrt(4*rho*L0*G0/(3*CD*r))*.5,e0=.5*m*v*v;v=Math.max(v1,Math.min(vt,v));dep.push([z,e0-.5*m*v*v]);z-=dz;t+=dz/(sn*Math.max(v,50));path.push([t,z,v,L]);if(broke>=0&&L>=7*L0){burst=z;break}}
 const hit=burst<0,vi=v,Eg=.5*m*vi*vi;let Eair=0;dep.forEach(d=>Eair+=d[1]);
 /* crater (Eq. 21 to 28) */let Dt=0,D=0,dep_=0,simple=true;if(hit&&vi>300){const rt=2500;Dt=1.161*Math.cbrt(rho/rt)*Math.min(L,2.2*L0)**.78*vi**.44*G0**-.22*Math.cbrt(sn);if(L>L0*1.5)Dt*=Math.cbrt(L0*L0*L0/(Math.min(L,2.2*L0)**3))**.6;if(Dt<2560){D=1.25*Dt;dep_=D*.17}else{simple=false;const k=Dt/1000;D=1.17*k**1.13/3.2**.13*1000;dep_=294*(D/1000)**.301}}
 const Mt=E/KT/1000,Rf=.002*Math.cbrt(E),mag=hit&&Eg>1e9?.67*Math.log10(Eg)-5.87:0;
 return{...o,rho,m,E,Mt,kt:E/KT,th,Y,path,dep,broke,burst,hit,vi,Eg,Dt,D,depth:dep_,simple,Rf,mag,tFall:t,every:hit||Mt>.001?109*Mt**.78:1,
  /* how big in things people know */hiro:E/(15*KT)}}
/* blast on the ground from far enough away (Eq. 54 to 58). Used past the edge of the simulated air. zb burst height, r along the ground */
function farBlast(E,zb,r){const k=Math.cbrt(E/KT),z=zb/k;r=Math.max(r/k,1);const rx0=289+.65*z,sur=(x,rx)=>75000*rx/(4*x)*(1+3*(rx/x)**1.3);if(z<1)return sur(r,290);const reg=3.14e11*Math.max(z,40)**-2.6*Math.exp(-34.87*Math.max(z,40)**-1.73*r);if(z>=550)return reg;const rm=550*z/(1.2*(550-z));return r>rm?sur(r,rx0):Math.min(reg,sur(Math.max(rm,1),rx0)*4)}
/* the numbers the air simulation starts from */
function airJob(I,n=208){const Rf=I.Rf,zb=I.hit?0:I.burst,Ea=I.hit?I.Eg:I.E*.95;const h=Math.max(Rf/11,zb/112),n0=Math.round(n*.62),a=I.hit?.042:.04;if(zb>28*Rf||Ea<4e13)return null;
 const eff=I.hit?.8:.85,tEnd=Math.max(I.hit?48:62,72*(Rf/700)**.42),big=clamp01((Rf-12e3)/60e3);
 const R0=Math.max(Rf*(I.hit?.62:.5),3.2*h),M0=I.hit?I.m*(1.2+1.3*big):I.m,vd=I.hit?0:Math.min(I.vi,6000);
 const f=[h,a,n0,n,zb,Ea*eff,R0,M0,vd,Math.max(3,Math.sqrt(Rf/G0)*1.1),Rf,2.2,I.hit&&I.Dt?9000:0,I.Dt/2,Math.min(.35*I.vi,11000),1,I.hit?1.2:.35,1e-5];
 const J={f,h,a,n0,n,zb,tEnd,Rf};J.times=snapTimes(J);return J}
const clamp01=x=>x<0?0:x>1?1:x;
/* screen time (0 to 1) to seconds. Slow motion at first, when things are fast. After a burst in the sky it slows down again just before the wave reaches the city */
const NSNAP=200;function clock(J){const t0=J.Rf/2200,ex=(u,te)=>t0*(Math.exp(Math.log(te/t0+1)*u)-1);if(!J.zb)return u=>ex(u,J.tEnd);const ta=.88*J.zb/1000*(.3+.088*J.zb/J.Rf),c=.38;return u=>{if(u<c)return ex(u/c,ta);const w=(u-c)/(1-c);return ta+(J.tEnd-ta)*(.2*w+.8*w*w)}}
function snapTimes(J,N=NSNAP){const c=clock(J),o=[];for(let i=0;i<N;i++)o.push(c((i+1)/N));return o}
if(typeof module!=='undefined')module.exports={Impact,farBlast,airJob,KT,NSNAP};
