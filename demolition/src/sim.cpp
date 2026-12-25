// Building demolition physics. Freestanding C++ -> WebAssembly. Units: metres, kilograms, seconds, newtons.
// Every column, beam, slab and wall is a rigid box. Boxes are held together by joints with the stiffness and strength of the
// section they stand for. Nothing is scripted: take a column away and its load has to find another way to the ground.
#define X(n) __attribute__((export_name(#n))) extern "C"
static inline float fsqrt(float x){return __builtin_sqrtf(x);}static inline float fab(float x){return __builtin_fabsf(x);}
static inline float mn(float a,float b){return a<b?a:b;}static inline float mx(float a,float b){return a>b?a:b;}static inline float cl(float x,float a,float b){return mn(mx(x,a),b);}
extern "C" void*memset(void*d,int c,unsigned long n){char*p=(char*)d;while(n--)*p++=c;return d;}
extern "C" void*memcpy(void*d,const void*s,unsigned long n){char*p=(char*)d;const char*q=(const char*)s;while(n--)*p++=*q++;return d;}
struct V{float x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static inline void operator+=(V&a,V b){a=a+b;}static inline void operator-=(V&a,V b){a=a-b;}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static inline float len(V a){return fsqrt(dot(a,a));}
struct Q{float x,y,z,w;};
static inline Q qm(Q a,Q b){return{a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w,a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z};}
static inline Q qc(Q q){return{-q.x,-q.y,-q.z,q.w};}
static inline Q qn(Q q){float l=1/fsqrt(q.x*q.x+q.y*q.y+q.z*q.z+q.w*q.w);return{q.x*l,q.y*l,q.z*l,q.w*l};}
static inline V rot(Q q,V v){V u={q.x,q.y,q.z};V t=cross(u,v)*2;return v+t*q.w+cross(u,t);}static inline V irot(Q q,V v){return rot(qc(q),v);}
#define NB 7000
#define NJ 14000
#define NC 60000
enum{GLASS=1,LOAD=2,FIX=4,LIGHT=8,SPLIT=16};
struct B{V x;Q q;V v,w,F,T;V h;float m,im;V ii;int fl,grp;float rad;V x0;Q q0;int gone,awake,mask,nk;float still,load,hit,adust;V pv;float peakA;int isl;};
static B b[NB];static int n;
struct J{int a,b;V la,lb,d0;Q qr;int ax;float kn,ks,kt,Nc,Nt,Vs,My,cn,ct,dmg,pl;int st,fa,fb,late;float tie;float N;};
static J j[NJ];static int nj;
struct C{int a,b;V ra,rb,n;float pen,k,c,ct,mu;};static C c[NC];static int nc;
static float in_[32];static float T;static float dt=1.f/30/22;static int sub;static const float G=9.81f;
static unsigned rs=1;static float rnd(){rs=rs*1664525u+1013904223u;return(rs>>8)*(1.f/16777216);}
// events: 0 charge, 1 joint broke, 2 hit, 3 glass, 4 crushed
static float ev[4096*8];static int nev;static void event(int t,int i,V x,V v,float e){if(nev<4096){float*o=ev+8*nev++;o[0]=t;o[1]=T;o[2]=x.x;o[3]=x.y;o[4]=x.z;o[5]=e;o[6]=i;o[7]=v.y;}}
static float gE,xE;static int broke;
struct Ch{int b;float t,kg;int done;};static Ch ch[1200];static int nch;
static int pre;// settling before the show: nothing breaks
// pairs that touch at rest never push on each other
#define HN 262144
static unsigned long long hs[HN];static unsigned long long key(int a,int bb){return a<bb?((unsigned long long)a<<20|bb)+1:((unsigned long long)bb<<20|a)+1;}
static int hfind(unsigned long long k,int ins){unsigned h=(unsigned)(k*0x9E3779B97F4A7C15ull>>40)&(HN-1);while(hs[h]){if(hs[h]==k)return 1;h=(h+1)&(HN-1);}if(ins)hs[h]=k;return 0;}
static void wake(int i){B&o=b[i];if(!o.awake&&!(o.fl&FIX)){o.awake=1;}o.still=0;}
// joints of each body
static int js[NB+1],jl[NJ*2];
// ---- joints
static void glass(int i,V v){B&o=b[i];if((o.fl&GLASS)&&!(o.mask&64)){o.mask|=64;event(3,i,o.x,v,len(o.h));}}
static void breakJ(J&k,float e){k.st=k.tie>0&&!pre?1:2;B&A=b[k.a],&Bb=b[k.b];if(k.fa>=0)A.mask|=1<<k.fa;if(k.fb>=0)Bb.mask|=1<<k.fb;broke++;wake(k.a);wake(k.b);V p=A.x+rot(A.q,k.la);event(1,k.a,p,(A.v+Bb.v)*.5f,e);glass(k.a,A.v);glass(k.b,Bb.v);}
static void joints(){
  for(int i=0;i<nj;i++){J&k=j[i];if(k.st==2)continue;B&A=b[k.a],&D=b[k.b];if(!(A.awake|D.awake))continue;
    if(A.gone|D.gone){k.st=2;if(!A.gone){if(k.fa>=0)A.mask|=1<<k.fa;wake(k.a);}if(!D.gone){if(k.fb>=0)D.mask|=1<<k.fb;wake(k.b);}continue;}
    V ra=rot(A.q,k.la),rb=rot(D.q,k.lb);V d=D.x+rb-A.x-ra+rot(A.q,k.d0);V vr=D.v+cross(D.w,rb)-A.v-cross(A.w,ra);if(A.awake!=D.awake&&!pre&&dot(vr,vr)>.02f){wake(k.a);wake(k.b);}
    if(k.st==1){d-=rot(A.q,k.d0); // concrete gone, only the steel bars still hang on: they pull, they don't push
      float l=len(d);if(l>.55f){k.st=2;continue;}if(l<1e-4f)continue;V u=d*(1/l);float f=mn(l*k.kn*.06f,k.tie);f+=dot(vr,u)*k.cn*.3f;if(f>k.tie){f=k.tie;k.pl+=dt;if(k.pl>.12f){k.st=2;continue;}}if(f<0)continue;V F=u*f;A.F+=F;D.F-=F;A.T+=cross(ra,F);D.T-=cross(rb,F);continue;}
    V ax=rot(A.q,V{k.ax==0?1.f:0,k.ax==1?1.f:0,k.ax==2?1.f:0});
    float dn=dot(d,ax),N=dn*k.kn;V ds=d-ax*dn;V S=ds*k.ks;
    Q r=qm(qc(A.q),D.q);r=qm(r,qc(k.qr));if(r.w<0){r.x=-r.x;r.y=-r.y;r.z=-r.z;r.w=-r.w;}V th={2*r.x,2*r.y,2*r.z};V M=th*k.kt;float ml=len(M);
    k.N=N;
    if(!pre){
      float rn=N<0?-N/k.Nc:N/k.Nt,rs_=len(S)/k.Vs;
      if(ml>k.My){ // the joint bends for good: a plastic hinge
        float over=(ml-k.My)/k.kt;k.pl+=over;Q dq={th.x*over/(2*ml/k.kt),th.y*over/(2*ml/k.kt),th.z*over/(2*ml/k.kt),1};k.qr=qn(qm(qn(dq),k.qr));M=M*(k.My/ml);}
      float s=rn*rn+rs_*rs_;if(s>1)k.dmg+=mn((s-1)*.12f,.34f);else if(k.dmg>0)k.dmg-=.002f;
      if(k.dmg>1||k.pl>.16f){breakJ(k,mn(fab(N)*.02f+ml*.05f,4e5f)*1e-3f);}
      A.load=mx(A.load,rn);D.load=mx(D.load,rn);}
    V F=ax*(N+dot(vr,ax)*k.cn)+S+(vr-ax*dot(vr,ax))*k.cn*.6f;
    V Tw=rot(A.q,M)+(D.w-A.w)*k.ct;
    A.F+=F;D.F-=F;A.T+=cross(ra,F)+Tw;D.T-=cross(rb,F)+Tw;}}
// ---- finding contacts: a grid of buckets, then box against box
#define GH 32768
static int gh[GH],gn[NB*24],gb[NB*24],ng;static V lo[NB],hi[NB];static const float CS=3.4f;
static inline int fl_(float x){int i=(int)x;return x<i?i-1:i;}static inline unsigned hc(int x,int y,int z){return((unsigned)x*73856093u^(unsigned)y*19349663u^(unsigned)z*83492791u)&(GH-1);}
static void axes(const B&o,V*a){float x=o.q.x,y=o.q.y,z=o.q.z,w=o.q.w;a[0]={1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)};a[1]={2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)};a[2]={2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)};}
static V Ax[NB][3];static const float SK=.02f;
static void addC(int a,int bb,V p,V nn,float pen,float mu){if(nc>=NC)return;C&o=c[nc++];o.a=a;o.b=bb;o.ra=p-b[a].x;o.rb=bb>=0?p-b[bb].x:V{0,0,0};o.n=nn;o.pen=pen;o.mu=mu;b[a].nk++;if(bb>=0)b[bb].nk++;}
// normal points from b to a
static int boxbox(int ia,int ib,int dry){B&A=b[ia],&D=b[ib];V*a=Ax[ia],*e=Ax[ib];V d=D.x-A.x;float ha[3]={A.h.x,A.h.y,A.h.z},hb[3]={D.h.x,D.h.y,D.h.z};float R[3][3],AR[3][3],da[3],db[3];
  for(int i=0;i<3;i++){da[i]=dot(d,a[i]);db[i]=dot(d,e[i]);}
  float best=1e9;int kind=-1,ii=0,jj=0;V N={0,0,0};
  for(int i=0;i<3;i++){for(int k=0;k<3;k++){R[i][k]=dot(a[i],e[k]);AR[i][k]=fab(R[i][k])+1e-5f;}float s=ha[i]+hb[0]*AR[i][0]+hb[1]*AR[i][1]+hb[2]*AR[i][2]-fab(da[i]);if(s<-SK)return 0;if(s<best){best=s;kind=0;ii=i;N=da[i]>0?a[i]*-1:a[i];}}
  for(int i=0;i<3;i++){float s=hb[i]+ha[0]*AR[0][i]+ha[1]*AR[1][i]+ha[2]*AR[2][i]-fab(db[i]);if(s<-SK)return 0;if(s<best*.97f-.001f){best=s;kind=1;ii=i;N=db[i]>0?e[i]*-1:e[i];}}
  if(dry)return best>-SK*.5f;
  float be=1e9;int ei=0,ek=0;V EN={0,0,0};
  for(int i=0;i<3;i++)for(int k=0;k<3;k++){float l2=1-R[i][k]*R[i][k];if(l2<.02f)continue;float il=1/fsqrt(l2);int i1=(i+1)%3,i2=(i+2)%3,k1=(k+1)%3,k2=(k+2)%3;float t=da[i2]*R[i1][k]-da[i1]*R[i2][k];float s=(ha[i1]*AR[i2][k]+ha[i2]*AR[i1][k]+hb[k1]*AR[i][k2]+hb[k2]*AR[i][k1]-fab(t))*il;if(s<-SK)return 0;if(s<be){be=s;ei=i;ek=k;V x=cross(a[i],e[k])*il;EN=dot(x,d)>0?x*-1:x;}}
  float mu=.6f;
  if(be<best*.9f-.004f){V pa=A.x,pb=D.x;for(int i=0;i<3;i++)if(i!=ei)pa+=a[i]*(dot(EN,a[i])>0?-ha[i]:ha[i]);for(int k=0;k<3;k++)if(k!=ek)pb+=e[k]*(dot(EN,e[k])>0?hb[k]:-hb[k]);
    V u=a[ei],v=e[ek],w=pb-pa;float uv=dot(u,v),q=1/mx(1-uv*uv,.01f),s=(dot(w,u)-uv*dot(w,v))*q,t=(uv*dot(w,u)-dot(w,v))*q;s=cl(s,-ha[ei],ha[ei]);t=cl(t,-hb[ek],hb[ek]);addC(ia,ib,(pa+u*s+pb+v*t)*.5f,EN,be,mu);return 1;}
  // face: clip the other box's most opposed face against the side planes
  B&P=kind==0?A:D,&I=kind==0?D:A;V*p=kind==0?a:e,*q=kind==0?e:a;float*hp=kind==0?ha:hb,*hi_=kind==0?hb:ha;V nr=kind==0?N*-1:N;/* outward from P */
  int f=0;float bd=-1;for(int i=0;i<3;i++){float t=fab(dot(q[i],nr));if(t>bd){bd=t;f=i;}}V fc=I.x+q[f]*(dot(q[f],nr)>0?-hi_[f]:hi_[f]);int f1=(f+1)%3,f2=(f+2)%3,p1=(ii+1)%3,p2=(ii+2)%3;V u=q[f1]*hi_[f1],v=q[f2]*hi_[f2];
  V po[16],pt[16];int m=4;po[0]=fc+u+v;po[1]=fc-u+v;po[2]=fc-u-v;po[3]=fc+u-v;
  for(int s=0;s<4&&m;s++){V pn=s<2?p[p1]:p[p2];if(s&1)pn=pn*-1;float lim=(s<2?hp[p1]:hp[p2])+dot(P.x,pn);int k=0;V x0=po[m-1];float d0=dot(x0,pn)-lim;for(int i=0;i<m;i++){V x1=po[i];float d1=dot(x1,pn)-lim;if((d0<0)!=(d1<0)&&k<15)pt[k++]=x0+(x1-x0)*(d0/(d0-d1));if(d1<=0&&k<15)pt[k++]=x1;x0=x1;d0=d1;}m=k;for(int i=0;i<m;i++)po[i]=pt[i];}
  float top=dot(P.x,nr)+hp[ii];int got=0;float dp[16];int id[16];for(int i=0;i<m;i++){float s=top-dot(po[i],nr);if(s>-SK){dp[got]=s;id[got++]=i;}}
  int st=got>4?1:0;if(!st){for(int i=0;i<got;i++)addC(ia,ib,po[id[i]],N,dp[i],mu);}
  else{ // keep four that spread widest
    int use[4]={0,0,0,0};float x[4]={-1e9,-1e9,-1e9,-1e9};for(int i=0;i<got;i++){V r=po[id[i]]-P.x;float s=dot(r,p[p1]),t=dot(r,p[p2]);float g[4]={s+t,s-t,-s+t,-s-t};for(int k=0;k<4;k++)if(g[k]>x[k]){x[k]=g[k];use[k]=i;}}
    for(int k=0;k<4;k++){int dup=0;for(int l=0;l<k;l++)if(use[l]==use[k])dup=1;if(!dup)addC(ia,ib,po[id[use[k]]],N,dp[use[k]],mu);}}
  return got;}
