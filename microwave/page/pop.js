'use strict';
/* One kernel of popcorn bursting. Lengths in mm, times in ms.
   The starch is about 1,500 bubbles. Each holds a little water. When the hull fails, a wave of falling pressure runs in from the
   crack, and every bubble it reaches swells (about 8 times in volume overall), pushes its neighbors, then sets hard as it cools.
   Numbers are from Virot and Ponomarenko, "Popcorn: critical temperature, jump and sound" (2015). */
const SHARDS=26,FREEZE=22,DTF=.2,END=236;
/* the outside of a kernel, as a point for each direction on a sphere */
function kernelShape(seed){const R=rng(seed*7919+13),w=3.55+.35*R(),h=4.35+.45*R(),d=2.95+.4*R(),dent=.22+.2*R(),a=R()*6,b=R()*6,sk=(R()-.5)*.5;
 return n=>{const[x,y,z]=n,t=clamp((y+1)/2),f=mix(.50,1.08,Math.pow(t,.62))*(1-.10*sstep(.75,1,y)),g=z>0?dent*Math.exp(-(x*x*7+(y+.25)*(y+.25)*3)):0,q=1+.022*Math.sin(3*x+a+2*y)*Math.cos(2.4*z+b)+.012*Math.sin(7*x+b)*Math.sin(6*y+a);
  const tip=.55*Math.exp(-(1-Math.min(1,-y))*26);return[(x*w*f+sk*(y*y))*q,(y*h-tip)*q,(z*(d-g*d))*f*q]}}
