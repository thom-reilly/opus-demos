'use strict';
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp isampler2D;precision highp sampler3D;precision highp sampler2DArrayShadow;precision highp sampler2DArray;
#define PI 3.14159265
uniform sampler2D uNz,uSky;uniform vec3 uEye,uSun,uSunC,uAmbU,uAmbH,uAmbD;uniform float uNight,uT,uFogD,uGlowC,uClock;
vec4 nzs(vec2 u){u=u*256.+.5;vec2 i=floor(u),f=u-i;f=f*f*f*(f*(f*6.-15.)+10.);return textureLod(uNz,(i+f-.5)/256.,0.);}
float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sat(float x){return clamp(x,0.,1.);}
vec3 skyL(vec3 d){float v=.5+.5*sign(d.y)*sqrt(abs(d.y));return texture(uSky,vec2(atan(d.z,d.x)/(2.*PI)+.5,v)).rgb;}
vec3 fogIt(vec3 c,vec3 p){vec3 v=p-uEye;float L=length(v);v/=max(L,.001);float H=220.;float k=v.y/H;float a=exp(-max(uEye.y,0.)/H);float od=uFogD*a*(abs(k*L)<1e-3?L:(1.-exp(-clamp(k*L,-20.,20.)))/k);od+=L*uFogD*.12;float f=1.-exp(-od);
 vec3 s=skyL(normalize(vec3(v.x,.035+max(v.y,0.)*.6,v.z)));float g=max(dot(v,uSun),0.);s+=uSunC*.018*pow(g,6.);return mix(c,s,f);}
vec4 pack(vec3 c){c=clamp(c,0.,900.);return vec4(c/(1.+max(c.r,max(c.g,c.b))),1.);}
`;
/* the dust is a block of air cut into slices, laid side by side in one flat picture */
const GRID=(X,Y,Z,TX,TY,C)=>`
const vec3 GN=vec3(${X}.,${Y}.,${Z}.);const vec2 GT=vec2(${TX}.,${TY}.);const float GC=${C.toFixed(3)};
vec3 w2g(vec3 p){return vec3(p.x/GC+GN.x*.5,p.y/GC,(p.z+4.)/GC+GN.z*.5);}
vec3 g2w(vec3 g){return vec3((g.x-GN.x*.5)*GC,g.y*GC,(g.z-GN.z*.5)*GC-4.);}
vec4 vol(sampler2D t,vec3 g){g.xz=clamp(g.xz,vec2(.5),GN.xz-.5);float y=clamp(g.y-.5,0.,GN.y-1.001);float y0=floor(y);vec2 a=vec2(mod(y0,GT.x),floor(y0/GT.x)),y1=vec2(mod(y0+1.,GT.x),floor((y0+1.)/GT.x));vec2 S=GN.xz*GT;return mix(textureLod(t,(a*GN.xz+g.xz)/S,0.),textureLod(t,(y1*GN.xz+g.xz)/S,0.),y-y0);}
`;
const SHADOW=`uniform sampler2DArrayShadow uSh;uniform mat4 uSM[2];uniform vec2 uSB;uniform sampler2D uLt;uniform float uDustOn,uCoat;
float dustT(vec3 p){if(uDustOn<.5)return 1.;vec3 g=w2g(p);if(any(lessThan(g.xz,vec2(1.)))||any(greaterThan(g.xz,GN.xz-1.))||g.y>GN.y-1.)return 1.;return vol(uLt,g).r;}
float shadow(vec3 p,vec3 n){float D=dustT(p+n*.6);if(D<.01)return 0.;for(int i=0;i<2;i++){float tx=i==0?uSB.x:uSB.y;vec4 q=uSM[i]*vec4(p+n*tx*1.7,1.);vec3 s=q.xyz*.5+.5;if(all(greaterThan(s.xy,vec2(.012)))&&all(lessThan(s.xy,vec2(.988)))&&s.z<1.){float b=i==0?.0003:.0006;float r=0.;vec2 e=vec2(1.15/2048.);
 r+=texture(uSh,vec4(s.xy+e*vec2(-.9,-.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.4,-.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.9,.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(-.4,.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy,float(i),s.z-b));return r*.2*D;}}return D;}
vec3 amb(vec3 n,vec3 p){float u=n.y*.5+.5;vec3 a=mix(uAmbD,uAmbU,u*u*(3.-2.*u));a=mix(a,uAmbH,.45*(1.-abs(n.y)));float ds=dustT(p+n*2.);return a*mix(.62,1.,ds);}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=sat(dot(n,h)),d=nh*nh*(a2-1.)+1.;float D=a2/max(PI*d*d,1e-6);float nv=sat(dot(n,v))+1e-3,nl=sat(dot(n,l));float k=a*.5;return D*nl/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)+1e-4);}
/* settled dust on everything that faces up near the site */
float coat(vec3 p,vec3 n){float r=length((p.xz-vec2(0.,-2.))*vec2(1.,1.1));float k=uCoat*(1.-smoothstep(35.,125.,r))*(.25+.75*sat(n.y))*step(.0,1.);k*=.75+.5*texture(uNz,p.xz*.021+p.y*.03).r;return sat(k);}
const vec3 DUSTC=vec3(.47,.43,.375);
`;
/* ---------- the pieces: two pictures of the building per frame drawn, mixed on the card */
const POSE=`uniform isampler2D uPose;uniform float uF;
void pose(int id,out vec3 p,out vec4 q,out int bits){ivec2 t=ivec2((id&127)*2,id>>7);ivec4 a=texelFetch(uPose,t,0),b=texelFetch(uPose,t+ivec2(1,0),0),c=texelFetch(uPose,t+ivec2(256,0),0),d=texelFetch(uPose,t+ivec2(257,0),0);
 vec3 p0=vec3(a.xyz)/200.,p1=vec3(c.xyz)/200.;vec4 q0=vec4(ivec4(a.w,b.xyz))/32767.,q1=vec4(ivec4(c.w,d.xyz))/32767.;if(dot(q0,q1)<0.)q1=-q1;p=mix(p0,p1,uF);q=normalize(mix(q0,q1,uF));bits=uF<.5?b.w:d.w;}
