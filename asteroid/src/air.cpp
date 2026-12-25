// Air, fire and dust after an asteroid. Freestanding C++ -> WebAssembly. SI units.
// The gas is solved as the full compressible flow equations (mass, momentum, energy) in a slice of a round world: r = distance
// from ground zero, z = height. MUSCL-Hancock with HLLC fluxes, one direction at a time. Gravity and a thinning atmosphere are in,
// so the blast wave, its echo off the ground, the rising fireball and the mushroom all come out by themselves.
#define X(n) __attribute__((export_name(#n))) extern "C"
typedef float f;static inline f sq(f x){return __builtin_sqrtf(x);}static inline f ab(f x){return __builtin_fabsf(x);}static inline f mn(f a,f b){return a<b?a:b;}static inline f mx(f a,f b){return a>b?a:b;}static inline f cl(f x,f a,f b){return mn(mx(x,a),b);}
extern "C" void*memset(void*d,int c,unsigned long n){char*p=(char*)d;while(n--)*p++=c;return d;}
extern "C" void*memcpy(void*d,const void*s,unsigned long n){char*p=(char*)d;const char*q=(const char*)s;while(n--)*p++=*q++;return d;}
static f ex(f x){if(x<-80)return 0;if(x>80)x=80;f k=__builtin_floorf(x*1.4426950f+.5f);f r=x-k*.69314718f;f s=1+r*(1+r*(.5f+r*(.1666667f+r*(.0416667f+r*(.0083333f+r*.0013889f)))));union{int i;f v;}u;u.i=((int)k+127)<<23;return s*u.v;}
static f lg(f x){union{f v;int i;}u;u.v=x;int e=((u.i>>23)&255)-127;u.i=(u.i&0x7fffff)|0x3f800000;f m=u.v;if(m>1.41421f){m*=.5f;e++;}f y=(m-1)/(m+1),y2=y*y;return e*.69314718f+2*y*(1+y2*(.33333f+y2*(.2f+y2*.142857f)));}
static inline f pw(f a,f b){return a<=0?0:ex(b*lg(a));}
static unsigned sd=7;static f rnd(){sd=sd*1664525u+1013904223u;return(sd>>8)/16777216.f;}

