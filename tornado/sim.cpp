// Tornado farm physics. Freestanding C++ -> WebAssembly. Units: metres, kilograms, seconds, newtons.
// Every building is a list of pieces held up by other pieces. Wind pressure loads each piece, the load is passed
// down through the joints to the ground, and a joint that carries more than it can hold lets go.
#define X(n) __attribute__((export_name(#n))) extern "C"
extern "C"{float m_sin(float);float m_cos(float);float m_exp(float);float m_log(float);}
static inline float fsqrt(float x){return __builtin_sqrtf(x);}static inline float fabs_(float x){return __builtin_fabsf(x);}
static inline float mn(float a,float b){return a<b?a:b;}static inline float mx(float a,float b){return a>b?a:b;}static inline float cl(float x,float a,float b){return mn(mx(x,a),b);}
extern "C" void*memset(void*d,int c,unsigned long n){char*p=(char*)d;while(n--)*p++=c;return d;}
extern "C" void*memcpy(void*d,const void*s,unsigned long n){char*p=(char*)d;const char*q=(const char*)s;while(n--)*p++=*q++;return d;}
struct V{float x,y,z;};
static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}static V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static void operator+=(V&a,V b){a=a+b;}static void operator-=(V&a,V b){a=a-b;}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static float len(V a){return fsqrt(dot(a,a));}
static V norm(V a){float l=len(a);return l>1e-9f?a*(1/l):V{0,1,0};}
struct Q{float x,y,z,w;};
static Q qm(Q a,Q b){return{a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w,a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z};}
static Q qn(Q q){float l=1/fsqrt(q.x*q.x+q.y*q.y+q.z*q.z+q.w*q.w);return{q.x*l,q.y*l,q.z*l,q.w*l};}
static V rot(Q q,V v){V u={q.x,q.y,q.z};V t=cross(u,v)*2;return v+t*q.w+cross(u,t);}static V irot(Q q,V v){return rot(Q{-q.x,-q.y,-q.z,q.w},v);}
struct M{V a,b,c;};static V mul(const M&m,V v){return{dot(m.a,v),dot(m.b,v),dot(m.c,v)};}
static Q axq(V a,float t){float s=m_sin(t*.5f);return{a.x*s,a.y*s,a.z*s,m_cos(t*.5f)};}
#define NP 3000
#define NS 4
enum{PANEL=1,CLAD=2,FRAME=4,DRAG=8,SOFT=16,FRAGILE=32,LOOSE=64,ROUND=128,FIXED=256,NOHIT=512,SPIN=1024,BRACED=2048,BRACE=4096};
struct P{V x0;Q q0;V h;float m,area,cd,vf;int fl,bld,flex,sup[NS];float cap[NS],dmg[NS];unsigned char al[NS];int st,body;V lx;Q lq;V F,imp;float cover,strain,age;V Fa;float hitJ;};
static P p[NP];static int n;
static float in_[24];              // staging area for one piece coming from JS
static float pose[NP*7],prev[NP*7],shown[NP*2];static int depS[NP+1],dep[NP*NS];
struct B{V x;Q q;V v,w,a;float im;M Ib;M Iw;int on,cnt;float still,age;int asleep,touch;};
static B b[NP];static int fr[NP],nfr;static int mem[NP],mnext[NP];  // members as linked list
struct Bl{float open,cpi,ext,extA,brace,braceA;};static Bl bl[16];
struct Fx{V base;float H,k,lx,lz,vx,vz;};static Fx fx[64];static int nfx;
static V hub;static float spinA,spinW;static V spinAx={0,0,1};
static float ev[512*6];static int nev;static void event(int t,int i,V x,float m){if(nev<512){float*e=ev+6*nev++;e[0]=t;e[1]=i;e[2]=x.x;e[3]=x.y;e[4]=x.z;e[5]=m;}}
static float T;static V tw={-60,0,-60},tv,top;static float Vs,R=12,Vm;static const float UI=.45f,Z0=8;static int calib;static float calV;static V calD;
static unsigned rs=1;static float rnd(){rs=rs*1664525u+1013904223u;return (rs>>8)*(1.f/16777216);}static float gauss(){float s=0;for(int i=0;i<6;i++)s+=rnd();return (s-3)*1.414f;}
// ---- the wind: one-cell vortex, swirl and inflow ~ 2r/(1+r^2), updraft from conservation of mass
static float grnd(float y){return cl(m_log(1+mx(y,0)/.05f)/3.714f,0,1);}
static V wind(V x,int turb){
  if(calib)return calD*calV;
  float y=mx(x.y,0),k=cl(y/150,0,1);V c=tw+(top-tw)*(k*k);float dx=x.x-c.x,dz=x.z-c.z,rr=fsqrt(dx*dx+dz*dz)+1e-3f,r=rr/R,g=2*r/(1+r*r),e=m_exp(-y/Z0),gr=grnd(y);
  float vt=Vm*g*gr,vr=-UI*Vm*g*e*gr,s=1/(1+r*r),w=Vm*UI*4*s*s*Z0*(1-e)/R*cl((130-y)/50,0,1);dx/=rr;dz/=rr;
  V u={dx*vr+dz*vt,w,dz*vr-dx*vt};
  if(turb){float a=.10f*len(u);u.x+=a*(m_sin(x.x*.31f+x.y*.4f+T*5.1f)*.6f+m_sin(x.z*.83f-T*11.f)*.4f);u.z+=a*(m_sin(x.z*.29f-x.y*.37f+T*4.3f)*.6f+m_sin(x.x*.77f+T*9.7f)*.4f);u.y+=a*(m_sin(x.x*.41f+x.z*.35f+T*7.3f));}
  return u;}