vec3 rot(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
`;
const VS_PIECE=COMMON+POSE+`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aK;
layout(location=3)in vec4 i0;/* half size, id */layout(location=4)in vec4 i1;/* colour, material */layout(location=5)in vec4 i2;/* seed, ex, floor, group */
uniform mat4 uVP;uniform float uPlan,uGhost,uBars,uXray;uniform highp sampler2D uCharge;
out vec3 vP,vN,vL,vLN;flat out vec4 vA,vB,vC;flat out vec2 vM;out float vK,vTorn;
float jr(vec3 c,float s){return fract(sin(dot(c,vec3(12.98,78.23,37.71))+s*51.7)*43758.5);}
void main(){int id=int(i0.w+.5),bits;vec3 p;vec4 q;pose(id,p,q,bits);vec3 h=i0.xyz;float fr=i2.z;int g=int(i2.w+.5);int mt=int(i1.w+.5);
 bool gone=(bits&128)!=0;bool above=uPlan>=0.&&g==0&&fr>uPlan+.5;bool open=uPlan>=0.&&g==0&&abs(fr-uPlan)<.5&&(mt==2||mt==4);if(uXray>.5&&uPlan<0.&&g==0&&(mt==2||mt==4))above=true;
 vec4 ch=texelFetch(uCharge,ivec2(id&127,id>>7),0);
 if(gone||(uGhost<.5&&(above||open))||(uGhost>.5&&!above)){gl_Position=vec4(2.,2.,2.,0.);return;}
 vec3 l=aP,n=aN;float torn=0.;float ex=0.;
 if(uBars>.5){int ax=h.x>h.y&&h.x>h.z?0:h.y>h.z?1:2;bool s1=aK>7.5;int bit=ax*2+(s1?0:1);if((bits&(1<<bit))==0||fr<0.){gl_Position=vec4(2.,2.,2.,0.);return;}
  float t=abs(aP.x)-1.;float sd=jr(vec3(aP.yz*2.,s1?1.:0.),i2.x);vec3 o=vec3(0);vec2 hw=ax==0?h.yz:ax==1?h.zx:h.xy;float len=(.35+1.1*sd)*t;vec2 bend=(vec2(jr(aP.yzy,i2.x+2.),jr(aP.zyz,i2.x+3.))-.5)*1.5*t*t;vec2 c=sign(aP.yz)*floor(abs(aP.yz)*2.+.5)*.36*hw*1.6+bend+aN.yz*.019;float u=(s1?1.:-1.)*((ax==0?h.x:ax==1?h.y:h.z)-.22+len);
  vec3 w=ax==0?vec3(u,c):ax==1?vec3(c.y,u,c.x):vec3(c,u);vec3 wn=ax==0?vec3(0.,aN.yz):ax==1?vec3(aN.z,0.,aN.y):vec3(aN.yz,0.);vP=p+rot(q,w);vN=rot(q,wn);vL=w;vLN=wn;vA=vec4(h,0.);vB=vec4(.23,.12,.07,9.);vC=i2;vM=vec2(float(bits&127),0.);vK=0.;vTorn=0.;gl_Position=uVP*vec4(vP,1.);return;}
 /* torn ends: the corners of a broken face are knocked back by different amounts */
 if((mt<=1||mt==3||mt==5||mt==4)&&(bits&63)!=0){vec3 e=l;for(int f=0;f<6;f++)if((bits&(1<<f))!=0){int a=f>>1;float s=(f&1)==0?1.:-1.;float at=a==0?l.x:a==1?l.y:l.z;if(at*s>.99){vec3 k=floor(l*3.+.5);k[a]=s*9.;float H=a==0?h.x:a==1?h.y:h.z;float j=jr(k,i2.x+float(f));float amt=min(H*.55,mix(.03,.42,j*j));e[a]-=s*amt/H;torn=1.;}}l=e;}
 vec3 w=l*h;vL=w;vLN=n;vec3 nn=normalize(n/h);vP=p+rot(q,w);vN=rot(q,nn);vA=vec4(h,float(bits>>8)/100.);vB=i1;vC=i2;vM=vec2(float(bits&127),ch.r>.0?ch.r*255.:0.);vK=aK;vTorn=torn;gl_Position=uVP*vec4(vP,1.);}`;
const FS_PIECE=COMMON+'__GRID__'+SHADOW+`in vec3 vP,vN,vL,vLN;flat in vec4 vA,vB,vC;flat in vec2 vM;in float vK,vTorn;layout(location=0)out vec4 o;uniform float uXray,uPlan,uSel,uGhost;uniform vec3 uWave[6];
vec3 heat(float t){t=sat(t);return t<.33?mix(vec3(.03,.10,.42),vec3(.02,.50,.62),t*3.):t<.66?mix(vec3(.02,.50,.62),vec3(1.,.66,.05),t*3.-1.):mix(vec3(1.,.66,.05),vec3(1.,.07,.02),t*3.-2.);}
float grime(vec3 p){return texture(uNz,p.xz*.11+p.y*.07).r;}
void main(){int mt=int(vB.w+.5),part=int(vK+.5),bits=int(vM.x+.5);bool glassGone=(bits&64)!=0;vec3 V=normalize(uEye-vP);
 if(part==1&&(mt==2||mt==3||mt==5)&&glassGone){/* a few teeth of glass stay in the frame */float t=texture(uNz,vL.xy*.21+vC.x*3.).r;vec2 e=abs(vL.xy)/vA.xy;if(max(e.x,e.y)<.62+.5*(t-.5)||t<.52)discard;}
 vec3 N=normalize(gl_FrontFacing?vN:-vN);vec3 X=vP*1.;float n1=texture(uNz,vL.xy*.23+vL.z*.31+vC.x*7.).r,n2=texture(uNz,(vL.zy+vL.x)*.9+vC.x*3.).g;vec3 alb=vB.rgb;float ro=.85,sp=.04;vec3 em=vec3(0);float cover=1.;
 vec3 an=abs(vLN);bool tornF=vTorn>.02&&(an.x>.5?((vLN.x>0.?(bits&1):(bits&2))!=0):an.y>.5?((vLN.y>0.?(bits&4):(bits&8))!=0):((vLN.z>0.?(bits&16):(bits&32))!=0));
 vec3 raw=mix(vec3(.40,.37,.33),vec3(.60,.56,.50),n2)*(.55+.8*texture(uNz,(vL.xy+vL.zz)*2.3+vC.x).r);
 if(mt==0||mt==1){alb*=(.74+.45*n1)*(.86+.25*n2);if(mt==1&&vLN.y>.5){if(vC.y>1.5)alb=vec3(.16,.155,.15)*(.8+.5*n1);else{float c=vC.y;alb=c<1.05?vec3(.30,.10,.08):c<1.15?vec3(.17,.20,.13):vec3(.36,.29,.20);alb*=.7+.5*n1;}}if(tornF)alb=raw;}
 else if(mt==2||mt==3||mt==5){
  if(part==1){if(mt==3&&vC.y<.5){}
   vec3 R=reflect(-V,normalize(N+(vec3(h1(vC.x*91.),h1(vC.x*37.),h1(vC.x*53.))-.5)*.03));float f=.08+.92*pow(1.-sat(dot(N,V)),5.);float hz=smoothstep(-.02,.16,R.y);vec3 rc=mix((uAmbH+uAmbD)*.32,skyL(normalize(vec3(R.x,max(R.y,.02),R.z))),hz);
   vec2 u=vL.xy/vA.xy;float cur=step(.35,h1(vC.x*17.));float cx=.25+.5*h1(vC.x*29.);vec3 in_=vec3(.035,.03,.027)*(uAmbH+uAmbU);if(cur>.5&&mt==2){float w=step(cx*.72,abs(u.x));float fold=.7+.3*sin(vL.x*46.);in_=mix(in_,mix(vec3(.52,.47,.38),vec3(.40,.17,.11),step(.7,h1(vC.x*41.)))*fold*(uAmbH*.45+uSunC*sat(dot(N,uSun))*.12*shadow(vP,N)),w);}
   if(mt==5){float a=h1(floor(u.x*5.+9.)+floor(u.y*7.)*7.+vC.x);vec3 st=a<.3?vec3(.5,.05,.04):a<.55?vec3(.05,.12,.45):a<.75?vec3(.55,.38,.05):vec3(.06,.3,.14);vec2 g=abs(fract(vec2(u.x*5.,u.y*7.))-.5);in_=st*(.35*uAmbH+.10*uSunC)*step(max(g.x,g.y),.44);f*=.5;}
   float lit=step(.93,h1(vC.x*83.))*step(uCoat,.3);in_+=vec3(1.,.62,.30)*lit*.35;
   vec3 c=in_*(1.-f)+rc*max(f,.16);vec3 H=normalize(V+uSun);c+=uSunC*shadow(vP,N)*min(pow(sat(dot(N,H)),700.)*20.,30.)*f;if(!gl_FrontFacing||dot(vLN,vec3(0,0,1))<0.)c=mix(c,(uAmbH)*.3,.5);c=mix(c,DUSTC*(amb(N,vP)*.6),coat(vP,vec3(0,.5,0))*.7);o=pack(fogIt(c,vP));return;}
  bool inside=vLN.z<-.5;
  if(mt==2){if(part==2){alb=vec3(.62,.60,.55);ro=.5;}else if(inside)alb=mix(vec3(.60,.54,.42),vec3(.42,.50,.48),step(.5,h1(floor(vC.z)*3.7)))*(.8+.3*n1);else{float st=smoothstep(.2,1.,texture(uNz,vec2(vL.x*.9+vC.x*9.,vL.y*.07)).r)*.30;alb*=(.82+.32*n1)*(1.-st*(vC.z>.5?1.:.3));if(vC.z<.5)ro=.4;}}
  else if(mt==3){if(part==2)alb=vec3(.58,.54,.46)*(.8+.3*n1);else if(part==4)alb=mix(vec3(.10,.22,.17),vec3(.5,.13,.08),step(.5,vC.x));else if(inside)alb=vec3(.55,.50,.40)*(.7+.5*n1);else{vec2 u=an.x>.5?vL.zy:an.y>.5?vL.xz:vL.xy;u+=vec2(7.,3.);float row=floor(u.y/.075);vec2 b=vec2(u.x/.22+.5*mod(row,2.),u.y/.075);vec2 f=fwidth(b);vec2 k=abs(fract(b)-.5);float m=max(smoothstep(.5-.05-f.x,.5-.03,k.x),smoothstep(.5-.09-f.y,.5-.05,k.y));float far=sat(max(f.x,f.y)*1.6-.3);float br=h2(floor(b)+row);vec3 c=alb*(.62+.7*br*(1.-far)+.35*far);alb=mix(c,vec3(.42,.38,.33),mix(m,.18,far));alb*=.75+.45*n1;}}
  else {if(part==2||part==4)alb=part==4?vec3(.22,.09,.05):vec3(.38,.35,.30);else{vec2 u=an.x>.5?vL.zy:an.y>.5?vL.xz:vL.xy;float row=floor(u.y/.42);vec2 b=vec2(u.x/.86+.5*mod(row,2.),u.y/.42);vec2 f=fwidth(b);vec2 k=abs(fract(b)-.5);float m=max(smoothstep(.47-f.x,.49,k.x),smoothstep(.44-f.y,.48,k.y))*(1.-sat(max(f.x,f.y)));alb*=(.72+.5*h2(floor(b)+vC.x))*(.75+.5*n1)*(1.-.45*m);}}
  if(tornF)alb=mt==3?vec3(.45,.22,.15)*(.6+.8*n2):raw;}
 else if(mt==4){alb*=(.8+.35*n1);if(tornF||an.y>.5)alb=vec3(.6,.57,.52)*(.6+.6*n2);}
 else if(mt==6){alb*=.75+.5*n1;if(vC.y>.5&&an.y>.5){float r=abs(fract(vL.x*2.2)-.5);alb*=.72+.5*smoothstep(.05,.2,r);}ro=.7;if(part==5)alb=vec3(.8,.62,.2);}
 else if(mt==7){if(part==3){em=vB.rgb*vec3(1.,1.,1.)*(glassGone?0.:3.2)*(uClock<.0||true?1.:0.);alb=vB.rgb*.5;}else{alb=an.z>.5?vec3(.30,.045,.03):vec3(.16,.15,.15);alb*=.75+.5*n1;ro=.45;}}
 else if(mt==8){ro=.28;sp=.06;if(part==1){alb=glassGone?vec3(.10,.10,.10):vec3(.02,.025,.03);ro=glassGone?.7:.07;}else if(part==4){alb=vec3(.02);ro=.9;}else if(part==5)alb=vec3(.7,.68,.6);}
 else if(mt==9){alb=vB.rgb*(.6+.7*n2);ro=.6;sp=.15;}
 else if(mt==10){alb*=.65+.7*texture(uNz,vL.xz*vec2(.05,1.3)+vC.x).r;if(vLN.y>.5&&vA.y<.2)alb=vec3(.33,.24,.16)*(.7+.5*n1);if(part==4)alb*=.55;}
 else if(mt==11){vec2 u=vec2(vL.x,vL.y);float row=floor(vP.y/.09);alb*=(.75+.5*n1)*(.85+.3*h1(row+floor(vP.x*4.)));if(tornF)alb=vec3(.5,.25,.17)*(.6+.8*n2);}
 float ct=coat(vP,N);alb=mix(alb,DUSTC*(.8+.35*n1),ct*(part==5?.3:.9));sp*=1.-ct;ro=mix(ro,1.,ct);
 float ndl=sat(dot(N,uSun)),sh=ndl>0.?shadow(vP,N):0.;vec3 A=amb(N,vP);float ao=vP.y<3.?mix(.72,1.,sat(vP.y/3.)):1.;
 if(uXray>.5&&vC.w<.5&&(mt==0)&&vC.z>-.5){vec3 h=heat(vA.w);alb=h*.85;em=h*h*.9*(.35+vA.w);}
 vec3 c=alb*(A*ao+uSunC*ndl*sh*.32);vec3 R=reflect(-V,N);float fz=sp+(1.-sp)*pow(1.-sat(dot(N,V)),5.)*(1.-ro);c+=skyL(vec3(R.x,abs(R.y)*.9+.05,R.z))*fz*(1.-ro*.8)*.7*step(-.2,R.y);c+=uSunC*sh*min(ggx(N,V,uSun,max(ro,.12)),20.)*sp*.6;
 /* charges strapped to the columns, coloured by when they go */
 if(vM.y>.5&&(mt==0||mt==11)){int w=int(vM.y+.5)-1;float band=mt==11?1.:step(abs(vL.y+vA.y*.15),.42);vec3 wc=uWave[w>=5?5:w];if(band>.5){float s=step(.5,fract(vL.y*4.5));c=mix(wc*.10,wc,mix(1.,.25,s))*(uAmbH+uAmbU)*.5+wc*(uPlan>=0.?1.6:.8);}}
 else if(uPlan>=0.&&vC.w<.5&&mt==0&&abs(vC.z-uPlan)<.5&&vA.y>vA.x){c=mix(c,vec3(1.,.93,.8)*1.1,.35+.12*sin(uT*4.));}
 if(uSel>-.5&&abs(vC.w)<.5&&false)c*=1.;
 c+=em;o=pack(fogIt(c,vP));}`;
/* the storeys above the one you are wiring, drawn as thin glass */
const FS_GHOST=COMMON+`in vec3 vP,vN,vL,vLN;flat in vec4 vA,vB,vC;flat in vec2 vM;in float vK,vTorn;out vec4 o;void main(){int mt=int(vB.w+.5);if(mt==4||mt==6||mt==1)discard;vec3 V=normalize(uEye-vP);vec2 e=vA.xy-abs(vL.xy);float r=mt==2?smoothstep(.10,.0,min(e.x,e.y))*.35+.01:.10;vec3 c=vec3(.75,.88,1.)*r*.05*(uAmbU.b+.6);if(vM.y>.5)c+=vec3(1.,.5,.1)*.08;o=vec4(c,0.);}`;
const FS_PDEPTH=COMMON+`in vec3 vP,vN,vL,vLN;flat in vec4 vA,vB,vC;flat in vec2 vM;in float vK,vTorn;out vec4 o;void main(){int bits=int(vM.x+.5);if(int(vK+.5)==1&&(bits&64)!=0)discard;o=vec4(1);}`;
/* trees, lamps, people */
const VS_PROP=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aK;layout(location=3)in vec4 i0;/* x,z,scale,yaw */layout(location=4)in vec4 i1;/* colour, kind */uniform mat4 uVP;out vec3 vP,vN;flat out vec4 vB;out float vK;
void main(){float c=cos(i0.w),s=sin(i0.w);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);vec3 l=aP*i0.z;float kd=i1.w;if(kd<.5){float w=l.y*l.y*.0011;l.x+=w*(sin(uT*1.3+i0.x)+.4*sin(uT*3.1+i0.y));}if(kd>2.5){l.y+=.015*sin(uT*2.+i0.x*9.);}vP=R*l+vec3(i0.x,0.,i0.y);vN=R*aN;vB=i1;vK=aK;gl_Position=uVP*vec4(vP,1.);}`;
const FS_PROP=COMMON+'__GRID__'+SHADOW+`in vec3 vP,vN;flat in vec4 vB;in float vK;out vec4 o;void main(){vec3 N=normalize(gl_FrontFacing?vN:-vN),V=normalize(uEye-vP);int k=int(vK+.5),kd=int(vB.w+.5);vec3 alb=vB.rgb;float n=texture(uNz,vP.xz*.19+vP.y*.13).r;if(kd==0){alb*=k==4?vec3(.8,.45,.5):vec3(.5+1.*n);}else if(k==4)alb=vec3(.05,.05,.06);else if(k==6)alb=vec3(.42,.26,.18);else if(k==5)alb=vec3(.7,.68,.62);float ct=coat(vP,N)*(kd==3?.35:.8);alb=mix(alb,DUSTC,ct);
 float w=kd==0&&k!=4?.35:0.;float ndl=sat((dot(N,uSun)+w)/(1.+w)),sh=ndl>0.?shadow(vP,N):0.;vec3 c=alb*(amb(N,vP)+uSunC*ndl*sh*.32);o=pack(fogIt(c,vP));}`;
/* bits of concrete: each one's whole flight is worked out from the moment it broke off, so time can run either way */
const VS_CHUNK=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in vec4 i0;/* start, time */layout(location=4)in vec4 i1;/* speed, size */layout(location=5)in vec4 i2;/* landing height, seed, shade */uniform mat4 uVP;out vec3 vP,vN,vL;flat out vec2 vS;
void main(){float t=uClock-i0.w;if(t<0.){gl_Position=vec4(2.,2.,2.,0.);return;}float y0=i0.y,vy=i1.y,g=9.81,land=i2.x+i1.w*.5;float tl=(vy+sqrt(max(vy*vy+2.*g*max(y0-land,0.),0.)))/g;float tb=max(t-tl,0.);float tf=min(t,tl);float dr=(1.-exp(-tf*.35))/.35;vec3 p=vec3(i0.x+i1.x*dr,y0+vy*tf-.5*g*tf*tf,i0.z+i1.z*dr);float vi=min(sqrt(max(2.*g*(y0-land),0.)),16.)*.16,t2=2.*vi/g;float s=min(tb,t2);p.y+=max(vi*s-.5*g*s*s,0.);p.xz+=i1.xz*.22*(1.-exp(-tb*2.5));if(tb>0.)p.y=max(p.y,land);
 float a=(tf+min(tb,t2)*.7)*(3.+9.*fract(i2.y*7.3))+i2.y*40.;vec3 k=normalize(vec3(fract(i2.y*3.1)-.5,fract(i2.y*5.7)-.5,fract(i2.y*9.1)-.5)+1e-3);float c=cos(a),q=sin(a);vec3 l=aP*i1.w*vec3(1.,.5+.5*fract(i2.y*13.),.6+.6*fract(i2.y*17.));vec3 w=l*c+cross(k,l)*q+k*dot(k,l)*(1.-c);vN=aN*c+cross(k,aN)*q+k*dot(k,aN)*(1.-c);vP=p+w;vL=l;vS=i2.yz;gl_Position=uVP*vec4(vP,1.);}`;
const FS_CHUNK=COMMON+'__GRID__'+SHADOW+`in vec3 vP,vN,vL;flat in vec2 vS;out vec4 o;void main(){vec3 N=normalize(vN);float n=texture(uNz,vL.xy*.7+vL.z+vS.x).r;vec3 V=normalize(uEye-vP);vec3 alb=vS.y>2.5?vec3(.5,.6,.62):vS.y>1.5?vec3(.42,.19,.12):vS.y>.5?vec3(.55,.51,.45):vec3(.44,.41,.37);alb*=.6+.7*n;float ndl=sat(dot(N,uSun)),sh=ndl>0.?shadow(vP,N):0.;vec3 c=alb*(amb(N,vP)*.9+uSunC*ndl*sh*.32);if(vS.y>2.5){vec3 R=reflect(-V,N);c=skyL(vec3(R.x,abs(R.y),R.z))*.5+uSunC*pow(sat(dot(N,normalize(V+uSun))),60.)*3.;}o=pack(fogIt(c,vP));}`;
/* blasts */
const VS_FLASH=COMMON+`layout(location=0)in vec2 aP;layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 vU;flat out float vA;void main(){float t=uClock-i0.w;if(t<0.||t>.22){gl_Position=vec4(2.,2.,2.,0.);return;}float s=i1.x*(1.2+t*26.);vU=aP;vA=t;vec3 p=i0.xyz+(uR*aP.x+uU*aP.y)*s;gl_Position=uVP*vec4(p,1.);gl_Position.z-=.002*gl_Position.w;}`;
const FS_FLASH=COMMON+`in vec2 vU;flat in float vA;out vec4 o;void main(){float r=length(vU);float a=atan(vU.y,vU.x);float k=exp(-r*r*7.)*1.4+exp(-r*2.6)*.25*(.6+.4*sin(a*9.+vA*50.));k*=smoothstep(1.,.6,r)*exp(-vA*13.);o=vec4(vec3(1.,.62,.26)*k*2.2,0.);}`;
const VS_GROUND=COMMON+`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=vec3(aP.x*9000.,0.,aP.z*9000.);gl_Position=uVP*vec4(vP,1.);}`;
const FS_GROUND=COMMON+'__GRID__'+SHADOW+`in vec3 vP;out vec4 o;
float bx(float x,float w,float f){return smoothstep(w+f,w-f,abs(x));}float dash(float x,float w,float f){float d=abs(fract(x)-.5);return smoothstep(w*.5+f,w*.5-f,d);}
void main(){vec2 p=vP.xz;vec3 V=normalize(uEye-vP),N=vec3(0,1,0);float D=length(uEye-vP),far=smoothstep(700.,2500.,D),n=mix(texture(uNz,p*.011).r,.5,far),n2=mix(texture(uNz,p*.13).g,.5,far);float f=max(fwidth(p.x),fwidth(p.y))*.7;
 float ax=mod(p.x-52.+52.,104.)-52.,sz=mod(p.y-21.+41.,82.)-41.;/* roads: avenue at x=52, street at z=21 */
 bool sq=abs(p.x)<45.&&p.y>31.&&p.y<94.;float road=max(bx(ax,5.2,f),bx(sz,5.8,f)),cur=max(bx(ax,7.2,f),bx(sz,9.6,f));
 vec3 as=vec3(.066,.066,.070)*(.75+.5*n2)*(.8+.45*texture(uNz,p*.045).r);as=mix(as,as*.6,step(.7,h2(floor(p/vec2(5.4,3.1))))*step(.45,n)*.6);
 float mk=bx(sz,.09,max(f,.02))*step(9.5,abs(ax))*(1.-smoothstep(.3,1.2,f))+bx(ax,.09,max(f,.02))*step(10.,abs(sz))*(1.-smoothstep(.3,1.2,f));float cw=max(bx(sz,5.6,.01)*step(6.6,abs(ax))*step(abs(ax),9.2)*dash(sz/1.1,.5,f/1.1),bx(ax,5.,.01)*step(7.,abs(sz))*step(abs(sz),9.6)*dash(ax/1.1,.5,f/1.1));mk=max(mk,cw*(1.-.5*smoothstep(.3,1.5,f)));as=mix(as,vec3(.55,.54,.5),sat(mk)*(.45+.5*n2));
 vec2 gs=abs(fract(p/1.5)-.5);float jt=smoothstep(.485-f*.4,.5,max(gs.x,gs.y))*(1.-smoothstep(.2,.7,f));vec3 sw=vec3(.31,.30,.285)*(.8+.4*n2)*(1.-.35*jt);vec3 lot=vec3(.16,.15,.135)*(.65+.7*n2)*(.8+.4*n);if(abs(p.x)<45.&&p.y<12.&&p.y>-50.){lot=mix(vec3(.21,.185,.15),vec3(.13,.15,.07),smoothstep(.45,.62,n))*(.65+.7*n2);}
 vec3 alb=mix(mix(lot,sw,cur),as,road);
 if(sq){vec2 q=vec2(p.x,p.y-62.);float path=max(max(bx(q.x,4.,f),bx(q.y,3.,f)),max(bx(length(q)-14.,2.5,f),bx(p.y-31.,3.6,f)));vec3 gr=mix(vec3(.060,.105,.032),vec3(.12,.15,.05),n)*(.7+.6*n2);alb=mix(gr,vec3(.36,.33,.28)*(.8+.4*n2)*(1.-.3*jt),path);}
 float ct=coat(vP,N);alb=mix(alb,DUSTC*(.7+.5*n2)*(.85+.3*n),ct*.92);
 float sh=shadow(vP,N);vec3 A=amb(N,vP);vec3 c=alb*(A*.9+uSunC*max(uSun.y,0.)*sh*.32);vec3 R=reflect(-V,N);c+=skyL(R)*road*(1.-ct)*.2*pow(1.-sat(V.y),4.);c=fogIt(c,vP);vec2 hz=normalize(vP.xz-uEye.xz);c=mix(c,skyL(vec3(hz.x,.006,hz.y)),smoothstep(1500.,4200.,D));o=pack(c);}`;
const VS_CITY=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;uniform mat4 uVP;uniform vec4 uCut;
out vec3 vP,vN,vL;flat out vec3 vS,vCol;flat out vec2 vK;
void main(){/* a block standing between the camera and the site steps aside */vec2 e=uCut.xy,c=i0.xz;float L=length(e),t=dot(c,e)/max(L,1.);if(uCut.z>.5&&t>0.&&length(c-e/max(L,1.)*t)<32.+max(i1.x,i1.z)*.5&&t<L+30.+max(i1.x,i1.z)&&i0.y*2.>uCut.w*min(t/L,1.)*.7){gl_Position=vec4(2.,2.,2.,0.);return;}vec3 l=aP*i1.xyz;vP=l+i0.xyz;vN=aN;vL=l;vS=i1.xyz;vCol=i2.rgb;vK=vec2(i0.w,i1.w);gl_Position=uVP*vec4(vP,1.);}`;
const FS_CITY=COMMON+'__GRID__'+SHADOW+`in vec3 vP,vN,vL;flat in vec3 vS,vCol;flat in vec2 vK;out vec4 o;uniform float uTod,uCheap;
float pul(float x,float w,float f){f=max(f,1e-3);float a=x-f*.5,b=x+f*.5,s=(1.-w)*.5;return clamp(((floor(b)*w+clamp(fract(b)-s,0.,w))-(floor(a)*w+clamp(fract(a)-s,0.,w)))/f,0.,1.);}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);int st=int(vK.x+.5);float sd=vK.y;vec3 alb=vCol;vec3 em=vec3(0);float win=0.,ro=.85;vec3 glass=vec3(0);
 float sh=dot(N,uSun)>0.?(uCheap>.5?1.:shadow(vP,N)):0.;float ndl=sat(dot(N,uSun));
 if(abs(N.y)<.5&&st<6){float u=abs(N.x)>.5?vL.z:vL.x,wd=abs(N.x)>.5?vS.z:vS.x;float v=vP.y;
  vec2 cs=st==0?vec2(2.9,3.5):st==1?vec2(3.4,3.9):st==2?vec2(1.6,4.1):st==3?vec2(3.0,3.8):st==4?vec2(4.2,3.1):vec2(1.5,3.9);
  vec2 ws=st==0?vec2(.44,.54):st==1?vec2(.52,.66):st==2?vec2(.93,.70):st==3?vec2(.97,.46):st==4?vec2(.62,.60):vec2(.60,.88);
  float n=max(1.,floor((wd-1.)/cs.x+.5));cs.x=(wd-1.)/n;vec2 c=vec2((u+wd*.5-.5)/cs.x,(v-.6)/cs.y);vec2 f=fwidth(c);vec2 id=floor(c);
  float edge=step(.5,u+wd*.5)*step(u+wd*.5,wd-.5);float shop=1.-step(1.,c.y);
  win=pul(c.x,ws.x,f.x)*pul(c.y,ws.y,f.y)*edge*step(c.y*cs.y+.6,vS.y+vP.y-vL.y-1.4);if(shop>.5){win=pul(c.x*.5,.86,f.x*.5)*step(.12,fract(c.y))*step(fract(c.y),.8)*edge;}
  float mass=texture(uNz,vP.xy*.02+vP.zy*.017+sd).r;alb*=.82+.36*mass;
  if(st==0)alb*=1.-.10*pul(v/.6,.4,fwidth(v/.6));
  if(st==1)alb*=.86+.14*pul(c.x-.5,.45,f.x);if(st==4)alb*=1.-.35*pul(c.y-.45,.12,f.y);
  alb*=mix(.62,1.,smoothstep(0.,22.,vP.y));
  vec3 R=reflect(-V,N);float F=.06+.94*pow(1.-sat(dot(N,V)),5.);float g=(st==2||st==5)?max(F,.34):max(F,.13);
  float hz=smoothstep(.02,.26,R.y+(texture(uNz,vec2(atan(R.z,R.x)*2.3,.5)).r-.5)*.34-max(0.,60.-vP.y)*.004);
  vec3 rr=mix(mix(uAmbH,uAmbD,.5)*.55+uSunC*.035*sat(dot(R*vec3(1,0,1),-uSun)+.4),skyL(normalize(vec3(R.x,max(R.y,.03),R.z))),hz);
  glass=rr*g*(st==2?mix(vec3(.75,.95,1.),vec3(1.05,.92,.75),step(.7,sd)):vec3(.9))+vec3(.02,.022,.025)*(uAmbU+uAmbH);
  vec3 H=normalize(V+uSun);glass+=uSunC*sh*min(pow(sat(dot(N,H)),420.)*9.,14.)*g;
  float fr=st==4?.42:st==0?.36:.30;fr*=mix(1.,.55,smoothstep(23.,27.,uTod<12.?uTod+24.:uTod));float fb=h2(id*vec2(1.,3.1)+sd*97.),floorOn=h1(id.y*1.7+sd*53.);if(st==2||st==3||st==5)fb=mix(fb,floorOn,.55);
  float on=step(fb,fr);float far=smoothstep(.45,1.1,max(f.x,f.y));on=mix(on,fr*.85,far);vec3 lc=mix(vec3(1.,.58,.25),vec3(1.,.80,.56),h2(id+sd));lc=mix(lc,vec3(.80,.90,1.),step(.86,h1(sd*9.+id.y*.0)));
  float br=.35+1.1*h2(id.yx+sd*3.);em=lc*on*br*uNight*(st==2||st==5?.60:.85);if(shop>.5)em=mix(lc,vec3(h1(sd*3.),h1(sd*5.),h1(sd*7.)),.35)*1.5*uNight*(.4+h2(vec2(floor(c.x*.5),sd)));
  float curt=h2(id+sd*7.);glass=mix(glass,vCol*.6*(uAmbH+uSunC*ndl*sh*.25),step(.62,curt)*(st==0||st==4?.5:.12)*(1.-far));
 }else if(N.y>.5){float n=texture(uNz,vP.xz*.035+sd).r;alb=mix(mix(vec3(.16,.155,.15),vec3(.40,.39,.37),step(.45,h1(sd*19.))),vec3(.13,.17,.07),step(.9,h1(sd*23.)))*(.6+.8*n);vec2 e=vS.xz*.5-abs(vL.xz);alb=mix(alb,vCol*.9,step(min(e.x,e.y),.6));}
 else if(st==7){alb=vCol*(.8+.3*pul(atan(vL.z,vL.x)*6.,.8,.2));}
 vec3 A=amb(N,vP);float ao=mix(.5,1.,smoothstep(0.,40.,vP.y))*.35+.65;
 vec3 c=alb*(A*ao+uSunC*ndl*sh*.32);c=mix(c,glass,win)+em*win;
 if(st==8){c=vCol*(.3+6.*step(.5,fract(uT*.5+sd))*uNight);}
 c=mix(c,DUSTC*(A+uSunC*ndl*sh*.32),coat(vP,N)*.6);o=pack(fogIt(c,vP));}`;
