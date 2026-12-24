'use strict';
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp samplerCube;precision highp sampler2DArrayShadow;
#define PI 3.14159265
uniform sampler2D uNz,uSky;uniform vec3 uEye,uSun,uSunC,uAmbU,uAmbH,uAmbD;uniform float uNight,uT,uFogD,uGlowC;
vec4 nzs(vec2 u){u=u*256.+.5;vec2 i=floor(u),f=u-i;f=f*f*f*(f*(f*6.-15.)+10.);return textureLod(uNz,(i+f-.5)/256.,0.);}
float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sat(float x){return clamp(x,0.,1.);}
vec3 skyL(vec3 d){float v=.5+.5*sign(d.y)*sqrt(abs(d.y));return texture(uSky,vec2(atan(d.z,d.x)/(2.*PI)+.5,v)).rgb;}
vec3 fogIt(vec3 c,vec3 p){vec3 v=p-uEye;float L=length(v);v/=max(L,.001);float H=330.;float k=v.y/H;float a=exp(-max(uEye.y,0.)/H);float od=uFogD*a*(abs(k*L)<1e-3?L:(1.-exp(-clamp(k*L,-20.,20.)))/k);od+=L*uFogD*.12;float f=1.-exp(-od);
 vec3 s=skyL(normalize(vec3(v.x,.035+max(v.y,0.)*.6,v.z)));float g=max(dot(v,uSun),0.);s+=uSunC*.018*pow(g,6.);s+=vec3(.0155,.0105,.0085)*uGlowC;return mix(c,s,f);}
