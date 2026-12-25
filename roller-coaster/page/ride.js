'use strict';
/* The ride. The train is five cars on a wire: gravity along the track pulls it, rolling and air drag slow it, a chain takes it up the first hill.
   The whole ride is worked out first, then played back, so you can jump to any moment. */
const NC=5,CL=3.15,FPS=60,VLIFT=8.5,CARM=900+4*78,TM=NC*CARM;
function liftTop(TR){const{n,h,ds}=TR;let m=0,mi=-1;for(let i=0;i<n;i++){if(h[i]>m){m=h[i];mi=i}if(m>2&&m-h[i]>1.2)return mi*ds}return m>2?mi*ds:0}
const S0=NC*CL+6;
function runTrain(TR,cb){const top=TR.top=liftTop(TR),S=TR.len,end=S+S0,o=[0,0,0];let s=S0,v=0,a=0,t=0,rolled=false,still=0;const dt=1/240;let rt=0;const mid=(NC-1)*CL/2,vel=new Float64Array(TR.n).fill(-1);let k=0;
 for(;;){if(k%4===0)cb&&cb(t,s,v,a);let gt=0,N=0;for(let c=0;c<NC;c++){const q=s-c*CL;gt+=at1T(TR,q);atS(TR,TR.K,q,o);N+=Math.hypot(o[0]*v*v,o[1]*v*v+G0*.8,o[2]*v*v)}gt/=NC;N/=NC;
  const m=s-mid;a=-G0*gt-Math.sign(v)*(.0085*N+.00022*v*v);let hold='';
  if(m<top||s<S0+1){if(rolled){a=-v*6;hold='lift'}else{const want=s<ST?Math.min(VLIFT,1+t*2.2):VLIFT;if(v<want+.2){a=clamp((want-v)*4,-3,3.2);hold='chain'}}}
  else if(s>S-BR+6&&v>0){const d=end-s;const need=v*v/(2*Math.max(d-1.5,.4));const vt=d>9?5.5:Math.max(.9,d*.75);a=v>vt?-Math.min(Math.max(need,7),11):clamp((vt-v)*4,-6,3);hold='brake'}
  const v0=v;v+=a*dt;if(!hold&&v0>0&&v<=0&&m>=top)rolled=true;if(!hold&&Math.abs(v)<.03&&Math.abs(G0*gt)<.09)v=0;
  s+=v*dt;const ix=Math.floor(((m%S)+S)%S/TR.ds)%TR.n;if(vel[ix]<0||!rolled)vel[ix]=Math.abs(v);t+=dt;k++;still=Math.abs(v)<.06?still+dt:0;
  if(s>=end-.05||(s>S&&still>.4))return{ok:true,t,vel:fillV(vel,TR),rolled:false,top};if(rolled&&!rt)rt=t;if(rolled&&(still>1.2||t>rt+32))return{ok:false,t,vel:fillV(vel,TR),rolled,top,s};if(t>220||(still>4&&t>6))return{ok:false,t,vel:fillV(vel,TR),rolled:true,top,s}}}
