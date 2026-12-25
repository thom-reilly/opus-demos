'use strict';
/* How things fall and tear. Units: G = c = 1 and the hole's mass is 1, so lengths are in gravitational radii (half the horizon's radius).
   Schwarzschild coordinates, time is the far-away clock. p = dx/d(own time). The equation below is exact for free fall:
   a = -x/r^3 (1 + 3 L^2/r^2), L = |x cross p|. The extra 3L^2/r^2 is what Newton doesn't have; it is why paths loop and why there is no way back inside r = 3. */
const G_=6.6743e-11,C_=2.99792458e8,SUN=1.98847e30,MILE=1609.344;
const rgOf=suns=>G_*suns*SUN/(C_*C_);
function accel(x,p){const r2=dot(x,x),r=Math.sqrt(r2),h=cross(x,p),k=-(1+3*dot(h,h)/r2)/(r2*r);return[x[0]*k,x[1]*k,x[2]*k]}
function energy(x,p){const r=len(x),f=1-2/r,pr=dot(x,p)/r,h=cross(x,p);return Math.sqrt(Math.max(1e-9,pr*pr+f*(1+dot(h,h)/(r*r))))}
/* one step of far-away time dt; returns own time passed */
function drift(x,p,dt){const r=len(x),f=Math.max(1e-7,1-2/r),dT=dt*f/energy(x,p);let a=accel(x,p);for(let i=0;i<3;i++)p[i]+=a[i]*dT*.5;for(let i=0;i<3;i++)x[i]+=p[i]*dT;const q=len(x);if(q<2.0004){const s=2.0004/q;x[0]*=s;x[1]*=s;x[2]*=s}a=accel(x,p);for(let i=0;i<3;i++)p[i]+=a[i]*dT*.5;return dT}
/* v: velocity as someone standing there would measure it, as a fraction of light speed */
function launch(x,v){const r=len(x),rh=mul(x,1/r),vr=dot(v,rh),g=1/Math.sqrt(1-Math.min(.98,dot(v,v))),s=Math.sqrt(1-2/r);return sub(mul(v,g),mul(rh,g*vr*(1-s)))}
function path(x,v,n=900,dt=.4){const X=[...x],P=launch(x,v),o=[[...X]];let end='orbit',turn=0;for(let i=0;i<n;i++){const a=norm(X);drift(X,P,dt/2);drift(X,P,dt/2);turn+=Math.acos(clamp(dot(a,norm(X)),-1,1));o.push([...X]);const r=len(X);if(r<2.03){end='in';break}if(r>70){end='out';break}}return{pts:o,end,turns:turn/(2*Math.PI)}}
/* Where does it come apart? In gravitational radii.
   Big things (planets, stars) are held together by their own gravity: the classic tidal radius R (M/m)^(1/3).
   Small things are held together by what they're made of: they snap where the pull on the near end beats the pull on the far end by "snap" (m/s^2). */
