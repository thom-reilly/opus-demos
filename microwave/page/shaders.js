'use strict';
/* All drawing happens in these small programs. Lengths are in cm; the popping kernel's own box is in mm. */
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DShadow;
#define sat(x) clamp(x,0.,1.)
`;
const VS_FULL=HEAD+`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,1,1);}`;
/* ---------- the oven itself, and the light in it ---------- */
const PLATE=2.5,ROOM=`
uniform vec3 uEye,uLamp;uniform float uOn,uTurn,uDim,uAmb;uniform sampler3D uNz;uniform sampler2DShadow uSh;uniform mat4 uShM;
const vec3 LP=vec3(-15.2,15.6,-6.);const float PL=2.5;const vec3 LC=vec3(1.,.80,.56);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 nz(vec3 p){return textureLod(uNz,p,0.);}
float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
/* light that falls on a point from the bulb */
vec3 lampAt(vec3 p,vec3 n,float wrap){vec3 d=LP-p;float r2=dot(d,d);d*=inversesqrt(r2);return LC*uLamp*uOn*sat((dot(n,d)+wrap)/(1.+wrap))*330./(r2+14.);}
float shadow(vec3 p){vec4 q=uShM*vec4(p,1);vec3 s=q.xyz/q.w*.5+.5;if(q.w<0.||any(greaterThan(abs(s.xy-.5),vec2(.499))))return 1.;float o=0.;for(int i=0;i<8;i++){float a=float(i)*2.4+h21(gl_FragCoord.xy)*6.28,r=sqrt((float(i)+.5)/8.)*.0032;o+=texture(uSh,vec3(s.xy+r*vec2(cos(a),sin(a)),s.z-.0012));}return o/8.;}
/* what the wall looks like where a ray lands */
vec3 wall(vec3 p,vec3 n,bool fine){
  vec3 a=vec3(17,10.5,17)-abs(p-vec3(0,10.5,0));vec3 e=mix(a,vec3(99),abs(n));float c=(1.-.5*exp(-e.x/1.6))*(1.-.5*exp(-e.y/1.6))*(1.-.5*exp(-e.z/1.6));
  vec3 alb=vec3(.070,.086,.112);vec3 em=vec3(0);vec2 u=abs(n.x)>.5?p.zy:abs(n.y)>.5?p.xz:p.xy;
  if(fine){float s=nz(vec3(u*.61,.3)).x*.6+nz(vec3(u*1.7,.7)).y*.5;alb=mix(alb,vec3(.62,.66,.70),smoothstep(.79,.84,s)*.7);alb*=.86+.3*nz(vec3(u*.05,.1)).z;}
  if(n.x<-.5){float d=rbox(p.zy-vec2(-3.75,16.75),vec2(4.9,2.9),.5);if(d<0.){alb=vec3(.42,.37,.30)*(.85+.3*nz(vec3(u*vec2(.5,.04),.2)).x);alb*=smoothstep(0.,.10,-d)*.7+.3;vec2 r=abs(p.zy-vec2(-3.75,16.75))-vec2(4.4,2.4);alb*=.35+.65*smoothstep(.16,.22,length(r));}else c*=.6+.4*smoothstep(0.,.5,d);}
  if(n.x>.5){vec2 q=p.zy-vec2(-6,15.4);float g=length(q);if(g<3.1){vec2 k=mod(q,.72)-.36;vec2 id=floor(q/.72);float ho=length((id+.5)*.72)<2.8?smoothstep(.27,.21,length(k)):0.;alb*=1.-ho;em=LC*ho*uOn*uLamp.x*(2.5+30.*exp(-g*g*.35));}em+=LC*uOn*uLamp.x*.05*exp(-g*.35);}
  if(n.y>.5){float r=length(p.xz);c*=.55+.45*smoothstep(12.5,16.,r);alb*=.8+.2*smoothstep(.04,.12,abs(r-9.));}
  if(n.z>.5){float d=abs(rbox(p.xy-vec2(0,10.5),vec2(13.,7.4),2.));c*=.72+.28*smoothstep(0.,.35,d);}
  vec3 E=lampAt(p,n,.15)*c+(vec3(.42,.39,.34)*uAmb*uLamp*uOn+vec3(.10,.12,.15)*uDim)*c;return alb*E+em;}
