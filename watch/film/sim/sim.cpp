// Forward dynamics of a self-winding lever watch. Units: mm, mg, s.
// 5 rigid bodies: rotor, barrel/ratchet, escape wheel (+reflected train), pallet lever, balance.
// The escapement is NOT keyframed: club teeth, pallet stones, fork and impulse pin are convex
// polygons with penalty contact + Coulomb friction. Whatever comes out is what the film shows.
#include <cstdio>
#include <cmath>
#include <vector>
#include <cstdlib>
#include <algorithm>
#include <cstring>
using namespace std; typedef double D;
const D PI=M_PI, DEG=PI/180;
struct V{D x,y;}; 
static V operator+(V a,V b){return{a.x+b.x,a.y+b.y};} static V operator-(V a,V b){return{a.x-b.x,a.y-b.y};}
static V operator*(V a,D s){return{a.x*s,a.y*s};} static D dot(V a,V b){return a.x*b.x+a.y*b.y;} static D cr(V a,V b){return a.x*b.y-a.y*b.x;}
static V rot(V a,D t){D c=cos(t),s=sin(t);return{a.x*c-a.y*s,a.x*s+a.y*c};}
static V pol(D r,D a){return{r*cos(a),r*sin(a)};}
typedef vector<V> Poly;
static void ccw(Poly&p){D A=0;for(size_t i=0;i<p.size();i++)A+=cr(p[i],p[(i+1)%p.size()]);if(A<0)reverse(p.begin(),p.end());}
// geometry: E at origin, P at (0,dp), W at (0,dp+dw); escape wheel turns clockwise (theta decreasing)
const D R=2.1, dp=R/cos(30*DEG), dw=3.3;
const int NT=15;
const D lift1=3.0*DEG, lift2=5.5*DEG, rp=dp*sin(30*DEG);
const D Rt=R-rp*lift1, wS=6.5*DEG, wC=4.0*DEG, un=3.5*DEG, bank=5.5*DEG, draw=13*DEG;
static D ri=.640, rpin=.115, Lf=2.745, slotw=.250, slotd=.42, pinclip=.018;
Poly tooth, stoneA, stoneB, tineL, tineR, pin;
void build(){
  // tooth, leading toe at angle 0 in wheel frame. clockwise motion => leading is lower angle
  V toe=pol(Rt,0), heel=pol(R,wC); V r{1,0},t{0,-1};
  tooth={toe,heel,heel+(r*-cos(35*DEG)+t*sin(-5*DEG))*.16+t*(-.0), toe+(r*-cos(26*DEG)-t*sin(26*DEG))*.22}; ccw(tooth);
  auto stone=[&](D a0,D th){ V rh=pol(1,a0),tt{rh.y,-rh.x}; V c0=rot(pol(Rt,a0)-V{0,dp},-th); D lo=th>0?-5.0*DEG:5.0*DEG; V c1=rot(pol(R,a0-wS)-V{0,dp},-lo);
    V e=rot(rh*cos(draw)+tt*sin(draw),-th); Poly q={c0,c1,c1+e*.75,c0+e*.75}; ccw(q); return q;};
  stoneA=stone(120*DEG,un); stoneB=stone(60*DEG,-un);
  D h=slotw/2; tineL={{-h,Lf-slotd},{-h,Lf-.02},{-h-.02,Lf},{-h-.20,Lf+.10},{-h-.32,Lf+.06},{-h-.22,Lf-slotd}}; tineR=tineL; for(auto&p:tineR)p.x=-p.x; 
  // keep tines convex: drop the horn from the contact shape
  tineL={{-h,Lf-slotd},{-h,Lf-.02},{-h-.02,Lf},{-h-.2,Lf},{-h-.2,Lf-slotd}}; tineR=tineL; for(auto&p:tineR)p.x=-p.x; ccw(tineL);ccw(tineR);
  D ymax=pinclip; for(int i=0;i<24;i++){V q=pol(rpin,2*PI*i/24); q.y=max(q.y,-ymax); pin.push_back(q+V{0,-ri});} ccw(pin);
}
struct Hit{bool h; V n,p; D d;}; // n from A to B
Hit sat(const Poly&A,const Poly&B){ Hit r{false,{0,0},{0,0},1e9};
  for(int s=0;s<2;s++){const Poly&P=s?B:A;const Poly&Q=s?A:B; int n=P.size();
    for(int i=0;i<n;i++){V e=P[(i+1)%n]-P[i];D l=sqrt(dot(e,e));if(l<1e-6)continue;V nn{e.y/l,-e.x/l};D m=1e9;V bp{0,0};
      for(auto&q:Q){D d=dot(q-P[i],nn);if(d<m){m=d;bp=q;}} if(m>=0)return r; if(-m<r.d){r.d=-m;r.n=s?nn*-1:nn;r.p=bp;}}}
  r.h=true;return r;}
