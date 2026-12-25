// Turns the loose bubbles of a popping kernel into one solid shape: a box of G x G x G numbers saying how far each point is
// from the surface, plus how puffed up the starch is there. The graphics card then walks rays through that box.
typedef float f32; typedef unsigned char u8;
#define EX extern "C" __attribute__((visibility("default")))
enum{MG=128,MP=4096};
static f32 P[MP*5],D[MG*MG*MG],A[MG*MG*MG]; static u8 out[MG*MG*MG*2];
EX f32*bubbles(){return P;} EX u8*shape(){return out;} EX f32*dist(){return D;}
// n bubbles as x,y,z,radius,puff; box from o to o+size; k = how softly bubbles melt together; band = distance the numbers cover
EX void build(int n,int G,float ox,float oy,float oz,float size,float k,float band){
  int T=G*G*G;for(int i=0;i<T;i++){D[i]=-band;A[i]=0;}float h=size/G;
  for(int p=0;p<n;p++){const f32*q=P+p*5;float x=(q[0]-ox)/h-.5f,y=(q[1]-oy)/h-.5f,z=(q[2]-oz)/h-.5f,r=q[3],a=q[4],R=(r+k*.9f)/h;
    int x0=x-R<0?0:(int)(x-R),x1=x+R+1>G?G:(int)(x+R+1),y0=y-R<0?0:(int)(y-R),y1=y+R+1>G?G:(int)(y+R+1),z0=z-R<0?0:(int)(z-R),z1=z+R+1>G?G:(int)(z+R+1);
    for(int c=z0;c<z1;c++)for(int b=y0;b<y1;b++){float yz=(c-z)*(c-z)+(b-y)*(b-y);if(yz>R*R)continue;f32*__restrict d=D+(c*G+b)*G,*__restrict e=A+(c*G+b)*G;
      for(int i=x0;i<x1;i++){float v=r-h*__builtin_sqrtf(yz+(i-x)*(i-x)),u=d[i],m=.5f+.5f*(v-u)/k;m=m<0?0:m>1?1:m;d[i]=u+(v-u)*m+k*m*(1-m);e[i]+=(a-e[i])*m;}}}
  for(int i=0;i<T;i++){float v=127.5f+127.5f*D[i]/band;out[i*2]=v<0?0:v>255?255:(u8)v;out[i*2+1]=(u8)(A[i]<0?0:A[i]>1?255:A[i]*255);}
}
// one soft pass over the distances takes the steps out of them
EX void smooth(int G){static f32 t[MG];for(int ax=0;ax<3;ax++){int s=ax==0?1:ax==1?G:G*G,u=ax==0?G:1,v=ax==2?G:G*G;for(int a=0;a<G;a++)for(int b=0;b<G;b++){f32*d=D+a*u+b*v;for(int i=0;i<G;i++)t[i]=d[i*s];for(int i=1;i<G-1;i++)d[i*s]=.25f*t[i-1]+.5f*t[i]+.25f*t[i+1];}}}