static int pairs;
static void grid(int all){for(int i=0;i<GH;i++)gh[i]=-1;ng=0;
  for(int i=0;i<n;i++){B&o=b[i];if(o.gone)continue;axes(o,Ax[i]);V*a=Ax[i];V e={fab(a[0].x)*o.h.x+fab(a[1].x)*o.h.y+fab(a[2].x)*o.h.z+SK,fab(a[0].y)*o.h.x+fab(a[1].y)*o.h.y+fab(a[2].y)*o.h.z+SK,fab(a[0].z)*o.h.x+fab(a[1].z)*o.h.y+fab(a[2].z)*o.h.z+SK};lo[i]=o.x-e;hi[i]=o.x+e;
    int x0=fl_(lo[i].x/CS),x1=fl_(hi[i].x/CS),y0=fl_(lo[i].y/CS),y1=fl_(hi[i].y/CS),z0=fl_(lo[i].z/CS),z1=fl_(hi[i].z/CS);
    for(int x=x0;x<=x1;x++)for(int y=y0;y<=y1;y++)for(int z=z0;z<=z1;z++){if(ng>=NB*24)return;unsigned h=hc(x,y,z);
      // look at everything already in this bucket
      int act=o.awake&&o.isl;for(int g=gh[h];g>=0;g=gn[g]){int k=gb[g];B&t=b[k];if(!all&&!(act||(t.awake&&t.isl)))continue;if((o.fl&FIX)&&(t.fl&FIX))continue;
        if(lo[i].x>hi[k].x||lo[k].x>hi[i].x||lo[i].y>hi[k].y||lo[k].y>hi[i].y||lo[i].z>hi[k].z||lo[k].z>hi[i].z)continue;
        // only in the one bucket that holds the low corner of the overlap
        if(fl_(mx(lo[i].x,lo[k].x)/CS)!=x||fl_(mx(lo[i].y,lo[k].y)/CS)!=y||fl_(mx(lo[i].z,lo[k].z)/CS)!=z)continue;
        if(all){if(boxbox(i,k,1))hfind(key(i,k),1);continue;}
        if(hfind(key(i,k),0))continue;pairs++;if(boxbox(i,k,0)){if(!t.awake)wake(k);if(!o.awake)wake(i);}}
      gb[ng]=i;gn[ng]=gh[h];gh[h]=ng++;}}}