static float gust(V x){return calib?1:.93f+.07f*m_sin(x.x*.13f+x.z*.17f+T*2.1f)*m_sin(T*.9f+x.z*.05f);}
static float cpWall(float c){return c>0?-.7f+1.5f*c:-.7f-.2f*c;} // windward +0.8, side -0.7, lee -0.5
static float cpe(V nw,V d){float hh=fsqrt(nw.x*nw.x+nw.z*nw.z),up=cl(nw.y,0,1);float c=hh>1e-4f?-(nw.x*d.x+nw.z*d.z)/hh:0;if(nw.y<-.3f)return .3f;return cpWall(c)*(1-up)-1.0f*up;}
// ---- loads on everything still standing
static void loads(){
  for(int i=0;i<16;i++){bl[i].open=0;bl[i].cpi=0;}
  for(int i=0;i<n;i++){p[i].F=p[i].imp;p[i].imp={0,0,0};p[i].cover=0;}
  if(!calib){for(int i=0;i<16;i++)bl[i].ext=bl[i].brace=0;
    for(int i=0;i<n;i++){P&a=p[i];if(a.st)continue;if(a.fl&PANEL&&a.bld)bl[a.bld].ext+=a.area;if(a.fl&BRACE)bl[a.bld].brace+=1;}}
  for(int i=0;i<n;i++){P&a=p[i];if((a.fl&PANEL)&&a.bld&&a.st){V u=wind(a.x0,0);V nw=rot(a.q0,V{0,0,1});u.y=0;bl[a.bld].open+=a.area;bl[a.bld].cpi+=a.area*cpe(nw,norm(u));}}
  for(int i=0;i<16;i++)bl[i].cpi=(.18f*4+bl[i].cpi)/(4+bl[i].open);
  for(int i=0;i<n;i++){P&a=p[i];if(!a.st&&(a.fl&CLAD))for(int k=0;k<NS;k++)if(a.al[k]&&a.sup[k]>=0)p[a.sup[k]].cover+=a.area;}
  for(int i=n-1;i>=0;i--){P&a=p[i];if(a.st||(a.fl&FIXED))continue;
    V u=wind(a.x0,0);u=u*gust(a.x0);V uh={u.x,0,u.z};float V2=dot(uh,uh),q=.6125f*V2;V d=norm(uh);
    if(a.fl&(PANEL|CLAD)){V nw=rot(a.q0,V{0,0,1});float c=cpe(nw,d),f;if(a.fl&CLAD)f=-c;else{float un=1-cl(a.cover/a.area,0,1);f=-c*un+bl[a.bld].cpi;}a.F+=nw*(f*q*a.area);}
    else {float sh=1;if(a.bld)sh=a.fl&FRAME?(calib?.15f:mx(.15f,1-bl[a.bld].ext/bl[a.bld].extA)):1;a.F+=d*(q*a.cd*a.area*sh);}
    a.F.y-=a.m*9.81f*.85f;
    int c=0;for(int k=0;k<NS;k++)c+=a.al[k];if(!c)continue;
    V f=a.F*(1.f/c);float worst=0;
    for(int k=0;k<NS;k++)if(a.al[k]){int s=a.sup[k];V dr;if(a.fl&(CLAD|PANEL))dr=s>=0&&(a.fl&CLAD||a.q0.w>2)?rot(a.q0,V{0,0,1}):V{0,1,0};else dr={0,1,0};
      if(a.fl&CLAD)dr=rot(a.q0,V{0,0,1});
      float t=dot(f,dr);V sv=f-dr*t;if(t<0)t*=-.15f;float dem=fsqrt(t*t+.4f*dot(sv,sv));
      if(calib){if(dem>a.cap[k])a.cap[k]=dem;}
      else{float cap=a.cap[k];if((a.fl&BRACED)&&a.bld&&bl[a.bld].braceA>0)cap*=.60f+.40f*bl[a.bld].brace/bl[a.bld].braceA;
        float x=dem/cap;if(x>worst)worst=x;if(x>1)a.dmg[k]+=mn((x*x-1)*.0083f/.13f,.5f+rnd()*.5f);}
      if(s>=0)p[s].F+=f;}
    a.strain=worst;}
}
// ---- free bodies
static int newBody(){int i=fr[--nfr];memset(&b[i],0,sizeof(B));b[i].on=1;mem[i]=-1;b[i].q={0,0,0,1};return i;}
static void freeBody(int i){b[i].on=0;fr[nfr++]=i;}
static void pwp(P&a,V&x,Q&q){if(a.st==1){B&o=b[a.body];x=o.x+rot(o.q,a.lx);q=qm(o.q,a.lq);}else{x=a.x0;q=a.q0;}}
static void world(B&o){V e[3]={{1,0,0},{0,1,0},{0,0,1}},c[3];for(int i=0;i<3;i++)c[i]=rot(o.q,mul(o.Ib,irot(o.q,e[i])));o.Iw={{c[0].x,c[1].x,c[2].x},{c[0].y,c[1].y,c[2].y},{c[0].z,c[1].z,c[2].z}};}
// make a body out of a list of pieces with given world poses
static V tx[NP];static Q tq[NP];
static int build(int*L,int c,V v,V w,V at){int k=newBody();B&o=b[k];float m=0;V cx={0,0,0};for(int i=0;i<c;i++){P&a=p[L[i]];m+=a.m;cx+=tx[L[i]]*a.m;}cx=cx*(1/m);o.x=cx;o.im=1/m;o.cnt=c;
  float I[6]={0,0,0,0,0,0};
  for(int i=0;i<c;i++){P&a=p[L[i]];V r=tx[L[i]]-cx;a.st=1;a.body=k;a.lx=r;a.lq=tq[L[i]];a.age=0;mnext[L[i]]=mem[k];mem[k]=L[i];
    V H={mx(a.h.x,.08f),mx(a.h.y,.08f),mx(a.h.z,.08f)};float d[3]={a.m/3*(H.y*H.y+H.z*H.z),a.m/3*(H.x*H.x+H.z*H.z),a.m/3*(H.x*H.x+H.y*H.y)};V ax[3]={rot(a.lq,V{1,0,0}),rot(a.lq,V{0,1,0}),rot(a.lq,V{0,0,1})};
    for(int j=0;j<3;j++){I[0]+=d[j]*ax[j].x*ax[j].x;I[1]+=d[j]*ax[j].y*ax[j].y;I[2]+=d[j]*ax[j].z*ax[j].z;I[3]+=d[j]*ax[j].x*ax[j].y;I[4]+=d[j]*ax[j].x*ax[j].z;I[5]+=d[j]*ax[j].y*ax[j].z;}
    float rr=dot(r,r);I[0]+=a.m*(rr-r.x*r.x);I[1]+=a.m*(rr-r.y*r.y);I[2]+=a.m*(rr-r.z*r.z);I[3]-=a.m*r.x*r.y;I[4]-=a.m*r.x*r.z;I[5]-=a.m*r.y*r.z;}
  float A=I[1]*I[2]-I[5]*I[5],Bb=I[4]*I[5]-I[3]*I[2],C=I[3]*I[5]-I[4]*I[1],D=1/(I[0]*A+I[3]*Bb+I[4]*C);
  o.Ib={{A*D,Bb*D,C*D},{Bb*D,(I[0]*I[2]-I[4]*I[4])*D,(I[3]*I[4]-I[0]*I[5])*D},{C*D,(I[3]*I[4]-I[0]*I[5])*D,(I[0]*I[1]-I[3]*I[3])*D}};
  o.w=w;o.v=v+cross(w,cx-at);world(o);return k;}