vec4 pack(vec3 c){c=clamp(c,0.,900.);return vec4(c/(1.+max(c.r,max(c.g,c.b))),1.);}
`;
const SHADOW=`uniform sampler2DArrayShadow uSh;uniform mat4 uSM[3];uniform vec3 uSB;
float shadow(vec3 p,vec3 n){for(int i=0;i<3;i++){float tx=i==0?uSB.x:i==1?uSB.y:uSB.z;vec4 q=uSM[i]*vec4(p+n*tx*1.7,1.);vec3 s=q.xyz*.5+.5;if(all(greaterThan(s.xy,vec2(.012)))&&all(lessThan(s.xy,vec2(.988)))&&s.z<1.){float b=i==0?.00012:.0002;float r=0.;vec2 e=vec2(1.15/2048.);
 r+=texture(uSh,vec4(s.xy+e*vec2(-.9,-.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.4,-.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.9,.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(-.4,.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy,float(i),s.z-b));return r*.2;}}return 1.;}
vec3 amb(vec3 n,vec3 p){float u=n.y*.5+.5;vec3 a=mix(uAmbD,uAmbU,u*u*(3.-2.*u));a=mix(a,uAmbH,.45*(1.-abs(n.y)));a+=vec3(.105,.062,.030)*uGlowC*(1.15-u)*exp(-max(p.y,0.)/70.)+vec3(.020,.015,.012)*uGlowC*(1.-.5*u);return a;}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=sat(dot(n,h)),d=nh*nh*(a2-1.)+1.;float D=a2/max(PI*d*d,1e-6);float nv=sat(dot(n,v))+1e-3,nl=sat(dot(n,l));float k=a*.5;return D*nl/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)+1e-4);}
`;
/* every piece of the tower, cranes, machines, people and cars */
const VS_PIECE=COMMON+`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;
layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;layout(location=6)in vec4 i3;layout(location=7)in vec4 i4;
uniform mat4 uVP,uG[8];uniform float uDay,uSway;
out vec3 vP,vN,vL,vS,vX,vCol;out vec4 vVc;flat out vec4 vI;flat out vec3 vJ;
void main(){float birth=i1.w,q=clamp((uDay-birth)/max(i2.z,.0001),0.,1.);int kind=int(i0.w+.5);
 if(uDay<birth||uDay>=i4.x){gl_Position=vec4(2.,2.,2.,0.);return;}
 vec3 a=i0.xyz,b=i1.xyz,X=b-a;float L=length(X);X/=max(L,1e-5);vec3 up=abs(X.y)>.985?vec3(0,0,1):vec3(0,1,0);vec3 Z=normalize(cross(X,up)),Y=cross(Z,X);
 float e=1.-q;e=e*e*e;vec3 off=vec3(0);vec3 S=vec3(L,i2.y,i2.x);
 if(kind==1)off=vec3(sin(i2.w*6.28)*1.5*e,e*1.5,cos(i2.w*6.28)*1.5*e);
 else if(kind==2)off.y=0.;
 else if(kind==3){off=Z*e*5.*(i4.w<-.5?1.:1.)+vec3(0,e*3.,0);}
 else if(kind==4)S.x*=1.-e;
 vec3 l=aP;vec3 p;
 if(kind==2){p=a+X*l.x*S.x+Y*l.y*S.y+Z*l.z*S.z;float base=min(a.y,b.y)-(abs(X.y)>.985?0.:S.y*.5);p.y=base+(p.y-base)*max(1.-e,.001);}
 else p=a+off+X*l.x*S.x+Y*l.y*S.y+Z*l.z*S.z;
 vec3 n=normalize(X*aN.x/max(S.x,1e-3)+Y*aN.y/max(S.y,1e-3)+Z*aN.z/max(S.z,1e-3));
 int g=int(i4.y+.5);if(g>0){p=(uG[g]*vec4(p,1.)).xyz;n=mat3(uG[g])*n;X=mat3(uG[g])*X;}
 if(g!=6){float k=clamp(p.y/330.,0.,1.3);p.x+=uSway*k*k;}
 vP=p;vN=n;vL=l*S;vS=S;vX=X;vVc=aC;vCol=i3.rgb;vI=vec4(i3.w,i2.w,i4.z,i4.w);vJ=vec3(birth,uDay-birth,float(g));gl_Position=uVP*vec4(p,1.);}`;
const FS_PIECE=COMMON+SHADOW+`
in vec3 vP,vN,vL,vS,vX,vCol;in vec4 vVc;flat in vec4 vI;flat in vec3 vJ;layout(location=0)out vec4 o;uniform samplerCube uCube;uniform float uDay,uSlice,uWork,uTod;
vec3 ref(vec3 r){vec3 p=vec3(vP.x,vP.y-150.,vP.z);float b=dot(p.xz,r.xz),c=dot(p.xz,p.xz)-240.*240.,A=max(dot(r.xz,r.xz),1e-4);float t=(-b+sqrt(max(b*b-A*c,0.)))/A;t=min(t,1400.);vec3 k=textureLod(uCube,p+r*t,0.).rgb;return k/max(1.-max(k.r,max(k.g,k.b)),.002);}
float line1(float x,float w,float fw){float d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+fw,d))*min(1.,w*2./max(fw,1e-4)+.2);}
vec3 room(vec3 V,vec3 N,vec3 X,float fl,float seed,out float lit){
 float idx=vI.w,k=floor(idx/3.),rw=vS.x*3.,rh=vS.y,rd=6.5;vec2 id=vec2(k+seed*0.,fl);float hs=h2(id+seed*17.3);
 vec3 d=vec3(dot(-V,X),-V.y,max(dot(V,N),.02));vec3 q=vec3((idx-3.*k)*vS.x+vL.x,vL.y+vS.y*.5,0.);
 vec3 t=vec3(d.x>0.?(rw-q.x)/max(d.x,1e-3):q.x/max(-d.x,1e-3),d.y>0.?(rh-.45-q.y)/max(d.y,1e-3):(q.y-.1)/max(-d.y,1e-3),rd/d.z);
 float m=min(t.x,min(t.y,t.z));m=max(m,0.);vec3 h=q+d*m;
 float on=step(1205.+155.*pow(fl/73.,.9)+h1(hs*77.)*45.,uDay)*step(hs,.80+.2*step(vI.z,2.5));float work=(1.-smoothstep(1180.,1260.,uDay))*step(.62,hs);
 vec3 lc=mix(vec3(1.,.56,.24),vec3(1.,.78,.52),h1(hs*31.));lit=on;
 vec3 wall=mix(vec3(.50,.42,.34),vec3(.62,.62,.60),h1(hs*13.));vec3 c;float dep=h.z/rd;
 if(m==t.y&&d.y>0.){float s=smoothstep(.10,.0,abs(fract(h.z/2.1)-.5)-.10)*smoothstep(.42,.36,abs(fract(h.x/1.5)-.5));c=vec3(.55)*(.35+.3*(1.-dep))+vec3(6.)*s;}
 else if(m==t.y){c=mix(vec3(.18,.17,.17),vec3(.28,.2,.13),step(.6,hs))*(.8-.3*dep);}
 else if(m==t.z){float w=step(.5,h1(floor(h.x/1.5)+hs*50.));c=wall*(.55+.45*smoothstep(0.,rh,h.y));c*=mix(1.,.62+.38*step(h.y,2.2),w*.5);c+=vec3(.5,.42,.3)*step(abs(h.y-1.9),.35)*step(abs(fract(h.x/2.2)-.5),.22)*step(.55,h1(hs*7.));}
 else c=wall*(.75-.3*dep)*(.6+.4*h.y/rh);
 float zf=2.1;if(zf/d.z<m){vec3 f=q+d*(zf/d.z);float cell=floor(f.x/1.5);float r=h1(cell+hs*91.);float desk=step(f.y,1.15)*step(.45,r)+step(length((f.xy-vec2((cell+.5)*1.5,1.32))*vec2(1.,.85)),.17)*step(.8,r)+step(length((f.xy-vec2((cell+.5)*1.5,.9))*vec2(1.,.45)),.22)*step(.8,r);if(desk>.5&&f.y>.2)c=mix(vec3(.05,.05,.06),vec3(.16,.12,.09),r)*1.2;}
 return c*(lc*on*(1.1+1.5*h1(hs*43.))+vec3(1.,.72,.42)*work*.22*uNight+(uAmbU+uAmbH)*.20);}