static void contacts(){nc=0;pairs=0;for(int i=0;i<n;i++)b[i].nk=0;
  grid(0);
  for(int i=0;i<n;i++){B&o=b[i];if(o.gone||!o.awake||(o.fl&FIX)||!o.isl)continue;if(lo[i].y>.05f)continue;V*a=Ax[i];V x=a[0]*o.h.x,y=a[1]*o.h.y,z=a[2]*o.h.z;for(int k=0;k<8;k++){V p=o.x+(k&1?x:x*-1)+(k&2?y:y*-1)+(k&4?z:z*-1);if(p.y<SK)addC(i,-1,p,V{0,1,0},-p.y,.7f);}}
  float q=.24f/(dt*dt);auto ef=[&](B&o,V r,V nn,float&mt){V l=irot(o.q,cross(r,nn));float i1=o.im+l.x*l.x*o.ii.x+l.y*l.y*o.ii.y+l.z*l.z*o.ii.z,i2=o.im+dot(r,r)*mx(o.ii.x,mx(o.ii.y,o.ii.z)),k=1.f/mx(o.nk,2);mt=k/i2;return k/i1;};
  for(int i=0;i<nc;i++){C&o=c[i];float mt,m=ef(b[o.a],o.ra,o.n,mt);if(o.b>=0&&!(b[o.b].fl&FIX)){float m2,mm=ef(b[o.b],o.rb,o.n,m2);m=m*mm/(m+mm);mt=mt*m2/(mt+m2);}o.k=m*q;o.c=.5f*m/dt;o.ct=.5f*mt/dt;}}