const at1T=(TR,s)=>{const n=TR.n;let x=s/TR.ds;x=((x%n)+n)%n;const i=Math.floor(x),f=x-i;return TR.T[i*3+1]*(1-f)+TR.T[((i+1)%n)*3+1]*f};
const fillV=(v,TR)=>{let l=VLIFT;for(let i=0;i<v.length;i++){if(v[i]<0)v[i]=Math.max(3,l*.999);l=v[i]}return blur(v,6,true)};
/* what 6 g for one second and 2 g for twelve look like in between: how long a body should be held at a given g */
const okG=t=>t<=1?6:6-4*Math.log(t)/Math.log(12);
function makeRide(D){const TR=layTrack(D);let r=runTrain(TR);bankTrack(TR,r.vel,D.bank!==false);const f=[];r=runTrain(TR,(t,s,v,a)=>f.push(s,v,a));const n=f.length/3;
 const R={TR,n,ok:r.ok,rolled:r.rolled,top:r.top,s:new Float32Array(n),v:new Float32Array(n),a:new Float32Array(n),g:new Float32Array(n*NC*3),pose:new Float32Array(n*NC*4),eye:new Float32Array(n),off:-1,vel:r.vel,D};
 const d1=[0,0,0],d2=[0,0,0],T=[0,0,0],U=[0,0,0],S=[0,0,0];
 for(let i=0;i<n;i++){const s=R.s[i]=f[i*3],v=R.v[i]=f[i*3+1],a=R.a[i]=f[i*3+2];for(let c=0;c<NC;c++){const q=s-c*CL;atS(TR,TR.D1,q,d1);atS(TR,TR.D2,q,d2);atS(TR,TR.T,q,T);atS(TR,TR.U,q,U);atS(TR,TR.S,q,S);const x=d2[0]*v*v+d1[0]*a,y=d2[1]*v*v+d1[1]*a+G0,z=d2[2]*v*v+d1[2]*a,j=(i*NC+c)*3;R.g[j]=(x*T[0]+y*T[1]+z*T[2])/G0;R.g[j+1]=(x*U[0]+y*U[1]+z*U[2])/G0;R.g[j+2]=(x*S[0]+y*S[1]+z*S[2])/G0}}
 /* bodies lag behind the car: springs for arms, heads and leaning, and a slow one for the blood in the eyes */
 for(let c=0;c<NC;c++){let ar=0,av=0,le=0,lv=0,no=0,nv=0;for(let i=0;i<n;i++){const j=(i*NC+c)*3,gz=R.g[j+1],gy=R.g[j+2],gx=R.g[j],h=1/FPS;for(let q=0;q<2;q++){av+=(clamp(.85-gz,-.6,1.5)*1.0-ar)*70*h/2-av*9*h/2;ar+=av*h/2;lv+=(-clamp(gy,-2.2,2.2)*.24-le)*90*h/2-lv*9*h/2;le+=lv*h/2;nv+=((gz-1)*.10+gx*.16-no)*110*h/2-nv*9*h/2;no+=nv*h/2}const k=(i*NC+c)*4;R.pose[k]=ar;R.pose[k+1]=le;R.pose[k+2]=no}}
 let e=1;for(let i=0;i<n;i++){const gz=R.g[(i*NC)*3+1];e+=(gz-e)/(FPS*(gz>e?1.5:.8));R.eye[i]=clamp((e-3.7)/1.5)}
 stats(R);return R}
/* numbers for the report, looking at every seat */
function stats(R,upto=R.n){const{g,n}=R,b={vmax:0,hi:[-9,0,0],lo:[9,0,0],side:[0,0,0],air:[0,0,0,0,0],over:null,eye:[0,0],fast:0};for(let i=0;i<upto;i++){if(R.v[i]>b.vmax){b.vmax=R.v[i];b.fast=i}for(let c=0;c<NC;c++){const j=(i*NC+c)*3,z=g[j+1],y=Math.abs(g[j+2]);if(z>b.hi[0])b.hi=[z,i,c];if(z<b.lo[0])b.lo=[z,i,c];if(y>b.side[0])b.side=[y,i,c];if(z<0)b.air[c]+=1/FPS}if(R.eye[i]>b.eye[0])b.eye=[R.eye[i],i]}
 /* too much for too long: the average over any stretch, against the limit for that length */
 let worst=0;for(const c of[0,2,4]){const cu=new Float64Array(upto+1);for(let i=0;i<upto;i++)cu[i+1]=cu[i]+g[(i*NC+c)*3+1];for(const w of[.2,.5,1,2,3,4]){const k=Math.round(w*FPS),lim=okG(w);for(let i=k;i<=upto;i+=3){const m=(cu[i]-cu[i-k])/k;if(m/lim>worst){worst=m/lim;b.over=[m,i-k,c,w,lim]}}}}b.worst=worst;let y=0;for(let i=0;i<R.TR.n;i++)y=Math.max(y,R.TR.p[i*3+1]);b.high=y-3;b.inv=R.TR.inv;b.len=R.TR.len;R.st=b;return b}