const int NM=208,G=2,S=((NM+2*G+3)&~3),T=S*(NM+2*G);enum{R_,U_,W_,E_,D_,P_,Q_,NV};
alignas(16) static f q[NV][T],p[T],L[NV][T],Rr[NV][T],F[NV][T],Fp[T],gm[T],tmp[T],tdu[T],tdw[T];
static f rf[S+1],rc[S],dr[S],zf[S+1],zc[S],dz[S],pr[S],rr[S],prf[S+1],rrf[S+1];
static int N=NM;static f in_[64],time_=0,g0=9.81f,P0=101325,Rho0=1.225f,H=8430,taud=20,rfb=500,dustk=1,floorR=1e-5f;
#define I(i,j) ((j)*S+(i))
static inline f gam(f e){f x=e*(1/2.4e6f);return 1.19f+.21f/(1+x*x);}
/* ground records: when the front arrives, how hard, and how fast loose things end up moving */
const int KC=4;static f arr[S],peak[S],vch[KC][S],umax[S],pos[S],heat[S];static const f BAL[KC]={150,600,1800,5000};
/* rock thrown out of the crater */
const int NP=9000;static f px[NP],pz[NP],pu[NP],pw_[NP],pt[NP],pm[NP],pb[NP];static int np=0;static f ej[T];
alignas(16) static unsigned char out[NM*NM*8];static f stat[16];
X(inp)f*inp(){return in_;}X(outp)unsigned char*outp(){return out;}X(statp)f*statp(){return stat;}
X(rec)f*rec(int k){return k==0?arr+G:k==1?peak+G:k==2?umax+G:k==3?pos+G:k==4?rc+G:k==5?zc+G:k==6?heat+G:vch[k-10]+G;}
static f gx(f s,f h,f a,f n0){return s<n0?s*h:h*(n0+(ex(a*(s-n0))-1)/a);}
/* in: h, a, n0, n, zb, energy in air (J), start radius, extra mass, down speed, taud, rfb, dust, [ejecta: n, crater radius, v cap, speed scale] */
static int flip,tick;X(init)void init(){f h=in_[0],a=in_[1],n0=in_[2];N=(int)in_[3];f zb=in_[4],E0=in_[5],R0=in_[6],M0=in_[7],vd=in_[8];taud=in_[9];rfb=in_[10];dustk=in_[11];floorR=in_[17];time_=0;sd=7;tick=0;flip=0;
 for(int i=0;i<=N+2*G;i++){f s=i-G;rf[i]=s<0?-gx(-s,h,a,n0):gx(s,h,a,n0);zf[i]=rf[i];}
 for(int i=0;i<N+2*G;i++){rc[i]=zc[i]=.5f*(rf[i]+rf[i+1]);dr[i]=dz[i]=rf[i+1]-rf[i];}
 for(int j=0;j<=N+2*G;j++){f z=mx(zf[j],0),k=mx(ex(-z/H),floorR);prf[j]=P0*k;rrf[j]=Rho0*k;if(j<N+2*G){k=mx(ex(-ab(zc[j])/H),floorR);pr[j]=P0*k;rr[j]=Rho0*k;}}
 f vol=0;for(int j=G;j<N+G;j++)for(int i=G;i<N+G;i++){f d=sq(rc[i]*rc[i]+(zc[j]-zb)*(zc[j]-zb))/R0;f w=cl(1.5f-d,0,1);w=w*w*(3-2*w);vol+=w*6.2831853f*rc[i]*dr[i]*dz[j];tmp[I(i,j)]=w;}
 for(int j=0;j<N+2*G;j++)for(int i=0;i<N+2*G;i++){int k=I(i,j);f w=i>=G&&j>=G&&i<N+G&&j<N+G?tmp[k]:0;f d=rr[j]+M0*w/vol,ww=-vd*w*(M0*w/vol)/d;q[R_][k]=d;q[U_][k]=0;q[W_][k]=d*ww;f e=pr[j]/(gam(pr[j]/(.4f*rr[j]))-1);/* same rule as below */ {f ei=pr[j]/(.4f*rr[j]);for(int t=0;t<4;t++)ei=pr[j]/((gam(ei)-1)*rr[j]);e=ei*rr[j];}
  q[E_][k]=e+E0*w/vol+.5f*d*ww*ww;q[D_][k]=d*w*in_[16];q[P_][k]=q[Q_][k]=0;}
 for(int i=0;i<S;i++){arr[i]=-1;peak[i]=umax[i]=pos[i]=heat[i]=0;for(int c=0;c<KC;c++)vch[c][i]=0;}
 np=(int)in_[12];if(np>NP)np=NP;f Rc=in_[13],vc=in_[14],ks=in_[15];for(int i=0;i<np;i++){f x=pw(.02f+.98f*(i+.5f)/np,.5f);x=mx(x,.06f);f v=ks*sq(g0*Rc)*.62f*pw(x,-1.75f)*pw(mx(1-x*.98f,.0f),.28f);v=mn(v,vc)*(.86f+.28f*rnd());f an=.80f+(rnd()-.5f)*.16f+.12f*(1-x);px[i]=x*Rc;pz[i]=0;f s=an-an*an*an/6+an*an*an*an*an/120,c=sq(1-s*s);pu[i]=v*c;pw_[i]=v*s;pt[i]=.52f*sq(Rc/g0)*pw(x,2.6f);pm[i]=x*x;f b=rnd();pb[i]=80*pw(10,b*3.2f);}}
/* only the part of the grid where something is going on gets worked out: columns G..A1, rows B0..B1 */
static int A1=0,B0=0,B1=0;static void active(){int a=G,b0=N+G,b1=G;for(int j=G;j<N+G;j++){f lim=pr[j]*(time_>0?.0012f:1e-5f);int m=0;const f*P=p+j*S,*D=q[D_]+j*S;for(int i=N+G-1;i>=G;i--)if(ab(P[i]-pr[j])>lim||D[i]>.004f){m=i;break;}if(m){a=m>a?m:a;if(j<b0)b0=j;b1=j;}}a+=6;b1+=6;b0-=5;A1=a>N+G?N+G:a;B1=b1>N+G?N+G:b1;B0=b0<G?G:b0;}
static inline f mc(f a,f b){f s=(a>0?1.f:-1.f);f m=mn(mn(ab(a),ab(b))*2,ab(a+b)*.5f);return a*b>0?s*m:0;}
static void bcs(){int n=N+2*G;for(int v=0;v<NV;v++){f*a=q[v];f sr=v==U_||v==P_?-1:1,sz=v==W_||v==Q_?-1:1;for(int j=0;j<n;j++){a[I(1,j)]=sr*a[I(2,j)];a[I(0,j)]=sr*a[I(3,j)];a[I(N+2,j)]=a[I(N+3,j)]=a[I(N+1,j)];}
  for(int i=0;i<n;i++){a[I(i,1)]=sz*a[I(i,2)];a[I(i,0)]=sz*a[I(i,3)];}
  /* open top: keep the difference from still air */for(int j=N+2;j<N+4;j++)for(int i=0;i<n;i++){f x=a[I(i,N+1)];if(v==R_)x=mx(x-rr[N+1]+rr[j],.2f*rr[j]);if(v==E_)x=mx(x+(pr[j]-pr[N+1])*2.5f,.5f*pr[j]);a[I(i,j)]=x;}}}
