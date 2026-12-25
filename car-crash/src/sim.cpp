// Crash physics. Freestanding C++ -> WebAssembly. Units: metres, kilograms, seconds, newtons.
// The car is thousands of small masses joined by edges (sheet metal that stretches, then yields) and folds (sheet metal that bends,
// then stays bent). Engine, wheels and the dummy's limbs are rigid bodies. The airbag is cloth with gas inside. Nothing is scripted.
#define X_(n) __attribute__((export_name(#n))) extern "C"
typedef float f4 __attribute__((vector_size(16)));typedef int i4 __attribute__((vector_size(16)));
extern "C" void*memset(void*d,int c,unsigned long n){char*p=(char*)d;while(n--)*p++=c;return d;}
extern "C" void*memcpy(void*d,const void*s,unsigned long n){char*p=(char*)d;const char*q=(const char*)s;while(n--)*p++=*q++;return d;}
static inline float sq(float x){return __builtin_sqrtf(x);}static inline float ab(float x){return __builtin_fabsf(x);}
static inline float mn(float a,float b){return a<b?a:b;}static inline float mx(float a,float b){return a>b?a:b;}static inline float cl(float x,float a,float b){return mn(mx(x,a),b);}
static float ex(float x){/* e^x for x<=0 */if(x<-20)return 0;float y=1+x/64;for(int i=0;i<6;i++)y*=y;return y;}
static inline f4 S4(float a){return(f4){a,a,a,a};}
static inline f4 vsq(f4 a){
#ifdef __wasm_simd128__
return __builtin_wasm_sqrt_f32x4(a);
#else
return(f4){sq(a[0]),sq(a[1]),sq(a[2]),sq(a[3])};
#endif
}
static inline f4 sel(i4 m,f4 a,f4 b){return(f4)(((i4)a&m)|((i4)b&~m));}
static inline f4 vmin(f4 a,f4 b){return sel(a<b,a,b);}static inline f4 vmax(f4 a,f4 b){return sel(a>b,a,b);}
static inline f4 vab(f4 a){return(f4)((i4)a&(i4){0x7fffffff,0x7fffffff,0x7fffffff,0x7fffffff});}
struct V{float x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static inline void operator+=(V&a,V b){a=a+b;}static inline void operator-=(V&a,V b){a=a-b;}static inline V operator-(V a){return{-a.x,-a.y,-a.z};}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static inline float len(V a){return sq(dot(a,a));}
static inline V nrm(V a){float l=len(a);return l>1e-9f?a*(1/l):V{0,1,0};}
struct Q{float x,y,z,w;};
static inline Q qm(Q a,Q b){return{a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w,a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z};}
static inline Q qc(Q q){return{-q.x,-q.y,-q.z,q.w};}static inline Q qn(Q q){float l=1/sq(q.x*q.x+q.y*q.y+q.z*q.z+q.w*q.w);return{q.x*l,q.y*l,q.z*l,q.w*l};}
static inline V rot(Q q,V v){V u={q.x,q.y,q.z};V t=cross(u,v)*2;return v+t*q.w+cross(u,t);}static inline V irot(Q q,V v){return rot(qc(q),v);}

#define MN 14000
#define ME 34000
#define MW 6000
#define MP 200000
static f4 P[MN],U[MN],F[MN];static float im[MN],ms[MN],rr[MN],pe[MN];static V R0[MN];static int part_[MN],gi[MN],gj[MN];static int N,NC;/* all nodes, car nodes (the rest is the bag) */
static inline V gp(int i){return{P[i][0],P[i][1],P[i][2]};}static inline V gv(int i){return{U[i][0],U[i][1],U[i][2]};}
static inline void af(int i,V f){F[i]+=(f4){f.x,f.y,f.z,0};}
static float DT=2.5e-5f,T;static long stp;static const float G=9.81f;
static float in_[4096];X_(inp) float*inp(){return in_;}
static unsigned rs=7;static float rnd(){rs=rs*1664525u+1013904223u;return(rs>>8)*(1.f/16777216);}

// ---- edges, four at a time
struct E4{int a[4],b[4];f4 k,L,Fy,H,c,lp,L0,cs;};static E4 e_[ME/4+4];static int ne;struct Er{int a,b;float L,Fy,k,H,cs;};static Er er[ME];static int nr;
struct H4{int a[4],b[4],c[4],d[4];f4 k,Mp,t0,tp,cd,pl;};static H4 h_[ME/4+4];static int nh;struct Hr{int a,b,c,d;float k,Mp;};static Hr hr[ME];static int nhr;
struct Wd{int a,b;float L,Fy,k,L0;int on;int pa,pb;};static Wd w_[MW];static int nw,broke;
static short deg[MN];
#define TR4(a,b,c,d,x,y,z) f4 x,y,z;{f4 t0=__builtin_shufflevector(a,b,0,4,1,5),t1=__builtin_shufflevector(c,d,0,4,1,5),t2=__builtin_shufflevector(a,b,2,6,3,7),t3=__builtin_shufflevector(c,d,2,6,3,7);x=__builtin_shufflevector(t0,t1,0,1,4,5);y=__builtin_shufflevector(t0,t1,2,3,6,7);z=__builtin_shufflevector(t2,t3,0,1,4,5);}
#define GET(ix,x,y,z) TR4(P[ix[0]],P[ix[1]],P[ix[2]],P[ix[3]],x,y,z)
#define PUT(ix,x,y,z,op) {f4 w0=S4(0);f4 t0=__builtin_shufflevector(x,y,0,4,1,5),t1=__builtin_shufflevector(z,w0,0,4,1,5),t2=__builtin_shufflevector(x,y,2,6,3,7),t3=__builtin_shufflevector(z,w0,2,6,3,7);F[ix[0]] op __builtin_shufflevector(t0,t1,0,1,4,5);F[ix[1]] op __builtin_shufflevector(t0,t1,2,3,6,7);F[ix[2]] op __builtin_shufflevector(t2,t3,0,1,4,5);F[ix[3]] op __builtin_shufflevector(t2,t3,2,3,6,7);}
static float HY=.6f;static void edges(){
  for(int i=0;i<ne;i++){E4&e=e_[i];GET(e.a,ax,ay,az)GET(e.b,bx,by,bz)f4 dx=bx-ax,dy=by-ay,dz=bz-az;f4 l=vsq(dx*dx+dy*dy+dz*dz)+S4(1e-9f);
    f4 f=e.k*(l-e.L);f=sel(f<S4(0),f*e.cs,f);f4 g=vmax(vmin(f,e.Fy),-e.Fy);f4 d=(f-g)/e.k;e.L+=d;e.Fy+=vab(d)*e.H;
    f4 dl=l-e.lp;g*=sel(g*dl<S4(0),S4(HY),S4(1));g+=dl*e.c;e.lp=l;g/=l;dx*=g;dy*=g;dz*=g;PUT(e.a,dx,dy,dz,+=)PUT(e.b,dx,dy,dz,-=)}
}
static inline f4 at2(f4 y,f4 x){f4 ax=vab(x),ay=vab(y);f4 a=vmin(ax,ay)/(vmax(ax,ay)+S4(1e-20f)),s=a*a;f4 r=((S4(-.0464964749f)*s+S4(.15931422f))*s-S4(.327622764f))*s*a+a;r=sel(ay>ax,S4(1.57079637f)-r,r);r=sel(x<S4(0),S4(3.14159274f)-r,r);return sel(y<S4(0),-r,r);}
#define CR(o,a,b) f4 o##x=a##y*b##z-a##z*b##y,o##y=a##z*b##x-a##x*b##z,o##z=a##x*b##y-a##y*b##x;
static void folds(float mul,int init){
  f4 M2=S4(mul);
  for(int i=0;i<nh;i++){H4&h=h_[i];GET(h.c,p1x,p1y,p1z)GET(h.d,p2x,p2y,p2z)GET(h.a,p3x,p3y,p3z)GET(h.b,p4x,p4y,p4z)
    f4 ex=p4x-p3x,ey=p4y-p3y,ez=p4z-p3z;f4 ux=p1x-p3x,uy=p1y-p3y,uz=p1z-p3z,vx=p1x-p4x,vy=p1y-p4y,vz=p1z-p4z;CR(n,u,v)
    f4 rx=p2x-p4x,ry=p2y-p4y,rz=p2z-p4z,sx=p2x-p3x,sy=p2y-p3y,sz=p2z-p3z;CR(m,r,s)
    f4 n2=nx*nx+ny*ny+nz*nz+S4(1e-10f),m2=mx*mx+my*my+mz*mz+S4(1e-10f),el=vsq(ex*ex+ey*ey+ez*ez)+S4(1e-7f);CR(q,n,m)
    f4 co=nx*mx+ny*my+nz*mz,si=(qx*ex+qy*ey+qz*ez)/el;f4 th=at2(si,co);
    if(init){h.t0=th;h.tp=th;continue;}
    f4 dt_=th-h.tp;dt_=sel(vab(dt_)>S4(3),S4(0),dt_);h.tp=th;
    f4 dd=th-h.t0;f4 M=h.k*dd;f4 g=vmax(vmin(M,h.Mp),-h.Mp);f4 ds=(M-g)/h.k;h.t0+=ds;h.pl+=vab(ds);g+=vmax(vmin(dt_*h.cd,h.Mp),-h.Mp);g*=M2;
    f4 a=g*el/n2,b=g*el/m2;f4 f1x=nx*a,f1y=ny*a,f1z=nz*a,f2x=mx*b,f2y=my*b,f2z=mz*b;
    f4 e2=S4(1)/(el*el);f4 c14=(vx*ex+vy*ey+vz*ez)*e2,c24=(rx*ex+ry*ey+rz*ez)*e2,c13=-(ux*ex+uy*ey+uz*ez)*e2,c23=-(sx*ex+sy*ey+sz*ez)*e2;
    f4 f3x=c14*f1x+c24*f2x,f3y=c14*f1y+c24*f2y,f3z=c14*f1z+c24*f2z,f4x=c13*f1x+c23*f2x,f4y=c13*f1y+c23*f2y,f4z=c13*f1z+c23*f2z;
    PUT(h.c,f1x,f1y,f1z,+=)PUT(h.d,f2x,f2y,f2z,+=)PUT(h.a,f3x,f3y,f3z,+=)PUT(h.b,f4x,f4y,f4z,+=)}
}
// events for the picture and the sound: 0 weld broke, 1 glass broke, 2 bag fired, 3 head in bag, 4 cut hand grip
static float ev[2048*8];static int nev;static void event(int t,V x,V v,float e){if(nev<2048){float*o=ev+8*nev++;o[0]=t;o[1]=T;o[2]=x.x;o[3]=x.y;o[4]=x.z;o[5]=v.x;o[6]=v.y;o[7]=e;}}
static void welds(){for(int i=0;i<nw;i++){Wd&w=w_[i];if(!w.on)continue;V d=gp(w.b)-gp(w.a);float l=len(d)+1e-9f,f=w.k*(l-w.L);if(f>w.Fy){w.L+=(f-w.Fy)/w.k;f=w.Fy;if(w.L-w.L0>.022f){w.on=0;broke++;if((i&3)==0)event(0,gp(w.a),gv(w.a),w.Fy);continue;}}else if(f<-w.Fy){w.L+=(f+w.Fy)/w.k;f=-w.Fy;}
    f+=dot(gv(w.b)-gv(w.a),d)*(1/l)*w.k*DT*1.2f;V u=d*(f/l);af(w.a,u);af(w.b,-u);}}

// ---- rigid bodies
struct B{V x;Q q;V v,w,F,T;float m,im;V I,ii;};
#define MB 40
static B b[MB];static int nb;
static inline V pt(B&o,V l){return o.x+rot(o.q,l);}static inline V pv(B&o,V r){return o.v+cross(o.w,r);}
static inline void bf(B&o,V p,V f){o.F+=f;o.T+=cross(p-o.x,f);}
static void bstep(B&o){o.F.y-=o.m*G;o.v+=o.F*(o.im*DT);V tl=irot(o.q,o.T),wl=irot(o.q,o.w);V gy={(o.I.y-o.I.z)*wl.y*wl.z,(o.I.z-o.I.x)*wl.z*wl.x,(o.I.x-o.I.y)*wl.x*wl.y};wl.x+=(tl.x+gy.x)*o.ii.x*DT;wl.y+=(tl.y+gy.y)*o.ii.y*DT;wl.z+=(tl.z+gy.z)*o.ii.z*DT;o.w=rot(o.q,wl);o.x+=o.v*DT;Q d={o.w.x*DT*.5f,o.w.y*DT*.5f,o.w.z*DT*.5f,1};o.q=qn(qm(d,o.q));o.F=o.T=V{0,0,0};}
enum{ENG=0,W0=1,DUM=5};/* engine, four wheels, then the dummy */
static V eh={.29f,.25f,.33f};static float WR_=.325f,WH=.105f;

// ---- what the car hits. kind 0 wall, 1 half wall, 2 pole, 3 cushion, 4 the same car coming the other way (a mirror plane)
static int kind;static float wx0=.004f;static float wallF,wallI;
#define CY 15
#define CZ 36
static float cx[CY*CZ],cs[CY*CZ];static const float CS=.06f;static float cushP=1.05e5f;
// distance outside the obstacle and the way out
static inline float obs(V p,V&n){
  if(kind==0||kind==4){n={-1,0,0};return wx0-p.x;}
  if(kind==2){float dx=p.x-(wx0+.15f),dz=p.z,l=sq(dx*dx+dz*dz)+1e-9f;n={dx/l,0,dz/l};return l-.15f;}
  if(kind==1){float r=.15f;float px=p.x-(wx0+r),pz=p.z-(-.18f-r);/* a block with a rounded corner; it covers the driver's side */
    if(p.y>1.5f){n={0,1,0};return p.y-1.5f;}
    if(px<0&&pz>0){float l=sq(px*px+pz*pz)+1e-9f;n={px/l,0,pz/l};return l-r;}
    float a=-px-r,c=pz-r;if(a>c){n={-1,0,0};return a;}n={0,0,1};return c;}
  return 1;}
static void hitNode(int i,float mu){V p=gp(i),n;float d=obs(p,n);if(d>=0)return;V v=gv(i);float vn=dot(v,n);V q=p-n*d;P[i]=(f4){q.x,q.y,q.z,0};if(vn<0){V vt=v-n*vn;float s=len(vt),k=s>1e-6f?mx(0,1-mu*-vn/s):0;V nv=vt*k;wallI+=(nv.x-v.x)*-ms[i];U[i]=(f4){nv.x,nv.y,nv.z,0};}}
static inline int ccell(V p){int y=(int)(p.y/CS),z=(int)(p.z/CS+CZ*.5f);return p.y<0||y>=CY||p.z<-CZ*CS*.5f||z>=CZ?-1:y*CZ+z;}
static int cl_[MN],ncl;/* nodes that can reach the obstacle */
static void obstacle(){
  if(kind!=3){for(int k=0;k<ncl;k++){int i=cl_[k];if(P[i][0]>wx0-.2f)hitNode(i,.45f);}return;}
  for(int i=0;i<CY*CZ;i++)cs[i]=0;const float K=.12f/(DT*DT);
  for(int k=0;k<ncl;k++){int i=cl_[k];if(P[i][0]<wx0-.02f)continue;int c=ccell(gp(i));if(c<0)continue;float d=P[i][0]-cx[c];if(d>0)cs[c]+=d*K*ms[i];}
  for(int c=0;c<CY*CZ;c++){float cr=(cx[c]-wx0)/1.7f;float cap=cushP*CS*CS*(1+.9f*cr+(cr>.8f?(cr-.8f)*40:0));cs[c]=cs[c]>cap?cap/cs[c]:1;}
  static float mv[CY*CZ];for(int c=0;c<CY*CZ;c++)mv[c]=0;
  for(int k=0;k<ncl;k++){int i=cl_[k];if(P[i][0]<wx0-.02f)continue;int c=ccell(gp(i));if(c<0)continue;float d=P[i][0]-cx[c];if(d>0){float f=d*K*ms[i]*cs[c];wallI+=f*DT;V v=gv(i);af(i,V{-f,-cl(v.y*ms[i]*2000,-.4f*f,.4f*f),-cl(v.z*ms[i]*2000,-.4f*f,.4f*f)});if(cs[c]<1)mv[c]=mx(mv[c],d*(1-cs[c]));}}
  for(int c=0;c<CY*CZ;c++)cx[c]+=mv[c];
  /* the honeycomb hangs together, so a pushed cell drags its neighbours a little */
  if(stp%16==0)for(int y=0;y<CY;y++)for(int z=0;z<CZ;z++){int c=y*CZ+z;float m=cx[c];if(y)m=mx(m,cx[c-CZ]-.055f);if(y<CY-1)m=mx(m,cx[c+CZ]-.055f);if(z)m=mx(m,cx[c-1]-.055f);if(z<CZ-1)m=mx(m,cx[c+1]-.055f);cx[c]=m;}
}
// rigid point against the obstacle and the floor
static void hitBody(B&o,V l,float K,float cap,float C){V p=pt(o,l),n;float d;if(kind==3){int c=ccell(p);d=c<0?1:cx[c]-p.x;n={-1,0,0};}else d=obs(p,n);if(d<0){V v=pv(o,p-o.x);float vn=dot(v,n);float f=cl(-d*K*(vn>0?.25f:1)-vn*C,0,cap);V vt=v-n*dot(v,n);V Fv=n*f-nrm(vt)*(.4f*f*mn(1,len(vt)));bf(o,p,Fv);wallI-=Fv.x*DT;if(kind==3){int c=ccell(p);if(c>=0&&-d>.004f)cx[c]+=(-d-.004f)*.02f;}}}

// ---- masses against each other: a list of close pairs, refreshed every few steps
struct Pr{int a,b;float r,k;};static Pr pr[MP];static int np;
#define HS 16384
static int hh[HS],hn[MN];static int act[MN],na;
static const float CELL=.082f,MARG=.020f;
static void pairs(){for(int i=0;i<HS;i++)hh[i]=-1;np=0;const float ic=1/CELL;
  for(int q=0;q<na;q++){int i=act[q];int cx_=(int)(P[i][0]*ic+500),cy=(int)(P[i][1]*ic+500),cz=(int)(P[i][2]*ic+500);
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){unsigned h=((cx_+x)*73856093u^(cy+y)*19349663u^(cz+z)*83492791u)&(HS-1);
      for(int j=hh[h];j>=0;j=hn[j]){f4 d=P[i]-P[j];float d2=d[0]*d[0]+d[1]*d[1]+d[2]*d[2];float r=rr[i]+rr[j];if(d2>(r+MARG)*(r+MARG))continue;
        if(part_[i]==part_[j]&&gi[i]-gi[j]<3&&gi[j]-gi[i]<3&&gj[i]-gj[j]<3&&gj[j]-gj[i]<3)continue;V a=R0[i]-R0[j];float d0=len(a);if(d0<.5f*r)continue;r=mn(r,d0*.88f);
        if((int)(P[j][0]*ic+500)!=cx_+x||(int)(P[j][1]*ic+500)!=cy+y||(int)(P[j][2]*ic+500)!=cz+z)continue;
        if(np<MP)pr[np++]={i,j,r,mn(ms[i],ms[j])*.05f/(DT*DT)};}}
    unsigned h=(cx_*73856093u^cy*19349663u^cz*83492791u)&(HS-1);hn[i]=hh[h];hh[h]=i;}}
