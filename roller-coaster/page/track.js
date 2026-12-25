'use strict';
/* From a line drawn on a board to a track in the air. The board shows heights; the plan is where the track goes seen from above.
   Loops keep the shape you drew. Everything else is stretched sideways to fill the plan. */
const G0=9.81,HM=58,BASE=5.4,UT=900,ST=34,BR=52,DS=.5;
const shore=x=>{const f=Math.abs(x);return-20+9*Math.sin(x*.011+.4)+5*Math.sin(x*.027+1.3)-(f>420?(x<0?1500:1050)*sstep(420,x<0?2100:2600,f)+60*sstep(500,900,f)*Math.sin(x*.0065):0)};
function groundY(x,z){const d=z-shore(x);let y=d>34?3:d>0?3*Math.pow(d/34,.8):Math.max(-9,d*.085);if(z>112||Math.abs(x)>520){const k=z>112?sstep(112,520,z):0,f=sstep(560,1700,Math.abs(x))*sstep(20,420,d);y+=k*(20+9*Math.sin(x*.009+1)+7*Math.sin(x*.021+z*.013))+f*(120+60*Math.sin(x*.0043+z*.002)+38*Math.sin(z*.0091+x*.003)+16*Math.sin(x*.021)*Math.sin(z*.017))}return y}
const blur=(a,sg,per)=>{/* smooth a list; ends either wrap around or run straight on */const n=a.length;if(sg<.3)return a.slice();const r=Math.ceil(sg*3),w=[];let t=0;for(let i=-r;i<=r;i++){const k=Math.exp(-i*i/(2*sg*sg));w.push(k);t+=k}const o=new Float64Array(n),at=per?i=>a[((i%n)+n)%n]:i=>i<0?2*a[0]-a[Math.min(n-1,-i)]:i>=n?2*a[n-1]-a[Math.max(0,2*n-2-i)]:a[i];for(let i=0;i<n;i++){let s=0;for(let k=-r;k<=r;k++)s+=at(i+k)*w[k+r];o[i]=s/t}return o};
const resamp=(cols,xs,ys,zs,step)=>{/* walk along a curve in even steps, carrying other lists with it */const n=xs.length,L=[0];for(let i=1;i<n;i++)L.push(L[i-1]+Math.hypot(xs[i]-xs[i-1],ys[i]-ys[i-1],zs?zs[i]-zs[i-1]:0));const T=L[n-1],m=Math.max(2,Math.round(T/step)+1),st=T/(m-1),out=[xs,ys,...(zs?[zs]:[]),...cols].map(()=>new Float64Array(m)),src=[xs,ys,...(zs?[zs]:[]),...cols];let k=0;for(let i=0;i<m;i++){const q=Math.min(T,i*st);while(k<n-2&&L[k+1]<q)k++;const f=clamp((q-L[k])/((L[k+1]-L[k])||1));src.forEach((a,c)=>out[c][i]=a[k]+(a[k+1]-a[k])*f)}out.len=T;out.step=st;return out};
/* ---- plans seen from above, closed curves, first point = station heading along +x */
const PLANS={bean:[[-.75,.52],[-.1,.60],[.6,.56],[1.12,.36],[1.18,-.16],[.72,-.52],[.18,-.30],[-.42,-.30],[-.92,-.56],[-1.32,-.18],[-1.22,.34]],
 oval:[[-.8,.40],[0,.42],[.8,.40],[1.28,.0],[.8,-.40],[0,-.42],[-.8,-.40],[-1.28,0]],
 eight:[[-.85,.52],[-.35,.50],[.15,.16],[.6,-.30],[1.1,-.46],[1.42,-.02],[1.1,.46],[.6,.36],[.1,-.10],[-.4,-.46],[-.95,-.50],[-1.36,-.02],[-1.24,.40]],
 clover:[[-.8,.62],[-.1,.66],[.55,.60],[.92,.22],[.62,-.10],[.98,-.44],[.62,-.86],[.10,-.60],[-.32,-.92],[-.80,-.62],[-.52,-.20],[-1.06,-.06],[-1.18,.40]]};
