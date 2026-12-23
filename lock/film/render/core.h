// Unidirectional spectral-free path tracer. This one file is compiled twice:
// as C++ (Embree, look development) and as Metal Shading Language (hardware ray tracing, final frames).
#ifdef __METAL_VERSION__
#include <metal_stdlib>
#include <metal_raytracing>
using namespace metal; using namespace raytracing;
#define DEV const device
#define THR thread
#define CON constant
#define FN static inline
#define F2(...) float2(__VA_ARGS__)
#define F3(...) float3(__VA_ARGS__)
#define CTXP instance_acceleration_structure AS, DEV float* vb, DEV uint* ib, DEV uint* mb, DEV uint* mt, DEV float* xf, DEV uint* im
#define CTXA AS,vb,ib,mb,mt,xf,im
#else
#include "shim.h"
#endif
#define PI 3.14159265f
struct Uni{ uint w,h,spp,s0,frame,nl,mode,maxd; float cp[4],cr[4],cu[4],cf[4]; // cf.w = tan(half fov y)
  float lens[4]; // aperture radius, focus dist, blades rotation, anamorphic
  float env[4]; float misc[4]; float li[8][16]; }; // light: c,u,v,rgb, soft, oneSided, _,_
struct Hit{ float t; uint inst,prim; float u,v; };

FN float sq(float x){return x*x;}
FN float sat1(float x){return clamp(x,0.f,1.f);}
FN uint hashu(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; }
FN uint hc(uint a,uint b){ return a^(b+0x9e3779b9u+(a<<6)+(a>>2)); }
FN uint revb(uint x){ x=(x<<16)|(x>>16); x=((x&0x00ff00ffu)<<8)|((x&0xff00ff00u)>>8); x=((x&0x0f0f0f0fu)<<4)|((x&0xf0f0f0f0u)>>4); x=((x&0x33333333u)<<2)|((x&0xccccccccu)>>2); x=((x&0x55555555u)<<1)|((x&0xaaaaaaaau)>>1); return x; }
FN uint lk(uint x,uint s){ x+=s; x^=x*0x6c50b47cu; x^=x*0xb82f1e52u; x^=x*0xc7afe638u; x^=x*0x8d22f6e6u; return x; }
FN uint owen(uint x,uint s){ return revb(lk(revb(x),s)); }
FN uint sob1(uint i){ uint r=0,v=0x80000000u; for(int k=0;k<16&&i;k++){ if(i&1u)r^=v; i>>=1; v^=v>>1; } return r; } // dim 2
struct Rng{ uint idx,seed,dim; };
FN float2 r2(THR Rng& g){ uint s=hashu(hc(g.seed,g.dim++)); uint i=owen(g.idx,s); uint a=owen(revb(i),hashu(s^0x51633e2du)), b=owen(sob1(i),hashu(s^0x68bc21ebu)); return min(F2((float)a,(float)b)*2.3283064e-10f,F2(0.99999994f,0.99999994f)); }

// ---- value noise -------------------------------------------------------
FN float h1(int x,int y,int z){ uint h=hashu((uint)x*0x8da6b343u^(uint)y*0xd8163841u^(uint)z*0xcb1ab31fu); return (float)(h>>8)*(1.f/16777216.f); }
FN float n2(float x,float y,int s){ float fx=floor(x),fy=floor(y); int ix=(int)fx,iy=(int)fy; x-=fx;y-=fy; x=x*x*(3-2*x);y=y*y*(3-2*y);
  float a=h1(ix,iy,s),b=h1(ix+1,iy,s),c=h1(ix,iy+1,s),d=h1(ix+1,iy+1,s); return a+(b-a)*x+(c-a)*y+(a-b-c+d)*x*y; }
FN float fbm(float x,float y,int s){ float r=0,a=.5f; for(int i=0;i<5;i++){ r+=a*n2(x,y,s+i); x=x*2.03f+7.1f; y=y*2.01f+3.7f; a*=.5f; } return r; }

