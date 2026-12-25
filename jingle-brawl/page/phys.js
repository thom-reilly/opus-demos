'use strict';
/* A small rigid-body engine: boxes and balls that stack, slide, topple and fall asleep.
   Contacts are found once per step, then solved over a few tiny sub-steps with soft push-apart,
   which is what keeps a tall stack from jittering. */
const BOX=0,BALL=1;
function World(){
 const G=-15,SUB=2,DT=1/120,MARGIN=.03,bodies=[],W={bodies,time:0,hits:[],steps:0};let man=new Map(),nid=1;
 function add(o){const b={id:nid++,kind:o.kind||BOX,x:o.x||0,y:o.y||0,z:o.z||0,qx:0,qy:0,qz:0,qw:1,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,hx:o.hx||.5,hy:o.hy||.5,hz:o.hz||.5,r:o.r||0,im:0,i0:0,i1:0,i2:0,I:new Float64Array(6),R:new Float64Array(9),fr:o.fr??.55,re:o.re??.05,dx:0,dy:0,dz:0,tx:0,ty:0,tz:0,ax:0,ay:0,az:0,bx:0,by:0,bz:0,asleep:!!o.asleep,still:0,move:!!o.move,ld:o.ld??.02,ad:o.ad??.35,g:o.g??1,ghost:!!o.ghost,m:0,px:0,py:0,pz:0,ox:0,oy:0,oz:0,ow:1,uf:null,dead:false,tag:o.tag||null,down:false};
  if(o.yaw)turn(b,0,Math.sin(o.yaw/2),0,Math.cos(o.yaw/2));if(o.q)turn(b,...o.q);
  if(o.mass){b.m=o.mass;b.im=1/o.mass;if(b.kind===BALL){const i=1/(.4*o.mass*b.r*b.r);b.i0=b.i1=b.i2=i}else{const k=o.mass/3;b.i0=1/(k*(b.hy*b.hy+b.hz*b.hz));b.i1=1/(k*(b.hx*b.hx+b.hz*b.hz));b.i2=1/(k*(b.hx*b.hx+b.hy*b.hy))}}
  frame(b);save(b);bodies.push(b);return b}
 const turn=(b,x,y,z,w)=>{b.qx=x;b.qy=y;b.qz=z;b.qw=w},save=b=>{b.px=b.x;b.py=b.y;b.pz=b.z;b.ox=b.qx;b.oy=b.qy;b.oz=b.qz;b.ow=b.qw};
 /* rotation matrix, world inertia, bounds */
 function frame(b){const x=b.qx,y=b.qy,z=b.qz,w=b.qw,R=b.R;R[0]=1-2*(y*y+z*z);R[1]=2*(x*y-w*z);R[2]=2*(x*z+w*y);R[3]=2*(x*y+w*z);R[4]=1-2*(x*x+z*z);R[5]=2*(y*z-w*x);R[6]=2*(x*z-w*y);R[7]=2*(y*z+w*x);R[8]=1-2*(x*x+y*y);
  const I=b.I;if(b.im){const a=b.i0,c=b.i1,d=b.i2;I[0]=R[0]*R[0]*a+R[1]*R[1]*c+R[2]*R[2]*d;I[1]=R[0]*R[3]*a+R[1]*R[4]*c+R[2]*R[5]*d;I[2]=R[0]*R[6]*a+R[1]*R[7]*c+R[2]*R[8]*d;I[3]=R[3]*R[3]*a+R[4]*R[4]*c+R[5]*R[5]*d;I[4]=R[3]*R[6]*a+R[4]*R[7]*c+R[5]*R[8]*d;I[5]=R[6]*R[6]*a+R[7]*R[7]*c+R[8]*R[8]*d}
  if(b.kind===BALL)b.ax=b.ay=b.az=b.r;else{b.ax=Math.abs(R[0])*b.hx+Math.abs(R[1])*b.hy+Math.abs(R[2])*b.hz;b.ay=Math.abs(R[3])*b.hx+Math.abs(R[4])*b.hy+Math.abs(R[5])*b.hz;b.az=Math.abs(R[6])*b.hx+Math.abs(R[7])*b.hy+Math.abs(R[8])*b.hz}}
 const wake=b=>{if(b.im){b.asleep=false;b.still=0}};
 /* contact finding: each routine fills P with points and N with the direction from a to b */
 const N=[0,0,0],P=[];for(let i=0;i<16;i++)P.push({x:0,y:0,z:0,s:0});let np=0;
 const pt=(x,y,z,s)=>{if(np<16){const p=P[np++];p.x=x;p.y=y;p.z=z;p.s=s}};
 function ballBall(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||1e-6,s=d-a.r-b.r;if(s>MARGIN)return;N[0]=dx/d;N[1]=dy/d;N[2]=dz/d;const k=a.r+s/2;pt(a.x+N[0]*k,a.y+N[1]*k,a.z+N[2]*k,s)}
 function boxBall(a,b){const R=a.R,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;let u=dx*R[0]+dy*R[3]+dz*R[6],v=dx*R[1]+dy*R[4]+dz*R[7],w=dx*R[2]+dy*R[5]+dz*R[8];const cu=Math.max(-a.hx,Math.min(a.hx,u)),cv=Math.max(-a.hy,Math.min(a.hy,v)),cw=Math.max(-a.hz,Math.min(a.hz,w));let nu=u-cu,nv=v-cv,nw=w-cw,d=Math.hypot(nu,nv,nw),s;
  if(d>1e-7){s=d-b.r;if(s>MARGIN)return;nu/=d;nv/=d;nw/=d}else{const eu=a.hx-Math.abs(u),ev=a.hy-Math.abs(v),ew=a.hz-Math.abs(w);nu=nv=nw=0;if(eu<ev&&eu<ew){nu=u<0?-1:1;s=-eu-b.r}else if(ev<ew){nv=v<0?-1:1;s=-ev-b.r}else{nw=w<0?-1:1;s=-ew-b.r}}
  N[0]=R[0]*nu+R[1]*nv+R[2]*nw;N[1]=R[3]*nu+R[4]*nv+R[5]*nw;N[2]=R[6]*nu+R[7]*nv+R[8]*nw;const k=b.r+s/2;pt(b.x-N[0]*k,b.y-N[1]*k,b.z-N[2]*k,s)}
 const HA=[0,0,0],HB=[0,0,0],C=new Float64Array(9),Q=new Float64Array(9),TA=[0,0,0],TB=[0,0,0];let poly=[],pol2=[];for(let i=0;i<12;i++){poly.push([0,0,0]);pol2.push([0,0,0])}
 function boxBox(a,b){const A=a.R,B=b.R,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;HA[0]=a.hx;HA[1]=a.hy;HA[2]=a.hz;HB[0]=b.hx;HB[1]=b.hy;HB[2]=b.hz;
  for(let i=0;i<3;i++){TA[i]=dx*A[i]+dy*A[3+i]+dz*A[6+i];TB[i]=dx*B[i]+dy*B[3+i]+dz*B[6+i];for(let j=0;j<3;j++){const c=A[i]*B[j]+A[3+i]*B[3+j]+A[6+i]*B[6+j];C[i*3+j]=c;Q[i*3+j]=Math.abs(c)+1e-9}}
  let best=-1e9,ax=-1;
  for(let i=0;i<3;i++){const s=Math.abs(TA[i])-HA[i]-HB[0]*Q[i*3]-HB[1]*Q[i*3+1]-HB[2]*Q[i*3+2];if(s>MARGIN)return;if(s>best){best=s;ax=i}}
  for(let i=0;i<3;i++){const s=Math.abs(TB[i])-HB[i]-HA[0]*Q[i]-HA[1]*Q[3+i]-HA[2]*Q[6+i];if(s>MARGIN)return;if(s>best+.002){best=s;ax=3+i}}
  let eb=-1e9,ei=0,ej=0,enx=0,eny=0,enz=0;
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){const u=(i+1)%3,v=(i+2)%3,p=(j+1)%3,q=(j+2)%3,l2=1-C[i*3+j]*C[i*3+j];if(l2<1e-3)continue;const l=1/Math.sqrt(l2),t=TA[v]*C[u*3+j]-TA[u]*C[v*3+j],s=(Math.abs(t)-HA[u]*Q[v*3+j]-HA[v]*Q[u*3+j]-HB[p]*Q[i*3+q]-HB[q]*Q[i*3+p])*l;if(s>MARGIN)return;if(s>eb){eb=s;ei=i;ej=j;const sg=t<0?-l:l;/* axis = Ai x Bj, in world space */enx=(A[3+i]*B[6+j]-A[6+i]*B[3+j])*sg;eny=(A[6+i]*B[j]-A[i]*B[6+j])*sg;enz=(A[i]*B[3+j]-A[3+i]*B[j])*sg}}
  if(eb>best+.02){/* edge against edge */if(enx*dx+eny*dy+enz*dz<0){enx=-enx;eny=-eny;enz=-enz}N[0]=enx;N[1]=eny;N[2]=enz;let ax0=a.x,ay0=a.y,az0=a.z,bx0=b.x,by0=b.y,bz0=b.z;for(let k=0;k<3;k++){if(k!==ei){const s=(A[k]*enx+A[3+k]*eny+A[6+k]*enz)>0?HA[k]:-HA[k];ax0+=A[k]*s;ay0+=A[3+k]*s;az0+=A[6+k]*s}if(k!==ej){const s=(B[k]*enx+B[3+k]*eny+B[6+k]*enz)>0?-HB[k]:HB[k];bx0+=B[k]*s;by0+=B[3+k]*s;bz0+=B[6+k]*s}}
   const ux=A[ei],uy=A[3+ei],uz=A[6+ei],vx=B[ej],vy=B[3+ej],vz=B[6+ej],wx=bx0-ax0,wy=by0-ay0,wz=bz0-az0,uv=ux*vx+uy*vy+uz*vz,q1=ux*wx+uy*wy+uz*wz,q2=vx*wx+vy*wy+vz*wz,D=1-uv*uv,al=(q1-uv*q2)/D,be=(uv*q1-q2)/D;pt((ax0+ux*al+bx0+vx*be)/2,(ay0+uy*al+by0+vy*be)/2,(az0+uz*al+bz0+vz*be)/2,eb);return}
  /* face: clip the other box's nearest face against this one */
  const fa=ax<3,r=fa?a:b,o=fa?b:a,Rr=r.R,Ro=o.R,Hr=fa?HA:HB,Ho=fa?HB:HA,i0=ax%3,i1=(i0+1)%3,i2=(i0+2)%3,ox=o.x-r.x,oy=o.y-r.y,oz=o.z-r.z;let sg=(ox*Rr[i0]+oy*Rr[3+i0]+oz*Rr[6+i0])<0?-1:1;const nx=Rr[i0]*sg,ny=Rr[3+i0]*sg,nz=Rr[6+i0]*sg;
  let m=0,md=1e9,ms=1;for(let k=0;k<3;k++){const d=Ro[k]*nx+Ro[3+k]*ny+Ro[6+k]*nz;if(-Math.abs(d)<md){md=-Math.abs(d);m=k;ms=d>0?-1:1}}
  const m1=(m+1)%3,m2=(m+2)%3,cx=ox+Ro[m]*ms*Ho[m],cy=oy+Ro[3+m]*ms*Ho[m],cz=oz+Ro[6+m]*ms*Ho[m];
  let n=4;for(let k=0;k<4;k++){const s1=(k===0||k===3)?-1:1,s2=k<2?-1:1,x=cx+Ro[m1]*s1*Ho[m1]+Ro[m2]*s2*Ho[m2],y=cy+Ro[3+m1]*s1*Ho[m1]+Ro[3+m2]*s2*Ho[m2],z=cz+Ro[6+m1]*s1*Ho[m1]+Ro[6+m2]*s2*Ho[m2],p=poly[k];p[0]=x*Rr[i1]+y*Rr[3+i1]+z*Rr[6+i1];p[1]=x*Rr[i2]+y*Rr[3+i2]+z*Rr[6+i2];p[2]=x*nx+y*ny+z*nz}
  for(let e=0;e<4;e++){const c=e>>1,s=e&1?-1:1,h=c?Hr[i2]:Hr[i1];let k=0;for(let i=0;i<n;i++){const p=poly[i],q=poly[(i+1)%n],dp=p[c]*s-h,dq=q[c]*s-h;if(dp<=0&&k<12){const t=pol2[k++];t[0]=p[0];t[1]=p[1];t[2]=p[2]}if(dp*dq<0&&k<12){const f=dp/(dp-dq),t=pol2[k++];t[0]=p[0]+(q[0]-p[0])*f;t[1]=p[1]+(q[1]-p[1])*f;t[2]=p[2]+(q[2]-p[2])*f}}const sw=poly;poly=pol2;pol2=sw;n=k;if(!n)return}
  const h0=Hr[i0];let k=0;for(let i=0;i<n;i++){if(poly[i][2]-h0<=MARGIN){const sw=poly[k];poly[k]=poly[i];poly[i]=sw;k++}}n=k;if(!n)return;
  const keep=[0,1,2,3];let nk=Math.min(4,n);if(n>4){let i=0;for(let j=1;j<n;j++)if(poly[j][2]<poly[i][2]-1e-4)i=j;keep[0]=i;let bd=-1;for(let j=0;j<n;j++){const d=(poly[j][0]-poly[i][0])**2+(poly[j][1]-poly[i][1])**2;if(d>bd){bd=d;keep[1]=j}}const p=poly[keep[0]],q=poly[keep[1]];let mx=-1e-9,mn=1e-9;keep[2]=keep[3]=-1;for(let j=0;j<n;j++){const c=(q[0]-p[0])*(poly[j][1]-p[1])-(q[1]-p[1])*(poly[j][0]-p[0]);if(c>mx){mx=c;keep[2]=j}if(c<mn){mn=c;keep[3]=j}}}
  for(let j=0;j<nk;j++){if(keep[j]<0)continue;const p=poly[keep[j]],s=p[2]-h0,d=p[2]-s/2;pt(r.x+Rr[i1]*p[0]+Rr[i2]*p[1]+nx*d,r.y+Rr[3+i1]*p[0]+Rr[3+i2]*p[1]+ny*d,r.z+Rr[6+i1]*p[0]+Rr[6+i2]*p[1]+nz*d,s)}
  if(fa){N[0]=nx;N[1]=ny;N[2]=nz}else{N[0]=-nx;N[1]=-ny;N[2]=-nz}}
 /* the ice: y = 0 */
 const ICE=add({hx:500,hy:.5,hz:500,y:-.5,fr:.5});ICE.ice=true;
 function iceTouch(b){N[0]=0;N[1]=1;N[2]=0;if(b.kind===BALL){const s=b.y-b.r;if(s<=MARGIN)pt(b.x,s/2,b.z,s);return}const R=b.R;let c=0;for(let i=0;i<8;i++){const u=i&1?b.hx:-b.hx,v=i&2?b.hy:-b.hy,w=i&4?b.hz:-b.hz,y=b.y+R[3]*u+R[4]*v+R[5]*w;if(y<=MARGIN&&c<4){c++;pt(b.x+R[0]*u+R[1]*v+R[2]*w,y/2,b.z+R[6]*u+R[7]*v+R[8]*w,y)}}}
 function pair(a,b,live){np=0;if(a===ICE)iceTouch(b);else if(a.kind===BALL)b.kind===BALL?ballBall(a,b):(boxBall(b,a),N[0]=-N[0],N[1]=-N[1],N[2]=-N[2]);else b.kind===BALL?boxBall(a,b):boxBox(a,b);
  const key=a.id*65536+b.id;if(!np)return;let m=man.get(key),fresh=!m;if(fresh)m={a,b,n:0,nx:0,ny:0,nz:0,ux:0,uy:0,uz:0,wx:0,wy:0,wz:0,fr:Math.sqrt(a.fr*b.fr),re:Math.max(a.re,b.re),p:[0,1,2,3].map(()=>({x:0,y:0,z:0,s:0,ax:0,ay:0,az:0,bx:0,by:0,bz:0,jn:0,ju:0,jw:0,mn:0,mu:0,mw:0,v0:0,mx:0,lx:0,ly:0,lz:0}))};live.set(key,m);
  const old=[];for(let i=0;i<m.n;i++){const p=m.p[i];old.push(p.lx,p.ly,p.lz,p.jn,p.ju,p.jw)}
  const nx=m.nx=N[0],ny=m.ny=N[1],nz=m.nz=N[2];let ux,uy,uz;if(Math.abs(nx)>.7){const l=1/Math.hypot(nx,ny);ux=-ny*l;uy=nx*l;uz=0}else{const l=1/Math.hypot(ny,nz);ux=0;uy=-nz*l;uz=ny*l}m.ux=ux;m.uy=uy;m.uz=uz;m.wx=ny*uz-nz*uy;m.wy=nz*ux-nx*uz;m.wz=nx*uy-ny*ux;
  m.n=Math.min(4,np);const im=a.im+b.im;for(let i=0;i<m.n;i++){const s=P[i],p=m.p[i];p.s=s.s;p.ax=s.x-a.x;p.ay=s.y-a.y;p.az=s.z-a.z;p.bx=s.x-b.x;p.by=s.y-b.y;p.bz=s.z-b.z;const R=b.R;p.lx=p.bx*R[0]+p.by*R[3]+p.bz*R[6];p.ly=p.bx*R[1]+p.by*R[4]+p.bz*R[7];p.lz=p.bx*R[2]+p.by*R[5]+p.bz*R[8];p.jn=p.ju=p.jw=0;let bd=.01;for(let j=0;j<old.length;j+=6){const d=(old[j]-p.lx)**2+(old[j+1]-p.ly)**2+(old[j+2]-p.lz)**2;if(d<bd){bd=d;p.jn=old[j+3];p.ju=old[j+4];p.jw=old[j+5]}}
   p.mn=1/(im+ang(a,p.ax,p.ay,p.az,nx,ny,nz)+ang(b,p.bx,p.by,p.bz,nx,ny,nz));p.mu=1/(im+ang(a,p.ax,p.ay,p.az,ux,uy,uz)+ang(b,p.bx,p.by,p.bz,ux,uy,uz));p.mw=1/(im+ang(a,p.ax,p.ay,p.az,m.wx,m.wy,m.wz)+ang(b,p.bx,p.by,p.bz,m.wx,m.wy,m.wz));
   p.v0=rel(a,b,p,nx,ny,nz);p.mx=0}
  if(fresh&&(a.im||b.im)){let v=0,q=m.p[0];for(let i=0;i<m.n;i++)if(-m.p[i].v0>v){v=-m.p[i].v0;q=m.p[i]}if(v>.6)W.hits.push({a,b,v,x:q.ax+a.x,y:q.ay+a.y,z:q.az+a.z,e:v*v*.5/(im||1)})}}
 const ang=(b,x,y,z,nx,ny,nz)=>{if(!b.im)return 0;const I=b.I,a=y*nz-z*ny,c=z*nx-x*nz,d=x*ny-y*nx;return a*(I[0]*a+I[1]*c+I[2]*d)+c*(I[1]*a+I[3]*c+I[4]*d)+d*(I[2]*a+I[4]*c+I[5]*d)};
 const rel=(a,b,p,nx,ny,nz)=>(b.vx+b.wy*p.bz-b.wz*p.by-a.vx-a.wy*p.az+a.wz*p.ay)*nx+(b.vy+b.wz*p.bx-b.wx*p.bz-a.vy-a.wz*p.ax+a.wx*p.az)*ny+(b.vz+b.wx*p.by-b.wy*p.bx-a.vz-a.wx*p.ay+a.wy*p.ax)*nz;
 const push=(b,x,y,z,jx,jy,jz)=>{if(!b.im)return;b.vx+=jx*b.im;b.vy+=jy*b.im;b.vz+=jz*b.im;const I=b.I,a=y*jz-z*jy,c=z*jx-x*jz,d=x*jy-y*jx;b.wx+=I[0]*a+I[1]*c+I[2]*d;b.wy+=I[1]*a+I[3]*c+I[4]*d;b.wz+=I[2]*a+I[4]*c+I[5]*d};
 const find=b=>{while(b.uf!==b){b.uf=b.uf.uf;b=b.uf}return b};
 function step(){W.time+=DT;W.steps++;const h=DT/SUB,ih=1/h;const live=new Map(),B=bodies,n=B.length;for(let i=0;i<n;i++)save(B[i]);
  for(let i=1;i<n;i++){const a=B[i];for(let j=i+1;j<n;j++){const b=B[j];if((a.asleep||!a.im&&!a.move)&&(b.asleep||!b.im&&!b.move)){continue}if(!a.im&&!b.im)continue;if(Math.abs(a.x-b.x)>a.ax+b.ax+MARGIN||Math.abs(a.y-b.y)>a.ay+b.ay+MARGIN||Math.abs(a.z-b.z)>a.az+b.az+MARGIN)continue;if(a.ghost||b.ghost){if(W.skip&&W.skip(a,b))continue}pair(a,b,live)}if(a.im&&!a.asleep&&a.y-a.ay<MARGIN)pair(ICE,a,live)}
  /* contacts between sleepers are kept as they were */
  for(const[k,m]of man)if(!live.has(k)&&!m.a.dead&&!m.b.dead&&(m.a.asleep||!m.a.im)&&(m.b.asleep||!m.b.im)&&(m.a.asleep||m.b.asleep))live.set(k,m);man=live;
  const ms=[];for(const m of man.values()){const a=m.a,b=m.b,sa=a.asleep,sb=b.asleep;if(sa&&!sb&&b.im){wake(a)}else if(sb&&!sa&&(a.im||a.move&&Math.abs(a.wy)+Math.abs(a.vx)+Math.abs(a.vy)>1e-3))wake(b);if(!((a.asleep||!a.im)&&(b.asleep||!b.im)))ms.push(m)}
  const hz=Math.min(60,.25*ih),om=2*Math.PI*hz,ze=5,a1=2*ze+h*om,a2=h*om*a1,a3=1/(1+a2),bk=om/a1,mk=a2*a3,ik=a3;
  for(let i=1;i<n;i++){const b=B[i];b.dx=b.dy=b.dz=b.tx=b.ty=b.tz=0}
  for(let s=0;s<SUB;s++){
   for(let i=1;i<n;i++){const b=B[i];if(!b.im||b.asleep)continue;b.vy+=G*b.g*h;const l=1/(1+b.ld*h),k=1/(1+b.ad*h);b.vx*=l;b.vy*=l;b.vz*=l;b.wx*=k;b.wy*=k;b.wz*=k}
   for(const m of ms)for(let i=0;i<m.n;i++){const p=m.p[i],jx=m.nx*p.jn+m.ux*p.ju+m.wx*p.jw,jy=m.ny*p.jn+m.uy*p.ju+m.wy*p.jw,jz=m.nz*p.jn+m.uz*p.ju+m.wz*p.jw;push(m.a,p.ax,p.ay,p.az,-jx,-jy,-jz);push(m.b,p.bx,p.by,p.bz,jx,jy,jz)}
   solve(ms,true,ih,bk,mk,ik);
   for(let i=1;i<n;i++){const b=B[i];if(b.asleep||!b.im&&!b.move)continue;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;b.dx+=b.vx*h;b.dy+=b.vy*h;b.dz+=b.vz*h;b.tx+=b.wx*h;b.ty+=b.wy*h;b.tz+=b.wz*h;const hh=h*.5,x=b.qx,y=b.qy,z=b.qz,w=b.qw,nx=x+hh*(b.wx*w+b.wy*z-b.wz*y),ny=y+hh*(b.wy*w+b.wz*x-b.wx*z),nz=z+hh*(b.wz*w+b.wx*y-b.wy*x),nw=w-hh*(b.wx*x+b.wy*y+b.wz*z),l=1/Math.sqrt(nx*nx+ny*ny+nz*nz+nw*nw);b.qx=nx*l;b.qy=ny*l;b.qz=nz*l;b.qw=nw*l}
   solve(ms,false,ih,0,1,0)}
  for(const m of ms)if(m.re>.02)for(let i=0;i<m.n;i++){const p=m.p[i];if(p.v0>-1.2||p.mx<=0)continue;const v=rel(m.a,m.b,p,m.nx,m.ny,m.nz);let j=-p.mn*(v+m.re*p.v0);const o=p.jn;p.jn=Math.max(0,o+j);j=p.jn-o;push(m.a,p.ax,p.ay,p.az,-j*m.nx,-j*m.ny,-j*m.nz);push(m.b,p.bx,p.by,p.bz,j*m.nx,j*m.ny,j*m.nz)}
  /* sleep whole groups at once, never one body out of a leaning pile */
  for(let i=1;i<n;i++){const b=B[i];b.uf=b;if(!b.asleep||b.move)frame(b)}
  for(const m of ms)if(m.a.im&&m.b.im){const x=find(m.a),y=find(m.b);if(x!==y)x.uf=y}
  for(let i=1;i<n;i++){const b=B[i];if(!b.im||b.asleep)continue;const v=b.vx*b.vx+b.vy*b.vy+b.vz*b.vz,w=b.wx*b.wx+b.wy*b.wy+b.wz*b.wz;b.still=v<.006&&w<.012?b.still+DT:0;const r=find(b);r.sl=i&&r.slT===W.steps?Math.min(r.sl,b.still):b.still;r.slT=W.steps}
  for(let i=1;i<n;i++){const b=B[i];if(!b.im||b.asleep)continue;if(find(b).sl>.35){b.asleep=true;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0}}
  for(let i=B.length-1;i>0;i--)if(B[i].dead)B.splice(i,1)}
 function solve(ms,bias,ih,bk,mk,ik){for(const m of ms){const a=m.a,b=m.b,fr=m.fr;
   for(let i=0;i<m.n;i++){const p=m.p[i],v=rel(a,b,p,m.nx,m.ny,m.nz);const s=p.s+(b.dx-a.dx+b.ty*p.bz-b.tz*p.by-a.ty*p.az+a.tz*p.ay)*m.nx+(b.dy-a.dy+b.tz*p.bx-b.tx*p.bz-a.tz*p.ax+a.tx*p.az)*m.ny+(b.dz-a.dz+b.tx*p.by-b.ty*p.bx-a.tx*p.ay+a.ty*p.ax)*m.nz;let bi=0,mc=1,ic=0;if(s>0)bi=s*ih;else if(bias){bi=Math.max(bk*(s+.004<0?s+.004:0),-3);mc=mk;ic=ik}
    let j=-p.mn*mc*(v+bi)-ic*p.jn;const o=p.jn;p.jn=o+j>0?o+j:0;if(p.jn>p.mx)p.mx=p.jn;j=p.jn-o;push(a,p.ax,p.ay,p.az,-j*m.nx,-j*m.ny,-j*m.nz);push(b,p.bx,p.by,p.bz,j*m.nx,j*m.ny,j*m.nz)}
   for(let i=0;i<m.n;i++){const p=m.p[i];let ju=p.ju-p.mu*rel(a,b,p,m.ux,m.uy,m.uz),jw=p.jw-p.mw*rel(a,b,p,m.wx,m.wy,m.wz);const l=Math.hypot(ju,jw),mx=fr*p.jn;if(l>mx){const k=mx/l;ju*=k;jw*=k}const du=ju-p.ju,dw=jw-p.jw;p.ju=ju;p.jw=jw;const jx=m.ux*du+m.wx*dw,jy=m.uy*du+m.wy*dw,jz=m.uz*du+m.wz*dw;push(a,p.ax,p.ay,p.az,-jx,-jy,-jz);push(b,p.bx,p.by,p.bz,jx,jy,jz)}}}
 /* a bang: pushes everything near it away, with a bit of lift and spin */
 function blast(x,y,z,rad,v,lift=.35,skip){for(const b of bodies){if(!b.im||b===skip)continue;const dx=b.x-x,dy=b.y-y,dz=b.z-z,d=Math.hypot(dx,dy,dz);if(d>rad)continue;wake(b);const k=v*(1-d/rad*.75)/Math.sqrt(1+b.m*.25),l=1/(d||.01);b.vx+=dx*l*k;b.vy+=(dy*l+lift)*k;b.vz+=dz*l*k;b.wx+=dz*l*k*.7;b.wz-=dx*l*k*.7}}
 const touching=b=>{const o=[];for(const m of man.values()){if(m.a===b)o.push(m.b);else if(m.b===b)o.push(m.a)}return o};
 return Object.assign(W,{add,step,wake,blast,touching,frame,ICE,DT,get contacts(){return man.size},kill(b){b.dead=true;for(const m of man.values())if(m.a===b)wake(m.b);else if(m.b===b)wake(m.a)},clear(){bodies.length=1;man=new Map()}})}
if(typeof module!=='undefined')module.exports={World,BOX,BALL};
