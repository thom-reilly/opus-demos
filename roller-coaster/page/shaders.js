'use strict';
/* The drawing programs that run on the graphics card. Sky, sun, shadows, sea and paint are all worked out here: there are no image files. */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp isampler2D;precision highp sampler3D;precision highp sampler2DArrayShadow;precision highp sampler2DArray;
#define PI 3.14159265
uniform sampler2D uNz,uSky;uniform vec3 uEye,uSun,uSunC,uAmbU,uAmbH,uAmbD;uniform float uNight,uT,uFogD,uGlowC,uClock,uClip;uniform vec4 uHeadP,uHeadD;uniform sampler2D uGl;
vec4 nzs(vec2 u){u=u*256.+.5;vec2 i=floor(u),f=u-i;return textureLod(uNz,(i+f-.5)/256.,0.);}
float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sat(float x){return clamp(x,0.,1.);}
vec3 skyL(vec3 d){float v=.5+.5*sign(d.y)*sqrt(abs(d.y));return texture(uSky,vec2(atan(d.z,d.x)/(2.*PI)+.5,v)).rgb;}
vec3 fogIt(vec3 c,vec3 p){vec3 v=p-uEye;float L=length(v);v/=max(L,.001);float H=220.;float k=v.y/H;float a=exp(-max(uEye.y,0.)/H);float od=uFogD*a*(abs(k*L)<1e-3?L:(1.-exp(-clamp(k*L,-20.,20.)))/k);od+=L*uFogD*.12;float f=1.-exp(-od);
 vec3 s=skyL(normalize(vec3(v.x,.035+max(v.y,0.)*.6,v.z)));float g=max(dot(v,uSun),0.);s+=uSunC*.018*pow(g,6.);return mix(c,s,f);}