// ---- surfaces ----------------------------------------------------------
struct Mat{ int type; float3 col; float ax,ay; float3 T; float3 dn; float ior; float3 sig; float3 dif; }; // type 0 conductor 1 coated diffuse 2 dielectric 3 thin glass
FN void groove(THR Mat& m,float3 along,float3 nrm,float cAcross,float cAlong,float f,float amp,int s){
  float3 ac=cross(nrm,along); float g=(n2(cAcross*f,cAlong*f*.012f,s)-.5f)+.6f*(n2(cAcross*f*2.7f,cAlong*f*.03f,s+5)-.5f)+.35f*(n2(cAcross*f*.23f,cAlong*f*.006f,s+9)-.5f);
  m.dn+=ac*g*amp; m.T=along; }
FN Mat material(uint id,float3 p,float3 n,float cosv){
  Mat m; m.type=0; m.col=F3(.77f,.75f,.73f); m.ax=m.ay=.08f; m.T=F3(1,0,0); m.dn=F3(0,0,0); m.ior=1.5f; m.sig=F3(0,0,0); m.dif=F3(0,0,0);
  float r=sqrt(p.x*p.x+p.y*p.y)+1e-6f, th=atan2(p.y,p.x); float3 er=F3(p.x/r,p.y/r,0), et=F3(-p.y/r,p.x/r,0);
  float sm=n2(p.x*1.3f+p.z,p.y*1.3f,77); // faint handling smudge
  switch(id){
  case 0: { m.ax=m.ay=.045f+.05f*sm*sm; float s=n2(p.x*23+p.z*31,p.y*23-p.z*17,3); m.dn=F3(s-.5f,n2(p.x*19,p.y*21+p.z*9,4)-.5f,0)*.012f; } break; // hand-polished bevel
  case 1: { // Geneva stripes on rhodium
    float x=p.x*.819f+p.y*.574f, y=-p.x*.574f+p.y*.819f; float W=1.35f; float k=floor(x/W); float u=x/W-k; float3 ex=F3(.819f,.574f,0),ey=F3(-.574f,.819f,0);
    float a=(u-.5f)*1.1f; float3 al=normalize(ey*cos(a)+ex*sin(a)); float across=(y*1.f+ .55f*W*(u-.5f)*(u-.5f)*1.1f*2.f); 
    groove(m,normalize(ex*cos(a*.0f)+ey*(u-.5f)*1.1f),n,across,x,34,.10f,(int)k*7+11); m.dn+=ex*(u-.5f)*.34f; m.ax=.10f; m.ay=.24f; m.col=F3(.80f,.785f,.77f); (void)al; } break;
  case 2: { // perlage on ruthenium
    float S=.66f,R=.485f; float gx=p.x/S,gy=p.y/(S*.866f); int by=(int)floor(gy)+1; float2 c=F2(0,0); bool ok=false; int cid=0;
    for(int j=0;j<4&&!ok;j++){ int iy=by-j+0; float off=(iy&1)?.5f:0.f; int bx=(int)floor(gx-off)+1; for(int i=0;i<3&&!ok;i++){ int ix=bx-i+0; float cx=((float)ix+off)*S,cy=(float)iy*S*.866f; if(sq(p.x-cx)+sq(p.y-cy)<R*R){c=F2(cx,cy);ok=true;cid=ix*131+iy;} } }
    float2 q=F2(p.x-c.x,p.y-c.y); float rr=sqrt(q.x*q.x+q.y*q.y)+1e-5f; float3 e=F3(q.x/rr,q.y/rr,0), t=F3(-q.y/rr,q.x/rr,0);
    groove(m,t,n,rr,atan2(q.y,q.x)*.3f,36,.07f,cid&255); m.dn+=e*(rr/R-.4f)*.05f; m.ax=.13f;m.ay=.30f; m.col=F3(.33f,.335f,.34f); } break;
  case 3: { groove(m,et,n,r,th*r,38,.09f,21); m.ax=.10f;m.ay=.25f; m.col=F3(.96f,.70f,.49f); } break; // rose-gilt circular grain
  case 4: { groove(m,F3(1,0,0),n,p.y+p.z*.7f,p.x,26,.10f,31); m.ax=.10f;m.ay=.27f; m.col=F3(.66f,.645f,.63f); } break; // straight brushed steel
  case 5: { groove(m,er,n,th*17.f,r,22,.10f,41); m.ax=.10f;m.ay=.26f; m.col=F3(.68f,.665f,.65f); } break; // sunray steel
  case 6: { m.ax=m.ay=.05f+.04f*sm; float k=pow(1-cosv,2.f); m.col=mix(F3(.020f,.085f,.30f),F3(.14f,.15f,.34f),k); m.dn=F3(n2(p.x*17,p.y*17,5)-.5f,n2(p.x*19,p.y*13,6)-.5f,0)*.02f; } break; // blued steel
  case 7: { m.type=2; m.ior=1.77f; m.sig=F3(.10f,5.5f,3.3f); } break; // ruby
  case 8: { m.ax=m.ay=.06f+.05f*sm; m.col=F3(1.0f,.76f,.40f); } break; // gold polished
  case 9: { m.ax=m.ay=.30f; m.dn=F3(n2(p.x*55,p.y*55,7)-.5f,n2(p.x*55,p.y*55,8)-.5f,0)*.30f; m.col=F3(.72f,.71f,.70f); } break; // frosted rhodium
  case 10:{ groove(m,et,n,r+p.z,th*r,44,.045f,51); m.ax=.07f;m.ay=.15f; m.col=F3(1.0f,.77f,.45f); } break; // balance, satin gold
  case 11:{ m.ax=m.ay=.09f; float k=pow(1-cosv,1.6f); m.col=mix(F3(.030f,.13f,.42f),F3(.20f,.20f,.46f),k); } break; // hairspring
  case 12:{ m.ax=.12f;m.ay=.20f; float s=n2(p.x*5,p.y*5,9); m.col=F3(.50f,.51f,.53f)*(.75f+.35f*s); m.dn=F3(0,0,n2(p.z*60,th*2,10)-.5f)*.10f; } break; // mainspring
  case 13:{ m.type=3; m.ior=1.77f; } break; // sapphire crystal, AR coated
  case 14:{ m.type=1; m.dif=F3(.012f,.013f,.016f); groove(m,er,n,th*15.f,r,14,.07f,61); m.ax=.18f;m.ay=.30f; m.ior=1.5f; } break; // black sunray flange
  case 15:{ m.type=1; m.dif=F3(.80f,.79f,.74f); m.ax=m.ay=.35f; } break; // white print, lume
  case 16:{ m.type=1; m.dif=F3(.016f,.013f,.012f); m.ax=m.ay=.30f; float cx=p.x*1.5f,cy=p.y*1.5f; float best=9,b2=9; float2 bv=F2(0,0); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ int ix=(int)floor(cx)+i,iy=(int)floor(cy)+j; float2 d=F2((float)ix+h1(ix,iy,1)-cx,(float)iy+h1(ix,iy,2)-cy); float l=dot(d,d); if(l<best){b2=best;best=l;bv=d;} else if(l<b2)b2=l; }
      float e=1-sat1((sqrt(b2)-sqrt(best))*3.f); m.dn=F3(bv.x,bv.y,0)*(-.35f-1.1f*e*e); m.dn+=F3(n2(p.x*22,p.y*22,3)-.5f,n2(p.x*22,p.y*22,4)-.5f,0)*.22f; m.dif=m.dif*(1.2f-.7f*e); } break; // leather grain
  case 17:{ m.type=1; m.dif=F3(.30f,.28f,.25f); m.ax=m.ay=.5f; } break; // thread
  case 18:{ m.type=1; m.ior=1.5f; float h=fbm(p.x*.05f,p.y*.05f,91),g=fbm(p.x*.6f+3,p.y*.6f,131); float sp=n2(p.x*7,p.y*7,55); sp=sp*sp*sp*sp; m.dif=F3(.0035f,.0038f,.0045f)*(1+6*sp+2*g); float hz=sat1((h-.42f)*4.f); m.ax=m.ay=.018f+.11f*hz*(.5f+g);
      m.dn=F3(n2(p.x*.09f,p.y*.09f,7)-.5f,n2(p.x*.09f,p.y*.09f,8)-.5f,0)*.010f+F3(n2(p.x*2.3f,p.y*2.3f,5)-.5f,n2(p.x*2.3f,p.y*2.3f,6)-.5f,0)*.006f; } break; // polished black stone, damp haze in patches
  case 19:{ m.type=2; m.ior=1.33f; } break; // water
  case 20:{ m.type=1; m.dif=F3(.55f,.53f,.50f); m.ax=m.ay=.6f; } break; // dust
  case 21:{ // rotor: rose gold with engine-turned waves
      float w=sin(th*96.f+ sin(r*9.f)*1.6f); float w2=cos(th*96.f+sin(r*9.f)*1.6f); m.dn=et*w2*.16f+er*w2*cos(r*9.f)*.12f; m.T=er; m.ax=.09f;m.ay=.13f; (void)w; m.col=F3(.97f,.69f,.47f); } break;
  case 22:{ groove(m,et,n,r,th*r,30,.08f,71); m.ax=.10f;m.ay=.24f; m.col=F3(.30f,.295f,.30f); } break; // ruthenium circular
  case 23:{ groove(m,et,n,r+p.z*.8f,th*r,30,.05f,81); m.ax=.08f;m.ay=.18f; m.col=F3(.70f,.685f,.67f); } break; // turned steel (pinions, arbors)
  case 24:{ m.ax=m.ay=.035f; m.col=F3(.68f,.665f,.65f); m.dn=F3(n2(p.x*2.1f,p.y*2.1f+p.z,5)-.5f,n2(p.x*2.3f+p.z,p.y*2.f,6)-.5f,0)*.004f; } break; // mirror-polished case
  case 25:{ m.ax=.16f;m.ay=.30f; m.col=F3(.95f,.68f,.46f); groove(m,et,n,p.z,th*r,40,.08f,83);} break; // gear flanks
  case 26:{ groove(m,et,n,r,th*r,30,.075f,91); m.ax=.08f;m.ay=.20f; m.col=F3(.98f,.71f,.48f); } break; // rotor top, circular satin gold
  case 27:{ groove(m,et,n,p.z,th*r,26,.05f,93); m.ax=.07f;m.ay=.16f; m.col=F3(.98f,.71f,.48f); } break; // rotor flank
  // ---- padlock ----
  case 30: { float3 al=F3(1,0,0); float ac=fabs(n.y)>.7f?p.z:p.y+p.z*.3f; if(fabs(n.x)>.7f){al=F3(0,0,1);ac=p.y;} groove(m,al,n,ac,fabs(n.x)>.7f?p.z:p.x,17,.085f,201); float w=n2(p.x*.35f,p.z*.35f,203); m.ax=.12f+.012f*w;m.ay=.285f+.015f*w; m.col=F3(1.0f,.72f,.32f)*(.96f+.03f*w); } break; // satin brass
  case 31: { float dx=p.x-60.f,dz=p.z+95.f; float q=sqrt(dx*dx+dz*dz); float3 e=F3(dx/q,0,dz/q),t=F3(-dz/q,0,dx/q); groove(m,t,n,q,atan2(dz,dx)*40.f,11,.05f,211); float s=q/1.7f; s=s-floor(s); m.dn+=e*(s-.5f)*.035f; m.ax=.13f;m.ay=.24f; m.col=F3(1.0f,.76f,.38f); } break; // milled section face
  case 32: { groove(m,F3(0,1,0),n,p.x+p.z,p.y,20,.06f,221); m.ax=.16f;m.ay=.30f; m.col=F3(.86f,.62f,.30f); } break; // bored holes
  case 33: case 41: case 34: case 45: case 46: { float rr=sqrt(p.y*p.y+p.z*p.z)+1e-6f; float3 e=F3(0,p.y/rr,p.z/rr),t=F3(0,-p.z/rr,p.y/rr); if(id==33||id==41){ if(fabs(n.x)>.7f)groove(m,t,n,rr,atan2(p.z,p.y)*rr,20,.06f,231); else groove(m,t,n,p.x,atan2(p.z,p.y)*rr,20,.07f,232); m.ax=.09f;m.ay=.20f; m.col=id==33?F3(.70f,.70f,.71f):F3(.33f,.33f,.35f); }
     else { groove(m,F3(1,0,0),n,p.z+p.y,p.x,15,.06f,241); m.ax=.13f;m.ay=.26f; m.col=id==46?F3(.20f,.20f,.215f):id==45?F3(.42f,.42f,.44f):F3(.74f,.74f,.75f); } (void)e; } break; // nickel plug, actuator
  case 35: { groove(m,et,n,r*(fabs(n.z)>.7f?1.f:0.f)+p.z,th*r,26,.055f,251); m.ax=.075f;m.ay=.15f; m.col=F3(.98f,.50f,.30f); } break; // copper key pins
  case 36: { groove(m,et,n,r*(fabs(n.z)>.7f?1.f:0.f)+p.z,th*r,26,.045f,261); m.ax=.075f;m.ay=.14f; float k=pow(1-cosv,2.f); m.col=mix(F3(.030f,.13f,.46f),F3(.20f,.20f,.45f),k); } break; // blued driver pins
  case 37: { m.ax=m.ay=.04f+.03f*n2(p.x*.5f,p.y*.5f+p.z*.4f,271); m.col=F3(.70f,.70f,.71f); m.dn=F3(n2(p.x*2.1f,p.y*2.1f+p.z,5)-.5f,n2(p.x*2.3f+p.z,p.y*2.f,6)-.5f,0)*.004f; } break; // chromed shackle, balls
  case 38: { m.ax=m.ay=.11f; m.col=F3(.72f,.71f,.70f); } break; // spring wire
  case 39: case 42: { float3 al=id==39?F3(1,0,0):(fabs(p.z)>4.f?F3(0,0,1):F3(1,0,0)); groove(m,al,n,id==39?p.z+p.y:p.y+p.x*.2f,id==39?p.x:p.z,24,.07f,281); m.ax=.08f;m.ay=.20f; m.col=F3(.62f,.61f,.60f); } break; // tool steel
  case 40: { m.type=1; m.dif=F3(.020f,.021f,.024f); m.ax=m.ay=.33f; m.dn=F3(n2(p.x*9,p.z*9,291)-.5f,0,n2(p.x*9,p.z*9,292)-.5f)*.10f; } break; // moulded grip
  case 44: { m.type=1; m.dif=F3(.050f,.062f,.075f); m.ax=m.ay=.6f; } break; // backdrop
  case 43: { m.type=1; m.dif=F3(.022f,.018f,.014f); m.ax=m.ay=.5f; } break; // engraving fill
  default: break; }
  return m; }

