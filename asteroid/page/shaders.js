'use strict';
/* Every picture the graphics card draws. Kilometres, y up, ground zero of the map at 0,0. */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DShadow;precision highp sampler2DArray;
#define PI 3.14159265
const float RE=6371.;
uniform sampler2D uNz,uSky,uBl;uniform vec3 uEye,uSun,uSunC,uAmbU,uAmbH,uAmbD,uFC;uniform vec4 uFP,uImp;/* impact x, z, burst height, seconds since */uniform float uT,uFogD,uNight,uHi,uFlash;
vec4 nzs(vec2 u){u=u*256.+.5;vec2 i=floor(u),f=u-i;f=f*f*f*(f*(f*6.-15.)+10.);return textureLod(uNz,(i+f-.5)/256.,0.);}
float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sat(float x){return clamp(x,0.,1.);}
vec3 skyL(vec3 d){float v=.5+.5*sign(d.y)*sqrt(abs(d.y));return textureLod(uSky,vec2(atan(d.z,d.x)/(2.*PI)+.5,v),0.).rgb;}
/* height above the ground and distance along it, on a round world */
vec2 pol(vec3 p){vec2 q=p.xz-uImp.xy;float h=length(q),k=h*h+p.y*p.y+2.*RE*p.y;return vec2(h<300.?h*(1.-p.y/RE*.5):RE*atan(h,RE+p.y),k/(sqrt(max(k+RE*RE,0.))+RE));}
vec3 fogIt(vec3 c,vec3 p){vec3 v=p-uEye;float L=length(v);v/=max(L,1e-5);float H=1.1,k=v.y/H,a=exp(-max(uEye.y,0.)/H);float od=uFogD*a*(abs(k*L)<1e-3?L:(1.-exp(-clamp(k*L,-20.,20.)))/k)*(1.-uHi);float f=1.-exp(-od);
 vec3 s=skyL(normalize(vec3(v.x,.035+max(v.y,0.)*.6,v.z)));float g=max(dot(v,uSun),0.);s+=uSunC*.012*pow(g,6.);s+=uFC*uFP.w*uFP.w/(dot(uFP.xyz-p,uFP.xyz-p)+uFP.w*uFP.w)*.05;return mix(c,s,f);}
vec4 pack(vec3 c){c=clamp(c,0.,900.);return vec4(c/(1.+max(c.r,max(c.g,c.b))),1.);}
vec3 amb(vec3 n){float u=n.y*.5+.5;vec3 a=mix(uAmbD,uAmbU,u*u*(3.-2.*u));return mix(a,uAmbH,.45*(1.-abs(n.y)));}
/* what the blast did r km from ground zero: when it came, how hard (Pa), heat (J/m2), rock on the ground (m) */
vec4 bt(float r){float x=clamp(log(max(r,.021)/.02)/13.8155*511.,0.,510.99);int i=int(x);return mix(texelFetch(uBl,ivec2(i,0),0),texelFetch(uBl,ivec2(i+1,0),0),x-float(i));}
vec3 bb(float T){/* colour of something this hot, brightest channel about 1 */T=clamp(T,900.,14000.)/1000.;vec3 c=exp(vec3(14.39)/T*vec3(-1./.61,-1./.55,-1./.46)+14.39/6.6*vec3(1./.61,1./.55,1./.46))*vec3(1.,1.,.96);return c/max(c.r,max(c.g,c.b));}
`;
const LIGHTS=`uniform sampler2DShadow uShS,uShF;uniform mat4 uSMS,uSMF;uniform vec4 uShK;/* texel sizes, on/off */
float shd(sampler2DShadow m,mat4 M,vec3 p,float b,float tx){vec4 q=M*vec4(p,1.);vec3 s=q.xyz/q.w*.5+.5;if(q.w<=0.||any(lessThan(s.xy,vec2(.01)))||any(greaterThan(s.xy,vec2(.99)))||s.z>=1.)return 1.;float r=0.;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*1.6-.8;r+=texture(m,vec3(s.xy+o*tx,s.z-b));}return r*.25;}
float shSun(vec3 p,vec3 n){return uShK.z<.5?1.:shd(uShS,uSMS,p+n*.004,.0006,uShK.x);}
uniform vec4 uBig;/* the rock hanging in the sky: centre, radius */
float shBig(vec3 p,vec3 l){vec3 v=uBig.xyz-p;float t=dot(v,l);if(uBig.w<=0.||t<0.)return 1.;float d=length(v-l*t);return smoothstep(uBig.w*.86,uBig.w*1.08+t*.01,d);}
vec3 sunAt(vec3 p,vec3 n,float w){float d=dot(n,uSun);d=mix(max(d,0.),sat(d*.5+.5),w);return d<=0.?vec3(0.):uSunC*d*shSun(p,n)*shBig(p,uSun);}
/* light from the fireball: a glowing ball of radius w */
vec3 fire(vec3 p,vec3 n,float w){if(uFlash<=0.)return vec3(0.);vec3 v=uFP.xyz-p;float d2=dot(v,v),R=uFP.w;vec3 l=v/sqrt(d2);float nl=dot(n,l),s=min(R*R/d2,1.);nl=mix(max(nl,0.),sat(nl*.5+.5),max(w,s*.6));if(nl<=0.)return vec3(0.);float sh=uShK.w>.5?shd(uShF,uSMF,p+n*.006,.00002,uShK.y):1.;return uFC*nl*R*R/(d2+R*R)*sh;}
`;
/* the land: shared by the ground, and by things standing on it */
const LAND=`
float shoreZ(float x){return 1.5+.34*sin(x*.62+.4)+.16*sin(x*1.7+1.)+.05*sin(x*5.1);}
float riverX(float z){return -3.1+.55*sin(z*.55+.6)+.2*sin(z*1.4);}
/* > 0 on land, < 0 at sea, roughly in km */
float land(vec2 q){float r=length(q);float s=shoreZ(q.x)-q.y;if(r<9.)return s;float f=smoothstep(9.,40.,r);s+=f*(nzs(q*.011+.31).r-.5)*22.;float g=smoothstep(60.,700.,r);if(g>0.){vec2 q1=q*mat2(.848,.530,-.530,.848),q2=q*mat2(.375,-.927,.927,.375);s+=g*((nzs(q*.00042+vec2(.13,.4)).g-.47)*2600.+(nzs(q1*.0017).r+nzs(q2*.00113+.4).b-1.)*620.+(nzs(q2*.0067).b+nzs(q1*.0041+.2).g-1.)*190.*smoothstep(.25,.7,nzs(q1*.0007+.6).r))-g*s*.93;}return s;}
float ridge(vec2 q){float a=.5,s=0.,p=1.;for(int i=0;i<5;i++){float n=1.-abs(nzs(q).r*2.-1.);n*=n;s+=n*a*p;p=sat(n*1.5);q=q*2.07+.17;a*=.5;}return s;}
float hills(vec2 q){float r=length(q*vec2(.8,1.));float m=smoothstep(8.2,19.,r);if(m<=0.)return 0.;float l=land(q);m*=smoothstep(.2,7.,l);if(m<=0.)return 0.;float w=.25+.75*smoothstep(.40,.62,nzs(q*.0052+.7).g);return m*w*(ridge(q*.012+.2)*1.75+.06)*(1.-.5*smoothstep(300.,3000.,r));}
uniform vec4 uCr;/* the hole right now: radius, depth, rim height, 1 = the wide flat kind */
float hole(float r){if(uCr.x<=0.)return 0.;float x=r/uCr.x;float a;if(uCr.w<.5)a=x<1.?-uCr.y+(uCr.y+uCr.z)*pow(x,2.4):uCr.z*pow(x,-3.2);else{a=x<1.?mix(-uCr.y,uCr.z,smoothstep(.52,1.,x)):uCr.z*pow(x,-3.2);a+=uCr.y*.55*exp(-x*x*70.)+uCr.y*.30*exp(-pow((x-.42)*11.,2.));a+=(x<1.&&x>.55?.07*uCr.y*sin(x*70.)*smoothstep(.55,.7,x)*smoothstep(1.,.93,x):0.);}return a;}
`;
const VS_FULL=`#version 300 es
layout(location=0)in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,1.,1.);}`;
/* ---------- buildings. Each has 4 texels: place, size, colour, and what the blast does to it */
const BLD=`uniform sampler2D uBd;uniform float uTm;vec4 bd(int id,int k){return texelFetch(uBd,ivec2((id&255)*4+k,id>>8),0);}
float dropY(vec2 p){vec2 d=p-uImp.xy;return-dot(d,d)/(2.*RE);}
`;
const BOUT=`out vec3 vP,vN,vL,vLN;flat out vec3 vS,vCol;flat out vec4 vK;`;
const VS_BOX=COMMON+LAND+BLD+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in float iId;uniform mat4 uVP;${BOUT}
void main(){int id=int(iId+.5);vec4 a=bd(id,0),b=bd(id,1),c=bd(id,2),d=bd(id,3);if(uTm>=d.x&&d.z>1.5){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 l=aP*b.xyz;l.y+=b.y*.5;vL=l;vLN=aN;vS=b.xyz;vCol=c.rgb;vN=aN;float age=uTm-d.x;vK=vec4(b.w,a.w,age,d.z+.001);
 /* it leans when the wind hits */vec2 rd=normalize(a.xy-uImp.xy+1e-5);float H=l.y+c.w,sw=age>0.?min(d.y*.0004,.03)*exp(-age*.7)*sin(age*3.+.6)*H:0.;
 vP=vec3(a.x+l.x*.001+rd.x*sw*.001,(H)*.001+dropY(a.xy),a.y+l.z*.001+rd.y*sw*.001);gl_Position=uVP*vec4(vP,1.);}`;
