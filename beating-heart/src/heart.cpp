// Builds the heart: one signed distance volume, a coarser volume of what each spot is made of, the grid the electricity runs on,
// the coronary arteries and veins, and the routes blood takes. Units are centimeters. x: the body's left, y: up, z: front.
// build: ./mk.sh   writes page/heart.dat (gzip)
#include <cstdio>
#include <cmath>
#include <vector>
#include <string>
#include <thread>
#include <functional>
#include <algorithm>
#include <cstdint>
#include <cstring>
using namespace std;
struct V{float x,y,z;V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}V operator*(float s)const{return{x*s,y*s,z*s};}};
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static float len(V a){return sqrtf(dot(a,a));}static V nrm(V a){float l=len(a);return a*(1/(l>1e-9f?l:1e-9f));}static V crs(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static float cl(float x,float a=0,float b=1){return x<a?a:x>b?b:x;}static float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}static float mx(float a,float b,float t){return a+(b-a)*t;}
static float smin(float a,float b,float k){float h=max(k-fabsf(a-b),0.f)/k;return min(a,b)-h*h*k*.25f;}static float smax(float a,float b,float k){return-smin(-a,-b,k);}
// the left ventricle's own axes: A runs from the base to the tip, U toward the right ventricle, W the third way round
static const V A=nrm({.60f,-.72f,.35f}),U0={-.628f,-.167f,.734f},U=nrm(U0-A*dot(U0,A)),W=crs(A,U);
static V loc(float u,float w,float s){return U*u+W*w+A*s;}
// noise
static float hs(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;return(h&0xffffff)/float(0xffffff);}
static float ns(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);float a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 return mx(mx(mx(hs(x,y,z),hs(x+1,y,z),a),mx(hs(x,y+1,z),hs(x+1,y+1,z),a),b),mx(mx(hs(x,y,z+1),hs(x+1,y,z+1),a),mx(hs(x,y+1,z+1),hs(x+1,y+1,z+1),a),b),c);}
static float fbm(V p){return .5f*ns(p)+.3f*ns(p*2.03f+V{5,1,7})+.2f*ns(p*4.1f+V{1,9,3});}
struct Tube{vector<V>p;vector<float>r;V lo,hi;};
static Tube tube(vector<V>c,vector<float>r,int sub=9){Tube t;int n=c.size();for(int i=0;i<n-1;i++)for(int k=0;k<sub+(i==n-2);k++){float f=k/float(sub);V a=c[max(i-1,0)],b=c[i],d=c[i+1],e=c[min(i+2,n-1)];if(i==0)a=b*2-d;if(i==n-2)e=d*2-b;float f2=f*f,f3=f2*f;t.p.push_back((b*2+(d-a)*f+(a*2-b*5+d*4-e)*f2+(b*3-a-d*3+e)*f3)*.5f);t.r.push_back(mx(r[i],r[i+1],f*f*(3-2*f)));}
 t.lo={99,99,99};t.hi={-99,-99,-99};for(size_t i=0;i<t.p.size();i++){V q=t.p[i];float R=t.r[i];t.lo={min(t.lo.x,q.x-R),min(t.lo.y,q.y-R),min(t.lo.z,q.z-R)};t.hi={max(t.hi.x,q.x+R),max(t.hi.y,q.y+R),max(t.hi.z,q.z+R)};}return t;}
static float dT(const Tube&t,V p,float*at=nullptr){V e={max(max(t.lo.x-p.x,p.x-t.hi.x),0.f),max(max(t.lo.y-p.y,p.y-t.hi.y),0.f),max(max(t.lo.z-p.z,p.z-t.hi.z),0.f)};float bb=len(e);if(bb>1.6f&&!at)return bb;float m=1e9;for(size_t i=0;i+1<t.p.size();i++){V a=t.p[i],b=t.p[i+1],ab=b-a;float f=cl(dot(p-a,ab)/dot(ab,ab)),d=len(p-(a+ab*f))-mx(t.r[i],t.r[i+1],f);if(d<m){m=d;if(at)*at=(i+f)/(t.p.size()-1);}}return m;}
static float ell(V p,V c,V x,V y,V z,V r){V d=p-c;V q={dot(d,x)/r.x,dot(d,y)/r.y,dot(d,z)/r.z};float k=len(q),k2=len({q.x/r.x,q.y/r.y,q.z/r.z});return k2>1e-6f?k*(k-1)/k2:-min(r.x,min(r.y,r.z));}
static const V X={1,0,0},Y={0,1,0},Z={0,0,1};
// landmarks
static const V MV=loc(-.75f,.55f,-.15f),AV=loc(1.30f,-1.05f,-.65f),TV=loc(3.35f,1.35f,.05f),PV=loc(1.25f,-3.55f,-1.45f);
static const V CLA={-.7f,1.35f,-2.95f},CRA={-4.05f,.25f,.0f};
static float Ri(float s){return s>1.6f?2.30f*sqrtf(max(0.f,1-powf((s-1.6f)/6.5f,2.1f))):2.30f-.10f*(1.6f-s)*(1.6f-s)*.35f;}
static float lvIn(V p,float grow){float s=dot(p,A),r=hypotf(dot(p,U),dot(p,W));// an egg with its top cut off
 V q={r/(2.30f+grow),0,(s-1.6f)/(s>1.6f?6.5f+grow*.62f:3.6f+grow)};float k=len(q);float g=len({q.x/(2.30f+grow),0,q.z/(s>1.6f?6.5f+grow*.62f:3.6f+grow)});float d=g>1e-6f?k*(k-1)/g:-2.3f;return smax(d,-(s+.15f+grow*.55f),.5f);}