void main(){vec3 N=normalize(gl_FrontFacing?vN:-vN),V=normalize(uEye-vP);int mt=int(vI.x+.5);
 bool tower=vJ.z<.5&&mt!=9;
 if(uSlice>.5&&tower&&vP.z>(abs(vP.x)<8.&&vP.y>.5?-4.1:.02)&&abs(vP.x)<35.&&vP.z<30.&&vP.y<uSlice&&mt!=6)discard;
 bool cut=uSlice>.5&&tower&&!gl_FrontFacing&&(mt==2||mt==3||mt==10);
 vec3 alb=mix(vVc.rgb,vCol,step(.75,vVc.a));float ro=.8,sp=.04;vec3 em=vec3(0);vec3 wp=vP;
 if(vVc.a>.2&&vVc.a<.3){em=vVc.rgb*(1.2+10.*uNight);alb=vVc.rgb*.4;}
 float net=1.;float nz=texture(uNz,vP.xz*.05+vP.y*.037).r;
 float inFl=0.;
 if(mt==1){float fp=smoothstep(vI.w,vI.w+9.,uDay+nz*8.-4.);vec3 st=vCol*(.72+.5*texture(uNz,vL.xz*.13+vI.y*7.).r);st=mix(st,vec3(.29,.13,.07),.45*smoothstep(.5,.75,texture(uNz,vL.xy*.21+vI.y).g));float g=texture(uNz,(vL.xy+vL.zx)*1.7).r;alb=mix(st,vec3(.50,.49,.46)*(.75+.5*g),fp*step(0.,vI.w));ro=mix(.5,.95,fp);sp=mix(.10,.03,fp);
  float bolt=smoothstep(.55,.50,min(vL.x,vS.x-vL.x))*(1.-fp);alb=mix(alb,vec3(.38,.36,.34),bolt*.6);}
 else if(mt==2){float wet=1.-smoothstep(1.,14.,vJ.y);alb=vCol*(.82+.3*nz)*(.9+.2*texture(uNz,vP.xy*.31+vP.zy*.17).g);if(abs(N.y)<.5){float hh=dot(vP.xz,vec2(N.z,-N.x));alb*=1.-.28*line1(hh/2.4,.012,fwidth(hh/2.4))-.22*line1(vP.y/1.2,.012,fwidth(vP.y/1.2));}alb*=1.-.5*wet;ro=mix(.85,.35,wet);sp=.04;}
 else if(mt==3){float c=dot(vP.xz,abs(vX.x)>.5?vec2(1,0):vec2(0,1));float r=fract(c/.3);float f=fwidth(c/.3);alb=vec3(.50,.52,.54)*(1.-(.4*smoothstep(.45,.55,r))*sat(1.-f*1.5)-.18*sat(f*1.5));ro=.38;sp=.35;}
 else if(mt==5){em=vCol*(vI.w>0.?vI.w:4.)*mix(.18,1.,uNight);alb=vCol*.5;}
 else if(mt==6){vec2 u=vL.xy;vec2 g=abs(fract(u/.22)-.5);float f=max(fwidth(u.x),fwidth(u.y))/.22;net=mix(step(.36,max(g.x,g.y)),.34,smoothstep(.25,.8,f));if(net<.05)discard;alb=vCol;N=faceforward(N,-V,N);ro=.9;}
 else if(mt==7){alb=vCol*(.7+.6*nz);ro=.6;sp=.12;}
 else if(mt==8){alb=vCol*(.8+.4*texture(uNz,vL.xy*vec2(.02,.7)).g);}
 else if(mt==10){vec2 g=abs(fract(vP.xz/1.2)-.5);alb=N.y>.5?vec3(.20,.19,.19)*(.9+.2*nz):vec3(.52,.52,.51);}
 else if(mt==11){ro=.25;sp=.05;bool gl=vVc.a>.05&&vVc.a<.15;if(gl){alb=vec3(.02,.025,.03);ro=.08;}if(vVc.a>.35&&vVc.a<.45){em=vec3(1.,.93,.80)*(.5+11.*uNight);}if(vVc.a>.45&&vVc.a<.55){em=vec3(1.,.05,.02)*(.25+4.*uNight);}}
 else if(mt==12){float r=length((vL.xz-vec2(vS.x*.5,0.))/vec2(vS.x*.5,vS.z*.5));o=vec4(vec3(1.,.88,.68)*.05*uNight*pow(max(1.-r,0.),2.),0.);return;}
 else if(mt==13){float n=texture(uNz,vP.xz*.17+vP.y*.11).r;alb=vCol*(.55+.9*n);if(vVc.a<.75)alb=vVc.rgb;ro=.95;sp=.02;}
 if(cut){vec3 c=mt==2?vec3(.55,.53,.50):vec3(.42,.41,.40);alb=c;N=vec3(0,0,1);}
 /* light strings on open floors, office lights on finished ones, seen when you slice it open */
 float fl=vI.z;if(tower&&fl>-.5&&fl<74.&&(mt==1||mt==2||mt==3||mt==10||mt==0||mt==8)){float open=smoothstep(0.,12.,uDay-(290.+8.*fl+24.));float d=max(abs(vP.x),abs(vP.z));float cz=smoothstep(11.5,9.5,d),og=dot(N.xz,vP.xz)/max(length(vP.xz),1.);float sd=mix(smoothstep(.15,-.5,og),smoothstep(-.3,.4,og),cz);inFl=open*(abs(N.y)>.5?(N.y>0.?.75:1.):.10+.9*sd);}
 float done=smoothstep(1205.+155.*max(fl,0.)/73.,1240.+155.*max(fl,0.)/73.,uDay);
 float sh=dot(N,uSun)>0.?shadow(vP,N):0.;float ndl=sat(dot(N,uSun));
 if(mt==4){ /* curtain wall */
  float fr=vVc.a;vec3 X=normalize(vX);float F0=.10;
  if(fr>.75){ /* glass leaf of the panel */
   float v=vL.y+vS.y*.5;float lit;vec2 q=vec2(vL.x,v);float fw=fwidth(v)+1e-3;
   float span=smoothstep(.95+fw,.95-fw,v);float cr=step(200.,vI.z);
   vec3 rn=normalize(N+vec3(h1(vI.y*91.)-.5,h1(vI.y*37.)-.5,h1(vI.y*53.)-.5)*.014*(1.-.85*smoothstep(500.,1300.,length(uEye-vP))));vec3 R=reflect(-V,rn);R.y=mix(R.y,abs(R.y),step(vP.y,4.));
   float f=F0+(1.-F0)*pow(1.-sat(dot(N,V)),5.);f=max(f,.10+.30*(1.-uNight));f=min(f,.92);
   if(vL.z<-.02){vec3 dv=-V;vec3 k=mix(ref(dv),(uAmbH+uAmbD)*.4,step(dv.y,-.3));k=mix(k*.8,alb*amb(N,vP),span)+vec3(1.,.8,.55)*done*uNight*.03;o=pack(k);return;}
   vec3 rc=ref(R);vec3 in_=vec3(0);if(cr<.5){in_=room(V,N,X,vI.z,floor(vI.y*8.),lit);}else{in_=vec3(1.,.62,.27)*(5.*smoothstep(1330.,1400.,uDay)*uNight*(.35+.65*smoothstep(0.,1.,1.-abs(vP.y-326.)/40.)))+(uAmbU+uAmbH)*.2;f*=.75;}
   vec3 gt=mix(vec3(.72,.86,.90),vec3(.95,.92,.86),uNight);vec3 c=in_*gt*(1.-f)+rc*f*vec3(.86,.95,1.02);
   vec3 sc=vec3(.10,.115,.125)*(amb(N,vP)+uSunC*ndl*sh*.32)+rc*f*.75;c=mix(c,sc,span);
   vec3 H=normalize(V+uSun);c+=uSunC*sh*min(pow(sat(dot(rn,H)),900.)*26.,40.)*f;
   o=pack(fogIt(c,vP));return;}
  alb=vCol;ro=.42;sp=.20;}
 vec3 A=amb(N,vP);vec3 spec=vec3(0);vec3 R=reflect(-V,N);float fz=sp+(1.-sp)*pow(1.-sat(dot(N,V)),5.)*(1.-ro);
 vec3 c=alb*(A+uSunC*ndl*sh*.32);
 c+=skyL(vec3(R.x,abs(R.y)*.9+.05,R.z))*fz*(1.-ro*.8)*.8*step(-.2,R.y);c+=uSunC*sh*min(ggx(N,V,uSun,max(ro,.12)),20.)*sp*.6;
 if(inFl>0.){float w=mix(.30,1.5,done)*uNight*inFl;vec2 lp=abs(fract(vP.xz/8.5)-.5);float pool=.35+.95*exp(-dot(lp,lp)*9.);vec3 lc=mix(vec3(1.,.63,.30),vec3(1.,.72,.44),done);c+=alb*lc*w*pool*1.7;}
 if(uWork>0.&&vJ.z<.5&&vP.y<3.){vec3 l=vec3(0.,9.,0.)-vP;float d=max(abs(vP.x)-34.,abs(vP.z)-28.);c+=alb*vec3(1.,.93,.80)*uWork*1.5*(.35+.65*sat(N.y*.7+.3))*smoothstep(14.,-2.,d);}
 c+=em;o=pack(fogIt(c,vP));o.a=net;}`;
const FS_DEPTH=COMMON+`in vec3 vP,vN,vL,vS,vX,vCol;in vec4 vVc;flat in vec4 vI;flat in vec3 vJ;out vec4 o;uniform float uSlice;void main(){int mt=int(vI.x+.5);if(mt==12||mt==5)discard;if(mt==6&&h2(floor(gl_FragCoord.xy))<.6)discard;if(uSlice>.5&&vJ.z<.5&&vP.z>(abs(vP.x)<8.&&vP.y>.5?-4.1:.02)&&abs(vP.x)<35.&&vP.z<30.&&vP.y<uSlice)discard;o=vec4(1);}`;
/* city blocks */
const VS_CITY=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;layout(location=5)in vec4 i2;uniform mat4 uVP;
out vec3 vP,vN,vL;flat out vec3 vS,vCol;flat out vec2 vK;
void main(){vec3 l=aP*i1.xyz;vP=l+i0.xyz;vN=aN;vL=l;vS=i1.xyz;vCol=i2.rgb;vK=vec2(i0.w,i1.w);gl_Position=uVP*vec4(vP,1.);}`;
const FS_CITY=COMMON+SHADOW+`in vec3 vP,vN,vL;flat in vec3 vS,vCol;flat in vec2 vK;out vec4 o;uniform float uTod,uCheap;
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
 o=pack(fogIt(c,vP));}`;
