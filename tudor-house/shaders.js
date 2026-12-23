const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
uniform float t,pit;uniform vec2 pStrip,pDig,pBack,pLawn,pDrive,pPlant,pDrain;uniform float season,wind;
uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}
float h3(ivec3 p){return float(pcg(uint(p.x)+pcg(uint(p.y)+pcg(uint(p.z)))))/4294967295.;}
float vn(vec3 p){vec3 f=floor(p);ivec3 i=ivec3(f);f=p-f;f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+ivec3(1,0,0)),f.x),mix(h3(i+ivec3(0,1,0)),h3(i+ivec3(1,1,0)),f.x),f.y),mix(mix(h3(i+ivec3(0,0,1)),h3(i+ivec3(1,0,1)),f.x),mix(h3(i+ivec3(0,1,1)),h3(i+ivec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p,int o){float a=.5,s=0.,n=0.;for(int i=0;i<o;i++){s+=a*vn(p);n+=a;p=p*2.03+17.3;a*=.55;}return s/n;}
float n2(vec2 p){return vn(vec3(p,3.7));}
float sat(float x){return clamp(x,0.,1.);} float ss(float a,float b,float x){return smoothstep(a,b,x);}
float ph(vec2 p){return sat((t-p.x)/(p.y-p.x));}
float bx(vec2 p,vec4 r){vec2 c=(r.xy+r.zw)*.5,h=(r.zw-r.xy)*.5;vec2 d=abs(p-c)-h;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float nat(vec2 p){float d=max(0.,max(max(-20.-p.x,p.x-75.),max(-40.-p.y,p.y-50.)));return .9*sin(p.x*.021+1.)*sin(p.y*.027)*min(1.,d/40.)*2.+min(1.,max(0.,(p.y-60.)/160.))*14.;}
float dBase(vec2 p){return min(bx(p,vec4(-.5,-.5,40.5,30.5)),bx(p,vec4(3.5,-4.5,20.5,.5)));}
float dHouse(vec2 p){return min(dBase(p),min(bx(p,vec4(40.,3.6,62.5,28.5)),bx(p,vec4(20.,-6.,28.,0.))));}
float grade(vec2 p){float d=max(0.,dHouse(p));float g=-.05*min(d,10.);g=mix(g,nat(p)-.5,ss(10.,34.,d));
 float dr=ss(1.5,-.5,abs(p.x-51.)-11.);g=mix(g,mix(.46,-.45,ss(4.,-18.,p.y)),dr*step(p.y,5.));return g;}
float lot(vec2 p){return ss(1.5,-1.5,bx(p,vec4(-33.,-43.,83.,65.))+3.*(n2(p*.35)-.5));}
float stripF(vec2 p){return ss(0.,.12,ph(pStrip)-.15-.7*(p.x+33.)/116.);}
float pile(vec2 p,vec2 c,float h,float r){return max(0.,h*(1.-length((p-c)*vec2(.75,1.))/r)+1.2*(n2(p*.6)-.5));}
float ht(vec2 p){
 float n=nat(p),L=lot(p);float g=mix(n,grade(p)-.12,L*max(ph(pBack),0.));
 float h=mix(n,n-.55,L*stripF(p)*(1.-ph(pBack)));
 h=mix(h,g,L*ph(pBack));
 float rough=(n2(p*.9)-.5)*.35+(n2(p*3.1)-.5)*.12;
 float lw=1.-ss(0.,.1,ph(pLawn)-.8*(p.x+40.)/130.);
 h+=L*stripF(p)*rough*.6*lw;
 if(t>pDig.x){
  float w=(n2(p*.5)-.5)*1.3;
  float e=max(-8.,(dBase(p)-3.+w*.6)*1.02-8.);
  e=min(e,max(-4.25,(abs(bx(p,vec4(40.,4.,62.,28.)))-1.7+w*.3)*1.6-4.25));
  e=min(e,max(-3.9,(abs(bx(p,vec4(20.5,-5.5,27.5,1.)))-1.6)*1.6-3.9));
  float f=ph(pDig);float x0=min((p.x+6.)/58.,.86);float pr=sat((f-x0+(n2(p*.25)-.5)*.05)/.13);
  e=min(0.,max(e,-8.2*pr+rough));
  float inside=dBase(p);
  float lvl=-8.3+8.6*ph(pBack);
  float fill=inside>0.2?min(g,lvl+rough):-20.;
  float hh=min(h,e);if(t>pBack.x)hh=max(hh,fill);
  h=e<-.05?hh:h;
  float sp=ss(0.,1.,f)*(1.-ss(.1,1.,ph(pBack)));h+=pile(p,vec2(22.,54.),11.,17.)*sp;
 }
 h+=pile(p,vec2(66.,54.),6.,11.)*ss(.3,1.,ph(pStrip))*(1.-ss(0.,.5,ph(pLawn)));
 if(pit>0.){float d=min(min(-8.2+max(0.,-p.y-13.)*.42,60.),60.);d=max(d,-8.2+max(0.,max(-2.-p.x,p.x-40.6))*1.3);if(p.y<.9)h=min(h,mix(h,d,pit));}
 return h;}
`;
const PIECE=`
uniform sampler2D tP,tG;uniform float ycut,roofy;
layout(location=0)in vec3 aP;layout(location=1)in vec3 aL;layout(location=2)in vec4 aN;layout(location=3)in uint aI;
bool piece(out vec3 wp,out vec3 wn,out float rnd,out int mat){
 ivec2 b=ivec2(int(aI%512u)*5,int(aI/512u));vec4 a0=texelFetch(tP,b,0),a1=texelFetch(tP,b+ivec2(1,0),0),a2=texelFetch(tP,b+ivec2(2,0),0),a3=texelFetch(tP,b+ivec2(3,0),0),a4=texelFetch(tP,b+ivec2(4,0),0);
 int fl=int(a4.w+.5);mat=fl&255;rnd=a2.w;int g=fl>>10;
 float p=(t-a0.x)/a0.y,o=(t-a0.z)/a3.w;wp=aP;wn=aN.xyz;
 if(p<=0.||o>=1.)return false;
 if((fl&512)==0&&a4.x<40.9){if(a4.y<ycut)return false;if((fl&256)!=0&&a4.y<roofy)return false;}
 float pc=sat(p);float e=1.-pow(1.-pc,3.);int st=int(a0.w+.5);vec3 r=aP-a2.xyz;
 if(st==0){wp+=a1.xyz*(1.-e);if(o>0.)wp+=a1.xyz*o*o;}
 else if(st==1){wp=a2.xyz+r-dot(r,a1.xyz)*a1.xyz*(1.-e);}
 else if(st==2){wp=a2.xyz+r*e;}
 else{float q=sat((t-a1.x)/max(a1.y,.01));q=q*q*(3.-2.*q);float an=a1.w*(1.-q);vec3 ax=a3.xyz;wp=a2.xyz+r*cos(an)+cross(ax,r)*sin(an)+ax*dot(ax,r)*(1.-cos(an));}
 if(o>0.&&st!=0)wp.z+=3.*o*o;
 if(g>0){vec4 x=texelFetch(tG,ivec2(0,g),0),y=texelFetch(tG,ivec2(1,g),0),z=texelFetch(tG,ivec2(2,g),0);vec4 q=vec4(wp,1.);wp=vec3(dot(x,q),dot(y,q),dot(z,q));wn=vec3(dot(x.xyz,wn),dot(y.xyz,wn),dot(z.xyz,wn));if(wp.z<-300.)return false;}
 return true;}
`;
const VS_MAIN=COMMON+PIECE+`uniform mat4 VP;out vec3 vW,vL,vN;flat out int vM;flat out float vR;flat out float vS;
void main(){vec3 w,n;float r;int m;bool ok=piece(w,n,r,m);vW=w;vL=aL*.3048;vN=n;vM=m;vR=r;vS=aN.w;gl_Position=ok?VP*vec4(w,1.):vec4(2.,2.,2.,1.);}`;
const VS_DEP=COMMON+PIECE+`uniform mat4 VP;void main(){vec3 w,n;float r;int m;bool ok=piece(w,n,r,m);gl_Position=ok?VP*vec4(w,1.):vec4(2.,2.,2.,1.);}`;
const FS_DEP=`#version 300 es
precision mediump float;void main(){}`;
const VS_TER=COMMON+`uniform mat4 VP;layout(location=0)in vec2 aXY;out vec3 vW,vL,vN;flat out int vM;flat out float vR;flat out float vS;
void main(){vec2 p=aXY;float h=ht(p),e=.35;vN=normalize(vec3(h-ht(p+vec2(e,0)),h-ht(p+vec2(0,e)),e));vW=vec3(p,h);vL=vW;vM=1000;vR=0.;vS=1.;gl_Position=VP*vec4(vW,1.);}`;
const VS_TERD=COMMON+`uniform mat4 VP;layout(location=0)in vec2 aXY;void main(){gl_Position=VP*vec4(aXY,ht(aXY)-.05,1.);}`;
const GRASSM=`
vec2 walkP(float f){float a=1.-f;return a*a*a*vec2(41.,-22.)+3.*a*a*f*vec2(30.,-24.)+3.*a*f*f*vec2(24.,-22.)+f*f*f*vec2(24.,-9.5);}
float dWalk(vec2 p){float d=1e9;vec2 a=walkP(0.);for(int i=1;i<=12;i++){vec2 b=walkP(float(i)/12.);vec2 q=p-a,v=b-a;d=min(d,length(q-v*sat(dot(q,v)/dot(v,v))));a=b;}return d;}
float dDrive(vec2 p){float fl=max(0.,-46.-p.y)*.35;return max(abs(p.x-51.)-10.6-fl,max(p.y-3.9,-56.-p.y));}
float bed(vec2 p){float d=dHouse(p);float w=4.4+.8*sin(p.x*.35)+.5*sin(p.y*.4);return p.y<6.?d-w:(p.x<0.?d-3.4:d-2.);}
float lawnF(vec2 p){return ss(0.,.08,ph(pLawn)-.86*(p.x+40.)/130.);}
float woodF(vec2 p){return ss(-6.,10.,max(max(-46.-p.x,p.x-96.),p.y-70.)+10.*(n2(p*.09)-.5));}
float grassy(vec2 p){if(woodF(p)>.4)return 0.;float s=lot(p)*stripF(p);float g=1.-s;g=max(g,s*lawnF(p));if(p.y<-54.&&p.y>-82.)g=0.;
 if(dDrive(p)<.3&&(ph(pStrip)>.6))g=0.;if(ph(pPlant)>0.&&dWalk(p)<2.4)g=0.;if(ph(pPlant)>.02&&bed(p)<0.)g=0.;if(t>pDig.x&&dHouse(p)<1.)g=0.;return g;}
`;
const VS_INST=COMMON+GRASSM+`uniform mat4 VP;uniform int uK;uniform vec3 eye;
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aK;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;
out vec3 vW,vL,vN;flat out int vM;flat out float vR;flat out float vS;
void main(){vec3 p=aP;float k=aK.x;float s=iB.x;vS=1.;vR=iB.y;bool ok=t>iB.z&&t<iB.w+.9;
 if(k>2.5){vec2 w=iA.xy+p.xy;float g=grassy(w);if(distance(w,eye.xy)>125.)g=0.;float nh=.8+.5*n2(w*.13);bool mow=lot(w)*lawnF(w)*step(.0,ph(pLawn)-.01)>.5;float hh=mow?.75:1.5*nh;
  vec2 wv=vec2(sin(t*3.+w.x*.3+w.y*.2),cos(t*2.3+w.y*.35))*.05*wind*p.z*8.*p.z;
  vW=vec3(w+wv+(p.xy*0.),ht(w)+p.z*hh*g);vN=normalize(vec3(aN.xy*.6,1.));vL=vec3(aK.y,p.z,mow?1.:0.);vM=1003;ok=ok&&g>.3;}
 else{float c=cos(iA.w),n=sin(iA.w);p*=s;mat2 R=mat2(c,n,-n,c);p.xy=R*p.xy;vec3 q=aN;q.xy=R*q.xy;
  float gr=sat((t-iB.z)/.5);if(iB.z>0.)p*=gr*(2.-gr);
  float sw=wind*p.z*p.z*.0002;p.xy+=sw*vec2(sin(t*2.1+iB.y*40.),cos(t*1.7+iB.y*31.));if(k>.5)p+=.06*wind*sin(t*vec3(9.,7.,8.)+aK.y*40.);
  if(t>iB.w){float a=sat((t-iB.w)/.8);a=a*a*1.5;p=vec3(p.x*cos(a)+p.z*sin(a),p.y,-p.x*sin(a)+p.z*cos(a));}
  vW=p+iA.xyz;vN=q;vL=vec3(aK.y,aP.z,s);vM=k<.5?1001:(k<1.5?1002:1004);if(uK==1&&k<1.5&&k>.5)vR=iB.y+2.;}
 gl_Position=ok?VP*vec4(vW,1.):vec4(2.,2.,2.,1.);}`;
const SKY=`
uniform vec3 S0;uniform vec3 cZen,cHor,cSun;uniform float cloudT,cloudA,night;
vec3 skyc(vec3 d){float z=max(d.z,0.);float m=max(dot(d,S0),0.);vec3 c=mix(cHor,cZen,1.-exp(-z*3.2));c+=cSun*(.0045*pow(m,8.)+.010*pow(m,64.))*(1.-night);return c;}
vec3 sky(vec3 d,bool cl){vec3 c=skyc(d);if(cl&&d.z>.015){vec2 p=d.xy/(d.z+.09)*1.15+vec2(cloudT*.9,cloudT*.25);vec3 q=vec3(p,cloudT*.35);float w=fbm(q*.6,3);
  float n=fbm(q*vec3(1.,1.3,1.)+w*.9,6);float dn=ss(1.-cloudA*.62,1.-cloudA*.62+.22,n+.14*w);float n3=fbm(q*vec3(1.,1.3,1.)+w*.9+vec3(S0.xy*.12,0.),4);
  float li=sat(.62+(n-n3)*3.4);float fr=pow(max(dot(d,S0),0.),6.);vec3 cc=mix(cHor*.55+cZen*.25,cSun*.13+cHor*.55,li)+cSun*.10*fr*(1.-dn);c=mix(c,cc,dn*ss(.015,.14,d.z)*.92);}
 return c;}
vec3 env(vec3 d){if(d.z>.0){float a=atan(d.y,d.x);float tr=.10+.07*vn(vec3(a*9.,2.,1.))+.05*vn(vec3(a*31.,5.,1.));vec3 s=sky(d,true);return mix(mix(vec3(.05,.07,.03),vec3(.16,.09,.03),season)*(cSun*.09+cZen),s,ss(tr-.02,tr+.02,d.z));}return vec3(.10,.10,.06)*(cSun*.12+cZen);}
`;
const FS_MAIN=COMMON+GRASSM+SKY+`
uniform sampler2D tM;uniform sampler2DShadow sSun,sSky;uniform sampler2D dSky;uniform mat4 mSun,mSky;uniform vec3 Ls,Lk,cSky,cBounce,eye;uniform float roomL,dusk,expo,wet;uniform vec4 rA[18],rB[18];uniform vec4 lan[12];uniform vec3 roomC;uniform float skyRange,focus;uniform float hazeD;
in vec3 vW,vL,vN;flat in int vM;flat in float vR;flat in float vS;layout(location=0)out vec4 O;
float D_(float a,float h){float a2=a*a;float d=h*h*(a2-1.)+1.;return a2/(3.1416*d*d+1e-6);}
vec3 bumpN(vec3 N,vec3 P,float h){vec3 dx=dFdx(P),dy=dFdy(P);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2);return normalize(abs(dt)*N-g);}
void main(){
 vec3 N=vS>.01?normalize(vN):normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(eye-vW);if(dot(N,V)<0.)N=-N;vec3 Ng=N;
 vec3 al=vec3(.5);float ro=.8,me=0.,sp=.5,h=0.,bs=0.,coat=0.,trans=0.;vec3 em=vec3(0.);float al_=1.;
 float fp=length(fwidth(vL));vec3 v=vL;float r=vR;float gao=1.;
 if(vM<1000){ivec2 q=ivec2(0,vM);vec4 m0=texelFetch(tM,q,0),m1=texelFetch(tM,q+ivec2(1,0),0),m2=texelFetch(tM,q+ivec2(2,0),0),m3=texelFetch(tM,q+ivec2(3,0),0);
  int K=int(m0.w+.5);al=m0.rgb;ro=m1.w;me=m2.x;sp=m3.x;coat=m3.y;float var=m2.y,ba=m2.z,bsC=m2.w,gs=m3.z;
  float fv=1.+var*(fract(r*7.77)*2.-1.);
  if(K==0){float n=fbm(v*6.,3);al*=fv*mix(1.,.8,sat((n-.35)*3.)*step(.001,var));if(ba>0.&&fp*bsC<2.5){float f=1.-sat(fp*bsC*.5-.2);h=(fbm(v*bsC,3)-.5)*ba*f;bs=.012*min(1.,40./bsC);al*=1.+(h)*.7;}em=al*m3.w*0.6;}
  else if(K==1){vec3 w=v*vec3(.55,9.,9.)*gs;float n=fbm(w*3.2+fbm(w*2.,2),4);float ring=fract(n*7.);float f=fp<.02?vn(v*vec3(6.,260.,260.)):.5;float g=ring*.55+f*.45;al=mix(m0.rgb,m1.rgb,sat((g-.1)*1.25));
   vec3 c=v*vec3(1.1,5.,5.);vec3 ci=floor(c);vec3 cf=fract(c)-.5-(vec3(h3(ivec3(ci)),h3(ivec3(ci)+7),h3(ivec3(ci)+13))-.5)*.5;float kn=length(cf);al=mix(al,m1.rgb*.35,ss(.13,.05,kn)*.7*step(coat,.1));al*=fv;h=g*ba*(1.-sat(fp*60.));bs=.006;}
  else if(K==2){vec3 c=v*vec3(14.,30.,60.);c.xy+=2.*vec2(vn(v*9.),vn(v*9.+5.));vec3 ci=floor(c);float a=h3(ivec3(ci));float b=h3(ivec3(floor(c.yxz*vec3(.5,.5,1.)+3.)));al=mix(m0.rgb,m1.rgb,a*.6+b*.35);al*=.9+.25*vn(v*vec3(8.,160.,40.));al*=1.+.1*(r-.5);h=a*(1.-sat(fp*40.));bs=.004;}
  else if(K==3){float a=fbm(vW*.35,4),b=fp<.05?vn(vW*14.):.5;al=mix(m1.rgb,m0.rgb,sat((a*.75+b*.25-.3)*2.5));h=b*ba;bs=.02;if(m1.w<.3)sp=1.;}
  else if(K==4){float q_=r;al=mix(m0.rgb,m1.rgb,sat(.55-q_*1.1));al=mix(al,vec3(.40,.17,.095),ss(.7,.85,q_));al=mix(al,vec3(.10,.048,.04),ss(.93,.95,q_));float n=fbm(v*30.,4);al*=mix(1.1,.55,sat((n-.35)*2.));al=mix(al,vec3(.55,.46,.38),sat((fbm(v*8.+3.,2)-.6)*5.)*.25);h=n*ba*(1.-sat(fp*20.));bs=.02;}
  else if(K==5){float a=fbm(vW*.35,4);al=mix(m0.rgb,m1.rgb,sat((a-.35)*2.6));float n=fp<.05?fbm(vW*14.,4):.5;h=n*ba;if(gs>1.5)h+=.4*sin(vW.z*125.);bs=.03;}
  else if(K==6){al=mix(m1.rgb,m0.rgb,r);float g=fp<.02?vn(v*330.):.5;al=mix(al,vec3(.2,.19,.175),ss(.6,.9,g)*.5);al*=.8+.4*fract(r*13.7);h=g*ba;bs=.004;}
  if(focus>0.&&(K==1||K==2))al=mix(al,vec3(dot(al,vec3(.33)))*vec3(.50,.47,.45),focus*.85);
  if(K==8){em=m0.rgb*(m3.w<.9?.6:max(roomL,dusk)*5.);al=vec3(.8);}
 }else if(vM==1000){vec2 p=vW.xy;float L=lot(p),st=L*stripF(p);float g=fbm(vec3(p*.12,1.),4),f=vn(vW*2.7),ff=fp<.6?vn(vW*11.):.5;
  vec3 gr=mix(vec3(.060,.092,.022),vec3(.115,.135,.040),g*.7+f*.3);gr=mix(gr,vec3(.17,.14,.06),season*.35*g);
  float dep=nat(p)-vW.z;vec3 so=mix(vec3(.105,.068,.042),vec3(.27,.165,.088),ss(.3,1.8,dep+g*1.2));so=mix(so,vec3(.235,.185,.135),ss(4.,7.5,dep+g*2.));so*=.62+.65*mix(f,ff,.6);
  float lw=lawnF(p);vec3 c=mix(gr,so,sat(st*(1.-lw)));ro=.95;sp=.15;
  float wd=woodF(p);if(wd>0.){vec3 lf=mix(vec3(.060,.042,.022),vec3(.135,.078,.032),ff*.7+f*.3);lf=mix(lf,vec3(.045,.07,.018),ss(.45,.75,fbm(vec3(p*.3,8.),2)));c=mix(c,lf*(.6+.6*f),wd);}
  if(st*(1.-lw)>.5&&fp<.5){vec3 q=vW,g0;float e_=.05;float b0=vn(q*2.7)*.6+vn(q*11.)*.25;for(int i=0;i<3;i++){vec3 d_=vec3(0.);d_[i]=e_;g0[i]=(vn((q+d_)*2.7)*.6+vn((q+d_)*11.)*.25-b0)/e_;}g0-=N*dot(g0,N);N=normalize(N-g0*.30);}
  if(st*(1.-lw)>.5)gao=.65+.35*ff;
  if(p.y<-56.&&p.y>-80.){float a=fp<.3?vn(vec3(p*22.,1.)):.5;c=vec3(.052,.052,.055)*(.75+.5*a)*(.9+.2*g);h=a*.1;bs=.05;if(p.y>-57.||p.y<-79.)c=vec3(.36,.35,.33);}
  float dd=dDrive(p);if(dd<0.){float f1=ph(pDrive);float sw=ss(0.,.02,f1-sat((p.y+56.)/60.)*.95);
    float peb=fbm(vec3(p*7.,9.),2);vec3 gv=vec3(.22,.207,.19)*(.45+1.1*peb);if(ph(pStrip)>.75&&p.y<-14.)  {c=mix(c,gv,ss(-14.,-20.,p.y+2.*f)*.9);}
    if(sw>.5){vec2 u=p*vec2(1.,2.);float rw=floor(u.y);u.x+=mod(rw,2.)*.5;vec2 ce=fract(u)-.5;bool brd=dd>-1.1;if(brd){u=dd>-9.?vec2(p.y*2.,0.):u;ce=vec2(fract(p.y*2.)-.5,0.);}
     float id=h3(ivec3(floor(u.x),brd?77.:rw,3));vec3 pv=mix(vec3(.20,.18,.165),vec3(.36,.315,.27),id);if(brd)pv=vec3(.13,.125,.125)*(.8+.4*id);float jt=ss(.5,.45,max(abs(ce.x),abs(ce.y)));if(fp>.5)jt=.9;c=pv*mix(.35,1.,jt)*(.85+.3*ff);h=jt*.1;bs=.1;ro=.8;gao=1.;}}
  if(ph(pPlant)>0.&&dWalk(p)<2.1){vec2 u=p*vec2(.5,.45);float rw=floor(u.y);u.x+=h3(ivec3(rw,1,1))*.7;vec2 ce=fract(u)-.5;float id=h3(ivec3(floor(u.x),rw,8));c=mix(vec3(.17,.19,.21),vec3(.27,.28,.285),id)*(.85+.3*ff)*mix(.4,1.,ss(.5,.475,max(abs(ce.x),abs(ce.y))));h=.0;ro=.75;gao=1.;}
  else if(ph(pPlant)>.02&&bed(p)<0.&&dHouse(p)>-.6&&dd>0.){c=vec3(.050,.028,.017)*(.4+1.3*mix(f,ff,.8));h=ff;bs=.3;gao=1.;}
  al=c;if(pit>.3&&p.y<1.3&&vW.z<-.6)al=mix(so,al,.0);
 }else if(vM==1001){al=vec3(.115,.09,.068)*(.6+.8*vn(vW*vec3(5.,5.,1.2)));ro=.95;sp=.1;}
 else if(vM==1002){bool ev=r>=2.;float rr=fract(r*3.7);vec3 sm=mix(vec3(.052,.098,.017),vec3(.105,.155,.030),v.x);vec3 sprg=mix(vec3(.13,.19,.035),vec3(.17,.23,.05),v.x);
  vec3 fa=rr<.3?mix(vec3(.42,.085,.022),vec3(.50,.17,.03),v.x):(rr<.65?mix(vec3(.52,.22,.03),vec3(.60,.33,.05),v.x):(rr<.85?mix(vec3(.55,.38,.06),vec3(.45,.36,.08),v.x):mix(vec3(.16,.17,.035),vec3(.34,.26,.05),v.x)));
  al=ev?mix(vec3(.022,.05,.02),vec3(.045,.075,.028),v.x):mix(mix(sprg,sm,ss(0.,.3,season)),fa,ss(.62,.98,season+.2*(fract(r*9.1)-.5)));ro=.7;sp=.25;trans=.55;}
 else if(vM==1003){al=mix(vec3(.075,.13,.024),vec3(.125,.175,.045),v.x);if(v.z<.5)al=mix(al,vec3(.20,.19,.07),.45*v.x);al*=.35+1.*sat(v.y*3.6);ro=.75;sp=.2;trans=.35;}
 else{al=mix(vec3(.028,.06,.018),vec3(.065,.11,.03),v.x);if(v.z<.5)al=fract(r*5.)<.5?mix(al,vec3(.42,.10,.16),step(.6,v.x)):mix(al,vec3(.55,.42,.12),step(.62,v.x));ro=.6;sp=.3;trans=.3;}
 if(bs>0.&&h!=0.)N=bumpN(N,vW,h*bs);
 // ---- visibility
 vec3 wo=vW+Ng*.07;vec4 a=mSun*vec4(wo,1.);a.xyz=a.xyz*.5+.5;float vs=1.;if(all(greaterThan(a.xyz,vec3(0.)))&&all(lessThan(a.xyz,vec3(1.))))vs=texture(sSun,vec3(a.xy,a.z-.00012));
 vec4 b=mSky*vec4(vW+Ng*.10,1.);b.xyz=b.xyz*.5+.5;float vk=1.,near=1.;if(all(greaterThan(b.xyz,vec3(0.)))&&all(lessThan(b.xyz,vec3(1.)))){float z=texture(dSky,b.xy).r;float g=(b.z-.0002-z)*skyRange;if(g>0.){vk=0.;near=sat(g/9.);near=.12+.88*near;}}
 float nl=dot(N,Ls),nk=dot(N,Lk);
 vec3 dif=al*(1.-me);vec3 F0=mix(vec3(.08*sp),al,me);
 vec3 c=vec3(0.);float lam=max(nl,0.)+trans*max(-nl,0.)*.8;float gs_=dot(Ng,Ls)>0.||trans>0.?1.:0.;
 c+=dif*cSun*.3183*lam*vs*gs_;
 float a2=max(ro*ro,.004);vec3 H=normalize(V+Ls);float nh=max(dot(N,H),0.),nv=max(dot(N,V),.05);float fre=pow(1.-max(dot(V,H),0.),5.);
 if(nl>0.)c+=cSun*vs*gs_*nl*D_(max(a2,.02),nh)*(F0+(1.-F0)*fre)*.25/max(nl*nv+.2,.2);
 // sky sample + ground/room bounce
 float amb=vk;float lk=max(nk,0.)+trans*max(-nk,0.)*.6;
 bool inside=false;vec3 rl=vec3(0.);
 for(int i=0;i<18;i++){vec4 A=rA[i],B_=rB[i];if(all(greaterThan(vW,A.xyz))&&all(lessThan(vW,B_.xyz))){inside=true;vec3 c0=vec3((A.xy+B_.xy)*.5,B_.z-.7);for(int j=0;j<2;j++){vec3 lp=c0;lp.xy+=(j==0?-1.:1.)*(B_.xy-A.xy)*.22;vec3 d=lp-vW;float d2=dot(d,d);rl+=roomC*max(dot(N,d)/sqrt(d2),0.)*9./(d2+6.);}rl+=roomC*.26*(near*.8+.2);break;}}
 c+=dif*cSky*lk*vk*gao;
 c+=dif*cBounce*(1.-vk)*lk*near*gao*(inside?1.8:1.);
 vec3 Ld=vec3(Lk.xy,-Lk.z);float nd=max(dot(N,Ld),0.);c+=dif*cBounce*nd*(inside?near*1.6:mix(.35,1.6,vk))*gao;
 if(inside)c+=dif*rl*roomL;
 if(dusk>0.)for(int i=0;i<12;i++){vec3 d=lan[i].xyz-vW;float d2=dot(d,d);if(d2<900.)c+=dif*vec3(1.,.55,.24)*dusk*lan[i].w*max(dot(N,d)/sqrt(d2),0.)*7./(d2+.6);}
 // reflections
 vec3 R=reflect(-V,N);float fr=pow(1.-nv,5.);vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*fr;vec3 er;
 if(inside)er=(roomC*roomL*.5+cBounce*.9)*(.6+.4*R.z)+cSky*.10*vk;else er=ro<.45?env(R):mix(cBounce,(cZen+cHor)*.5,sat(R.z*.5+.5));
 er*=mix(.25,1.,vk);c+=er*F*(1.-ro*.45);if(coat>0.)c+=er*coat*(.04+.96*fr);
 c+=em;
 float di=distance(eye,vW);float hz=1.-exp(-max(0.,di-120.)*hazeD);c=mix(c,skyc(normalize(vec3((vW-eye).xy,abs(vW.z-eye.z)+8.)))*.9,hz);
 O=vec4(min(c,vec3(60.)),1.);}`;
const FS_GLASS=COMMON+SKY+`uniform vec3 eye,Ls;uniform float roomL;in vec3 vW,vL,vN;flat in int vM;flat in float vR;flat in float vS;layout(location=0)out vec4 O;
void main(){vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));vec3 V=normalize(eye-vW);if(dot(N,V)<0.)N=-N;N=normalize(N+.006*(vec3(vn(vW*1.3),vn(vW*1.3+9.),vn(vW*1.3+17.))-.5));vec3 R=reflect(-V,N);float f=.05+.95*pow(1.-max(dot(N,V),0.),5.);f=f*1.9;vec3 s=env(R)+cSun*pow(max(dot(R,Ls),0.),3000.)*20.;O=vec4(s*min(f,1.),min(f+.10,1.));}`;
const VS_FS=`#version 300 es
out vec2 u;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;u=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
const FS_SKY=COMMON+SKY+`uniform mat4 iVP;uniform vec3 eye;in vec2 u;out vec4 O;void main(){vec4 a=iVP*vec4(u*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);vec3 c=d.z>-.02?sky(d,true):skyc(vec3(d.xy,.0));float m=dot(d,S0);c+=cSun*ss(.99993,.99997,m)*3.*(1.-night);
 if(night>.0){vec3 q=d*220.;float s=h3(ivec3(floor(q)));c+=vec3(.9,.95,1.)*ss(.9985,1.,s)*night*ss(.05,.4,d.z)*.5;}O=vec4(c,1.);}`;