static int lst[NP],inC[NP],stk[NP],chg;
static void shatter(int i,V x){P&a=p[i];a.st=2;for(int k=0;k<NS;k++)a.al[k]=0;for(int d=depS[i];d<depS[i+1];d++){P&c=p[dep[d]];for(int k=0;k<NS;k++)if(c.sup[k]==i)c.al[k]=0;}event(3,i,x,1);}
static void letgo(int r){ // piece r lost its last support: it goes, with everything only it was holding
  if(p[r].fl&FRAGILE){shatter(r,p[r].x0);return;}
  int c=0;lst[c++]=r;inC[r]=1;
  for(int i=0;i<c;i++)for(int d=depS[lst[i]];d<depS[lst[i]+1];d++){int j=dep[d];if(inC[j]||p[j].st)continue;int in=0,out=0;for(int k=0;k<NS;k++)if(p[j].al[k]){if(p[j].sup[k]>=0&&inC[p[j].sup[k]])in++;else out++;}
    if(in&&!out){inC[j]=1;lst[c++]=j;}}
  for(int i=0;i<c;i++)for(int d=depS[lst[i]];d<depS[lst[i]+1];d++){int j=dep[d];if(!inC[j]&&!p[j].st)for(int k=0;k<NS;k++)if(p[j].sup[k]>=0&&inC[p[j].sup[k]])p[j].al[k]=0;}
  V w={0,0,0},v={0,0,0};for(int i=0;i<c;i++){int j=lst[i];tx[j]={pose[j*7],pose[j*7+1],pose[j*7+2]};tq[j]={pose[j*7+3],pose[j*7+4],pose[j*7+5],pose[j*7+6]};if(p[j].fl&SPIN)w=spinAx*spinW;}
  event(1,r,p[r].x0,c);build(lst,c,v,w,tx[r]);for(int i=0;i<c;i++)inC[lst[i]]=0;chg=1;}