static void contacts(float mul){for(int q=0;q<np;q++){Pr&c=pr[q];f4 d=P[c.a]-P[c.b];float d2=d[0]*d[0]+d[1]*d[1]+d[2]*d[2];if(d2>=c.r*c.r)continue;float l=sq(d2)+1e-9f;f4 v=U[c.a]-U[c.b];float vn=(v[0]*d[0]+v[1]*d[1]+v[2]*d[2])/l;float f=(c.r-l)*c.k*(vn>0?.35f:1)-(vn<0?vn:vn*.3f)*c.k*DT*1.6f;if(f<0)continue;f*=mul/l;f4 g=d*f-v*(c.k*DT*.25f*mul);F[c.a]+=g;F[c.b]-=g;}}
// sheet metal against the engine and the wheels
static int bn[5][3000],bc[5];
static void bodyLists(){for(int k=0;k<5;k++)bc[k]=0;for(int q=0;q<na;q++){int i=act[q];V p=gp(i);V d=p-b[ENG].x;if(dot(d,d)<.62f*.62f&&bc[0]<3000)bn[0][bc[0]++]=i;for(int k=1;k<3;k++){d=p-b[k].x;if(dot(d,d)<.44f*.44f&&bc[k]<3000)bn[k][bc[k]++]=i;}}}
static void bodyHits(){
  {B&o=b[ENG];for(int q=0;q<bc[0];q++){int i=bn[0][q];V l=irot(o.q,gp(i)-o.x);float ax=ab(l.x)-eh.x,ay=ab(l.y)-eh.y,az=ab(l.z)-eh.z;if(ax>0||ay>0||az>0)continue;V n;float d;if(ax>ay&&ax>az){n={l.x>0?1.f:-1.f,0,0};d=ax;}else if(ay>az){n={0,l.y>0?1.f:-1.f,0};d=ay;}else{n={0,0,l.z>0?1.f:-1.f};d=az;}n=rot(o.q,n);V r=gp(i)-o.x,v=gv(i)-pv(o,r);float k=ms[i]*.18f/(DT*DT);float vn=dot(v,n);float f=mx(0,-d*k*(vn>0?.3f:1)-vn*k*DT*1.2f);V g=n*f-(v-n*vn)*mn(k*DT*.5f,f*.35f/mx(len(v),.05f));af(i,g);o.F-=g;o.T-=cross(r,g);}}
  for(int k=1;k<3;k++){B&o=b[k];V ax=rot(o.q,V{0,0,1});for(int q=0;q<bc[k];q++){int i=bn[k][q];V r=gp(i)-o.x;float h=dot(r,ax),dh=ab(h)-WH;if(dh>0)continue;V ra=r-ax*h;float l=len(ra),dr=l-WR_;if(dr>0)continue;V n;float d;if(dr>dh){n=ra*(1/l);d=dr;}else{n=ax*(h>0?1.f:-1.f);d=dh;}V v=gv(i)-pv(o,r);float kk=mn(ms[i]*.15f/(DT*DT),4e5f);float vn=dot(v,n);float f=mx(0,-d*kk*(vn>0?.3f:1)-vn*ms[i]*4000);V g=n*f;af(i,g);o.F-=g;o.T-=cross(r,g);}}
}

