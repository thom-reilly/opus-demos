// The film's watch simulation (sim.cpp) rebuilt as WebAssembly so it runs live in the page.
// Units: mm, mg, s. Rotor, mainspring, escape wheel, pallet lever and balance; penalty contact with friction, 2 microsecond steps.
typedef double D; extern "C" D jexp(D);
#define EX(n) extern "C" __attribute__((export_name(n)))
const D PI=3.14159265358979323846, DEG=PI/180;
static inline D fabs_(D x){return __builtin_fabs(x);} static inline D sqrt_(D x){return __builtin_sqrt(x);} static inline D mn(D a,D b){return a<b?a:b;} static inline D mx(D a,D b){return a>b?a:b;}
static inline void sc(D a,D&s,D&c){ D q=__builtin_floor(a*(2/PI)+.5); a-=q*(PI/2); int k=((int)q)&3; D z=a*a; D S=a*(1+z*(-1./6+z*(1./120+z*(-1./5040+z*(1./362880-z/39916800.))))), C=1+z*(-.5+z*(1./24+z*(-1./720+z*(1./40320-z/3628800.)))); 
  if(k==0){s=S;c=C;}else if(k==1){s=C;c=-S;}else if(k==2){s=-S;c=-C;}else{s=-C;c=S;} }
static inline D sin_(D a){D s,c;sc(a,s,c);return s;} static inline D cos_(D a){D s,c;sc(a,s,c);return c;}
static inline D th(D x){ if(x>4.97)return 1; if(x<-4.97)return -1; D z=x*x; return x*(135135+z*(17325+z*(378+z)))/(135135+z*(62370+z*(3150+z*28))); }
struct V{D x,y;}; static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y};} static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y};} static inline V operator*(V a,D s){return{a.x*s,a.y*s};} static inline D dot(V a,V b){return a.x*b.x+a.y*b.y;} static inline D cr(V a,V b){return a.x*b.y-a.y*b.x;}
static V rot(V a,D t){D s,c;sc(t,s,c);return{a.x*c-a.y*s,a.x*s+a.y*c};} static V pol(D r,D a){return{r*cos_(a),r*sin_(a)};}
struct Poly{V p[24];int n;}; static void add(Poly&p,V v){p.p[p.n++]=v;} static void ccw(Poly&p){D A=0;for(int i=0;i<p.n;i++)A+=cr(p.p[i],p.p[(i+1)%p.n]);if(A<0)for(int i=0,j=p.n-1;i<j;i++,j--){V t=p.p[i];p.p[i]=p.p[j];p.p[j]=t;}}
static const D R=2.1,dw=3.3; static D dp,rp_,Rt; const int NT=15; const D wS=6.5*DEG,wC=4*DEG,un=3.5*DEG,bank=5.5*DEG,draw=13*DEG,ri=.640,rpin=.115,Lf=2.745,slotw=.250,slotd=.42,pinclip=.018;
static Poly tooth,stA,stB,tL,tR,pin;
static Poly stone(D a0,D t){V rh=pol(1,a0),tt{rh.y,-rh.x};V c0=rot(pol(Rt,a0)-V{0,dp},-t);D lo=t>0?-5*DEG:5*DEG;V c1=rot(pol(R,a0-wS)-V{0,dp},-lo);V e=rot(rh*cos_(draw)+tt*sin_(draw),-t);Poly q;q.n=0;add(q,c0);add(q,c1);add(q,c1+e*.75);add(q,c0+e*.75);ccw(q);return q;}
static void build(){ dp=R/cos_(30*DEG); rp_=dp*sin_(30*DEG); Rt=R-rp_*3*DEG; V toe=pol(Rt,0),heel=pol(R,wC); tooth.n=0; add(tooth,toe);add(tooth,heel);add(tooth,heel+(V{1,0}*-cos_(35*DEG)+V{0,-1}*sin_(-5*DEG))*.16);add(tooth,toe+(V{1,0}*-cos_(26*DEG)-V{0,-1}*sin_(26*DEG))*.22);ccw(tooth);
  stA=stone(120*DEG,un);stB=stone(60*DEG,-un); D h=slotw/2; tL.n=0;add(tL,{-h,Lf-slotd});add(tL,{-h,Lf-.02});add(tL,{-h-.02,Lf});add(tL,{-h-.2,Lf});add(tL,{-h-.2,Lf-slotd});tR=tL;for(int i=0;i<tR.n;i++)tR.p[i].x*=-1;ccw(tL);ccw(tR);
  pin.n=0;for(int i=0;i<24;i++){V q=pol(rpin,2*PI*i/24);q.y=mx(q.y,-pinclip);if(q.y==-pinclip&&i!=13&&i!=23)continue;add(pin,q+V{0,-ri});}ccw(pin); }