static f prim(int all=0){f m=0;int n=all?N+2*G:A1+2;for(int j=all?0:B0-2;j<(all?N+2*G:B1+2);j++){f*r=q[R_]+j*S,*u=q[U_]+j*S,*w=q[W_]+j*S,*E=q[E_]+j*S,*P=p+j*S,*g=gm+j*S;f id=1/dz[j];f fl=rr[j]*.02f+1e-7f,pf=pr[j]*.02f;f mj=0;
  for(int i=0;i<n;i++){f d=mx(r[i],fl);f iv=1/d;f k=.5f*(u[i]*u[i]+w[i]*w[i])*iv;f e=mx(E[i]-k,pf*2.5f);f G_=gam(e*iv);f pp=(G_-1)*e;P[i]=pp;g[i]=G_;r[i]=d;E[i]=e+k;f c=sq(G_*pp*iv);f s=mx((ab(u[i]*iv)+c)/dr[i],(ab(w[i]*iv)+c)*id);mj=mx(mj,s);}m=mx(m,mj);}return m;}
/* one sweep. o = step to the next cell in the sweep direction, nv/tv = momentum along and across */
static void sweep(int dir,f dt){int n=A1+2,o=dir?S:1,nv=dir?W_:U_,tv=dir?U_:W_;
 for(int j=dir?B0-1:B0;j<(dir?B1+1:B1);j++){int b=j*S,a0=dir?G:1,a1=dir?A1:n-1;f id=1/dz[j];const f*r=q[R_]+b,*un=q[nv]+b,*ut=q[tv]+b,*P=p+b,*g=gm+b,*D=q[D_]+b,*A=q[P_]+b,*B=q[Q_]+b;
  f r0=dir?rr[j]:0,rm=dir?rr[j-1]:0,rp=dir?rr[j+1]:0,p0=pr[j],pm_=dir?pr[j-1]:p0,pp_=dir?pr[j+1]:p0,rl=dir?rrf[j]:0,rh=dir?rrf[j+1]:0;if(dir&&j<G){rm=rr[j-1];}
  f*L0=L[0]+b,*L1=L[1]+b,*L2=L[2]+b,*L3=L[3]+b,*L4=L[4]+b,*L5=L[5]+b,*L6=L[6]+b,*R0=Rr[0]+b,*R1=Rr[1]+b,*R2=Rr[2]+b,*R3=Rr[3]+b,*R4=Rr[4]+b,*R5=Rr[5]+b,*R6=Rr[6]+b;
#pragma clang loop vectorize(enable)
  for(int i=a0;i<a1;i++){f k=.5f*dt*(dir?id:1/dr[i]);f d=r[i],iv=1/d,im=1/r[i-o],ip=1/r[i+o];f u=un[i]*iv,t=ut[i]*iv;
   f sr=mc((d-r0)-(r[i-o]-rm),(r[i+o]-rp)-(d-r0)),su=mc(u-un[i-o]*im,un[i+o]*ip-u),st=mc(t-ut[i-o]*im,ut[i+o]*ip-t),pd=P[i]-p0,sp=mc(pd-(P[i-o]-pm_),(P[i+o]-pp_)-pd);
   f x4=D[i]*iv,s4=mc(x4-D[i-o]*im,D[i+o]*ip-x4),x5=A[i]*iv,s5=mc(x5-A[i-o]*im,A[i+o]*ip-x5),x6=B[i]*iv,s6=mc(x6-B[i-o]*im,B[i+o]*ip-x6);
   f hr=-k*(u*sr+d*su),hu=-k*(u*su+sp*iv),ht=-k*u*st,hp=-k*(u*sp+g[i]*P[i]*su);f d0=d-r0+hr,uu=u+hu,tt=t+ht,p1=pd+hp;f fr=d*.1f,fp=P[i]*.1f;f ku=1-k*2*0;(void)ku;
   f bl=dir?rl:0,bh=dir?rh:0;L0[i]=mx(d0-.5f*sr+bl,fr);R0[i]=mx(d0+.5f*sr+bh,fr);L1[i]=uu-.5f*su;R1[i]=uu+.5f*su;L2[i]=tt-.5f*st;R2[i]=tt+.5f*st;
   f pl=dir?prf[j]:p0,ph=dir?prf[j+1]:p0;L3[i]=mx(p1-.5f*sp+pl,fp)-pl;R3[i]=mx(p1+.5f*sp+ph,fp)-ph;
   f h4=x4-k*u*s4,h5=x5-k*u*s5,h6=x6-k*u*s6;L4[i]=h4-.5f*s4;R4[i]=h4+.5f*s4;L5[i]=h5-.5f*s5;R5[i]=h5+.5f*s5;L6[i]=h6-.5f*s6;R6[i]=h6+.5f*s6;}}
 /* flux through the low face of each cell */
 for(int j=B0;j<(dir?B1+1:B1);j++){int b=j*S,a1=dir?A1:A1+1;f pb_=dir?prf[j]:pr[j];const f*l0=Rr[0]+b-o,*l1=Rr[1]+b-o,*l2=Rr[2]+b-o,*l3=Rr[3]+b-o,*l4=Rr[4]+b-o,*l5=Rr[5]+b-o,*l6=Rr[6]+b-o,*r0=L[0]+b,*r1=L[1]+b,*r2=L[2]+b,*r3=L[3]+b,*r4=L[4]+b,*r5=L[5]+b,*r6=L[6]+b,*g=gm+b;f*F0=F[R_]+b,*F1=F[nv]+b,*F2=F[tv]+b,*F3=F[E_]+b,*F4=F[D_]+b,*F5=F[P_]+b,*F6=F[Q_]+b,*FP=Fp+b;
#pragma clang loop vectorize(enable)
  for(int i=G;i<a1;i++){f dl=l0[i],dr_=r0[i],ul=l1[i],ur=r1[i],pl=l3[i]+pb_,pr_=r3[i]+pb_,gl=g[i-o],gr=g[i];f cl_=sq(gl*pl/dl),cr=sq(gr*pr_/dr_);f El=pl/(gl-1)+.5f*dl*(ul*ul+l2[i]*l2[i]),Er=pr_/(gr-1)+.5f*dr_*(ur*ur+r2[i]*r2[i]);
   f sl=mn(ul-cl_,ur-cr),sr=mx(ul+cl_,ur+cr);f ml=dl*(sl-ul),mr=dr_*(sr-ur);f sm=(r3[i]-l3[i]+ul*ml-ur*mr)/(ml-mr);f ps=l3[i]+ml*(sm-ul);
   f left=sm>0?1.f:0.f;f d=left>0?dl:dr_,u=left>0?ul:ur,t=left>0?l2[i]:r2[i],pq=left>0?l3[i]:r3[i],E=left>0?El:Er,sk=left>0?sl:sr,m=left>0?ml:mr;f out_=left>0?(sl>=0?1.f:0.f):(sr<=0?1.f:0.f);
   f ds=m/(sk-sm);f Es=((sk-u)*E-(pq+pb_)*u+(ps+pb_)*sm)/(sk-sm);f fd=out_>0?d*u:ds*sm,fu=out_>0?d*u*u:ds*sm*sm,fe=out_>0?(E+pq+pb_)*u:(Es+ps+pb_)*sm,fp=out_>0?pq:ps;
   F0[i]=fd;F1[i]=fu;F2[i]=fd*t;F3[i]=fe;FP[i]=fp;f x4=left>0?l4[i]:r4[i],x5=left>0?l5[i]:r5[i],x6=left>0?l6[i]:r6[i];F4[i]=fd*x4;F5[i]=fd*x5;F6[i]=fd*x6;}}
 for(int j=B0;j<B1;j++){int b=j*S;for(int v=0;v<NV;v++){f*a=q[v]+b;const f*x=F[v]+b;if(dir){f k=dt/dz[j];for(int i=G;i<A1;i++)a[i]-=k*(x[i+S]-x[i]);}else for(int i=G;i<A1;i++)a[i]-=dt*(rf[i+1]*x[i+1]-rf[i]*x[i])/(rc[i]*dr[i]);}
  f*m=q[nv]+b;const f*x=Fp+b;if(dir){f k=dt/dz[j];for(int i=G;i<A1;i++)m[i]-=k*(x[i+S]-x[i]);}else for(int i=G;i<A1;i++)m[i]-=dt*(x[i+1]-x[i])/dr[i];}}