const FS_CDEPTH=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1);}`;
/* air: a little haze with shafts of light, and the dust */
const FS_VOL=COMMON+'__GRID__'+SHADOW+`in vec2 vU;out vec4 o;uniform sampler2D uD,uDn;uniform sampler3D uN3;uniform mat4 uIVP;uniform float uFr;uniform int uSteps;
float dens(vec3 p,out float raw){vec3 g=w2g(p);raw=vol(uDn,g).r;if(raw<.004)return 0.;float w=uClock*.5;
 vec3 q=p*.050+vec3(0.,-w*.085,0.);vec4 a=textureLod(uN3,q,0.);vec4 b=textureLod(uN3,p*.017+vec3(.3,-w*.02,.1)+(a.xyz-.5)*.06,0.);float n=a.r*.62+textureLod(uN3,p*.151+vec3(0.,-w*.19,0.)+(a.yzw-.5)*.10,0.).g*.38;n=mix(n,b.r,.35);
 float e=raw/(raw+.22);float d=smoothstep(n*.92-.10,n*.92+.42,e);return raw*d*1.35;}
void main(){float z=texture(uD,vU).r;vec4 a=uIVP*vec4(vU*2.-1.,z*2.-1.,1.);vec3 e=a.xyz/a.w-uEye;float L=length(e);vec3 d=e/max(L,1e-3);L=min(L,1200.);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFr*.61803);float g=dot(d,uSun),gp=max(g,0.);
 vec3 s=vec3(0);float T=1.;
 /* haze */
 float ph=.10+.75*pow(gp,8.)+.2*pow(gp,2.);
 /* dust box */
 vec3 lo=g2w(vec3(1.,0.,1.)),hi=g2w(GN-vec3(1.));vec3 iv=1./(d+vec3(equal(d,vec3(0)))*1e-6);vec3 t0=(lo-uEye)*iv,t1=(hi-uEye)*iv;vec3 mn=min(t0,t1),mx=max(t0,t1);float A=max(max(mn.x,mn.y),max(mn.z,0.)),B=min(min(mx.x,mx.y),min(mx.z,L));
 if(uDustOn>.5&&B>A){int n=uSteps;float st=max((B-A)/float(n),.9);float t=A+st*j;/* two lobes: forward glow at the edges, soft light elsewhere */float hg=mix(.30/pow(max(1.36-1.2*g,.02),1.5)*.35,.5,.45);
  for(int i=0;i<200;i++){if(t>B||T<.015||i>=n+40)break;vec3 p=uEye+d*t;float raw;float dn=dens(p,raw);if(dn>.002){vec3 q=w2g(p);float lt=vol(uLt,q).r;float k=dn*.62;float tr=exp(-k*st);
    float pow_=1.-exp(-dn*9.);vec3 li=uSunC*lt*hg*.92*mix(.55,1.,pow_)+uSunC*.030*sqrt(lt+.02);float up=vol(uLt,q+vec3(0.,3.5,0.)).g;li+=(uAmbU*.42*(.18+.82*up)+uAmbH*.34*(.25+.75*up));vec3 al=mix(vec3(.80,.735,.645),vec3(.70,.62,.52),sat(raw*.5));s+=T*(1.-tr)*li*al;T*=tr;}
    float sk=raw<.004?1.7:1.;t+=st*sk;}}
 vec3 hz=vec3(0);{int n=10;float od=uFogD*.55;float TT=1.;for(int i=0;i<n;i++){float u0=float(i)/float(n),u1=float(i+1)/float(n);float s0=L*u0*u0,s1=L*u1*u1;float t=mix(s0,s1,j),dt=s1-s0;vec3 p=uEye+d*t;if(p.y<0.)break;float dn=od*exp(-p.y/120.);float tr=exp(-dn*dt);hz+=TT*(1.-tr)*uSunC*shadow(p,vec3(0.))*ph*.42;TT*=tr;}}
 o=vec4(s+hz*max(T,.0),T);}`;
const VS_FULL=`#version 300 es
layout(location=0)in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,1.,1.);}`;
const FS_ATMO=COMMON+`in vec2 vU;out vec4 o;
float ray(vec3 p,vec3 d,float r){float b=dot(p,d),c=dot(p,p)-r*r,h=b*b-c;return h<0.?-1.:-b+sqrt(h);}
bool hitG(vec3 p,vec3 d){float b=dot(p,d),c=dot(p,p)-6360e3*6360e3,h=b*b-c;return h>0.&&-b-sqrt(h)>0.;}
vec3 dens(float h){return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25000.)/15000.));}
const vec3 bR=vec3(5.8,13.5,33.1)*1e-6,bO=vec3(.65,1.881,.085)*1e-6;const float bM=5e-6;
void main(){float a=(vU.x-.5)*2.*PI,v=vU.y*2.-1.;float y=sign(v)*v*v;vec3 d=vec3(cos(a)*sqrt(max(1.-y*y,0.)),max(y,.0005),sin(a)*sqrt(max(1.-y*y,0.)));d=normalize(d);vec3 p=vec3(0,6360200.,0);float L=min(ray(p,d,6420e3),400e3);vec3 od=vec3(0),s=vec3(0),sm=vec3(0),ms=vec3(0);float pt=0.;
 for(int i=0;i<24;i++){float t1=L*pow(float(i+1)/24.,2.),dt=t1-pt;vec3 q=p+d*(pt+dt*.5);pt=t1;float h=length(q)-6360e3;vec3 dn=dens(h);od+=dn*dt;vec3 T0=exp(-(bR*od.x+bM*1.1*od.y+bO*od.z));if(!hitG(q,uSun)){float l=ray(q,uSun,6420e3);vec3 o2=vec3(0);for(int j=0;j<6;j++)o2+=dens(length(q+uSun*l*(float(j)+.5)/6.)-6360e3)*l/6.;vec3 T=T0*exp(-(bR*o2.x+bM*1.1*o2.y+bO*o2.z));s+=T*dn.x*dt;sm+=T*dn.y*dt;}
  ms+=T0*dn.x*dt*exp(-max(0.,-uSun.y)*13.)*(1.+2.2*smoothstep(.08,-.06,uSun.y))*smoothstep(-.32,.22,uSun.y);}
 float m=dot(d,uSun),g=.77;float pr=3./(16.*PI)*(1.+m*m),pm=3./(8.*PI)*(1.-g*g)*(1.+m*m)/((2.+g*g)*pow(max(1.+g*g-2.*g*m,1e-3),1.5));vec3 c=20.*(s*bR*pr+sm*bM*pm)+ms*bR*vec3(.55,.62,.70);
 {vec2 sh=normalize(uSun.xz+1e-5),dh=normalize(d.xz+1e-5);float k=smoothstep(-.17,-.04,uSun.y)*smoothstep(.10,-.02,uSun.y),q=.5+.5*dot(sh,dh);c+=k*(vec3(.62,.215,.055)*pow(1.-sat(y),16.)*q*q*.55+vec3(.34,.10,.13)*pow(1.-sat(y),6.)*q*.20);}
 c+=uNight*(vec3(.0050,.0092,.0235)+vec3(.020,.0145,.0135)*pow(1.-sat(y),10.));if(v<0.)c*=mix(1.,.5,sat(-v*3.));o=vec4(max(c,0.),1.);}`;
const FS_SKY=COMMON+`in vec2 vU;out vec4 o;uniform mat4 uIVP;uniform float uCloud;
void main(){vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);vec3 c=skyL(vec3(d.x,max(d.y,.006),d.z));if(d.y>-.02){float y=max(d.y,.0);
  vec2 q=d.xz/(y+.13);float w=nzs(q*.031+uT*.00035).r*.55+nzs(q*.083-uT*.0005).g*.3+nzs(q*.21).r*.15;float cl=smoothstep(.50-.06*uCloud,.70,w)*smoothstep(.0,.16,d.y);
  float w2=nzs((q+uSun.xz*.35)*.031+uT*.00035).r*.55+nzs((q+uSun.xz*.35)*.083-uT*.0005).g*.3+.075;float lit=sat(.62+(w-w2)*5.);float g=max(dot(d,uSun),0.);vec3 cc=uSunC*(.05+.10*lit+.30*pow(g,14.))+uAmbU*(.30+.35*lit)+vec3(.0115,.0105,.0125)*uGlowC;c=mix(c,cc,cl*.72);
  vec2 cq=q*vec2(.012,.05);float ci=smoothstep(.52,.8,nzs(cq+.37).r)*smoothstep(.05,.4,d.y);c+=uSunC*ci*.035;
  float s=dot(d,uSun);c+=uSunC*(1.-cl*.85)*(smoothstep(.99990,.99996,s)*30.*step(0.,uSun.y+.02));
  vec3 sd=d*210.;vec3 i=floor(sd);float r=h2(i.xy+i.z*17.1);c+=vec3(.8,.88,1.)*step(.9972,r)*smoothstep(.42,.05,length(fract(sd)-.5))*uNight*(1.-cl)*.35*smoothstep(.08,.45,d.y);}
 c+=vec3(.0155,.0105,.0085)*uGlowC*pow(1.-sat(d.y),16.);o=pack(c);}`;
const FS_AO=COMMON+`in vec2 vU;out vec4 o;uniform sampler2D uD;uniform mat4 uIP;uniform vec2 uPx;uniform float uPr;
ivec2 mx;vec3 vp(ivec2 q){q=clamp(q,ivec2(0),mx);float z=texelFetch(uD,q,0).r;vec4 a=uIP*vec4((vec2(q)+.5)*uPx*2.-1.,z*2.-1.,1.);return a.xyz/a.w;}
void main(){mx=textureSize(uD,0)-1;ivec2 c=clamp(ivec2(gl_FragCoord.xy)*2,ivec2(1),mx-1);vec3 p=vp(c);float D=-p.z;if(D>1500.){o=vec4(1);return;}vec3 r=vp(c+ivec2(1,0)),l=vp(c-ivec2(1,0)),u=vp(c+ivec2(0,1)),b=vp(c-ivec2(0,1));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(b.z-p.z)?u-p:p-b;vec3 n=normalize(cross(dx,dy));
 float R=clamp(D*.035,.6,9.);float a=6.283*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));float oc=0.;float sr=min(R/D*uPr,.12)/uPx.x;
 for(int i=0;i<10;i++){float k=(float(i)+.5)/10.;float an=a+float(i)*2.399;vec3 q=vp(c+ivec2(floor(vec2(cos(an),sin(an))*sr*k+.5)))-p;float d=length(q);oc+=max(0.,dot(n,q)/max(d,1e-3)-.08)*smoothstep(R*1.6,R*.3,d);}
 o=vec4(clamp(1.-oc*.17,0.,1.));}`;
const FS_DOWN=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uFirst;
vec3 g(vec2 u){vec3 c=texture(uA,u).rgb;if(uFirst>.5){c=c/max(1.-max(c.r,max(c.g,c.b)),.0011);float m=max(c.r,max(c.g,c.b));c=min(c,vec3(60.));c/=1.+m*.03;}return c;}
void main(){vec3 c=g(vU)*.25;c+=(g(vU+uPx*vec2(1,1))+g(vU+uPx*vec2(-1,1))+g(vU+uPx*vec2(1,-1))+g(vU+uPx*vec2(-1,-1)))*.125;c+=(g(vU+uPx*vec2(2,0))+g(vU+uPx*vec2(-2,0))+g(vU+uPx*vec2(0,2))+g(vU+uPx*vec2(0,-2)))*.0625;o=vec4(c,1);}`;
const FS_UP=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;void main(){vec3 c=texture(uA,vU).rgb*.25;c+=(texture(uA,vU+uPx*vec2(1,0)).rgb+texture(uA,vU-uPx*vec2(1,0)).rgb+texture(uA,vU+uPx*vec2(0,1)).rgb+texture(uA,vU-uPx*vec2(0,1)).rgb)*.125;c+=(texture(uA,vU+uPx).rgb+texture(uA,vU-uPx).rgb+texture(uA,vU+uPx*vec2(1,-1)).rgb+texture(uA,vU+uPx*vec2(-1,1)).rgb)*.0625;o=vec4(c,1);}`;
const FS_FINAL=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uB,uAO,uVl,uD;uniform vec2 uPx,uHp;uniform float uEx,uBl,uT,uNight,uUseV,uShk;
vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0011);}
vec3 aces(vec3 x){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
void main(){vec3 c=un(texture(uA,vU).rgb);vec4 v=vec4(0,0,0,1);float ao=0.;
 for(int i=0;i<4;i++)ao+=texture(uAO,vU+(vec2(i&1,i>>1)*2.-1.)*uHp*.5).r*.25;
 /* the fog is drawn at half size with a dither that repeats every 3 pixels: average 5x5, but not across the edge of a building */
 if(uUseV>.5){float z0=1./max(1.-texture(uD,vU).r,1e-6),w=0.;v=vec4(0);for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 q=vU+vec2(x,y)*uHp;float z=1./max(1.-texture(uD,q).r,1e-6),k=(3.-abs(float(x)))*(3.-abs(float(y)))/(.02+min(abs(z-z0)/min(z,z0),4.));v+=texture(uVl,q)*k;w+=k;}v/=w;}
 float lu=dot(c,vec3(.3,.6,.1))*uEx;ao=mix(ao,1.,smoothstep(.9,2.6,lu));c*=ao;c=c*v.a+v.rgb;c+=(texture(uB,vU).rgb-c*0.)*uBl;c*=uEx;
 vec2 p=vU-.5;c*=1.-dot(p,p)*.55;c=aces(c*1.25);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.10);c+=(fract(sin(dot(gl_FragCoord.xy+uT*13.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;o=vec4(clamp(c,0.,1.),1);}`;

