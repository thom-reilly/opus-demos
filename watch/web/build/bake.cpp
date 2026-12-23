#include <embree4/rtcore.h>
#include <vector>
#include <cstdio>
#include <cmath>
#include <thread>
#include <atomic>
#include <functional>
using namespace std; typedef unsigned u; 
template<class T>void rd(FILE*f,vector<T>&v,size_t n){v.resize(n);if(fread(v.data(),sizeof(T),n,f)!=n)puts("short");}
static float hh(u&x){x=x*747796405u+2891336453u;u w=((x>>((x>>28)+4))^x)*277803737u;return ((w>>22)^w)*2.3283064e-10f;}
void par(int n,function<void(int)>f){atomic<int>k{0};vector<thread>t;for(int i=0;i<4;i++)t.emplace_back([&]{int j;while((j=k++)<n)f(j);});for(auto&x:t)x.join();}
int main(){FILE*f=fopen("geo/scene.bin","rb");u h[4];fread(h,4,4,f);vector<float>v;vector<u>ib,mb,mt;rd(f,v,h[1]*6);rd(f,ib,h[2]*3);rd(f,mb,h[2]);rd(f,mt,h[3]*4);fclose(f);
 f=fopen("poses.bin","rb");u np;fread(&np,4,1,f);vector<float>X;rd(f,X,np*h[3]*12);vector<u>skip;rd(f,skip,h[3]);fclose(f);
 vector<float>ao(h[1],0),pl(512*512,0),st(512*512,0);RTCDevice d=rtcNewDevice(0);
 for(u p=0;p<np;p++){RTCScene s=rtcNewScene(d);vector<float>P(h[1]*3+4),N(h[1]*3);vector<int>own(h[1]);
  for(u m=0;m<h[3];m++){float*x=&X[(p*h[3]+m)*12];for(u i=mt[m*4];i<mt[m*4]+mt[m*4+2];i++){float*q=&v[i*6];own[i]=m;for(int r=0;r<3;r++){P[i*3+r]=x[r*4]*q[0]+x[r*4+1]*q[1]+x[r*4+2]*q[2]+x[r*4+3];N[i*3+r]=x[r*4]*q[3]+x[r*4+1]*q[4]+x[r*4+2]*q[5];}}
   if(skip[m]==1)continue;RTCGeometry g=rtcNewGeometry(d,RTC_GEOMETRY_TYPE_TRIANGLE);rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,&P[mt[m*4]*3],0,12,mt[m*4+2]);rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,&ib[mt[m*4+1]*3],0,12,mt[m*4+3]);rtcSetGeometryMask(g,skip[m]==2?2:1);rtcCommitGeometry(g);rtcAttachGeometry(s,g);rtcReleaseGeometry(g);}
  rtcCommitScene(s);
  auto occ=[&](float*q,float*n,float D,int K,u seed,u mask){u r=seed*9781u+p*6271u+1;hh(r);hh(r);float l=sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])+1e-9f,a[3]={n[0]/l,n[1]/l,n[2]/l},t[3];if(fabsf(a[2])<.9f){t[0]=a[1];t[1]=-a[0];t[2]=0;}else{t[0]=0;t[1]=a[2];t[2]=-a[1];}float tl=sqrtf(t[0]*t[0]+t[1]*t[1]+t[2]*t[2]);for(auto&e:t)e/=tl;float b[3]={a[1]*t[2]-a[2]*t[1],a[2]*t[0]-a[0]*t[2],a[0]*t[1]-a[1]*t[0]};float o=0;
   for(int k=0;k<K;k++){float e=(k+hh(r))/K,ph=6.2831853f*hh(r),c=sqrtf(1-e),q2=sqrtf(e);RTCRayHit R;float dd[3];for(int j=0;j<3;j++)dd[j]=t[j]*q2*cosf(ph)+b[j]*q2*sinf(ph)+a[j]*c;R.ray.org_x=q[0]+a[0]*.004f;R.ray.org_y=q[1]+a[1]*.004f;R.ray.org_z=q[2]+a[2]*.004f;R.ray.dir_x=dd[0];R.ray.dir_y=dd[1];R.ray.dir_z=dd[2];R.ray.tnear=0;R.ray.tfar=D;R.ray.mask=mask;R.ray.time=0;R.ray.flags=0;R.hit.geomID=RTC_INVALID_GEOMETRY_ID;rtcIntersect1(s,&R);if(R.hit.geomID!=RTC_INVALID_GEOMETRY_ID){float w=1-R.ray.tfar/D;o+=sqrtf(w);}}return 1-o/K;};
  par(h[1]/1024+1,[&](int c){for(u i=c*1024;i<min(h[1],(u)(c+1)*1024);i++)ao[i]+=occ(&P[i*3],&N[i*3],9,40,i,1)/np;});
  par(512,[&](int y){for(int x=0;x<512;x++){float q[3]={(x+.5f)/512*30-15,(y+.5f)/512*30-15,.002f},n[3]={0,0,1};pl[y*512+x]+=occ(q,n,7,64,y*512+x,1)/np;if(p==0){float w[3]={(x+.5f)/512*130-65,(y+.5f)/512*130-65,-3.415f};st[y*512+x]=occ(w,n,60,256,y*512+x+7,1);}}});
  rtcReleaseScene(s);}
 f=fopen("ao.bin","wb");fwrite(ao.data(),4,ao.size(),f);fwrite(pl.data(),4,pl.size(),f);fwrite(st.data(),4,st.size(),f);fclose(f);}