// ---- things bolted to the body: the average place of three groups of masses makes a frame
struct Fr{int n[3];int id[3][24];V c0[3];V x,v,w;Q q;V x0;Q q0;V wt;};static Fr fr[4];/* 0 seat and floor, 1 dash, 2 toe board, 3 left pillar */
static void axes(V a,V c,V d,Q&q){V u=nrm(c-a),w=nrm(cross(u,d-a)),v=cross(w,u);float m00=u.x,m11=v.y,m22=w.z,t=m00+m11+m22;if(t>0){float s=sq(t+1)*2;q={(v.z-w.y)/s,(w.x-u.z)/s,(u.y-v.x)/s,.25f*s};}else if(m00>m11&&m00>m22){float s=sq(1+m00-m11-m22)*2;q={.25f*s,(v.x+u.y)/s,(w.x+u.z)/s,(v.z-w.y)/s};}else if(m11>m22){float s=sq(1+m11-m00-m22)*2;q={(v.x+u.y)/s,.25f*s,(w.y+v.z)/s,(w.x-u.z)/s};}else{float s=sq(1+m22-m00-m11)*2;q={(w.x+u.z)/s,(w.y+v.z)/s,.25f*s,(u.y-v.x)/s};}q=qn(q);}
static void frameUp(Fr&f,int init){V c[3],v[3];for(int k=0;k<3;k++){f4 s=S4(0),u=S4(0);for(int i=0;i<f.n[k];i++){s+=P[f.id[k][i]];u+=U[f.id[k][i]];}float n=1.f/f.n[k];c[k]={s[0]*n,s[1]*n,s[2]*n};v[k]={u[0]*n,u[1]*n,u[2]*n};}
  V x=(c[0]+c[1]+c[2])*(1/3.f);Q q;axes(c[0],c[1],c[2],q);if(init){f.x0=x;f.q0=q;for(int k=0;k<3;k++)f.c0[k]=c[k];}Q nq=qm(q,qc(f.q0));if(!init){Q d=qm(nq,qc(f.q));if(d.w<0)d={-d.x,-d.y,-d.z,-d.w};V w={2*d.x/DT,2*d.y/DT,2*d.z/DT};f.w=f.w*.96f+w*.04f;}else f.w={0,0,0};f.q=nq;f.x=x;f.v=(v[0]+v[1]+v[2])*(1/3.f);}