static void resplit(int k){ // some joints inside a flying cluster broke: cut it into connected parts
  B o=b[k];int L[NP/2],c=0;for(int i=mem[k];i>=0&&c<NP/2;i=mnext[i]){L[c++]=i;pwp(p[i],tx[i],tq[i]);inC[i]=1;}
  static int comp[NP];int nc=0;freeBody(k);
  for(int i=0;i<c;i++)if(inC[L[i]]==1){nc++;int s=0;stk[s++]=L[i];inC[L[i]]=2;int m=0;while(s){int a=stk[--s];comp[m++]=a;
      for(int k2=0;k2<NS;k2++)if(p[a].al[k2]&&p[a].sup[k2]>=0&&inC[p[a].sup[k2]]==1){inC[p[a].sup[k2]]=2;stk[s++]=p[a].sup[k2];}
      for(int d=depS[a];d<depS[a+1];d++){int j=dep[d];if(inC[j]==1)for(int k2=0;k2<NS;k2++)if(p[j].sup[k2]==a&&p[j].al[k2]){inC[j]=2;stk[s++]=j;break;}}}
    int nb=build(comp,m,o.v,o.w,o.x);b[nb].age=o.age;}
  for(int i=0;i<c;i++)inC[L[i]]=0;}
// ---- contacts
struct C{int a,b,pa,pb;V x,n,t1,t2;float d,jn,j1,j2,mnn,m1,m2,bias;};static C ct[12000];static int nc;
#define GN 120
static int gh[GN*GN],gnx[40000],gid[40000],ng;static int stamp[NP],sc;
static float effm(int k,V r,V nn){B&o=b[k];V c=cross(r,nn);return o.im+dot(c,mul(o.Iw,c));}
static void addc(int a,int bb,int pa,int pb,V x,V nn,float d){if(nc>=12000)return;C&c=ct[nc++];c.a=a;c.b=bb;c.pa=pa;c.pb=pb;c.x=x;c.n=nn;c.d=d;c.jn=c.j1=c.j2=0;c.t1=norm(fabs_(nn.y)<.9f?cross(nn,V{0,1,0}):cross(nn,V{1,0,0}));c.t2=cross(nn,c.t1);
  V ra=x-b[a].x;float k=effm(a,ra,nn),k1=effm(a,ra,c.t1),k2=effm(a,ra,c.t2);V vr=b[a].v+cross(b[a].w,ra);if(bb>=0){V rb=x-b[bb].x;k+=effm(bb,rb,nn);k1+=effm(bb,rb,c.t1);k2+=effm(bb,rb,c.t2);vr=vr-b[bb].v-cross(b[bb].w,rb);b[bb].touch=1;if(b[bb].asleep&&dot(vr,vr)>2)b[bb].asleep=0,b[bb].still=0;}
  c.mnn=1/k;c.m1=1/k1;c.m2=1/k2;float vn=dot(vr,nn);c.bias=mn(mx(d-.01f,0)*18,1.6f)-(vn<-2?.12f*vn:0);b[a].touch=1;}
static int inbox(P&t,V x,Q q,V w,float pad,V&nn,float&d){V l=irot(q,w-x);float ax=t.h.x+pad-fabs_(l.x),ay=t.h.y+pad-fabs_(l.y),az=t.h.z+mx(pad,.05f)-fabs_(l.z);if(ax<0||ay<0||az<0)return 0;
  V e;if(az<=ax&&az<=ay){d=az;e={0,0,l.z>0?1.f:-1.f};}else if(ax<=ay){d=ax;e={l.x>0?1.f:-1.f,0,0};}else{d=ay;e={0,l.y>0?1.f:-1.f,0};}nn=rot(q,e);return 1;}
static int pts(P&a,V*o){if(a.fl&ROUND){for(int i=0;i<10;i++){float t=i*.6283185f;V c={0,m_cos(t)*a.h.y,m_sin(t)*a.h.z};o[i*2]=c+V{a.h.x,0,0};o[i*2+1]=c-V{a.h.x,0,0};}return 20;}
  for(int i=0;i<8;i++)o[i]={i&1?a.h.x:-a.h.x,i&2?a.h.y:-a.h.y,i&4?a.h.z:-a.h.z};return 8;}
