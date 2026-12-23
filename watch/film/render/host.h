// shared by the CPU (Embree) and GPU (Metal) front ends
#include <vector>
#include <string>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <chrono>
#include <sys/stat.h>
#include <unistd.h>
#include <OpenImageDenoise/oidn.hpp>
typedef unsigned u32;
struct Ribbon{ u32 nA,nP; float a0,st,z0,z1,th; u32 mat; std::vector<float> d; u32 mesh; };
struct Scene{ u32 nv,nt,nm; std::vector<float> vb; std::vector<u32> ib,mb,mt,mask; Ribbon rb[2]; };
static void must(bool b,const char*s){ if(!b){fprintf(stderr,"FAIL %s\n",s);exit(1);} }
template<class T> static void rdv(FILE*f,std::vector<T>&v,size_t n){ v.resize(n); must(fread(v.data(),sizeof(T),n,f)==n,"read"); }
static Scene loadScene(const char*fn){ Scene S; FILE*f=fopen(fn,"rb"); must(f,"scene"); u32 h[4]; must(fread(h,4,4,f)==4&&h[0]==0x57544348,"magic"); S.nv=h[1];S.nt=h[2];S.nm=h[3]; rdv(f,S.vb,S.nv*6);rdv(f,S.ib,S.nt*3);rdv(f,S.mb,S.nt);rdv(f,S.mt,S.nm*4);rdv(f,S.mask,S.nm);
  for(int k=0;k<2;k++){ Ribbon&r=S.rb[k]; must(fread(&r,4,8,f)==8,"rib"); rdv(f,r.d,(size_t)r.nA*r.nP*2); r.mesh=S.nm+k; u32 vo=S.nv,to=S.nt; u32 nv=r.nP*8+8,nt=(r.nP-1)*8+4; u32 row[4]={vo,to,nv,nt}; S.mt.insert(S.mt.end(),row,row+4); S.mask.push_back(1); S.vb.resize((vo+nv)*6); S.mb.insert(S.mb.end(),nt,r.mat);
    for(u32 i=0;i+1<r.nP;i++)for(u32 q=0;q<4;q++){ u32 a=i*8+q*2,b=a+1,c=a+8,d=b+8; u32 t[6]={a,b,d,a,d,c}; S.ib.insert(S.ib.end(),t,t+6);} for(int e=0;e<2;e++){u32 a=r.nP*8+e*4; u32 t[6]={a,a+1,a+2,a,a+2,a+3}; S.ib.insert(S.ib.end(),t,t+6);} S.nv+=nv;S.nt+=nt; }
  S.nm+=2; fclose(f); return S; }
// rebuild a spring's strip from the solved centre-line table
static void ribbon(Scene&S,int k,float val){ Ribbon&r=S.rb[k]; float x=(val-r.a0)/r.st; x=std::max(0.f,std::min(x,(float)r.nA-1.001f)); int i=(int)x; float f=x-i; const float*A=&r.d[(size_t)i*r.nP*2],*B=A+r.nP*2; float*o=&S.vb[(size_t)S.mt[r.mesh*4]*6]; int n=r.nP; std::vector<float> P(n*2); for(int j=0;j<n*2;j++)P[j]=A[j]+(B[j]-A[j])*f;
  auto put=[&](int idx,float X,float Y,float Z,float nx,float ny,float nz){ float*q=o+idx*6; q[0]=X;q[1]=Y;q[2]=Z;q[3]=nx;q[4]=ny;q[5]=nz; };
  for(int j=0;j<n;j++){ int a=j?j-1:0,b=j<n-1?j+1:j; float tx=P[b*2]-P[a*2],ty=P[b*2+1]-P[a*2+1],l=sqrtf(tx*tx+ty*ty)+1e-12f; tx/=l;ty/=l; float nx=-ty,ny=tx,h=r.th*.5f; float X=P[j*2],Y=P[j*2+1]; float ax=X+nx*h,ay=Y+ny*h,bx=X-nx*h,by=Y-ny*h; int q=j*8;
    put(q,ax,ay,r.z0,nx,ny,0);put(q+1,ax,ay,r.z1,nx,ny,0); put(q+2,ax,ay,r.z1,0,0,1);put(q+3,bx,by,r.z1,0,0,1); put(q+4,bx,by,r.z1,-nx,-ny,0);put(q+5,bx,by,r.z0,-nx,-ny,0); put(q+6,bx,by,r.z0,0,0,-1);put(q+7,ax,ay,r.z0,0,0,-1);
    if(j==0||j==n-1){int e=n*8+(j?4:0);float s=j?1:-1; put(e,ax,ay,r.z0,tx*s,ty*s,0);put(e+1,ax,ay,r.z1,tx*s,ty*s,0);put(e+2,bx,by,r.z1,tx*s,ty*s,0);put(e+3,bx,by,r.z0,tx*s,ty*s,0);} } }