static inline V fpt(Fr&f,V p0){return f.x+rot(f.q,p0-f.x0);}static inline V fpv(Fr&f,V p){return f.v+cross(f.w,p-f.x);}
static void ff(Fr&f,V p,V g){/* share a push between the three groups so that it acts about where it was made */V q=irot(f.q,p-f.x)+f.x0;V a=f.c0[0],u=f.c0[1]-a,v=f.c0[2]-a,w=q-a;float uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),wu=dot(w,u),wv=dot(w,v),D=uu*vv-uv*uv+1e-9f;float s=cl((vv*wu-uv*wv)/D,-.4f,1.2f),t=cl((uu*wv-uv*wu)/D,-.4f,1.2f);float W[3]={1-s-t,s,t};for(int k=0;k<3;k++){V h=g*(W[k]/f.n[k]);for(int i=0;i<f.n[k];i++)af(f.id[k][i],h);}}

// ---- the dummy
struct Jn{int a,b;V la,lb;Q qr;float k,c,lim,k2;V hin;};static Jn j[24];static int nj;
struct Cp{int b;V p,q;float r;int kind;};static Cp cp[40];static int ncp;/* capsules. kind 1 head, 2 chest, 3 pelvis, 4 thigh, 5 knee, 6 foot, 7 arm, 8 hand, 9 neck, 10 shin */
enum{HEAD=DUM,NECK,CHEST,PELV};
static int belt=1,bag=1;static float chestF,chestD,headF;static V headA,chestA;static float femur[2];
static void joints(){for(int i=0;i<nj;i++){Jn&k=j[i];B&A=b[k.a],&D=b[k.b];V ra=rot(A.q,k.la),rb=rot(D.q,k.lb);V d=D.x+rb-A.x-ra,v=pv(D,rb)-pv(A,ra);float mr=A.m*D.m/(A.m+D.m);float K=mn(3e6f,mr*.012f/(DT*DT)),C=2*.35f*sq(K*mr);V f=d*K+v*C;A.F+=f;D.F-=f;A.T+=cross(ra,f);D.T-=cross(rb,f);
    Q r=qm(qm(D.q,qc(k.qr)),qc(A.q));if(r.w<0)r={-r.x,-r.y,-r.z,-r.w};V th={2*r.x,2*r.y,2*r.z};float a=len(th);V wr=D.w-A.w;V M=th*-k.k-wr*k.c;if(a>k.lim)M+=th*(-(a-k.lim)/a*k.k2)-wr*(k.c*3);
    if(k.hin.x||k.hin.y||k.hin.z){V h=rot(A.q,k.hin);V o=th-h*dot(th,h),ow=wr-h*dot(wr,h);M-=o*400+ow*4;}
    D.T+=M;A.T-=M;}}