float boxOut(vec3 p,vec3 d,out vec3 n){vec3 m=1./d,k=abs(m)*vec3(17,10.5,17),q=-(p-vec3(0,10.5,0))*m+k;float t=min(q.x,min(q.y,q.z));n=-sign(d)*vec3(q.x<=t,q.y<=t,q.z<=t);return t;}
/* what a mirror at p sees in direction d */
vec3 env(vec3 p,vec3 d,float rough){vec3 n;p=clamp(p,vec3(-16.9,.1,-16.9),vec3(16.9,20.9,16.9));float t=boxOut(p,d,n);vec3 q=p+d*t,c;if(q.z>16.9)c=vec3(.10,.11,.13)*uDim+vec3(.02,.018,.015)*uOn;else c=wall(q,n,false);vec3 l=normalize(LP-p);float s=max(dot(l,d),0.);c+=LC*uLamp*uOn*mix(60.*pow(s,1500.),2.2*pow(s,50.),rough);return c;}
float fres(float c){return .04+.96*pow(1.-sat(c),5.);}
`;
const FS_ROOM=HEAD+ROOM+`in vec2 v;layout(location=0)out vec4 o;uniform mat4 uIVP,uVP;uniform sampler2D uMir,uHot;uniform vec2 uRes;uniform float uHeat,uMirOn,uDoor;
uniform sampler3D uV;uniform vec3 uBc,uBo;uniform mat3 uBq;uniform float uBs,uHero,uBand;
/* the shadow the bursting kernel throws on the glass */
float heroShade(vec3 p){if(uHero<.5)return 1.;vec3 l=normalize(LP-p)*uBq,q=(p-uBc)*uBq*10.-uBo;float j=h21(gl_FragCoord.xy+.5),o=0.;for(int i=0;i<14;i++){vec3 s=(q+l*(float(i)+j)*.75)/uBs;if(all(greaterThan(s,vec3(0)))&&all(lessThan(s,vec3(1))))o+=smoothstep(.35,.6,textureLod(uV,s,0.).x);}float u=0.;for(int i=1;i<5;i++){vec3 s=(q+vec3(0,1,0)*uBq*float(i)*.9)/uBs;if(all(greaterThan(s,vec3(0)))&&all(lessThan(s,vec3(1))))u+=sat(1.4*textureLod(uV,s,0.).x-.2)/float(i);}return exp(-o*1.1)*.92+.08-min(.0,u)+0.*u;}
float heroAO(vec3 p){if(uHero<.5)return 1.;vec3 q=(p-uBc)*uBq*10.-uBo;float u=0.;for(int i=1;i<6;i++){vec3 s=(q+vec3(0,1,0)*uBq*float(i)*.6)/uBs;if(all(greaterThan(s,vec3(0)))&&all(lessThan(s,vec3(1))))u+=max(0.,textureLod(uV,s,0.).x*1.7-.55)/float(i);}return exp(-u*1.6);}
vec3 thermal(float t){return mix(mix(mix(vec3(.02,.0,.10),vec3(.35,.02,.42),sat(t*4.)),vec3(.95,.22,.08),sat(t*4.-1.)),mix(vec3(1.,.72,.08),vec3(1.,1.,.85),sat(t*4.-3.)),sat(t*4.-2.));}
void main(){vec4 f=uIVP*vec4(v*2.-1.,1,1);vec3 rd=normalize(f.xyz/f.w-uEye),ro=uEye,hit;vec3 c;
  bool in_=true;if(ro.z>17.){float t=(17.-ro.z)/rd.z;vec3 p=ro+rd*t;float d=rbox(p.xy-vec2(0,10.5),vec2(16.7,10.2),1.6);if(rd.z>=0.||d>0.){in_=false;hit=p;float w=nz(vec3(p.xy*vec2(.004,.10),.5)).x;c=vec3(.012,.012,.014)+vec3(.30,.28,.25)*uOn*uLamp*exp(-max(d,0.)*3.2)*.25;c+=vec3(.012)*smoothstep(.12,.0,abs(d-.35));if(rd.z>=0.)c=vec3(.01);}else ro=p+rd*.001;}
  if(in_){vec3 n;float t=boxOut(ro,rd,n);hit=ro+rd*t;float tp=(PL-ro.y)/rd.y;vec3 pp=ro+rd*tp;float r=length(pp.xz);
    if(hit.z>16.99){c=vec3(.012);}
    else{c=wall(hit,n,true);vec3 bn=n+(nz(hit*.35).xyz-.5)*.035;float F=fres(dot(-rd,n));c+=env(hit+n*.02,reflect(rd,normalize(bn)),.35)*F*.9;if(n.y>.5){c*=mix(.62,1.,shadow(hit+vec3(0,.05,0)));}}
    if(tp>0.&&tp<t&&r<14.){bool top=rd.y<0.;vec3 N=vec3(0,top?1.:-1.,0);float a=atan(pp.z,pp.x)+uTurn,F=fres(abs(rd.y));vec3 q=pp;
      vec3 g=vec3(.86,.93,.91);float rib=smoothstep(.10,.0,abs(r-12.6))+smoothstep(.10,.0,abs(r-3.));float edge=smoothstep(13.35,13.95,r);
      vec3 b=c*g*(1.-.25*rib);
      float sh=shadow(pp+vec3(0,.02,0))*heroShade(pp+vec3(0,.01,0));float ao=heroAO(pp);
      b*=mix(.42,1.,sh)*ao;b+=vec3(.016,.018,.018)*lampAt(pp,vec3(0,1,0),.0)*sh*ao;              /* a little haze on the glass catches the light */
      float mk=smoothstep(.07,.0,abs(fract(a/6.2832*36.)-.5)*r*.17)*smoothstep(.22,.18,abs(r-13.25));b+=mk*vec3(.05)*uLamp*uOn;
      vec3 R=reflect(rd,N);vec3 bump=vec3((nz(q*.09).xy-.5)*.012,0.).xzy;vec3 rf=env(pp+N*.02,normalize(R+bump),.0);
      if(uMirOn>.5&&top){vec4 m=textureLod(uMir,gl_FragCoord.xy/uRes+bump.xz*.6,0.);rf=mix(rf,m.rgb/max(m.a,1e-3),sat(m.a));}
      c=mix(b,rf,min(1.,F*1.25+.02))+vec3(.10,.16,.15)*edge*(uLamp*uOn*.55+uDim*.1)*smoothstep(14.,13.9,r);
      if(uHeat>.0&&top){float T=texture(uHot,pp.xz/34.+.5).x;c=mix(c,thermal(T)*1.1*(.3+.7*sh),uHeat*.92*smoothstep(13.9,13.7,r));}
      hit=pp;}}
  o=vec4(c,1);vec4 z=uVP*vec4(hit,1);gl_FragDepth=sat(z.z/z.w*.5+.5);}`;
/* ---------- kernels, popped and not ---------- */
const VS_KERN=HEAD+`layout(location=0)in vec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 iP;layout(location=3)in vec4 iQ;layout(location=4)in vec4 iM;
uniform mat4 uVP;out vec3 vP,vN,vB;out float vA;flat out vec4 vM;vec3 rot(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
void main(){vP=iP.xyz+rot(iQ,aP.xyz)*.1*iP.w;vN=rot(iQ,aN.xyz);vB=aP.xyz;vA=aP.w;vM=iM;gl_Position=uVP*vec4(vP,1);}`;
const FS_NONE=HEAD+`void main(){}`;
const SKINS=`
/* golden hull: glossy, and light leaks through it from behind */
vec3 hull(vec3 p,vec3 n,vec3 rd,vec3 b,float hot,float sh,float ao,float thin){float t=sat((b.y+4.2)/8.2);vec3 l=normalize(LP-p);
  vec3 deep=mix(vec3(.66,.25,.018),vec3(.86,.44,.06),t);deep=mix(deep,vec3(.93,.80,.52),smoothstep(-3.5,-4.3,b.y));deep*=mix(1.,.55,hot*.55);
  float str=nz(vec3(b.x*.06,b.y*.012,b.z*.06)).x;deep*=.80+.45*str;vec3 N=normalize(n+(nz(b*.11).xyz-.5)*.14+(nz(b*.42).xyz-.5)*.05);
  vec3 dif=deep*lampAt(p,N,.28)*sh;float back=pow(sat(dot(rd,l)*.5+.5),2.)*sat(1.-abs(dot(N,rd)))+.35*sat(dot(-N,l));dif+=vec3(1.,.33,.03)*lampAt(p,-N,1.)*back*(.75+thin)*mix(.5,1.,sh);
  vec3 amb=deep*(env(p,N,1.)*.9+vec3(.13,.11,.09)*uAmb*uLamp*uOn+vec3(.05,.06,.08)*uDim)*ao;vec3 R=reflect(rd,N);return dif+amb+env(p,R,.08)*(fres(dot(-rd,N))*1.3+.012)*ao;}
/* puffed starch: bright, soft, warm in the folds */
vec3 puffed(vec3 p,vec3 n,vec3 rd,float ao,float sun,float raw,float thick){vec3 w=vec3(1.04,1.0,.91),y=vec3(.90,.66,.30);vec3 a=mix(w,y,raw*.85);a=mix(a,vec3(.86,.62,.34),(1.-ao)*.34);
  vec3 k=lampAt(p,n,.35)*mix(vec3(1.,.72,.45)*.10,vec3(1),sun);k+=LC*uLamp*uOn*vec3(1.,.70,.40)*thick*1.1;vec3 am=(vec3(.34,.31,.27)*uAmb*uLamp*uOn+env(p,n,1.)*.5+vec3(.08,.10,.14)*uDim)*(ao*ao*.6+ao*.4);
  return a*(k*.92+am)+env(p,reflect(rd,n),1.)*fres(dot(-rd,n))*.35*ao;}
`;
const FS_KERN=HEAD+ROOM+SKINS+`in vec3 vP,vN,vB;in float vA;flat in vec4 vM;out vec4 o;uniform float uPopped,uClip,uTime;
void main(){if(vP.y<uClip)discard;vec3 n=normalize(vN),rd=normalize(vP-uEye);float sh=shadow(vP+n*.05),fl=sat((vP.y-PL)/.35)*.5+.5;vec3 c;
  if(uPopped>.5){vec3 N=normalize(n+(nz(vB*.10).xyz-.5)*.5);c=puffed(vP,N,rd,vA*fl,sh,vM.z,.10*sh);}
  else c=hull(vP,n,rd,vB,vM.x,sh,fl,.2);
  if(vM.y>0.){float r=pow(1.-sat(dot(-rd,n)),1.5);c=mix(c,vec3(.10,1.5,1.25),vM.y*(.35+.65*r)*(.8+.2*sin(uTime*5.)));}
  o=vec4(c,1);}`;
/* ---------- the bursting kernel, walked through as a solid ---------- */
const VS_VOL=HEAD+`uniform mat4 uVP;uniform vec3 uBc,uBo;uniform mat3 uBq;uniform float uBs;out vec3 vP;void main(){int i=gl_VertexID;const int k[36]=int[36](0,1,2,2,1,3,4,6,5,5,6,7,0,2,4,4,2,6,1,5,3,3,5,7,0,4,1,1,4,5,2,3,6,6,3,7);int c=k[i];vec3 a=vec3(c&1,(c>>1)&1,(c>>2)&1);vP=uBc+uBq*(uBo+a*uBs)*.1;gl_Position=uVP*vec4(vP,1);}`;
const FS_VOL=HEAD+ROOM+SKINS+`in vec3 vP;out vec4 o;uniform mat4 uVP;uniform sampler3D uV;uniform vec3 uBc,uBo,uTrue;uniform mat3 uBq;uniform float uBs,uBand,uClip,uDet;
float raw(vec3 q){return(textureLod(uV,q/uBs,0.).x*2.-1.)*uBand;}
/* fine texture: tiny cells and creases, only where the starch has puffed */
float D(vec3 q){vec2 s=textureLod(uV,q/uBs,0.).xy;float d=(s.x*2.-1.)*uBand;vec3 w=q+uBo;float a=nz(w*.085).x-.5,b=nz(w*.21+.3).y-.5,c=nz(w*.55).z-.5;return d+s.y*(a*.34+b*.17+c*.07*uDet)+(1.-s.y)*b*.05;}
void main(){if(uClip>0.&&uTrue.y<uClip)discard;vec3 ro=(uEye-uBc)*uBq*10.-uBo,rd=normalize((vP-uEye)*uBq);vec3 m=1./rd,a=-ro*m,b=(vec3(uBs)-ro)*m,lo=min(a,b),hi=max(a,b);float t=max(max(lo.x,lo.y),max(lo.z,0.)),T=min(hi.x,min(hi.y,hi.z));if(T<=t)discard;
  float d=0.,pt=t;bool hit=false;for(int i=0;i<110;i++){d=D(ro+rd*t);if(d>0.){hit=true;break;}pt=t;t+=max(-d*.72,.035);if(t>T)break;}if(!hit)discard;
  for(int i=0;i<5;i++){float k=.5*(pt+t);if(D(ro+rd*k)>0.)t=k;else pt=k;}
  vec3 q=ro+rd*t;float e=max(.09,uBs/110.);vec3 n=-normalize(vec3(D(q+vec3(e,0,0))-D(q-vec3(e,0,0)),D(q+vec3(0,e,0))-D(q-vec3(0,e,0)),D(q+vec3(0,0,e))-D(q-vec3(0,0,e)))+1e-6);
  vec3 P=uBc+uBq*(uBo+q)*.1;if(P.y<uClip)discard;vec3 N=uBq*n;
  float ao=1.;for(int i=1;i<6;i++){float h=.16*float(i*i)*.55+.12;ao-=max(0.,h+raw(q+n*h))*.52/(h+.25)/float(i)*.95;}ao=sat(ao);ao*=.55+.45*sat((P.y-PL)/.5);
  vec3 l=normalize(LP-P)*uBq;float j=h21(gl_FragCoord.xy),o1=0.,o2=0.;for(int i=0;i<16;i++){vec3 s=q+n*.12+l*(float(i)+j)*.42;if(any(lessThan(s,vec3(0)))||any(greaterThan(s,vec3(uBs))))break;float k=raw(s);o1+=smoothstep(-.12,.35,k);o2+=smoothstep(-.1,.8,k);}
  float sun=exp(-o1*.95),thru=exp(-o2*.55)*(1.-sun*.6);float puff=textureLod(uV,q/uBs,0.).y;
  vec3 rw=uBq*rd;vec3 c=puffed(P,N,rw,ao,sun,1.-puff,thru*.30+.05*sun);
  vec4 z=uVP*vec4(uClip>0.?P:P,1);gl_FragDepth=sat(z.z/z.w*.5+.5);o=vec4(c,1);}`;
const VS_SHARD=HEAD+`layout(location=0)in vec4 aP;layout(location=1)in vec4 aN;uniform vec4 uS[52];uniform mat4 uVP;uniform vec3 uBc,uC0;uniform mat3 uBq;out vec3 vP,vN,vB;out float vA;vec3 rot(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}uniform mat3 uLie;uniform float uY0;
void main(){int k=int(aP.w);vec4 q=uS[k*2+1];vec3 p=uLie*aP.xyz;p.y-=uY0;p=rot(q,p)+uS[k*2].xyz;vP=uBc+uBq*(p-uC0)*.1;vN=uBq*rot(q,uLie*aN.xyz);vB=aP.xyz;vA=aN.w;gl_Position=uVP*vec4(vP,1);}`;
const FS_SHARD=HEAD+ROOM+SKINS+`in vec3 vP,vN,vB;in float vA;out vec4 o;uniform float uClip,uHotK,uSplit;void main(){if(vP.y<uClip)discard;if(uSplit<.5&&vA>.5)discard;vec3 n=normalize(vN),rd=normalize(vP-uEye);if(dot(n,rd)>0.)n=-n;float fl=sat((vP.y-PL)/.35)*.5+.5;vec3 c=hull(vP,n,rd,vB,uHotK,1.,fl,vA>.5?.9:.35);if(vA>.5)c=mix(c,vec3(.95,.80,.52)*(lampAt(vP,n,.4)+vec3(.3,.28,.25)*uLamp*uOn),vA>1.5?.35:.6);o=vec4(c,1);}`;
/* ---------- steam and crumbs: each one's path is worked out from its number and the time ---------- */
const VS_STEAM=HEAD+`uniform mat4 uVP;uniform vec3 uEye,uAt,uDir;uniform float uMs,uPx,uSeed;out vec2 vC;out float vA,vK,vR;float h(float n){return fract(sin(n*91.3458+uSeed*7.7)*47453.5453);}
void main(){int id=gl_VertexID/6,c=gl_VertexID%6;float i=float(id)+1.;vec2 k=vec2(c==1||c==2||c==4,c==2||c==4||c==5);bool crumb=id%7==0;float a=h(i)*6.2832,z=h(i+.3)*2.-1.,t0=h(i+.6)*(crumb?5.:9.)+.8,t=max(uMs-t0,0.);vec3 r=vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z).xzy,d=normalize(uDir*(crumb?.8:1.25)+r*.85);d.y=abs(d.y)*.9+.04;
  float s=(crumb?.10+.5*h(i+.8):.25+1.1*h(i+.8)*h(i+.9));float kk=crumb?.03:.24;vec3 p=uAt+d*s*(1.-exp(-t*kk))/kk*.36*(crumb?.30:1.);if(crumb){p.y-=.5*.00098*t*t;p.y=max(p.y,2.52);}else p+=vec3(.012,.016,0)*t*h(i+.2)+.05*sin(vec3(t*.21+i,t*.17+i*2.,t*.19+i*3.))*sat(t*.1);
  float R=crumb?.010+.022*h(i+.5)*h(i+.55):.07+.026*t*(1.-.3*sat(t*.02));vec3 f=normalize(p-uEye),x=normalize(cross(f,vec3(0,1,0))),y=cross(x,f);vC=k*2.-1.;p+=(x*vC.x+y*vC.y)*R;vK=crumb?1.:0.;vR=i;vA=t<=0.?0.:crumb?1.:.017*exp(-t*.085)*min(1.,t*1.5);gl_Position=vA<=.002?vec4(2,2,2,1):uVP*vec4(p,1);}`;
const FS_STEAM=HEAD+`in vec2 vC;in float vA,vK,vR;out vec4 o;uniform sampler3D uNz;uniform vec3 uLamp;uniform float uOn;void main(){float r=dot(vC,vC);if(r>1.)discard;if(vK>.5){o=vec4(vec3(1.,.93,.78)*.8*uLamp*uOn*(.6+.4*vC.y),smoothstep(1.,.5,r));o.rgb*=o.a;return;}float n=textureLod(uNz,vec3(vC*.13+vR*.37,vR*.11),0.).x;float a=vA*pow(1.-r,1.5)*smoothstep(.38,.72,n+.05);vec3 c=vec3(1.,.90,.76)*1.35*uLamp*uOn;o=vec4(c*a,a);}`;
/* ---------- the waves ---------- */
const FS_WAVE=HEAD+`in vec2 v;out vec4 o;uniform mat4 uIVP;uniform vec3 uEye;uniform sampler3D uW;uniform sampler2D uD;uniform float uAmt,uT;const vec3 B0=vec3(-17,0,-17),B1=vec3(17,21,17);float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec4 f=uIVP*vec4(v*2.-1.,1,1);vec3 rd=normalize(f.xyz/f.w-uEye);vec4 g=uIVP*vec4(v*2.-1.,textureLod(uD,v,0.).x*2.-1.,1);float far=length(g.xyz/g.w-uEye);vec3 a=(B0-uEye)/rd,b=(B1-uEye)/rd,l=min(a,b),h=max(a,b);float t=max(max(l.x,l.y),max(l.z,0.)),T=min(min(h.x,min(h.y,h.z)),far);if(T<=t){o=vec4(0,0,0,1);return;}
  const int N=52;float dt=(T-t)/float(N),j=ign(gl_FragCoord.xy+5.588*uT);vec3 c=vec3(0);float tr=1.;for(int i=0;i<N;i++){vec3 p=uEye+rd*(t+dt*(float(i)+j));vec2 w=textureLod(uW,(p-B0)/(B1-B0),0.).xy;float e=w.x,s=w.y*2.-1.;float k=smoothstep(.16,.62,e);float shell=k*(1.-k)*4.;vec3 q=mix(vec3(.03,.42,1.),vec3(1.,.26,.02),smoothstep(-.35,.35,s));float d=(k*.10+shell*.055)*dt;vec3 em=q*(k*.62+shell*.5)+vec3(1.,.9,.8)*pow(e,4.)*.55;c+=tr*em*d;tr*=exp(-d*.55);}
  o=vec4(c*uAmt,mix(1.,tr,uAmt));}`;
/* ---------- lens and picture ---------- */
const FS_COC=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uS,uD;uniform vec4 uLens;/* near, far, focus, strength */void main(){float d=textureLod(uD,v,0.).x,z=uLens.x*uLens.y/(uLens.y-d*(uLens.y-uLens.x));float c=clamp(uLens.w*(z-uLens.z)/z,-1.,1.);o=vec4(min(textureLod(uS,v,0.).rgb,vec3(7.)),c);}`;
const FS_BOKEH=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uR;uniform float uMax;void main(){vec4 m=textureLod(uS,v,0.);float mc=abs(m.a);vec3 c=m.rgb;float w=1.,far=mc;for(int i=1;i<44;i++){float f=sqrt(float(i)/43.),a=float(i)*2.39996;vec2 q=v+vec2(cos(a),sin(a))*f*uMax*uR;vec4 s=textureLod(uS,q,0.);float sc=abs(s.a);if(s.a>m.a)sc=min(sc,mc*1.6);float k=smoothstep(f-.09,f+.05,sc);c+=s.rgb*k;w+=k;far=max(far,s.a<0.?sc*k:0.);}o=vec4(c/w,far);}`;
const FS_DOFMIX=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uS,uB,uD,uG;uniform vec4 uLens;uniform float uDof,uWaves;void main(){vec3 c=textureLod(uS,v,0.).rgb;if(uDof>0.){vec2 e=1.3/vec2(textureSize(uB,0));vec4 b=.2*(textureLod(uB,v,0.)+textureLod(uB,v+e*vec2(1,.4),0.)+textureLod(uB,v+e*vec2(-.4,1),0.)+textureLod(uB,v-e*vec2(1,.4),0.)+textureLod(uB,v-e*vec2(-.4,1),0.));float d=textureLod(uD,v,0.).x,z=uLens.x*uLens.y/(uLens.y-d*(uLens.y-uLens.x)),k=abs(clamp(uLens.w*(z-uLens.z)/z,-1.,1.));c=mix(c,b.rgb,smoothstep(.05,.22,max(k,b.a*.9)));}if(uWaves>0.){/* the waves are drawn small; pick the neighbors at the same depth so edges stay sharp */vec2 n=vec2(textureSize(uG,0)),q=v*n-.5,i=floor(q),f=q-i;float z=uLens.x*uLens.y/(uLens.y-textureLod(uD,v,0.).x*(uLens.y-uLens.x)),W=0.;vec4 g=vec4(0);for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1),p=(i+o+.5)/n;float y=uLens.x*uLens.y/(uLens.y-textureLod(uD,p,0.).x*(uLens.y-uLens.x)),w=mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)/(.05+abs(y-z))+1e-4;g+=textureLod(uG,p,0.)*w;W+=w;}g/=W;c=c*g.a+g.rgb;}o=vec4(c,1);}`;
const FS_DOWN=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uPxl;uniform float uFirst;vec3 g(vec2 a){vec3 c=min(textureLod(uS,v+a*uPxl,0.).rgb,vec3(24.));return uFirst>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;}void main(){vec3 c=g(vec2(0))*4.;c+=g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1));o=vec4(c/8.,1);}`;
const FS_UP=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uPxl;uniform float uMul;void main(){vec3 c=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.785398;c+=textureLod(uS,v+vec2(cos(a),sin(a))*uPxl*1.3,0.).rgb;}o=vec4(c/8.*uMul,1);}`;
const FS_FIN=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uS,uBl;uniform vec2 uPxl;uniform float uExp,uT,uFlash;
vec3 tm(vec3 c){c*=uExp;c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12),0.);c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}vec3 S(vec2 a){return tm(textureLod(uS,v+a*uPxl,0.).rgb+textureLod(uBl,v,0.).rgb*.055);}
void main(){vec3 m=S(vec2(0)),a=S(vec2(-.5,-.5)),b=S(vec2(.5,-.5)),c=S(vec2(-.5,.5)),d=S(vec2(.5,.5));float A=lu(a),B=lu(b),C=lu(c),D=lu(d),M=lu(m),lo=min(M,min(min(A,B),min(C,D))),hi=max(M,max(max(A,B),max(C,D)));vec3 r=m;if(hi-lo>max(.04,hi*.1)){vec2 g=vec2(-((A+B)-(C+D)),(A+C)-(B+D));g=clamp(g/(min(abs(g.x),abs(g.y))+max((A+B+C+D)*.03,.008)),-6.,6.);vec3 p=.5*(S(g*(1./3.-.5))+S(g*(2./3.-.5))),q=p*.5+.25*(S(g*-.5)+S(g*.5));float Q=lu(q);r=Q<lo||Q>hi?p:q;}
  vec2 u=v-.5;r*=1.-.42*dot(u,u);r+=uFlash;r+=(fract(sin(dot(gl_FragCoord.xy+uT*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;o=vec4(r,1);}`;
