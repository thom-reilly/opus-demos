// Microwaves in a metal box: Maxwell's equations on a grid of 5 mm cells (the Yee / FDTD method).
// The oven is 34 x 21 x 34 cm. A short metal pipe on the right wall brings 1000 W in and lets reflections leave again.
// E is in V/m. H is stored multiplied by the impedance of free space, so both fields have the same size.
typedef float f32; typedef unsigned char u8;
#define EX extern "C" __attribute__((visibility("default")))
enum{OX=68,NY=42,NZ=68,GX=24,NX=OX+GX+1,SY=NY+1,SZ=NZ+4,N=NX*SY*SZ,CELLS=OX*NY*NZ};   // SZ is padded so rows line up for SIMD
static const int A0=29,A1=38,B0=18,B1=35;      // the pipe's opening: 4.5 cm tall, 8.5 cm wide
static const int PER=44;                       // time steps in one wave
static const float DX=.005f,C0=2.99792458e8f,F0=2.45e9f,PI=3.14159265f,S=C0/F0/DX/PER;
static f32 Ex[N],Ey[N],Ez[N],Hx[N],Hy[N],Hz[N],Ax[N],Bx[N],Ay[N],By[N],Az[N],Bz[N],eps[N],sig[N];
static u8 metal[N]; static f32 cellE[CELLS],cellS[CELLS],Q[CELLS],mur0[SY*SZ],mur1[SY*SZ],prof[NZ+1];
static u8 view[CELLS*2]; static int step_; static float drive,murk;
static inline int I(int x,int y,int z){return (x*SY+y)*SZ+z;}
static float sinf_(float x){x-=2*PI*(int)(x/(2*PI));if(x<0)x+=2*PI;float s=1;if(x>PI){x-=PI;s=-1;}if(x>PI/2)x=PI-x;float q=x*x;return s*x*(1-q/6*(1-q/20*(1-q/42*(1-q/72))));}
static inline float sq(float x){return __builtin_sqrtf(x);}
EX f32*cell_eps(){return cellE;} EX f32*cell_sig(){return cellS;} EX f32*heat(){return Q;} EX u8*view_ptr(){return view;}
EX int steps(){return step_;}
// turn the material of each cell into update numbers for each edge of the grid
EX void materials(){
  for(int x=0;x<NX;x++)for(int y=0;y<SY;y++)for(int z=0;z<SZ;z++){int i=I(x,y,z);bool in=x<OX&&y<NY&&z<NZ,g=x>=OX&&x<OX+GX&&y>=A0&&y<A1&&z>=B0&&z<B1;metal[i]=!(in||g);eps[i]=in?cellE[(x*NY+y)*NZ+z]:1;sig[i]=in?cellS[(x*NY+y)*NZ+z]:0;}
  const float dt=S*DX/C0,e0=8.8541878e-12f;
  auto set=[&](f32*A,f32*B,int i,int a,int b,int c,int d){if(metal[a]|metal[b]|metal[c]|metal[d]){A[i]=B[i]=0;return;}float e=.25f*(eps[a]+eps[b]+eps[c]+eps[d]),s=.25f*(sig[a]+sig[b]+sig[c]+sig[d]),k=s*dt/(2*e*e0);A[i]=(1-k)/(1+k);B[i]=S/e/(1+k);};
  for(int i=0;i<N;i++)Ax[i]=Bx[i]=Ay[i]=By[i]=Az[i]=Bz[i]=0;
  for(int x=0;x<NX;x++)for(int y=0;y<SY;y++)for(int z=0;z<=NZ;z++){int i=I(x,y,z);const int X=SY*SZ,Y=SZ;
    if(y&&z)set(Ax,Bx,i,i,i-Y,i-1,i-Y-1); if(x&&z)set(Ay,By,i,i,i-X,i-1,i-X-1); if(x&&y)set(Az,Bz,i,i,i-X,i-Y,i-X-Y);}
}
EX void clear(){for(int i=0;i<N;i++)Ex[i]=Ey[i]=Ez[i]=Hx[i]=Hy[i]=Hz[i]=0;for(int i=0;i<SY*SZ;i++)mur0[i]=mur1[i]=0;step_=0;}
EX void init(float watts){
  for(int z=0;z<=NZ;z++)prof[z]=z>B0&&z<B1?sinf_(PI*(z-B0)/(B1-B0)):0;
  float a=(B1-B0)*DX,b=(A1-A0)*DX,fc=C0/(2*a),q=sq(1-(fc/F0)*(fc/F0)),Z=376.73f/q;   // how the pipe carries the wave
  drive=2*sq(4*Z*watts/(a*b))*S*q;                                            // current sheet that sends that many watts each way
  float r=S/q;murk=(r-1)/(r+1);clear();
}
static void updH(){const int X=SY*SZ,Y=SZ;for(int x=0;x<NX-1;x++)for(int y=0;y<NY;y++){int i0=I(x,y,0);f32*__restrict hx=Hx+i0,*__restrict hy=Hy+i0,*__restrict hz=Hz+i0;const f32*ex=Ex+i0,*ey=Ey+i0,*ez=Ez+i0;
  for(int z=0;z<NZ;z++)hx[z]+=S*((ey[z+1]-ey[z])-(ez[z+Y]-ez[z]));
  for(int z=0;z<NZ;z++)hy[z]+=S*((ez[z+X]-ez[z])-(ex[z+1]-ex[z]));
  for(int z=0;z<NZ;z++)hz[z]+=S*((ex[z+Y]-ex[z])-(ey[z+X]-ey[z]));}}