// push between a point on a body and a plane that moves with a frame
static float plane(B&o,V p,float r,Fr&f,V p0,V n0,float K,float C,float cap,float mu,V*out=0){V n=rot(f.q,n0),q=fpt(f,p0);float d=dot(p-q,n)-r;if(d>=0)return 0;V c=p-n*r;V v=pv(o,c-o.x)-fpv(f,c);float vn=dot(v,n);float fn=cl(-d*K-vn*C,0,cap);V vt=v-n*vn;float s=len(vt);V g=n*fn-vt*(mu*fn/mx(s,.15f));bf(o,c,g);ff(f,c,-g);if(out)*out=g;return fn;}
// steering wheel: held by the dash frame, slides down its column when pushed hard
static V hub0={-1.86f,.925f,-.365f},cax={-.906f,.423f,0};static float RIM=.182f,stroke,colF,colCap=2600;static V hub,hax,hubv;static Q hubq;static int grip[2];static float bols[2];
/* the dash, and the steering column on it, may only move so far into the cabin; real columns are built not to follow the crushed front */
static Q rawQ;static void dashUp(int init){Fr&f=fr[1],&s=fr[0];if(!init)f.q=rawQ;frameUp(f,init);rawQ=f.q;if(init)return;V p=fpt(s,f.x0),d=rot(qc(s.q),f.x-p),e={cl(d.x,-.15f,.12f),cl(d.y,-.05f,.05f),cl(d.z,-.05f,.05f)};Q r=qm(qc(s.q),f.q);if(r.w<0)r={-r.x,-r.y,-r.z,-r.w};float h=__builtin_sqrtf(r.x*r.x+r.y*r.y+r.z*r.z),k=1;if(h>.06f)k=.06f/h;float m=len(d)>1e-6f?len(e)/len(d):1;if(m<.999f){V v0=fpv(s,f.x);f.v=v0+(f.v-v0)*m;f.x=p+rot(s.q,e);}if(k<1){r.x*=k;r.y*=k;r.z*=k;r.w=__builtin_sqrtf(1-r.x*r.x-r.y*r.y-r.z*r.z);f.q=qm(s.q,r);f.w=s.w+(f.w-s.w)*k;}}
static void wheelUp(){Fr&f=fr[1];hax=rot(f.q,cax);hub=fpt(f,hub0)-hax*stroke;hubv=fpv(f,hub);hubq=f.q;if(colF>colCap&&stroke<.09f)stroke+=(colF-colCap)*DT*2e-3f;colF=0;}
static void onWheel(V p,V g){ff(fr[1],p,g);colF-=dot(g,hax);}
static V sbD0={-2.70f,1.10f,-.665f},sbB0={-2.36f,.43f,-.155f},lbO0={-2.44f,.33f,-.61f};static V sS,sR,lL,lR;/* belt points on the body */static float bL0,lL0,bT,lT,pret;
static float beltN(float L,float&L0,float k,float lim){float f=(L-L0)*k;if(f<=0)return 0;if(f>lim){L0+=(f-lim)/k*.5f;f=lim;}return f;}
static float fireT=-1,sens;static int fired;static float touchT=-1;
static void dummy(){B&hd=b[HEAD],&ch=b[CHEST],&pe_=b[PELV];float cf=0;hd.F=hd.F;
  joints();Fr&S=fr[0],&D=fr[1],&Tb=fr[2];
  for(int i=0;i<ncp;i++){Cp&c=cp[i];B&o=b[c.b];V p=pt(o,c.p),q=pt(o,c.q);
    if(c.kind==3||c.kind==4||c.kind==2||c.kind==1){/* seat cushion and back */V seat={-2.25f,.385f,-.365f},n={-.16f,.987f,0};V fw=fpt(S,V{-1.95f,.4f,-.365f});if(c.kind!=1){if(p.x<fw.x+.05f)plane(o,p,c.r,S,seat,n,6e4f,900,9e3f,.4f);if(q.x<fw.x+.05f)plane(o,q,c.r,S,seat,n,6e4f,900,9e3f,.4f);}
      if(c.kind!=4){V bk={-2.41f,.50f,-.365f},m={.927f,.375f,0};if(c.kind==1){bk={-2.72f,1.18f,-.365f};m={1,0,0};}plane(o,p,c.r,S,bk,m,5e4f,700,2e4f,.3f);plane(o,q,c.r,S,bk,m,5e4f,700,2e4f,.3f);}}
    if(c.kind==5){int s=p.z>-.365f;V bp={-1.735f+bols[s],.62f,-.365f},m={-.92f,-.39f,0};float before=0;V g;float f=plane(o,p,c.r,D,bp,m,1.6e5f,600,5.5e3f,.4f,&g);if(f>2.6e3f&&bols[s]<.11f)bols[s]+=(f-2.6e3f)*DT*2.2e-3f;femur[s]=f;}
    if(c.kind==6||c.kind==10){V tp={-1.38f,.316f,-.365f},m={-.584f,.812f,0};if(c.kind==6){plane(o,p,c.r,Tb,tp,m,8e4f,500,8e3f,.5f);plane(o,q,c.r,Tb,tp,m,8e4f,500,8e3f,.5f);plane(o,p,c.r,S,V{-1.9f,.235f,-.365f},V{0,1,0},8e4f,500,8e3f,.5f);plane(o,q,c.r,S,V{-1.9f,.235f,-.365f},V{0,1,0},8e4f,500,8e3f,.5f);}}
    if(c.kind==1||c.kind==2||c.kind==9||c.kind==7){/* the rim, a ring */for(int e=0;e<2;e++){V x=e?q:p;if(e&&len(q-p)<.02f)break;V r=x-hub;float h=dot(r,hax);V ra=r-hax*h;float l=len(ra);V n;float d;V cpt;if(l>.03f){cpt=hub+ra*(RIM/l);V u=x-cpt;d=len(u);n=u*(1/mx(d,1e-6f));d-=c.r+.014f;if(d<0){V v=pv(o,cpt-o.x)-hubv;float f=cl(-d*9e4f-dot(v,n)*500,0,c.kind==1?5e3f:4e3f);V g=n*f;bf(o,cpt,g);onWheel(cpt,-g);if(c.kind==2)cf+=f*.7f;}}
        if(l<.09f+c.r&&(c.kind<3)){float dd=h-c.r-(fired?.0f:.03f);if(dd<0&&dd>-.2f){V v=pv(o,hub-o.x)-hubv;float f=c.kind==1?cl(-dd*7e4f-dot(v,hax)*350,0,7e3f):cl(-dd*1.6e5f-dot(v,hax)*700,0,1.1e4f);V g=hax*f;V cc=x-hax*c.r;bf(o,cc,g);onWheel(cc,-g);if(c.kind==2)cf+=f;}}}
      if(c.kind==1||c.kind==2){/* dashboard top as a block */V l=irot(D.q,p-D.x)+D.x0;V h={.20f,.085f,.70f},cc={-1.47f,.875f,0};V r=l-cc;V k={cl(r.x,-h.x,h.x),cl(r.y,-h.y,h.y),cl(r.z,-h.z,h.z)};V u=r-k;float d=len(u);if(d<c.r&&d>1e-4f){V n=rot(D.q,u*(1/d));V pp=p-n*c.r;V v=pv(o,pp-o.x)-fpv(D,pp);float f=c.kind==1?cl((c.r-d)*9e4f-dot(v,n)*400,0,9e3f):cl((c.r-d)*2e5f-dot(v,n)*900,0,1.8e4f);V g=n*f;bf(o,pp,g);ff(D,pp,-g);if(c.kind==2)cf+=f;}}}
  }
  /* hands on the wheel until something pulls them off */
  int h=0;for(int i=0;i<ncp;i++)if(cp[i].kind==8){Cp&c=cp[i];if(grip[h]){B&o=b[c.b];V a=nrm(cross(hax,V{0,0,1}));/* up along the rim */if(a.y<0)a=-a;V zz=cross(a,hax);V g0=hub+zz*((h?1.f:-1.f)*RIM*.96f*(zz.z>0?1.f:-1.f))+a*(.25f*RIM);V p=pt(o,c.p);V d=g0-p,v=hubv-pv(o,p-o.x);V f=d*9e3f+v*40;float l=len(f);if(l>420&&T>0)grip[h]=0;else{bf(o,p,f);onWheel(p,-f);}}h++;}
  /* belts: a strap from the pillar over the shoulder and across the chest to the buckle, and one over the lap */
  bT=lT=0;if(belt){float pu=fired?cl((T-fireT)/.007f,0,1):0;pret=pu;V d=fpt(fr[3],sbD0),bu=fpt(S,sbB0),lo=fpt(S,lbO0);V s=pt(ch,sS),r=pt(ch,sR);V u=d-s,w=bu-r;float l1=len(u),l2=len(w);float L=l1+l2;bT=beltN(L,bL0,8.0e4f,3600);float tt=bT;if(pu>0&&tt<1600*(1-cl((T-fireT-.012f)/.02f,0,1)))tt=1600;
    V vs=pv(ch,s-ch.x);float rate=-dot(vs-fr[3].v,u)/l1;if(tt>0)tt=cl(tt+rate*300,0,4000);bT=tt;V f1=u*(tt/l1),f2=w*(tt/l2);bf(ch,s,f1);ff(fr[3],d,-f1);bf(ch,r,f2);ff(S,bu,-f2);cf+=mx(0,-(f1.x+f2.x)*.55f);
    V a=pt(pe_,lL),c=pt(pe_,lR);u=lo-a;w=bu-c;l1=len(u);l2=len(w);L=l1+l2;lT=beltN(L,lL0,1.5e5f,9000);if(pu>0&&lT<900)lT=900;V va=pv(pe_,a-pe_.x)-S.v;float rt=-dot(va,u)/l1;if(lT>0)lT=mx(0,lT+rt*600);f1=u*(lT/l1);f2=w*(lT/l2);bf(pe_,a,f1);ff(S,lo,-f1);bf(pe_,c,f2);ff(S,bu,-f2);}
  chestF=cf;
}
// head against glass and roof: the sheet's own masses
static int hs_[2500],nhs;
static float headHits(){Cp*c=0;float tot=0;for(int i=0;i<ncp;i++)if(cp[i].kind==1){c=&cp[i];B&o=b[c->b];V p=pt(o,c->p);for(int q=0;q<nhs;q++){int k=hs_[q];V d=gp(k)-p;float l2=dot(d,d),R=c->r+.012f;if(l2>R*R)continue;float l=sq(l2)+1e-6f;V n=d*(1/l);V v=gv(k)-pv(o,gp(k)-o.x);float kk=ms[k]*.10f/(DT*DT);kk=mn(kk,3.0e4f);float f=mx(0,(R-l)*kk-dot(v,n)*ms[k]*3000);V g=n*f;af(k,g);bf(o,gp(k),-g);tot+=f;}}return tot;}