const FS_CDEPTH=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1);}`;
/* streets, sidewalks, park, rivers */
const VS_GROUND=COMMON+`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=vec3(aP.x*44000.,0.,aP.z*44000.);gl_Position=uVP*vec4(vP,1.);}`;
const FS_GROUND=COMMON+SHADOW+`in vec3 vP;out vec4 o;uniform float uCheap,uDay,uSlice;
float bx(float x,float w,float f){return smoothstep(w+f,w-f,abs(x));}
float dash(float x,float w,float f){float d=abs(fract(x)-.5);return smoothstep(w*.5+f,w*.5-f,d);}
void main(){vec2 p=vP.xz;if(abs(p.x)<34.&&abs(p.y)<28.&&uDay>0.)discard;if(uSlice>.5&&p.y>0.&&abs(p.x)<35.&&p.y<30.)discard;vec3 V=normalize(uEye-vP);vec3 N=vec3(0,1,0);float D=length(uEye-vP);
 float far=smoothstep(2500.,6000.,D),n=mix(texture(uNz,p*.011).r,.5,far),n2=mix(texture(uNz,p*.13).g,.5,far);vec3 alb;float ro=.9,wet=0.;vec3 em=vec3(0);
 bool rw=p.x<-1300.&&p.x>-2300.,re=p.x>1180.&&p.x<1750.;
 bool pk=p.x>-394.&&p.x<36.&&p.y<-968.&&p.y>-2552.;bool isl=p.x>-1300.&&p.x<1180.;
 float ax=mod(p.x-51.+115.,230.)-115.,sz=mod(p.y-40.+40.,80.)-40.;float f=max(fwidth(p.x),fwidth(p.y))*.7;
 if(rw||re){vec2 q=p*.02;vec2 w=vec2(texture(uNz,q+uT*.006).r+texture(uNz,q*3.1-uT*.011).g,texture(uNz,q*1.3+.4-uT*.007).g+texture(uNz,q*2.7+uT*.013).r)-1.;float fl=1./(1.+D*.0006);N=normalize(vec3(w.x*.13*fl,1.,w.y*.13*fl));vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;float F=.03+.97*pow(1.-sat(dot(N,V)),5.);vec3 c=mix(vec3(.012,.028,.032)*(uAmbU*3.+uSunC*.05),skyL(normalize(R)),F);vec3 H=normalize(V+uSun);c+=uSunC*min(pow(sat(dot(N,H)),180.)*3.5,20.)*(.2+F);float sd=rw?min(p.x+2300.,-1300.-p.x):min(p.x-1180.,1750.-p.x);c+=vec3(1.,.62,.30)*uNight*.16*exp(-sd/90.)*(.4+texture(uNz,vec2(p.y*.03,.3)).r);o=pack(fogIt(c,vP));return;}
 float lamp=0.;
 if(pk){float path=smoothstep(.030,.012,abs(texture(uNz,p*.0016+.3).r-.5));float lake=smoothstep(.60,.63,texture(uNz,p*.0011+.13).g);alb=mix(vec3(.055,.095,.030),vec3(.13,.14,.05),n)*(.7+.6*n2);alb=mix(alb,vec3(.36,.32,.26),path*.8);if(lake>.5&&path<.2){vec3 R=reflect(-V,N);float F=.04+.96*pow(1.-sat(dot(N,V)),5.);o=pack(fogIt(mix(vec3(.012,.02,.016)*(uAmbU*3.),skyL(R),F),vP));return;}lamp=path*.25;}
 else if(!isl){float g=smoothstep(.45,.6,n);alb=mix(vec3(.10,.12,.06),vec3(.20,.19,.18),g)*(.7+.6*n2);float r=dash(p.x/90.,.12,f/90.)+dash(p.y/60.,.13,f/60.);lamp=(.30*min(r,1.)+.10*n2)*(1.-smoothstep(3000.,6000.,D));}
 else{float road=max(bx(ax,10.5,f),bx(sz,5.5,f)),cur=max(bx(ax,15.,f),bx(sz,10.,f));
  float cr=texture(uNz,p*.045).r;vec3 as=vec3(.062,.062,.066)*(.75+.5*n2)*(.8+.45*cr);float pat=step(.62,h2(floor(p/vec2(3.4,7.))))*step(.4,n);as=mix(as,as*.62,pat*.6);
  float inA=bx(ax,10.5,.01),inS=bx(sz,5.5,.01);float mk=0.;float fa=max(f,.02);
  float bz=step(12.5,abs(sz)),ba=step(18.,abs(ax));
  mk+=inA*bz*(dash((ax)/3.5,.045+fa*.1,fa/3.5)*step(abs(ax),9.)*dash(p.y/9.,.4,f/9.))*(1.-smoothstep(.3,1.2,f));mk+=inS*ba*bx(sz,.09,fa)*step(.0,1.)*(1.-smoothstep(.3,1.2,f));
  float cw=max(inA*step(6.,abs(sz))*step(abs(sz),9.4)*dash(ax/1.2,.5,f/1.2),inS*step(11.,abs(ax))*step(abs(ax),14.4)*dash(sz/1.2,.5,f/1.2));mk=max(mk,cw*(1.-.55*smoothstep(.3,1.5,f)));as=mix(as,vec3(.52,.52,.49),sat(mk)*(.45+.55*n2));
  vec2 gs=abs(fract(p/1.5)-.5);float jt=smoothstep(.485-f*.4,.5,max(gs.x,gs.y))*(1.-smoothstep(.2,.7,f));vec3 sw=vec3(.29,.285,.275)*(.8+.4*n2)*(1.-.35*jt);vec3 lot=vec3(.12,.115,.11)*(.7+.6*n2);
  alb=mix(mix(lot,sw,cur),as,road);
  vec2 la=vec2(abs(ax)-11.2,mod(p.y+14.,27.)-13.5),ls=vec2(mod(p.x+3.,29.)-14.5,abs(sz)-6.2);lamp=(exp(-dot(la,la)/70.)+.8*exp(-dot(ls,ls)/60.))*cur*1.15+.07*cur;
  wet=road*.4;ro=mix(.9,.6,road);}
 float sh=uSun.y>0.?(uCheap>.5?1.:shadow(vP,N)):0.;
 vec3 A=amb(N,vP);float ao=isl&&!pk?.62+.38*smoothstep(0.,14.,min(abs(abs(ax)-15.),abs(abs(sz)-10.))*step(1.,0.)+7.*max(bx(ax,13.,3.),bx(sz,8.,3.))):1.;
 vec3 c=alb*(A*ao+uSunC*max(uSun.y,0.)*sh*.32);c+=alb*vec3(1.,.66,.33)*lamp*uNight*1.55;
 vec3 R=reflect(-V,N);c+=skyL(R)*wet*.25*pow(1.-sat(V.y),4.);
 c=fogIt(c,vP);vec2 hz=normalize(vP.xz-uEye.xz);c=mix(c,skyL(vec3(hz.x,.006,hz.y))+vec3(.0155,.0105,.0085)*uGlowC,smoothstep(3500.,15000.,D));o=pack(c);}`;
/* the hole: its surface is a function of the day */
const DIG=`uniform float uDig,uPour;uniform sampler2D uNzV;
float nzv(vec2 p){return textureLod(uNz,p,0.).r;}
float dig(vec2 p){float h=0.;float n=(nzv(p*.02)-.5);for(int k=0;k<4;k++){float fr=mix(-46.,46.,clamp(uDig*3.4-float(k)*.8,0.,1.));float e=fr+n*16.+sin(p.y*.2+float(k)*2.)*2.5;h-=5.*smoothstep(1.6,-1.6,p.x-e+float(k)*.4);}
 float rp=mix(0.,-20.,clamp((33.-p.x)/56.,0.,1.));float on=smoothstep(27.6,26.4,p.y)*smoothstep(15.5,18.5,p.y);if(uDig<.93)h=mix(h,max(h,rp),on);else h=mix(h,max(h,mix(rp,-20.,(uDig-.93)/.07)),on);
 float rough=smoothstep(-.5,-5.,h)*(1.-smoothstep(.93,1.,uDig)*.75);h+=(nzv(p*.045)-.5)*1.7*rough+(nzv(p*.21)-.5)*.5*rough;return h;}