static void updE(){const int X=SY*SZ,Y=SZ;for(int x=0;x<NX-1;x++)for(int y=0;y<NY;y++){if(x>=OX&&(y<A0||y>A1))continue;int i0=I(x,y,0);f32*__restrict ex=Ex+i0,*__restrict ey=Ey+i0,*__restrict ez=Ez+i0;const f32*hx=Hx+i0,*hy=Hy+i0,*hz=Hz+i0,*a=Ax+i0,*b=Bx+i0;
  if(y)for(int z=1;z<NZ;z++)ex[z]=a[z]*ex[z]+b[z]*((hz[z]-hz[z-Y])-(hy[z]-hy[z-1]));
  a=Ay+i0;b=By+i0;if(x)for(int z=1;z<NZ;z++)ey[z]=a[z]*ey[z]+b[z]*((hx[z]-hx[z-1])-(hz[z]-hz[z-X]));
  a=Az+i0;b=Bz+i0;if(x&&y)for(int z=0;z<NZ;z++)ez[z]=a[z]*ez[z]+b[z]*((hy[z]-hy[z-X])-(hx[z]-hx[z-Y]));}}
static void one(){
  const int e=OX+GX-1,sx=OX+GX-6;updH();
  for(int y=A0;y<A1;y++)for(int z=B0;z<=B1;z++){mur0[y*SZ+z]=Ey[I(e,y,z)];mur1[y*SZ+z]=Ey[I(e-1,y,z)];}
  updE();float ramp=step_<PER*2?step_/(PER*2.f):1,j=drive*ramp*sinf_(2*PI*(step_%PER)/PER);
  for(int y=A0;y<A1;y++)for(int z=B0+1;z<B1;z++)Ey[I(sx,y,z)]-=j*prof[z]*.5f;
  for(int y=A0;y<A1;y++)for(int z=B0+1;z<B1;z++)Ey[I(e,y,z)]=mur1[y*SZ+z]+murk*(Ey[I(e-1,y,z)]-mur0[y*SZ+z]);   // lets waves leave at the far end
  step_++;
}
EX void run(int n){while(n--)one();}
// one more full wave, adding up the field strength squared in each cell: heat() is then the peak field squared
EX void measure(){for(int i=0;i<CELLS;i++)Q[i]=0;const int X=SY*SZ,Y=SZ;const float k=2.f/(PER/4)/4;for(int s=0;s<PER;s++){one();if(s&3)continue;
  for(int x=0;x<OX;x++)for(int y=0;y<NY;y++){int i=I(x,y,0);f32*q=Q+(x*NY+y)*NZ;const f32*a=Ex+i,*b=Ey+i,*c=Ez+i;for(int z=0;z<NZ;z++){float u=a[z]*a[z]+a[z+1]*a[z+1]+a[z+Y]*a[z+Y]+a[z+Y+1]*a[z+Y+1]+b[z]*b[z]+b[z+1]*b[z+1]+b[z+X]*b[z+X]+b[z+X+1]*b[z+X+1]+c[z]*c[z]+c[z+X]*c[z+X]+c[z+Y]*c[z+Y]+c[z+X+Y]*c[z+X+Y];q[z]+=u*k;}}}}
// a picture of the field right now, for the graphics card: strength, and which way it points
EX void snap(float full){const int X=SY*SZ,Y=SZ;for(int z=0;z<NZ;z++)for(int y=0;y<NY;y++)for(int x=0;x<OX;x++){int i=I(x,y,z);float a=.25f*(Ex[i]+Ex[i+1]+Ex[i+Y]+Ex[i+Y+1]),b=.25f*(Ey[i]+Ey[i+1]+Ey[i+X]+Ey[i+X+1]),c=.25f*(Ez[i]+Ez[i+X]+Ez[i+Y]+Ez[i+X+Y]),m=sq(a*a+b*b+c*c),v=m/full;u8*o=view+((z*NY+y)*OX+x)*2;o[0]=v>1?255:(u8)(v*255);float h=(b+.7f*a+.7f*c)/(m*1.22f+1e-3f*full);h=h<-1?-1:h>1?1:h;o[1]=(u8)(127.5f+127.4f*h);}}