// ---- the airbag: two round sheets sewn at the edge, gas pumped in, two vent holes at the back
#ifndef VENT
#define VENT 4e-3f
#endif
#ifndef GASM
#define GASM 2.9f
#endif
#ifndef NCAP
#define NCAP 150.f
#endif
#define MT 2400
static int bt[MT][3],nbt,bagHub[160],nbh;static V bagL[800];static float gas,Vb,Pg,gasIn;static int nbag;static float bagF,bagHeadF;static int bagOn;
static const float RG=8.314f,TG=420,PA=101300;
static void bagStep(){if(!bag||!fired||T<fireT+.0015f)return;bagOn=1;float t=T-fireT-.0015f;
  float rate=t<.032f?(t<.006f?t/.006f:1)*GASM/.029f:0;gas+=rate*DT;V o=hub;float vol=0;V rig={0,0,0};
  for(int i=0;i<nbt;i++){V a=gp(bt[i][0])-o,c=gp(bt[i][1])-o,d=gp(bt[i][2])-o;vol+=dot(a,cross(c,d));}vol=mx(vol/6,3e-4f);Vb=vol;
  float p=gas*RG*TG/vol-PA;if(p>0){float rho=1.1f*(p+PA)/PA;float md=.62f*VENT*sq(2*rho*mn(p,8e4f));gas-=md/.029f*DT;}Pg=p;p=cl(p,-1500,1.5e5f);
  for(int i=0;i<nbt;i++){int*k=bt[i];V a=gp(k[0]),c=gp(k[1]),d=gp(k[2]);V n=cross(c-a,d-a)*(p/6);f4 g={n.x,n.y,n.z,0};F[k[0]]+=g;F[k[1]]+=g;F[k[2]]+=g;rig-=n*3;}
  /* the mouth of the bag is clamped to the hub */
  V e1=nrm(cross(hax,V{0,0,1})),e2=cross(hax,e1);
  onWheel(hub,rig*0);bagF=0;bagHeadF=0;V back={0,0,0};
  for(int q=0;q<nbag;q++){int i=NC+q;V x=gp(i),v=gv(i);V r=x-hub;float h=dot(r,hax);V ra=r-hax*h;float l=len(ra);
    if(h<.004f&&l<RIM+.03f){float k=ms[i]*.25f/(DT*DT);V vr=v-hubv;float f=(.004f-h)*k-dot(vr,hax)*ms[i]*8000;if(f>0&&h>-.12f){V g=hax*f-(vr-hax*dot(vr,hax))*(ms[i]*600);af(i,g);back-=g;}}
    af(i,(v-hubv)*(-ms[i]*(25+(t<.03f?60:0))));
  }onWheel(hub,back);
  for(int c=0;c<ncp;c++){Cp&k=cp[c];B&o_=b[k.b];V A=pt(o_,k.p),B_=pt(o_,k.q),ab_=B_-A;float L2=dot(ab_,ab_)+1e-9f;V mid=(A+B_)*.5f;float reach=sq(L2)*.5f+k.r;float Rr=k.r+.004f;V sum={0,0,0},tq={0,0,0};float tot=0;
    for(int q=0;q<nbag;q++){int i=NC+q;V x=gp(i);V dm=x-mid;if(dot(dm,dm)>(reach+.02f)*(reach+.02f))continue;float s=cl(dot(x-A,ab_)/L2,0,1);V n=x-A-ab_*s;float l2=dot(n,n);if(l2>=Rr*Rr)continue;float l=sq(l2)+1e-6f;n=n*(1/l);V r=x-o_.x,v=gv(i)-pv(o_,r);float K=ms[i]*.30f/(DT*DT),vn=dot(v,n);float f=cl((Rr-l)*K-vn*ms[i]*1.2e4f,0,NCAP);V vt=v-n*vn;float sp=len(vt);V g=n*f-vt*(mn(.35f*f/mx(sp,.02f),ms[i]*8000));af(i,g);sum-=g;tq-=cross(r,g);tot+=f;}
    o_.F+=sum;o_.T+=tq;if(k.kind==1){bagHeadF+=tot;if(tot>120&&touchT<0){touchT=T;event(3,A,o_.v,0);}}if(k.kind==2)bagF+=len(sum);}
  chestF+=bagF*.6f;
}
static void bagMouth(){if(!bagOn)for(int q=0;q<nbag;q++){V x=hub+rot(hubq,bagL[q]);P[NC+q]=(f4){x.x,x.y,x.z,0};U[NC+q]=(f4){hubv.x,hubv.y,hubv.z,0};}else for(int k=0;k<nbh;k++){int q=bagHub[k];V x=hub+rot(hubq,bagL[q]);P[NC+q]=(f4){x.x,x.y,x.z,0};U[NC+q]=(f4){hubv.x,hubv.y,hubv.z,0};}}

// ---- springs from bodies to the shell: engine mounts and suspension
struct Mt{int b,i;V l;V d0;V k;float cap;int on;V pl;};static Mt mt[200];static int nm;
static void mounts(){for(int q=0;q<nm;q++){Mt&m=mt[q];if(!m.on)continue;B&o=b[m.b];V r=rot(o.q,m.l),p=o.x+r;V d=gp(m.i)-p-m.d0-m.pl,v=gv(m.i)-pv(o,r);V f={d.x*m.k.x,d.y*m.k.y,d.z*m.k.z};float l=len(f);if(l>m.cap){V e={d.x*(1-m.cap/l),d.y*(1-m.cap/l),d.z*(1-m.cap/l)};m.pl+=e;f=f*(m.cap/l);if(len(m.pl)>.16f){m.on=0;continue;}}f+=v*(m.k.x*.0009f);bf(o,p,f);af(m.i,-f);}}

static float pCar0;static V vCar,pCar,acc;static int tele[400],nt_;static float vx0,aF,dv;static float pk;
static void teleUp(){f4 s=S4(0),u=S4(0);for(int i=0;i<nt_;i++){s+=P[tele[i]];u+=U[tele[i]];}float n=1.f/nt_;pCar={s[0]*n,s[1]*n,s[2]*n};V v={u[0]*n,u[1]*n,u[2]*n};float a=-(v.x-vCar.x)/DT;if(T>0)aF+=(a-aF)*DT/.0016f;vCar=v;}
static V lastH,lastC,avH,avC;static float hAcc[3],cAcc[3];static V hF,cF;
static int fold2=1;
/* the "no crumple zone" car: everything behind the bumper is dragged toward one common motion, as if it were cast in a single stiff block */
static int stiff;static float sw[MN];
static void rigid(){double m=0;V c={0,0,0},v={0,0,0};for(int i=0;i<NC;i++){float w=ms[i]*sw[i];m+=w;c+=gp(i)*w;v+=gv(i)*w;}float q=1/(float)m;c=c*q;v=v*q;V L={0,0,0};float a=0,b_=0,d=0,e=0,f=0,g=0;for(int i=0;i<NC;i++){float w=ms[i]*sw[i];if(w==0)continue;V r=gp(i)-c;L+=cross(r,gv(i)-v)*w;a+=w*(r.y*r.y+r.z*r.z);b_+=w*(r.x*r.x+r.z*r.z);d+=w*(r.x*r.x+r.y*r.y);e-=w*r.x*r.y;f-=w*r.x*r.z;g-=w*r.y*r.z;}
  float A=b_*d-g*g,B2=f*g-e*d,C=e*g-b_*f,det=1/(a*A+e*B2+f*C);V w={(A*L.x+B2*L.y+C*L.z)*det,(B2*L.x+(a*d-f*f)*L.y+(e*f-a*g)*L.z)*det,(C*L.x+(e*f-a*g)*L.y+(a*b_-e*e)*L.z)*det};
  for(int i=0;i<NC;i++){float k=sw[i]*.45f;if(k==0)continue;V t=v+cross(w,gp(i)-c);f4 u={t.x,t.y,t.z,0};U[i]+=(u-U[i])*S4(k);}}