const VS_BIT=COMMON+LAND+BLD+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in vec4 i0;layout(location=4)in vec4 i1;uniform mat4 uVP;uniform float uGrow;${BOUT}
vec3 rt(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
void main(){int id=int(i0.w+.5);vec4 a=bd(id,0),b=bd(id,1),c=bd(id,2),d=bd(id,3);float sd=i1.w,age=uTm-d.x-h1(sd*7.)*.10;vec2 rv=a.xy-uImp.xy;float r=length(rv);
 if(uTm<d.x||d.z<1.5||(r<uCr.x*1.03&&age>.05)||r<uImp.w*0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec2 rd=rv/max(r,1e-4);float a1=h1(sd*13.7),a2=h1(sd*31.1),a3=h1(sd*57.3);float ag=max(age,0.),v=d.y*(.35+1.1*a1*a1+.25*a2),td=2.6;float hy=c.w+i0.y;
 float up=min(v*(.04+.42*a3*a3),170.)+a2*2.,g=9.81*(v<9.?.62+.3*a1:1.);float yr=i1.y*.35+a2*min(b.y*.05,7.);float fall=max(hy-yr,0.),tl=(up+sqrt(up*up+2.*g*fall))/g;
 float k=min(ag,tl);float x=v*td*(1.-exp(-max(k-.14*(1.-exp(-k/.14)),0.)/td))+v*.22*(1.-exp(-max(ag-tl,0.)*1.6))*(1.-a2*.7);vec2 sid=vec2(-rd.y,rd.x)*(a2-.5)*(v*.35+5.)*k;
 float y=ag<tl?hy+up*ag-.5*g*ag*ag:yr;vec3 ax=normalize(vec3(-rd.y+a1-.5,(a2-.5),rd.x+a3-.5));float an=k*(.6+min(v*.05,7.)*a1+a3*1.2)*(ag>tl?1.:1.);
 vec3 l0=aP*i1.xyz;vL=l0+i0.xyz;vLN=aN;vS=b.xyz;vCol=c.rgb;vK=vec4(b.w,a.w,ag,2.);vec3 l=rt(l0*mix(1.,.82*uGrow,sat(k)),ax,an);vN=rt(aN,ax,an);
 vec2 o=i0.xz+rd*x+sid;vP=vec3(a.x+(o.x+l.x)*.001,max(y+l.y,-1.)*.001+dropY(a.xy),a.y+(o.y+l.z)*.001);gl_Position=uVP*vec4(vP,1.);}`;
const FS_BLD=COMMON+LIGHTS+`in vec3 vP,vN,vL,vLN;flat in vec3 vS,vCol;flat in vec4 vK;out vec4 o;uniform float uMirror;
float pul(float x,float w,float f){f=max(f,1e-3);float a=x-f*.5,b=x+f*.5,s=(1.-w)*.5;return clamp(((floor(b)*w+clamp(fract(b)-s,0.,w))-(floor(a)*w+clamp(fract(a)-s,0.,w)))/f,0.,1.);}
void main(){if(uMirror>.5&&vP.y<0.)discard;vec3 N=normalize(vN),V=normalize(uEye-vP);int st=int(vK.x+.5);float sd=vK.y,hit=step(0.,vK.z);vec3 alb=vCol,em=vec3(0),glass=vec3(0),n0=vLN;float win=0.;
 float rr=length(vP.xz-uImp.xy);vec4 B=bt(rr);bool skin=abs(n0.x)>.5?abs(abs(vL.x)-vS.x*.5)<.06:abs(n0.z)>.5?abs(abs(vL.z)-vS.z*.5)<.06:(n0.y>0.?vL.y>vS.y-.06:vL.y<.06);
 vec3 S=sunAt(vP,N,0.)*.32,Fi=fire(vP,N,0.);float dead=hit*step(4500.,B.y);
 if(!skin){alb=vec3(.33,.31,.285)*(.7+.6*h1(sd+vK.x));}
 else if(abs(n0.y)<.5&&st<6){float u=abs(n0.x)>.5?vL.z:vL.x,wd=abs(n0.x)>.5?vS.z:vS.x,v=vL.y;
  vec2 cs=st==0?vec2(3.,3.4):st==1?vec2(3.6,3.9):st==2?vec2(1.7,4.1):st==3?vec2(3.0,3.8):st==4?vec2(4.2,3.1):vec2(1.6,3.9);
  vec2 ws=st==0?vec2(.44,.54):st==1?vec2(.52,.66):st==2?vec2(.93,.70):st==3?vec2(.97,.46):st==4?vec2(.62,.60):vec2(.60,.88);
  float n=max(1.,floor((wd-1.)/cs.x+.5));cs.x=(wd-1.)/n;vec2 c=vec2((u+wd*.5-.5)/cs.x,(v-.6)/cs.y),f=fwidth(c),id=floor(c);float edge=step(.5,u+wd*.5)*step(u+wd*.5,wd-.5);
  win=pul(c.x,ws.x,f.x)*pul(c.y,ws.y,f.y)*edge*step(c.y*cs.y+.6,vS.y-1.2);
  float mass=texture(uNz,vL.xy*.02+vL.zy*.017+sd).r;alb*=.82+.36*mass;if(st==1)alb*=.86+.14*pul(c.x-.5,.45,f.x);if(st==4)alb*=1.-.35*pul(c.y-.45,.12,f.y);
  vec3 R=reflect(-V,N);float F=.06+.94*pow(1.-sat(dot(N,V)),5.),g=(st==2||st==5)?max(F,.30):max(F,.12);float hz=smoothstep(.02,.26,R.y+(texture(uNz,vec2(atan(R.z,R.x)*2.3,.5)).r-.5)*.30);
  vec3 q=mix(mix(uAmbH,uAmbD,.5)*.55+uSunC*.03*sat(dot(R*vec3(1,0,1),-uSun)+.4),skyL(normalize(vec3(R.x,max(R.y,.03),R.z))),hz);
  /* the fire in the windows */if(uFlash>0.){vec3 lv=uFP.xyz-vP;float d=length(lv);float cs_=uFP.w/max(d,uFP.w),e=smoothstep(sqrt(max(1.-cs_*cs_,0.))-.05,sqrt(max(1.-cs_*cs_,0.))+.03,dot(R,lv/d));q+=uFC*e*.55;}
  glass=q*g*(st==2?mix(vec3(.75,.95,1.),vec3(1.05,.92,.75),step(.7,sd)):vec3(.9))+vec3(.02,.022,.025)*(uAmbU+uAmbH)*.6;vec3 H=normalize(V+uSun);glass+=S*3.*min(pow(sat(dot(N,H)),300.)*9.,14.)*g;
  float fr=st==4?.40:st==0?.36:.42;float fb=h2(id*vec2(1.,3.1)+sd*97.),fl=h1(id.y*1.7+sd*53.);if(st==2||st==3||st==5)fb=mix(fb,fl,.55);float far=smoothstep(.45,1.1,max(f.x,f.y));float on=mix(step(fb,fr),fr*.6,far);
  vec3 lc=mix(vec3(1.,.56,.23),vec3(1.,.78,.52),h2(id+sd));lc=mix(lc,vec3(.80,.90,1.),step(.86,h1(sd*9.)));float br=.35+1.1*h2(id.yx+sd*3.);em=lc*on*br*uNight*(st==2||st==5?.62:.80)*(1.-dead);
  float br2=dead*(.35+.6*step(.35,h2(id+sd*5.)));glass=mix(glass,vec3(.012)*(uAmbU+S+Fi),br2);}
 else if(n0.y>.5&&skin){float n=texture(uNz,vP.xz*35.+sd).r;alb=mix(mix(vec3(.16,.155,.15),vec3(.40,.39,.37),step(.45,h1(sd*19.))),vec3(.24,.11,.07),step(vS.y,14.)*step(.5,h1(sd*23.)))*(.6+.8*n);vec2 e=vS.xz*.5-abs(vL.xz);alb=mix(alb,vCol*.9,step(min(e.x,e.y),.6));}
 if(st==7){alb=vec3(.4);em=vec3(1.,.04,.02)*3.*uNight*step(vS.y-5.,vL.y)*(.4+.6*step(.5,fract(uT*.6+sd)))*(1.-dead);}
 float sc=sat((B.z-3e5)/1.2e6)*step(0.,uImp.w-.02);alb*=mix(1.,.30,sc*(.6+.4*texture(uNz,vL.xy*.03).g));
 vec3 A=amb(N)*(.62+.38*smoothstep(0.,40.,vP.y*1000.));alb*=mix(.62,1.,sat(hit+uFlash));vec3 c=alb*(A+S+Fi);c=mix(c,glass,win)+em*win+(st==7?em:vec3(0));
 /* things on fire */float hot=hit*sat((B.z-4e5)/6e5)*smoothstep(.66,.86,nzs(vP.xz*3.1+vP.y*4.+vec2(0.,-uT*.05)).g+.06*sin(uT*9.+sd*50.));c+=vec3(1.,.28,.045)*hot*2.2*uNight*smoothstep(.44,.66,nzs(vP.xz*.61+.4).b)*smoothstep(260.,10.,vK.z);
 o=pack(fogIt(c,vP));}`;
const FS_NIL=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1);}`;
/* ---------- the ground: rings that get wider and wider around the impact, all the way round the planet */
const VS_GROUND=COMMON+LAND+`layout(location=0)in vec2 aP;uniform mat4 uVP;uniform float uR0,uRk;out vec3 vP,vN;out vec2 vQ;
float hh(vec2 q,float r){float h=hills(q);if(uCr.x<=0.)return h;vec2 v=(q-uImp.xy)/uCr.x;float x=length(v),b=smoothstep(4.,1.2,x),n=(nzs(v*.23+.2).r-.5)*.26+(nzs(v*.61).g-.5)*.10;return h*smoothstep(uCr.x*.9,uCr.x*1.8+.01,r)+hole(r*(1.+n*b*mix(.35,1.,uCr.w)))+uCr.y*b*((nzs(v*.8+.5).b-.5)*.16+(nzs(v*2.1).r-.5)*.06)*mix(.6,1.,uCr.w);}
void main(){float s=aP.y<=0.?0.:uR0*(exp(aP.y*uRk)-1.);s=min(s,RE*PI*.98);vec2 d=vec2(cos(aP.x),sin(aP.x));vQ=uImp.xy+d*s;float e=max(s*.02,uR0*.5);float h=hh(vQ,s);
 float hr=hh(vQ+d*e,s+e),ht=hh(vQ+vec2(-d.y,d.x)*e,s);vec3 up=vec3(d.x*sin(s/RE),cos(s/RE),d.y*sin(s/RE)),ra=vec3(d.x*cos(s/RE),-sin(s/RE),d.y*cos(s/RE)),ta=vec3(-d.y,0.,d.x);
 vN=normalize(up-ra*(hr-h)/e-ta*(ht-h)/e);vP=vec3(uImp.x+RE*sin(s/RE)*d.x,-2.*RE*pow(sin(s/RE*.5),2.),uImp.y+RE*sin(s/RE)*d.y)+up*(h-.0002);gl_Position=uVP*vec4(vP,1.);}`;
const FS_GROUND=COMMON+LIGHTS+LAND+`in vec3 vP,vN;in vec2 vQ;out vec4 o;uniform sampler2D uMi;uniform vec2 uRes;uniform float uMiOn,uClr,uMirror;uniform vec4 uBase;
vec4 nq(vec2 u){vec2 w=fwidth(u)*256.;float l=log2(max(max(w.x,w.y),1e-6));return l>-.5?textureLod(uNz,u,max(l,0.)):nzs(u);}
float bx(float x,float h,float f){return smoothstep(h+f,h-f,abs(x));}
float cloud(vec2 q){vec2 a1=q*mat2(.848,.530,-.530,.848),a2=q*mat2(.375,-.927,.927,.375);float a=nq(a1*.00047+.1).b*.30+nq(q*.00089+uT*2e-6).r*.24+nq(a2*.0021+.7).g*.20+nq(a1*.0057+.3).g*.13+nq(a2*.019).b*.09+nq(q*.07).r*.05;return smoothstep(.50,.63,a);}
void main(){vec2 q=vQ;float D=length(vP-uEye);vec3 V=(uEye-vP)/D,N=normalize(vN);vec2 rv=q-uImp.xy;float r=length(rv);vec4 B=bt(r);float after=step(B.x,uImp.w)*step(0.,B.x)*step(0.,uImp.w);float f=max(length(fwidth(q)),1e-5);
 float l=land(q),R0=length(q);float n1=nq(q*1.7).r,n2=nq(q*9.).g,n3=nq(q*.09).r;vec3 em=vec3(0);float wet=0.;vec3 alb;
 vec3 up=normalize(vec3(vP.x-uImp.x,vP.y+RE,vP.z-uImp.y));float slope=dot(N,up),ht=pol(vP).y;
 /* open country */float dry=nq(q*.0011+.6).r;vec2 fc=q*mat2(.92,.39,-.39,.92)/vec2(.9,.55),fi=floor(fc);float fr=h2(fi);vec3 fld=mix(vec3(.13,.15,.05),mix(vec3(.24,.19,.09),vec3(.08,.12,.035),fract(fr*7.)),fract(fr*3.));fld=mix(fld,vec3(.13,.135,.055),smoothstep(.2,1.4,f));vec3 wood=vec3(.040,.062,.024)*(.6+.8*n2);
 float wd=smoothstep(.46,.60,nq(q*.11).g*.6+nq(q*.021).b*.4+ht*.4);alb=mix(fld*(.75+.5*n1),wood,wd);alb=mix(alb,vec3(.30,.215,.125)*(.7+.6*n3),smoothstep(.55,.72,dry)*smoothstep(60.,300.,R0));alb=mix(alb,vec3(.17,.155,.14)*(.6+.8*n1),smoothstep(.93,.80,slope)*step(.05,ht));alb=mix(alb,vec3(.42,.44,.47),smoothstep(.85,1.05,ht+n1*.3-.15)*smoothstep(.55,.85,slope)*(1.-smoothstep(2000.,4000.,R0)*.0));alb=mix(alb,vec3(.75,.8,.86),smoothstep(5200.,6600.,-q.y+900.*nq(q*.0006).g));
 /* town */const vec2 BK=vec2(${BLK});vec2 g=q/BK,gi=floor(g),gf=(fract(g)-.5)*BK;float edge=length(q*vec2(1.,1.1)),tn=1.-smoothstep(7.,12.5,edge+(nq(q*.16).r-.5)*7.);tn*=step(.11,l+ .0)*step(.17,abs(q.x-riverX(q.y)));vec2 rd2=BK*.5-abs(gf);float road=max(smoothstep(.0095+f,.0095-f,rd2.x)*min(1.,.0095/max(f,1e-5)),smoothstep(.0080+f,.0080-f,rd2.y)*min(1.,.0080/max(f,1e-5)));float park=max(max(bx(q.x-1.35,.44,f)*bx(q.y+1.55,.62,f),smoothstep(.5+f,.5-f,length(q-vec2(-6.,-3.3)))),smoothstep(.42+f,.42-f,length(q-vec2(5.2,-4.))));
 if(tn>0.){float hb=h2(gi+3.);vec3 lot=mix(vec3(.17,.16,.145),vec3(.12,.135,.07),step(.45,hb)*smoothstep(1.5,3.,edge))*(.7+.6*n2);/* roofs of houses that are only paint */vec2 hc=gf/vec2(.0205,.031)+.5,hi=floor(hc),hf=abs(fract(hc)-.5);float roof=smoothstep(.36+f*30.,.36-f*30.,max(hf.x,hf.y))*step(.2,h2(hi+gi*7.3))*smoothstep(1.4,2.6,edge);roof*=smoothstep(.03,.008,f);lot=mix(lot,mix(vec3(.23,.12,.08),vec3(.20,.20,.20),h2(hi*3.+gi)),roof*.85);vec3 as=vec3(.058,.057,.058)*(.8+.4*n1);vec3 gr=mix(vec3(.050,.085,.026),vec3(.08,.10,.035),n1);vec3 t=mix(lot,as,road);t=mix(t,gr*(.7+.6*n2),park);alb=mix(alb,t,tn);}
 float riv=smoothstep(.075+f,.075-f,abs(q.x-riverX(q.y)))*smoothstep(-14.,-11.,q.y)*step(0.,l);wet=max(smoothstep(f,-f,l),riv);wet*=1.-smoothstep(0.,.02,hole(r)+.0-0.)*step(r,uCr.x*2.);if(uCr.x>0.&&r<uCr.x*1.2)wet=0.;
 float sand=smoothstep(.05,.02,l)*(1.-wet)*(1.-.8*tn);alb=mix(alb,vec3(.42,.36,.26),sand*.8);
 /* lights */float cityL=tn*(1.-park),dead=after*step(3000.,B.y*(.6+.8*h2(gi*1.7)));float major=max(step(abs(rd2.x),.012)*step(.72,h1(floor(q.x/BK.x+.5)*1.7)),step(abs(rd2.y),.012)*step(.72,h1(floor(q.y/BK.y+.5)*2.3+5.)));float lampA=road*(.16+.75*major)*(.45+.8*pow(sat(1.-edge/11.),1.5));float pts=1.;if(f<.006){vec2 lp=gf/.03;vec2 a=abs(fract(lp)-.5);float w=smoothstep(.25,.05,length(a));pts=mix(.30+1.5*w,1.,smoothstep(.002,.006,f));}
 em+=vec3(1.,.50,.17)*lampA*pts*cityL*.62*uNight;em+=vec3(1.,.55,.22)*cityL*.030*uNight;
 {/* cars on the wide roads */float ax=step(h1(gi.y+(gf.y>0.?1.:0.)),.30),lane=smoothstep(.006+f,.0,rd2.y);float s=q.x*(gf.y>0.?1.:-1.);float c=step(.72,h1(floor(s/.028-uT*.5)+gi.y*3.));em+=(gf.y>0.?vec3(1.,.82,.6):vec3(1.,.06,.03))*c*ax*lane*cityL*uNight*1.6*smoothstep(.02,.004,f);}
 /* far towns, for the view from space */if(R0>10.){float pop=smoothstep(.60,.80,nq(q*.0043+.21).b*.55+nq(q*.021+.7).r*.45+.10*smoothstep(90.,5.,abs(l)))*step(0.,l)*smoothstep(.55,.1,ht);pop*=mix(1.,smoothstep(.42,.72,nq(q*.00041+.3).g)*1.4,smoothstep(120.,700.,R0));float dt=smoothstep(.56,.86,nq(q*.19).g*.6+nq(q*.61).r*.4);em+=vec3(1.,.55,.20)*pop*(dt*1.5+.05)*uNight*.75*smoothstep(10.,16.,R0);}
 em*=1.-dead;
 /* what was done to it */float t=max(uImp.w,0.),burn=after*sat((B.z*(.7+.6*n1)-2.2e5)/8e5),crush=after*smoothstep(9e3,5e4,B.y*(.7+.6*n1));alb=mix(alb,vec3(.16,.145,.125)*(.55+.9*n2),crush*.75*(1.-wet));alb*=mix(1.,.20,burn);
 float ej=B.w>0.?smoothstep(.0,1.3,log(1.+B.w*9.*(.35+1.3*nq(vec2(atan(rv.y,rv.x)*1.27,.3+r*.02/max(uCr.x,.01))).r)))*step(0.,uImp.w)*smoothstep(uBase.x,uBase.x*.86,r/max(uCr.x,1e-3)):0.;if(uCr.x>0.){vec2 rq=rv/uCr.x;float ra=nq(rq*.43+.3).g*.5+nq(rq*2.3).r*.3+nq(rq*9.1).b*.2;vec3 rock=mix(vec3(.30,.255,.205),vec3(.115,.10,.09),smoothstep(.2,.8,ra))*(.72+.55*nq(rq*5.3+.6).g);alb=mix(alb,rock,ej);wet*=1.-ej*step(.4,B.w);
  float x=r/uCr.x;if(x<1.4){float k=smoothstep(1.4,1.05,x);alb=mix(alb,rock*.7,k);float hc=uBase.y;float vein=nq(rv/uCr.x*2.3).r*.5+nq(rv/uCr.x*7.).g*.32+nq(rv/uCr.x*19.).b*.18;float hot=sat(hc*1.35-x*.55+(vein-.55)*1.3);em+=bb(900.+1500.*hot)*hot*hot*5.;}}
 em+=vec3(1.,.27,.04)*burn*(1.-wet)*uNight*2.2*smoothstep(.44,.66,nq(q*.61+.4).b)*smoothstep(.62,.84,nq(q*2.7+vec2(0.,uT*.004)).g*.65+nq(q*17.).r*.35+.05*sin(uT*8.+q.x*40.))*smoothstep(320.,20.,t-B.x);
 vec3 S=sunAt(vP,N,0.)*.32,Fi=fire(vP,N,.1);vec3 c;
 if(wet>.5){float w=1.;vec2 rp=(nq(q*2.3+uT*.006).rg+nq(q*7.1-uT*.011).gb+nq(q*23.+uT*.02).rb-1.5)*.085*smoothstep(.6,.004,f)+(nq(q*.31).rg-.5)*.03;vec3 n=normalize(up+vec3(rp.x,0.,rp.y));vec3 R=reflect(-V,n);R.y=abs(R.y);float F=.02+.98*pow(1.-sat(dot(n,V)),5.);vec3 sk=skyL(normalize(vec3(R.x,max(R.y,.012),R.z)));
  if(uMiOn>.5){vec2 u=gl_FragCoord.xy/uRes+vec2(rp.x*.35,-abs(rp.y)*1.4-.002)*min(1.,2.5/D);vec4 m=texture(uMi,clamp(u,vec2(.002),vec2(.998)));vec3 mc=m.rgb/max(1.-max(m.r,max(m.g,m.b)),.0011);sk=mix(sk,mc,m.a*sat(uMiOn));}
  c=vec3(.006,.013,.018)*(uAmbU*2.+S*3.+Fi*1.5)+sk*F;vec3 H=normalize(V+uSun);c+=uSunC*shBig(vP,uSun)*pow(sat(dot(n,H)),260.)*1.6*sat(uSun.y*30.);
  if(uFlash>0.){vec3 lv=uFP.xyz-vP;float d=length(lv);vec3 L=lv/d;float t0=dot(lv,R);vec3 cp=lv-R*max(t0,0.);float cd=length(cp),rad=uFP.w+d*.10;c+=uFC*(F*.9+.02)*exp(-cd*cd/(rad*rad)*2.2);}
  c+=vec3(.9,.95,1.)*after*exp(-max(uImp.w-B.x,0.)*3.)*smoothstep(3e3,3e4,B.y)*(uAmbU+Fi*.3)*.30*(.4+1.2*n1*n2+.3*n2);
 }else c=alb*(amb(N)*.9+S+Fi)+em;
 c=mix(c,c*vec3(.45,.55,.75),0.);
 if(uHi>0.){float cl=cloud(q)*uHi;cl*=1.-smoothstep(uClr*1.06,uClr*.94,r+(n3-.5)*uClr*.12);float cs=cloud(q+uSun.xz*18.)*uHi*.5*(1.-smoothstep(uClr*1.06,uClr*.94,r));c*=1.-cs*.55;float nl=dot(up,uSun);c=mix(c,vec3(.8)*(uSunC*.32*sat(nl*1.1+.10)*(.75+.35*(cloud(q-uSun.xz*9.)-.5))+uAmbU*.7*smoothstep(-.12,.1,nl)+uAmbU*.03+uFC*uFP.w*uFP.w/(dot(uFP.xyz-vP,uFP.xyz-vP)+uFP.w*uFP.w)*.8),cl*.88);}
 o=pack(fogIt(c,vP));}`;
const VS_ROCK=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP,uRot;uniform vec4 uAt;out vec3 vP,vN,vL;void main(){vL=aP;vP=mat3(uRot)*aP*uAt.w+uAt.xyz;vN=mat3(uRot)*aN;gl_Position=uVP*vec4(vP,1.);}`;
const FS_ROCK=COMMON+LIGHTS+`in vec3 vP,vN,vL;out vec4 o;uniform vec3 uMat;uniform float uHeat,uMirror;uniform vec4 uAt;uniform sampler3D uN3;uniform vec3 uHd;
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);float e=.012;vec3 p=vL*1.0;
 #define NN(q) (textureLod(uN3,(q)*2.1,0.).r*.5+textureLod(uN3,(q)*5.7,0.).g*.3+textureLod(uN3,(q)*14.,0.).b*.17+textureLod(uN3,(q)*37.,0.).r*.03)
 float a=NN(p);vec3 gr=vec3(NN(p+vec3(e,0,0))-a,NN(p+vec3(0,e,0))-a,NN(p+vec3(0,0,e))-a)/e;N=normalize(N-(gr-N*dot(gr,N))*.05);
 float ice=uMat.x,iron=uMat.y;vec3 alb=mix(vec3(.135,.118,.100),vec3(.17,.14,.115),a)*(.55+1.0*a);alb=mix(alb,vec3(.50,.62,.72)*(.45+.9*a),ice);alb=mix(alb,vec3(.20,.165,.14)*(.5+a),iron);alb=mix(alb,vec3(.05,.045,.04),ice*smoothstep(.55,.7,textureLod(uN3,p*1.3,0.).a));
 vec3 S=uSunC*max(dot(N,uSun),0.)*.42*smoothstep(-.12,.10,dot(normalize(vN),uSun)+.02);vec3 A=amb(N)*.95+vec3(1.,.55,.25)*.045*uNight*sat(-N.y)*smoothstep(6.,1.,uAt.y-uAt.w*.5);float ao=mix(.55,1.,smoothstep(.25,.6,a));
 vec3 c=alb*(S+A*ao);vec3 R=reflect(-V,N);float F=.04+.96*pow(1.-sat(dot(N,V)),5.);c+=(skyL(R)*mix(.10,.42,max(iron,ice*.5))*(.2+F)*ao+uSunC*pow(sat(dot(N,normalize(V+uSun))),mix(14.,60.,iron))*mix(.03,.4,max(iron,ice*.6)))*mix(vec3(1.),vec3(.95,.88,.80),iron)*(R.y>0.?1.:.35);
 float h=uHeat*(.25+.75*sat(dot(normalize(vN),uHd)*.7+.5));c+=bb(1400.+2600.*h)*h*30.*(.6+a);if(uMirror>.5&&vP.y<0.)discard;o=pack(fogIt(c,vP));}`;
/* rocks thrown out of the crater, each on its own arc */
const VS_BOMB=COMMON+LAND+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in vec4 i0;uniform mat4 uVP;uniform vec4 uBo;/* crater radius km, top speed km/s, g km/s2, size */out vec3 vP,vN;out float vH;
void main(){float x=.10+.88*i0.x,R=uBo.x,t=uImp.w-.4*sqrt(R/uBo.z)*pow(x,2.6);if(t<0.||R<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}float v=min(.62*sqrt(uBo.z*R)*pow(x,-1.75)*pow(1.-x*.98,.28),uBo.y)*(.8+.5*i0.z),an=.78+(i0.w-.5)*.3,T=2.*v*sin(an)/uBo.z,k=min(t,T);float a=i0.y*6.2832,s=x*R+v*cos(an)*k,y=v*sin(an)*k-.5*uBo.z*k*k;
 float sz=uBo.w*(.25+1.6*pow(i0.w,5.))*step(t,T+30.);vec3 l=aP*sz*vec3(1.,.7+.5*i0.z,.8);float q=k*(1.+3.*i0.z)/sqrt(R*3.+.3),c=cos(q),sn=sin(q);l.xy=mat2(c,sn,-sn,c)*l.xy;vec3 n=aN;n.xy=mat2(c,sn,-sn,c)*n.xy;c=cos(a+q);sn=sin(a+q);l.xz=mat2(c,sn,-sn,c)*l.xz;n.xz=mat2(c,sn,-sn,c)*n.xz;
 vP=vec3(uImp.x+cos(a)*s,y-s*s/(2.*RE),uImp.y+sin(a)*s)+l;vN=n;vH=exp(-t/(1.5+3.*sqrt(R)))*(1.-x*.6);gl_Position=uVP*vec4(vP,1.);}`;
