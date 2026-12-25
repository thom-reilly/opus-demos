'use strict';
/* The drawing programs that run on the graphics card. Light, paint, glass and concrete are all worked out here: there are no image files. */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
#define PI 3.14159265
uniform sampler2D uNz,uDc;uniform vec3 uEye;uniform float uT,uFill,uCx,uCrash,uHurt;uniform mat4 uSM;uniform vec4 uCut;uniform sampler2DShadow uSh;uniform sampler2D uSd;uniform float uSoft;
float sat(float x){return clamp(x,0.,1.);}float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 nz(vec2 u){return texture(uNz,u);}
vec4 pack(vec3 c){c=clamp(c,0.,400.);return vec4(c/(1.+max(c.r,max(c.g,c.b))),1.);}
/* the lab as a formula: where a ray from P in direction d ends up, and how bright that is. r blurs it */
float stripe(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
float rig(vec2 p,float w){/* the lamp bank over the crash: 6 by 4 panels */vec2 q=vec2((p.x+1.6)/1.55,p.y/1.7);vec2 c=q+vec2(3.,2.);if(c.x<-.6||c.x>6.6||c.y<-.6||c.y>4.6)return 0.;w/=1.6;vec2 f=abs(fract(c)-.5);float in_=stripe(c.x,0.,6.,w*.5+.01)*stripe(c.y,0.,4.,w*.5+.01);float g=(1.-smoothstep(.42-w,.42+w,f.x))*(1.-smoothstep(.40-w,.40+w,f.y));return in_*mix(g,.67,sat(w*2.2-.2));}
vec3 env(vec3 P,vec3 d,float r){vec3 c=vec3(.030,.034,.040);float t=1e9;
 if(d.y>.001){t=(6.2-P.y)/d.y;vec2 h=P.xz+d.xz*t;float w=.02+r*t*.55;c+=vec3(1.,.985,.95)*15.*rig(h,w);c+=vec3(.05,.055,.06)*smoothstep(0.,.5,d.y);}
 float tz=((d.z>0.?13.:-13.)-P.z)/(abs(d.z)<1e-4?1e-4:d.z);if(tz>0.&&d.y<.9){vec3 q=P+d*tz;float w=.05+r*tz*.5;float on=step(abs(q.x+2.),40.);c+=on*vec3(.85,.93,1.)*1.5*stripe(q.y,4.6,5.1,w)*(.35+.65*step(.12,fract((q.x+q.z)*.25)))*exp(-abs(q.x)*.03);c+=on*vec3(.10,.115,.13)*stripe(q.y,0.,8.,1.)*exp(-abs(q.x+1.)*.05);}
 if(d.y<-.001){float g=-P.y/d.y;vec2 h=P.xz+d.xz*g;float k=1./(1.+dot(h-vec2(-1.6,0.),h-vec2(-1.6,0.))*.028);vec2 a=max(abs(h-vec2(uCx-2.2,0.))-vec2(2.1,.75),0.);float un=1.-.86*exp(-dot(a,a)*(9./(1.+r*g*6.)));vec3 f=vec3(.30,.31,.32)*1.55*k*un;c=mix(c,f,smoothstep(0.,.02+r*.5,-d.y));}
 if(d.z>.02&&uCut.w>.5){float g=(3.4-P.z)/d.z;vec3 q=P+d*g;if(g>0.){float on=stripe(q.x,-5.6,5.0,.05+r*g*.4)*stripe(q.y,.0,2.45,.05+r*g*.4);c=mix(c,vec3(.36,.39,.41),on);}}
 return c;}
#ifdef FRAG
float shadow(vec3 p,vec3 n){vec4 q=uSM*vec4(p+n*.012,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s.xy,vec2(.005)))||any(greaterThan(s.xy,vec2(.995))))return 1.;float a=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float bl=0.,bn=0.;for(int i=0;i<6;i++){float k=sqrt((float(i)+.5)/6.),t=a+float(i)*2.4;float z=texture(uSd,s.xy+vec2(cos(t),sin(t))*k*.020).r;if(z<s.z-.0012){bl+=z;bn+=1.;}}if(bn<.5)return 1.;float R=clamp((s.z-bl/bn)*.34,.0011,.030);float r=0.;for(int i=0;i<12;i++){float k=sqrt((float(i)+.5)/12.),t=a+float(i)*2.4;r+=texture(uSh,vec3(s.xy+vec2(cos(t),sin(t))*k*R,s.z-.0008-R*.05));}return r/12.;}
/* light falling on a surface: the lamp bank above, bounce from the floor, a lamp by the camera for the cabin */
vec3 irr(vec3 P,vec3 N,float ao){vec3 L=vec3(clamp(P.x,-6.2,3.)*.75-.4,6.2,clamp(P.z,-3.4,3.4)*.6)-P;float l2=dot(L,L);L/=sqrt(l2);float at=46./(l2+6.);float k=dot(N,L);float s=k>-.25?shadow(P,N):0.;vec3 c=vec3(1.,.985,.95)*sat(k*.82+.18)*at*mix(.05,1.,s)*.62;float u=N.y*.5+.5;c+=mix(vec3(.20,.205,.21),vec3(.17,.185,.205),u)*ao*(.55+.45*s);vec3 E=uEye-P;float e2=dot(E,E);c+=vec3(1.,.97,.92)*uFill*sat(dot(N,E)/sqrt(e2)*.8+.2)/(1.+e2*.25);return c;}
float fres(float c,float f0){return f0+(1.-f0)*pow(1.-sat(c),5.);}
vec3 shade(vec3 alb,vec3 N,vec3 P,vec3 V,float ro,float f0,float ao){vec3 c=alb*irr(P,N,ao);vec3 R=reflect(-V,N);float f=mix(fres(dot(N,V),f0),f0,ro*.8);c+=env(P,R,ro)*f*mix(1.,.45,ro)*mix(ao,1.,.3);return c;}
vec3 metal(vec3 tint,vec3 N,vec3 P,vec3 V,float ro,float ao){vec3 R=reflect(-V,N);return tint*(env(P,R,ro)*.85+irr(P,N,ao)*.30)*mix(ao,1.,.25);}
#endif
/* the round yellow and black marks that crash labs film */
vec2 mark(vec2 p,float r){float d=length(p);float q=p.x*p.y>0.?1.:0.;return vec2(q,1.-smoothstep(r-.0015,r+.0015,d));}
`;
const FCOMMON=COMMON.replace('precision highp float;','#define FRAG\nprecision highp float;');
/* the car: every corner hangs on four masses of the physics, plus a small step out along the surface so the curves stay smooth */
const NODES=`uniform sampler2D uPs,uNs;uniform mat4 uVP,uW;uniform int uRow;
vec4 np(uint i){return texelFetch(uPs,ivec2(int(i)%128,int(i)/128),0);}vec3 nn(uint i){return texelFetch(uNs,ivec2(int(i)%128,int(i)/128),0).xyz;}
`;
const VS_CAR=COMMON+NODES+`layout(location=0)in uvec4 aI;layout(location=1)in vec4 aW;/* u v flat */layout(location=2)in vec3 aR;layout(location=3)in vec3 aO;layout(location=4)in vec3 aM;out vec3 vP,vN,vR;out float vS;out vec2 vC;flat out float vF;
void main(){vec4 a=np(aI.x),b=np(aI.y),c=np(aI.z),d=np(aI.w);vec3 na=nn(aI.x),nb=nn(aI.y),nc=nn(aI.z),nd=nn(aI.w);float u=aW.x,v=aW.y;vec4 w=vec4((1.-u)*(1.-v),u*(1.-v),(1.-u)*v,u*v);vec3 p=a.xyz*w.x+b.xyz*w.y+c.xyz*w.z+d.xyz*w.w;vec3 n=normalize(na*w.x+nb*w.y+nc*w.z+nd*w.w+vec3(1e-6));
 if(aW.z<.5){vec3 q=-(dot(p-a.xyz,na)*na*w.x+dot(p-b.xyz,nb)*nb*w.y+dot(p-c.xyz,nc)*nc*w.z+dot(p-d.xyz,nd)*nd*w.w)*.7;float m=length(q),lim=length(b.xyz-c.xyz)*.12;q*=min(1.,lim/max(m,1e-5));p+=q;
 vec3 t=normalize(b.xyz+d.xyz-a.xyz-c.xyz+vec3(1e-6));t=normalize(t-n*dot(t,n));vec3 s=cross(n,t);p+=t*aO.x+s*aO.y+n*aO.z;n=normalize(t*aM.x+s*aM.y+n*aM.z);}
 vS=a.w*w.x+b.w*w.y+c.w*w.z+d.w*w.w;vR=aR;vC=vec2(u,v);vF=aW.z;vec4 q=uW*vec4(p,1.);vP=q.xyz;vN=mat3(uW)*n;gl_Position=uVP*q;}`;
const CUT=`if(uCut.x>.5&&vR.z<uCut.y&&vR.x>uCut.z)discard;`;
const FS_CARD=`#version 300 es
precision highp float;in vec3 vR;uniform vec4 uCut;out vec4 o;void main(){${CUT}o=vec4(1.);}`;
const FS_CAR=FCOMMON+`in vec3 vP,vN,vR;in float vS;in vec2 vC;flat in float vF;layout(location=0)out vec4 o;uniform int uMat;uniform vec3 uPaint;uniform float uLit,uSide,uGone;
float tape(vec3 r){return step(.5,fract(r.x*5.));}
vec3 paint(vec3 base,vec3 N,vec3 V,float ao,float s){float fl=nz(vR.xy*9.+vR.z*7.).r;vec3 c=base*irr(vP,N,ao)*.95;float nv=sat(dot(N,V));vec3 R=reflect(-V,N);c+=base*env(vP,normalize(R+N*.25),.32)*.34*(.5+.5*nv);c+=env(vP,R,.012+s*.10)*fres(nv,.045)*(1.-s*.5);return c;}
void main(){${CUT}vec3 V=normalize(uEye-vP),N=normalize(vN),G=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(G,V)<0.)G=-G;if(vF>.5)N=G;else{bool back=dot(N,G)<0.;if(back)N=-N;}bool in_=vF<.5&&dot(vN,G)<0.;
 float st=vS;/* sharp creases where the sheet has folded hard */float cr=smoothstep(.10,.5,st);vec3 q=vR*vec3(34.,34.,34.);vec4 n1=nz(q.xy*.021+q.z*.013),n2=nz(q.xz*.043+q.y*.031);N=normalize(N+(vec3(n1.r,n1.g,n2.r)-.5)*cr*.55);N=normalize(mix(N,G,cr*.45));if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.05);
 float ao=1.;vec3 c;vec3 r=vR;float az=abs(r.z);
 if(uMat==0||uMat==1||uMat==2||uMat==7){vec3 base=uPaint;
  if(in_){c=shade(uPaint*.34+.012,N,vP,V,.6,.03,.55);o=pack(c);return;}
  float ro=0.,dark=0.;vec3 em=vec3(0);float lamp=0.;
  if(uMat==1){/* front: grille, lamps, plate */float m=smoothstep(.006,.0,max(az-.50+.35*max(0.,.30-r.y),abs(r.y-.315)-.055));float g2=smoothstep(.004,.0,max(az-.33,abs(r.y-.602+.03*az*az)-.017));dark=max(m,g2);if(m>.5){vec2 k=vec2(r.z*42.+step(.5,fract(r.y*21.))*.5,r.y*42.);vec2 f=abs(fract(k)-.5);float w=smoothstep(.36,.44,max(f.x,f.y));base=vec3(.012+.05*w);}else if(g2>.5)base=vec3(.012);
   float hx=az-.565,hy=r.y-.648-.12*hx+.0;float hl=max(abs(hx)-.165+.35*max(0.,-hy),abs(hy)-.043+.05*max(0.,-hx));hl=max(hl,-r.x-.44);lamp=smoothstep(.003,-.001,hl);if(lamp>.5){float br=1.-smoothstep(.25,.5,st);base=vec3(.02);float bar=smoothstep(.006,.003,abs(hy+.024-.0*hx))*smoothstep(.15,.14,abs(hx));vec2 e=vec2(mod(hx+.12,.08)-.04,hy-.008);float l=length(e);float len_=smoothstep(.026,.024,l)*step(abs(hx),.12);base=mix(base,vec3(.35),len_*.5);em=(vec3(1.,.97,.9)*(bar*7.+len_*(2.2*smoothstep(.022,.0,l)+.25)))*uLit*br;ro=0.;}
   vec2 pl=vec2(-r.z/.255+.5*0.,(r.y-.49)/.058);if(abs(pl.x)<1.&&abs(pl.y)<1.){vec3 t=texture(uDc,vec2(pl.x*.5+.5,(1.-(pl.y*.5+.5))*.25)).rgb;base=t;dark=.6;}}
  else if(uMat==2){float a=az-.52,y=r.y-.80;float tl=max(abs(y+.05*a)-.030,-(az-.30));tl=max(tl,r.x+3.98);lamp=smoothstep(.003,-.001,tl);if(lamp>.5){base=vec3(.10,.002,.004);em=vec3(1.,.02,.015)*(smoothstep(.007,.004,abs(y+.05*a))*3.2+.10)*uLit;}float dk=smoothstep(.004,.0,r.y-.375);if(dk>.5){base=vec3(.018);dark=1.;}vec2 pl=vec2(r.z/.255,(r.y-.62)/.058);if(abs(pl.x)<1.&&abs(pl.y)<1.&&r.x<-4.){base=texture(uDc,vec2(pl.x*.5+.5,(1.-(pl.y*.5+.5))*.25)).rgb;dark=.6;}}
  else if(uMat==7){/* sill with a measuring tape along it */float t=tape(r);base=mix(vec3(.02),vec3(.95,.66,.02),t);dark=1.;if(r.y<.225||az<.74)base=vec3(.02);}
  if(uMat==0){/* door handles, marks, a big test number */vec2 h=vec2(r.x+2.46,r.y-.815);float dh=max(abs(h.x)-.075,abs(h.y)-.0105);vec2 h3=vec2(r.x+3.02,r.y-.825);dh=min(dh,max(abs(h3.x)-.06,abs(h3.y)-.0105));if(az>.7&&dh<.0){base=vec3(.02);dark=.4;}
   vec2 mk=vec2(0);if(az>.72){mk=mark(r.xy-vec2(-1.50,.71),.058);vec2 m2=mark(r.xy-vec2(-2.90,.62),.058);if(m2.y>mk.y)mk=m2;vec2 pl=vec2((r.x+1.93)*(r.z<0.?-1.:1.)/.33,(r.y-.60)/.165);if(abs(pl.x)<1.&&abs(pl.y)<1.){vec4 t=texture(uDc,vec2(pl.x*.5+.5,.25+(1.-(pl.y*.5+.5))*.5));base=mix(base,t.rgb,t.a);dark=max(dark,t.a*.5);}}else if(r.y>.75){mk=mark(vec2(r.x+.72,r.z-.42*sign(r.z)),.062);vec2 m2=mark(vec2(r.x+2.5,r.z),.085);if(m2.y>mk.y)mk=m2;}if(mk.y>.5){base=mix(vec3(.012),vec3(.95,.62,.01),mk.x);dark=.5;}}
  /* paint cracks off where the metal has been stretched or folded hardest */
  float ch=nz(r.xy*1.7+r.z*1.3).g*.6+nz(r.xz*6.1+r.y*5.).r*.4;float ck=lamp>.5?0.:smoothstep(.0,.06,st*.75-.16-ch*.62);vec3 pr=mix(vec3(.42,.43,.43),vec3(.62),n1.b);
  if(lamp>.5){c=base*irr(vP,N,1.)+env(vP,reflect(-V,N),.01)*fres(dot(N,V),.05)+em;}
  else{c=paint(mix(base,vec3(.02),0.),N,V,ao,max(cr*.5,dark*.35));if(ck>0.)c=mix(c,metal(pr,N,vP,V,.38,.9),ck);}
  /* thin dark line round the lamps */o=pack(c);return;}
 if(uMat==4||uMat==6||uMat==10||uMat==12){c=shade(vec3(.014),N,vP,V,uMat==4?.05:uMat==12?.25:.4,.045,.9);if(in_)c=shade(vec3(.10,.10,.105),N,vP,V,.8,.02,.6);}
 else if(uMat==9){/* radiator */float f=smoothstep(.2,.8,abs(fract(r.z*90.)-.5)*2.);c=metal(vec3(.20,.21,.22)*(.35+.65*f)*(.8+.4*step(.5,fract(r.y*28.))),N,vP,V,.5,.8);}
 else if(uMat==8){c=shade(vec3(.045,.047,.05),N,vP,V,.9,.02,.7);if(!in_&&N.y<0.)c=shade(vec3(.16,.17,.17),N,vP,V,.7,.03,.6);}
 else{/* bare structure; the crumple zone is painted so you can see it fold */vec3 b=uMat==11?vec3(.95,.45,.02):vec3(.40,.43,.45);float e=smoothstep(.30,.75,st+n1.r*.2-.1);c=shade(b*.8,N,vP,V,.38,.06,.85);c=mix(c,metal(vec3(.62),N,vP,V,.35,.9),e*.6);}
 o=pack(c);}`;
/* glass: tint and reflections; the windshield is two sheets with plastic between, so it cracks but stays */
const FS_GLASS=FCOMMON+`in vec3 vP,vN,vR;in float vS;in vec2 vC;flat in float vF;layout(location=0)out vec4 o;uniform float uTint,uCrack;
vec2 cell(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=g+vec2(h2(i+g),h2(i+g+57.3))-f;float d=dot(q,q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b));}
void main(){${CUT}vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float f=fres(dot(N,V),.045);vec3 R=reflect(-V,N);vec3 c=env(vP,R,.01)*f;float a=uTint+f*.5;
 if(uCrack>.5){float s=vS;vec2 u=vec2(vR.x*1.2,vR.z);vec2 k1=cell(u*13.),k2=cell(u*46.+3.);float w1=smoothstep(.010,.05,s),w2=smoothstep(.04,.14,s);float l=(1.-smoothstep(.0,.05,k1.y-k1.x))*w1;l=max(l,(1.-smoothstep(.0,.13,k2.y-k2.x))*w2);float fr=w2*.28;vec3 wh=vec3(.75,.80,.80)*(irr(vP,N,1.)*.55+.05);vec3 n3=normalize(N+(vec3(h2(floor(u*46.)),h2(floor(u*46.)+9.),.5)-.5)*.9*w2);c+=env(vP,reflect(-V,n3),.1)*.10*w2;c=mix(c,wh,sat(l*.75+fr));a=sat(a+l*.8+fr);}
 vec4 q=pack(c/max(a,.02));o=vec4(q.rgb*a,a);}`;
/* stiff things: a mesh, a place and a turn */
const VS_OBJ=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aK;uniform mat4 uVP,uW,uM;uniform vec4 uSq;out vec3 vP,vN,vL;flat out vec3 vC;out float vK;uniform vec3 uCol;
void main(){vec4 p=uM*vec4(aP,1.);if(uSq.w>.5){/* a tyre flattens against the wall and the floor */p.x=min(p.x,uSq.x+.004*aP.z);p.y=max(p.y,.001);}p=uW*p;vP=p.xyz;vN=mat3(uW)*mat3(uM)*aN;vL=aP;vK=aK;vC=uCol;gl_Position=uVP*p;}`;
const FS_DEPTH=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1);}`;
const FS_OBJ=FCOMMON+`in vec3 vP,vN,vL;flat in vec3 vC;in float vK;layout(location=0)out vec4 o;uniform vec3 uHd;uniform float uHip;uniform vec4 uCl;uniform float uMs,uHarm;
vec3 vinyl(vec3 b,vec3 N,vec3 V,float ao){float g=nz(vL.xy*3.+vL.z*2.).r;float f=nz(vL.xz*19.+vL.y*17.).g;N=normalize(N+(vec3(f,g,f)-.5)*.10);vec3 c=shade(b*(.90+.2*g),N,vP,V,.46,.045,ao);c+=b*b*.10*pow(1.-sat(dot(N,V)),2.)*irr(vP,V,ao);return c;}
void main(){int m=int(vK+.5);if(m==10&&length(vL-uCl.xyz)<uCl.w)m=14;if(m==21){if(abs(vL.z-.02)<.128&&abs(vL.y-.90)<.058&&vL.x<-1.655)m=31;else if(abs(vL.z+.365)<.15&&vL.x>-1.71&&vL.x<-1.6&&abs(vL.y-.905)<.04)m=32;}vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 c;vec3 skin=vec3(.62,.40,.235);vec3 hurt=mix(vec3(1.,.62,.02),vec3(.95,.03,.01),sat(uHarm*2.-1.));skin=mix(skin,hurt,uHurt*sat(uHarm*2.));
 if(m==10){c=vinyl(skin,N,V,1.);}
 else if(m==12){vec3 q=vL-uHd;vec3 b=skin;/* targets on the temples, black eyes */vec2 t=vec2(q.x+.012,q.y-.030);vec2 k=mark(t,.034);if(abs(q.z)>.045&&k.y>.0){b=mix(b,mix(vec3(.012),vec3(.95,.66,.015),k.x),k.y);}float e=length(vec2(q.x-.092,q.y-.006));float ez=length(vec2(q.y-.006,abs(q.z)-.031));if(q.x>.045&&ez<.0135)b=vec3(.01);float sm=abs((q.x+.045)*.9+(q.y-.03)*.45);if(sm<.0028)b*=.25;vec2 kk=mark(vec2(q.x+.02,q.z),.03);if(q.y>.105&&kk.y>.5)b=mix(vec3(.012),vec3(.95,.66,.015),kk.x);c=vinyl(b,N,V,1.);}
 else if(m==14){/* cotton shirt and shorts */float w=nz(vL.xy*vec2(5.,2.2)+vL.z*3.).g;vec3 b=vL.y<uHip?vec3(.045,.06,.085):vec3(.86,.56,.05);b=mix(b,hurt*.9,uHurt*sat(uHarm*2.));N=normalize(N+(vec3(w)-.5)*.35);c=shade(b*(.82+.3*w),N,vP,V,.95,.02,.9);}
 else if(m==11)c=shade(vec3(.030,.030,.033),N,vP,V,.45,.05,.9);
 else if(m==13)c=shade(vec3(.022),N,vP,V,.35,.05,.9);
 else if(m==20){float w=nz(vL.xy*vec2(31.,33.)+vL.z*30.).r;float sm=smoothstep(.004,.0,abs(abs(vL.z-(-.365))-.165));c=shade(vec3(.055,.058,.064)*(.6+.8*w)*(1.-.5*sm),N,vP,V,.92,.02,.8);}
 else if(m==21){float w=nz(vL.xz*41.+vL.y*37.).r;N=normalize(N+(vec3(w)-.5)*.12);c=shade(vec3(.030,.031,.033),N,vP,V,.62,.035,.8);}
 else if(m==31||m==32){vec2 u=vL.zy;float g=0.;vec3 e=vec3(.01,.012,.016);if(m==32){float d1=abs(length(u-vec2(-.425,.905))-.030),d2=abs(length(u-vec2(-.305,.905))-.030);g=smoothstep(.003,.001,min(d1,d2));e+=vec3(.7,.85,1.)*g*1.2;}else{float b=step(.5,fract(u.x*20.))*step(abs(u.y-.90),.03);e+=vec3(.05,.16,.22)*(.4+b);}c=e+env(vP,reflect(-V,N),.02)*fres(dot(N,V),.05);}
 else if(m==22){float w=nz(vL.xy*53.+vL.z*47.).r;c=shade(vec3(.022)*(.7+.6*w),N,vP,V,.5,.045,.9);}
 else if(m==24)c=shade(vec3(.024),N,vP,V,.5,.04,.8);else if(m==33||m==23||m==27||m==30||m==25){vec3 t=m==27?vec3(.62,.63,.65):m==30?vec3(.30):m==33?vec3(.50,.36,.27):m==25?vec3(.42,.42,.41):vec3(.55);float w=nz(vL.xy*7.+vL.z*5.).r;c=metal(t*(.75+.4*w),N,vP,V,m==27?.10:m==25?.55:.3,.8);if(m==27)c=mix(c,shade(vec3(.10),N,vP,V,.2,.05,.9),.55);}
 else if(m==26){float a=atan(vL.y,vL.x),r=length(vL.xy);float tr=r>.318?step(.18,fract(a*11.+abs(vL.z)*14.))*step(.004,abs(abs(vL.z)-.032)):1.;vec3 b=vec3(.020)*(.35+.65*tr);float rg=r<.31&&r>.225?.5+.5*sin(r*900.):0.;c=shade(b+rg*.004,N,vP,V,.72,.035,.9);float t=smoothstep(.004,.0,abs(r-.262)-.007)*step(.0,sin(a*2.))*step(.6,abs(vL.z)*10.);c+=vec3(.75,.55,.03)*t*irr(vP,N,1.)*.6;}
 else if(m==28)c=shade(vec3(.035,.036,.04),N,vP,V,.25,.05,.9);
 else if(m==34)c=env(vP,reflect(-V,N),.01)*.8;else if(m==35)c=shade(vC,N,vP,V,.04,.05,1.);
 else c=shade(vC,N,vP,V,.55,.04,.95);o=pack(c);}`;
/* airbag cloth and belts */
const VS_SOFT=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aU;uniform mat4 uVP,uW;out vec3 vP,vN,vU;void main(){vec4 p=uW*vec4(aP,1.);vP=p.xyz;vN=mat3(uW)*aN;vU=aU;gl_Position=uVP*p;}`;
const FS_SOFT=FCOMMON+`in vec3 vP,vN,vU;layout(location=0)out vec4 o;uniform float uKind,uSlack;void main(){vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 c;
 if(uKind<.5){vec2 u=vU.xy;float r=length(u);float w=nz(u*1.9).r-.5,w2=nz(u*5.3+.3).g-.5,w3=nz(vec2(atan(u.y,u.x)*1.6,r*.8)).b-.5;N=normalize(N+(vec3(w,w2,w3)*(.10+uSlack*.8)));vec3 b=vec3(.80,.79,.76);float sm=smoothstep(.0035,.0,abs(r-.345))+smoothstep(.0025,.0,abs(r-.095));b*=1.-.35*sm;float wv=.94+.06*step(.5,fract(u.x*160.))*step(.5,fract(u.y*160.));/* face paint left by the dummy */b=mix(b,vec3(.10,.22,.75),sat(vU.z)*.75*smoothstep(.35,.6,nz(u*6.).r+vU.z*.3));c=b*wv*irr(vP,N,1.);c+=b*.16*irr(vP,-N,1.);c+=env(vP,reflect(-V,N),.7)*.02;}
 else{float e=abs(vU.x);vec3 b=vec3(.03,.032,.038)*(.75+.5*step(.5,fract(vU.y*220.+e*2.)));b=mix(b,vec3(.70,.06,.03),smoothstep(.03,.0,abs(e-.82)-.05));c=shade(b,N,vP,V,.95,.02,.9);}
 o=pack(c);}`;