// ---- microfacet --------------------------------------------------------
FN float Dg(float3 h,float ax,float ay){ float k=sq(h.x/ax)+sq(h.y/ay)+h.z*h.z; return 1/(PI*ax*ay*k*k); }
FN float Lm(float3 v,float ax,float ay){ return .5f*(-1+sqrt(1+(sq(ax*v.x)+sq(ay*v.y))/max(v.z*v.z,1e-9f))); }
FN float3 vndf(float3 V,float ax,float ay,float2 u){ float3 Vh=normalize(F3(ax*V.x,ay*V.y,V.z)); float ph=2*PI*u.x; float z=(1-u.y)*(1+Vh.z)-Vh.z; float s=sqrt(sat1(1-z*z)); float3 h=F3(s*cos(ph),s*sin(ph),z)+Vh; return normalize(F3(ax*h.x,ay*h.y,max(1e-6f,h.z))); }
FN float fres(float c,float eta){ // eta = ni/nt
  float s2=eta*eta*(1-c*c); if(s2>=1)return 1; float ct=sqrt(1-s2); float a=(eta*c-ct)/(eta*c+ct),b=(c-eta*ct)/(c+eta*ct); return .5f*(a*a+b*b); }
FN float3 schl(float3 f0,float c){ float k=1-c; k=k*k*k*k*k; return f0+(F3(1,1,1)-f0)*k; }
FN float lum(float3 c){ return dot(c,F3(.2126f,.7152f,.0722f)); }
// returns f*cos, pdf in w-out
FN float3 bsdf(THR const Mat& m,float3 V,float3 L,THR float& pdf){ pdf=0; if(L.z<=1e-5f||V.z<=1e-5f)return F3(0,0,0);
  float3 H=normalize(V+L); float D=Dg(H,m.ax,m.ay),lv=Lm(V,m.ax,m.ay),ll=Lm(L,m.ax,m.ay); float G2=1/(1+lv+ll),G1=1/(1+lv); float vh=max(dot(V,H),1e-6f); float sp=D*G2/(4*V.z); float ps=G1*D/(4*V.z);
  if(m.type==0){ pdf=ps; return schl(m.col,vh)*sp; }
  float f=fres(vh,1/m.ior); float pr=.25f+.5f*fres(V.z,1/m.ior); if(lum(m.dif)<.03f)pr=max(pr,.6f); float ft=(1-fres(V.z,1/m.ior))*(1-fres(L.z,1/m.ior)); pdf=pr*ps+(1-pr)*L.z/PI; return F3(f,f,f)*sp+m.dif*(ft*L.z/PI*1.1f); }