vec4 pack(vec3 c){c=clamp(c,0.,900.);return vec4(c/(1.+max(c.r,max(c.g,c.b))),1.);}
vec4 packM(vec3 c,float m){vec4 q=pack(c);q.a=m;return q;}
`;
const SHADOW=`uniform sampler2DArrayShadow uSh;uniform mat4 uSM[2];uniform vec2 uSB;
float shadow(vec3 p,vec3 n){for(int i=0;i<2;i++){float tx=i==0?uSB.x:uSB.y;vec4 q=uSM[i]*vec4(p+n*tx*1.6,1.);vec3 s=q.xyz*.5+.5;if(all(greaterThan(s.xy,vec2(.012)))&&all(lessThan(s.xy,vec2(.988)))&&s.z<1.){float b=i==0?.0004:.0009;float r=0.;vec2 e=vec2(1.15/float(textureSize(uSh,0).x));
 r+=texture(uSh,vec4(s.xy+e*vec2(-.9,-.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.4,-.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.9,.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(-.4,.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy,float(i),s.z-b));return r*.2;}}return 1.;}
vec3 amb(vec3 n){float u=n.y*.5+.5;vec3 a=mix(uAmbD,uAmbU,u*u*(3.-2.*u));return mix(a,uAmbH,.45*(1.-abs(n.y)));}
/* light from the park's own lamps, added up once on a map seen from above, plus the train's headlight */
vec3 lamps(vec3 p,vec3 n){vec3 g=texture(uGl,p.xz/720.+.5).rgb;g*=g*24./(1.+max(p.y-3.,0.)*.03);vec3 c=g*(.55+.45*abs(n.y))*uNight;vec3 d=p-uHeadP.xyz;float L=length(d);d/=max(L,.01);float k=smoothstep(.80,.97,dot(d,uHeadD.xyz))*uHeadP.w*11./(20.+L*L*.10);c+=vec3(1.,.90,.72)*k*(.25+.75*sat(-dot(n,d)));return c;}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=sat(dot(n,h)),d=nh*nh*(a2-1.)+1.;float D=a2/max(PI*d*d,1e-6);float nv=sat(dot(n,v))+1e-3,nl=sat(dot(n,l));float k=a*.5;return D*nl/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)+1e-4);}
vec3 lit(vec3 alb,vec3 N,vec3 P,vec3 V,float ro,float sp,float ao){float ndl=sat(dot(N,uSun)),sh=ndl>0.?shadow(P,N):0.;vec3 c=alb*(amb(N)*ao+uSunC*ndl*sh*.32+lamps(P,N));vec3 R=reflect(-V,N);float f=sp+(1.-sp)*pow(1.-sat(dot(N,V)),5.)*(1.-ro);vec3 rc=skyL(normalize(vec3(R.x,abs(R.y)*.92+.03,R.z)));rc*=mix(.45,1.,smoothstep(-.3,.1,R.y));c+=rc*f*(1.-ro*.75);c+=uSunC*sh*min(ggx(N,V,uSun,max(ro,.09)),40.)*sp*1.1;return c;}
vec3 heat(float g){/* negative blue, one g white, then yellow, orange, red */return g<0.?mix(vec3(.20,.62,1.),vec3(.06,.18,1.),sat(-g*.7)):g<1.?mix(vec3(.20,.62,1.),vec3(.88,.92,.90),g):g<3.?mix(vec3(.88,.92,.90),vec3(1.,.78,.05),(g-1.)*.5):g<4.6?mix(vec3(1.,.78,.05),vec3(1.,.36,.02),(g-3.)/1.6):mix(vec3(1.,.36,.02),vec3(1.,.01,.04),sat((g-4.6)/1.2));}
`;
/* every solid thing: a mesh, a 3x4 matrix and a colour. The colour's 4th number is the material plus how far along the track it stands */
const VS_OBJ=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aK;layout(location=3)in vec4 m0;layout(location=4)in vec4 m1;layout(location=5)in vec4 m2;layout(location=6)in vec4 iC;uniform mat4 uVP;uniform float uBuilt;out vec3 vP,vN,vL;flat out vec4 vC;flat out float vS;out float vK;
void main(){float fr=fract(iC.w),mt=floor(iC.w);vec3 l=aP;vec3 a=vec3(m0.x,m1.x,m2.x),b=vec3(m0.y,m1.y,m2.y),c=vec3(m0.z,m1.z,m2.z),t=vec3(m0.w,m1.w,m2.w);vec3 w=a*l.x+b*l.y+c*l.z+t;if(mt==7.){float k=length(l)*.9;w.xz+=vec2(sin(uT*1.1+t.x),cos(uT*.9+t.z))*.05*k*k*(.5+.5*sin(uT*2.3+l.x*3.+t.z));}
 if(mt==10.)w.y+=.02*sin(uT*2.+t.x*9.);vP=w;vN=normalize(cross(b,c)*aN.x+cross(c,a)*aN.y+cross(a,b)*aN.z);vL=l;vC=vec4(iC.rgb,mt);vS=fr;vK=aK;gl_Position=uVP*vec4(w,1.);if(fr>0.&&fr*1.0101>uBuilt)gl_Position=vec4(2.,2.,2.,1.);}`;