/* the hall: floor, block, backdrop, lamps */
const VS_ROOM=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aK;uniform mat4 uVP;out vec3 vP,vN;flat out float vK;void main(){vP=aP;vN=aN;vK=aK;gl_Position=uVP*vec4(aP,1.);}`;
const FS_ROOM=FCOMMON+`in vec3 vP,vN;flat in float vK;layout(location=0)out vec4 o;uniform sampler2D uRf;uniform vec2 uRp;uniform float uMs,uMirror,uWk;
float seg(vec2 p,int d){/* a 7 segment digit in 0..1 by 0..1.8 */const int T[10]=int[10](119,18,93,91,58,107,111,82,127,123);int m=T[d];p-=vec2(.5,.9);float w=.075,o_=0.;vec2 q=p;
 float h=0.;for(int i=0;i<7;i++){vec2 c;bool hz=i==0||i==3||i==6;if(i==0)c=vec2(0,.80);else if(i==1)c=vec2(-.42,.41);else if(i==2)c=vec2(.42,.41);else if(i==3)c=vec2(0,0);else if(i==4)c=vec2(-.42,-.41);else if(i==5)c=vec2(.42,-.41);else c=vec2(0,-.80);vec2 e=abs(p-c);float l=hz?max(e.x-.33,e.y-w):max(e.y-.33,e.x-w);l=hz?max(l,e.x+e.y-.38):max(l,e.x+e.y-.38);if(((m>>(6-i))&1)==1)h=max(h,smoothstep(.02,-.01,l));else o_=max(o_,smoothstep(.02,-.01,l));}return h+o_*.035;}