/* ---------- the dust as moving air: every slice of the block is worked out at once */
const VS_SPLAT=COMMON+'__GRID__'+POSE+`uniform float uRate,uWhat;uniform int uN;layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;flat out vec4 vV;flat out vec2 vC;
void main(){int inst=gl_VertexID;vec3 p,v;float w;float dy=0.;
 if(uWhat<.5){int id=inst/2;dy=float(inst&1);ivec2 t=ivec2((id&127)*2,id>>7);ivec4 a=texelFetch(uPose,t,0),c=texelFetch(uPose,t+ivec2(256,0),0),b=texelFetch(uPose,t+ivec2(1,0),0);p=mix(vec3(a.xyz),vec3(c.xyz),uF)/200.;v=vec3(c.xyz-a.xyz)/200.*30.;float s=length(v);if((b.w&128)!=0||s<.6||s>60.){gl_Position=vec4(2.,2.,2.,1.);return;}w=1.;}
 else{p=i0.xyz;v=i1.xyz;w=i1.w;dy=float(gl_VertexID);if(uClock<i0.w||uClock-uRate>=i0.w){gl_Position=vec4(2.,2.,2.,1.);return;}}
 vec3 g=w2g(p);float y=clamp(floor(g.y-.5)+dy,0.,GN.y-1.);float wy=1.-abs(g.y-.5-y);if(any(lessThan(g.xz,vec2(2.)))||any(greaterThan(g.xz,GN.xz-2.))||wy<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec2 tl=vec2(mod(y,GT.x),floor(y/GT.x));vec2 px=tl*GN.xz+g.xz;vC=px;vV=vec4(v,1.)*w*wy;gl_Position=vec4(px/(GN.xz*GT)*2.-1.,0.,1.);gl_PointSize=4.;}`;