static void press(){for(int i=0;i<nc;i++){C&o=c[i];B&A=b[o.a];V vr=A.v+cross(A.w,o.ra);B*D=o.b>=0?&b[o.b]:0;if(D)vr=vr-D->v-cross(D->w,o.rb);float vn=dot(vr,o.n);o.pen-=vn*dt;if(o.pen<=0)continue;float f=o.k*o.pen;if(vn>0)f*=mx(0,1-vn*1.4f);else f-=o.c*vn;if(f<=0)continue;
    V vt=vr-o.n*vn;float s=len(vt),ft=mn(o.mu*f,o.ct*s);V F=o.n*f;if(s>1e-5f)F-=vt*(ft/s);
    A.F+=F;A.T+=cross(o.ra,F);if(vn<-1.5f){float e=f*-vn*dt;A.hit+=e;if(D)D->hit+=e;}if(D){D->F-=F;D->T-=cross(o.rb,F);}}}
// ---- charges
static void fire(Ch&k){k.done=1;B&o=b[k.b];if(o.gone)return;o.gone=1;xE+=k.kg*4.6e6f;event(0,k.b,o.x,V{0,0,0},k.kg);
  for(int i=0;i<n;i++){B&t=b[i];if(t.gone||(t.fl&FIX))continue;V d=t.x-o.x;float r=len(d);if(r>11)continue;if((t.fl&GLASS)&&rnd()<1.5f-r*.12f)glass(i,d);if(t.fl&LIGHT&&r<6.5f){float s=k.kg*430/(1+r*r)*mn(4*t.h.x*t.h.y+4*t.h.z*t.h.y,9.f);wake(i);t.v+=d*(mn(s*t.im,9.f)/r);t.isl=1;}}
  for(int g=js[k.b];g<js[k.b+1];g++){J&q=j[jl[g]];wake(q.a);wake(q.b);}}