static float rvIn(V p,float grow){float s=dot(p,A),u=dot(p,U),w=dot(p,W);V q={u-(2.05f-.10f*s),0,0};float L=6.4f+grow,k0=cl((s-.6f)/L,-1,1);float ru=3.35f+grow,rw=3.45f+grow;V e={q.x/ru,(w-.05f)/rw,(s-.6f)/(s>.6f?L:2.6f+grow)};float k=len(e),g=len({e.x/ru,e.y/rw,e.z/(s>.6f?L:2.6f+grow)});(void)k0;float d=g>1e-6f?k*(k-1)/g:-3.f;return smax(d,-(s+.05f+grow*.8f),.5f);}
static vector<Tube>T;enum{AO,PT_,RPA,LPA,SVC,IVC,PV1,PV2,PV3,PV4,BR1,BR2,BR3,CON,LVOT,MO,TO,LAA,RAA,NT};static float wall[NT];
struct Cut{V c,n;};static Cut cut[NT];static bool hasCut[NT];
static void setup(){T.resize(NT);auto s=[&](int i,vector<V>c,vector<float>r,float w,bool ct){T[i]=tube(c,r);wall[i]=w;hasCut[i]=ct;if(ct){V a=T[i].p[T[i].p.size()-2],b=T[i].p.back();cut[i]={b-nrm(b-a)*.25f,nrm(b-a)};}};
 V av2=AV-A*.9f+V{-.15f,.25f,-.05f};
 s(AO,{AV,av2,{-1.55f,3.0f,1.0f},{-1.65f,5.0f,.55f},{-.80f,6.75f,-.65f},{.75f,6.95f,-2.05f},{1.75f,5.65f,-3.25f},{1.95f,3.9f,-4.0f},{1.95f,2.9f,-4.15f}},{1.12f,1.42f,1.24f,1.26f,1.20f,1.08f,1.02f,.98f,.96f},.19f,true);
 s(PT_,{PV,PV+V{.25f,.75f,-.35f},{.78f,4.35f,1.15f},{.72f,4.72f,.05f},{.45f,4.65f,-1.15f}},{1.12f,1.25f,1.18f,1.12f,.95f},.15f,false);
 s(RPA,{{.55f,4.70f,-.85f},{-.6f,4.55f,-1.75f},{-2.3f,4.35f,-2.25f},{-3.9f,4.2f,-2.35f},{-5.15f,4.05f,-2.4f}},{.86f,.84f,.80f,.76f,.72f},.12f,true);
 s(LPA,{{.60f,4.72f,-.45f},{1.7f,5.0f,-1.15f},{3.0f,5.05f,-1.75f},{4.25f,4.8f,-2.4f}},{.88f,.82f,.76f,.68f},.12f,true);
 s(SVC,{CRA+V{.15f,1.0f,-.25f},{-3.85f,2.7f,-.55f},{-3.80f,4.6f,-.80f},{-3.6f,6.6f,-.85f}},{1.15f,1.02f,.98f,.98f},.11f,true);
 s(IVC,{CRA+V{.1f,-1.1f,-.5f},{-3.95f,-2.3f,-.85f},{-3.85f,-4.15f,-1.15f}},{1.25f,1.18f,1.15f},.11f,true);
 s(PV1,{CLA+V{1.5f,.7f,-.3f},{2.0f,2.35f,-3.5f},{4.1f,2.85f,-3.9f}},{.80f,.62f,.58f},.10f,true);
 s(PV2,{CLA+V{1.5f,-.6f,-.4f},{2.2f,.55f,-3.7f},{4.0f,.35f,-4.15f}},{.80f,.62f,.58f},.10f,true);
 s(PV3,{CLA+V{-1.5f,.7f,-.3f},{-3.2f,2.35f,-3.25f},{-5.1f,2.65f,-3.3f}},{.85f,.62f,.58f},.10f,true);
 s(PV4,{CLA+V{-1.5f,-.6f,-.4f},{-3.2f,.55f,-3.6f},{-5.1f,.25f,-3.85f}},{.85f,.62f,.58f},.10f,true);
 s(BR1,{{-1.15f,6.2f,-.25f},{-1.6f,7.5f,-.05f},{-2.15f,8.75f,.05f}},{.62f,.55f,.52f},.12f,true);
 s(BR2,{{-.25f,6.9f,-1.1f},{-.15f,7.9f,-1.1f},{.0f,8.75f,-1.05f}},{.42f,.36f,.34f},.10f,true);
 s(BR3,{{.65f,6.9f,-1.95f},{1.0f,7.8f,-2.05f},{1.5f,8.7f,-2.1f}},{.50f,.42f,.40f},.10f,true);
 s(CON,{loc(3.2f,-1.5f,1.6f),loc(2.35f,-2.7f,.2f),PV},{1.65f,1.42f,1.12f},.34f,false);
 s(LVOT,{loc(.5f,-.35f,1.5f),AV},{1.35f,1.12f},.5f,false);
 s(MO,{MV-A*.85f,MV+A*.8f},{1.30f,1.30f},.2f,false);s(TO,{TV-A*.85f,TV+A*.8f},{1.48f,1.48f},.2f,false);
 s(LAA,{CLA+V{1.5f,.9f,.9f},{1.95f,2.35f,-.75f},{2.45f,2.65f,.65f},{2.05f,2.75f,1.75f}},{.85f,.85f,.72f,.34f},.20f,false);
 s(RAA,{CRA+V{.3f,1.2f,.9f},{-3.55f,2.25f,1.6f},{-2.35f,2.75f,2.45f},{-1.35f,2.75f,2.85f}},{1.15f,1.10f,.88f,.34f},.20f,false);}