const FS_OBJ=COMMON+SHADOW+`in vec3 vP,vN,vL;flat in vec4 vC;flat in float vS;in float vK;layout(location=0)out vec4 o;uniform float uTrainS,uMask;
void main(){if(vP.y<uClip)discard;int mt=int(vC.w+.5),k=int(vK+.5);vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 alb=vC.rgb,em=vec3(0);float ro=.6,sp=.04,ao=1.;float n=texture(uNz,vP.xz*.21+vP.y*.17).r,n2=texture(uNz,vP.xy*1.7+vP.z).g;
 if(mt==1){ro=.28;sp=.05;alb*=.92+.12*n;}else if(mt==2){float g=texture(uNz,vec2(vL.x*.9+vS*91.,(vL.y+vL.z)*.35+vC.r*7.)).r;alb*=.72+.5*g;ro=.8;}
 else if(mt==3){float on=uNight;em=vC.rgb*mix(.16,8.,on);if(vS>0.){float ph=fract(vS*24.-uT*.55);em*=.35+1.3*smoothstep(.55,1.,ph);float d=abs(vS*1.0101-uTrainS);em*=1.+4.*exp(-d*d*9000.);}o=packM(fogIt(em+alb*.3*amb(N),vP),1.);return;}
 else if(mt==4){/* crash test dummy */ro=.5;sp=.05;if(k==1){vec3 q=abs(vL);float w=max(max(q.x,q.y),q.z);}alb*=.88+.18*n2;}
 else if(mt==5){float s=step(.5,fract((vL.x+.5)*5.));alb=mix(vC.rgb,vec3(.86,.82,.72),s);if(abs(vN.y)<.2&&vL.y<0.)alb*=.8;ro=.9;em=alb*.16*uNight;}
 else if(mt==6){/* town: windows */vec2 u=abs(N.x)>.5?vP.zy:vP.xy;vec2 c=u/vec2(2.6,3.1);vec2 f=fract(c);vec2 id=floor(c);float w=step(.24,f.x)*step(f.x,.76)*step(.25,f.y)*step(f.y,.78)*step(abs(N.y),.5);float fw=sat(2.-max(fwidth(c.x),fwidth(c.y))*2.2);alb*=.85+.25*n;alb=mix(alb,mix(vec3(.09,.12,.15),vec3(.16,.18,.20),n),w*fw);ro=mix(.9,.15,w*fw);sp=mix(.03,.10,w*fw);em=vec3(1.,.66,.32)*w*step(.45,h2(id+vC.r*31.))*uNight*1.3;if(N.y>.5)alb=vec3(.36,.17,.11)*(.7+.6*n);}
 else if(mt==7){float th=sat(dot(-V,uSun));alb*=.55+.9*n;vec3 c=lit(alb,N,vP,V,.8,.02,.8);c+=alb*uSunC*shadow(vP,vec3(0))*.10*(.35+th*th*2.5);o=packM(fogIt(c,vP),1.);return;}
 else if(mt==13){alb=k==1?vec3(.86,.82,.74):alb;ro=.85;em=alb*uNight*.25;alb*=.9+.15*n;}
 else if(mt==14){/* a dummy's head: yellow and black targets at the temples, two eyes, a flat mouth */ro=.42;sp=.05;vec3 q=vL*2.;float r=length(q.xy);if(abs(q.z)>.6&&r<.55){alb=q.x*q.y>0.?vec3(.03):vec3(.95,.62,.03);if(r>.46)alb=vec3(.03);}if(q.x>0.&&(length((vec2(abs(q.z)-.34,q.y-.12))*vec2(1.,.75))<.13||(abs(q.y+.42)<.045&&abs(q.z)<.30)))alb=vec3(.03);}
 else if(mt==8){ro=.7;alb*=.9+.2*n2;}else if(mt==9){ro=.22;sp=.55;}
 else if(mt==11){em=vC.rgb*mix(.05,2.2,uNight);}
 else if(mt==12){/* the train */ro=.16;sp=.06;if(k==1){alb=vec3(.035);ro=.55;}else if(k==2){alb=vec3(.55);ro=.25;sp=.5;}else if(k==3){alb=vec3(.045,.045,.05)*(1.+.6*n2);ro=.75;}else if(k==4){alb=vec3(.9,.85,.7);em=vec3(1.,.88,.62)*mix(.3,9.,uNight);}else if(k==5){alb=vec3(.92,.88,.78);}}
 float hg=vP.y<8.?mix(.6,1.,sat((vP.y-1.5)/6.)):1.;vec3 c=lit(alb,N,vP,V,ro,sp,ao*hg)+em;o=packM(fogIt(c,vP),uMask>.5?0.:1.);}`;