const FS_SPLAT=`#version 300 es
precision highp float;flat in vec4 vV;flat in vec2 vC;out vec4 o;void main(){vec2 d=abs(gl_FragCoord.xy-vC);float k=max(0.,1.-d.x*.6)*max(0.,1.-d.y*.6);o=vV*k;}`;
const SIMH=COMMON+'__GRID__'+`in vec2 vU;out vec4 o;uniform sampler2D uV,uPr,uDn,uSrc,uSol,uDiv,uDs;uniform float uDt,uN0;
vec3 cell(){vec2 p=gl_FragCoord.xy;vec2 t=floor(p/GN.xz);return vec3(p.x-t.x*GN.x,t.y*GT.x+t.x+.5,p.y-t.y*GN.z);}
ivec2 at(ivec3 c){c=clamp(c,ivec3(0),ivec3(GN)-1);return ivec2(c.x+(c.y%int(GT.x))*int(GN.x),c.z+(c.y/int(GT.x))*int(GN.z));}
`;
const FS_ADVV=SIMH+`void main(){vec3 g=cell();ivec3 c=ivec3(g);float sol=texelFetch(uSol,at(c),0).r;if(sol>.5){o=vec4(0);return;}vec3 v=texelFetch(uV,at(c),0).xyz;vec3 b=g-v*uDt/GC;vec3 u=vol(uV,b).xyz;float d=texelFetch(uDn,at(c),0).r;
 /* dusty air is heavier than clean air: it sinks and runs along the ground */
 u.y+=min(d,2.)*uDt*1.3*smoothstep(38.,6.,g.y*GC);
 vec4 s=texelFetch(uSrc,at(c),0);if(s.w>0.){vec3 t=s.xyz/s.w;float k=1.-exp(-min(s.w,4.)*uDt*5.5);u=mix(u,t*.8,k);}
 vec4 e=texelFetch(uDs,at(c),0);if(e.w>0.){u+=e.xyz*.5;}
 /* swirl the grid is too coarse to hold on to */
 ivec3 X=ivec3(1,0,0),Y=ivec3(0,1,0),Z=ivec3(0,0,1);
 #define VV(q) texelFetch(uV,at(q),0).xyz
 vec3 xa=VV(c+X),xb=VV(c-X),ya=VV(c+Y),yb=VV(c-Y),za=VV(c+Z),zb=VV(c-Z);vec3 w=.5*vec3(ya.z-yb.z-za.y+zb.y,za.x-zb.x-xa.z+xb.z,xa.y-xb.y-ya.x+yb.x);float wl=length(w);if(wl>.02&&d>.01){vec3 h=vec3(h2(vec2(c.xz)+float(c.y)*3.1),h2(vec2(c.zy)+7.),h2(vec2(c.yx)+13.))-.5;u+=cross(normalize(h+vec3(0,.2,0)),w)*uDt*.95;}
 u*=exp(-uDt*(.10+.25*step(g.y,1.)));u=clamp(u,vec3(-45.),vec3(45.));if(c.y==0)u.y=max(u.y,0.);if(c.x<2||c.z<2||c.x>int(GN.x)-3||c.z>int(GN.z)-3)u*=.8;o=vec4(u,1.);}`;