struct Pap{V a,b;float r0,r1;};static vector<Pap>paps;
static V onLV(float deg,float s,float r){float t=deg*M_PI/180;return U*(r*cosf(t))+W*(r*sinf(t))+A*s;}
static float cone(V p,const Pap&k){V ab=k.b-k.a;float f=cl(dot(p-k.a,ab)/dot(ab,ab));return len(p-(k.a+ab*f))-mx(k.r0,k.r1,f);}
struct S{float d,fat,ves,dep;};// d<0 inside tissue
struct Lum{float L,R,lv,rv,la,ra,ao,pa,ven;};
static Lum lumens(V p,float ch=-9){float s=dot(p,A);float t[NT];for(int i=0;i<NT;i++)t[i]=dT(T[i],p);
 // walls of the chambers get ridges: long ropes of muscle near the tip, combs in the ears
 float th=atan2f(dot(p,W),dot(p,U)),rr=hypotf(dot(p,U),dot(p,W));V rp={th*2.6f+2.2f*fbm(p*.45f),s*.42f,rr*.9f};
 float lv=lvIn(p,0);{float z=ss(1.6f,5.6f,s);if(lv>-1.0f&&lv<.9f){float n=fabsf(2*ns(rp*1.35f)-1),n2=fabsf(2*ns(rp*2.6f+V{3,3,3})-1);lv+=z*(.50f*(1-ss(0,.42f,n))+.22f*(1-ss(0,.45f,n2)))-.06f*z;}}
 for(auto&k:paps)if(&k-&paps[0]<2)lv=smax(lv,-cone(p,k),.28f);
 float rv=rvIn(p,0);rv=smax(rv,1.02f-lvIn(p,0)*1.0f-.0f,.35f);rv=smin(rv,max(t[CON],.95f-lvIn(p,0)),.7f);{float z=ss(.6f,3.4f,s);if(rv>-1.1f&&rv<.9f&&z>0){float n=fabsf(2*ns(rp*1.2f+V{9,2,4})-1),n2=fabsf(2*ns(rp*2.3f+V{7,1,1})-1);rv+=z*(.55f*(1-ss(0,.42f,n))+.22f*(1-ss(0,.45f,n2)))-.05f*z;}}
 for(size_t i=2;i<paps.size();i++)rv=smax(rv,-cone(p,paps[i]),.25f);
 float la=ell(p,CLA,X,Y,Z,{2.35f,1.75f,1.55f});la=smin(la,t[LAA]+.10f*(1-ss(0,.4f,fabsf(2*ns(p*2.6f)-1))),.35f);
 float ra=ell(p,CRA,X,Y,Z,{1.95f,2.35f,2.15f});ra=smin(ra,t[RAA],.5f);if(ra>-.6f&&ra<.6f){float c=fabsf(2*ns(V{p.x*.7f,(p.y+.5f*p.z)*2.6f,p.z*.6f})-1);ra+=.22f*(1-ss(0,.4f,c))*ss(-.6f,1.2f,p.z);}
 float pvn=min(min(t[PV1],t[PV2]),min(t[PV3],t[PV4]));float ao=smin(t[AO],min(min(t[BR1],t[BR2]),t[BR3]),.25f),pa=smin(t[PT_],smin(t[RPA],t[LPA],.3f),.4f),cav=smin(t[SVC],t[IVC],.3f);
 // keep walls between neighbors, then open the doorways
 la=smax(la,.42f-lv,.2f);la=max(la,.42f-t[LVOT]);ra=smax(ra,.38f-rv,.2f);ra=max(ra,.30f-la);ra=max(ra,.32f-ao);la=max(la,.28f-ao);pa=max(pa,.26f-ao);pa=max(pa,.26f-la);ra=max(ra,.28f-pa);cav=max(cav,.24f-ao);cav=max(cav,.24f-pa);pvn=max(pvn,.24f-ra);pvn=max(pvn,.22f-cav);pvn=max(pvn,.22f-pa);pvn=max(pvn,.22f-ao);
 float lvo=max(t[LVOT],.30f-rv);
 const float KEEP=.17f; float L=smin(lv,lvo,.35f);L=smin(L,max(t[MO],.3f-t[LVOT]),.12f);L=smin(L,la,.12f);if(ch>-8)L=max(L,ch+KEEP);L=smin(L,pvn,.35f);L=min(L,ao);
 float R=smin(rv,t[TO],.12f);R=smin(R,ra,.12f);if(ch>-8)R=max(R,ch+KEEP);R=smin(R,cav,.35f);R=min(R,pa);R=max(R,.24f-L);
 return{L,R,lv,rv,la,ra,ao,pa,cav<pvn?-cav-100:pvn};}
