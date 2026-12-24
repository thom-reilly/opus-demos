// Works out how light from every lamp, and from the evening sky, spreads through the house. Path tracing, one bucket per lamp group.
// usage: bake DIR samples threads
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <thread>
#include <atomic>
#include <algorithm>
#include <string>
#include <cstring>
using namespace std; typedef float f; struct v3{f x,y,z;};
static inline v3 operator+(v3 a,v3 b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static inline v3 operator-(v3 a,v3 b){return{a.x-b.x,a.y-b.y,a.z-b.z};}static inline v3 operator*(v3 a,f k){return{a.x*k,a.y*k,a.z*k};}static inline v3 operator*(v3 a,v3 b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
static inline f dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline v3 cross(v3 a,v3 b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static inline v3 norm(v3 a){f l=sqrtf(dot(a,a));return l>0?a*(1/l):v3{0,0,1};}
template<class T>vector<T> rd(string p){FILE*F=fopen(p.c_str(),"rb");fseek(F,0,2);long n=ftell(F);rewind(F);vector<T>v(n/sizeof(T));if(fread(v.data(),1,n,F)!=(size_t)n)exit(1);fclose(F);return v;}
struct Rng{uint64_t s;f operator()(){s^=s<<13;s^=s>>7;s^=s<<17;return (s>>40)*(1.f/16777216.f);}};
struct Tri{v3 a,e1,e2;int id;};struct Node{f lo[3],hi[3];int l,n;};
struct BVH{vector<Tri>t;vector<Node>N;
 void build(){N.clear();N.push_back({});split(0,0,t.size());}
 void box(int i,int a,int b){for(int k=0;k<3;k++){N[i].lo[k]=1e9;N[i].hi[k]=-1e9;}for(int j=a;j<b;j++){v3 p[3]={t[j].a,t[j].a+t[j].e1,t[j].a+t[j].e2};for(auto&q:p)for(int k=0;k<3;k++){f c=(&q.x)[k];N[i].lo[k]=min(N[i].lo[k],c-1e-5f);N[i].hi[k]=max(N[i].hi[k],c+1e-5f);}}}
 static f cen(const Tri&t,int k){return (&t.a.x)[k]+((&t.e1.x)[k]+(&t.e2.x)[k])/3;}
 void split(int i,int a,int b){box(i,a,b);if(b-a<=4){N[i].l=a;N[i].n=b-a;return;}f best=1e30;int ba=-1;f bs=0;for(int k=0;k<3;k++){f lo=1e9,hi=-1e9;for(int j=a;j<b;j++){f c=cen(t[j],k);lo=min(lo,c);hi=max(hi,c);}if(hi-lo<1e-6)continue;const int B=16;f bl[B][6];int bn[B]={0};for(auto&q:bl){q[0]=q[1]=q[2]=1e9;q[3]=q[4]=q[5]=-1e9;}for(int j=a;j<b;j++){int c=min(B-1,int((cen(t[j],k)-lo)/(hi-lo)*B));bn[c]++;v3 p[3]={t[j].a,t[j].a+t[j].e1,t[j].a+t[j].e2};for(auto&q:p)for(int m=0;m<3;m++){bl[c][m]=min(bl[c][m],(&q.x)[m]);bl[c][3+m]=max(bl[c][3+m],(&q.x)[m]);}}
   f R[B];int rn[B];f x[6]={1e9,1e9,1e9,-1e9,-1e9,-1e9};int n=0;auto ar=[&](f*x){f a=max(0.f,x[3]-x[0]),b=max(0.f,x[4]-x[1]),c=max(0.f,x[5]-x[2]);return a*b+b*c+c*a;};for(int q=B-1;q>0;q--){for(int m=0;m<3;m++){x[m]=min(x[m],bl[q][m]);x[3+m]=max(x[3+m],bl[q][3+m]);}n+=bn[q];R[q]=ar(x);rn[q]=n;}f y[6]={1e9,1e9,1e9,-1e9,-1e9,-1e9};n=0;for(int q=0;q<B-1;q++){for(int m=0;m<3;m++){y[m]=min(y[m],bl[q][m]);y[3+m]=max(y[3+m],bl[q][3+m]);}n+=bn[q];if(!n||!rn[q+1])continue;f c=ar(y)*n+R[q+1]*rn[q+1];if(c<best){best=c;ba=k;bs=lo+(hi-lo)*(q+1)/B;}}}
  int m;if(ba<0)m=(a+b)/2;else{m=partition(t.begin()+a,t.begin()+b,[&](const Tri&q){return cen(q,ba)<bs;})-t.begin();if(m==a||m==b)m=(a+b)/2;}
  int l=N.size();N.push_back({});N.push_back({});N[i].l=l;N[i].n=0;split(l,a,m);split(l+1,m,b);}
 bool hit(v3 o,v3 d,f tm,f&T,int&id,bool any)const{v3 iv={1/d.x,1/d.y,1/d.z};int st[64],sp=0;st[sp++]=0;bool H=false;T=tm;while(sp){const Node&n=N[st[--sp]];
   auto bx=[&](const Node&n){f a=(n.lo[0]-o.x)*iv.x,b=(n.hi[0]-o.x)*iv.x,c=(n.lo[1]-o.y)*iv.y,e=(n.hi[1]-o.y)*iv.y,g=(n.lo[2]-o.z)*iv.z,h=(n.hi[2]-o.z)*iv.z;f lo=max(max(min(a,b),min(c,e)),max(min(g,h),0.f)),hi=min(min(max(a,b),max(c,e)),min(max(g,h),T));return lo<=hi?lo:1e30f;};
   if(n.n){for(int j=n.l;j<n.l+n.n;j++){const Tri&t_=t[j];v3 p=cross(d,t_.e2);f det=dot(t_.e1,p);if(fabsf(det)<1e-12f)continue;f q=1/det;v3 s=o-t_.a;f u=dot(s,p)*q;if(u<0||u>1)continue;v3 r=cross(s,t_.e1);f v=dot(d,r)*q;if(v<0||u+v>1)continue;f w=dot(t_.e2,r)*q;if(w>1e-5f&&w<T){T=w;id=t_.id;H=true;if(any)return true;}}continue;}
   f a=bx(N[n.l]),b=bx(N[n.l+1]);if(a<b){if(b<1e29)st[sp++]=n.l+1;if(a<1e29)st[sp++]=n.l;}else{if(a<1e29)st[sp++]=n.l;if(b<1e29)st[sp++]=n.l+1;}}return H;}};
const int NG=15;
int main(int c,char**v){string D=string(v[1])+"/";int spp=atoi(v[2]),th=atoi(v[3]);int nv,nt,nr,nc,nl,W,H;FILE*F=fopen((D+"meta.txt").c_str(),"r");if(fscanf(F,"%d %d %d %d %d %d %d",&nv,&nt,&nr,&nc,&nl,&W,&H)!=7)return 1;fclose(F);
 auto pos=rd<v3>(D+"pos.bin"),nrm=rd<v3>(D+"nrm.bin");auto col=rd<uint8_t>(D+"col.bin"),isq=rd<uint8_t>(D+"isq.bin");auto idx=rd<uint32_t>(D+"idx.bin");auto run=rd<int>(D+"run.bin"),runs=rd<int>(D+"runs.bin");auto ch=rd<f>(D+"charts.bin"),li=rd<f>(D+"lights.bin");
 auto lin=[](int q){f x=q/255.f;return min(.86f,powf(x,2.2f));};vector<v3>alb(nt),gn(nt);BVH A,B;
 for(int i=0;i<nt;i++){int a=idx[i*3],b=idx[i*3+1],d=idx[i*3+2];alb[i]={lin(col[a*4]),lin(col[a*4+1]),lin(col[a*4+2])};int m=col[a*4+3];if(m==18||m==19||m==20)alb[i]=alb[i]*.8f;v3 n=cross(pos[b]-pos[a],pos[d]-pos[a]);if(dot(n,nrm[a]+nrm[b]+nrm[d])<0)n=n*-1;gn[i]=norm(n);int L=runs[run[a]*4],mv=runs[run[a]*4+3];if(L==3||L==4||mv||m==34||m==35||m==25)continue;Tri t{pos[a],pos[b]-pos[a],pos[d]-pos[a],i};A.t.push_back(t);if(L!=1)B.t.push_back(t);}
 A.build();B.build();fprintf(stderr,"bvh %zu %zu\n",A.N.size(),B.N.size());
 struct Lt{int g,q;v3 p,a,b,e;f r;int down;};vector<Lt>Ls;for(int i=0;i<nl;i++){f*q=&li[i*16];Lt l;l.g=q[0];l.q=q[1];l.p={q[2],q[3],q[4]};if(l.q){l.a={q[5],q[6],q[7]};l.b={q[8],q[9],q[10]};}else l.r=q[5];l.e={q[11],q[12],q[13]};l.down=q[14];Ls.push_back(l);}
 auto sky=[](v3 d)->v3{f u=max(0.f,d.z);v3 z={.050f,.085f,.19f},h={.20f,.19f,.27f};f k=powf(1-u,3.5f);v3 s=z*(1-k)+h*k;if(d.z<0){f g=min(1.f,-d.z*4);s=s*(1-g)+v3{.055f,.07f,.115f}*g;}f fr=max(0.f,-d.y*.75f+d.z*.45f+d.x*.25f);s=s+v3{.10f,.15f,.27f}*(fr*fr*1.1f);return s;};
 // light arriving straight from the lamps at a point; one lamp picked by how much it could give
 auto nee=[&](const BVH&S,v3 p,v3 n,Rng&R,int&g,v3&o){f w[64],s=0;for(size_t i=0;i<Ls.size();i++){v3 c=Ls[i].q?Ls[i].p+Ls[i].a*.5f+Ls[i].b*.5f:Ls[i].p;v3 d=c-p;f d2=dot(d,d);f k=(Ls[i].e.x+Ls[i].e.y+Ls[i].e.z)/(d2+.05f)*(dot(d,n)>-.5f?1:0);if(Ls[i].q)k*=4;w[i]=k;s+=k;}if(s<=0)return false;f r=R()*s;size_t i=0;while(i+1<Ls.size()&&(r-=w[i])>0)i++;const Lt&l=Ls[i];if(w[i]<=0)return false;f pd=w[i]/s;v3 q;f k=1;if(l.q){q=l.p+l.a*R()+l.b*R();v3 d=q-p;f d2=dot(d,d);v3 dn=d*(1/sqrtf(d2));k=max(0.f,dn.y)*sqrtf(dot(l.a,l.a)*dot(l.b,l.b))/3.14159f*4*3.14159f/ (4*3.14159f)*4;}else{f z=R()*2-1,a=R()*6.2832f,t=sqrtf(1-z*z);q=l.p+v3{t*cosf(a),t*sinf(a),z}*l.r;}v3 d=q-p;f d2=max(1e-3f,dot(d,d)),ds=sqrtf(d2);d=d*(1/ds);f cs=dot(n,d);if(cs<=0||k<=0)return false;if(l.down)k*=max(0.f,d.z>0.1f?1.f:0.f);if(k<=0)return false;f T;int id;if(S.hit(p,d,ds-.004f,T,id,true))return false;g=l.g;o=l.e*(k*cs/(12.566f*d2*pd));return true;};
 long N=(long)W*H+nv;vector<float>out(N*NG*3,0.f);vector<uint8_t>ok(N,0);
 auto sample=[&](const BVH&S,long id,v3 p,v3 n,v3 ja,v3 jb,Rng&R,int spp){f*o=&out[id*NG*3];int bad=0;auto add=[&](int g,v3 e){f m=max(e.x,max(e.y,e.z));if(m>60)e=e*(60/m);o[g*3]+=e.x;o[g*3+1]+=e.y;o[g*3+2]+=e.z;};
  for(int s=0;s<spp;s++){v3 q=p+ja*(R()-.5f)+jb*(R()-.5f)+n*.0015f,m=n;v3 th={1,1,1};int g;v3 e;if(nee(S,q,m,R,g,e))add(g,e);
   for(int b=0;b<4;b++){f u=R(),a=R()*6.2832f,r=sqrtf(u);v3 t=norm(fabsf(m.z)<.9f?cross(m,{0,0,1}):cross(m,{1,0,0})),w=cross(m,t);v3 d=norm(t*(r*cosf(a))+w*(r*sinf(a))+m*sqrtf(max(0.f,1-u)));f T;int id;if(!S.hit(q,d,1e9,T,id,false)){v3 k=sky(d);add(14,th*k);break;}
    v3 gnn=gn[id];if(dot(gnn,d)>0){if(b==0&&T<.35f)bad++;gnn=gnn*-1;}q=q+d*T+gnn*.0015f;m=gnn;th=th*alb[id];if(nee(S,q,m,R,g,e)){v3 z=th*e;f mm=max(z.x,max(z.y,z.z));if(mm>5)z=z*(5/mm);add(g,z);}if(b>1){f k=max(th.x,max(th.y,th.z));if(R()>k)break;th=th*(1/k);}}}
  f k=1.f/spp;for(int i=0;i<NG*3;i++)o[i]*=k;ok[id]=bad<spp*.3f;};
 atomic<int>nx{0};const int job=64;int nj=nc+(nv+job-1)/job;vector<thread>T;for(int t=0;t<th;t++)T.emplace_back([&]{int j;while((j=nx++)<nj){Rng R{(uint64_t)(j+1)*0x9E3779B97F4A7C15ull|1};if(j%2000==0)fprintf(stderr,"%d/%d\n",j,nj);if(j<nc){f*q=&ch[j*18];v3 o={q[0],q[1],q[2]},a={q[3],q[4],q[5]},b={q[6],q[7],q[8]},n={q[9],q[10],q[11]};int w=q[12],h=q[13],x=q[14],y=q[15],r=q[16];const BVH&S=(runs[r*4]==2||runs[r*4]==5)?B:A;for(int k=0;k<h;k++)for(int i=0;i<w;i++){f u=min(max((f)i/(w-1),.12f/(w-1)),1-.12f/(w-1)),vv=min(max((f)k/(h-1),.12f/(h-1)),1-.12f/(h-1));sample(S,(long)(y+k)*W+x+i,o+a*u+b*vv,n,a*(.2f/(w-1)),b*(.2f/(h-1)),R,spp);}}
   else for(int i=(j-nc)*job;i<min(nv,(j-nc+1)*job);i++){if(isq[i])continue;const BVH&S=(runs[run[i]*4]==2||runs[run[i]*4]==5)?B:A;v3 z={0,0,0};sample(S,(long)W*H+i,pos[i],norm(nrm[i]),z,z,R,spp);}}});
 for(auto&t:T)t.join();F=fopen((D+"light.bin").c_str(),"wb");fwrite(out.data(),4,out.size(),F);fclose(F);F=fopen((D+"ok.bin").c_str(),"wb");fwrite(ok.data(),1,ok.size(),F);fclose(F);}