const FS_BOMB=COMMON+LIGHTS+`in vec3 vP,vN;in float vH;out vec4 o;void main(){vec3 N=normalize(vN);vec3 c=vec3(.13,.115,.10)*(amb(N)+sunAt(vP,N,0.)*.32+fire(vP,N,0.))+bb(1100.+1600.*vH)*vH*3.;o=pack(fogIt(c,vP));}`;
/* ---------- sky */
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
 if(v<0.)c*=mix(1.,.5,sat(-v*3.));o=vec4(max(c,0.),1.);}`;
const FS_SKY=COMMON+LIGHTS+`in vec2 vU;out vec4 o;uniform mat4 uIVP;uniform float uClr;
void main(){vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);vec3 c=skyL(vec3(d.x,max(d.y,.004),d.z))*(1.-uHi);float s=dot(d,uSun);float bg=shBig(uEye,d);float cl=0.;
 if(d.y>.004&&uHi<1.){/* high thin clouds, a real layer 9 km up, so the blast can tear a hole in it */float t=(9.-uEye.y)/d.y;vec2 q=uEye.xz+d.xz*t;float n=nzs(q*vec2(.010,.021)+uT*3e-5).r*.5+nzs(q*vec2(.033,.052)+.4).g*.3+nzs(q*vec2(.11,.16)).b*.2;cl=smoothstep(.44,.72,n)*smoothstep(.0,.10,d.y)*step(uEye.y,9.);float r=length(q-uImp.xy);cl*=1.-.96*smoothstep(uClr*1.05,uClr*.93,r)*step(.01,uClr);float ed=exp(-pow((r-uClr)/(uClr*.05+.1),2.))*step(.01,uClr);
  float n2=nzs((q+uSun.xz*4.)*vec2(.010,.021)+uT*3e-5).r;vec3 cc=uSunC*(.075+.45*pow(max(s,0.),10.)+.10*sat((n-n2)*4.+.3))*vec3(1.,.62,.50)+uAmbU*.55;vec3 fp=vec3(q.x,9.,q.y)-uFP.xyz;cc+=uFC*uFP.w*uFP.w/(dot(fp,fp)+uFP.w*uFP.w)*.7;c=mix(c,cc,sat(cl*.62+ed*.0)*(1.-uHi));}
 c+=uSunC*bg*(1.-cl*.8)*(smoothstep(.99988,.99995,s)*26.+pow(max(s,0.),900.)*.35)*step(-.01,d.y+uHi);
 vec3 sd=d*230.,i=floor(sd);float r=h2(i.xy+i.z*17.1);c+=vec3(.8,.88,1.)*step(.9975,r)*smoothstep(.42,.05,length(fract(sd)-.5))*(1.-cl)*mix(.10*smoothstep(.15,.6,d.y),.55,uHi)*(.3+h1(r*77.));o=pack(c);}`;
/* ---------- the air itself: fireball, smoke, dust, rock and mist out of the simulation, plus the trail, plus the haze of the planet from high up */
const FS_VOL=COMMON+`in vec2 vU;out vec4 o;uniform sampler2D uD;uniform sampler2DArray uA0,uA1;uniform sampler3D uN3;uniform mat4 uIVP;uniform float uFr,uOn,uZoom;uniform int uSteps;
uniform vec4 uG;/* h km, stretch, n0, burst height km */uniform vec4 uLy;/* layer a, layer b, mix, - */uniform vec4 uSc;/* zoom a, zoom b, top height km, widest km */uniform float uRf,uBot,uHr,uFade;
uniform vec4 uTr0,uTr1,uTr2;/* trail: from (width), to (heat), age, head radius, head heat, smoke */
uniform vec4 uGlow;/* sky glow from rock falling back: front km, strength, front age, - */
float ix(float x){x/=uG.x;return(x<uG.z?x:uG.z+log(1.+uG.y*(x-uG.z))/uG.y)/208.;}
float shoreP(vec2 q){return 1.5+.34*sin(q.x*.62+.4)+.16*sin(q.x*1.7+1.)+.05*sin(q.x*5.1)-q.y;}
struct Gas{float T,d,e;};
vec4 g0(vec2 p,sampler2DArray t){vec2 c=vec2(0.,uG.w);vec2 a=c+(p-c)*uSc.x,b=c+(p-c)*uSc.y;return mix(textureLod(t,vec3(ix(a.x),ix(max(a.y,0.)),uLy.x),0.),textureLod(t,vec3(ix(b.x),ix(max(b.y,0.)),uLy.y),0.),uLy.z);}
vec3 dir2;
/* everything in the simulation is perfectly round; noise that is carried along by the wind breaks it up into billows */
const mat3 RT1=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6),RT2=mat3(.8,-.6,0.,.36,.48,.8,-.48,-.64,.6);
Gas gas(vec3 p,vec2 q,float fine){float NS=max(uRf*.55,uHr*.42);vec2 rd=normalize(p.xz-uImp.xy+1e-5);vec4 dr=g0(q,uA1);vec2 mv=dr.xy*uG.x;float sc=uRf*(1.+q.y/uRf*.05);vec3 w=vec3(p.xz-uImp.xy-rd*mv.x,q.y-mv.y).xzy;
 vec3 n1=textureLod(uN3,RT1*w/(NS*5.2)+.13,0.).rgb-.5;vec3 n2=textureLod(uN3,RT2*w/(NS*1.55)+n1*.10,0.).rgb-.5;float lw=smoothstep(0.,uRf*1.2,q.y);float wr=min(uRf*mix(.35,1.,sat(length(q-vec2(0.,uG.w))/(uRf*4.))),uHr*.42)*max(1.,NS/uRf);
 vec2 o=(n1.xy*1.15*wr+n2.xy*.55*wr)*vec2(1.,.75);vec2 qq=max(q+o*mix(vec2(.8,.15),vec2(1.),lw),0.);vec4 a=g0(qq,uA0);float sm=a.b;sm*=sm*1.25;Gas G;G.T=300.*exp(a.r*4.605);float n0_=textureLod(uN3,RT1*w/(NS*.9)+n1*.2,0.).a;float n5=n0_*.45+textureLod(uN3,RT2*w/(NS*.33)+n2*.15,0.).r*.35+textureLod(uN3,RT1*w/(NS*.12)+n2*.2,0.).b*.20;G.T*=mix(.34,1.22,smoothstep(.16,.80,n5));G.T=mix(300.,G.T,mix(.3,1.,uFade));float d=a.g*a.g*2.+min(sm*4.,sm+.9)*smoothstep(.0,.03,sm);float n3=textureLod(uN3,RT2*w/(NS*.52)+n2*.12,0.).r;if(fine>0.){n3=n3*.62+textureLod(uN3,RT1*w/(NS*.17)+n2.yzx*.2,0.).g*.38;}
 float er=d/(d+.05);G.d=d*smoothstep(n3*.95-.15,n3*.95+.40,er)*1.5;
 /* rock spray falls in rays */float an=atan(rd.y,rd.x);float ry=textureLod(uN3,vec3(rd*1.9,.3+q.y/uRf*.03),0.).g*.55+textureLod(uN3,vec3(rd*5.3,.6),0.).r*.45;vec4 b=g0(max(q*(1.+(ry-.5)*.38),0.),uA0);G.e=b.a*b.a*4.*smoothstep(.22,.75,ry+b.a*.25)*(.6+.9*n3);return G;}