static void grid(){ng=0;for(int i=0;i<GN*GN;i++)gh[i]=-1;for(int i=0;i<n;i++){P&a=p[i];if(a.st==2||(a.fl&(SOFT|NOHIT)))continue;V x={pose[i*7],pose[i*7+1],pose[i*7+2]};Q q={pose[i*7+3],pose[i*7+4],pose[i*7+5],pose[i*7+6]};
    V ax=rot(q,V{a.h.x,0,0}),ay=rot(q,V{0,a.h.y,0}),az=rot(q,V{0,0,a.h.z});float ex=fabs_(ax.x)+fabs_(ay.x)+fabs_(az.x)+.1f,ez=fabs_(ax.z)+fabs_(ay.z)+fabs_(az.z)+.1f;
    int x0=(int)((x.x-ex)*.5f+GN/2),x1=(int)((x.x+ex)*.5f+GN/2),z0=(int)((x.z-ez)*.5f+GN/2),z1=(int)((x.z+ez)*.5f+GN/2);if(x0<0||z0<0||x1>=GN||z1>=GN)continue;
    for(int gx=x0;gx<=x1;gx++)for(int gz=z0;gz<=z1;gz++)if(ng<40000){gid[ng]=i;gnx[ng]=gh[gz*GN+gx];gh[gz*GN+gx]=ng++;}}}
static void collide(float dt){nc=0;V o[20];
  for(int i=0;i<n;i++){P&a=p[i];if(a.st!=1||b[a.body].asleep)continue;B&bo=b[a.body];V x;Q q;pwp(a,x,q);float rad=len(a.h);
    int np=0;float sp=len(bo.v);
    if(x.y<rad+.05f||(!(a.fl&SOFT)&&x.y<14)){np=pts(a,o);for(int k=0;k<np;k++)o[k]=x+rot(q,o[k]);}
    if(x.y<rad+.05f)for(int k=0;k<np;k++)if(o[k].y<.0f)addc(a.body,-1,i,-1,o[k],V{0,1,0},-o[k].y);
    if(a.fl&SOFT||x.y>14)continue;
    // fast pieces: sweep the centre through whatever is in the way so nothing tunnels through a wall
    if(sp*dt>.12f&&bo.age>.25f){V st=bo.v*dt;int ns=1+(int)(len(st)/.12f);if(ns>8)ns=8;int hit=0;for(int s=1;s<=ns&&!hit;s++){V y=x+st*((float)s/ns);int gx=(int)(y.x*.5f+GN/2),gz=(int)(y.z*.5f+GN/2);if(gx<0||gz<0||gx>=GN||gz>=GN)break;
        for(int e=gh[gz*GN+gx];e>=0;e=gnx[e]){int j=gid[e];P&t=p[j];if(t.st)continue;V nn;float d;if(inbox(t,t.x0,t.q0,y,.02f,nn,d)){if(dot(nn,bo.v)>0)nn=nn*-1;addc(a.body,-2,i,j,y,nn,0);hit=1;break;}}}}
    for(int k=0;k<np;k++){V y=o[k];int gx=(int)(y.x*.5f+GN/2),gz=(int)(y.z*.5f+GN/2);if(gx<0||gz<0||gx>=GN||gz>=GN)continue;
      for(int e=gh[gz*GN+gx];e>=0;e=gnx[e]){int j=gid[e];P&t=p[j];if(j==i||t.st==2)continue;if(t.st==1&&t.body==a.body)continue;if(bo.age<.5f&&(t.st==0||b[t.body].age<.5f))continue;
        V tx_={pose[j*7],pose[j*7+1],pose[j*7+2]};float dd=dot(y-tx_,y-tx_),rt=len(t.h)+.05f;if(dd>rt*rt)continue;Q q2={pose[j*7+3],pose[j*7+4],pose[j*7+5],pose[j*7+6]};V nn;float d;
        if(inbox(t,tx_,q2,y,0,nn,d)&&d<.4f)addc(a.body,t.st==1?t.body:-2,i,j,y,nn,d);}}}}
static void solve(float dt){
  for(int it=0;it<5;it++)for(int i=0;i<nc;i++){C&c=ct[i];B&A=b[c.a];V ra=c.x-A.x;B*Bp=c.b>=0?&b[c.b]:0;V rb=Bp?c.x-Bp->x:V{0,0,0};
    #define VR (A.v+cross(A.w,ra)-(Bp?Bp->v+cross(Bp->w,rb):V{0,0,0}))
    #define AP(J) {V j_=J;A.v+=j_*A.im;A.w+=mul(A.Iw,cross(ra,j_));if(Bp){Bp->v-=j_*Bp->im;Bp->w-=mul(Bp->Iw,cross(rb,j_));}}
    float dj=(c.bias-dot(VR,c.n))*c.mnn,nj=mx(c.jn+dj,0);dj=nj-c.jn;c.jn=nj;AP(c.n*dj);
    float mu=.65f*c.jn;V vr=VR;float a1=cl(c.j1-dot(vr,c.t1)*c.m1,-mu,mu),a2=cl(c.j2-dot(vr,c.t2)*c.m2,-mu,mu);V J=c.t1*(a1-c.j1)+c.t2*(a2-c.j2);c.j1=a1;c.j2=a2;AP(J);}
  for(int i=0;i<nc;i++){C&c=ct[i];p[c.pa].hitJ+=c.jn;if(c.pb>=0){if(c.b==-2)p[c.pb].imp-=(c.n*c.jn+c.t1*c.j1+c.t2*c.j2)*(1/.02f);else p[c.pb].hitJ+=c.jn;}}}
