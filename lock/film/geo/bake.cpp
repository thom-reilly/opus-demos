// ambient occlusion per vertex for the browser version. usage: bake web.bin inst.bin ao.bin
#include <embree4/rtcore.h>
#include <vector>
#include <cstdio>
#include <cmath>
#include <thread>
#include <atomic>
using namespace std; typedef unsigned u;
template<class T>void rd(FILE*f,vector<T>&v,size_t n){v.resize(n);if(fread(v.data(),sizeof(T),n,f)!=n)puts("short");}
static float hh(u&x){x=x*747796405u+2891336453u;u w=((x>>((x>>28)+4))^x)*277803737u;return ((w>>22)^w)*2.3283064e-10f;}
struct I{int mesh,front,owner;float m[12];};
int main(int c,char**a){FILE*f=fopen(a[1],"rb");u h[4];fread(h,4,4,f);vector<float>v;vector<u>ib,mb,mt;rd(f,v,h[1]*6);rd(f,ib,h[2]*3);rd(f,mb,h[2]);rd(f,mt,h[3]*4);fclose(f);
 f=fopen(a[2],"rb");u n;fread(&n,4,1,f);vector<I>in;rd(f,in,n);fclose(f);vector<float>ao(h[1],0);RTCDevice d=rtcNewDevice(0);vector<vector<float>>keep;
 for(int pass=0;pass<2;pass++){RTCScene s=rtcNewScene(d);keep.clear();keep.reserve(n);for(auto&x:in){if(x.front&&!pass)continue;u*t=&mt[x.mesh*4];vector<float>P(t[2]*3+4);for(u i=0;i<t[2];i++){float*q=&v[(t[0]+i)*6];for(int r=0;r<3;r++)P[i*3+r]=x.m[r*4]*q[0]+x.m[r*4+1]*q[1]+x.m[r*4+2]*q[2]+x.m[r*4+3];}keep.push_back(P);RTCGeometry g=rtcNewGeometry(d,RTC_GEOMETRY_TYPE_TRIANGLE);rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,keep.back().data(),0,12,t[2]);rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,&ib[t[1]*3],0,12,t[3]);rtcCommitGeometry(g);rtcAttachGeometry(s,g);rtcReleaseGeometry(g);}
  rtcCommitScene(s);
  for(auto&x:in){if(!x.owner||x.front!=pass)continue;u*t=&mt[x.mesh*4];atomic<u>k{0};vector<thread>th;for(int q=0;q<4;q++)th.emplace_back([&]{u i;while((i=k++)<t[2]){float*p=&v[(t[0]+i)*6],P[3],N[3];for(int r=0;r<3;r++){P[r]=x.m[r*4]*p[0]+x.m[r*4+1]*p[1]+x.m[r*4+2]*p[2]+x.m[r*4+3];N[r]=x.m[r*4]*p[3]+x.m[r*4+1]*p[4]+x.m[r*4+2]*p[5];}float l=sqrtf(N[0]*N[0]+N[1]*N[1]+N[2]*N[2])+1e-9f;for(auto&e:N)e/=l;float T[3];if(fabsf(N[2])<.9f){T[0]=N[1];T[1]=-N[0];T[2]=0;}else{T[0]=0;T[1]=N[2];T[2]=-N[1];}l=sqrtf(T[0]*T[0]+T[1]*T[1]+T[2]*T[2]);for(auto&e:T)e/=l;float B[3]={N[1]*T[2]-N[2]*T[1],N[2]*T[0]-N[0]*T[2],N[0]*T[1]-N[1]*T[0]};u r=(t[0]+i)*9781u+1;hh(r);hh(r);float o=0;const int K=128;for(int j=0;j<K;j++){float e=(j+hh(r))/K,ph=6.2831853f*hh(r),cc=sqrtf(1-e),q2=sqrtf(e);RTCRayHit R;float D[3];for(int m=0;m<3;m++)D[m]=T[m]*q2*cosf(ph)+B[m]*q2*sinf(ph)+N[m]*cc;R.ray.org_x=P[0]+N[0]*.01f;R.ray.org_y=P[1]+N[1]*.01f;R.ray.org_z=P[2]+N[2]*.01f;R.ray.dir_x=D[0];R.ray.dir_y=D[1];R.ray.dir_z=D[2];R.ray.tnear=0;R.ray.tfar=22;R.ray.mask=-1;R.ray.time=0;R.ray.flags=0;R.hit.geomID=-1;rtcIntersect1(s,&R);if(R.hit.geomID!=-1u){float w=1-R.ray.tfar/22;o+=sqrtf(w);}}ao[t[0]+i]=1-o/K;}});for(auto&y:th)y.join();}
  rtcReleaseScene(s);}
 f=fopen(a[3],"wb");fwrite(ao.data(),4,ao.size(),f);fclose(f);}