float thin(vec2 q){vec4 a=g0(q,uA0);float s=a.b;return a.g*a.g*2.+a.a*a.a*2.+s*s*1.2;}
/* smoke over the burning city: one low layer, thick where the blast knocked things down */
uniform float uPal;
void pall(vec3 d,float L,float j,float gd,inout vec3 s,inout float T){float top=.10+.42*(1.-exp(-uImp.w*.035)),t0=(top-uEye.y)/d.y,t1=(-.01-uEye.y)/d.y;float a=max(min(t0,t1),0.),b=min(max(t0,t1),min(L,16.));if(uEye.y<top&&d.y>0.){a=0.;b=min(b,16.);}if(b<=a)return;vec3 S=vec3(0);float U=1.,st=(b-a)/16.,m=0.,w=1e-5;
 for(int i=0;i<16;i++){float t=a+st*(float(i)+j);vec3 p=uEye+d*t;float r=length(p.xz-uImp.xy);vec4 B=bt(r);float age=uImp.w-B.x;if(age<=0.)continue;float k=smoothstep(8e3,4.5e4,B.y)*(1.-exp(-age*.30))*smoothstep(0.,.05,shoreP(p.xz));if(k<=0.)continue;
  vec3 q=vec3(p.x,p.y-uT*.006,p.z);float n=textureLod(uN3,RT1*q*.55,0.).r*.5+textureLod(uN3,RT2*q*1.7,0.).g*.32+textureLod(uN3,RT1*q*5.1,0.).b*.18;float y=max(p.y,0.)/top;float den=k*smoothstep(.46+y*.30,.72+y*.30,n)*(1.-smoothstep(.75,1.,y))*exp(-y*1.6)*2.6;if(den<.002)continue;
  float f=nzs(p.xz*.61+.4).b;vec3 fv=uFP.xyz-p;vec3 c=vec3(.40,.39,.40)*(uAmbU*.80+uAmbH*.2+uSunC*.05*smoothstep(.2,1.,y)+uFC*uFP.w*uFP.w/(dot(fv,fv)+uFP.w*uFP.w)*.5)+vec3(1.,.40,.11)*smoothstep(.50,.74,f)*exp(-y*4.5)*.75*(.4+n);
  float e=exp(-den*st);S+=U*c*(1.-e);m+=t*U*(1.-e);w+=U*(1.-e);U*=e;}
 if(m/w<gd){s=S+s*U;}else s+=S*T;T*=U;}