static float evT;
static void step(float dt){T+=dt;
  // twister moves toward its target; upper funnel lags behind
  tw+=tv*dt;top+=(tw-top)*(dt*.35f);
  loads();
  for(int i=0;i<n;i++){P&a=p[i];if(a.st||(a.fl&FIXED))continue;int c=0;for(int k=0;k<NS;k++)if(a.al[k]){if(a.dmg[k]>=1){a.al[k]=0;}else c++;}if(!c)letgo(i);}
  // trees and spinner
  for(int i=0;i<nfx;i++){Fx&f=fx[i];V u=wind(f.base+V{0,f.H*.6f,0},1);float s=len(u),k=f.k*s*.01f;f.vx+=((u.x*k-f.lx)*30-f.vx*3.2f)*dt;f.vz+=((u.z*k-f.lz)*30-f.vz*3.2f)*dt;f.lx+=f.vx*dt;f.lz+=f.vz*dt;float l=fsqrt(f.lx*f.lx+f.lz*f.lz);if(l>.55f){f.lx*=.55f/l;f.lz*=.55f/l;}}
  {V u=wind(hub,0);float w=cl(fabs_(dot(u,spinAx))*.55f+len(u)*.12f,0,16);spinW+=(w-spinW)*dt*.8f;spinA+=spinW*dt;}
  // aerodynamics
  for(int k=0;k<NP;k++){B&o=b[k];if(!o.on)continue;o.age+=dt;
    if(o.asleep){P&a=p[mem[k]];if((a.fl&LOOSE)&&a.bld&&bl[a.bld].ext>.75f*bl[a.bld].extA)continue;V x=o.x+V{0,.2f,0},u=wind(x,1);float q=.6125f*dot(u,u),A=0;for(int i=mem[k];i>=0;i=mnext[i])A+=p[i].area;if(q*A*1.0f*o.im>4.2f&&q*A*o.im*rnd()>3.0f)o.asleep=0,o.still=0;else continue;}
    V F={0,-9.81f/o.im,0},Tq={0,0,0};
    for(int i=mem[k];i>=0;i=mnext[i]){P&a=p[i];V r=rot(o.q,a.lx);Q q=qm(o.q,a.lq);V x=o.x+r,u=wind(x,1)-o.v-cross(o.w,r);V l=irot(q,u);float s=len(l);V f;
      if(a.fl&DRAG||a.fl&ROUND)f=l*(.6125f*s*a.cd*a.area);
      else{float un=a.cover>0&&!(a.fl&CLAD)?mx(.2f,1-a.cover/a.area*.8f):1;V H=a.h;f=V{l.x*H.y*H.z,l.y*H.x*H.z,l.z*H.x*H.y}*(4*.6125f*s*1.25f*un);f+=l*(.6125f*s*a.area*.05f);
        // the pressure centre of a flat plate sits ahead of its middle, which makes loose sheets flip and tumble
        float c2=1/(s+.1f);V off={l.x*c2*H.x*-.35f,l.y*c2*H.y*-.35f,l.z*c2*H.z*-.35f};float L2=dot(H,H);V wl=irot(q,o.w);V tl=cross(off,f)-wl*(.6125f*(s*.35f+1)*a.area*L2*.5f);Tq+=rot(q,tl);}
      f=rot(q,f);a.Fa=f;F+=f;Tq+=cross(r,f);}
    world(o);o.a=F*o.im;o.v+=o.a*dt;V al=mul(o.Iw,Tq);float am=len(al);if(am>900)al=al*(900/am);o.w+=al*dt;float ws=len(o.w);if(ws>22)o.w=o.w*(22/ws);
    // joints inside the flying cluster
    if(o.cnt>1&&o.age>.05f){int br=0;for(int i=mem[k];i>=0;i=mnext[i]){P&a=p[i];float cap=0;for(int j=0;j<NS;j++)if(a.al[j])cap+=a.cap[j];if(cap<=0)continue;V r=rot(o.q,a.lx);V rel=a.Fa-(o.a+cross(o.w,cross(o.w,r)))*a.m;rel.y-=9.81f*a.m;float hit=a.hitJ/.03f;float x=(len(rel)*.5f+hit)/(cap*.8f);
        if(x>1&&rnd()<x*.12f){for(int j=0;j<NS;j++)a.al[j]=0;br=1;if(evT<T)event(2,i,o.x+r,x),evT=T+.03f;}}
      for(int i=mem[k];i>=0;i=mnext[i])p[i].hitJ=0;
      if(br){resplit(k);}}
    else for(int i=mem[k];i>=0;i=mnext[i]){P&a=p[i];float hv=a.hitJ/a.m;if(hv>5){V x;Q q;pwp(a,x,q);if(a.fl&FRAGILE){a.hitJ=0;freeBody(k);shatter(i,x);break;}if(evT<T){event(4,i,x,a.hitJ);evT=T+.05f;}}a.hitJ=0;}
  }
  for(int k=0;k<NP;k++)if(b[k].on)b[k].touch=0;
  collide(dt);solve(dt);
  for(int k=0;k<NP;k++){B&o=b[k];if(!o.on||o.asleep)continue;float s=len(o.v);if(s>130)o.v=o.v*(130/s);o.x+=o.v*dt;Q d={o.w.x*dt*.5f,o.w.y*dt*.5f,o.w.z*dt*.5f,1};o.q=qn(qm(d,o.q));if(o.touch){o.w=o.w*(1-1.2f*dt);if(s<.45f&&len(o.w)<.7f)o.still+=dt;else o.still=mx(0,o.still-dt);if(o.still>.35f){o.asleep=1;o.v=o.w={0,0,0};}}
    if(o.x.y<-3)o.x.y=.5f;}
}
static void out(){for(int i=0;i<n;i++){P&a=p[i];V x;Q q;if(a.st==1)pwp(a,x,q);else{x=a.x0;q=a.q0;
      if(a.fl&SPIN){Q s=axq(spinAx,spinA);x=hub+rot(s,x-hub);q=qm(s,q);}
      if(a.flex>=0){Fx&f=fx[a.flex];float k=.35f+.65f*cl((x.y-f.base.y)/f.H,0,1.2f);V L={f.lz*k,0,-f.lx*k};float t=len(L);if(t>1e-4f){Q s=axq(L*(1/t),t);x=f.base+rot(s,x-f.base);q=qm(s,q);}}
      else if(a.strain>.55f&&!(a.fl&FIXED)){float s=mn(a.strain-.55f,.6f);float w=m_sin(T*70+i*1.7f)*s;if(a.fl&(PANEL|CLAD))x+=rot(q,V{0,0,1})*(.02f*w+.03f*s*(a.dmg[0]+a.dmg[1])),q=qn(qm(q,Q{w*.012f,w*.009f,0,1}));}}
    float*o=pose+i*7;o[0]=x.x;o[1]=x.y;o[2]=x.z;o[3]=q.x;o[4]=q.y;o[5]=q.z;o[6]=q.w;shown[i*2]=a.st;shown[i*2+1]=a.st==1?b[a.body].asleep:a.strain;}}