function planOf(P,U){const n=P.length,xs=[],zs=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];for(let k=0;k<24;k++){const t=k/24,t2=t*t,t3=t2*t;const f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3);xs.push(f(0));zs.push(f(1))}}
 let x=xs,z=zs;for(let it=0;it<2;it++){x=[...x,x[0]];z=[...z,z[0]];let L=0;for(let i=1;i<x.length;i++)L+=Math.hypot(x[i]-x[i-1],z[i]-z[i-1]);const k=U/L;x=x.map(v=>v*k);z=z.map(v=>v*k);const r=resamp([],x,z,null,U/900);x=[...blur(r[0].slice(0,-1),it?4:13,true)];z=[...blur(r[1].slice(0,-1),it?4:13,true)]}
 let L=0;const m=x.length;for(let i=0;i<m;i++)L+=Math.hypot(x[(i+1)%m]-x[i],z[(i+1)%m]-z[i]);const k=U/L;x=x.map(v=>v*k);z=z.map(v=>v*k);const zmx=Math.max(...z),xm=(Math.max(...x)+Math.min(...x))/2;return{x:x.map(v=>v-xm),z:z.map(v=>v-zmx+34),n:m,at(u,o){u=((u%U)+U)%U*m/U;const i=Math.floor(u),t=u-i,g=(a,j)=>a[((i+j)%m+m)%m];const c=a=>{const p0=g(a,-1),p1=g(a,0),p2=g(a,1),p3=g(a,2);return[p1+.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0))),.5*(p2-p0+2*t*(2*p0-5*p1+4*p2-p3)+3*t*t*(3*(p1-p2)+p3-p0))]};const X=c(this.x),Z=c(this.z),l=Math.hypot(X[1],Z[1])||1;o[0]=X[0];o[1]=Z[0];o[2]=X[1]/l;o[3]=Z[1]/l;return o}}}