struct Hit{bool h;V n,p;D d;};
static Hit sat(const Poly&A,const Poly&B){Hit r{false,{0,0},{0,0},1e9};for(int s=0;s<2;s++){const Poly&P=s?B:A;const Poly&Q=s?A:B;for(int i=0;i<P.n;i++){V a=P.p[i],e=P.p[i+1<P.n?i+1:0]-a;D l2=dot(e,e);if(l2<1e-12)continue;D l=1/sqrt_(l2);V nn{e.y*l,-e.x*l};D m=1e9;int b=0;for(int j=0;j<Q.n;j++){D d=dot(Q.p[j]-a,nn);if(d<m){m=d;b=j;}}if(m>=0)return r;if(-m<r.d){r.d=-m;r.n=s?nn*-1:nn;r.p=Q.p[b];}}}r.h=true;return r;}
const D Ie=9,Ip=4,Ib=2500,w0=2*PI*2.5,kb=Ib*w0*w0,cb=Ib*w0/210,fricB=9e2,kc=1.6e9,mu=.10,ratio=3600,eff=.72,ce=162,mr=3600,rcm=27/PI,Ir=mr*13.5*13.5,gg=9810,wr=98,dt=2e-6;
static D t,phi,wphi,wind_,the,we,thp,wp,b,wb,gx,gy,lastA,lastB,lastP,turns_; static bool pA,pB,pP; static long n; static D Tm;
static double st[16],ev[128]; static int ne;
static D Tms(D x){return x<=0?0:8.2e9*(1-jexp(-x/.24))*(.86+.02*mn(x,7));}
static D contact(const Hit&h,V ca,D wa,D&ta,V c2,D w2,D&tb,D k,D m2k){V ra=h.p-ca,rb=h.p-c2;V vr=V{-w2*rb.y,w2*rb.x}-V{-wa*ra.y,wa*ra.x};D fn=k*h.d-m2k*dot(vr,h.n);if(fn<0)fn=0;V tt{-h.n.y,h.n.x};D ft=-mu*fn*th(dot(vr,tt)/1.5);V F=h.n*fn+tt*ft;tb+=cr(rb,F);ta-=cr(ra,F);return fn;}
static void push(D k,D v){if(ne<42){ev[ne*3]=t;ev[ne*3+1]=k;ev[ne*3+2]=v;ne++;}}
EX("init") void init(){build();t=0;phi=-1.4;wphi=0;wind_=.09;the=114*DEG;we=thp=wp=b=wb=0;gx=gy=0;lastA=lastB=lastP=-1;pA=pB=pP=0;n=0;turns_=0;ne=0;Tm=Tms(wind_);}
EX("set") void set(D ph,D wi,D te,D w1,D tp,D w2,D bb,D w3){phi=ph;wind_=wi;the=te;we=w1;thp=tp;wp=w2;b=bb;wb=w3;Tm=Tms(wind_);}
EX("grav") void grav(D x,D y){gx=x;gy=y;}
EX("state") double* state(){st[0]=phi;st[1]=wind_;st[2]=the;st[3]=thp;st[4]=b;st[5]=wb;st[6]=t;st[7]=wphi;st[8]=turns_;st[9]=ne;return st;}
EX("events") double* events(){return ev;} EX("clearev") void clearev(){ne=0;}
EX("step") void step(int N){ const D zt=.35*2*sqrt_(kc*1.2),zp=.35*2*sqrt_(kc*.6*.4);
 for(int i=0;i<N;i++){ 
  if((n&31)==0){ Tm=Tms(wind_); D h=dt*32; D Tg=mr*gg*rcm*(gy*cos_(phi)-gx*sin_(phi)),s=th(wphi/.4); wphi+=(Tg-s*(Tm/wr/.45+2.2e6)-wphi*Ir*.4)/Ir*h; D d=wphi*h; phi+=d; turns_+=fabs_(d)/(2*PI); wind_=mn(2,wind_+fabs_(d)/(2*PI)/wr); } n++;
  D te=-Tm/ratio*eff-ce*we,tp=-Ip*8*wp,tb=-kb*b-cb*wb-fricB*th(wb/.05); D s1,c1;sc(thp,s1,c1);
  for(int s=0;s<2;s++){ const Poly&S0=s?stB:stA;Poly S;S.n=4;for(int j=0;j<4;j++){V q=S0.p[j];S.p[j]=V{q.x*c1-q.y*s1,q.x*s1+q.y*c1+dp};} D a0=s?57*DEG:117*DEG;int k0=(int)__builtin_floor((a0-the)/(2*PI/NT)+.5);bool any=false;D FF=0;
   for(int k=k0-1;k<=k0+1;k++){D a=the+k*2*PI/NT;if(fabs_(a-a0)>22*DEG)continue;Poly TT;TT.n=4;D sa,ca;sc(a,sa,ca);for(int j=0;j<4;j++){V q=tooth.p[j];TT.p[j]=V{q.x*ca-q.y*sa,q.x*sa+q.y*ca};}Hit h=sat(TT,S);if(h.h){any=true;FF+=contact(h,{0,0},we,te,{0,dp},wp,tp,kc,zt);}}
   bool&p=s?pB:pA;D&l=s?lastB:lastA;if(any&&!p&&t-l>.004){push(s,fabs_(we));l=t;}if(any)l=mx(l,t-.0035);p=any;}
  if(fabs_(b)<1){D s2,c2;sc(b,s2,c2);Poly PN;PN.n=pin.n;for(int j=0;j<pin.n;j++){V q=pin.p[j];PN.p[j]=V{q.x*c2-q.y*s2,q.x*s2+q.y*c2+dp+dw};}bool any=false;for(int s=0;s<2;s++){const Poly&S0=s?tR:tL;Poly S;S.n=S0.n;for(int j=0;j<S0.n;j++){V q=S0.p[j];S.p[j]=V{q.x*c1-q.y*s1,q.x*s1+q.y*c1+dp};}Hit h=sat(S,PN);if(h.h){any=true;contact(h,{0,dp},wp,tp,{0,dp+dw},wb,tb,kc*.6,zp);}}
   if(any&&!pP&&t-lastP>.02)push(2,fabs_(wb));if(any)lastP=t;pP=any;}
  if(b>32*DEG&&thp>-4.6*DEG)tp-=(thp+4.6*DEG)*3e8+wp*4e4;if(b<-32*DEG&&thp<4.6*DEG)tp-=(thp-4.6*DEG)*3e8+wp*4e4;if(thp>bank)tp-=(thp-bank)*3e9+wp*5e4;if(thp<-bank)tp-=(thp+bank)*3e9+wp*5e4;
  we+=te/Ie*dt;wp+=tp/Ip*dt;wb+=tb/Ib*dt;D d=we*dt;the+=d;wind_+=d/(2*PI)/ratio;thp+=wp*dt;b+=wb*dt;t+=dt; } }
extern "C" __attribute__((no_builtin,optnone)) void* memcpy(void*d,const void*s,unsigned long k){char*a=(char*)d;const char*b=(const char*)s;while(k--)*a++=*b++;return d;}