int main(int c,char**v){
  D T=c>1?atof(v[1]):4; const char*out=c>2?v[2]:"sim.bin"; D preload=c>3?atof(v[3]):-1; D dt=2e-6;
  if(getenv("LF"))Lf=atof(getenv("LF")); if(getenv("RI"))ri=atof(getenv("RI")); if(getenv("PC"))pinclip=atof(getenv("PC")); if(getenv("SW"))slotw=atof(getenv("SW")); build(); if(FILE*f=fopen("esc_geom.txt","w")){auto w=[&](const char*n,Poly&p){fprintf(f,"%s",n);for(auto&q:p)fprintf(f," %.5f %.5f",q.x,q.y);fprintf(f,"\n");};w("tooth",tooth);w("stoneA",stoneA);w("stoneB",stoneB);w("tineL",tineL);w("tineR",tineR);w("pin",pin);fprintf(f,"dims %f %f %f %f %f %f %f\n",R,dp,dw,Rt,ri,Lf,slotw);fclose(f);}
  // inertias (mg mm^2)
  const D Ie=9,Ip=4,Ib=2500,w0=2*PI*2.5,kb=Ib*w0*w0; const D Q=210,cb=Ib*w0/Q, fricB=9e2;
  const D kc=1.6e9; const D mu=.10; const D ratio=3600, eff=.72; const D ce=9*18.; // oil drag
  // mainspring torque vs turns wound (N.mm -> mg mm2/s2 = 1e9 * mN.m)
  auto Tms=[&](D turns){ if(turns<=0)return 0.; return 8.2e9*(1-exp(-turns/.24))*(.86+.02*min(turns,7.)); };
  // rotor
  const D mr=3600, rr=13.5, rcm=rr*2/PI, Ir=mr*rr*rr, gg=9810; const D wr=98.0; // rotor turns per ratchet turn
  D phi=-1.4,wphi=0,wind=preload>=0?preload:(getenv("W0")?atof(getenv("W0")):.10), the=0,we=0,thp=0,wp=0,b=0,wb=0; the=-0.0*DEG; 
  // start with a tooth's impulse face resting on the entry stone, as in a run-down watch
  the=120*DEG-6*DEG; thp=0; 
  D barrel=0, run=0; 
  FILE*f=fopen(out,"wb"); int every=25; // 20 kHz
  FILE*ev=fopen("events.txt","w"); bool pA=0,pB=0,pP=0; D lastA=-1,lastB=-1,lastP=-1;
  long N=(long)(T/dt); D peak=0; long lastBeat=0; int prevs=0; D lastprint=0; D amp=0; D started=-1; D totrot=0; 
  for(long i=0;i<N;i++){ D t=i*dt;
    // wrist: a hand picks the watch up and turns it. gravity direction in the dial plane (smooth, aperiodic)
    auto sm=[](D x){x=max(0.,min(1.,x));return x*x*(3-2*x);};
    // 0-3 s at rest; 3-7 s tilted back and forth; 7-19 s swirled in the hand; then set down flat
    D u=max(0.,t-3), lean=preload>=0?0:.9*sm(u/.6)*(1-sm((t-6.5)/1.2)); D ga=-PI/2+2.4*sin(2.1*u+.4*sin(.83*u))+1.3*sin(3.7*u);
    D sw=preload>=0?0:.95*sm((t-6.6)/1.2)*(1-sm((t-18.5)/1.6)); D f0=sm((t-6.6)/3.5); static D sp=-1.2; sp+=dt*2*PI*(.35+1.55*f0+.18*sin(1.3*t)+.12*sin(2.9*t+1)); 
    D gx=lean*cos(ga)+sw*cos(sp), gy=lean*sin(ga)+sw*sin(sp)*.9;
    // rotor
    { D Tg=mr*gg*rcm*(gy*cos(phi)-gx*sin(phi)); D Tw=Tms(wind)/wr/.45; D s=tanh(wphi/.4); D al=(Tg-s*(Tw+2.2e6)-wphi*Ir*.4)/Ir; wphi+=al*dt; D d=wphi*dt; phi+=d; if(preload<0){wind+=fabs(d)/(2*PI)/wr; totrot+=fabs(d)/(2*PI);} }
    D Te=Tms(wind)/ratio*eff;
    D te=-Te-ce*we, tp=-Ip*8.*wp, tb=-kb*b-cb*wb-fricB*tanh(wb/.05);
    // pallet frame transforms
    D c1=cos(thp),s1=sin(thp); auto PW=[&](V q){return V{q.x*c1-q.y*s1,q.x*s1+q.y*c1+dp};};
    auto contact=[&](const Hit&h,V ca,D wa,D&ta,V cb_,D wb_,D&tb_,D k,D m){ V ra=h.p-ca,rb=h.p-cb_; V va{-wa*ra.y,wa*ra.x},vb{-wb_*rb.y,wb_*rb.x}; V vr=vb-va; D vn=dot(vr,h.n); D z=.35*2*sqrt(k*m);
      D fn=k*h.d-z*vn; if(fn<0)fn=0; V tt{-h.n.y,h.n.x}; D vt=dot(vr,tt); D ft=-mu*fn*tanh(vt/1.5); V F=h.n*fn+tt*ft; tb_+=cr(rb,F); ta-=cr(ra,F); return fn; };
    // teeth near stones
    for(int s=0;s<2;s++){ const Poly&S0=s?stoneB:stoneA; Poly S(4); for(int j=0;j<4;j++)S[j]=PW(S0[j]); D a0=s?57*DEG:117*DEG; int k0=(int)llround((a0-the)/(2*PI/NT)); bool any=false;D FF=0;D wrel=0;
      for(int k=k0-1;k<=k0+1;k++){ D a=the+k*2*PI/NT; if(fabs(a-a0)>22*DEG)continue; Poly TT(4); for(int j=0;j<4;j++)TT[j]=rot(tooth[j],a); Hit h=sat(TT,S); if(h.h){any=true;wrel=we;FF+=contact(h,{0,0},we,te,{0,dp},wp,tp,kc,1.2);} }
      bool&p=s?pB:pA; D&l=s?lastB:lastA; if(any&&!p&&t-l>.004){ fprintf(ev,"%.6f %c %.4f %.4e\n",t,s?'B':'A',fabs(wrel),FF);l=t;} if(any)l=max(l,t-.0035); p=any; }
    // pin / fork
    if(fabs(b)<1.0){ D cb2=cos(b),sb2=sin(b); Poly PN(pin.size()); for(size_t j=0;j<pin.size();j++)PN[j]=V{pin[j].x*cb2-pin[j].y*sb2,pin[j].x*sb2+pin[j].y*cb2+dp+dw}; bool any=false;D FF=0; D wbr=wb;
      for(int s=0;s<2;s++){const Poly&S0=s?tineR:tineL; Poly S(S0.size()); for(size_t j=0;j<S0.size();j++)S[j]=PW(S0[j]); Hit h=sat(S,PN); if(h.h){any=true;FF+=contact(h,{0,dp},wp,tp,{0,dp+dw},wb,tb,kc*.6,.4);} }
      if(any&&!pP&&t-lastP>.02){fprintf(ev,"%.6f P %.4f %.4e\n",t,fabs(wbr),FF);} if(any)lastP=t; pP=any; }
    // guard pin and banking walls
    if(b>32*DEG&&thp>-4.6*DEG)tp-=(thp+4.6*DEG)*3e8+wp*4e4; if(b<-32*DEG&&thp<4.6*DEG)tp-=(thp-4.6*DEG)*3e8+wp*4e4;
    if(thp>bank)tp-=(thp-bank)*3e9+wp*5e4; if(thp<-bank)tp-=(thp+bank)*3e9+wp*5e4;
    we+=te/Ie*dt; wp+=tp/Ip*dt; wb+=tb/Ib*dt; the+=we*dt; thp+=wp*dt; b+=wb*dt; if(preload<0)run=(120*DEG-6*DEG-the)/(2*PI)/ratio; 
    if(i%every==0){ float o[7]={(float)phi,(float)wind,(float)the,(float)thp,(float)b,(float)run,(float)wphi}; fwrite(o,4,7,f);}    
    amp=max(amp,fabs(b)); if(started<0&&fabs(b)>60*DEG)started=t;
    if(t-lastprint>=.5){ printf("t=%.1f rotor=%.2f rev=%.1f wind=%.3f Te=%.2e esc=%.2frev pal=%.2f amp=%.0f\n",t,phi/2/PI,totrot,wind,Te,(114*DEG-the)/2/PI,thp/DEG,amp/DEG);amp=0;lastprint=t; if(!(fabs(b)<100)){puts("blowup");break;} }
  }
  printf("started %.3f\n",started);
  fclose(f);fclose(ev);}