static vector<vector<V>>fatLines;static vector<float>fatR;
static float outerRaw(V p,float&vesOut,float&chOut){float t[NT];for(int i=0;i<NT;i++)t[i]=dT(T[i],p);auto ct=[&](int i){float d=t[i]-wall[i];if(hasCut[i])d=max(d,dot(p-cut[i].c,cut[i].n));return d;};
 float s=dot(p,A);float w=mx(1.05f,.58f,ss(4.5f,8.3f,s));float lv=lvIn(p,w),rv=smin(rvIn(p,.40f),t[CON]-.36f,.8f);float v=smin(lv,rv,.35f);
 float la=smin(ell(p,CLA,X,Y,Z,{2.68f,2.08f,1.88f}),t[LAA]-.27f+.13f*sinf(p.z*6+p.y*2)*ss(-.8f,.3f,p.z)*.5f,.4f),ra=smin(ell(p,CRA,X,Y,Z,{2.28f,2.70f,2.50f}),t[RAA]-.27f+.05f*sinf(p.x*7+p.y*3),.5f);
 float ch=smin(v,smin(la,ra,.3f),.18f);
 float art=smin(ct(AO),min(min(ct(BR1),ct(BR2)),ct(BR3)),.3f),pul=smin(t[PT_]-wall[PT_],smin(ct(RPA),ct(LPA),.35f),.45f),cav=min(ct(SVC),ct(IVC)),pv=min(min(ct(PV1),ct(PV2)),min(ct(PV3),ct(PV4)));
 float vs=min(min(art,pul),min(cav,pv));float side=min(art,pv)<min(pul,cav)?1:-1;chOut=ch;
 float d=smin(ch,smin(smin(pv,cav,.05f),smin(art,pul,.05f),.05f),.22f);vesOut=side*ss(-.30f,.30f,ch-vs);return d;}