const FS_BLUR=`#version 300 es
precision highp float;uniform sampler2D A;uniform vec2 d;uniform float pre;in vec2 u;out vec4 O;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-8;i<=8;i++){float k=exp(-float(i*i)/22.);vec3 c=texture(A,u+d*float(i)).rgb;if(pre>0.){c*=pre;float l=max(c.r,max(c.g,c.b));c*=smoothstep(.9,2.5,l);}s+=min(c,vec3(12.))*k;w+=k;}O=vec4(s/w,1.);}`;
const FS_POST=`#version 300 es
precision highp float;uniform sampler2D A,Bl,Ov;uniform float expo,inv,fade,sd,vig,warm;in vec2 u;out vec4 O;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+sd)*43758.5453);}
vec3 tm(vec3 c){const mat3 m1=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 m2=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=m1*c;vec3 a=c*(c+.0245786)-.000090537;vec3 b=c*(.983729*c+.4329510)+.238081;return clamp(m2*(a/b),0.,1.);}
void main(){vec2 f=vec2(u.x,u.y);vec3 c=texture(A,f).rgb*inv*expo;c+=texture(Bl,f).rgb*.10;vec2 q=u-.5;c*=1.-vig*dot(q,q)*1.1;c*=mix(vec3(1.),vec3(1.05,1.,.93),warm);
 c=tm(c*1.25);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.22);c+=(hs(gl_FragCoord.xy)-.5)*.014;c*=fade;
 vec4 o=texture(Ov,vec2(u.x,u.y));c=c*(1.-o.a)+o.rgb;O=vec4(clamp(c,0.,1.),1.);}`;
