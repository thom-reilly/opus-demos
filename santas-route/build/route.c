// beam search for Santa's route. cc -O3 -fopenmp route.c -lm ; ./a.out dots.bin out.txt
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define GW 240
#define GH 120
#define NC (GW*GH)
#define D2R .017453292519943295
#define TP 170.0
#define DT .5
#define RAD 7.5
typedef struct{double p[3],h[3],sc,rank;unsigned long long b[NC/64];int par,act;}S;
double W[NC],cv[NC][3],op[NC],cl[NC];
static void rotv(double*v,const double*k,double a){double c=cos(a),s=sin(a),d=v[0]*k[0]+v[1]*k[1]+v[2]*k[2],x[3]={k[1]*v[2]-k[2]*v[1],k[2]*v[0]-k[0]*v[2],k[0]*v[1]-k[1]*v[0]};for(int i=0;i<3;i++)v[i]=v[i]*c+x[i]*s+k[i]*d*(1-c);}
static void cross(const double*a,const double*b,double*o){o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];}
static int cmp(const void*a,const void*b){double x=((double*)a)[0],y=((double*)b)[0];return x<y?1:x>y?-1:0;}
int main(int c,char**v){int BM=c>3?atoi(v[3]):6000;double beta=c>4?atof(v[4]):.3;static unsigned short X[250000],Y[250000];FILE*f=fopen(v[1],"rb");fread(X,2,250000,f);fread(Y,2,250000,f);
for(int i=0;i<250000;i++){int x=X[i]/65536.*GW,y=Y[i]/65536.*GH;W[y*GW+x]+=.004;}
for(int k=0;k<NC;k++){double la=90-(k/GW+.5)*180/GH,lo=-180+(k%GW+.5)*360/GW;cv[k][0]=cos(la*D2R)*cos(lo*D2R);cv[k][1]=cos(la*D2R)*sin(lo*D2R);cv[k][2]=sin(la*D2R);
 double L=lo<-169?lo+360:lo;/* UTC hours from Dec 24 0:00 */double ch=(-.0145-sin(la*D2R)*sin(-23.42*D2R))/(cos(la*D2R)*cos(-23.42*D2R));double hs=ch<=-1?12:ch>=1?0:acos(ch)/D2R/15;double o=12+hs,e=36-hs;if(o<20.3)o=20.3;if(e>29.7)e=29.7;/* open 8:20 pm solar to sunrise (or 5:40) */op[k]=o-L/15;cl[k]=e-L/15;}
int steps=TP/DT;S*A=malloc(sizeof(S)*BM),*B=malloc(sizeof(S)*BM);int NA=8;double turn[]={0,1,-1,.45,-.45,0,1,-1},sp[]={13.5,13.5,13.5,13.5,13.5,11,11,11};
typedef struct{double r;int s,a;}Cn;Cn*cn=malloc(sizeof(Cn)*BM*NA);int*hp=malloc(sizeof(int)*BM*steps),*ha=malloc(sizeof(int)*BM*steps);
int n=0;for(int i=0;i<7;i++){S*s=&A[n++];memset(s,0,sizeof*s);s->p[2]=1;s->h[0]=cos((160+i*5)*D2R);s->h[1]=sin((160+i*5)*D2R);}/* leave the pole toward the date line */
double CR=cos(RAD*D2R);
for(int st=0;st<steps;st++){double t=7+34*(st+.5)/steps;
#pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<n*NA;i++){S*s=&A[i/NA];int a=i%NA;if(st<16&&a!=5){cn[i].r=-1;cn[i].s=i/NA;cn[i].a=a;continue;}double p[3],h[3],k[3];memcpy(p,s->p,24);memcpy(h,s->h,24);double gain=0,pot=0;
  rotv(h,p,turn[a]*DT*.95);cross(p,h,k);rotv(p,k,sp[a]*DT*D2R);rotv(h,k,sp[a]*DT*D2R);
  double la=asin(p[2])/D2R,lo=atan2(p[1],p[0])/D2R;int y0=(90-la-32)/1.5,y1=(90-la+32)/1.5;if(y0<0)y0=0;if(y1>GH-1)y1=GH-1;
  for(int y=y0;y<=y1;y++){double cl2=cos((90-(y+.5)*1.5)*D2R);double wd=cl2<.55?90:32/cl2;if(wd>180)wd=180;int xw=wd/1.5,xc=(lo+180)/1.5;for(int dx=-xw;dx<=xw&&dx<GW-xw;dx++){int x=(xc+dx+GW*2)%GW,q=y*GW+x;if(W[q]<=0||(s->b[q>>6]>>(q&63)&1))continue;double d=cv[q][0]*p[0]+cv[q][1]*p[1]+cv[q][2]*p[2];if(d>CR){if(t>op[q]&&t<cl[q])gain+=W[q];}else if(d>.85&&t+.8>op[q]&&t+.4<cl[q]){double ang=acos(d>1?1:d)/D2R;double tl=cl[q]-t;pot+=W[q]*exp(-ang/12)*(tl<4?1.5:1);}}}
  cn[i].r=s->sc+gain+beta*pot;cn[i].s=i/NA;cn[i].a=a;}
 qsort(cn,n*NA,sizeof(Cn),cmp);
 static int cnt[60*30*8];memset(cnt,0,sizeof cnt);int m=0;int cap=BM/220+2;
 for(int i=0;i<n*NA&&m<BM;i++){if(cn[i].r<0)break;S*s=&A[cn[i].s];int a=cn[i].a;S*o=&B[m];double p[3],h[3],k[3];memcpy(p,s->p,24);memcpy(h,s->h,24);rotv(h,p,turn[a]*DT*.95);cross(p,h,k);rotv(p,k,sp[a]*DT*D2R);rotv(h,k,sp[a]*DT*D2R);
  double la=asin(p[2])/D2R,lo=atan2(p[1],p[0])/D2R;double e=-p[1]*h[0]+p[0]*h[1],no=h[2];int hd=((int)floor(atan2(e,no)/D2R/45+8))%8;int bk=(((int)((90-la)/6.001))*60+(int)((lo+180)/6.001))*8+hd;if(cnt[bk]>=cap)continue;cnt[bk]++;
  memcpy(o,s,sizeof(S));memcpy(o->p,p,24);memcpy(o->h,h,24);hp[st*BM+m]=cn[i].s;ha[st*BM+m]=a;m++;}
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<m;i++){S*o=&B[i];for(int q=0;q<NC;q++)if(W[q]>0&&!(o->b[q>>6]>>(q&63)&1)&&t>op[q]&&t<cl[q]&&cv[q][0]*o->p[0]+cv[q][1]*o->p[1]+cv[q][2]*o->p[2]>CR){o->b[q>>6]|=1ull<<(q&63);o->sc+=W[q];}}
 S*T=A;A=B;B=T;n=m;if(st%40==0||st==steps-1){double b=0;for(int i=0;i<n;i++)if(A[i].sc>b)b=A[i].sc;fprintf(stderr,"%d %d %.1f\n",st,n,b);}}
int bi=0;for(int i=0;i<n;i++)if(A[i].sc>A[bi].sc)bi=i;int*ac=malloc(4*steps);for(int st=steps-1,i=bi;st>=0;st--){ac[st]=ha[st*BM+i];i=hp[st*BM+i];}
int i0=bi;for(int st=steps-1;st>=0;st--)i0=hp[st*BM+i0];double p[3]={0,0,1},h[3]={cos((160+i0*5)*D2R),sin((160+i0*5)*D2R),0};f=fopen(v[2],"w");for(int st=0;st<steps;st++){fprintf(f,"%.5f %.5f %.5f\n",p[0],p[1],p[2]);double k[3];int a=ac[st];rotv(h,p,turn[a]*DT*.95);cross(p,h,k);rotv(p,k,sp[a]*DT*D2R);rotv(h,k,sp[a]*DT*D2R);}fprintf(f,"%.5f %.5f %.5f\n",p[0],p[1],p[2]);printf("best %.1f of 1000 M homes\n",A[bi].sc);}