X_(setStiff) void setStiff(int on){stiff=on;for(int i=0;i<NC;i++)sw[i]=cl((-.06f-P[i][0])/.24f,0,1);}
X_(step) void step(int n){for(;n--;){
  if(stp%24==0){pairs();bodyLists();}
  for(int i=0;i<N;i++)F[i]=(f4){0,-ms[i]*G,0,0};
  for(int i=0;i<4;i++)if(i!=1)frameUp(fr[i],0);dashUp(0);wheelUp();bagMouth();
  if((stp&1)==0){folds(2,0);contacts(2);}
  edges();welds();bodyHits();mounts();obstacle();
  {B&e=b[ENG];for(int k=0;k<12;k++){V l={(k<8?((k&1)?1.f:-1.f):1.f)*eh.x,(k<8?((k&2)?1.f:-1.f):(k&1?.5f:-.5f))*eh.y,(k<8?((k&4)?1.f:-1.f):(k&2?.5f:-.5f))*eh.z};hitBody(e,l,8e6f,1.2e5f,8e3f);}if(kind==2)hitBody(e,V{eh.x,0,cl(-e.x.z,-eh.z,eh.z)},8e6f,3e5f,2e4f);}
  for(int k=1;k<5;k++){B&o=b[k];/* tyre on the floor */float d=WR_-o.x.y;if(d>0){float f=mx(0,d*2.6e5f-o.v.y*2500);o.F.y+=f;}
    if(k<3){if(kind==2)continue;for(int s=-2;s<=2;s++){float a=s*.45f;V p=o.x+V{WR_*(1-.5f*a*a+.04f*a*a*a*a),WR_*(a-a*a*a/6),0};V n;float d2;if(kind==3){int c=ccell(p);d2=c<0?1:cx[c]-p.x;n={-1,0,0};}else d2=obs(p,n);if(d2<0){float x=-d2;float f=(x<.07f?x*1.5e5f:1.05e4f+(x-.07f)*1.2e6f)*(dot(o.v,n)>0?.25f:1)-dot(o.v,n)*900;f=cl(f,0,1.6e5f);o.F+=n*f;wallI-=n.x*f*DT;if(kind==3){int c=ccell(p);if(c>=0&&x>.02f)cx[c]+=(x-.02f)*.01f;}}}}}
  dummy();bagStep();headF=headHits();
  for(int i=0;i<N;i++)if(P[i][1]<.012f&&i<NC){P[i][1]=.012f;if(U[i][1]<0)U[i][1]=0;U[i][0]*=.999f;U[i][2]*=.999f;}
  f4 dt=S4(DT);for(int i=0;i<N;i++){U[i]+=F[i]*S4(im[i]*DT);P[i]+=U[i]*dt;}
  if(stiff&&(stp&1)==0)rigid();
  hF+=b[HEAD].F*b[HEAD].im;cF+=b[CHEST].F*b[CHEST].im;
  for(int i=0;i<nb;i++)bstep(b[i]);
  T+=DT;stp++;teleUp();{/* ribs give under load */float x=chestD;x+=(chestF-x*1.25e5f)/1800*DT;chestD=mx(0,x);}
  /* the crash computer: fires once the car has lost real speed and the front has folded further than a parking bump could fold it */
  if(!fired&&T>.002f){sens=pCar.x-pCar0;if((sens>.225f||aF>42*G)&&vx0-vCar.x>.9f){fired=1;fireT=T;event(2,hub,hubv,0);}}
}}

// ---- output: one packed picture per call
static short out[(MN)*4];static float fo[1400];
X_(outp) short*outp(){return out;}X_(foutp) float*foutp(){return fo;}X_(evp) float*evp(){return ev;}
X_(evn) int evn(){int n=nev;nev=0;return n;}
static float glassE[MN];
X_(frame) int frame(int n){step(n);float w=1.f/(n*DT);
  for(int i=0;i<N;i++)pe[i]=0;
  for(int i=0;i<ne;i++){E4&e=e_[i];for(int k=0;k<4;k++){float s=ab(e.L[k]/e.L0[k]-1);int a=e.a[k],c=e.b[k];pe[a]=mx(pe[a],s);pe[c]=mx(pe[c],s);}}
  for(int i=0;i<nh;i++){H4&h=h_[i];for(int k=0;k<4;k++){float s=h.pl[k]*.10f;int a=h.a[k],c=h.b[k];pe[a]=mx(pe[a],s);pe[c]=mx(pe[c],s);}}
  for(int i=0;i<N;i++){out[i*4]=(short)(cl(P[i][0]+1.f,-7.9f,7.9f)*4096);out[i*4+1]=(short)(cl(P[i][1],-7.9f,7.9f)*4096);out[i*4+2]=(short)(cl(P[i][2],-7.9f,7.9f)*4096);out[i*4+3]=(short)(cl(pe[i],0,1)*32000);}
  float*o=fo;for(int i=0;i<nb;i++){B&k=b[i];*o++=k.x.x;*o++=k.x.y;*o++=k.x.z;*o++=k.q.x;*o++=k.q.y;*o++=k.q.z;*o++=k.q.w;}
  o=fo+280;*o++=T;*o++=vCar.x;*o++=aF/G;*o++=pCar.x;*o++=wallI*w;*o++=len(hF)*(1.f/n)/G;*o++=len(cF)*(1.f/n)/G;*o++=chestD;*o++=femur[0];*o++=femur[1];*o++=bT;*o++=lT;*o++=Pg;*o++=Vb;*o++=fireT;*o++=touchT;*o++=stroke;*o++=bagHeadF;*o++=(float)broke;*o++=pret;*o++=(float)np;*o++=grip[0]+grip[1]*2;*o++=headF;*o++=gas;*o++=sens;
  o=fo+310;for(int i=0;i<4;i++){Fr&f=fr[i];V x=f.x-rot(f.q,f.x0);*o++=x.x;*o++=x.y;*o++=x.z;*o++=f.q.x;*o++=f.q.y;*o++=f.q.z;*o++=f.q.w;}*o++=hub.x;*o++=hub.y;*o++=hub.z;*o++=hubq.x;*o++=hubq.y;*o++=hubq.z;*o++=hubq.w;
  {V p[7]={fpt(fr[3],sbD0),pt(b[CHEST],sS),pt(b[CHEST],sR),fpt(fr[0],sbB0),pt(b[PELV],lR),pt(b[PELV],lL),fpt(fr[0],lbO0)};for(int i=0;i<7;i++){*o++=p[i].x;*o++=p[i].y;*o++=p[i].z;}}
  if(kind==3)for(int i=0;i<CY*CZ;i++)fo[400+i]=cx[i];
  wallI=0;hF=cF=V{0,0,0};return N;}