static float fatD(V p){float m=9;for(size_t i=0;i<fatLines.size();i++){auto&l=fatLines[i];for(size_t j=0;j+1<l.size();j++){V a=l[j],b=l[j+1],ab=b-a;float q=len(p-a);if(q>2.2f)continue;float f=cl(dot(p-a,ab)/dot(ab,ab));m=min(m,len(p-(a+ab*f))-fatR[i]);}}return m;}
static V grad(V p){float a,b;const float h=.03f;V g={outerRaw(p+V{h,0,0},a,b)-outerRaw(p-V{h,0,0},a,b),outerRaw(p+V{0,h,0},a,b)-outerRaw(p-V{0,h,0},a,b),outerRaw(p+V{0,0,h},a,b)-outerRaw(p-V{0,0,h},a,b)};return nrm(g);}
static V proj(V p,float off=0){float a,b;for(int i=0;i<14;i++){float d=outerRaw(p,a,b)-off;p=p-grad(p)*(d*.8f);if(fabsf(d)<.004f)break;}return p;}
struct Ves{vector<V>p;vector<float>r;int kind;};static vector<Ves>ves;static uint32_t sd=7;static float rnd(){sd=sd*1664525u+1013904223u;return(sd>>8)/16777216.f;}
static vector<V> surfLine(vector<V>c,float off){Tube t=tube(c,vector<float>(c.size(),0),14);vector<V>o;for(V q:t.p)o.push_back(proj(q,off));for(int k=0;k<3;k++)for(size_t i=1;i+1<o.size();i++)o[i]=proj((o[i-1]+o[i]*2+o[i+1])*.25f,off);return o;}
static bool okSpot(V p){float a,b;outerRaw(p,a,b);return b<.12f&&fabsf(a)<.55f;}
static void grow(V p,V dir,float r,int kind,int depth,float L){Ves v;v.kind=kind;V n;int N=L/.11f;float curl=0;for(int i=0;i<N;i++){n=grad(p);v.p.push_back(p);v.r.push_back(r);curl=curl*.86f+(rnd()-.5f)*.26f;V side=crs(n,dir);dir=nrm(dir+side*curl+A*.05f);dir=nrm(dir-n*dot(n,dir));V q=proj(p+dir*.11f,-.2f*r);if(!okSpot(q))break;p=q;r*=.982f;
  if(depth<2&&i>5&&rnd()<.075f&&r>.045f){float sg=rnd()<.5f?-1:1;V d2=nrm(dir+crs(n,dir)*(sg*(.6f+.5f*rnd())));grow(p,d2,r*.70f,kind,depth+1,L*(.35f+.3f*rnd()));}if(r<.030f)break;}
 if(v.p.size()>5)ves.push_back(v);}
static void lift(){for(auto&v:ves)for(size_t i=0;i<v.p.size();i++){V n=grad(v.p[i]);v.p[i]=v.p[i]+n*(v.r[i]*(v.kind?.88f:.74f)+.012f);}}
static void mainV(vector<V>c,float r0,float r1,int kind,int nb,float fat){vector<V>l=surfLine(c,kind?.02f:-.02f);Ves v;v.kind=kind;v.p=l;for(size_t i=0;i<l.size();i++)v.r.push_back(mx(r0,r1,powf(i/float(l.size()-1),.8f)));ves.push_back(v);if(fat>0){fatLines.push_back(l);fatR.push_back(fat);}
 for(int k=0;k<nb;k++){int i=(.08f+.88f*(k+.6f*rnd())/nb)*(l.size()-2);V n=grad(l[i]),d=nrm(l[i+1]-l[i]);float sg=k&1?1:-1;grow(l[i],nrm(d*.55f+crs(n,d)*sg),v.r[i]*(.45f+.2f*rnd()),kind,1,1.8f+2.6f*rnd());}}