static void step(){
  if(!pre)for(int i=0;i<nch;i++)if(!ch[i].done&&T>=ch[i].t)fire(ch[i]);
  for(int i=0;i<n;i++){B&o=b[i];o.F={0,-G*o.m,0};o.T={0,0,0};}
  joints();if(!pre){if(sub%5==0)contacts();press();}
  float damp=pre?.996f:.99994f;
  for(int i=0;i<n;i++){B&o=b[i];if(!o.awake||o.gone||(o.fl&FIX)){o.v=o.w={0,0,0};continue;}
    o.v=(o.v+o.F*(o.im*dt))*damp;V tl=irot(o.q,o.T);V wl=irot(o.q,o.w);wl+=V{tl.x*o.ii.x,tl.y*o.ii.y,tl.z*o.ii.z}*dt;float ws=len(wl);if(ws>14)wl=wl*(14/ws);o.w=rot(o.q,wl)*(pre?.99f:.9997f);
    float s=len(o.v);if(s>70)o.v=o.v*(70/s);o.x+=o.v*dt;Q d={o.w.x*dt*.5f,o.w.y*dt*.5f,o.w.z*dt*.5f,1};o.q=qn(qm(d,o.q));}
  if(!pre)T+=dt;sub++;}
// ---- one picture frame = 22 steps
static short out_[NB*8];static float loadV[NB];
static void rec(){for(int i=0;i<n;i++){B&o=b[i];short*s=out_+i*8;s[0]=(short)(cl(o.x.x,-163,163)*200);s[1]=(short)(cl(o.x.y,-163,163)*200);s[2]=(short)(cl(o.x.z,-163,163)*200);Q q=o.q;s[3]=(short)(q.x*32767);s[4]=(short)(q.y*32767);s[5]=(short)(q.z*32767);s[6]=(short)(q.w*32767);int l=(int)(cl(o.gone?0:loadV[i],0,1.27f)*100);s[7]=(short)(l<<8|(o.mask&127)|(o.gone?128:0));}}
X(frame) int frame(){int act=0;
  for(int i=0;i<n;i++){B&o=b[i];o.load=0;if(!o.awake||o.gone)continue;if(!o.isl){V d=o.x-o.x0;if(dot(o.v,o.v)>.25f||dot(d,d)>.02f)o.isl=1;}}
  for(int k=0;k<22;k++)step();
  for(int i=0;i<n;i++){B&o=b[i];loadV[i]+=(o.load-loadV[i])*.5f;if(!o.awake||o.gone)continue;
    V a=(o.v-o.pv)*30;o.pv=o.v;if((o.fl&GLASS)&&dot(a,a)>45*45)glass(i,o.v);
    if(o.hit>o.m*2.5f&&o.hit>900)event(2,i,o.x,o.v,o.hit*1e-3f);o.hit=0;
    if(dot(o.v,o.v)<.12f&&dot(o.w,o.w)<.05f&&o.isl){o.still+=1.f/30;if(o.still>1.1f&&o.nk>0){o.awake=0;}}else o.still=0;if(o.awake&&o.isl&&dot(o.v,o.v)>.3f)act++;}
  rec();return act;}