FN float3 sampleB(THR const Mat& m,float3 V,float2 u,float c){ 
  if(m.type==1){ float pr=.25f+.5f*fres(V.z,1/m.ior); if(lum(m.dif)<.03f)pr=max(pr,.6f); if(c>=pr){ float r=sqrt(u.x),p=2*PI*u.y; return F3(r*cos(p),r*sin(p),sqrt(sat1(1-u.x))); } }
  float3 H=vndf(V,m.ax,m.ay,u); return H*(2*dot(V,H))-V; }

// ---- scene access ------------------------------------------------------
FN float3 rd3(DEV float* b,uint i){ return F3(b[i],b[i+1],b[i+2]); }
FN float3 xfp(DEV float* x,float3 p){ return F3(x[0]*p.x+x[1]*p.y+x[2]*p.z+x[3],x[4]*p.x+x[5]*p.y+x[6]*p.z+x[7],x[8]*p.x+x[9]*p.y+x[10]*p.z+x[11]); }
FN float3 xfv(DEV float* x,float3 p){ return F3(x[0]*p.x+x[1]*p.y+x[2]*p.z,x[4]*p.x+x[5]*p.y+x[6]*p.z,x[8]*p.x+x[9]*p.y+x[10]*p.z); }
#ifdef __METAL_VERSION__
FN bool trace(CTXP,float3 o,float3 d,float tmin,float tmax,uint mask,THR Hit& h){ ray r(o,d,tmin,tmax); intersector<triangle_data,instancing> it; it.assume_geometry_type(geometry_type::triangle); it.force_opacity(forced_opacity::opaque); auto q=it.intersect(r,AS,mask); if(q.type==intersection_type::none)return false; h.t=q.distance;h.inst=q.instance_id;h.prim=q.primitive_id;h.u=q.triangle_barycentric_coord.x;h.v=q.triangle_barycentric_coord.y; return true; }
FN bool occl(CTXP,float3 o,float3 d,float tmin,float tmax,uint mask){ ray r(o,d,tmin,tmax); intersector<triangle_data,instancing> it; it.assume_geometry_type(geometry_type::triangle); it.force_opacity(forced_opacity::opaque); it.accept_any_intersection(true); return it.intersect(r,AS,mask).type!=intersection_type::none; }
#endif