const FS_DIV=SIMH+`void main(){ivec3 c=ivec3(cell());ivec3 X=ivec3(1,0,0),Y=ivec3(0,1,0),Z=ivec3(0,0,1);
 #define SO(q) texelFetch(uSol,at(q),0).r
 float a=texelFetch(uV,at(c+X),0).x*(1.-SO(c+X)),b=texelFetch(uV,at(c-X),0).x*(1.-SO(c-X)),y1=texelFetch(uV,at(c+Y),0).y,y0=c.y==0?0.:texelFetch(uV,at(c-Y),0).y*(1.-SO(c-Y)),e=texelFetch(uV,at(c+Z),0).z*(1.-SO(c+Z)),f=texelFetch(uV,at(c-Z),0).z*(1.-SO(c-Z));o=vec4(.5*(a-b+y1-y0+e-f)-texelFetch(uDs,at(c),0).w*.35,0,0,1);}`;
const FS_JAC=SIMH+`void main(){ivec3 c=ivec3(cell());ivec3 X=ivec3(1,0,0),Y=ivec3(0,1,0),Z=ivec3(0,0,1);float m=texelFetch(uPr,at(c),0).r;
 #define PP(q) (texelFetch(uSol,at(q),0).r>.5?m:texelFetch(uPr,at(q),0).r)
 float s=PP(c+X)+PP(c-X)+(c.y==int(GN.y)-1?0.:PP(c+Y))+(c.y==0?m:PP(c-Y))+PP(c+Z)+PP(c-Z);o=vec4((s-texelFetch(uDiv,at(c),0).r)/6.,0,0,1);if(c.x==0||c.z==0||c.x==int(GN.x)-1||c.z==int(GN.z)-1)o=vec4(0);}`;