// ---- interface
X(inp) float*inp(){return in_;}X(outp) short*outp(){return out_;}X(evp) float*evp(){return ev;}X(evn) int evn(){int k=nev;nev=0;return k;}
X(clear) void clear(){n=nj=nch=0;}
X(add) int add(){B&o=b[n];memset(&o,0,sizeof(B));float*f=in_;o.x={f[0],f[1],f[2]};o.q=qn(Q{f[3],f[4],f[5],f[6]});o.h={f[7],f[8],f[9]};o.m=f[10];o.im=1/o.m;o.fl=(int)f[11];o.grp=(int)f[12];V H=o.h*2;H={mx(H.x,.3f),mx(H.y,.3f),mx(H.z,.3f)};o.ii={12/(o.m*(H.y*H.y+H.z*H.z)),12/(o.m*(H.x*H.x+H.z*H.z)),12/(o.m*(H.x*H.x+H.y*H.y))};{float m=mn(o.ii.x,mn(o.ii.y,o.ii.z))*3.5f;o.ii={mn(o.ii.x,m),mn(o.ii.y,m),mn(o.ii.z,m)};}o.rad=len(o.h);o.awake=(o.fl&FIX)?0:1;return n++;}
X(join) int join(int a,int bb){J&k=j[nj];memset(&k,0,sizeof(J));float*f=in_;V p={f[0],f[1],f[2]};B&A=b[a],&D=b[bb];k.a=a;k.b=bb;k.la=irot(A.q,p-A.x);k.lb=irot(D.q,p-D.x);k.qr=qm(qc(A.q),D.q);
  // axis of the joint, given in world directions, as the nearest axis of piece a
  V w={f[3],f[4],f[5]};V l=irot(A.q,w);k.ax=fab(l.x)>fab(l.y)&&fab(l.x)>fab(l.z)?0:fab(l.y)>fab(l.z)?1:2;k.kn=f[6];k.ks=f[7];k.kt=f[8];k.Nc=f[9];k.Nt=f[10];k.Vs=f[11];k.My=f[12];k.tie=f[13];k.late=(int)f[14];
  float r=.55f;auto face=[&](V q,V h){float x=fab(q.x)/h.x,y=fab(q.y)/h.y,z=fab(q.z)/h.z,m=mx(x,mx(y,z));return m<r?-1:m==x?(q.x>0?0:1):m==y?(q.y>0?2:3):(q.z>0?4:5);};k.fa=face(k.la,A.h);k.fb=face(k.lb,D.h);return nj++;}