/* even points on a sphere */
const fib=n=>Array.from({length:n},(_,i)=>{const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.399963;return[r*Math.cos(a),y,r*Math.sin(a)]});
function shardSeeds(seed){const R=rng(seed*31+5);return fib(SHARDS).map(p=>norm(add(p,[(R()-.5)*.42,(R()-.5)*.42,(R()-.5)*.42])))}
/* which piece of hull a direction belongs to, with wobbly edges */
function shardOf(S,n){const w=.075,q=norm([n[0]+w*Math.sin(9*n[1]+4*n[2]),n[1]+w*Math.sin(8*n[2]+5*n[0]),n[2]+w*Math.sin(9*n[0]+4*n[1])]);let b=-9,k=0;for(let i=0;i<S.length;i++){const d=dot(S[i],q);if(d>b){b=d;k=i}}return k}
/* a kernel lies on the plate: a flat side down, long way across, turned any way */
function resting(seed,shape=kernelShape(seed)){const R=rng(seed);const yaw=R()*6.2832,lie=mul3(rotY3(yaw),mul3(rotZ3(1.32+.3*R()),rotY3((R()<.5?0:Math.PI)+.4*(R()-.5))));let ymin=9;for(const n of fib(1400))ymin=Math.min(ymin,app(lie,shape(n))[1]);return{lie,ymin}}
function popKernel(seed,opt={}){const R=rng(seed+1),shape=kernelShape(seed),N0=opt.n||1500;
 const{lie,ymin}=resting(seed,shape);
 const place=p=>{const q=app(lie,p);q[1]-=ymin;return q};
 /* fill it with bubbles, packed evenly */
 const CON=.80,GAP=1.30,sp=.47*Math.cbrt(1500/N0),pts=[];const inside=p=>{const l=len([p[0]/3.2,p[1]/4,p[2]/2.5])||1e-6,n=norm([p[0]/3.2,p[1]/4,p[2]/2.5]);const s=shape(n);return len(p)/len(s)};
 for(let j=-13;j<14;j++)for(let i=-13;i<14;i++)for(let k=-13;k<14;k++){if((i+j+k)&1)continue;const p=[(i+.32*(R()-.5))*sp*.7937,(j+.32*(R()-.5))*sp*.7937,(k+.32*(R()-.5))*sp*.7937],f=inside(p);if(f<.915)pts.push({p,f})}
 const n=pts.length,X=new Float32Array(n*3),V=new Float32Array(n*3),O=new Float32Array(n*3),r0=sp*.56,r=new Float32Array(n).fill(r0),K=new Float32Array(n),T0=new Float32Array(n),TA=new Float32Array(n),puff=new Float32Array(n),lobe=new Uint8Array(n),root=new Uint8Array(n),keep=new Float32Array(n*3);
 pts.forEach((q,i)=>{X.set(place(q.p),i*3)});
 /* the hull gives way somewhere on the upper side, near the fat end */
 const S=shardSeeds(seed);let crack=0,best=-9;S.forEach((s,i)=>{const w=app(lie,shape(s)),v=.55*app(lie,s)[1]+.35*s[1]+.5*R();if(v>best){best=v;crack=i}});const c0=place(shape(S[crack]));
 /* it doesn't swell evenly: a few lobes, which tear apart from each other */
 const NL=5+(R()*3|0),L=[];for(let k=0;k<NL;k++){let bp=null,bd=-1;for(let t=0;t<14;t++){const i=R()*n|0,p=[X[i*3],X[i*3+1],X[i*3+2]],d=L.length?Math.min(...L.map(q=>len(sub(q.p,p)))):1;if(pts[i].f>.45&&d>bd){bd=d;bp=p}}L.push({p:bp,g:.80+.46*R(),a:[R()*6,R()*6,R()*6]})}
 let vol=0;for(let i=0;i<n;i++){const p=[X[i*3],X[i*3+1],X[i*3+2]];let b=1e9,l=0,b2=1e9;L.forEach((q,k)=>{const d=len(sub(q.p,p))+.35*Math.sin(p[0]*2+q.a[0])*Math.sin(p[2]*2+q.a[1]);if(d<b){b2=b;b=d;l=k}else if(d<b2)b2=d});lobe[i]=l;const far=len(sub(p,c0));
  K[i]=mix(1.25,L[l].g*2.75,sstep(8.2,3.6,far))*(.86+.26*pts[i].f)*(1+.34*(R()-.5))*(1-.30*Math.exp(-(b2-b)*2.2));T0[i]=.5+far*.95+.9*R();TA[i]=1.7+1.2*R();vol+=K[i]**3}
 /* every lobe keeps a stem: its bubbles nearest the bottom stay stuck to the others */const base=[-c0[0]*.35,1.3,-c0[2]*.35],bd=i=>Math.hypot(X[i*3]-base[0],X[i*3+1]-base[1],X[i*3+2]-base[2]);for(let l=0;l<NL;l++){const a=[];for(let i=0;i<n;i++)if(lobe[i]===l)a.push(i);a.sort((p,q)=>bd(p)-bd(q));a.forEach((i,k)=>{if(k<a.length*.16||bd(i)<2.1)root[i]=1})}const want=9.6,q=Math.cbrt(want*n/vol);for(let i=0;i<n;i++)K[i]=Math.max(1.15,K[i]*q);
 /* neighbors stick together until they are pulled too far */
 let bonds=[];const cell=sp*1.35;{const H=hashGrid(X,n,cell);for(let i=0;i<n;i++)H.near(i,j=>{if(j>i){const d=dist3(X,i,j);if(d<cell)bonds.push(i,j,lobe[i]===lobe[j]||root[i]&&root[j]?99:1.0,d/(2*r0))}})}for(let i=0;i<n;i++)if(root[i]){let b=-1,d=1e9;for(let j=0;j<n;j++)if(root[j]&&lobe[j]!==lobe[i]){const q=dist3(X,i,j);if(q<d){d=q;b=j}}if(b>=0&&d<3.2)bonds.push(i,b,99,Math.max(CON,d/(2*r0)*.55))}let bo=Float64Array.from(bonds),nb=bo.length/4;
 const frames=[],SUB=4,dt=DTF/SUB,g=.0098;let t=0;const save=()=>{const f=new Float32Array(n*5);for(let i=0;i<n;i++){f[i*5]=X[i*3];f[i*5+1]=X[i*3+1];f[i*5+2]=X[i*3+2];f[i*5+3]=r[i];f[i*5+4]=puff[i]}frames.push(f)};save();let pairs=[];
 const push=L.map(q=>{const d=norm(sub(q.p,base));return[d[0]*1.15,d[1]*.8+.05,d[2]*1.15]});
 for(let fr=1;fr*DTF<=FREEZE;fr++){for(let s=0;s<SUB;s++){t+=dt;for(let i=0;i<n;i++){const u=clamp((t-T0[i])/TA[i]/2.2),e=1-Math.pow(1-u,2.2);r[i]=r0*(1+(K[i]-1)*e);puff[i]=e;if(u>0&&u<1){const w=push[lobe[i]],k=.22*dt*(K[i]-1.1);V[i*3]+=w[0]*k;V[i*3+1]+=w[1]*k;V[i*3+2]+=w[2]*k}for(let a=0;a<3;a++){const k=i*3+a;O[k]=X[k];if(a===1)V[k]-=g*dt;X[k]+=V[k]*dt}}
   if(s===0){const H=hashGrid(X,n,1.75*r0*2.6);pairs=[];for(let i=0;i<n;i++)H.near(i,j=>{if(j>i&&dist3(X,i,j)<(r[i]+r[j])*(lobe[i]===lobe[j]||root[i]&&root[j]?CON:GAP)*1.25+.05)pairs.push(i,j)})}
   for(let it=0;it<5;it++){for(let k=0;k<pairs.length;k+=2){const i=pairs[k]*3,j=pairs[k+1]*3,dx=X[j]-X[i],dy=X[j+1]-X[i+1],dz=X[j+2]-X[i+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,I=i/3,J=j/3,m=(r[I]+r[J])*(lobe[I]===lobe[J]||root[I]&&root[J]?CON:mix(CON,GAP,Math.min(puff[I],puff[J])));if(d<m){const c=(m-d)/d*.32;X[i]-=dx*c;X[i+1]-=dy*c;X[i+2]-=dz*c;X[j]+=dx*c;X[j+1]+=dy*c;X[j+2]+=dz*c}}
    for(let k=0;k<nb;k++){const lim=bo[k*4+2];if(lim<0)continue;const a=bo[k*4],b=bo[k*4+1],i=a*3,j=b*3,dx=X[j]-X[i],dy=X[j+1]-X[i+1],dz=X[j+2]-X[i+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,m=(r[a]+r[b])*Math.max(CON,bo[k*4+3]);if(d>m){if(d>m*lim&&t>1){bo[k*4+2]=-1;continue}const c=(d-m)/d*.22;X[i]+=dx*c;X[i+1]+=dy*c;X[i+2]+=dz*c;X[j]-=dx*c;X[j+1]-=dy*c;X[j+2]-=dz*c}}
    for(let i=0;i<n;i++){const f=r[i]*.9-X[i*3+1];if(f>0){X[i*3+1]+=f;X[i*3]+=(O[i*3]-X[i*3])*.5;X[i*3+2]+=(O[i*3+2]-X[i*3+2])*.5}}}
   for(let k=0;k<n*3;k++)V[k]=(X[k]-O[k])/dt;
   /* dough is thick: neighbors drag each other along */
   for(let w=0;w<3;w++)for(let k=0;k<nb;k++){if(bo[k*4+2]<0)continue;const i=bo[k*4]*3,j=bo[k*4+1]*3;for(let a=0;a<3;a++){const d=(V[j+a]-V[i+a])*.16;V[i+a]+=d;V[j+a]-=d}}
   for(let i=0;i<n;i++){const v=Math.hypot(V[i*3],V[i*3+1],V[i*3+2]);if(v>2.4)for(let a=0;a<3;a++)V[i*3+a]*=2.4/v}}save()}
 /* now it has set hard: one stiff body that flies, spins and lands */
 let c=[0,0,0],m=0,vc=[0,0,0];const ms=new Float32Array(n).fill(1);for(let i=0;i<n;i++){m++;for(let a=0;a<3;a++){c[a]+=X[i*3+a];vc[a]+=V[i*3+a]}}c=mul(c,1/m);vc=mul(vc,1/m);let Lm=[0,0,0],I=[0,0,0,0,0,0,0,0,0];for(let i=0;i<n;i++){const p=[X[i*3]-c[0],X[i*3+1]-c[1],X[i*3+2]-c[2]],v=[V[i*3]-vc[0],V[i*3+1]-vc[1],V[i*3+2]-vc[2]];Lm=add(Lm,cross(p,v));const d=dot(p,p)+.12;for(let a=0;a<3;a++)for(let b=0;b<3;b++)I[a*3+b]+=(a===b?d:0)-p[a]*p[b]}
 const Ii=inv3(I);let om=app(Ii,Lm),cp=c.slice(),q4=[0,0,0,1];const rep={jump:len(vc),up:vc[1],spin:len(om)*1000/6.2832};
 if(vc[1]<.36)vc[1]=.36+.1*R();if(vc[1]>.55)vc[1]=.55;for(const a of[0,2])vc[a]=clamp(vc[a],-.12,.12);const wl=len(om);if(wl>.135)om=mul(om,.135/wl);if(wl<.05)om=add(om,[.07*(R()-.5)*2,0,.09*(R()<.5?-1:1)]);
 const rim=[];{const F=fib(90);for(const d of F){let b=-1,k=0;for(let i=0;i<n;i++){const v=(X[i*3]-c[0])*d[0]+(X[i*3+1]-c[1])*d[1]+(X[i*3+2]-c[2])*d[2]+r[i];if(v>b){b=v;k=i}}rim.push([X[k*3]-c[0]+d[0]*r[k]*.8,X[k*3+1]-c[1]+d[1]*r[k]*.8,X[k*3+2]-c[2]+d[2]*r[k]*.8])}}
 const fly=[[0,...cp,...q4]],ib=mul3(I,[1/m,0,0,0,1/m,0,0,0,1/m]),h=.1;for(let s=1;s<=(END-FREEZE)/h;s++){vc[1]-=g*h;cp=add(cp,mul(vc,h));q4=qnorm(qadd(q4,qmul([om[0]*h/2,om[1]*h/2,om[2]*h/2,0],q4)));const M=qmat(q4),Iw=inv3(mul3(M,mul3(ib,tr3(M))));let deep=0;for(let it=0;it<2;it++)for(const p of rim){const w=app(M,p),y=cp[1]+w[1];if(y<0){deep=Math.min(deep,y);const v=add(vc,cross(om,w));if(v[1]<0){const nr=cross(w,[0,1,0]),k=1+dot(cross(app(Iw,nr),w),[0,1,0]),j=-(1.25)*v[1]/k,fr=[-v[0]*.25,0,-v[2]*.25];const imp=[fr[0]/k,j,fr[2]/k];vc=add(vc,imp);om=add(om,app(Iw,cross(w,imp)))}}}if(deep<0)cp[1]-=deep*.5;if(cp[1]<12&&deep<0){vc=mul(vc,.985);om=mul(om,.975)}if(s%5===0)fly.push([s*h,...cp,...q4])}
 /* hull pieces ride on the starch under them */
 const under=S.map(()=>[]);for(let i=0;i<n;i++)if(pts[i].f>.80)under[shardOf(S,norm([pts[i].p[0]/3.2,pts[i].p[1]/4,pts[i].p[2]/2.5]))].push(i);
 const sh=frames.map(()=>new Float32Array(SHARDS*7)),near=S.map(s=>len(sub(place(shape(s)),c0))),order=near.map((d,i)=>[d,i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),loose=S.map((s,i)=>order.indexOf(i)<3?1:0),spinA=S.map(()=>norm([R()-.5,R()-.5,R()-.5]));S.forEach((s,k)=>{const u=under[k],f0=frames[0],nrm=norm(app(lie,mul(s,1)));let c0=[0,0,0];for(const i of u)for(let a=0;a<3;a++)c0[a]+=f0[i*5+a]/u.length;let q=[0,0,0,1],drift=[0,0,0];frames.forEach((f,fi)=>{let c=[0,0,0],gr=0;for(const i of u){for(let a=0;a<3;a++)c[a]+=f[i*5+a]/u.length;gr+=(f[i*5+3]-r0)/u.length}const A=[0,0,0,0,0,0,0,0,0];for(const i of u){const p=[0,1,2].map(a=>f[i*5+a]-c[a]),o=[0,1,2].map(a=>f0[i*5+a]-c0[a]);for(let a=0;a<3;a++)for(let b=0;b<3;b++)A[a*3+b]+=p[a]*o[b]}q=fitRot(A,q);const M=qmat(q),out=app(M,nrm),lift=gr*mix(-1.6,.95,sstep(3.2,6.6,near[k]))+.02;let Q=q,at=add(c,mul(out,lift));if(loose[k]){const w=Math.max(0,fi*DTF-T0[u0(u,T0)]-.5),g=Math.min(1,w/1.2);at=add(at,add(mul(out,w*.62),[0,w*.16*g-.0049*w*w,0]));const an=w*.17;Q=qnorm(qmul([...mul(spinA[k],Math.sin(an/2)),Math.cos(an/2)],q))}const p=add(at,app(qmat(Q),mul(c0,-1)));sh[fi].set([...p,...Q],k*7)})});
 return{seed,n,r0,frames,shards:sh,fly,center:c,lie,ymin,crack:c0,crackShard:crack,lobes:NL,rep,puffs:T0}}
/* ---- small matrix and grid helpers ---- */
const app=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2],m[3]*p[0]+m[4]*p[1]+m[5]*p[2],m[6]*p[0]+m[7]*p[1]+m[8]*p[2]],tr3=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
const mul3=(a,b)=>{const o=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)o.push(a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c]);return o};
const rotY3=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,s,0,1,0,-s,0,c]},rotZ3=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,-s,0,s,c,0,0,0,1]};
const inv3=m=>{const[a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=1/(a*A+b*B+c*C);return[A*D,(c*h-b*i)*D,(b*f-c*e)*D,B*D,(a*i-c*g)*D,(c*d-a*f)*D,C*D,(b*g-a*h)*D,(a*e-b*d)*D]};
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],qadd=(a,b)=>a.map((v,i)=>v+b[i]),qnorm=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)};
const qmat=([x,y,z,w])=>[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];
const qmix=(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1;return qnorm(a.map((v,i)=>v*(1-t)+b[i]*t*s))};
/* the turn that best matches a cloud of points (Mueller 2016) */
function fitRot(A,q){for(let it=0;it<12;it++){const R=qmat(q);let w=[0,0,0],d=0;for(let c=0;c<3;c++){const r=[R[c],R[3+c],R[6+c]],a=[A[c],A[3+c],A[6+c]];w=add(w,cross(r,a));d+=dot(r,a)}w=mul(w,1/(Math.abs(d)+1e-9));const l=len(w);if(l<1e-6)break;const s=Math.sin(l/2)/l;q=qnorm(qmul([w[0]*s,w[1]*s,w[2]*s,Math.cos(l/2)],q))}return q}
const u0=(u,T)=>{let b=u[0]||0;for(const i of u)if(T[i]<T[b])b=i;return b};
const dist3=(X,i,j)=>Math.hypot(X[i*3]-X[j*3],X[i*3+1]-X[j*3+1],X[i*3+2]-X[j*3+2]);
function hashGrid(X,n,h){const M=new Map(),k=(x,y,z)=>(x+64)*16384+(y+64)*128+(z+64),c=i=>[Math.floor(X[i*3]/h),Math.floor(X[i*3+1]/h),Math.floor(X[i*3+2]/h)];for(let i=0;i<n;i++){const q=k(...c(i));let a=M.get(q);if(!a)M.set(q,a=[]);a.push(i)}return{near(i,f){const[x,y,z]=c(i);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let d=-1;d<2;d++){const l=M.get(k(x+a,y+b,z+d));if(l)for(const j of l)f(j)}}}}
/* the state at time t ms: bubbles, hull pieces, and how the finished piece is turned */
function popAt(P,t){const f=clamp(t/DTF,0,P.frames.length-1),i=Math.min(P.frames.length-2,f|0),u=f-i,a=P.frames[i],b=P.frames[i+1],n=a.length,o=new Float32Array(n);for(let k=0;k<n;k++)o[k]=a[k]+(b[k]-a[k])*u;const A=P.shards[i],B=P.shards[i+1],s=[];for(let k=0;k<SHARDS;k++){const q=qmix([...A.subarray(k*7+3,k*7+7)],[...B.subarray(k*7+3,k*7+7)],u);s.push({p:[0,1,2].map(j=>mix(A[k*7+j],B[k*7+j],u)),q})}
 let c=P.center,q=[0,0,0,1];const s2=t-FREEZE;if(s2>0){const g=clamp(s2/.5,0,P.fly.length-1),j=Math.min(P.fly.length-2,g|0),v=g-j,x=P.fly[j],y=P.fly[j+1];c=[1,2,3].map(k=>mix(x[k],y[k],v));q=qmix(x.slice(4),y.slice(4),v)}return{b:o,s,c,q}}