// softbox emission seen from direction d at point; returns radiance and t, area pdf conversion
FN float3 lightE(CON Uni& U,int i,float a,float b){ CON float* l=U.li[i]; float s=max(l[12],.001f); float e=sat1((1-fabs(a))/s)*sat1((1-fabs(b))/s); e=e*e*(3-2*e); return F3(l[9],l[10],l[11])*e; }
FN bool lightHit(CON Uni& U,int i,float3 o,float3 d,THR float& t,THR float3& E,THR float& pdf){ CON float* l=U.li[i]; float3 c=F3(l[0],l[1],l[2]),u=F3(l[3],l[4],l[5]),v=F3(l[6],l[7],l[8]); float3 n=cross(u,v); float A=length(n); n=n/A; float dn=dot(d,n); if(dn>=-1e-5f)return false; t=dot(c-o,n)/dn; if(t<=1e-4f)return false; float3 q=o+d*t-c; float a=dot(q,u)/dot(u,u),b=dot(q,v)/dot(v,v); if(fabs(a)>1||fabs(b)>1)return false; E=lightE(U,i,a,b); pdf=t*t/(-dn*4*A); return true; }
FN float3 envE(CON Uni& U,float3 d){ float k=.5f+.5f*d.z; return F3(U.env[0],U.env[1],U.env[2])*(.25f+k*k); }

