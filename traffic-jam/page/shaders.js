'use strict';
/* The drawing programs that run on the graphics card. Sky, wet road, lake, paint and every light are worked out here: there are no image files. */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
uniform sampler2D uNz,uSky,uGl;uniform vec3 uEye,uSun,uSunC,uAmbU,uAmbH,uAmbD;uniform float uNight,uT,uFogD,uGlowC,uClip,uFar;
vec4 nzs(vec2 u){u=u*256.+.5;vec2 i=floor(u),f=u-i;return textureLod(uNz,(i+f-.5)/256.,0.);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sat(float x){return clamp(x,0.,1.);}
vec3 skyL(vec3 d){float v=.5+.5*sign(d.y)*sqrt(abs(d.y));return texture(uSky,vec2(atan(d.z,d.x)/(2.*PI)+.5,v)).rgb;}
vec3 fogIt(vec3 c,vec3 p){vec3 v=p-uEye;float L=length(v);v/=max(L,.001);float H=120.;float k=v.y/H;float a=exp(-max(uEye.y,0.)/H);float od=uFogD*a*(abs(k*L)<1e-3?L:(1.-exp(-clamp(k*L,-20.,20.)))/k);od+=L*uFogD*.18;float f=1.-exp(-od);
 vec3 s=skyL(normalize(vec3(v.x,.05+max(v.y,0.)*.6,v.z)));return mix(c,s*mix(vec3(1.),vec3(.40,.46,.74),uFar),f);}
/* light from street lamps and the city, added up once on a map seen from above */
vec3 glow(vec3 p){vec3 g=texture(uGl,p.xz/900.+.5).rgb;return g*g*9.*exp(-max(p.y-10.,0.)*.12);}
vec3 amb(vec3 n){float u=n.y*.5+.5;vec3 a=mix(uAmbD,uAmbU,u*u*(3.-2.*u));float w=dot(normalize(n.xz+1e-4),normalize(uSun.xz+1e-4))*(1.-abs(n.y));return mix(a,uAmbH,.45*(1.-abs(n.y)))*(1.+.55*w);}
vec3 lit(vec3 alb,vec3 N,vec3 P,vec3 V,float ro,float sp){vec3 g=glow(P);vec3 c=alb*(amb(N)+g*(.45+.55*sat(N.y)));vec3 R=reflect(-V,N);float f=sp+(1.-sp)*pow(1.-sat(dot(N,V)),5.)*(1.-ro);vec3 rc=skyL(normalize(vec3(R.x,abs(R.y)*.92+.03,R.z)));rc*=mix(.25,1.,smoothstep(-.12,.10,R.y));rc+=g*.7*smoothstep(.35,.95,R.y);return c+rc*f*(1.-ro*.75);}
vec4 fin(vec3 c){return vec4(clamp(c,0.,14.),1.);}
`;
/* still things: a mesh, a 3x4 matrix, a colour and a material */
const VS_OBJ=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aK;layout(location=3)in vec4 m0;layout(location=4)in vec4 m1;layout(location=5)in vec4 m2;layout(location=6)in vec4 iC;uniform mat4 uVP;out vec3 vP,vN,vL;flat out vec4 vC;
void main(){vec3 a=vec3(m0.x,m1.x,m2.x),b=vec3(m0.y,m1.y,m2.y),c=vec3(m0.z,m1.z,m2.z),t=vec3(m0.w,m1.w,m2.w);vec3 l=aP,w=a*l.x+b*l.y+c*l.z+t;if(iC.w==7.){w.xz+=vec2(sin(uT*1.1+t.x),cos(uT*.9+t.z))*.10*l.y*l.y;}vP=w;vN=normalize(cross(b,c)*aN.x+cross(c,a)*aN.y+cross(a,b)*aN.z);vL=l;vC=iC;gl_Position=uVP*vec4(w,1.);}`;
const FS_OBJ=COMMON+`in vec3 vP,vN,vL;flat in vec4 vC;layout(location=0)out vec4 o;
void main(){if(vP.y<uClip)discard;int mt=int(vC.w+.5);vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 alb=vC.rgb,em=vec3(0);float ro=.7,sp=.04;float n=texture(uNz,vP.xz*.21+vP.y*.17).r;
 if(mt==1){ro=.45;sp=.12;}else if(mt==2)alb*=.75+.4*n;
 else if(mt==3){em=vC.rgb*mix(1.,9.,uNight);}
 else if(mt==6||mt==10||mt==8){/* walls with windows, some of them lit */vec2 u=abs(N.x)>abs(N.z)?vP.zy:vP.xy;if(mt==8){u=vec2(vL.x+vL.z,vP.y);u.x*=11.;}vec2 z=mt==10?vec2(1.9,3.6):mt==8?vec2(2.6,2.9):vec2(2.7,3.3);vec2 c=u/z,f=fract(c),id=floor(c);float w=mt==10?step(.05,f.x)*step(f.x,.95)*step(.13,f.y)*step(f.y,.97):step(.22,f.x)*step(f.x,.78)*step(.25,f.y)*step(f.y,.78);w*=step(abs(N.y),.5);float fw=sat(1.6-max(fwidth(c.x),fwidth(c.y))*1.5),av=mt==10?.76:.3;w=mix(av*step(abs(N.y),.5),w,fw);
  float r=h2(id+floor(vC.r*917.)),fl=h2(vec2(id.y,floor(vC.b*517.)));float on=mt==10?step(.42,r*.55+fl*.55):step(.60,r);if(mt==8)on=step(.55,h2(floor(vP.xz*.08)+id*.3));on=mix(mt==10?.42:.38,on,fw);vec3 wc=mix(vec3(1.,.63,.30),vec3(.92,.90,.80),step(.6,h2(id.yx+3.7+floor(vC.g*77.))));if(mt==10)wc=mix(vec3(1.,.80,.52),vec3(.80,.90,1.),step(.7,fl));em=wc*on*w*uNight*(mt==8?.9:.62)*(.5+r)*mix(1.,.55+.75*f.y,fw);alb=mix(alb*(.8+.3*n),vec3(.03,.04,.05),w);ro=mix(.85,.12,w*fw);sp=mix(.03,mt==10?.22:.09,w);if(N.y>.5){alb=vec3(.10,.10,.105)*(.7+.6*n);em*=0.;}}
 else if(mt==7){float D=length(uEye-vP),nr=1.-smoothstep(90.,240.,D),l1=texture(uNz,(vP.xz+vP.yy*vec2(.7,-.6))*.55).g,l2=texture(uNz,(vP.xy+vP.zz*vec2(.5,.8))*1.7).b;/* ragged leafy edges on the near ones */if(sat(dot(N,V))<nr*(l1*.62+l2*.42-.16))discard;alb*=mix(.55+.9*n,.35+.9*l1+.7*l2,nr);vec3 c=alb*(amb(N)*2.1+glow(vP)*(.7+.5*sat(-N.y+.5)))+vec3(.030,.016,.018)*pow(1.-sat(dot(N,V)),3.)*sat(N.y+.4);o=fin(fogIt(c,vP));return;}
 else if(mt==9){ro=.6;sp=.05;alb*=.8+.4*n;}else if(mt==11){em=vC.rgb*3.*(.55+.45*sin(uT*2.4));}
 o=fin(fogIt(lit(alb,N,vP,V,ro,sp)+em,vP));}`;
/* the cars: where, which way, colour, and what their lights are doing */
const CARIN=`layout(location=3)in vec4 i0;/* x, z, direction */layout(location=4)in vec4 i1;/* colour, brake lights */layout(location=5)in vec4 i2;/* signal, headlights on its back, brake light on its nose, nose dive */layout(location=6)in vec4 i3;/* calm, yours, length, half width */`;
const VS_CAR=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aK;`+CARIN+`uniform mat4 uVP;out vec3 vP,vN,vL,vH;flat out vec4 vC,vF;flat out vec2 vG;out float vK;
void main(){vec3 l=aP,n=aN;float p=i2.w;if(l.y>.3||aK<7.5){float m=l.x+i3.z*.5;l.y+=m*p;l.x-=l.y*p;n=normalize(vec3(n.x-n.y*p,n.y+n.x*p,n.z));}vec3 t=vec3(i0.z,0.,i0.w),r=vec3(-t.z,0.,t.x);vec3 w=vec3(i0.x,0.,i0.y)+t*l.x+vec3(0,l.y,0)+r*l.z;vP=w;vN=t*n.x+vec3(0,n.y,0)+r*n.z;vL=aP;vH=aN;vC=i1;vF=vec4(i2.xyz,i3.y);vG=i3.xz;vK=aK;gl_Position=uVP*vec4(w,1.);}`;
const FS_CAR=COMMON+`in vec3 vP,vN,vL,vH;flat in vec4 vC,vF;flat in vec2 vG;in float vK;layout(location=0)out vec4 o;
void main(){if(vP.y<uClip)discard;int k=int(vK+.5);vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 alb=vC.rgb,em=vec3(0);float ro=.20,sp=.05,br=vC.a;float bl=step(.5,fract(uT*1.5));
 if(k==1||k==13){alb=vec3(k==1?.022:.008);ro=.6;}else if(k==2||k==10){alb=vec3(.15,.155,.165);ro=.45;sp=.22;}else if(k==3){alb=vec3(.010,.012,.014);ro=.05;sp=.09;}
 else if(k==4){alb=vec3(.8);em=vec3(1.,.93,.80)*5.5;}else if(k==5){alb=vec3(.25,.01,.01);/* a lamp made of small segments, brighter in the middle of each */vec2 g=vec2(vL.z*26.,vL.y*30.),q=abs(fract(g)-.5),fw=fwidth(g);float sg=mix(.62,smoothstep(.50,.36,q.x)*smoothstep(.50,.34,q.y)*(.55+.9*exp(-dot(q,q)*9.)),sat(1.6-3.*max(fw.x,fw.y)));em=vec3(1.,.012,.008)*mix(.50,mix(5.,3.4,sat(1.6-3.*max(fw.x,fw.y))),br)*sg*1.25;}else if(k==12){alb=vec3(.14,.01,.01);float q=abs(fract(vL.z*34.)-.5);em=vec3(1.,.012,.008)*br*(3.+2.*smoothstep(.5,.1,q));}
 else if(k==6||k==7){alb=vec3(.35,.14,.03);float on=k==6?step(.5,vF.x):step(vF.x,-.5);em=vec3(1.,.42,.04)*on*bl*4.5;}
 else if(k==8){alb=vec3(.014);ro=.85;}else if(k==9){alb=vec3(.5,.52,.55);em=vec3(.10);if(abs(fract(vL.z*22.)-.5)>.2&&abs(vL.z)<.12)alb*=.35;}else if(k==11){alb=vec3(.46,.46,.45)*(.85+.15*step(.03,fract(vL.x*.8)));ro=.5;}
 vec3 c=lit(alb,N,vP,V,ro,sp);
 /* the car behind lights up your back, the brake lights ahead light up your nose */float back=sat(-vH.x+.15)*smoothstep(-vG.y+3.,-vG.y-.2,vL.x),nose=sat(vH.x+.25*vH.y)*smoothstep(-3.,0.2,vL.x);vec3 q=(k==0||k==11?alb*.9+.03:alb+.02);c+=q*vec3(1.,.92,.78)*back*vF.y*1.5*smoothstep(2.4,.3,vP.y);c+=q*vec3(1.,.05,.03)*nose*vF.z*2.2;
 c*=mix(.35,1.,smoothstep(.0,.75,vP.y));o=fin(fogIt(c+em,vP));}`;
/* light and shade the cars throw on the road */
const VS_DECAL=COMMON+`layout(location=0)in vec2 aP;`+CARIN+`uniform mat4 uVP;uniform float uKind;out vec2 vU;out vec3 vP;flat out vec4 vA;
void main(){vec2 c,h;float L=i3.z,W=i3.w;vec4 A=vec4(0);if(uKind<.5){c=vec2(-L*.5,0.);h=vec2(L*.5+.75,W+.65);A=vec4(1);}else if(uKind<1.5){c=vec2(14.,0.);h=vec2(15.,5.2);A=vec4(1.,.92,.76,1.);}else if(uKind<2.5){c=vec2(-L-2.6,0.);h=vec2(5.2,3.2);A=vec4(1.,.04,.025,.10+i1.a);}else{c=vec2(-L*.5,0.);float on=max(i3.x,i3.y*uFar);h=vec2(L*.5+2.4,W+2.0)*on*(1.+uFar*1.3);A=i3.y>.5?vec4(1.,.74,.05,1.):vec4(.10,.85,1.,1.);}
 vec2 t=i0.zw,r=vec2(-t.y,t.x);vec2 l=c+aP*h;vec2 w=i0.xy+t*l.x+r*l.y;vU=aP;vA=A;vP=vec3(w.x,.03,w.y);gl_Position=uVP*vec4(vP,1.);if(A.a<.01||h.x<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
const FS_DECAL=COMMON+`in vec2 vU;in vec3 vP;flat in vec4 vA;layout(location=0)out vec4 o;uniform float uKind;void main(){vec2 u=vU;if(uKind<.5){float a=smoothstep(1.,.45,abs(u.x))*smoothstep(1.,.35,abs(u.y));o=vec4(0.,0.,0.,a*.86);return;}float a;
 if(uKind<1.5){float x=sat(u.x*.5+.5);float w=mix(.30,1.,sqrt(x));float b=0.;for(int i=0;i<2;i++){float y=u.y*5.2-(i==0?.65:-.65)*(1.+x);b+=exp(-y*y/(1.6*w*w+.1)*.8);}a=b*smoothstep(0.,.10,x)*pow(1.-x,1.6)*mix(.17,.05,uFar);}
 else if(uKind<2.5){a=pow(sat(1.-length(vec2(u.x,u.y))),1.5)*mix(.42,1.1,uFar);}
 else{vec2 q=abs(u);float r=pow(pow(q.x,4.)+pow(q.y,4.),.25);a=(smoothstep(.70,.82,r)*smoothstep(1.,.88,r)*1.8+.35*smoothstep(1.,.3,r))*(1.+uFar*1.6);}
 float D=length(vP-uEye);o=vec4(vA.rgb*vA.a*a*exp(-D*uFogD*.7)*(uKind>.5&&uKind<2.5?.86+.28*texture(uNz,vP.xz*2.3).b:1.),0.);}`;
/* lamps seen from far away: a glow that never gets smaller than a dot */
const VS_SPR=COMMON+`layout(location=0)in vec2 aP;`+CARIN+`uniform mat4 uVP;uniform vec2 uPj;uniform float uHpx,uLamp,uMin,uBoost;out vec2 vU;flat out vec3 vA;
void main(){float L=i3.z,W=i3.w;bool front=uLamp<1.5;float s=mod(uLamp,2.)<.5?1.:-1.;vec2 t=i0.zw,r=vec2(-t.y,t.x);float y=L>12.?1.05:.76;vec2 w=i0.xy+t*(front?.02:-L-.03)+r*s*(W-.24);vec3 p=vec3(w.x,y,w.y);vec3 e=uEye-p;float D=length(e);e/=D;float f=dot(vec3(t.x,0.,t.y)*(front?1.:-1.),e);float br=i1.a;
 float k=front?smoothstep(-.05,.9,f)*(.35+1.6*pow(sat(f),12.)):smoothstep(-.30,.35,f)*mix(.30,2.1,br);p+=e*.35;vec4 q=uVP*vec4(p,1.);float px=uHpx*.5*uPj.y/max(q.w,.1);/* pixels per metre */float R=(front?.62:.55)*(1.+.5*br)*(front?1.:1.+1.3*uFar*br);float R2=max(R,uMin/px);k*=(R*R)/(R2*R2)*.35+.65*(R/R2);vU=aP;vA=(front?vec3(1.,.90,.72):vec3(1.,.05,.03))*k*uBoost*(front?mix(1.,.30,uFar):mix(1.,.45+2.6*br,uFar));q.xy+=aP*R2*uPj;gl_Position=k<.01?vec4(2.,2.,2.,1.):q;}`;
const FS_SPR=COMMON+`in vec2 vU;flat in vec3 vA;layout(location=0)out vec4 o;void main(){float r=length(vU);if(r>1.)discard;float a=pow(max(1.-r,0.),2.2)*.8+smoothstep(.35,.05,r)*1.1;o=vec4(vA*a,0.);}`;
/* the road: s along it, d across it */
const VS_ROAD=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aS;uniform mat4 uVP;out vec3 vP,vN,vS;void main(){vP=aP;vN=aN;vS=aS;gl_Position=uVP*vec4(aP,1.);}`;
const FS_ROAD=COMMON+`in vec3 vP,vN,vS;layout(location=0)out vec4 o;uniform sampler2D uRf,uSp;uniform vec2 uRp;uniform float uMap;
float line(float d,float c,float w,float a){return smoothstep(w+a,w-a*.2,abs(d-c));}
void main(){if(vP.y<uClip)discard;vec3 E=uEye-vP;float D=length(E);vec3 V=E/D;vec3 N=normalize(vN);float s=vS.x,d=vS.y;float n=texture(uNz,vP.xz*.023).r,n2=mix(.5,texture(uNz,vP.xz*.31).g,.45),n3=texture(uNz,vP.xz*2.3).b;
 if(vS.z>.5){/* the concrete wall in the middle */vec3 al=vec3(.36,.35,.33)*(.65+.5*n2)*(.8+.2*smoothstep(0.,.5,vP.y));if(dot(N,V)<0.)N=-N;o=fin(fogIt(lit(al,N,vP,V,.9,.02),vP));return;}
 float aa=max(fwidth(d),.01);float ln=(d+1.85)/3.7;bool mine=d>-8.3;float c0=mine?d:d+16.1;/* centre of each carriageway */
 vec3 al=vec3(.040,.041,.044)*(.65+.5*n2+.35*n3);float lane=c0/3.7;float wh=abs(abs(fract(lane)-.5)-.0);float tr=exp(-pow((abs(fract(lane+.5)-.5)*3.7-.85)*2.2,2.));al*=mix(1.,.72,tr*step(abs(c0),5.6));
 float wet=smoothstep(.50,.74,n*.80+n2*.20+.10*tr);float jt=smoothstep(.10,.03,abs(fract(s/12.)-.5)*12.)*.0;
 float dash=smoothstep(3.1,2.9,mod(s,12.));float m=(line(c0,1.85,.075,aa)+line(c0,-1.85,.075,aa))*dash+line(c0,mine?5.65:-5.65,.075,aa);float ye=line(c0,mine?-5.65:5.65,.075,aa);float fade=mix(1.,.55,smoothstep(200.,900.,D));float rub=.72+.28*n3;
 al=mix(al,vec3(.62,.62,.60)*rub,sat(m)*fade);al=mix(al,vec3(.62,.40,.05)*rub,sat(ye)*fade);if(abs(c0)>5.9)al=mix(al,vec3(.055,.054,.052)*(.7+.6*n2),.5);
 float F=.02+.98*pow(1.-sat(V.y),5.);vec3 c=al*(amb(N)*1.1+glow(vP)*1.25);
 /* wet asphalt smears what it mirrors up and down */vec2 u=gl_FragCoord.xy*uRp;float j=h2(gl_FragCoord.xy+fract(uT)*0.);float sp=mix(.085,.030,wet)*min(1.,60./D+.18);vec3 r=vec3(0);float w=0.;for(int i=0;i<9;i++){float t=(float(i)+j)/9.*2.-1.;float k=exp(-t*t*2.2);vec2 q=u+vec2((n3-.5)*.010*min(1.,30./D)+t*.0012,t*sp+(n2-.5)*.012);r+=min(texture(uRf,clamp(q,vec2(.002),vec2(.998))).rgb,vec3(9.))*k;w+=k;}r/=w;
 float K=mix(.20,.66,wet)*(.07+.93*F)+.012*wet;c+=r*K*(1.-.6*sat(m+ye));
 if(uMap>.001&&mine&&abs(c0)<5.7){float v=texture(uSp,vec2(s/2000.,.5)).r;vec3 hc=v<.62?mix(vec3(1.,.015,.015),vec3(1.,.40,.02),smoothstep(.34,.62,v)):mix(vec3(1.,.40,.02),vec3(.04,.80,.28),smoothstep(.62,.86,v));float a=smoothstep(5.7,5.1,abs(c0));c=mix(c,hc*mix(2.6,.16,smoothstep(.10,.8,v)),uMap*a*mix(.72,.42,v));}
 o=fin(fogIt(c,vP));}`;
const VS_GROUND=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aD;uniform mat4 uVP;out vec3 vP,vN;out float vD;void main(){vP=aP;vN=aN;vD=aD;gl_Position=uVP*vec4(vP,1.);}`;
const FS_GROUND=COMMON+`in vec3 vP,vN;in float vD;layout(location=0)out vec4 o;
void main(){if(vP.y<uClip)discard;vec3 V=normalize(uEye-vP),N=normalize(vN);vec2 p=vP.xz;float D=length(uEye-vP);float n=texture(uNz,p*.009).r,n2=texture(uNz,p*.11).g,n3=mix(texture(uNz,p*.9).b,.5,smoothstep(20.,90.,D));vec3 al=mix(vec3(.040,.056,.022),vec3(.085,.085,.036),n)*(.6+.7*n2)*(.7+.6*n3);vec3 em=vec3(0);
 al=mix(al,vec3(.12,.11,.10)*(.6+.8*n3),smoothstep(-26.5,-29.,vD)*step(vD,0.));al=mix(al,vec3(.075,.072,.068)*(.6+.8*n3),smoothstep(12.,10.2,vD)*step(0.,vD));
 /* city streets */float a=atan(-p.y,p.x);float ct=smoothstep(.70,.80,a)*smoothstep(2.50,2.40,a)*smoothstep(48.,62.,vD)*smoothstep(620.,480.,length((p-vec2(30.,-560.))*vec2(.95,1.35)));vec2 g=abs(fract((p-vec2(30.,-560.))/44.)-.5)*44.;/* blocks sit on whole numbers */float st=smoothstep(5.2,3.8,min(g.x,g.y));al=mix(al,vec3(.05),ct);float lam=.55+.45*sin(p.x*.42)*sin(p.y*.42);em+=vec3(1.,.55,.22)*st*ct*uNight*.085*lam;
 al=mix(al,vec3(.020,.032,.018)*(.5+n),smoothstep(14.,50.,vP.y));vec3 c=al*(amb(N)*mix(2.2,1.5,uFar)*mix(vec3(1.),vec3(.8,.95,1.2),uFar)+glow(vP)*(1.6+1.4*uFar))+em*(1.+1.5*uFar);float hz=smoothstep(200.,900.,vD)*step(.9965,h2(floor(p*.11)))*smoothstep(.42,.15,length(fract(p*.11)-.5))*smoothstep(.0,.5,uNight);c+=vec3(1.,.66,.34)*hz*.5*smoothstep(130.,20.,vP.y);o=fin(fogIt(c,vP));}`;
const VS_SEA=COMMON+`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(vP,1.);}`;
/* the lake: small ripples over a real mirror picture of the shore */
const FS_SEA=COMMON+`in vec3 vP;layout(location=0)out vec4 o;uniform sampler2D uRf;uniform vec2 uRp;
void main(){vec2 p=vP.xz;vec3 E=uEye-vP;float D=length(E);vec3 V=E/D;float t=uT;float f1=1.-smoothstep(200.,900.,D),f2=1.-smoothstep(40.,260.,D);float gust=smoothstep(.35,.7,texture(uNz,p*.0035+t*.0008).r);vec2 g=.020*(vec2(texture(uNz,p*.021+t*vec2(.006,.009)).r,texture(uNz,p*.023+.4-t*vec2(.007,.004)).g)-.5);g+=(.05+.13*gust)*f1*(vec2(texture(uNz,p*.12+t*vec2(.013,.021)).r,texture(uNz,p*.13+.4+t*vec2(-.017,.012)).g)-.5);g+=f2*(.03+.09*gust)*(vec2(texture(uNz,p*.47+t*vec2(.05,-.03)).b,texture(uNz,p*.45+.7+t*vec2(-.04,.05)).a)-.5);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));float F=.02+.98*pow(1.-sat(dot(N,V)),5.);F=max(F,.10);vec2 u=gl_FragCoord.xy*uRp;float j=h2(gl_FragCoord.xy);vec3 r=vec3(0);float w=0.;float sp=(.006+.030*gust)*min(1.,120./D+.25);for(int i=0;i<6;i++){float q=(float(i)+j)/6.*2.-1.,k=exp(-q*q*1.8);r+=min(texture(uRf,clamp(u+vec2(g.x*.35,g.y*.5+q*sp)*min(1.,60./D+.35),vec2(.002),vec2(.998))).rgb,vec3(8.))*k;w+=k;}r/=w;
 vec3 c=mix(vec3(.010,.028,.034)*(amb(vec3(0,1,0))+.15*glow(vP)),r,F*.92);o=fin(fogIt(c,vP));}`;
/* from the air: a curtain of red light, taller where traffic is slower */
const VS_WALL=COMMON+`layout(location=0)in vec4 aP;/* x, z, how far up, metres along */uniform mat4 uVP;uniform sampler2D uSp;out float vH,vS,vV;void main(){float v=textureLod(uSp,vec2(aP.w/2000.,.5),0.).r,k=smoothstep(.78,.12,v);vV=k;vH=aP.z;vS=aP.w;gl_Position=uVP*vec4(aP.x,.3+aP.z*(3.+62.*k),aP.y,1.);}`;
const FS_WALL=COMMON+`in float vH,vS,vV;layout(location=0)out vec4 o;uniform float uMap;void main(){float a=pow(1.-vH,1.7)*vV*(.80+.35*nzs(vec2(vS*.006,vH*.10-uT*.035)).r)+.0;o=vec4(mix(vec3(1.,.20,.03),vec3(1.,.022,.018),vV)*a*uMap*.62,0.);}`;
/* the sign boards over the road: a picture drawn by the page */
const VS_SIGN=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aU;/* where in the picture, led or painted, facing */uniform mat4 uVP;out vec3 vP;out vec4 vU;void main(){vP=aP;vU=aU;gl_Position=uVP*vec4(aP,1.);}`;
const FS_SIGN=COMMON+`in vec3 vP;in vec4 vU;layout(location=0)out vec4 o;uniform sampler2D uSg;void main(){vec3 t=texture(uSg,vU.xy).rgb;vec3 c;if(vU.z>.5){/* little amber lamps */vec2 px=1./fwidth(vU.xy*vec2(192.,96.));vec2 f=fract(vU.xy*vec2(192.,96.))-.5;float dt=mix(.55,smoothstep(.5,.25,length(f))*1.35,smoothstep(2.,4.5,min(px.x,px.y)));c=vec3(.006)+vec3(1.,.50,.07)*t.r*dt*3.4;}else c=t*t*.85;o=fin(fogIt(c,vP));}`;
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
const FS_SKY=COMMON+`in vec2 vU;out vec4 o;uniform mat4 uIVP;uniform float uCloud,uWarm;
void main(){vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);vec3 c=skyL(vec3(d.x,max(d.y,.006),d.z));if(d.y>-.02){float y=max(d.y,.0);
  vec2 q=d.xz/(y+.13);float w=nzs(q*.031+uT*.00035).r*.55+nzs(q*.083-uT*.0005).g*.3+nzs(q*.21).r*.15;float cl=smoothstep(.50-.06*uCloud+.10*smoothstep(.25,.9,d.y),.74,w)*smoothstep(.0,.16,d.y);
  float w2=nzs((q+uSun.xz*.35)*.031+uT*.00035).r*.55+nzs((q+uSun.xz*.35)*.083-uT*.0005).g*.3+.075;float lit=sat(.62+(w-w2)*5.);float g=max(dot(d,uSun),0.);/* clouds lit from below by the last light */vec3 cc=uAmbU*(.35+.5*lit)+vec3(.62,.20,.16)*uWarm*lit*(.35+.65*pow(.5+.5*dot(normalize(d.xz+1e-4),normalize(uSun.xz+1e-4)),1.6))*smoothstep(.75,.12,d.y)*2.2+vec3(.0115,.0105,.0125)*uGlowC;c=mix(c,cc,cl*.72);
  vec2 cq=q*vec2(.012,.05);float ci=smoothstep(.52,.8,nzs(cq*4.+.37).r*.7+nzs(cq*11.).g*.3)*smoothstep(.05,.4,d.y);c+=uSunC*ci*.035;
  float s=dot(d,uSun);c+=uSunC*(1.-cl*.85)*(smoothstep(.99990,.99996,s)*30.*step(0.,uSun.y+.02));
  vec3 sd=d*210.;vec3 i=floor(sd);float r=h2(i.xy+i.z*17.1);c+=vec3(.8,.88,1.)*step(.9972,r)*smoothstep(.42,.05,length(fract(sd)-.5))*uNight*(1.-cl)*.35*smoothstep(.08,.45,d.y);}
 c+=vec3(.0155,.0105,.0085)*uGlowC*pow(1.-sat(d.y),16.);o=vec4(min(c,vec3(14.)),1.);}`;
const FS_AO=COMMON+`in vec2 vU;out vec4 o;uniform sampler2D uD;uniform mat4 uIP;uniform vec2 uPx;uniform float uPr;
ivec2 mx;vec3 vp(ivec2 q){q=clamp(q,ivec2(0),mx);float z=texelFetch(uD,q,0).r;vec4 a=uIP*vec4((vec2(q)+.5)*uPx*2.-1.,z*2.-1.,1.);return a.xyz/a.w;}
void main(){mx=textureSize(uD,0)-1;ivec2 c=clamp(ivec2(gl_FragCoord.xy)*2,ivec2(1),mx-1);vec3 p=vp(c);float D=-p.z;if(D>1500.){o=vec4(1);return;}vec3 r=vp(c+ivec2(1,0)),l=vp(c-ivec2(1,0)),u=vp(c+ivec2(0,1)),b=vp(c-ivec2(0,1));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(b.z-p.z)?u-p:p-b;vec3 n=normalize(cross(dx,dy));
 float R=clamp(D*.035,.6,9.);float a=6.283*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));float oc=0.;float sr=min(R/D*uPr,.12)/uPx.x;
 for(int i=0;i<10;i++){float k=(float(i)+.5)/10.;float an=a+float(i)*2.399;vec3 q=vp(c+ivec2(floor(vec2(cos(an),sin(an))*sr*k+.5)))-p;float d=length(q);oc+=max(0.,dot(n,q)/max(d,1e-3)-.08)*smoothstep(R*1.6,R*.3,d);}
 o=vec4(clamp(1.-oc*.17,0.,1.));}`;
const FS_DOWN=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uFirst;
vec3 g(vec2 u){vec3 c=texture(uA,u).rgb;if(uFirst>.5){float m=max(c.r,max(c.g,c.b));c=min(c,vec3(60.));c/=1.+m*.03;}return c;}
void main(){vec3 c=g(vU)*.25;c+=(g(vU+uPx*vec2(1,1))+g(vU+uPx*vec2(-1,1))+g(vU+uPx*vec2(1,-1))+g(vU+uPx*vec2(-1,-1)))*.125;c+=(g(vU+uPx*vec2(2,0))+g(vU+uPx*vec2(-2,0))+g(vU+uPx*vec2(0,2))+g(vU+uPx*vec2(0,-2)))*.0625;o=vec4(c,1);}`;
const FS_UP=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;void main(){vec3 c=texture(uA,vU).rgb*.25;c+=(texture(uA,vU+uPx*vec2(1,0)).rgb+texture(uA,vU-uPx*vec2(1,0)).rgb+texture(uA,vU+uPx*vec2(0,1)).rgb+texture(uA,vU-uPx*vec2(0,1)).rgb)*.125;c+=(texture(uA,vU+uPx).rgb+texture(uA,vU-uPx).rgb+texture(uA,vU+uPx*vec2(1,-1)).rgb+texture(uA,vU+uPx*vec2(-1,1)).rgb)*.0625;o=vec4(c,1);}`;
const FS_FINAL=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uB,uAO;uniform vec2 uHp;uniform float uEx,uBl,uT,uUseV,uDim;
vec3 aces(vec3 x){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
void main(){vec3 c=texture(uA,vU).rgb;float ao=1.;if(uUseV>.5){ao=0.;for(int i=0;i<4;i++)ao+=texture(uAO,vU+(vec2(i&1,i>>1)*2.-1.)*uHp*.5).r*.25;}float lu=dot(c,vec3(.3,.6,.1))*uEx;c*=mix(ao,1.,smoothstep(.5,1.6,lu));c+=texture(uB,vU).rgb*uBl;c*=uEx;vec2 p=vU-.5;c*=1.-dot(p,p)*.55;c=aces(c*1.2);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.10);c+=(fract(sin(dot(gl_FragCoord.xy+uT*13.,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;o=vec4(clamp(c,0.,1.),1);}`;