function tearRadius(o,suns){const rg=rgOf(suns);if(o.mass)return o.R*Math.cbrt(suns*SUN/o.mass)/rg;return Math.cbrt(2*o.L*C_*C_/(rg*rg*o.snap))}
/* A thing in flight. Until it lets go, every point keeps x = center + A q (Carter and Luminet's "affine star" model, 1983): A is stretched by the tide and pulled back by the thing's own gravity. */
class Thing{constructor(o,x,v,rt,spin=[0,0,0]){this.o=o;this.X=[...x];this.P=launch(x,v);this.A=[[1,0,0],[0,1,0],[0,0,1]];this.B=this.A.map(a=>cross(spin,a));this.rt=rt;this.spin=spin;this.free=false;this.loose=false;this.age=0;this.own=0;this.stretch=1;this.min=len(x);this.turns=0;this.tr=null;this.out={in:0,away:0,round:1}}
 step(dt){const n=Math.max(1,Math.ceil(dt/.06));for(let s=0;s<n;s++){const h=dt/n;this.age+=h;
   const a0=norm(this.X);if(!this.free)this.tide(h);const dT=drift(this.X,this.P,h);this.own+=dT;this.turns+=Math.acos(clamp(dot(a0,norm(this.X)),-1,1))/(2*Math.PI);const r=len(this.X);this.min=Math.min(this.min,r);
   if(!this.loose&&this.age>14&&r<this.rt*(this.o.ringK||1))this.loose=true;
   if(!this.free&&this.age>14&&(this.o.mass?this.stretch>1.55||r<this.rt*.42:r<this.rt)&&r>2.25)this.release()}
  if(this.tr)this.track(dt)}
 /* the tide: how differently a point at A q is pulled, by finite difference of the exact law */
 tide(h){const r=len(this.X),dT=h*(1-2/r)/energy(this.X,this.P),a=accel(this.X,this.P),e=.01;if(!this.o.mass||r<2.6){for(let c=0;c<3;c++){const d=this.A[c],w=cross(this.spin,d);for(let i=0;i<3;i++)d[i]+=w[i]*dT;const n=norm(d),k=this.o.k||1;for(let i=0;i<3;i++)d[i]=n[i]*k;this.B[c]=cross(this.spin,d)}return}
  const w2=1.9/(this.rt*this.rt*this.rt),w=Math.sqrt(w2),m=Math.max(1,Math.ceil(dT*w*3));this.ref=this.ref||this.A.map(d=>[...d]);for(let c=0;c<3;c++){const R=this.ref[c],u=cross(this.spin,R),cc=cross(this.spin,u);for(let i=0;i<3;i++)R[i]+=u[i]*dT;const nn=norm(R);for(let i=0;i<3;i++)R[i]=nn[i];const A=this.A[c],B=this.B[c],b=accel(add(this.X,mul(A,e)),add(this.P,mul(B,e)));for(let i=0;i<3;i++){B[i]+=((b[i]-a[i])/e-w2*(A[i]-R[i])-.35*w*(B[i]-u[i])+cc[i])*dT;A[i]+=B[i]*dT}}
  this.stretch=Math.max(...this.A.map(len))}
 release(){this.free=true;this.tornAt=len(this.X);const R=rng(7),n=140,s=this.o.size;this.tr=[];for(let i=0;i<n;i++){let q;do q=[R()*2-1,R()*2-1,R()*2-1];while(dot(q,q)>1);q=[q[0]*s[0],q[1]*s[1],q[2]*s[2]];const at=[...this.X],P=[...this.P];for(let c=0;c<3;c++)for(let k=0;k<3;k++){at[k]+=this.A[c][k]*q[c];P[k]+=this.B[c][k]*q[c]}this.tr.push({x:at,p:P,s:0,m:1/n})}}
 track(dt){let a=0,b=0;const n=Math.max(1,Math.ceil(dt/.1));for(const t of this.tr){if(t.s===0){for(let i=0;i<n;i++)drift(t.x,t.p,dt/n);const r=len(t.x);if(r<2.06)t.s=1;else if(r>36&&dot(t.x,t.p)>0&&energy(t.x,t.p)>1)t.s=2}if(t.s===1)a++;if(t.s===2)b++}const N=this.tr.length;this.out={in:a/N,away:b/N,round:1-(a+b)/N}}
 /* furthest apart two bits have come, against how they started */
 spread(){if(!this.tr)return this.stretch;let m=0;const c=this.tr[0].x;for(const t of this.tr)m=Math.max(m,len(sub(t.x,c)));return m/(this.o.size[0]*1.2)}
}
/* The glowing disk is a ring of gas that slowly loses its spin and slides in (the textbook thin disk equation, with the sliding sped up). */
class Disk{constructor(){this.n=72;this.r0=6;this.dr=.3;this.S=new Float32Array(this.n);this.base=.55;this.eat=0;for(let i=0;i<this.n;i++)this.S[i]=this.rest(this.r(i))}
 r(i){return this.r0+(i+.5)*this.dr}rest(r){return this.base*sstep(5.9,7.4,r)*(1-sstep(11,19,r))}
 feed(r,m){const i=Math.floor((r-this.r0)/this.dr);if(i<0||i>=this.n)return;const k=m/(this.r(i)*this.dr);for(let j=-2;j<3;j++)if(i+j>=0&&i+j<this.n)this.S[i+j]+=k*.2}
 step(dt){const n=this.n,S=this.S,nu=.022;let left=dt;while(left>0){const h=Math.min(left,.5);left-=h;const g=this._g||(this._g=new Float32Array(n+1)),q=i=>S[i]*Math.sqrt(this.r(i));for(let i=1;i<n;i++)g[i]=Math.sqrt((this.r(i)+this.r(i-1))/2)*(q(i)-q(i-1))/this.dr;g[0]=Math.sqrt(this.r0)*q(0)/this.dr*2;g[n]=0;this.eat+=(3*nu*g[0]-this.eat)*Math.min(1,h/9);for(let i=0;i<n;i++){S[i]+=h*3*nu*(g[i+1]-g[i])/(this.r(i)*this.dr);S[i]+=(this.rest(this.r(i))-S[i])*h*(S[i]<this.rest(this.r(i))?.03:.0016);if(!(S[i]>0))S[i]=0}}}
 level(){let s=0;for(let i=0;i<this.n;i++)s+=this.S[i]*this.r(i)*this.dr;return s}}