// ---- setting up, called from the page
X_(clear) void clear(){N=NC=ne=nr=nh=nhr=nw=nb=nj=ncp=nm=nbt=nbh=nbag=nhs=na=ncl=nt_=nev=broke=np=0;T=0;stp=0;fired=0;fireT=touchT=-1;sens=gas=Vb=Pg=stroke=colF=chestD=chestF=aF=wallI=bT=lT=0;bagOn=0;grip[0]=grip[1]=1;bols[0]=bols[1]=0;femur[0]=femur[1]=0;hF=cF=V{0,0,0};for(int i=0;i<MN;i++)deg[i]=0;for(int i=0;i<4;i++)for(int k=0;k<3;k++)fr[i].n[k]=0;for(int i=0;i<CY*CZ;i++)cx[i]=wx0;rs=7;}
X_(node) int node(float x,float y,float z,float m,float r,int p,int gi_,int gj_){int i=N++;P[i]=(f4){x,y,z,0};U[i]=S4(0);R0[i]={x,y,z};ms[i]=m;im[i]=1/m;rr[i]=mn(r,.034f);part_[i]=p;gi[i]=gi_;gj[i]=gj_;return i;}
X_(edge) void edge(int a,int c,float Fy,float k,float H,float cs_){V d=gp(a)-gp(c);er[nr++]={a,c,len(d),Fy,k,H,cs_};deg[a]++;deg[c]++;}
X_(edgeL) void edgeL(int a,int c,float L,float Fy,float k,float H,float cs_){er[nr++]={a,c,L,Fy,k,H,cs_};deg[a]++;deg[c]++;}
X_(fold) void fold(int a,int c,int d,int e,float k,float Mp){hr[nhr++]={a,c,d,e,k,Mp};}
X_(weld) void weld(int a,int c,float Fy,int pa,int pb){float L=len(gp(a)-gp(c));w_[nw++]={a,c,L,Fy,0,L,1,pa,pb};deg[a]++;deg[c]++;}
X_(body) int body(int q0){B&o=b[nb];float*f=in_;o.x={f[0],f[1],f[2]};o.q=qn({f[3],f[4],f[5],f[6]});o.m=f[7];o.im=1/f[7];o.I={f[8],f[9],f[10]};o.ii={1/f[8],1/f[9],1/f[10]};o.v=o.w=o.F=o.T=V{0,0,0};return nb++;}
X_(joint) void joint(int a,int c){float*f=in_;V p={f[0],f[1],f[2]};Jn&k=j[nj++];k.a=a;k.b=c;k.la=irot(b[a].q,p-b[a].x);k.lb=irot(b[c].q,p-b[c].x);k.qr=qm(qc(b[a].q),b[c].q);k.k=f[3];k.c=f[4];k.lim=f[5];k.k2=f[6];k.hin=irot(b[a].q,V{f[7],f[8],f[9]});
  /* rest pose is kept as D = A * qr */k.qr=qm(b[c].q,qc(b[a].q));}
X_(capsule) void capsule(int bi,int kd){float*f=in_;Cp&c=cp[ncp++];c.b=bi;c.kind=kd;c.p=irot(b[bi].q,V{f[0],f[1],f[2]}-b[bi].x);c.q=irot(b[bi].q,V{f[3],f[4],f[5]}-b[bi].x);c.r=f[6];}
X_(mount) void mount(int bi,int i,float kx,float ky,float cap,float preY){Mt&m=mt[nm++];m.b=bi;m.i=i;m.l=irot(b[bi].q,gp(i)-b[bi].x);m.d0={0,0,0};m.l=irot(b[bi].q,V{0,0,0});m.d0=gp(i)-b[bi].x;m.k={kx,ky,kx};m.cap=cap;m.on=1;m.pl={0,0,0};m.d0.y+=preY;}
X_(attach) void attach(int f,int k,int i){Fr&q=fr[f];if(q.n[k]<24)q.id[k][q.n[k]++]=i;}
X_(list) void list(int w,int i){if(w==0)act[na++]=i;else if(w==1)cl_[ncl++]=i;else if(w==2&&nhs<2500)hs_[nhs++]=i;else if(w==3&&nt_<400)tele[nt_++]=i;}
X_(carEnd) void carEnd(){NC=N;}
X_(bagNode) int bagNode(float m){V p={in_[0],in_[1],in_[2]};bagL[nbag++]=p;V x=hub0+p;return node(x.x,x.y,x.z,m,.01f,-1,0,0);}
X_(bagTri) void bagTri(int a,int c,int d){bt[nbt][0]=NC+a;bt[nbt][1]=NC+c;bt[nbt++][2]=NC+d;}X_(bagFix) void bagFix(int q){bagHub[nbh++]=q;}
X_(ready) void ready(float v0,int kd,int blt,int bg,float dt){DT=dt;kind=kd;belt=blt;bag=bg;
  for(int i=0;i<nr;i++){Er&e=er[i];float ks=mn(ms[e.a]/deg[e.a],ms[e.b]/deg[e.b])*.85f/(DT*DT);float k=mn(e.k,ks);int q=i>>2,l=i&3;E4&o=e_[q];o.a[l]=e.a;o.b[l]=e.b;o.k[l]=k;o.L[l]=o.L0[l]=e.L;o.lp[l]=len(gp(e.a)-gp(e.b));o.Fy[l]=e.Fy;o.H[l]=e.H*e.Fy/e.L;o.c[l]=k*(e.cs<1?.35f:.10f);o.cs[l]=e.cs;}
  ne=nr>>2;int left=nr&3;if(left){E4&o=e_[ne];for(int l=left;l<4;l++){o.a[l]=o.a[0];o.b[l]=o.b[0];o.k[l]=1e-6f;o.L[l]=o.L0[l]=o.lp[l]=o.L[0];o.Fy[l]=1e-6f;o.H[l]=0;o.c[l]=0;o.cs[l]=1;}ne++;}
  for(int i=0;i<nhr;i++){Hr&h=hr[i];float mm=mn(mn(ms[h.a],ms[h.b]),mn(ms[h.c],ms[h.d]));V e=gp(h.b)-gp(h.a);float A1=len(cross(gp(h.c)-gp(h.a),e)),A2=len(cross(gp(h.d)-gp(h.a),e)),L=len(e);float hm=mn(A1,A2)/L;float ks=mm*hm*hm*.06f/(4*DT*DT);int q=i>>2,l=i&3;H4&o=h_[q];o.a[l]=h.a;o.b[l]=h.b;o.c[l]=h.c;o.d[l]=h.d;o.k[l]=mn(h.k,ks);o.Mp[l]=h.Mp;o.cd[l]=o.k[l]*.8f;o.pl[l]=0;}
  nh=nhr>>2;left=nhr&3;if(left){H4&o=h_[nh];for(int l=left;l<4;l++){o.a[l]=o.a[0];o.b[l]=o.b[0];o.c[l]=o.c[0];o.d[l]=o.d[0];o.k[l]=1e-6f;o.Mp[l]=1e-9f;o.cd[l]=0;o.pl[l]=0;}nh++;}folds(0,1);
  for(int i=0;i<nw;i++){Wd&w=w_[i];w.k=mn(ms[w.a]/deg[w.a],ms[w.b]/deg[w.b])*.6f/(DT*DT);}
  for(int i=0;i<4;i++)if(i!=1)frameUp(fr[i],1);dashUp(1);vx0=v0;f4 u={v0,0,0,0};for(int i=0;i<N;i++)U[i]=u;for(int i=0;i<nb;i++)b[i].v={v0,0,0};vCar={v0,0,0};for(int i=0;i<4;i++)fr[i].v={v0,0,0};wheelUp();bagMouth();{float a=0;for(int i=0;i<nt_;i++)a+=P[tele[i]][0];pCar0=a/nt_;}
  B&ch=b[CHEST],&pl=b[PELV];float*f=in_;sS=irot(ch.q,V{f[0],f[1],f[2]}-ch.x);sR=irot(ch.q,V{f[3],f[4],f[5]}-ch.x);lL=irot(pl.q,V{f[6],f[7],f[8]}-pl.x);lR=irot(pl.q,V{f[9],f[10],f[11]}-pl.x);bL0=len(pt(ch,sS)-sbD0)+len(pt(ch,sR)-sbB0)+.025f;lL0=len(pt(pl,lL)-lbO0)+len(pt(pl,lR)-sbB0)+.012f;}