`;
const VS_PIT=COMMON+DIG+`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP,vN;void main(){vec2 p=aP.xz*vec2(68.,56.);float h=dig(p);float e=.55;vN=normalize(vec3(dig(p-vec2(e,0))-dig(p+vec2(e,0)),2.*e,dig(p-vec2(0,e))-dig(p+vec2(0,e))));vP=vec3(p.x,h-.02,p.y);gl_Position=uVP*vec4(vP,1.);}`;
const FS_PIT=COMMON+SHADOW+`in vec3 vP,vN;out vec4 o;uniform float uWork,uSlice,uDay;void main(){if(uSlice>.5&&vP.z>0.)discard;vec3 V=normalize(uEye-vP);float n=texture(uNz,vP.xz*.06+vP.y*.05).r,n2=texture(uNz,vP.xz*.31+vP.y*.23).g,n3=texture(uNz,vec2((vP.x+vP.z)*.012,vP.y*.11+vP.x*.01)).r;
 float g=.35;vec3 N=normalize(vN);vec2 b=vec2(texture(uNz,vP.xz*.31+vec2(.012,0)).g-n2,texture(uNz,vP.xz*.31+vec2(0,.012)).g-n2);N=normalize(N-vec3(b.x,0,b.y)*1.3);
 vec3 soil=mix(vec3(.23,.145,.085),vec3(.33,.235,.15),n)*(.7+.6*n2);vec3 rock=mix(vec3(.17,.175,.185),vec3(.34,.33,.32),n3)*(.65+.7*n2);rock=mix(rock,vec3(.42,.36,.30),smoothstep(.66,.72,n)*.5);vec3 top=vec3(.17,.165,.155)*(.7+.6*n2);
 float d=-vP.y;vec3 alb=mix(top,soil,smoothstep(.1,.7,d));alb=mix(alb,rock,smoothstep(6.8,8.6,d+(n-.5)*4.));alb*=1.-.35*smoothstep(.55,.7,texture(uNz,vP.xz*.017).g)*smoothstep(15.,19.,d);
 float sh=dot(N,uSun)>0.?shadow(vP,N):0.;float ao=mix(1.,.55,smoothstep(0.,20.,d));vec3 c=alb*(amb(N,vP)*ao+uSunC*sat(dot(N,uSun))*sh*.32);c+=alb*vec3(1.,.93,.80)*uWork*1.5*sat(N.y*.7+.3);o=pack(fogIt(c,vP));}`;
/* wet concrete of the big pour */
const FS_POUR=COMMON+SHADOW+`in vec3 vP;out vec4 o;uniform float uWork,uSet,uSlice;void main(){if(uSlice>.5&&vP.z>0.)discard;vec3 V=normalize(uEye-vP);vec2 p=vP.xz;float a=texture(uNz,p*.05+uT*.002*(1.-uSet)).r,b=texture(uNz,p*.23).g;vec3 N=normalize(vec3((texture(uNz,p*.12+.01).r-texture(uNz,p*.12-.01).r)*1.2*(1.-uSet*.8),1.,(texture(uNz,p*.12+vec2(0,.02)).g-texture(uNz,p*.12).g)*1.2*(1.-uSet*.8)));
 vec3 alb=mix(vec3(.24,.24,.235),vec3(.46,.455,.44),uSet)*(.85+.3*a)*(.93+.14*b);vec3 R=reflect(-V,N);float F=(.04+.96*pow(1.-sat(dot(N,V)),5.))*(1.-uSet*.85);float sh=uSun.y>0.?shadow(vP,N):0.;vec3 c=alb*(amb(N,vP)*.7+uSunC*max(uSun.y,0.)*sh*.32);c+=alb*vec3(1.,.93,.80)*uWork*1.6;c+=skyL(vec3(R.x,abs(R.y),R.z))*F+vec3(1.,.93,.8)*uWork*F*1.2*smoothstep(.55,.75,a);o=pack(fogIt(c,vP));}`;
const VS_POUR=COMMON+`layout(location=0)in vec3 aP;uniform mat4 uVP;uniform float uLevel;out vec3 vP;void main(){vP=vec3(aP.x*66.,uLevel,aP.z*54.);gl_Position=uVP*vec4(vP,1.);}`;
/* earth section shown when sliced */
const VS_EARTH=COMMON+`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=vec3(aP.x*70.,(aP.z-.5)*36.,-.01);gl_Position=uVP*vec4(vP,1.);}`;
const FS_EARTH=COMMON+`in vec3 vP;out vec4 o;uniform float uDig2;void main(){float d=-vP.y;if(abs(vP.x)<34.&&d<20.)discard;float n=texture(uNz,vP.xy*.05).r,n2=texture(uNz,vP.xy*.4).g,n3=texture(uNz,vec2(vP.x*.012,vP.y*.13+vP.x*.02)).r;vec3 soil=mix(vec3(.20,.125,.07),vec3(.30,.21,.13),n)*(.7+.6*n2),rock=mix(vec3(.15,.155,.165),vec3(.34,.33,.32),n3)*(.7+.6*n2);vec3 a=mix(soil,rock,smoothstep(7.,8.6,d+(n-.5)*3.));a=mix(vec3(.08),a,step(.35,d));o=pack(a*(uAmbH*1.1+uAmbU*.6+uSunC*.10+vec3(.35,.31,.26)*uNight));}`;
const VS_FULL=`#version 300 es
layout(location=0)in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,1.,1.);}`;
/* sunlight scattered through air, worked out for every direction in the sky */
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
/* shafts of light through the steel, and the low cloud bank */
const FS_VOL=COMMON+SHADOW+`in vec2 vU;out vec4 o;uniform sampler2D uD;uniform mat4 uIVP;uniform float uBank,uFr;uniform int uSteps;
void main(){float z=texture(uD,vU).r;vec4 a=uIVP*vec4(vU*2.-1.,z*2.-1.,1.);vec3 e=a.xyz/a.w-uEye;float L=length(e);vec3 d=e/max(L,1e-3);L=min(L,z>=1.?2600.:2600.);
 float t0=0.,t1=L;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFr*.61803);float g=max(dot(d,uSun),0.);float ph=.10+.75*pow(g,8.)+.2*pow(g,2.);vec3 s=vec3(0);float T=1.;int n=uSteps;
 for(int i=0;i<n;i++){float u0=float(i)/float(n),u1=float(i+1)/float(n);float s0=L*u0*u0,s1=L*u1*u1;float t=mix(s0,s1,j),dt=s1-s0;vec3 p=uEye+d*t;if(p.y<-20.)break;
  float b=0.;if(uBank>.01&&p.y>90.&&p.y<250.){vec2 q=p.xz*.00085+vec2(uT*.0011,uT*.0004);float w=nzs(q).r*.6+nzs(q*3.3-uT*.002).g*.28+nzs(q*9.+uT*.004).r*.14;float top=135.+95.*(w-.35)*1.6;b=smoothstep(105.,135.,p.y)*smoothstep(top,top-26.,p.y)*uBank;}
  float dn=1.05e-4*exp(-max(p.y,0.)/160.)+b*.021;float sh=uSun.y>-.01?shadow(p,vec3(0.)):0.;vec3 li=uSunC*sh*mix(ph,.22+.55*pow(g,3.),sat(b*3.))*.42*(b>.0?mix(.55,1.,smoothstep(120.,190.,p.y)):1.)+(b>0.?(uAmbU*.55+uAmbH*.4+vec3(.03,.02,.012)*uGlowC*2.):vec3(0.));float tr=exp(-dn*dt);s+=T*(1.-tr)*li;T*=tr;}
 o=vec4(s,T);}`;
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
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uB,uAO,uVl,uD;uniform vec2 uPx,uHp;uniform float uEx,uBl,uT,uNight,uUseV;
vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0011);}
vec3 aces(vec3 x){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
void main(){vec3 c=un(texture(uA,vU).rgb);vec4 v=vec4(0,0,0,1);float ao=0.;
 for(int i=0;i<4;i++)ao+=texture(uAO,vU+(vec2(i&1,i>>1)*2.-1.)*uHp*.5).r*.25;
 /* the fog is drawn at half size with a dither that repeats every 3 pixels: average 5x5, but not across the edge of a building */
 if(uUseV>.5){float z0=1./max(1.-texture(uD,vU).r,1e-6),w=0.;v=vec4(0);for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 q=vU+vec2(x,y)*uHp;float z=1./max(1.-texture(uD,q).r,1e-6),k=(3.-abs(float(x)))*(3.-abs(float(y)))/(.02+min(abs(z-z0)/min(z,z0),4.));v+=texture(uVl,q)*k;w+=k;}v/=w;}
 float lu=dot(c,vec3(.3,.6,.1))*uEx;ao=mix(ao,1.,smoothstep(.9,2.6,lu));c*=ao;c=c*v.a+v.rgb;c+=(texture(uB,vU).rgb-c*0.)*uBl;c*=uEx;
 vec2 p=vU-.5;c*=1.-dot(p,p)*.55;c=aces(c*1.25);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.10);c+=(fract(sin(dot(gl_FragCoord.xy+uT*13.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;o=vec4(clamp(c,0.,1.),1);}`;