void main(){int k=int(vK+.5);vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 P=vP,c;vec2 sf=abs(N.y)>.5?P.xz:abs(N.x)>.5?P.zy:P.xy;float n=nz(sf*.11).r,n2=nz(sf*.63).g,n3=nz(sf*3.1).b;
 if(k==0){/* polished concrete with the tow track, yellow lines and tyre marks */vec3 b=vec3(.235,.24,.245)*(.72+.35*n+.22*n2+.10*n3);float D=length(uEye-P);float az=abs(P.z);float j=min(abs(fract(P.x/4.+.5)-.5)*4.,1.);b*=mix(.55,1.,smoothstep(.0,.012+D*.001,j));
  float ln=smoothstep(.0,-.008,abs(az-1.45)-.045)*step(-30.,P.x)*step(P.x,-.0+.0);b=mix(b,vec3(.80,.52,.02)*(.7+.35*n2),ln*.92*(1.-.4*smoothstep(.55,.7,n3)));float tr=smoothstep(.0,-.004,az-.07);b=mix(b,vec3(.03),tr*step(P.x,0.));b=mix(b,vec3(.35),smoothstep(.0,-.004,abs(az-.085)-.012)*step(P.x,0.));
  float hz=smoothstep(.0,-.01,max(P.x+.0,-P.x-.55))*smoothstep(.0,-.01,az-1.95);b=mix(b,mix(vec3(.018),vec3(.82,.55,.02),step(.5,fract((P.x+P.z)*1.6)))*(.75+.3*n2),hz*.95);
  float tick=smoothstep(.006,.003,abs(fract(P.x*2.+.5)-.5)*.5)*step(abs(az-1.62),.09)*step(P.x,-.55)*step(-8.,P.x);b=mix(b,vec3(.75),tick*.8);b*=1.-.45*smoothstep(.10,.02,abs(az-.775))*smoothstep(.35,.75,nz(vec2(P.x*.05,P.z*2.)).r)*step(P.x,0.);
  float ro=.16+.30*n2;c=b*irr(P,vec3(0,1,0),1.);vec3 R=reflect(-V,vec3(0,1,0));float f=fres(V.y,.05);vec3 rf;if(uMirror>.5){vec2 u=gl_FragCoord.xy*uRp;float lod=1.2+2.2*n2;float a=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 px=uRp*exp2(lod)*1.1;rf=vec3(0);for(int i=0;i<4;i++){float t=a+float(i)*1.5708;vec3 q=textureLod(uRf,u+vec2(cos(t),sin(t)*2.)*px,lod).rgb;rf+=q/max(1.-max(q.r,max(q.g,q.b)),.02);}rf*=.25;}else rf=env(P,R,.12);c+=rf*f*(1.-.5*n2)*.9;}
 else if(k==1){/* the block */vec3 b=vec3(.36,.355,.34)*(.70+.40*n+.18*n2);vec2 u=abs(N.x)>.5?P.zy:abs(N.y)>.5?P.xz:P.xy;vec2 e=abs(fract(u*vec2(.8,.8)+vec2(.5,.0))-.5);if(abs(N.x)>.5||abs(N.z)>.5){float hole=length((fract(u*vec2(1.6,1.6)+.5)-.5)/1.6);b*=mix(.35,1.,smoothstep(.016,.020,hole));}if(abs(N.x)>.5&&P.y>1.42){b=mix(vec3(.018),vec3(.85,.56,.02),step(.5,fract((P.z+P.y)*2.2)))*(.8+.3*n2);}else if(abs(N.x)>.5){/* scale painted on the face */float g=max(smoothstep(.004,.002,abs(fract(P.z*2.+.5)-.5)*.5),smoothstep(.004,.002,abs(fract(P.y*2.+.5)-.5)*.5));b=mix(b,vec3(.07),g*.6);}c=shade(b,N,P,V,.85,.03,smoothstep(-.1,.25,P.y)*.5+.5);}
 else if(k==2){/* measuring board */vec2 u=P.xy*10.,fw=fwidth(u)+1e-5,e=abs(fract(u+.5)-.5);vec2 l1=clamp((.012+fw-e)/fw,0.,1.)*clamp(.024/fw,.0,1.);float g=max(l1.x,l1.y);vec2 u2=P.xy*2.,f2=fwidth(u2)+1e-5,e2=abs(fract(u2+.5)-.5);vec2 l2=clamp((.005+f2-e2)/f2,0.,1.)*clamp(.012/f2,.35,1.);float g2=max(l2.x,l2.y);vec3 b=mix(vec3(.60,.62,.61),vec3(.12,.15,.17),max(g*.45,g2*.85));for(int i=0;i<6;i++){vec2 m=mark(P.xy-vec2(-4.75+float(i)*1.75,2.2),.085);b=mix(b,mix(vec3(.015),vec3(.95,.64,.02),m.x),m.y);}c=b*(irr(P,N,1.)*.72+.05)+env(P,reflect(-V,N),.8)*.02;}
 else if(k==3){/* the clock */vec2 u=vec2(-(P.x+4.4),P.y-2.86);float a=0.;float ms=max(uMs,0.);int A=int(floor(ms+.0001)),F=int(floor(fract(ms+.0001)*10.));float s=.20;vec2 q=(u+vec2(.70,.19))/s;int d[4]=int[4](A/100%10,A/10%10,A%10,F);for(int i=0;i<4;i++){float x0=float(i)*1.28+(i==3?.35:0.);vec2 p=q-vec2(x0,0.);if(p.x>-.05&&p.x<1.05&&p.y>-.1&&p.y<1.9)a=max(a,seg(p,d[i]));}a=max(a,smoothstep(.12,.09,length(q-vec2(3.92,.08))));vec2 z=(u-vec2(.47,-.19))/.10;a=max(a,.0);c=vec3(.008)+vec3(1.,.20,.03)*a*5.5+env(P,reflect(-V,N),.05)*.03;}
 else if(k==4){c=vec3(1.,.985,.95)*(9.+5.*rig(P.xz,.02));}
 else if(k==5){c=shade(vec3(.05,.053,.057),N,P,V,.5,.04,.8);}
 else if(k==6){/* far walls */float g=stripe(P.y,4.6,5.1,.01)*step(.12,fract((P.x+P.z)*.25));vec3 b=vec3(.085,.095,.105)*(.85+.3*n);b*=mix(.75,1.,smoothstep(.0,.03,abs(fract(P.x*.33+P.z*.33)-.5)*2.-.02));c=b*(irr(P,N,1.)*.8+.08)+vec3(.85,.93,1.)*1.5*g*exp(-abs(P.x)*.03);}
 else if(k==7){/* steel pole */c=metal(vec3(.55,.56,.58)*(.8+.3*n2),N,P,V,.35,.9);float b=step(.5,fract(P.y*1.6))*step(P.y,2.);c=mix(c,shade(mix(vec3(.02),vec3(.85,.56,.02),b),N,P,V,.4,.04,.9),step(P.y,1.9));}
 else if(k==8){/* crash cushion */vec2 u=abs(N.x)>.5?P.zy:abs(N.y)>.5?P.xz:P.xy;vec2 f=fract(u*vec2(16.6,16.6));float h=smoothstep(.0,.12,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));vec3 b=vec3(.90,.57,.02)*(.65+.5*n2);c=shade(b*mix(.45,1.,h),N,P,V,.5,.045,.9);}
 else c=shade(vec3(.3),N,P,V,.6,.04,1.);
 o=pack(c);}`;
/* bits: glass, paint chips, coolant. Each flight is worked out from the moment it left, so time can run either way */
const VS_BIT=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in vec4 i0;/* place, when (ms) */layout(location=4)in vec4 i1;/* speed, size */layout(location=5)in vec4 i2;/* kind, seed, floor time, x limit */uniform mat4 uVP,uW;uniform float uMs;out vec3 vP,vN;flat out vec2 vK;
void main(){float t=(uMs-i0.w)*.001;if(t<0.){gl_Position=vec4(2.,2.,2.,1.);return;}float dr=i2.x>2.5?5.:1.1;float tf=i2.z;float s=min(t,tf);float e=(1.-exp(-s*dr))/dr;vec3 p=i0.xyz+i1.xyz*e;p.y-=4.9*s*s;if(t>tf){float u=t-tf;p.xz+=i1.xz*.25*(1.-exp(-u*5.))/5.;p.y=i1.w*.3+max(0.,1.1*u*(i2.y-.2)-4.9*u*u);}p.y=max(p.y,i1.w*.3);p.x=min(p.x,i2.w);
 float a=i2.y*40.+min(t,tf+.3)*(18.+60.*fract(i2.y*17.)),b=i2.y*77.+min(t,tf+.3)*(10.+40.*fract(i2.y*31.));mat3 A=mat3(cos(a),sin(a),0,-sin(a),cos(a),0,0,0,1),B=mat3(1,0,0,0,cos(b),sin(b),0,-sin(b),cos(b));vec3 sc=i2.x<.5?vec3(1.,.8,.55):i2.x<1.5?vec3(1.,.12,.7):i2.x<2.5?vec3(1.,.3,1.3):vec3(.8);vec3 q=B*A*(aP*sc*i1.w)+p;q=(uW*vec4(q,1.)).xyz;vP=q;vN=mat3(uW)*(B*A*(aN/sc));vK=i2.xy;gl_Position=uVP*vec4(q,1.);}`;