int main(int c,char**v){setup();
 paps={{onLV(-118,6.4f,2.0f),onLV(-122,3.35f,1.30f),.62f,.30f},{onLV(118,6.2f,2.0f),onLV(125,3.45f,1.25f),.60f,.30f},{onLV(8,5.2f,5.1f),onLV(14,2.9f,4.45f),.42f,.22f},{onLV(-12,4.3f,3.0f),onLV(8,5.0f,5.0f),.20f,.20f},{onLV(48,4.6f,4.3f),onLV(40,2.7f,3.9f),.36f,.2f}};
 // fat in the grooves first (from the main vessel lines), then branches
 auto P=[&](float deg,float s,float r){return onLV(deg,s,r);};
 mainV({AV+V{1.05f,.95f,-.1f},P(-88,-.9f,3.9f),P(-74,.4f,3.9f),P(-66,2,3.8f),P(-60,4,3.7f),P(-56,6,3.2f),P(-50,7.6f,2.3f),P(-20,8.7f,.9f)},.19f,.07f,0,13,.42f);      // left anterior descending
 mainV({P(-86,-.6f,3.9f),P(-110,-.35f,3.9f),P(-140,-.2f,3.8f),P(-175,-.1f,3.8f),P(150,0,3.8f)},.17f,.08f,0,3,.42f);                                                   // circumflex
 mainV({P(-128,-.1f,3.8f),P(-132,2,3.6f),P(-128,4.5f,3.2f),P(-120,6.6f,2.4f)},.12f,.04f,0,8,.10f);mainV({P(-172,0,3.8f),P(-170,2.2f,3.6f),P(-165,4.6f,3.2f),P(-160,6.6f,2.3f)},.12f,.04f,0,8,.10f);
 mainV({AV+V{-.6f,.75f,1.3f},P(-26,-.6f,5.0f),P(-8,-.35f,5.8f),P(10,-.15f,6.0f),P(28,0,5.9f),P(46,.1f,5.3f),P(62,.1f,4.7f),P(76,.1f,4.0f)},.19f,.13f,0,6,.46f);          // right coronary
 mainV({P(76,.1f,4.0f),P(78,2,3.9f),P(74,4,3.7f),P(66,6,3.0f),P(50,7.6f,2.0f)},.12f,.05f,0,9,.30f);                                                                     // down the back
 mainV({P(14,-.1f,6.0f),P(16,1.6f,5.8f),P(16,3.4f,5.2f),P(14,5.2f,4.2f)},.11f,.04f,0,7,.12f);mainV({P(-14,0,5.7f),P(-18,1.6f,5.5f),P(-22,3.2f,5.0f)},.09f,.035f,0,5,.05f);
 mainV({P(-54,7.3f,2.5f),P(-68,5.8f,3.3f),P(-73,4,3.7f),P(-78,2,3.8f),P(-86,.5f,3.9f),P(-105,-.1f,3.9f),P(-140,.05f,3.8f),P(-175,.15f,3.8f),P(150,.2f,3.8f),P(115,.15f,3.9f),P(85,-.1f,4.0f)},.07f,.40f,1,5,.2f);  // great vein into the coronary sinus
 mainV({P(60,7.2f,2.3f),P(84,5.6f,3.2f),P(88,3,3.8f),P(86,.6f,4.0f)},.06f,.20f,1,3,.1f);mainV({P(-150,6.4f,2.5f),P(-152,3.5f,3.4f),P(-150,.5f,3.8f)},.05f,.14f,1,3,0);
 lift();const float h=.08f;const V O={-6.56f,-7.64f,-6.08f};const int nx=172,ny=214,nz=158;const float BAND=.48f;
 vector<float>D((size_t)nx*ny*nz),F(D.size()),B(D.size()),E(D.size());vector<Lum>LU(D.size());
 {vector<thread>th;int nt=max(2u,thread::hardware_concurrency());for(int t=0;t<nt;t++)th.emplace_back([&,t]{for(int k=t;k<nz;k+=nt)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){V p=O+V{i*h,j*h,k*h};size_t q=((size_t)k*ny+j)*nx+i;float vo,ch;float o=outerRaw(p,vo,ch);Lum l=lumens(p,ch);LU[q]=l;float in=min(l.L,l.R);
   float fd=o<1.2f&&o>-1.3f?fatD(p):9;float lump=.13f*(fbm(p*1.9f)-.5f)+.07f*(ns(p*4.6f)-.5f);float fatty=fd+lump*2;// fat fills the groove and stands a little proud
   float base=o;float raise=.16f*ss(.55f,-.15f,fatty);o=o-raise-.02f*(ns(p*3.1f)-.5f);float d=max(o,-in);D[q]=d;F[q]=ss(.16f,-.10f,fatty)*ss(-.62f,-.30f,base-0.f);B[q]=vo;float dO=max(0.f,-o),dL=max(0.f,in);E[q]=dO/(dO+dL+1e-4f);if(o>=0)E[q]=0;if(in<=0)E[q]=1;}});for(auto&t:th)t.join();}
 // true distances, so shadows and soft shading can trust them
 {vector<float>N(D.size(),9);auto id=[&](int i,int j,int k){return((size_t)k*ny+j)*nx+i;};for(int k=1;k<nz-1;k++)for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){size_t q=id(i,j,k);float a=D[q];float gx=(D[q+1]-D[q-1])/2,gy=(D[q+nx]-D[q-nx])/2,gz=(D[q+nx*ny]-D[q-nx*ny])/2,g=sqrtf(gx*gx+gy*gy+gz*gz);bool nb=false;for(size_t o:{(size_t)1,(size_t)nx,(size_t)nx*ny})if((D[q+o]<0)!=(a<0)||(D[q-o]<0)!=(a<0))nb=true;if(nb)N[q]=min(fabsf(a)/max(g,h*.5f)*h,h*1.2f);}
  for(int it=0;it<2;it++)for(int o=0;o<8;o++)for(int kk=1;kk<nz-1;kk++){int k=o&4?nz-1-kk:kk;for(int jj=1;jj<ny-1;jj++){int j=o&2?ny-1-jj:jj;for(int ii=1;ii<nx-1;ii++){int i=o&1?nx-1-ii:ii;size_t q=id(i,j,k);float a=min(N[q-1],N[q+1]),b=min(N[q-nx],N[q+nx]),e=min(N[q-nx*ny],N[q+nx*ny]);if(a>b)swap(a,b);if(b>e)swap(b,e);if(a>b)swap(a,b);float x=a+h;if(x>b){float ds=2*h*h-(a-b)*(a-b);x=(a+b+sqrtf(max(ds,0.f)))/2;if(x>e){float S=a+b+e,ds2=S*S-3*(a*a+b*b+e*e-h*h);x=(S+sqrtf(max(ds2,0.f)))/3;}}if(x<N[q])N[q]=x;}}}
  for(size_t q=0;q<D.size();q++)D[q]=D[q]<0?-N[q]:N[q];}
 string out;auto w=[&](const void*p,size_t n){out.append((const char*)p,n);};
 // volumes of the chambers, in ml, for the record
 {double lv=0,rv=0,la=0,ra=0,mu=0;for(size_t q=0;q<D.size();q++){auto&l=LU[q];V p=O+V{(q%nx)*h,((q/nx)%ny)*h,(float)(q/(nx*ny))*h};float s=dot(p,A);if(l.lv<0)lv++;if(l.rv<0&&dot(p-PV,nrm(V{.25f,.75f,-.35f}))<0)rv++;if(l.la<0)la++;if(l.ra<0)ra++;if(D[q]<0&&s>-.3f)mu++;}double c3=h*h*h;fprintf(stderr,"ml: LV %.0f RV %.0f LA %.0f RA %.0f, ventricle walls %.0f\n",lv*c3,rv*c3,la*c3,ra*c3,mu*c3);}
 const int bx=nx/2,by=ny/2,bz=nz/2;
 // electricity grid, 2.4 mm: 0 nothing, 1 atrium, 2 ventricle, 3 fast lining of the ventricles
 const float H=.24f;const int ex=58,ey=72,ez=53;vector<uint8_t>G(ex*ey*ez),GD(G.size()),GS(G.size());int cn[4]={};for(int k=0;k<ez;k++)for(int j=0;j<ey;j++)for(int i=0;i<ex;i++){V p=O+V{i*H,j*H,k*H};int q=(k*ey+j)*ex+i;V g=(p-O)*(1/h);int a=cl(roundf(g.x),0,nx-1),b=cl(roundf(g.y),0,ny-1),e=cl(roundf(g.z),0,nz-1);size_t Q=((size_t)e*ny+b)*nx+a;const Lum&l=LU[Q];float s=dot(p,A);if(D[Q]>.10f)continue;float ves=fabsf(B[Q]);float lv=lvIn(p,1.05f),rv=smin(rvIn(p,.42f),dT(T[CON],p)-.38f,.5f);bool vent=min(lv,rv)<.08f&&s>-.05f-(rv<lv?1.0f:0.f);bool atr=!vent&&(ell(p,CLA,X,Y,Z,{2.7f,2.1f,1.9f})<.1f||ell(p,CRA,X,Y,Z,{2.3f,2.72f,2.52f})<.1f||dT(T[LAA],p)<.32f||dT(T[RAA],p)<.32f);if(!vent&&(!atr||s>.6f))continue;if(ves>.8f&&!vent&&!atr)continue;G[q]=atr?1:(min(l.lv,l.rv)<.20f&&s>.7f?3:2);GD[q]=cl(E[Q])*255;GS[q]=vent?(lv<rv||lvIn(p,1.0f)<0?1:2):(p.x<-2.5f+.0f?4:3);cn[G[q]]++;}
 fprintf(stderr,"cells: atria %d, walls %d, fast lining %d\n",cn[1],cn[2],cn[3]);
 // blood routes
 vector<vector<V>>route={
  {T[SVC].p.back(),{-3.80f,4.6f,-.8f},{-3.9f,2.4f,-.5f},CRA+V{0,.4f,0},TV-A*.7f,TV+A*.8f,loc(4.1f,1.0f,2.6f),loc(4.1f,.1f,4.0f),loc(4.2f,-.9f,2.6f),loc(3.3f,-1.9f,1.1f),loc(2.35f,-2.75f,.1f),PV,PV+V{.25f,.75f,-.35f},{.78f,4.35f,1.15f},{.72f,4.72f,.05f},{-.4f,4.58f,-1.6f},{-2.3f,4.35f,-2.25f},{-3.9f,4.2f,-2.35f},T[RPA].p.back()},
  {T[IVC].p.back(),{-3.95f,-2.3f,-.85f},CRA+V{0,-.8f,-.1f},CRA+V{.3f,0,.3f},TV-A*.7f,TV+A*.8f,loc(4.0f,.9f,2.4f),loc(4.2f,.0f,3.6f),loc(4.1f,-1.0f,2.4f),loc(3.3f,-1.9f,1.1f),loc(2.35f,-2.75f,.1f),PV,PV+V{.25f,.75f,-.35f},{.78f,4.35f,1.15f},{.72f,4.72f,.05f},{1.7f,5.0f,-1.15f},{3.0f,5.05f,-1.75f},T[LPA].p.back()}};
 for(int i=0;i<4;i++){auto&t=T[PV1+i];route.push_back({t.p.back(),t.p[t.p.size()/2],CLA+V{i<2?1.0f:-1.0f,.2f,.1f},CLA+V{.3f,-.2f,.6f},MV-A*.6f,MV+A*.9f,loc(-.55f,.5f,3.0f),loc(-.25f,.25f,5.2f),loc(.45f,-.3f,4.6f),loc(.6f,-.45f,2.4f),loc(.95f,-.75f,.6f),AV,AV-A*.9f+V{-.15f,.25f,-.05f},{-1.55f,3.0f,1.0f},{-1.65f,5.0f,.55f},{-.80f,6.75f,-.65f},{.75f,6.95f,-2.05f},{1.75f,5.65f,-3.25f},{1.95f,3.9f,-4.0f},T[AO].p.back()});}
 auto lumAt=[&](V p){Lum l=lumens(p);return-min(l.L,l.R);};
 float hd[]={h,O.x,O.y,O.z,(float)nx,(float)ny,(float)nz,BAND,H,(float)ex,(float)ey,(float)ez,A.x,A.y,A.z,U.x,U.y,U.z,W.x,W.y,W.z,MV.x,MV.y,MV.z,AV.x,AV.y,AV.z,TV.x,TV.y,TV.z,PV.x,PV.y,PV.z,CLA.x,CLA.y,CLA.z,CRA.x,CRA.y,CRA.z,(float)ves.size(),(float)route.size(),(float)paps.size()};float nh=sizeof(hd)/4;w(&nh,4);w(hd,sizeof hd);
 for(auto&p:paps){float a[]={p.b.x,p.b.y,p.b.z,p.r1};w(a,16);}
 for(auto&r:route){Tube t=tube(r,vector<float>(r.size(),0),8);const int N=96;vector<float>cum={0};for(size_t i=1;i<t.p.size();i++)cum.push_back(cum.back()+len(t.p[i]-t.p[i-1]));vector<float>o;size_t j=0;V door[2]={dot(r[0]-TV,U)*0+0?TV:(&r-&route[0]<2?TV:MV),(&r-&route[0]<2?PV:AV)};float du[2]={0,0},best[2]={9,9};for(int i=0;i<N;i++){float s=cum.back()*i/(N-1);while(j+2<cum.size()&&cum[j+1]<s)j++;float f=(s-cum[j])/(cum[j+1]-cum[j]);V p=t.p[j]+(t.p[j+1]-t.p[j])*cl(f);float d=lumAt(p);for(int k=0;k<2;k++){float q=len(p-door[k]);if(q<best[k]){best[k]=q;du[k]=i/float(N-1);}}o.insert(o.end(),{p.x,p.y,p.z,d});}float hh[4]={cum.back(),du[0],du[1],0};w(hh,16);w(o.data(),o.size()*4);float mn=9;int mi=0;for(int i=2;i<N-2;i++)if(o[i*4+3]<mn){mn=o[i*4+3];mi=i;}fprintf(stderr,"route %.1f cm, tightest %.2f at %d, doors %.2f %.2f\n",cum.back(),mn,mi,du[0],du[1]);}
 size_t vp=0;for(auto&q:ves){float a[2]={(float)q.p.size(),(float)q.kind};w(a,8);vp+=q.p.size();for(size_t i=0;i<q.p.size();i++){float b[4]={q.p[i].x,q.p[i].y,q.p[i].z,q.r[i]};w(b,16);}}
 fprintf(stderr,"%zu vessels, %zu points\n",ves.size(),vp);
 w(G.data(),G.size());w(GD.data(),GD.size());w(GS.data(),GS.size());
 vector<uint8_t>d8(D.size());for(size_t q=0;q<D.size();q++)d8[q]=cl(.5f+D[q]/BAND*.5f)*255+.5f;w(d8.data(),d8.size());
 for(int ch=0;ch<3;ch++){vector<uint8_t>o(bx*by*bz);for(int k=0;k<bz;k++)for(int j=0;j<by;j++)for(int i=0;i<bx;i++){float s=0;for(int e=0;e<8;e++){size_t q=((size_t)(k*2+(e>>2))*ny+j*2+(e>>1&1))*nx+i*2+(e&1);s+=ch==0?F[q]:ch==1?B[q]*.5f+.5f:E[q];}o[(k*by+j)*bx+i]=cl(s/8)*255+.5f;}w(o.data(),o.size());}
 FILE*f=fopen(v[1],"wb");fwrite(out.data(),1,out.size(),f);fclose(f);fprintf(stderr,"%zu bytes\n",out.size());}