// ---- loose dust, chaff, leaves
#define ND 5000
static float ds[ND*8];static int dn;struct D_{V x,v;float life,ty;};static D_ du[ND];
X(emit) void emit(float x,float y,float z,float sp,int c,float ty,float vx,float vy,float vz){for(int i=0;i<c;i++){D_&d=du[dn];dn=(dn+1)%ND;d.x={x+(rnd()-.5f)*sp,mx(.05f,y+(rnd()-.5f)*sp*.5f),z+(rnd()-.5f)*sp};d.v={vx+(rnd()-.5f)*4,vy+rnd()*3,vz+(rnd()-.5f)*4};d.life=4+rnd()*7;d.ty=ty;}}
static void dust(float dt){for(int i=0;i<ND;i++){D_&d=du[i];float*o=ds+i*8;if(d.life<=0){o[7]=0;continue;}V u=wind(d.x,1);float k=d.ty==2?.6f:d.ty==3?1.2f:2.6f;d.v+=(u-d.v)*mn(k*dt*(.3f+len(u-d.v)*.05f),1);d.v.y-=(d.ty==2?9.8f:4.5f)*dt;d.x+=d.v*dt;if(d.x.y<.03f){d.x.y=.03f;d.v=d.v*.6f;d.v.y=0;}d.life-=dt;o[0]=d.x.x;o[1]=d.x.y;o[2]=d.x.z;o[3]=d.ty;o[4]=d.v.x;o[5]=d.v.y;o[6]=d.v.z;o[7]=mn(d.life,1);}}
// ---- interface
X(inp) float*inp(){return in_;}X(poses) float*poses(){return pose;}X(prevs) float*prevs(){return prev;}X(state) float*state(){return shown;}X(events) float*events(){return ev;}X(nevents) int nevents(){int k=nev;nev=0;return k;}X(dusts) float*dusts(){return ds;}
X(clear) void clear(){n=nfx=0;}
X(add) int add(){P&a=p[n];memset(&a,0,sizeof(P));float*f=in_;a.x0={f[0],f[1],f[2]};a.q0=qn(Q{f[3],f[4],f[5],f[6]});a.h={f[7],f[8],f[9]};a.m=f[10];a.area=f[11];a.cd=f[12];a.vf=f[13]*.44704f;a.fl=(int)f[14];a.bld=(int)f[15];a.flex=(int)f[16];for(int k=0;k<NS;k++){a.sup[k]=(int)f[17+k];}return n++;}
X(flex) int flex(float x,float y,float z,float H,float k){Fx&f=fx[nfx];memset(&f,0,sizeof f);f.base={x,y,z};f.H=H;f.k=k;return nfx++;}
X(sethub) void sethub(float x,float y,float z){hub={x,y,z};}
X(reset) void reset(int seed){rs=seed*7919+17;nev=0;chg=0;nfr=0;for(int i=NP-1;i>=0;i--){b[i].on=0;fr[nfr++]=i;}for(int i=0;i<ND;i++)du[i].life=0;for(int i=0;i<nfx;i++)fx[i].lx=fx[i].lz=fx[i].vx=fx[i].vz=0;
  for(int i=0;i<n;i++){P&a=p[i];a.st=0;a.body=-1;a.hitJ=0;a.strain=0;a.imp={0,0,0};a.cover=0;for(int k=0;k<NS;k++){a.al[k]=a.sup[k]!=-2;a.dmg[k]=0;}}
  int c=0;for(int i=0;i<n;i++){depS[i]=c;for(int j=i+1;j<n;j++)for(int k=0;k<NS;k++)if(p[j].sup[k]==i){dep[c++]=j;break;}}depS[n]=c;
  for(int i=0;i<16;i++)bl[i].extA=bl[i].braceA=0;for(int i=0;i<n;i++){P&a=p[i];if(a.fl&PANEL&&a.bld)bl[a.bld].extA+=a.area;if(a.fl&BRACE)bl[a.bld].braceA+=1;}
  for(int i=0;i<16;i++)bl[i].ext=bl[i].extA,bl[i].brace=bl[i].braceA;
  // joint strengths: the load each joint carries, in the worst of 8 wind directions, at the wind speed it should fail at
  calib=1;static float best[NP*NS],dead[NP*NS];static float done[NP];for(int i=0;i<n;i++)done[i]=0;
  for(int j=0;j<n;j++)for(int k=0;k<NS;k++)p[j].cap[k]=0;calV=.01f;calD={0,0,1};loads();for(int j=0;j<n;j++)for(int k=0;k<NS;k++)dead[j*NS+k]=p[j].cap[k];
  for(int i=0;i<n;i++){if(done[i]||p[i].vf<=0)continue;float v=p[i].vf;for(int j=0;j<n;j++)for(int k=0;k<NS;k++)p[j].cap[k]=0;
    for(int d=0;d<8;d++){calV=v;calD={m_sin(d*.7854f),0,m_cos(d*.7854f)};loads();}
    for(int j=i;j<n;j++)if(!done[j]&&fabs_(p[j].vf-v)<.01f){done[j]=1;for(int k=0;k<NS;k++)best[j*NS+k]=p[j].cap[k];}}
  for(int i=0;i<n;i++){float g=m_exp(gauss()*.17f);for(int k=0;k<NS;k++)p[i].cap[k]=mx(dead[i*NS+k]*2.2f,dead[i*NS+k]+(best[i*NS+k]-dead[i*NS+k])*g*m_exp(gauss()*.08f));p[i].F={0,0,0};}
  calib=0;
  // loose things (truck, bales) start as sleeping bodies
  for(int i=0;i<n;i++)if((p[i].fl&LOOSE)&&p[i].sup[0]==-2&&p[i].sup[1]==-2&&!p[i].st){int c=0;lst[c++]=i;inC[i]=1;for(int q=0;q<c;q++)for(int d=depS[lst[q]];d<depS[lst[q]+1];d++){int j=dep[d];if(!inC[j]){inC[j]=1;lst[c++]=j;}}
    for(int q=0;q<c;q++){tx[lst[q]]=p[lst[q]].x0;tq[lst[q]]=p[lst[q]].q0;inC[lst[q]]=0;}int k=build(lst,c,V{0,0,0},V{0,0,0},p[i].x0);b[k].asleep=1;b[k].age=1;}
  out();memcpy(prev,pose,sizeof(float)*7*n);grid();}
X(twister) void twister(float x,float z,float vx,float vz,float mph){tw={x,0,z};tv={vx,0,vz};Vs=mph*.44704f;Vm=Vs/1.03f;R=9+7*cl((mph-65)/155,0,1);}
X(settop) void settop(float x,float z){top={x,0,z};}
X(tick) void tick(float dt){memcpy(prev,pose,sizeof(float)*7*n);step(dt);out();grid();dust(dt);}
X(tw_) float tw_(int i){return i==0?tw.x:i==1?tw.z:i==2?top.x:i==3?top.z:i==4?R:Vm;}
static V wo;X(windat) float windat(float x,float y,float z,int i){if(!i)wo=wind(V{x,y,z},0);return i==0?wo.x:i==1?wo.y:wo.z;}
X(gettime) float gettime(){return T;}
X(settime) void settime(float t){T=t;evT=0;}