/* air seen from high up */
vec3 bR=vec3(5.8,13.5,33.1)*1e-3;
vec4 haze(vec3 ro,vec3 d,float L,out vec3 ext){ext=vec3(1.);vec3 c=ro+vec3(-uImp.x,RE,-uImp.y);float b=dot(c,d),h=b*b-dot(c,c)+(RE+75.)*(RE+75.);if(h<0.)return vec4(0);h=sqrt(h);float a=max(-b-h,0.),e=min(-b+h,L);if(e<a)return vec4(0);vec3 s=vec3(0),od=vec3(0);float dt=(e-a)/14.;for(int i=0;i<14;i++){vec3 p=c+d*(a+dt*(float(i)+.5));float r=length(p),hh=r-RE;float dn=exp(-max(hh,0.)/8.4);vec3 up=p/r;float mu=dot(up,uSun);
  /* how much air the sun comes through (Chapman, rough) */float ch=1./(max(mu,0.)+.035*exp(-max(mu,0.)*11.));float sh=smoothstep(-.10-sqrt(max(hh,0.)/RE*2.),.03,mu);vec3 st=exp(-bR*8.4*dn*ch)*sh;vec3 x=bR*dn*dt;od+=x;vec3 T=exp(-od);s+=T*st*x;}
 float m=dot(d,uSun);ext=exp(-od);return vec4(s*uSunC*1.15*(3./(16.*PI))*(1.+m*m)*(uNight<.5?.8:3.2),1.);}
