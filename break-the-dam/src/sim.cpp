// Dam physics. Freestanding C++ -> WebAssembly. Units: metres, kilograms, seconds, newtons.
// The dam is about 500 blocks of concrete, each a rigid box, held to its neighbours and to the rock by joints with the stiffness and
// strength of mass concrete. The lake pushes on every wet face. Nothing about how it breaks is scripted: weaken one spot and
// the push has to find another way to the valley walls. If it can't, the wall goes.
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
#define NB 1200
#define NJ 4000
#define NC 16000
enum{GLASS=1,LOAD=2,FIX=4,LIGHT=8,SPLIT=16};
struct B{V x;Q q;V v,w,F,T;V h;float m,im;V ii;int fl,grp;float rad;V x0;Q q0;int gone,awake,mask,nk;float still,load,hit,adust;V pv;float peakA;int isl;float str,area,t,head,wetv;int nb[4];float nd[4];};
static B b[NB];static int n;
struct J{int a,b;V la,lb,d0;Q qr;int ax;float kn,ks,kt,Nc,Nt,Vs,My,cn,ct,dmg,pl;int st,fa,fb,late;float tie;float N;};
static J j[NJ];static int nj;
struct C{int a,b;V ra,rb,n;float pen,k,c,ct,mu;};static C c[NC];static int nc;
static float in_[32];static float T;static float dt=1.f/660;static int sub;static const float G=9.81f;
static unsigned rs=1;static float rnd(){rs=rs*1664525u+1013904223u;return(rs>>8)*(1.f/16777216);}
// events: 1 joint broke, 2 hit
static float ev[4096*8];static int nev;static void event(int t,int i,V x,V v,float e){if(nev<4096){float*o=ev+8*nev++;o[0]=t;o[1]=T;o[2]=x.x;o[3]=x.y;o[4]=x.z;o[5]=e;o[6]=i;o[7]=v.y;}}
static int broke,live;static float ER=.0052f;
// the ground and the water, on grids handed over by the page
static float ter[330*1100],wat[170*550*4];static int tx,tz,wx,wz;static float tC,wC,tX,tZ,lake,gate;
static inline float th(float x,float z){float u=cl((x-tX)/tC-.5f,0,tx-1.01f),v=cl((z-tZ)/tC-.5f,0,tz-1.01f);int i=(int)u,k=(int)v;float s=u-i,t=v-k;float*p=ter+k*tx+i;return (p[0]*(1-s)+p[1]*s)*(1-t)+(p[tx]*(1-s)+p[tx+1]*s)*t;}
static inline float*wt(float x,float z){int i=(int)cl((x-tX)/wC,0,wx-1),k=(int)cl((z-tZ)/wC,0,wz-1);return wat+(k*wx+i)*4;}
// pairs that touch at rest never push on each other
#define HN 16384
static unsigned long long hs[HN];static unsigned long long key(int a,int bb){return a<bb?((unsigned long long)a<<20|bb)+1:((unsigned long long)bb<<20|a)+1;}
static float cut;static void hsclear(){for(int i=0;i<HN;i++)hs[i]=0;}
static int hfind(unsigned long long k,int ins){unsigned h=(unsigned)(k*0x9E3779B97F4A7C15ull>>40)&(HN-1);while(hs[h]){if(hs[h]==k)return 1;h=(h+1)&(HN-1);}if(ins)hs[h]=k;return 0;}
static void wake(int i){B&o=b[i];if(!o.awake&&!(o.fl&FIX)){o.awake=1;}o.still=0;}
// ---- joints: whole, then cracked (still pushes and grips, no longer pulls), then gone
static void breakJ(J&k,float e){k.st=1;broke++;wake(k.a);wake(k.b);V p=b[k.a].x+rot(b[k.a].q,k.la);event(1,k.a,p,b[k.a].v,e);}
static void joints(){
  for(int i=0;i<nj;i++){J&k=j[i];if(k.st==2)continue;B&A=b[k.a],&D=b[k.b];if(!(A.awake|D.awake))continue;
    V ra=rot(A.q,k.la),rb=rot(D.q,k.lb);V d=D.x+rb-A.x-ra;V vr=D.v+cross(D.w,rb)-A.v-cross(A.w,ra);
    V ax=rot(A.q,V{k.ax==0?1.f:0,k.ax==1?1.f:0,k.ax==2?1.f:0});
    float dn=dot(d,ax),N=dn*k.kn;V ds=d-ax*dn;V S=(ds-rot(A.q,k.d0))*k.ks;
    Q r=qm(qc(A.q),D.q);r=qm(r,qc(k.qr));if(r.w<0){r.x=-r.x;r.y=-r.y;r.z=-r.z;r.w=-r.w;}V th={2*r.x,2*r.y,2*r.z};V M=th*k.kt;float ml=len(M);
    float sgn=k.fa; // which way the axis points from a to b
    float pr=N*sgn; // above zero: being pulled apart
    k.N=pr;float w=mn(A.str,D.str);
    if(k.st==1){float sl=len(ds);if(sl>1.3f||pr>0&&dn*sgn>.5f){k.st=2;wake(k.a);wake(k.b);continue;}
      if(pr>=0)continue;if(-pr>k.Nc*w*1.1f){if(++k.late>5){k.st=2;wake(k.a);wake(k.b);event(1,k.a,A.x,A.v,500);continue;}}else k.late=0;float lim=-pr*(.03f+.72f*w),sf=len(S);if(sf>lim){V nd=ds-S*(lim/sf/k.ks);k.d0=irot(A.q,nd);S=S*(lim/sf);}
      float ml2=-pr*k.pl*.42f;if(ml>ml2&&ml>0){float over=(ml-ml2)/k.kt;Q dq={th.x*over*k.kt/(2*ml),th.y*over*k.kt/(2*ml),th.z*over*k.kt/(2*ml),1};k.qr=qn(qm(qn(dq),k.qr));M=M*(ml2/ml);}
      V F=ax*(N+dot(vr,ax)*k.cn)+S+(vr-ax*dot(vr,ax))*k.cn*.15f;V Tw=rot(A.q,M)+(D.w-A.w)*k.ct*.5f;A.F+=F;D.F-=F;A.T+=cross(ra,F)+Tw;D.T-=cross(rb,F)+Tw;continue;}
    float comp=pr<0?-pr:0;float rn=pr>0?pr/(k.Nt*w):comp/(k.Nc*w),rs_=len(S)/(k.Vs*w+comp*.8f),rm=mx(0,ml-comp*k.pl/6)/(k.My*w);
    float ld=rn+rm;ld=fsqrt(ld*ld+rs_*rs_);k.dmg=ld;A.load=mx(A.load,ld);D.load=mx(D.load,ld);
    if(live&&ld>1){k.late++;if(k.late>3){breakJ(k,mn((fab(N)+len(S))*1e-6f,900.f));}}else k.late=0;
    V F=ax*(N+dot(vr,ax)*k.cn)+S+(vr-ax*dot(vr,ax))*k.cn*.6f;
    V Tw=rot(A.q,M)+(D.w-A.w)*k.ct;
    A.F+=F;D.F-=F;A.T+=cross(ra,F)+Tw;D.T-=cross(rb,F)+Tw;}}