const planCache=new Map(),getPlan=(p)=>{const key=typeof p==='string'?p:JSON.stringify(p);if(!planCache.has(key)){if(planCache.size>12)planCache.clear();planCache.set(key,planOf(typeof p==='string'?PLANS[p]||PLANS.bean:p,UT))}return planCache.get(key)};
/* parts of the drawing that go backwards, widened to the flat bits on either side */
function loopsOf(x,y){const n=x.length,c=new Float64Array(n);for(let i=0;i<n;i++){const a=Math.max(0,i-4),b=Math.min(n-1,i+4),dx=x[b]-x[a],dy=y[b]-y[a];c[i]=dx/(Math.hypot(dx,dy)||1)}const o=[];for(let i=0;i<n;i++)if(c[i]<-.05){let a=i,b=i;while(b<n-1&&c[b+1]<-.05)b++;while(a>0&&c[a-1]<.93)a--;while(b<n-1&&c[b+1]<.93)b++;if(o.length&&a<=o[o.length-1][1])o[o.length-1][1]=b;else o.push([a,b]);i=b}return o}/* a drawing the engineers fixed carries its exact shape in w */
/* the whole journey: drawing -> even points in space with a frame at each one */
function layTrack(D,bankV){const A=D.A||4,P=D.pts.length>1?D.pts:[[0,0],[A,0]];
 let bx=[0],by=[0];for(const p of P){bx.push(clamp(p[0],0,A));by.push(clamp(p[1],0,1))}bx.push(A);by.push(0);
 let r;if(!D.w){r=resamp([],bx,by,null,.006);bx=r[0];by=r[1]}else{bx=D.pts.map(p=>p[0]);by=D.pts.map(p=>p[1])}const nb=bx.length;const lp=loopsOf(bx,by);let w=new Float64Array(nb);for(const[a,b]of lp)for(let i=a;i<=b;i++)w[i]=1;w=blur(w,3);
 let si=0,sn=0;for(let i=1;i<nb;i++){const dx=bx[i]-bx[i-1];si+=dx*w[i];sn+=dx*(1-w[i])}const UD=UT-ST-BR,k=Math.max(20,(UD-si*HM)/Math.max(sn,.2));
 let u=[0,ST*.5,ST],h=[0,0,0],bi=[0,0,0],q=ST;if(D.w)D.w.forEach((p,i)=>{u.push(ST+p[0]);h.push(p[1]);bi.push(i)});else{for(let i=1;i<nb;i++){q+=(bx[i]-bx[i-1])*(w[i]*HM+(1-w[i])*k);u.push(q);h.push(by[i]*HM);bi.push(i)}
 for(let i=0;i<u.length;i++){if(!w[Math.min(nb-1,Math.round(bi[i]))]){h[i]=Math.min(h[i],Math.max(0,(u[i]-ST)*1.0),Math.max(0,(UT-BR-u[i])*1.05))}}}
 u.push(UT-BR,UT-BR*.5,UT);h.push(0,0,0);bi.push(nb-1,nb-1,nb-1);
 r=resamp([bi],u,h,null,1);const sg=4.6+(D.smooth||0);u=blur(r[0],sg);h=blur(r[1],sg).map(v=>Math.max(0,v));bi=r[2];let n=u.length;
 const pl=getPlan(D.plan||'bean'),c4=[0,0,0,0];
 const th=new Float64Array(n);let pv=0;for(let i=0;i<n;i++){const a=Math.max(0,i-1),b=Math.min(n-1,i+1);let t=Math.atan2(h[b]-h[a],u[b]-u[a]);while(t-pv>Math.PI)t-=2*Math.PI;while(t-pv<-Math.PI)t+=2*Math.PI;th[i]=pv=t}
 let off=new Float64Array(n),L=0;for(let i=1;i<n;i++){const c=Math.cos(th[i]),b=clamp((.35-c)/1.35);L+=b*.27;if(b===0)L*=Math.exp(-1/60);off[i]=L}off=blur(off,7);
 const X=new Float64Array(n),Y=new Float64Array(n),Z=new Float64Array(n),lift=new Float64Array(n);
 const put=()=>{for(let i=0;i<n;i++){pl.at(u[i],c4);X[i]=c4[0]-c4[3]*off[i]*-1;Z[i]=c4[1]+c4[2]*off[i]*-1;Y[i]=BASE+h[i]+lift[i]}};put();
 /* where the track would run through itself, lift the later pass over the earlier one */
 for(let it=0;it<4;it++){let hit=0;const add_=new Float64Array(n);for(let i=0;i<n;i+=3)for(let j=i+36;j<n-3;j+=3){const dx=X[i]-X[j],dz=Z[i]-Z[j];if(dx*dx+dz*dz<(j-i<130?6:20)){if(n-j+i<40)continue;const dy=Y[j]-Y[i],nd=6.2;if(Math.abs(dy)<nd){const up=dy>=-1.5?j:i,g=nd-(up===j?dy:-dy)+.3;hit=1;for(let m=-60;m<=60;m++){const q=up+m;if(q>ST&&q<n-BR)add_[q]=Math.max(add_[q],g*Math.exp(-m*m/700))}}}}if(!hit)break;for(let i=0;i<n;i++)lift[i]+=add_[i];const s=blur(lift,3);lift.set(s);put()}
 const seg=[th,bi,u,h];r=resamp(seg,X,Y,Z,DS);n=r[0].length-1;/* the last point is the first one again */
 const sx=blur(r[0].slice(0,n),2.2,true),sy=blur(r[1].slice(0,n),2.2,true),sz=blur(r[2].slice(0,n),2.2,true),ds=r.step,t2=r[3],F=()=>new Float32Array(n*3);const p=F(),T=F(),Uu=F(),S=F(),K=F(),phi=new Float64Array(n);
 for(let i=0;i<n;i++){const a=(i+n-1)%n,b=(i+1)%n,v=[sx[b]-sx[a],sy[b]-sy[a],sz[b]-sz[a]],l=Math.hypot(...v),t=v.map(q=>q/l);const f=Math.hypot(t[0],t[2]);let ex,ez;pl.at(r[5][i],c4);ex=c4[2];ez=c4[3];const cs=Math.cos(t2[i]),sn=Math.sin(t2[i]);let U0=[-sn*ex,cs,-sn*ez];const d=dot(U0,t);U0=norm(sub(U0,mul(t,d)));const S0=cross(t,U0);p.set([sx[i],sy[i],sz[i]],i*3);T.set(t,i*3);Uu.set(U0,i*3);S.set(S0,i*3);const a2=(i+n-3)%n,b2=(i+3)%n,h2=9*ds*ds;K.set([(sx[b2]+sx[a2]-2*sx[i])/h2,(sy[b2]+sy[a2]-2*sy[i])/h2,(sz[b2]+sz[a2]-2*sz[i])/h2],i*3)}
 const TR={n,ds,len:n*ds,p,T,U:Uu,S,K,th:t2,bi:r[4],h:r[6],bx,by,phi,A,loops:lp.length,inv:0,lift:Math.max(...lift)>1};
 {let on=0;for(let i=0;i<n;i++){const g=Uu[i*3+1]<-.25;if(g&&!on)TR.inv++;on=g}}
 return TR}