static void extra(f dt){f kr=1-ex(-dt/taud);for(int j=B0;j<B1;j++){int b=j*S;f*r=q[R_]+b,*u=q[U_]+b,*w=q[W_]+b,*E=q[E_]+b,*D=q[D_]+b,*A=q[P_]+b,*B=q[Q_]+b;const f*P=p+b,*g=gm+b;f gd=g0*dt,r0=rr[j];
#pragma clang loop vectorize(enable)
  for(int i=G;i<A1;i++){f dw=-(r[i]-r0)*gd;f w0=w[i];w[i]+=dw;E[i]-=.5f*(w0+w[i])*gd*(r[i]-r0)/r[i];
   /* hot gas glows its energy away: 3 sigma T^4 / size, opaque only when hot */f iv=1/r[i];f e=mx(E[i]-.5f*(u[i]*u[i]+w[i]*w[i])*iv,0.f)*iv;f T_=(g[i]-1)*e*(1/287.f);T_=mn(T_,20000.f);f op=T_*(1/3200.f);op=op*op;op=op*op;op=op/(1+op);f lo=3*5.67e-8f*T_*T_*T_*T_/rfb*op*dt;f room=.2f*e*r[i];E[i]-=lo<room?lo:room;
   A[i]+=dt*u[i];B[i]+=dt*w[i];A[i]-=A[i]*kr;B[i]-=B[i]*kr;A[i]=ab(A[i])<1e-9f?0.f:A[i];B[i]=ab(B[i])<1e-9f?0.f:B[i];D[i]=D[i]<1e-7f?0.f:D[i];}}
 /* wind scours dust off the ground */
 {int b=G*S;f*r=q[R_]+b,*u=q[U_]+b,*D=q[D_]+b;for(int i=G;i<A1;i++){f v=ab(u[i]/r[i]);f k=cl((v-22)*(1/110.f),0,1.6f);D[i]=mn(D[i]+dustk*k*dt/dz[G],r[i]*3+2);}}
 /* what stands on the ground feels this */
 {int b=G*S;for(int i=G;i<N+G;i++){f o=p[b+i]-pr[G],r=q[R_][b+i],u=q[U_][b+i]/r;if(o>peak[i])peak[i]=o;if(arr[i]<0&&o>mx(400.f,.0f))arr[i]=time_;if(o>400)pos[i]+=dt;if(ab(u)>ab(umax[i]))umax[i]=u;for(int c=0;c<KC;c++){f d=u-vch[c][i];if(d>0||vch[c][i]>0){f a=.5f*r*ab(d)*d*1.1f/BAL[c];vch[c][i]+=mn(ab(a)*dt,ab(d))*(d>0?1.f:-1.f)*(d<0?0.f:1.f);}}}}}