// ---- finding contacts: a grid of buckets, then box against box
#define GH 32768
static int gh[GH],gn[NB*30],gb[NB*30],ng;static V lo[NB],hi[NB];static const float CS=9.f;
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
  for(int i=0;i<n;i++){B&o=b[i];axes(o,Ax[i]);V*a=Ax[i];V e={fab(a[0].x)*o.h.x+fab(a[1].x)*o.h.y+fab(a[2].x)*o.h.z+SK,fab(a[0].y)*o.h.x+fab(a[1].y)*o.h.y+fab(a[2].y)*o.h.z+SK,fab(a[0].z)*o.h.x+fab(a[1].z)*o.h.y+fab(a[2].z)*o.h.z+SK};lo[i]=o.x-e;hi[i]=o.x+e;
    int x0=fl_(lo[i].x/CS),x1=fl_(hi[i].x/CS),y0=fl_(lo[i].y/CS),y1=fl_(hi[i].y/CS),z0=fl_(lo[i].z/CS),z1=fl_(hi[i].z/CS);
    for(int x=x0;x<=x1;x++)for(int y=y0;y<=y1;y++)for(int z=z0;z<=z1;z++){if(ng>=NB*30)return;unsigned h=hc(x,y,z);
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
  for(int i=0;i<n;i++){B&o=b[i];if(!o.awake||(o.fl&FIX)||!o.isl)continue;if(lo[i].y>th(o.x.x,o.x.z)+14)continue;V*a=Ax[i];V x=a[0]*o.h.x,y=a[1]*o.h.y,z=a[2]*o.h.z;for(int k=0;k<8;k++){V p=o.x+(k&1?x:x*-1)+(k&2?y:y*-1)+(k&4?z:z*-1);float g=th(p.x,p.z);if(p.y<g+SK){float e=tC;V nn={th(p.x-e,p.z)-th(p.x+e,p.z),2*e,th(p.x,p.z-e)-th(p.x,p.z+e)};nn=nn*(1/len(nn));addC(i,-1,p,nn,mn((g-p.y)*nn.y,1.2f),.75f);}}}
  float q=.24f/(dt*dt);auto ef=[&](B&o,V r,V nn,float&mt){V l=irot(o.q,cross(r,nn));float i1=o.im+l.x*l.x*o.ii.x+l.y*l.y*o.ii.y+l.z*l.z*o.ii.z,i2=o.im+dot(r,r)*mx(o.ii.x,mx(o.ii.y,o.ii.z)),k=1.f/mx(o.nk,2);mt=k/i2;return k/i1;};
  for(int i=0;i<nc;i++){C&o=c[i];float mt,m=ef(b[o.a],o.ra,o.n,mt);if(o.b>=0&&!(b[o.b].fl&FIX)){float m2,mm=ef(b[o.b],o.rb,o.n,m2);m=m*mm/(m+mm);mt=mt*m2/(mt+m2);}o.k=m*q;o.c=.5f*m/dt;o.ct=.5f*mt/dt;}}
static void press(){for(int i=0;i<nc;i++){C&o=c[i];B&A=b[o.a];V vr=A.v+cross(A.w,o.ra);B*D=o.b>=0?&b[o.b]:0;if(D)vr=vr-D->v-cross(D->w,o.rb);float vn=dot(vr,o.n);o.pen-=vn*dt;if(o.pen<=0)continue;float f=o.k*o.pen;if(vn>0)f*=mx(0,1-vn*1.4f);else f-=o.c*vn;if(f<=0)continue;
    V vt=vr-o.n*vn;float s=len(vt),ft=mn(o.mu*f,o.ct*s);V F=o.n*f;if(s>1e-5f)F-=vt*(ft/s);
    A.F+=F;A.T+=cross(o.ra,F);if(vn<-1.5f){float e=f*-vn*dt;A.hit+=e;if(D)D->hit+=e;}if(D){D->F-=F;D->T-=cross(o.rb,F);}}}
// ---- water: the lake leans on the upstream faces, the flood drags whatever it reaches
static void water(){for(int i=0;i<n;i++){B&o=b[i];if((o.fl&FIX)||!o.awake)continue;V d=o.x-o.x0;float moved=len(d);V dn=rot(o.q,V{0,0,1});
    if(moved<9){float top=o.x.y+o.h.y,bot=o.x.y-o.h.y;float hd=mn(top,lake)-bot;if(hd>0&&lake>bot){float dep=lake-(bot+hd*.5f);float ar=o.area*hd/(2*o.h.y);V f0=o.nk>0&&moved>2?dn*.7f:dn;o.F+=f0*(9810.f*dep*ar*(moved<1?1.f:(9-moved)*.125f)*gate);}}
    if(moved>1.5f){float*w=wt(o.x.x,o.x.z);float zt=w[3],sub_=cl((zt-(o.x.y-o.h.y))/(2*o.h.y),0,1);if(sub_>0){o.F.y+=o.m*G*.41f*sub_;V u={w[1],0,w[2]};V r=u-o.v;float l=len(r);float A=(o.h.x*o.h.y+o.h.y*o.h.z+o.h.x*o.h.z)*1.6f;float c=mn(550.f*A*l*sub_,o.m*4.f);o.F+=r*c;o.T-=o.w*(o.m*o.h.y*o.h.y*1.5f*sub_);}}}}
static void step(){
  for(int i=0;i<n;i++){B&o=b[i];o.F={0,-G*o.m,0};o.T={0,0,0};}
  water();joints();if(live){if(sub%6==0)contacts();press();}
  float damp=live?.99995f:.992f;
  for(int i=0;i<n;i++){B&o=b[i];if(!o.awake||(o.fl&FIX)){o.v=o.w={0,0,0};continue;}
    o.v=(o.v+o.F*(o.im*dt))*damp;V tl=irot(o.q,o.T);V wl=irot(o.q,o.w);wl+=V{tl.x*o.ii.x,tl.y*o.ii.y,tl.z*o.ii.z}*dt;float ws=len(wl);if(ws>3)wl=wl*(3/ws);o.w=rot(o.q,wl)*(live?.9997f:.99f);
    float s=len(o.v);if(s>60)o.v=o.v*(60/s);o.x+=o.v*dt;Q d={o.w.x*dt*.5f,o.w.y*dt*.5f,o.w.z*dt*.5f,1};o.q=qn(qm(d,o.q));}
  T+=dt;sub++;}
static float out_[NB*12];static float loadV[NB];
static void rec(){for(int i=0;i<n;i++){B&o=b[i];float*s=out_+i*12;s[0]=o.x.x;s[1]=o.x.y;s[2]=o.x.z;s[3]=loadV[i];s[4]=o.q.x;s[5]=o.q.y;s[6]=o.q.z;s[7]=o.q.w;for(int k=0;k<4;k++)s[8+k]=o.nd[k];}}
// one call = m small steps
X(run) int run(int m){int act=0;float tt=m*dt;
  for(int i=0;i<n;i++){B&o=b[i];o.load=0;if(!o.awake)continue;if(!o.isl){V d=o.x-o.x0;if(dot(d,d)>.09f)o.isl=1;}}
  for(int k=0;k<m;k++)step();
  float ke=0;for(int i=0;i<n;i++){B&o=b[i];if(o.fl&FIX)continue;if(o.awake)loadV[i]+=(o.load-loadV[i])*mn(1.f,tt*12);if(!o.awake)continue;ke+=o.m*dot(o.v,o.v);
    if(live&&o.hit>o.m*3.5f)event(2,i,o.x,o.v,o.hit*1e-6f);o.hit=0;
    if(live&&o.isl&&dot(o.v,o.v)<.15f&&dot(o.w,o.w)<.01f){o.still+=tt;if(o.still>1.5f&&o.nk>0)o.awake=0;}else o.still=0;if(o.isl&&dot(o.v,o.v)>.3f)act++;}
  if(live){ // water running past an open edge wears it away (much faster than in life)
    for(int i=0;i<n;i++){B&o=b[i];if(o.fl&FIX)continue;float s=0;for(int k=0;k<4;k++)if(o.nb[k]>=0){B&t=b[o.nb[k]];V d=t.x-t.x0;if(dot(d,d)>1.4f){float hd=lake-t.x0.y+t.h.y;if(hd>0)s=mx(s,hd);}}if(s>0){o.str=mx(.012f,o.str-gate*tt*s*ER);if(!o.awake&&!o.isl)wake(i);}}
    for(int i=0;i<nj;i++){J&k=j[i];float e=k.st?1:cl(1-mn(b[k.a].str,b[k.b].str),0,.8f)*.8f;for(int s=0;s<2;s++){B&o=b[s?k.b:k.a];int g=s?k.fb>>4:k.fb&15;if(g<4)o.nd[g]=mx(o.nd[g],e);}}}
  rec();if(live&&act==0&&ke<n*40.f&&broke){}return act;}
// ---- interface
X(inp) float*inp(){return in_;}X(outp) float*outp(){return out_;}X(evp) float*evp(){return ev;}X(evn) int evn(){int k=nev;nev=0;return k;}
X(clear) void clear(){n=nj=0;live=0;broke=0;T=0;sub=0;}
X(add) int add(){B&o=b[n];memset(&o,0,sizeof(B));float*f=in_;o.x={f[0],f[1],f[2]};o.q=qn(Q{f[3],f[4],f[5],f[6]});o.h={f[7],f[8],f[9]};o.m=f[10];o.im=1/o.m;o.fl=(int)f[11];o.grp=(int)f[12];o.area=f[13];o.str=1;for(int k=0;k<4;k++)o.nb[k]=-1;V H=o.h*2;H={mx(H.x,.3f),mx(H.y,.3f),mx(H.z,.3f)};o.ii={12/(o.m*(H.y*H.y+H.z*H.z)),12/(o.m*(H.x*H.x+H.z*H.z)),12/(o.m*(H.x*H.x+H.y*H.y))};{float m=mn(o.ii.x,mn(o.ii.y,o.ii.z))*3.5f;o.ii={mn(o.ii.x,m),mn(o.ii.y,m),mn(o.ii.z,m)};}o.rad=len(o.h);o.awake=(o.fl&FIX)?0:1;return n++;}
X(join) int join(int a,int bb){J&k=j[nj];memset(&k,0,sizeof(J));float*f=in_;V p={f[0],f[1],f[2]};B&A=b[a],&D=b[bb];k.a=a;k.b=bb;k.la=irot(A.q,p-A.x);k.lb=irot(D.q,p-D.x);k.qr=qm(qc(A.q),D.q);
  V w={f[3],f[4],f[5]};V l=irot(A.q,w);k.ax=fab(l.x)>fab(l.y)&&fab(l.x)>fab(l.z)?0:fab(l.y)>fab(l.z)?1:2;float c=k.ax==0?l.x:k.ax==1?l.y:l.z;k.fa=c>0?1:-1;
  k.kn=f[6];k.ks=f[7];k.kt=f[8];k.Nc=f[9];k.Nt=f[10];k.Vs=f[11];k.My=f[12];k.pl=f[13];int sa=(int)f[14],sb=(int)f[15];k.fb=sa|sb<<4;if(sa<4)A.nb[sa]=bb;if(sb<4)D.nb[sb]=a;return nj++;}
X(terp) float*terp(){return ter;}X(watp) float*watp(){return wat;}
X(fields) void fields(int a,int c,float C,int d,int e,float D,float x,float z){tx=a;tz=c;tC=C;wx=d;wz=e;wC=D;tX=x;tZ=z;}
X(level) void level(float y){lake=y;}
X(ready) void ready(){hsclear();rs=17;T=0;sub=0;nev=0;broke=0;live=0;gate=1;
  static float sum[NB];memset(sum,0,sizeof sum);
  for(int i=0;i<nj;i++){J&k=j[i];for(int s=0;s<2;s++){int g=s?k.b:k.a;V l=s?k.lb:k.la;B&o=b[g];float h=mx(k.kn,k.ks),e=k.kn;float im=mx(o.ii.x,mx(o.ii.y,o.ii.z));sum[g]+=h*o.im+(e*dot(l,l)*.6f+k.kt)*im;}}
  float lim=1.1f/(dt*dt),wo=1;for(int i=0;i<nj;i++){J&k=j[i];float s=1;if(!(b[k.a].fl&FIX))s=mn(s,lim/sum[k.a]);if(!(b[k.b].fl&FIX))s=mn(s,lim/sum[k.b]);wo=mn(wo,s);}cut=wo;
  // one factor for all, so the load still shares out the way it would
  for(int i=0;i<nj;i++){J&k=j[i];k.kn*=wo;k.ks*=wo;k.kt*=wo;float ma=b[k.a].fl&FIX?1e12f:b[k.a].m,mb=b[k.b].fl&FIX?1e12f:b[k.b].m,m=ma*mb/(ma+mb);k.cn=2*.10f*fsqrt(k.kn*m);float ia=b[k.a].fl&FIX?0:mx(b[k.a].ii.x,mx(b[k.a].ii.y,b[k.a].ii.z)),ib=b[k.b].fl&FIX?0:mx(b[k.b].ii.x,mx(b[k.b].ii.y,b[k.b].ii.z));k.ct=2*.10f*fsqrt(k.kt/(ia+ib));}
  for(int i=0;i<n;i++){b[i].x0=b[i].x;b[i].q0=b[i].q;}grid(1);for(int i=0;i<nj;i++)hfind(key(j[i].a,j[i].b),1);}
X(go) void go(){if(live)return;live=1;for(int i=0;i<n;i++){B&o=b[i];if(!(o.fl&FIX)){o.awake=1;}}for(int i=0;i<nj;i++)j[i].late=0;}
X(rest) void rest(int on){for(int i=0;i<n;i++)if(!(b[i].fl&FIX))b[i].awake=!on;}
// a crack: concrete within r of the point loses strength, most at the middle, and the wall takes a knock
X(crack) int crack(float x,float y,float z,float r,float pw,int knock){V p={x,y,z};int k=0,mi=-1;float ms=1e9;for(int i=0;i<n;i++){B&o=b[i];if(o.fl&FIX||o.isl)continue;V d=o.x-p;V l=irot(o.q,d);l.z=0;float s=len(l);if(s>r)continue;if(s<ms){ms=s;mi=i;}float g=1-s/r;o.str=mx(.03f,o.str*(1-pw*g));o.awake=1;k++;}if(mi>=0&&knock){B&o=b[mi];o.still=0;for(int i=0;i<nj;i++)if(j[i].a==mi||j[i].b==mi){if(!j[i].st)broke++;j[i].st=2;wake(j[i].a);wake(j[i].b);}event(1,mi,o.x,o.v,900);}return k;}
X(stat) float stat(int k){if(k==0)return broke;if(k==1)return nc;if(k==2)return cut;if(k==3){float m=0;for(int i=0;i<n;i++)if(!(b[i].fl&FIX))m=mx(m,loadV[i]);return m;}if(k==4){float m=0;for(int i=0;i<n;i++)if(!(b[i].fl&FIX))m=mx(m,len(b[i].x-b[i].x0));return m;}if(k==5)return T;if(k==6){int c=0;for(int i=0;i<n;i++)c+=b[i].isl;return c;}return 0;}
X(jf) float jf(int i,int k){J&o=j[i];return k==0?o.N:k==1?o.dmg:k==2?o.st:k==3?o.a:o.b;}
X(bodyf) float bodyf(int i,int k){B&o=b[i];return k==0?o.x.x:k==1?o.x.y:k==2?o.x.z:k==3?o.x0.x:k==4?o.x0.y:k==5?o.x0.z:k==6?loadV[i]:k==7?o.str:k==8?o.isl:k==9?len(o.v):o.awake;}