/* lean the track into its turns, for the speed the train will really have there */
function bankTrack(TR,vel,on){const{n,U,S,K,T}=TR,f=new Float64Array(n);if(on)for(let i=0;i<n;i++){const v=vel[i],j=i*3;let fu=0,fs=0;for(let k=0;k<3;k++){const a=K[j+k]*v*v+(k===1?G0:0);fu+=a*U[j+k];fs+=a*S[j+k]}const s=i*TR.ds,e=clamp((s-ST*.6)/20)*clamp((TR.len-BR*.55-s)/24);f[i]=clamp(Math.atan2(fs,Math.max(fu,6)),-1.35,1.35)*.94*e}const g=blur(f,14,true);
 for(let i=0;i<n;i++){const a=g[i],c=Math.cos(a),s=Math.sin(a),j=i*3;for(let k=0;k<3;k++){const u=U[j+k],q=S[j+k];U[j+k]=u*c+q*s;S[j+k]=q*c-u*s}TR.phi[i]=a}
 /* the path of a rider's chest, 1.15 m above the rails, and how it bends */
 const Q=[0,1,2].map(k=>{const a=new Float64Array(n);for(let i=0;i<n;i++)a[i]=TR.p[i*3+k]+1.15*U[i*3+k];return blur(a,2,true)});const D1=TR.D1=new Float32Array(n*3),D2=TR.D2=new Float32Array(n*3),h=2,H=h*TR.ds;for(let i=0;i<n;i++){const a=(i+n-h)%n,b=(i+h)%n;for(let k=0;k<3;k++){D1[i*3+k]=(Q[k][b]-Q[k][a])/(2*H);D2[i*3+k]=(Q[k][b]+Q[k][a]-2*Q[k][i])/(H*H)}}return TR}
const atS=(TR,A,s,o=[0,0,0])=>{const n=TR.n;let x=s/TR.ds;x=((x%n)+n)%n;const i=Math.floor(x),f=x-i,a=i*3,b=(i+1)%n*3;for(let k=0;k<3;k++)o[k]=A[a+k]+(A[b+k]-A[a+k])*f;return o};
const at1=(TR,A,s)=>{const n=TR.n;let x=s/TR.ds;x=((x%n)+n)%n;const i=Math.floor(x),f=x-i;return A[i]+(A[(i+1)%n]-A[i])*f};