struct Frames{ FILE*f; u32 nf,ns,ni; size_t fs; std::vector<float> d; };
static Frames openFrames(const char*fn){ Frames F; F.f=fopen(fn,"rb"); must(F.f,"frames"); u32 h[4]; must(fread(h,4,4,F.f)==4,"fh"); F.nf=h[1];F.ns=h[2];F.ni=h[3]; F.fs=F.ns*22+137+(size_t)F.ns*F.ni*12; F.d.resize(F.fs); return F; }
static void readFrame(Frames&F,u32 i){ fseeko(F.f,16+(off_t)F.fs*4*i,SEEK_SET); must(fread(F.d.data(),4,F.fs,F.f)==F.fs,"frame"); }
static void fillUni(Uni&U,Frames&F,u32 s){ const float*p=&F.d[s*22]; memcpy(U.cp,p,64); memcpy(U.lens,p+16,16); const float*q=&F.d[F.ns*22]; U.nl=(u32)q[0]; memcpy(U.env,q+1,16); memcpy(U.misc,q+5,16); memcpy(U.li,q+9,512); }
static unsigned short f2h(float f){ union{float f;u32 u;}v; v.f=f; u32 s=(v.u>>16)&0x8000; int e=((v.u>>23)&255)-112; u32 m=v.u&0x7fffff; if(e<=0)return s; if(e>30)return s|0x7bff; return s|(e<<10)|(m>>13); }
static void saveHalf(const std::string&fn,const float*c,size_t n){ std::vector<unsigned short> h(n); for(size_t i=0;i<n;i++)h[i]=f2h(c[i]); std::string t=fn+".tmp"; FILE*f=fopen(t.c_str(),"wb"); must(f,"out"); fwrite(h.data(),2,n,f); fclose(f); rename(t.c_str(),fn.c_str()); }
struct Den{ oidn::DeviceRef dev; oidn::FilterRef flt; oidn::BufferRef c,a,n,o; int w=0,h=0; 
  void init(int W,int H){ w=W;h=H; dev=oidn::newDevice(); dev.commit(); size_t b=(size_t)w*h*12; c=dev.newBuffer(b);a=dev.newBuffer(b);n=dev.newBuffer(b);o=dev.newBuffer(b); flt=dev.newFilter("RT"); flt.setImage("color",c,oidn::Format::Float3,w,h);flt.setImage("albedo",a,oidn::Format::Float3,w,h);flt.setImage("normal",n,oidn::Format::Float3,w,h);flt.setImage("output",o,oidn::Format::Float3,w,h);flt.set("hdr",true);flt.commit(); }
  void run(std::vector<float>&C,std::vector<float>&A,std::vector<float>&N){ size_t b=(size_t)w*h*12; c.write(0,b,C.data());a.write(0,b,A.data());n.write(0,b,N.data()); flt.execute(); const char*e; if(dev.getError(e)!=oidn::Error::None)fprintf(stderr,"oidn %s\n",e); o.read(0,b,C.data()); } };
static bool exists(const std::string&s){ struct stat st; return stat(s.c_str(),&st)==0; }