const FS_PROJ=SIMH+`void main(){ivec3 c=ivec3(cell());if(texelFetch(uSol,at(c),0).r>.5){o=vec4(0);return;}ivec3 X=ivec3(1,0,0),Y=ivec3(0,1,0),Z=ivec3(0,0,1);float m=texelFetch(uPr,at(c),0).r;vec3 v=texelFetch(uV,at(c),0).xyz;v-=.5*vec3(PP(c+X)-PP(c-X),PP(c+Y)-(c.y==0?m:PP(c-Y)),PP(c+Z)-PP(c-Z));if(SO(c+X)>.5)v.x=min(v.x,0.);if(SO(c-X)>.5)v.x=max(v.x,0.);if(SO(c+Z)>.5)v.z=min(v.z,0.);if(SO(c-Z)>.5)v.z=max(v.z,0.);o=vec4(v,1.);}`.replace('void main',`
 #define PP(q) (texelFetch(uSol,at(q),0).r>.5?m:texelFetch(uPr,at(q),0).r)
 #define SO(q) texelFetch(uSol,at(q),0).r
void main`);
const FS_ADVD=SIMH+`void main(){vec3 g=cell();ivec3 c=ivec3(g);if(texelFetch(uSol,at(c),0).r>.5){o=vec4(0);return;}vec3 v=texelFetch(uV,at(c),0).xyz;v.y-=.28;/* it settles, slowly */vec3 v2=vol(uV,g-v*uDt*.5/GC).xyz;v2.y-=.28;float d=vol(uDn,g-v2*uDt/GC).r;d*=exp(-uDt*(.012+.05*smoothstep(4.,0.,g.y)*step(1e3,0.)));d+=texelFetch(uDs,at(c),0).w;if(c.x<2||c.z<2||c.x>int(GN.x)-3||c.z>int(GN.z)-3||c.y>int(GN.y)-3)d*=.9;o=vec4(min(d,5.),0,0,1);}`;
/* how much sun and how much sky gets through to each cell */
const FS_LIGHT=SIMH+`void main(){vec3 g=cell();float od=0.,s=1.1;vec3 q=g;vec3 st=uSun/GC*2.;float k=1.;for(int i=0;i<11;i++){q+=uSun*s;if(q.y>GN.y)break;od+=vol(uDn,q).r*s*GC;s*=1.22;}float up=0.;s=1.2;q=g;for(int i=0;i<6;i++){q.y+=s;if(q.y>GN.y)break;up+=vol(uDn,q).r*s*GC;s*=1.5;}o=vec4(exp(-od*.23),exp(-up*.10),0,1);}`;
const FS_COPY=SIMH+`uniform sampler2DArray uSnap;uniform float uMode,uA0,uMix;void main(){ivec2 q=ivec2(gl_FragCoord.xy);if(uMode<.5){o=vec4(sqrt(texelFetch(uDn,q,0).r/5.));return;}float a=texelFetch(uSnap,ivec3(q,int(uA0)),0).r,b=texelFetch(uSnap,ivec3(q,int(uA0)+1),0).r;a*=a*5.;b*=b*5.;o=vec4(mix(a,b,uMix),0,0,1);}`;