const FS_BIT=FCOMMON+`in vec3 vP,vN;flat in vec2 vK;layout(location=0)out vec4 o;uniform vec3 uPaint;void main(){vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 R=reflect(-V,N),c;if(vK.x<.5){c=env(vP,R,.02)*(fres(dot(N,V),.10))*1.6+env(vP,normalize(-V+N*.35),.1)*.55*vec3(.86,1.,.95)+.02;}else if(vK.x<1.5){vec3 b=fract(vK.y*7.)<.55?uPaint:vec3(.5);c=shade(b,N,vP,V,.12,.05,1.);}else if(vK.x<2.5)c=shade(vec3(.022),N,vP,V,.35,.05,1.);else{c=env(vP,R,.02)*fres(dot(N,V),.05)+vec3(.10,.95,.35)*irr(vP,N,1.)*.55;}o=pack(c);}`;
/* dust and smoke: soft round puffs */
const VS_PUFF=COMMON+`layout(location=0)in vec2 aP;layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;uniform mat4 uVP,uW;uniform vec3 uR,uU;uniform float uMs,uCab;out vec2 vU;out vec3 vP;flat out vec4 vA;void main(){float t=(uMs-i0.w)*.001,life=i2.z;if(t<0.||t>life){gl_Position=vec4(2.,2.,2.,1.);return;}float dr=9.;vec3 p=i0.xyz+i1.xyz*(1.-exp(-t*dr))/dr;p.y+=.10*t;p.x=min(p.x,i2.w)+(i2.x>.5?uCab:0.);float s=i1.w*(.35+2.6*(1.-exp(-t*14.)));p=(uW*vec4(p,1.)).xyz;vP=p;vU=aP;vA=vec4(i2.xy,t/life,0.);gl_Position=uVP*vec4(p+(uR*aP.x+uU*aP.y)*s,1.);}`;
const FS_PUFF=FCOMMON+`in vec2 vU;in vec3 vP;flat in vec4 vA;layout(location=0)out vec4 o;void main(){float r=length(vU);if(r>1.)discard;float n=nz(vU*.13+vA.y).r,n2=nz(vU*.37+vA.y*3.).g;float a=smoothstep(1.,.1,r+(n-.5)*1.1)*smoothstep(.25,.8,n*.6+n2*.55)*pow(1.-vA.z,1.4)*(vA.x<.5?.34:.26);vec3 b=vA.x<.5?vec3(.46,.44,.41):vec3(.80,.80,.78);vec3 c=b*(irr(vP,vec3(0,1,0),1.)*.7+.10);vec4 q=pack(c);o=vec4(q.rgb*a,a);}`;
const VS_FULL=`#version 300 es
layout(location=0)in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,1.,1.);}`;
const FS_AO=FCOMMON+`in vec2 vU;out vec4 o;uniform sampler2D uD;uniform mat4 uIP;uniform vec2 uPx;uniform float uPr;
ivec2 mx;vec3 vp(ivec2 q){q=clamp(q,ivec2(0),mx);float z=texelFetch(uD,q,0).r;vec4 a=uIP*vec4((vec2(q)+.5)*uPx*2.-1.,z*2.-1.,1.);return a.xyz/a.w;}
void main(){mx=textureSize(uD,0)-1;ivec2 c=clamp(ivec2(gl_FragCoord.xy)*2,ivec2(1),mx-1);vec3 p=vp(c);float D=-p.z;if(D>40.){o=vec4(1);return;}vec3 r=vp(c+ivec2(1,0)),l=vp(c-ivec2(1,0)),u=vp(c+ivec2(0,1)),b=vp(c-ivec2(0,1));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(b.z-p.z)?u-p:p-b;vec3 n=normalize(cross(dx,dy));
 float R=clamp(D*.045,.05,.5);float a=6.283*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));float oc=0.;float sr=min(R/D*uPr,.14)/uPx.x;
 for(int i=0;i<12;i++){float k=(float(i)+.5)/12.;float an=a+float(i)*2.399;vec3 q=vp(c+ivec2(floor(vec2(cos(an),sin(an))*sr*k+.5)))-p;float d=length(q);oc+=max(0.,dot(n,q)/max(d,1e-3)-.07)*smoothstep(R*1.6,R*.3,d);}
 o=vec4(clamp(1.-oc*.17,0.,1.));}`;