static inline f idx(const f*c,f h,f a,f n0,f x){f s=x/h;if(s>n0)s=n0+lg(1+a*(s-n0))/a;return s;}
static void rocks(f dt){f h=in_[0],a=in_[1],n0=in_[2];for(int i=0;i<np;i++){if(time_<pt[i]||pz[i]<0)continue;f s=idx(rc,h,a,n0,px[i]),t=idx(zc,h,a,n0,pz[i]);int c=(int)s,d=(int)t;f u=0,w=0,r=0;if(c<N&&d<N){int k=I(c+G,d+G);r=q[R_][k];u=q[U_][k]/r;w=q[W_][k]/r;if(pb[i]<900)q[D_][k]+=mn(.3f*dt*r*dustk*pm[i],.05f*r);}
  f du=u-pu[i],dw=w-pw_[i],v=sq(du*du+dw*dw);f kk=.5f*r*v/pb[i]*dt;kk=kk/(1+kk);pu[i]+=du*kk;pw_[i]+=dw*kk-g0*dt;px[i]=ab(px[i]+pu[i]*dt);pz[i]+=pw_[i]*dt;if(pz[i]<0)pz[i]=-1;}}
/* run until time t1 (or for at most ms steps); returns 1 when there */
X(run)int run(f t1,int ms){int n=0;while(time_<t1&&n<ms){bcs();if(!(tick++&3)){prim(1);active();}f m=prim();f dt=mn(.42f/m,t1-time_+1e-6f);if(flip){sweep(1,dt);bcs();prim();sweep(0,dt);}else{sweep(0,dt);bcs();prim();sweep(1,dt);}flip^=1;prim();extra(dt);if(np)rocks(dt);time_+=dt;n++;}stat[0]=time_;stat[1]+=n;return time_>=t1;}
static inline unsigned char b8(f x){return(unsigned char)(cl(x,0,1)*255+.5f);}
/* a half-size float */static inline unsigned short hf(f x){union{f v;unsigned i;}u;u.v=x;unsigned sg=(u.i>>16)&0x8000;int e=(int)((u.i>>23)&255)-112;if(e<=0)return sg;if(e>30)e=30;return sg|(e<<10)|((u.i>>13)&1023);}
/* picture: temperature, dust, how smoky the gas itself is, rock | how far the gas here has been carried (r, z), in cells */
X(snap)void snap(){f h=in_[0],a=in_[1],n0=in_[2];for(int i=0;i<T;i++)ej[i]=0;f mt=0;for(int i=0;i<np;i++){if(time_<pt[i]||pz[i]<0)continue;f s=idx(rc,h,a,n0,px[i])-.5f,t=idx(zc,h,a,n0,pz[i])-.5f;if(s<0)s=0;if(t<0)t=0;int c=(int)s,d=(int)t;if(c>=N-1||d>=N-1)continue;f x=s-c,y=t-d;f m=pm[i];ej[I(c+G,d+G)]+=m*(1-x)*(1-y);ej[I(c+1+G,d+G)]+=m*x*(1-y);ej[I(c+G,d+1+G)]+=m*(1-x)*y;ej[I(c+1+G,d+1+G)]+=m*x*y;}
 f hr=0,ht=0,zt=0,hz0=1e9f;prim(1);f Rc=mx(in_[13],h);for(int j=0;j<N;j++)for(int i=0;i<N;i++){int k=I(i+G,j+G);f r=q[R_][k],iv=1/r,e=(q[E_][k]-.5f*(q[U_][k]*q[U_][k]+q[W_][k]*q[W_][k])*iv)*iv;f T_=(gm[k]-1)*e/287;unsigned char*o=out+(j*NM+i)*4,*o2=o+NM*NM*4;
   /* log scale: 300 K = 0, 30,000 K = 1 */f tl=lg(mx(T_,1)/300)*(1/4.60517f);o[0]=b8(tl);f D=q[D_][k];o[1]=b8(sq(mx(D,0)*.5f));o[2]=b8(sq(mx(D,0)*iv*.8f));
   f vol=rc[i+G]*dr[i+G]*dz[j+G]*6.28f;f ed=ej[k]*Rc*Rc*Rc/(vol*np+1e-9f)*2.0f;o[3]=np?b8(sq(ed*.25f)):0;unsigned short*o3=(unsigned short*)o2;o3[0]=hf(q[P_][k]*iv/h);o3[1]=hf(q[Q_][k]*iv/h);
   if(T_>1500){hr=mx(hr,rc[i+G]);ht=mx(ht,zc[j+G]);hz0=mn(hz0,zc[j+G]);}if(D>.05f)zt=mx(zt,zc[j+G]);}
 stat[2]=hr;stat[3]=ht;stat[4]=hz0>1e8f?0:hz0;stat[5]=zt;stat[6]=A1;
 /* light given off: T^4 seen from the side */f hot=0;for(int j=0;j<N;j++){f best=0;for(int i=0;i<N;i++){int k=I(i+G,j+G);f iv=1/q[R_][k],e=(q[E_][k]-.5f*(q[U_][k]*q[U_][k]+q[W_][k]*q[W_][k])*iv)*iv;f T_=mn((gm[k]-1)*e/287,9000.f);if(T_>1200){f t4=T_/6000;t4*=t4;t4*=t4;best+=t4*dr[i+G]*2*cl((T_-1200)/1200,0,1);}}hot+=best*dz[j+G];}stat[7]=hot;}