struct Out{ float3 c,alb,nrm; float a; };
FN Out render1(CTXP,CON Uni& U,uint px,uint py,uint si){
  Rng g; g.idx=si; g.seed=hashu(hc(hashu(px*7919u+py*104729u),U.frame*0x9E3779B1u)); g.dim=0; Out O; O.c=O.alb=O.nrm=F3(0,0,0); O.a=0;
  float2 jp=r2(g); // tent-ish gaussian pixel filter
  float jx=jp.x<.5f?sqrt(2*jp.x)-1:1-sqrt(2-2*jp.x), jy=jp.y<.5f?sqrt(2*jp.y)-1:1-sqrt(2-2*jp.y); if(U.mode==1){jx*=.5f;jy*=.5f;}
  float sx=(((float)px+.5f+jx*.85f)/(float)U.w*2-1)*(float)U.w/(float)U.h*U.cf[3], sy=(1-((float)py+.5f+jy*.85f)/(float)U.h*2)*U.cf[3];
  float3 R=F3(U.cr[0],U.cr[1],U.cr[2]),Up=F3(U.cu[0],U.cu[1],U.cu[2]),Fw=F3(U.cf[0],U.cf[1],U.cf[2]),o=F3(U.cp[0],U.cp[1],U.cp[2]);
  float3 fp=o+(Fw+R*sx+Up*sy)*U.lens[1]; float2 lu=r2(g); float ap=U.mode==1?0.f:U.lens[0];
  { float a=2*lu.x-1,b=2*lu.y-1,r,ph; if(fabs(a)>fabs(b)){r=a;ph=PI/4*(b/a);}else{r=b;ph=b==0?0:PI/2-PI/4*(a/b);} // 9-blade iris, slightly rounded, brighter rim
    float k=fabs(ph+(r<0?PI:0)+U.lens[2]); float seg=2*PI/9; float q=k-seg*floor(k/seg)-seg*.5f; float bl=mix(cos(seg*.5f)/cos(q),1.f,.45f); r*=bl*ap; o=o+R*(r*cos(ph))+Up*(r*sin(ph)); }
  float3 d=normalize(fp-o); float3 T=F3(1,1,1),L=F3(0,0,0),sig=F3(0,0,0); float pb=0; bool spec=true,cam=true,first=true; float rough=0;
  for(uint dep=0;dep<U.maxd;dep++){ Hit h; bool hit=trace(CTXA,o,d,1e-4f,1e5f,0xffu,h); float tm=hit?h.t:1e9f;
    if(!cam||U.misc[1]>0)for(uint i=0;i<U.nl;i++){ float t,p; float3 E; if(lightHit(U,(int)i,o,d,t,E,p)&&t<tm){ float w=1; if(!spec){ p/=(float)U.nl; w=pb*pb/(pb*pb+p*p);} L+=T*E*w; } }
    if(!hit){ L+=T*envE(U,d)*(cam?U.env[3]:1.f); break; }
    if(sig.x+sig.y+sig.z>0)T*=F3(exp(-sig.x*h.t),exp(-sig.y*h.t),exp(-sig.z*h.t));
    uint me=im[h.inst]; uint vo=mt[me*4],to=mt[me*4+1]; uint tri=to+h.prim; uint i0=vo+ib[tri*3],i1=vo+ib[tri*3+1],i2=vo+ib[tri*3+2]; float w0=1-h.u-h.v;
    float3 p0=rd3(vb,i0*6),p1=rd3(vb,i1*6),p2=rd3(vb,i2*6); float3 po=p0*w0+p1*h.u+p2*h.v; float3 ngo=cross(p1-p0,p2-p0); float3 no=rd3(vb,i0*6+3)*w0+rd3(vb,i1*6+3)*h.u+rd3(vb,i2*6+3)*h.v; no=normalize(no); if(dot(no,ngo)<0)ngo=-ngo;
    DEV float* X=xf+h.inst*12; float3 P=xfp(X,po), Ng=normalize(xfv(X,ngo)), V=-d; bool inside=dot(Ng,V)<0;
    if(U.mode==1){ float3 e1=p1-p0,e2=p2-p0,e3=p2-p1; float A=length(ngo); float d0=w0*A/length(e3),d1=h.u*A/length(e2),d2=h.v*A/length(e1); float px1=h.t*U.cf[3]*2/(float)U.h; float e=min(d0,min(d1,d2)); float3 nw=normalize(xfv(X,no)); float line=1-sat1(e/(px1*.8f)-.3f); float dens=sat1(sqrt(A*.5f)/(px1*5.f)); O.c=F3(line*dens,.5f+.5f*dot(nw,V),(float)(h.inst%256u)/255.f); O.a=1; O.alb=F3(h.t,0,0); O.nrm=nw; return O; }
    uint id=mb[tri]; Mat m=material(id,po,no,fabs(dot(normalize(xfv(X,no)),V)));
    if(m.type==2){ float3 N=normalize(xfv(X,no)); if(inside)N=-N; if(dot(N,V)<=0)N=inside?-Ng:Ng; float eta=inside?m.ior:1/m.ior; float c=dot(N,V); float F=fres(c,eta); if(first){ float3 a=id==7?F3(.6f,.05f,.08f):F3(.5f,.5f,.5f); O.alb=a; O.nrm=N; first=false; }
      float2 u=r2(g); if(u.x<F){ d=N*(2*c)-V; if(!inside){cam=false;} } else { float ct=sqrt(max(0.f,1-eta*eta*(1-c*c))); d=normalize(-V*eta+N*(eta*c-ct)); sig=inside?F3(0,0,0):m.sig; cam=cam&&true; if(!inside)cam=false; } o=P+Ng*(dot(d,Ng)>0?1e-4f:-1e-4f); spec=true; continue; }
    if(m.type==3){ float c=fabs(dot(normalize(xfv(X,no)),V)); float F=fres(c,1/m.ior)*mix(.05f,.75f,pow(1-c,3.f)); float2 u=r2(g); float pf=clamp(F*3.f,.02f,.6f); if(!cam)pf=F; if(u.x<pf){ T*=F/pf*F3(.72f,.82f,1.15f); float3 N=dot(Ng,V)<0?-Ng:Ng; d=N*(2*dot(N,V))-V; o=P+N*1e-4f; spec=true; cam=false; } else { T*=(1-F)/(1-pf); o=P+d*1e-4f; } if(cam||!spec){} if(dep>0||true){} continue; }
    float3 ns=no+m.dn; float3 N=normalize(xfv(X,normalize(ns))); float3 G=Ng; if(inside){N=-N;G=-G;} if(dot(N,V)<.02f)N=normalize(N+V*(.03f-dot(N,V)));
    if(rough>0){ m.ax=max(m.ax,min(rough,.35f)); m.ay=max(m.ay,min(rough,.35f)); }
    float3 Tt=xfv(X,m.T); Tt=Tt-N*dot(N,Tt); if(dot(Tt,Tt)<1e-6f){ Tt=fabs(N.z)<.9f?cross(N,F3(0,0,1)):cross(N,F3(1,0,0)); } Tt=normalize(Tt); float3 Bt=cross(N,Tt); float3 v=F3(dot(V,Tt),dot(V,Bt),dot(V,N));
    if(first){ O.alb=m.type==0?m.col:m.dif+F3(.04f,.04f,.04f); O.nrm=N; first=false; }
    // next-event estimation: one softbox
    { float2 u=r2(g),uu=r2(g); if(U.nl>0){ uint i=min((uint)(u.x*(float)U.nl),U.nl-1); CON float* l=U.li[i]; float a=2*uu.x-1,b=2*uu.y-1; float3 q=F3(l[0],l[1],l[2])+F3(l[3],l[4],l[5])*a+F3(l[6],l[7],l[8])*b; float3 w=q-P; float t2=dot(w,w),t=sqrt(t2); w=w/t; float t_,pl; float3 E;
        if(dot(w,G)>1e-4f&&lightHit(U,(int)i,P,w,t_,E,pl)){ float3 Lw=F3(dot(w,Tt),dot(w,Bt),dot(w,N)); float pf; float3 f=bsdf(m,v,Lw,pf); pl/=(float)U.nl; float3 C=T*f*E*(pl/(pl*pl+pf*pf)); if(lum(C)>1e-5f&&!occl(CTXA,P+G*1e-4f,w,0.f,t*.9999f,0x1u))L+=C; } } }
    { float2 u=r2(g),c=r2(g); float3 l=sampleB(m,v,u,c.x); float pf; float3 f=bsdf(m,v,l,pf); if(!(pf>1e-7f))break; T*=f/pf; d=normalize(Tt*l.x+Bt*l.y+N*l.z); if(dot(d,G)<=0)break; o=P+G*1e-4f; pb=pf; spec=false; cam=false; rough=max(rough,.5f*min(m.ax,m.ay)); if(m.type==1)rough=max(rough,.2f);
      if(dep>2){ float q=min(.95f,max(T.x,max(T.y,T.z))); if(c.y>=q)break; T/=q; } }
  }
  float mx=max(L.x,max(L.y,L.z)); if(!(mx<1e8f))L=F3(0,0,0); else if(mx>U.misc[0])L*=U.misc[0]/mx; O.c=L; return O; }