void main(){float z=texture(uD,vU).r;vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);vec4 b=uIVP*vec4(vU*2.-1.,z*2.-1.,1.);float L=z>=1.?1e6:length(b.xyz/b.w-uEye);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFr*.61803);
 vec3 s=vec3(0);float T=1.,mt=0.,mw=1e-5;vec3 ext=vec3(1);
 /* the trail: a glowing, then smoky line across the sky */
 vec3 ts=vec3(0);float tT=1.;if(uTr2.w>.5){vec3 A=uTr0.xyz,B=uTr1.xyz,u=B-A;float ul=length(u);u/=ul;vec3 w0=uEye-A;float bb_=dot(d,u),dd=dot(d,w0),ee=dot(u,w0),den=max(1.-bb_*bb_,1e-5);float tr=(bb_*ee-dd)/den,su=clamp((ee-bb_*dd)/den,0.,ul);tr=max(dot(A+u*su-uEye,d),0.);if(tr<L){vec3 p=uEye+d*tr;float q=length(p-A-u*su);float back=su;/* distance behind the head */float age=uTr2.x+back/max(uTr1.w,.1);vec3 nn=textureLod(uN3,(A+u*su)*.21+vec3(0.,uTr2.x*.004,0.),0.).rgb-.5;vec3 n4=textureLod(uN3,p*.9/(1.+age*.06),0.).rgb-.5;float wd=uTr0.w*(1.+min(age,40.)*.09)*(1.+nn.x*.9);q=length(p+(nn*.8*sat(age*.05)+n4*.5*sat(age*.2))*wd-A-u*su);float ds=exp(-q*q/(wd*wd));float hh=(A+u*su).y;float air=exp(-max(hh-20.,0.)/9.);
   float smoke=ds*uTr2.z*.55*(.35+1.3*sat(.5+n4.x*1.6))*smoothstep(60.,30.,hh)*sat(age*2.)*exp(-age*.045);float hot=ds*exp(-age*3.2)*air*uTr2.y*(.7+nn.y);vec3 lt=uSunC*(.05+.25*pow(sat(dot(d,uSun)),6.))+uAmbU*.6+uFC*uFP.w*uFP.w/(dot(uFP.xyz-p,uFP.xyz-p)+uFP.w*uFP.w)*.5;float al=1.-exp(-smoke*1.3);ts=lt*al*.8+bb(1500.+5500.*exp(-age*1.6))*hot*26.;tT=1.-al;}
  /* the head */vec3 hv=A-uEye;float th=dot(hv,d);if(th>0.&&th<L*1.02+uTr2.y*.3){float q=length(hv-d*th),w=uTr0.w*1.5;ts+=uTr2.y*vec3(1.,.90,.74)*(140.*exp(-q*q/(w*w))+3.2*w*w/(q*q+w*w)+.05*w/(q+w));}}
 if(uOn>.5){/* the part of the ray inside the box where anything happens */vec3 ro=uEye-vec3(uImp.x,0.,uImp.y);float R=uSc.w,H=uSc.z;float A=0.,B=min(L,1e5);
  float sag=R>250.?1.:0.;if(sag<.5){float aa=dot(d.xz,d.xz),bb_=dot(ro.xz,d.xz),cc=dot(ro.xz,ro.xz)-R*R,h=bb_*bb_-aa*cc;if(h<0.)B=-1.;else{h=sqrt(h);A=max(A,(-bb_-h)/aa);B=min(B,(-bb_+h)/aa);}float y0=(uBot-ro.y)/d.y,y1=(H-ro.y)/d.y;A=max(A,min(y0,y1));B=min(B,max(y0,y1));}
  else{vec3 c=ro+vec3(0.,RE,0.);float bb_=dot(c,d),h=bb_*bb_-dot(c,c)+(RE+H)*(RE+H);if(h<0.)B=-1.;else{h=sqrt(h);A=max(A,-bb_-h);B=min(B,-bb_+h);}}
  if(B>A){int n=uSteps;float st=max(max(uHr*.15,uRf*.12)*58./float(n),(B-A)/(float(n)*2.2));float t=A+st*j;float g=dot(d,uSun);float ph=mix(.55,1.9,pow(sat(g),4.));float k=1.15/uRf;/* long steps through clear air, short ones inside the cloud */float s0=min(st,max(st*.11,uRf*.05)),sf=s0,ls=0.;int thinN=99;
   for(int i=0;i<220;i++){if(t>B||T<.012||i>n*3)break;vec3 p=uEye+d*t;vec2 q=pol(p);if(q.y<0.||q.x>R){ls=st;t+=st;continue;}Gas G=gas(p,q,1.);
    float hot=smoothstep(1300.,3400.,G.T);float ab=(G.d*1.15+G.e*.9)*k*uFade;float hab=hot*k*2.2*uFade;float tot=ab+hab;if(thinN>6){if(tot*st<.002){ls=st;t+=st;continue;}thinN=0;if(ls>0.&&sf<ls){sf=s0;t-=ls-sf*j;ls=0.;continue;}}
    if(tot*sf<.002){thinN++;t+=sf*1.5;continue;}thinN=0;/* find the surface of the cloud closely, or the grain of the steps shows */if(T>.96&&tot*sf>.16&&sf>s0*.05){t-=sf*(.55+.3*j);sf*=.42;continue;}float dt=sf;sf=min(sf*(tot*sf<.22?1.12:1.01),st);vec3 c=vec3(0);
    if(ab>0.){float od=0.,s1=uRf*.35;for(int u=1;u<4;u++){vec3 r=p+uSun*s1*(float(u)-.4);od+=thin(pol(r))*s1;s1*=1.7;}float sl=exp(-od*k*1.5)*.85+.15*exp(-od*k*.4);/* it is lit from inside too */vec3 fv=uFP.xyz-p;float fd=dot(fv,fv);vec3 F=uFC*uFP.w*uFP.w/(fd+uFP.w*uFP.w)*.55*exp(-sqrt(fd)*k*.22);float hc=sat(q.y/(uRf*2.5));vec3 al=mix(vec3(.46,.40,.34),vec3(.62,.585,.55),hc*sat(1.-G.e));
     c+=al*(mix(uSunC,vec3(dot(uSunC,vec3(.45,.4,.15))),.35)*.30*sl*ph*smoothstep(-.02,.05,uSun.y+q.y*.002)+uAmbU*(.45+.35*hc)+uAmbH*.25+F)*ab;}
    if(hot>0.){float T4=G.T/3000.;c+=bb(min(G.T*.62,4300.))*min(pow(T4,2.6),22.)*2.6*hab;}
    float e=exp(-tot*dt);s+=T*c/tot*(1.-e);mt+=t*T*(1.-e);mw+=T*(1.-e);T*=e;t+=dt;}}}
 if(uPal>0.)pall(d,L,j,mw>.02?mt/mw:L,s,T);
 s=s+ts*T;T*=tT;
 if(uHi>0.){vec4 hz=haze(uEye,d,mix(min(L,2e4),min(L,mt/mw),smoothstep(.5,.06,T)),ext);s=mix(s,s*mix(vec3(1.),ext,.5)+hz.rgb,uHi);T*=mix(1.,dot(ext,vec3(.33)),uHi);
  if(uGlow.y>0.){vec3 c=uEye+vec3(-uImp.x,RE,-uImp.y);float b2=dot(c,d),h=b2*b2-dot(c,c)+(RE+65.)*(RE+65.);if(h>0.){h=sqrt(h);for(int i=0;i<2;i++){float t=i==0?-b2-h:-b2+h;if(t>0.&&t<L){vec3 p=uEye+d*t;float r=pol(p).x;vec2 rd=normalize(p.xz-uImp.xy);float ry=textureLod(uN3,vec3(rd*2.4,r*.0004),0.).g*.6+textureLod(uN3,vec3(rd*7.,r*.0011),0.).r*.4;float fr=uGlow.x*(.72+.55*ry);float in_=smoothstep(fr,fr*.90,r)*(.25+.75*smoothstep(fr*.35,fr,r))+0.;float lim=1./max(abs(dot(normalize(c+d*t),d)),.16);s+=vec3(1.,.27,.055)*in_*(.25+3.2*ry*ry)*uGlow.y*lim*T;}}}}}
 o=vec4(min(s,vec3(800.)),T);}`;
const FS_DOWN=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uVl;uniform vec2 uPx;uniform float uFirst;
vec3 g(vec2 u){vec3 c=texture(uA,u).rgb;if(uFirst>.5){c=c/max(1.-max(c.r,max(c.g,c.b)),.0011);vec4 v=texture(uVl,u);c=c*v.a+v.rgb;float m=max(c.r,max(c.g,c.b));c/=1.+m*.018;}return c;}
void main(){vec3 c=g(vU)*.25;c+=(g(vU+uPx*vec2(1,1))+g(vU+uPx*vec2(-1,1))+g(vU+uPx*vec2(1,-1))+g(vU+uPx*vec2(-1,-1)))*.125;c+=(g(vU+uPx*vec2(2,0))+g(vU+uPx*vec2(-2,0))+g(vU+uPx*vec2(0,2))+g(vU+uPx*vec2(0,-2)))*.0625;o=vec4(c,1);}`;
const FS_UP=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;void main(){vec3 c=texture(uA,vU).rgb*.25;c+=(texture(uA,vU+uPx*vec2(1,0)).rgb+texture(uA,vU-uPx*vec2(1,0)).rgb+texture(uA,vU+uPx*vec2(0,1)).rgb+texture(uA,vU-uPx*vec2(0,1)).rgb)*.125;c+=(texture(uA,vU+uPx).rgb+texture(uA,vU-uPx).rgb+texture(uA,vU+uPx*vec2(1,-1)).rgb+texture(uA,vU+uPx*vec2(-1,1)).rgb)*.0625;o=vec4(c,1);}`;
const FS_FINAL=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uB,uVl,uD;uniform vec2 uHp;uniform float uEx,uBloom,uT,uWhite;uniform mat4 uIVP;uniform vec3 uEye;uniform vec4 uSk;/* shock: centre, radius */uniform float uSkA;
vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0011);}
vec3 aces(vec3 x){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
void main(){vec2 u=vU;float sk=0.;
 /* the shock wave bends light like a lens, so you can see it as a thin ripple */
 if(uSkA>0.){vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye),c=uSk.xyz-uEye;float t=dot(c,d);if(t>0.||dot(c,c)<uSk.w*uSk.w){vec3 q=c-d*t;float b=length(q),w=uSk.w*.018+.004;float x=(b-uSk.w)/w;sk=exp(-x*x)*uSkA;vec2 e=vec2(dFdx(b),dFdy(b));e/=max(length(e),1e-9);u+=e*sk*.012*vec2(.6,1.);}}
 vec3 c=un(texture(uA,u).rgb);vec4 v=vec4(0);
 {float z0=1./max(1.-texture(uD,u).r,1e-6),w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 q=u+vec2(x,y)*uHp;float z=1./max(1.-texture(uD,q).r,1e-6),k=(3.-abs(float(x)))*(3.-abs(float(y)))/(.02+min(abs(z-z0)/min(z,z0),4.));v+=texture(uVl,q)*k;w+=k;}v/=w;}
 c=c*v.a+v.rgb;c+=texture(uB,vU).rgb*uBloom;c*=uEx*(1.+sk*.10);
 vec2 p=vU-.5;c*=1.-dot(p,p)*.5;c=aces(c*1.25);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.10);c=mix(c,vec3(1.,.985,.95),uWhite);c+=(fract(sin(dot(gl_FragCoord.xy+uT*13.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;o=vec4(clamp(c,0.,1.),1);}`;