const VS_RAIL=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aS;/* along the track 0..1, which tube */uniform mat4 uVP;uniform float uBuilt;out vec3 vP,vN;out float vS;flat out float vK;void main(){vP=aP;vN=aN;vS=aS.x;vK=aS.y;gl_Position=uVP*vec4(aP,1.);if(aS.x>uBuilt)gl_Position=vec4(uVP*vec4(aP,1.)).xyww+vec4(0.,0.,1.,0.);}`;
const FS_RAIL=COMMON+SHADOW+`in vec3 vP,vN;in float vS;flat in float vK;layout(location=0)out vec4 o;uniform sampler2D uG;uniform float uShowG,uBuilt;uniform vec3 uPaint;void main(){if(vP.y<uClip||vS>uBuilt)discard;vec3 N=normalize(vN),V=normalize(uEye-vP);float g=texture(uG,vec2(vS,.5)).r;vec3 al=vK<.5?mix(uPaint,vec3(.52),.0):uPaint*.92;vec3 em=vec3(0);if(uShowG>0.){vec3 h=heat(g);h*=h;al=mix(al,h*.9,uShowG);em=h*uShowG*mix(.16,.55,uNight);}vec3 c=lit(al,N,vP,V,vK<.5?.22:.34,.05,1.)+em;o=packM(fogIt(c,vP),1.);}`;
const FS_DEPTH=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1);}`;
const VS_GROUND=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP;out vec3 vP,vN;void main(){vP=aP;vN=aN;gl_Position=uVP*vec4(vP,1.);}`;
const FS_GROUND=COMMON+SHADOW+`in vec3 vP,vN;layout(location=0)out vec4 o;uniform sampler2D uRf;uniform vec2 uRp;
void main(){if(vP.y<uClip)discard;vec3 V=normalize(uEye-vP),N=normalize(vN);vec2 p=vP.xz;float D=length(uEye-vP),far=smoothstep(300.,1200.,D);float n=mix(texture(uNz,p*.013).r,.5,far),n2=mix(texture(uNz,p*.17).g,.5,far),n3=mix(texture(uNz,p*.9).b,.5,smoothstep(20.,90.,D));
 float bt=.5+.5*sin(uT*.45+p.x*.02);float wl=.18+.42*bt+.5*(texture(uNz,vec2(p.x*.02,uT*.012)).r-.5);
 vec3 sand=mix(vec3(.46,.37,.25),vec3(.56,.46,.32),n)*(.80+.25*n2+.25*n3);float wet=1.-smoothstep(wl,wl+.55,vP.y);sand=mix(sand,vec3(.17,.135,.095)*(.8+.4*n2),wet*.9);
 vec3 gr=mix(vec3(.055,.095,.026),vec3(.13,.145,.045),n)*(.65+.7*n2)*(.7+.6*n3);float sh_=vP.y+(n-.5)*.5;vec3 alb=mix(sand,gr,smoothstep(2.75,2.97,sh_)*step(.5,1.));
 float pr=smoothstep(.6,.0,abs(p.y-52.)-7.);{float bw=fract(p.y*2.2);float jt=smoothstep(.0,.06,bw)*smoothstep(1.,.94,bw);float sd=h2(vec2(floor(p.y*2.2),floor(p.x*.23+h1(floor(p.y*2.2))*9.)));vec3 w=mix(vec3(.30,.21,.13),vec3(.42,.32,.22),sd)*(.75+.5*texture(uNz,vec2(p.x*.05,p.y*2.)).r);w*=mix(1.,jt,.65*(1.-smoothstep(40.,160.,D)));alb=mix(alb,w,pr);}
 float ex=abs(p.x+12.);float rd=smoothstep(4.,3.4,abs(p.y-96.));alb=mix(alb,vec3(.07)*(.8+.4*n2),rd);if(vP.y>14.)alb=mix(alb,vec3(.05,.075,.03)*(.6+.8*n),smoothstep(12.,24.,vP.y));
 vec3 c=lit(alb,N,vP,V,mix(.95,.35,wet),.02,1.);vec3 rf=texture(uRf,gl_FragCoord.xy*uRp).rgb;rf=rf/max(1.-max(rf.r,max(rf.g,rf.b)),.002);if(uClip<-50.)c=mix(c,rf,wet*(.05+.75*pow(1.-sat(V.y),4.)));
 float fo=smoothstep(.10,.0,abs(vP.y-wl+.02)-.03*n2)*step(.35,n3+n2*.4);c=mix(c,vec3(.8)*(amb(N)+uSunC*.12),fo*.55*step(vP.y,1.2));o=packM(fogIt(c,vP),1.);}`;
const VS_SEA=COMMON+`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=vec3(aP.x*9000.,0.,aP.z*9000.);gl_Position=uVP*vec4(vP,1.);}`;
/* the sea: rolling bumps, a real mirror picture of everything above it, and the sun broken into glitter */
const FS_SEA=COMMON+SHADOW+`in vec3 vP;layout(location=0)out vec4 o;uniform sampler2D uRf,uHm;uniform vec2 uRp;
vec2 wv(vec2 p,vec2 d,float l,float t){float k=6.2832/l;float a=dot(d,p)*k-sqrt(9.8*k)*t;float s=.5+.5*sin(a);return d*cos(a)*s;}
void main(){vec2 p=vP.xz;vec3 E=uEye-vP;float D=length(E);vec3 V=E/D;float t=uT;vec2 g=vec2(0);float f1=1.-smoothstep(150.,900.,D),f2=1.-smoothstep(40.,260.,D);
 g+=.055*wv(p,normalize(vec2(.3,1.)),23.,t)+.05*wv(p+7.,normalize(vec2(-.5,1.)),13.7,t)+.045*wv(p,normalize(vec2(.9,.7)),8.1,t);g+=f1*(.05*wv(p,normalize(vec2(-.2,1.)),4.3,t)+.05*wv(p+3.,normalize(vec2(.7,1.)),2.9,t));
 vec2 q=p*.11;g+=f1*.20*(vec2(texture(uNz,q+t*vec2(.013,.021)).r,texture(uNz,q*1.03+.4+t*vec2(-.017,.012)).g)-.5);g+=f2*.16*(vec2(texture(uNz,p*.43+t*vec2(.05,-.03)).b,texture(uNz,p*.41+.7+t*vec2(-.04,.05)).a)-.5);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));float F=.02+.98*pow(1.-sat(dot(N,V)),5.);F=mix(F,.02+.98*pow(1.-sat(V.y),5.)*.62,.5*smoothstep(100.,900.,D));
 vec2 u=gl_FragCoord.xy*uRp;vec2 of=vec2(N.x,N.z)*vec2(.55,.75)*min(1.,26./D+.10);of.y=-abs(of.y)*sign(1.);vec3 r=texture(uRf,clamp(u+of,vec2(.002),vec2(.998))).rgb;r=r/max(1.-max(r.r,max(r.g,r.b)),.002);
 float dep=max(0.,-texture(uHm,p/vec2(1600.)+.5).r);if(abs(p.x)>790.||abs(p.y)>790.)dep=9.;float dk=1.-exp(-dep*.55);float sh=shadow(vP,vec3(0,1,0));vec3 L=amb(vec3(0,1,0))+uSunC*sat(uSun.y)*(.35+.65*sh)*.32+lamps(vP,vec3(0,1,0))*.7;vec3 body=mix(vec3(.30,.27,.18),vec3(.010,.060,.072),dk)*L;float ss=pow(sat(dot(-V,uSun)),3.)*.0;
 vec3 c=mix(body,r,F);float ro=mix(.10,.22,smoothstep(20.,600.,D));vec3 Nl=normalize(vec3(-g.x*1.3,1.,-g.y*1.3));c+=uSunC*mix(.25,1.,sh)*min(ggx(Nl,V,uSun,ro),60.)*.022;
 float bt=texture(uNz,p*.05+t*.01).r;float su=sin(dep*3.4+t*1.1+bt*7.+p.x*.03);float fo=smoothstep(.72,1.,su)*smoothstep(1.9,.2,dep)*smoothstep(.35,.62,texture(uNz,p*.33+t*.02).g+.2*bt);fo+=smoothstep(.22,.0,dep)*.7*texture(uNz,p*.5).r;c=mix(c,vec3(.78,.80,.80)*(L*.95),sat(fo)*.75);
 vec2 hz=-V.xz/max(length(V.xz),1e-4);c=fogIt(c,vP);c=mix(c,skyL(vec3(hz.x,.008,hz.y)),smoothstep(2500.,7800.,D));o=packM(c,1.);}`;
/* spray and dust: every drop's flight is worked out from the moment it left */
const VS_SPRAY=COMMON+`layout(location=0)in vec2 aP;layout(location=3)in vec4 i0;/* where, when */layout(location=4)in vec4 i1;/* speed, size */layout(location=5)in vec4 i2;/* kind, seed */uniform mat4 uVP;uniform vec3 uR,uU;out vec2 vU;out vec3 vP;flat out vec4 vA;void main(){float t=uClock-i0.w,life=i2.x<.5?2.6:4.5;if(t<0.||t>life){gl_Position=vec4(2.,2.,2.,1.);return;}float dr=i2.x<.5?.5:2.2,k=(1.-exp(-t*dr))/dr;vec3 p=i0.xyz+vec3(i1.x*k,0.,i1.z*k);p.y+=i2.x<.5?i1.y*k-4.6*t*t:i1.y*k*.7;float s=i1.w*(1.+t*(i2.x<.5?1.1:1.3));if(p.y<-s){gl_Position=vec4(2.,2.,2.,1.);return;}vP=p;vU=aP;vA=vec4(i2.x,i2.y,t/life,0.);gl_Position=uVP*vec4(p+(uR*aP.x+uU*aP.y)*s,1.);}`;
const FS_SPRAY=COMMON+SHADOW+`in vec2 vU;in vec3 vP;flat in vec4 vA;layout(location=0)out vec4 o;void main(){float r=length(vU);if(r>1.)discard;float n=texture(uNz,vU*.16+vA.y).r,n2=texture(uNz,vU*.5+vA.y*3.).g;float a=smoothstep(1.,.15,r+(n-.5)*.9)*smoothstep(.2,.75,n*.6+n2*.6)*pow(1.-vA.z,vA.x<.5?.85:1.3)*(vA.x<.5?.95:.5);vec3 al=vA.x<.5?vec3(1.25,1.30,1.32):vec3(.55,.45,.32);vec3 c=al*(amb(vec3(0,1,0))*1.25+uSunC*.27*(.55+.45*vU.y)*shadow(vP,vec3(0))+lamps(vP,vec3(0,1,0)));c+=uSunC*.05*pow(sat(dot(normalize(vP-uEye),uSun)),6.);vec4 q=pack(fogIt(c,vP));o=vec4(q.rgb*a,a);}`;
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
  vec2 q=d.xz/(y+.13);float w=nzs(q*.031+uT*.00035).r*.55+nzs(q*.083-uT*.0005).g*.3+nzs(q*.21).r*.15;float cl=smoothstep(.50-.06*uCloud+.10*smoothstep(.25,.9,d.y),.74,w)*smoothstep(.0,.16,d.y);
  float w2=nzs((q+uSun.xz*.35)*.031+uT*.00035).r*.55+nzs((q+uSun.xz*.35)*.083-uT*.0005).g*.3+.075;float lit=sat(.62+(w-w2)*5.);float g=max(dot(d,uSun),0.);vec3 cc=uSunC*(.06+.27*lit+.30*pow(g,14.))+uAmbU*(.40+.45*lit)+vec3(.0115,.0105,.0125)*uGlowC;c=mix(c,cc,cl*.66);
  vec2 cq=q*vec2(.012,.05);float ci=smoothstep(.52,.8,nzs(cq*4.+.37).r*.7+nzs(cq*11.).g*.3)*smoothstep(.05,.4,d.y);c+=uSunC*ci*.035;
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
float sat(float x){return clamp(x,0.,1.);}
uniform mat4 uRe;uniform float uMb,uGray,uFull;
void main(){vec4 s0=texture(uA,vU);vec3 c=un(s0.rgb);float ao=1.;if(uUseV>.5){ao=0.;for(int i=0;i<4;i++)ao+=texture(uAO,vU+(vec2(i&1,i>>1)*2.-1.)*uHp*.5).r*.25;}float lu=dot(c,vec3(.3,.6,.1))*uEx;c*=mix(ao,1.,smoothstep(.9,2.6,lu));
 /* smear along the way the camera moved; the train you sit in stays sharp */
 if(uMb>0.&&s0.a>.5){float z=texture(uD,vU).r;vec4 q=uRe*vec4(vU*2.-1.,z*2.-1.,1.);vec2 v=(vU-(q.xy/q.w*.5+.5))*uMb;float L=length(v);v*=min(1.,.07/max(L,1e-5));if(L>.0012){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;vec3 s=c;float w=1.;for(int i=0;i<10;i++){vec2 u=vU+v*((float(i)+.5+j)/10.-.5);vec4 t=texture(uA,u);float k=t.a;s+=un(t.rgb)*k;w+=k;}c=s/w;}}
 c+=texture(uB,vU).rgb*uBl;c*=uEx;vec2 p=vU-.5;c*=1.-dot(p,p)*.5;c=aces(c*1.2);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.12);
 /* blood leaving the eyes: colour goes first, then the edges */
 if(uGray>0.){float r=length(p*vec2(1.25,1.));c=mix(c,vec3(l),sat(uGray*1.7));c*=1.-smoothstep(mix(1.1,.10,uGray),mix(1.6,.42,uGray),r)*sat(uGray*1.5);}
 c+=(fract(sin(dot(gl_FragCoord.xy+uT*13.,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;o=vec4(clamp(c,0.,1.),1);}`;