const FS_DOWN=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uFirst;
vec3 g(vec2 u){vec3 c=texture(uA,u).rgb;if(uFirst>.5){c=c/max(1.-max(c.r,max(c.g,c.b)),.0025);float m=max(c.r,max(c.g,c.b));c=min(c,vec3(30.));c/=1.+m*.03;}return c;}
void main(){vec3 c=g(vU)*.25;c+=(g(vU+uPx*vec2(1,1))+g(vU+uPx*vec2(-1,1))+g(vU+uPx*vec2(1,-1))+g(vU+uPx*vec2(-1,-1)))*.125;c+=(g(vU+uPx*vec2(2,0))+g(vU+uPx*vec2(-2,0))+g(vU+uPx*vec2(0,2))+g(vU+uPx*vec2(0,-2)))*.0625;o=vec4(c,1);}`;
const FS_UP=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;void main(){vec3 c=texture(uA,vU).rgb*.25;c+=(texture(uA,vU+uPx*vec2(1,0)).rgb+texture(uA,vU-uPx*vec2(1,0)).rgb+texture(uA,vU+uPx*vec2(0,1)).rgb+texture(uA,vU-uPx*vec2(0,1)).rgb)*.125;c+=(texture(uA,vU+uPx).rgb+texture(uA,vU-uPx).rgb+texture(uA,vU+uPx*vec2(1,-1)).rgb+texture(uA,vU+uPx*vec2(-1,1)).rgb)*.0625;o=vec4(c,1);}`;
const FS_FINAL=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uB,uAO,uD;uniform vec2 uPx,uHp,uZn;uniform float uEx,uT,uUseV,uDof,uFoc,uFlash;
vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0025);}
vec3 aces(vec3 x){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
float sat(float x){return clamp(x,0.,1.);}float dist(vec2 u){float z=texture(uD,u).r*2.-1.;return uZn.y/(z+uZn.x);}
void main(){vec3 c=un(texture(uA,vU).rgb);
 if(uDof>0.){/* lens blur: things far from the focus go soft */float d=dist(vU);float k=clamp((d-uFoc)/d*uDof,-1.,1.);float R=abs(k)*13.;if(R>.6){float a=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=c;float w=1.;float asp=uPx.x/uPx.y;for(int i=0;i<22;i++){float q=sqrt((float(i)+.5)/22.);float t=a+float(i)*2.399;vec2 u=vU+vec2(cos(t),sin(t))*q*R*uPx*(1./(uPx.y*1080.));float d2=dist(u);float k2=abs(clamp((d2-uFoc)/d2*uDof,-1.,1.))*13.;float g=d2>d-.15?1.:sat(k2/R);vec3 e=min(un(texture(uA,u).rgb),vec3(24.));s+=e*g;w+=g;}c=s/w;}}
 float ao=1.;if(uUseV>.5){ao=0.;for(int i=0;i<4;i++)ao+=texture(uAO,vU+(vec2(i&1,i>>1)*2.-1.)*uHp*.5).r*.25;}float lu=dot(c,vec3(.3,.6,.1))*uEx;c*=mix(ao,1.,smoothstep(.8,2.4,lu));
 c+=texture(uB,vU).rgb*.020;c*=uEx;c+=uFlash;vec2 p=vU-.5;c*=1.-dot(p,p)*.55;c=aces(c*1.15);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.10);c+=(fract(sin(dot(gl_FragCoord.xy+uT*13.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;o=vec4(clamp(c,0.,1.),1);}`;