X(charge) void charge(int i,float t,float kg){if(nch<1200)ch[nch++]={i,t,kg,0};}
X(ready) void ready(int seed,int settle){rs=seed*7919+17;T=0;sub=0;nev=0;gE=xE=0;broke=0;memset(hs,0,sizeof(hs));
  // stiffness is cut where a light piece would ring faster than the time step can follow
  static float sum[NB][4];memset(sum,0,sizeof sum);
  for(int i=0;i<nj;i++){J&k=j[i];for(int s=0;s<2;s++){int g=s?k.b:k.a;V l=s?k.lb:k.la;B&o=b[g];float h=mx(k.kn,k.ks),e=k.kn*.7f;sum[g][3]+=h*o.im;sum[g][0]+=(e*(l.y*l.y+l.z*l.z)+k.kt)*o.ii.x;sum[g][1]+=(e*(l.x*l.x+l.z*l.z)+k.kt)*o.ii.y;sum[g][2]+=(e*(l.x*l.x+l.y*l.y)+k.kt)*o.ii.z;}}
  for(int i=0;i<n;i++)sum[i][3]+=mx(sum[i][0],mx(sum[i][1],sum[i][2]));
  float lim=1.15f/(dt*dt);for(int i=0;i<nj;i++){J&k=j[i];float s=1;if(!(b[k.a].fl&FIX))s=mn(s,lim/sum[k.a][3]);if(!(b[k.b].fl&FIX))s=mn(s,lim/sum[k.b][3]);k.kn*=s;k.ks*=s;k.kt*=s;float ma=b[k.a].fl&FIX?1e9f:b[k.a].m,mb=b[k.b].fl&FIX?1e9f:b[k.b].m,m=ma*mb/(ma+mb);k.cn=2*.08f*fsqrt(k.kn*m);float ia=b[k.a].fl&FIX?0:mx(b[k.a].ii.x,mx(b[k.a].ii.y,b[k.a].ii.z)),ib=b[k.b].fl&FIX?0:mx(b[k.b].ii.x,mx(b[k.b].ii.y,b[k.b].ii.z));k.ct=2*.10f*fsqrt(k.kt/(ia+ib));}
  for(int i=0;i<=n;i++)js[i]=0;for(int i=0;i<nj;i++){js[j[i].a+1]++;js[j[i].b+1]++;}for(int i=0;i<n;i++)js[i+1]+=js[i];static int at[NB];for(int i=0;i<n;i++)at[i]=js[i];for(int i=0;i<nj;i++){jl[at[j[i].a]++]=i;jl[at[j[i].b]++]=i;}
  grid(1);for(int i=0;i<nj;i++)hfind(key(j[i].a,j[i].b),1);
  for(int i=0;i<n;i++){b[i].x0=b[i].x;b[i].q0=b[i].q;}
  for(int i=0;i<nj;i++)if(j[i].late)j[i].kn*=.03f,j[i].ks*=.03f,j[i].kt*=.03f; // walls go on after the frame has settled
  pre=1;for(int i=0;i<settle;i++)step();pre=0;sub=0;
  // the building has found the forces that carry its weight. Put every piece back where it was drawn and keep those forces in the joints
  for(int i=0;i<nj;i++){J&k=j[i];B&A=b[k.a],&D=b[k.b];V d=D.x+rot(D.q,k.lb)-A.x-rot(A.q,k.la);k.d0=irot(A.q,d);Q rr=qm(qm(qc(A.q),D.q),qc(k.qr));if(k.late){k.kn/=.03f;k.ks/=.03f;k.kt/=.03f;k.d0=k.d0*.03f;if(rr.w<0)rr={-rr.x,-rr.y,-rr.z,-rr.w};rr=qn(Q{rr.x*.03f,rr.y*.03f,rr.z*.03f,1});}k.qr=qm(qc(rr),qm(qc(A.q0),D.q0));}
  for(int i=0;i<n;i++){B&o=b[i];o.v=o.w=o.pv={0,0,0};o.x=o.x0;o.q=o.q0;o.isl=0;}
  // one quiet frame to fill in the load each piece carries, then go to sleep where nothing is planned
  frame();T=0;for(int i=0;i<n;i++)loadV[i]=b[i].load;rec();nev=0;}
X(rest) void rest(int g){for(int i=0;i<n;i++)if(b[i].grp==g)b[i].awake=0;}
X(stat) float stat(int k){if(k==0)return broke;if(k==1)return nc;if(k==2)return pairs;if(k==3){float e=0;for(int i=0;i<n;i++)if(!b[i].gone&&!(b[i].fl&FIX))e+=b[i].m*G*(b[i].x0.y-b[i].x.y);return e;}if(k==4)return xE;if(k==5)return T;return 0;}
X(jf) float jf(int i,int k){J&o=j[i];return k==0?o.kn:k==1?o.kt:k==2?o.N:k==3?o.a:k==4?o.b:o.st;}
X(bodyf) float bodyf(int i,int k){B&o=b[i];return k==0?o.x.x:k==1?o.x.y:k==2?o.x.z:k==3?o.x0.x:k==4?o.x0.y:k==5?o.x0.z:k==6?loadV[i]:k==7?o.mask:k==8?o.gone:k==9?len(o.v):o.awake;}
