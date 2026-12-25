'use strict';
/* The drawing programs that run on the graphics card. Sky, clouds, sea, fire and paint are all worked out here: there are no image files. */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;precision highp sampler2DArrayShadow;
#define PI 3.14159265
uniform sampler2D uNz,uSky;uniform vec3 uEye,uSun,uSunC,uAmbU,uAmbH,uAmbD;uniform float uNight,uT,uFogD,uFlash,uDark;uniform vec4 uCl;/* cover, bottom, top, on */uniform vec2 uCO;
float sat(float x){return clamp(x,0.,1.);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 nzs(vec2 u){u=u*256.+.5;vec2 i=floor(u),f=u-i;return textureLod(uNz,(i+f-.5)/256.,0.);}
vec3 skyL(vec3 d){float v=.5+.5*sign(d.y)*sqrt(abs(d.y));return textureLod(uSky,vec2(atan(d.z,d.x)/(2.*PI)+.5,v),0.).rgb;}
float cover(vec2 p){vec2 q=p+uCO;float c=textureLod(uNz,q/9400.,0.).r*.58+textureLod(uNz,q/2700.+.31,0.).g*.42;return smoothstep(1.-uCl.x,1.-uCl.x+.24,c);}
/* how much sun gets past the clouds to this spot */
float csh(vec3 p){float m=mix(uCl.y,uCl.z,.35);if(p.y>uCl.z)return 1.;float k=max(m-p.y,0.)/max(uSun.y,.12);float c=cover(p.xz+uSun.xz*k);return mix(1.,mix(1.-c*.9,uDark,uCl.w),smoothstep(uCl.z,uCl.y,p.y));}
vec3 fogIt(vec3 c,vec3 p){vec3 v=p-uEye;float L=length(v);v/=max(L,.001);float H=260.;float k=v.y/H;float a=exp(-max(uEye.y,0.)/H);float od=uFogD*a*(abs(k*L)<1e-3?L:(1.-exp(-clamp(k*L,-20.,20.)))/k);od+=L*uFogD*.10;float f=1.-exp(-od);
 vec3 s=skyL(normalize(vec3(v.x,.03+max(v.y,0.)*.6+pow(max(-v.y,0.),3.)*.8,v.z)));float g=max(dot(v,uSun),0.);s+=uSunC*.014*pow(g,6.)*(1.-uCl.w);s=mix(s,uAmbH*.9,uCl.w*smoothstep(uCl.z,uCl.y,uEye.y));return mix(c,s,f);}
vec4 pack(vec3 c){c=clamp(c,0.,900.);return vec4(c/(1.+max(c.r,max(c.g,c.b))),1.);}
vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0011);}
`;
const LIGHT=`uniform sampler2DArrayShadow uSh;uniform mat4 uSM[2];uniform vec2 uSB;uniform vec4 uEa,uEb,uEc;/* the fire: from, to, colour; w: strength */uniform vec4 uLm[4];
float shadow(vec3 p,vec3 n){for(int i=0;i<2;i++){float tx=i==0?uSB.x:uSB.y;vec4 q=uSM[i]*vec4(p+n*tx*1.7,1.);vec3 s=q.xyz*.5+.5;if(all(greaterThan(s.xy,vec2(.012)))&&all(lessThan(s.xy,vec2(.988)))&&s.z<1.&&s.z>0.){float b=.0006;float r=0.;vec2 e=vec2(1.2/float(textureSize(uSh,0).x));
 r+=texture(uSh,vec4(s.xy+e*vec2(-.9,-.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.4,-.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.9,.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(-.4,.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy,float(i),s.z-b));return r*.2;}}return 1.;}
vec3 amb(vec3 n){float u=n.y*.5+.5;vec3 a=mix(uAmbD,uAmbU,u*u*(3.-2.*u));return mix(a,uAmbH,.45*(1.-abs(n.y)))*(1.+uFlash*9.);}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=sat(dot(n,h)),d=nh*nh*(a2-1.)+1.;float D=a2/max(PI*d*d,1e-6);float nv=sat(dot(n,v))+1e-3,nl=sat(dot(n,l));float k=a*.5;return D*nl/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)+1e-4);}
/* light from the engine or a fireball: a glowing line, brightest spot nearest to you */
vec3 fire(vec3 P,vec3 N,vec3 V,float ro,float sp,float wrap){if(uEa.w<=0.)return vec3(0);vec3 c=vec3(0);vec3 ab=uEb.xyz-uEa.xyz;for(int i=0;i<3;i++){vec3 q=uEa.xyz+ab*(.12+.36*float(i));vec3 d=q-P;float L2=dot(d,d),L=sqrt(L2);d/=max(L,.01);c+=uEc.rgb*(uEa.w/(9.+L2))*(sat(dot(N,d)*(1.-wrap)+wrap))*.333;}
 vec3 R=reflect(-V,N),m=uEa.xyz-P;float t=sat((dot(R,ab)*dot(R,m)-dot(ab,m))/max(dot(ab,ab)-pow(dot(R,ab),2.),.01));vec3 q=m+ab*t;float L2=dot(q,q);c+=uEc.rgb*(uEa.w/(9.+L2))*min(ggx(N,V,normalize(q),max(ro,.12)),30.)*sp*3.;return c;}
vec3 lamps(vec3 P,vec3 N){if(uNight<=0.&&uCl.w<=0.)return vec3(0);vec3 c=vec3(0);for(int i=0;i<4;i++){vec3 d=uLm[i].xyz-P;float L2=dot(d,d);d/=sqrt(L2)+.01;c+=vec3(1.,.93,.80)*uLm[i].w/(30.+L2)*sat(dot(N,d)*.9+.1);}return c;}
`;
const VS_OBJ=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;uniform mat4 uVP,uM;out vec3 vP,vN,vL,vLN;out vec3 vC;flat out int vK;void main(){vec4 w=uM*vec4(aP,1.);vP=w.xyz;vN=mat3(uM)*aN;vL=aP;vLN=aN;vC=aC.rgb;vK=int(aC.w+.5);gl_Position=uVP*w;}`;
const FS_OBJ=COMMON+LIGHT+`in vec3 vP,vN,vL,vLN;in vec3 vC;flat in int vK;layout(location=0)out vec4 o;uniform sampler2D uDeckT,uBodyT;uniform float uSoot,uWet,uMask,uClip,uHotB,uBurnt,uRefl;uniform vec4 uTw;
void main(){if(vP.y<uClip)discard;vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 alb=vC,em=vec3(0);float ro=.6,sp=.04,ao=1.;vec4 n1=texture(uNz,vL.xz*.09+vL.y*.05),n2=texture(uNz,vL.xy*.7+vL.z*.31);int k=vK;
 if(k==1||k==7){/* tank skin: soot from flying through its own exhaust, clean where the legs were folded */float a=atan(vL.z,vL.x),y=vL.y;float st=texture(uNz,vec2(a*.9,y*.018+.2)).r*.6+texture(uNz,vec2(a*3.1,y*.05)).g*.4;float f=smoothstep(41.,2.,y);float s=sat(uSoot*(.30+.95*f)*(st*1.5)+uSoot*.12);
  float la=abs(fract((a-PI/4.)/(PI/2.)+.5)-.5)*PI/2.*1.83;float lw=mix(.95,.42,sat((y-1.)/9.));float cl=(1.-smoothstep(lw-.05,lw+.05,la))*step(y,9.4);s*=1.-cl*.75;
  float ring=smoothstep(.05,.0,abs(fract(y/2.6)-.5)*2.6-.0)*.10;if(k==1){vec4 t=texture(uBodyT,vec2(fract(a/(2.*PI)+.5),y/41.2));alb=mix(alb,t.rgb,t.a);alb=mix(alb,vec3(.075,.068,.062),s*.93);alb*=1.-ring;ro=mix(.32,.75,s);}else{alb=mix(alb,vec3(.03),s*.5);ro=.45;alb*=.9+.25*n2.r;}
  float dy=fwidth(y);}
 else if(k==2){ro=.42;sp=.05;alb*=.75+.5*n2.g;}
 else if(k==3){ro=.34;sp=.45;alb*=.8+.35*n2.r;}
 else if(k==4){/* the deck */vec2 u=vec2(vL.x/91.+.5,.5-vL.z/52.);vec4 t=texture(uDeckT,u);float w=sat(uWet+.0)*smoothstep(.35,.62,n1.r*.7+n2.g*.3);float g=n1.g*.5+n2.r*.5;alb=t.rgb*(.72+.5*g);float bl=exp(-dot(vL.xz-uTw.xy,vL.xz-uTw.xy)/uTw.z)*uTw.w;alb*=1.-bl*.6;ro=mix(.72,.16,max(w,uWet*.5));sp=.045;alb*=1.-.35*uWet;vec2 b=(vec2(texture(uNz,vL.xz*.33).r,texture(uNz,vL.xz*.33+.5).g)-.5)*.10*(1.-w);N=normalize(N+vec3(b.x,0.,b.y));em=vec3(1.,.22,.03)*uHotB*exp(-dot(vL.xz-uTw.xy,vL.xz-uTw.xy)/14.)*(.4+n2.r);}
 else if(k==5){em=alb*(uNight>.1||uCl.w>.5?14.:1.2);}
 else if(k==6){float r=smoothstep(.45,.75,texture(uNz,vL.xy*vec2(.05,.10)+vL.z*.03).r*.6+n2.g*.4);alb=mix(alb,vec3(.20,.085,.035),r*.75);ro=.75;alb*=.75+.4*n1.g;}
 else if(k==8){/* torn and burnt */alb=mix(alb,vec3(.03,.027,.025),smoothstep(.25,.6,n2.r+.25));ro=.85;em=vec3(1.,.25,.04)*smoothstep(.62,.9,n2.g)*uBurnt*3.;}
 else if(k==9){alb*=.85+.25*n2.r;ro=.55;}
 float ndl=sat(dot(N,uSun)),cs=csh(vP),sh=ndl>0.?shadow(vP,N)*cs:0.;vec3 c=alb*(amb(N)*ao+uSunC*ndl*sh*.32+lamps(vP,N));vec3 R=reflect(-V,N);float f=sp+(1.-sp)*pow(1.-sat(dot(N,V)),5.)*(1.-ro);vec3 rc=mix(skyL(normalize(vec3(R.x,abs(R.y)*.92+.03,R.z))),uAmbH,uCl.w*step(vP.y,uCl.y));rc*=mix(.35,1.,smoothstep(-.3,.1,R.y));c+=rc*f*(1.-ro*.75);c+=uSunC*sh*min(ggx(N,V,uSun,max(ro,.09)),40.)*sp*1.1;
 c+=fire(vP,N,V,ro,sp*2.+.1,.08)*mix(alb,vec3(1.),.0)+em;o=pack(fogIt(c,vP));o.a=uMask;}`;
const FS_DEPTH=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1);}`;
/* the sea is a sum of waves drawn into two small pictures that repeat; .b etc: see gl.js */
const FS_WAVE=`#version 300 es
precision highp float;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;in vec2 vU;uniform vec4 uW[48];uniform float uSz,uChop;
void main(){vec2 p=vU*uSz;vec3 d=vec3(0);vec2 s=vec2(0);float J=0.;for(int i=0;i<48;i++){vec4 w=uW[i];float k=max(length(w.xy),1e-4),th=dot(w.xy,p)+w.w;float c=cos(th)*w.z,q=sin(th)*w.z;d+=vec3(-w.x/k*q*uChop,c,-w.y/k*q*uChop);s-=w.xy*q;J+=k*c*uChop;}o0=vec4(d,J);o1=vec4(s,dot(s,s),J*J);}`;
const VS_SEA=COMMON+`layout(location=0)in vec2 aP;/* ring, turn */uniform mat4 uVP;uniform sampler2D uWA,uWB;uniform vec3 uSS;/* sizes, scale */out vec3 vP;out vec2 vQ;out float vH;void main(){float r=uSS.z*(pow(aP.x,1.)*1.6+4.*(exp(aP.x*.0655)-1.)),dr=uSS.z*(1.6+.262*exp(aP.x*.0655));float a=aP.y;vec2 p=uEye.xz+vec2(cos(a),sin(a))*r;vQ=p;float la=max(0.,log2(dr*256./uSS.x)),lb=max(0.,log2(dr*256./uSS.y));vec3 d=textureLod(uWA,p/uSS.x,la).xyz*(1.-smoothstep(2600.,6000.,r))+textureLod(uWB,p/uSS.y,lb).xyz*(1.-smoothstep(60.,220.,r));{float cd=length(vec2(r,uEye.y));d.xz*=1.-smoothstep(45.,130.,cd);}vH=d.y;vP=vec3(p.x+d.x,d.y,p.y+d.z);if(aP.x>158.5)vP=vec3(uEye.x+cos(a)*90000.,-30.,uEye.z+sin(a)*90000.);gl_Position=uVP*vec4(vP,1.);}`;
const FS_SEA=COMMON+LIGHT+`in vec3 vP;in vec2 vQ;in float vH;layout(location=0)out vec4 o;uniform sampler2D uWA,uWB,uWA1,uWB1,uRf;uniform vec3 uSS;uniform vec2 uRp;uniform float uHs,uRefOn;uniform vec4 uShip;/* heave, blast x,z,power */uniform mat4 uShipI;uniform vec4 uRing;
void main(){vec3 E=uEye-vP;float D=length(E);vec3 V=E/D;vec2 p0=-V.xz*uEye.y/max(V.y,.004),gx=dFdx(p0),gy=dFdy(p0);vec4 a=textureGrad(uWA1,vQ/uSS.x,gx/uSS.x,gy/uSS.x),b=textureGrad(uWB1,vQ/uSS.y,gx/uSS.y,gy/uSS.y);{const mat2 m2=mat2(.6,.8,-.8,.6);vec4 b2=textureGrad(uWB1,m2*vQ/uSS.y*.713+.4,m2*gx/uSS.y*.713,m2*gy/uSS.y*.713);b2.xy=b2.xy*m2;b=mix(b,b2,.5);b.xy*=1.3;b.z*=1.5;}float kb=smoothstep(250.,1100.,D),ka=smoothstep(90.,500.,D);{const mat2 r1=mat2(.9703,.2419,-.2419,.9703),r2=mat2(.9455,-.3256,.3256,.9455);vec4 a2=textureGrad(uWA1,r1*vQ/uSS.x*.83+.31,r1*gx/uSS.x*.83,r1*gy/uSS.x*.83),a3=textureGrad(uWA1,r2*vQ/uSS.x*.61+.77,r2*gx/uSS.x*.61,r2*gy/uSS.x*.61);a2.xy=a2.xy*r1;a3.xy=a3.xy*r2;vec4 am=(a+a2+a3)/3.;am.xy*=1.6;am.z*=1.05;a=mix(a,am,ka);vec4 bm=textureLod(uWB1,vec2(.5),9.);b=mix(b,vec4(0.,0.,bm.z,bm.w),kb);}vec2 q=vQ*.21;float fd=1.-smoothstep(30.,170.,D);vec2 rp=(vec2(texture(uNz,q+uT*vec2(.035,.05)).b,texture(uNz,q*1.07+.7+uT*vec2(-.045,.03)).a)-.5)*.30*fd;
 vec2 g=a.xy+b.xy+rp;float var=max(a.z-dot(a.xy,a.xy),0.)+max(b.z-dot(b.xy,b.xy),0.)+.0030+.004*(1.-fd);
 /* blast from the engine pushes the water flat and outwards */float bl=0.;vec2 bd=vP.xz-uShip.yz;float br=length(bd);if(uShip.w>0.){float w=exp(-pow(br/(7.+uShip.w*9.),2.));bl=uShip.w*exp(-br/(9.+13.*uShip.w));g+=normalize(bd+.01)*sin(br*1.9-uT*22.)*.35*bl;var+=.05*bl;}
 vec3 N=normalize(vec3(-g.x,1.,-g.y));if(dot(N,V)<.02)N=normalize(N+V*(.03-dot(N,V)));float s=sqrt(var),nv=sat(dot(N,V));float F=.02+.98*pow(1.-nv,5.*exp(-2.69*s))/(1.+22.7*pow(s,1.5));
 vec3 R=reflect(-V,N);R.y=abs(R.y);R=normalize(R+vec3(0.,s*.55,0.));vec3 sk=skyL(R);sk=mix(sk,mix(uAmbH,uAmbU,R.y)*1.05,uCl.w);float cv=cover(vP.xz+R.xz/max(R.y,.08)*uCl.y);sk=mix(sk,uSunC*.10+uAmbU*.8,cv*.42*(1.-uCl.w)*smoothstep(.02,.3,R.y));
 if(uRefOn>0.){vec2 u=gl_FragCoord.xy*uRp;vec2 of=N.xz*vec2(.5,.7)*min(1.,30./D+.08);vec4 r=texture(uRf,clamp(u+vec2(of.x,-abs(of.y)),vec2(.002),vec2(.998)));sk=mix(sk,un(r.rgb/max(r.a,.01)),r.a*uRefOn);}
 float cs=csh(vP),sh=shadow(vP,vec3(0,1,0))*cs;vec3 L=amb(vec3(0,1,0))+uSunC*sat(uSun.y)*(.3+.7*sh)*.32*mix(.25,1.,cs)+lamps(vP,vec3(0,1,0));vec3 deep=mix(vec3(.0030,.030,.058),vec3(.010,.036,.040),uCl.w);vec3 body=deep*L*1.6;
 body+=vec3(.012,.085,.075)*(uSunC*.10*cs*pow(sat(dot(-V,uSun)*.5+.5),4.)+amb(vec3(0,1,0))*.25)*sat(vH/max(uHs,.4)*.8+.1)*sat(1.-V.y*1.1);
 vec3 fr=fire(vP,N,V,clamp(sqrt(s)*.9,.2,.7),1.6,.3);vec3 c=mix(body,sk,F)+fr*vec3(.05,.08,.09)*.9;vec3 fs=fire(vP,N,V,clamp(sqrt(s)*.75,.2,.6),1.,0.);c+=fs*F*2.;
 c+=uSunC*sh*min(ggx(N,V,uSun,clamp(sqrt(s*1.35),.16,.8)),50.)*.045;
 /* foam: where waves fold, along the hull, and under the blast */
 vec4 A=mix(texture(uWA,vQ/uSS.x),texture(uWA,mat2(.9703,.2419,-.2419,.9703)*vQ/uSS.x*.83+.31),ka*.5),B=mix(texture(uWB,vQ/uSS.y),textureLod(uWB,vec2(.5),9.),kb);float J=A.w+B.w*.45;float n=texture(uNz,vQ*.043+uT*.004).r*.5+texture(uNz,vQ*.19-uT*.01).g*.32+texture(uNz,vQ*.71).b*.18;float jl=max(a.w-A.w*A.w,0.);float fo=smoothstep(.40,.78,J*(.9+uHs*.06)+sqrt(jl)*.35+(n-.5)*.9)*sat(uHs*.55-.12);fo=max(fo,smoothstep(.10,.75,(J+.12)*sat(uHs*.3))*smoothstep(.52,.70,n)*.55);
 vec3 l=(uShipI*vec4(vP,1.)).xyz;vec2 dq=abs(l.xz)-vec2(45.5,15.);float dh=length(max(dq,0.))+min(max(dq.x,dq.y),0.);fo=max(fo,smoothstep(5.5+3.*n,.2,dh)*smoothstep(.36,.62,n)*.9);vec2 ct=vec2(abs(l.x)-46.,abs(l.z)-13.);fo=max(fo,exp(-dot(ct,ct)/40.)*smoothstep(.3,.6,n));
 fo=max(fo,sat(bl*1.7)*smoothstep(.25,.7,n+bl*.35));if(uRing.w>0.){float rr=length(vP.xz-uRing.xy),w=uRing.z;fo=max(fo,smoothstep(4.+w*.10,0.,abs(rr-w))*uRing.w*smoothstep(.25,.6,n)+uRing.w*smoothstep(w,w*.3,rr)*smoothstep(.45,.65,n)*.8);}
 vec3 fc=vec3(.70,.75,.77)*(L*.85+fire(vP,vec3(0,1,0),V,.9,.0,.35));c=mix(c,fc,sat(fo)*.88);
 c=fogIt(c,vP);vec2 hz=-V.xz/max(length(V.xz),1e-4);vec3 hs=mix(skyL(vec3(hz.x,.008,hz.y)),uAmbH*.9,uCl.w*smoothstep(uCl.z,uCl.y,uEye.y));c=mix(c,hs,smoothstep(12000.,46000.,D));o=pack(c);o.a=.75;}`;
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
 c+=uNight*(vec3(.0050,.0092,.0235)+vec3(.012,.015,.022)*pow(1.-sat(y),10.));if(v<0.)c*=mix(1.,.5,sat(-v*3.));o=vec4(max(c,0.),1.);}`;
const FS_SKY=COMMON+`in vec2 vU;out vec4 o;uniform mat4 uIVP;uniform vec3 uMoon;
void main(){vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);vec3 c=skyL(vec3(d.x,max(d.y,.006),d.z));if(d.y>-.02){float y=max(d.y,0.);vec2 q=d.xz/(y+.13);vec2 cq=q*vec2(.012,.05);float ci=smoothstep(.50,.8,nzs(cq*4.+.37).r*.7+nzs(cq*11.).g*.3)*smoothstep(.05,.4,d.y);c+=uSunC*ci*.05*(1.-uNight*.6);
  float s=dot(d,uSun);if(uNight<.5)c+=uSunC*smoothstep(.99990,.99996,s)*30.*step(0.,uSun.y+.02);else{float r=acos(clamp(s,-1.,1.))/.0085;if(r<1.){vec3 u=normalize(cross(uSun,vec3(0,1,0))),w=cross(u,uSun);vec2 m=vec2(dot(d,u),dot(d,w))/.0085;float mr=nzs(m*.09+.2).r*.7+nzs(m*.3).g*.3;c=vec3(1.,.96,.88)*(.9+.9*mr)*smoothstep(1.,.93,r)*sqrt(max(1.-r*r*.6,0.))*1.6;}c+=vec3(.5,.6,.8)*.05*exp(-r*.35);}
  vec3 sd=d*230.;vec3 i=floor(sd);float r=h2(i.xy+i.z*17.1);c+=mix(vec3(1.,.85,.7),vec3(.7,.82,1.),fract(r*771.))*step(.9955,r)*smoothstep(.45,.05,length(fract(sd)-.5))*uNight*.6*smoothstep(.02,.3,d.y)*(.4+fract(r*3331.));}
 c=mix(c,uAmbH*.9,uCl.w*smoothstep(uCl.z,uCl.y,uEye.y));o=pack(c);}`;
/* a cube of puffy noise, made once, one slice at a time */
const FS_N3=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform float uZ;vec3 h(vec3 p,float m){p=mod(p,m);p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float wo(vec3 p,float m){p*=m;vec3 i=floor(p),f=p-i;float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 r=g+h(i+g,m)-f;d=min(d,dot(r,r));}return 1.-sqrt(d);}
float va(vec3 p,float m){p*=m;vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);float r=0.;for(int k=0;k<8;k++){vec3 g=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,g);r+=h(i+g,m).x*w.x*w.y*w.z;}return r;}
void main(){vec3 p=vec3(vU,uZ);float a=wo(p,4.)*.55+wo(p,8.)*.28+wo(p,16.)*.17;float b=va(p,4.)*.5+va(p,8.)*.27+va(p,16.)*.15+va(p,32.)*.08;o=vec4(a*.75+b*.35,b,wo(p,8.)*.6+wo(p,16.)*.4,1.);}`;
/* clouds you fall through: walk along each line of sight and add up fog lit by the sun */
const FS_CLOUD=COMMON+`in vec2 vU;out vec4 o;uniform mat4 uIVP;uniform sampler3D uN3;uniform float uN;uniform vec4 uEa,uEc;
float den(vec3 p,bool fine){float h=(p.y-uCl.y)/(uCl.z-uCl.y);if(h<0.||h>1.)return 0.;float c=cover(p.xz);if(c<=0.)return 0.;float top=mix(.10,1.,c*c);if(uCl.w>.5){vec2 w=p.xz+uCO;top=.30+.75*smoothstep(.25,.75,textureLod(uNz,w/5200.,0.).g*.62+textureLod(uNz,w/1500.+.2,0.).r*.38);}float b=min(1.,c*1.15)*smoothstep(0.,.05,h)*smoothstep(top,top*.35,h);if(b<=0.)return 0.;vec3 q=vec3(p.x+uCO.x+uT*4.,p.y,p.z+uCO.y);float n=textureLod(uN3,q/430.,0.).r;if(fine)n=n*.70+textureLod(uN3,q/118.,0.).b*.30;return sat((b-(1.-n)*.62)*2.1);}
void main(){vec4 a=uIVP*vec4(vU*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);if(uCl.x<=0.){o=vec4(0,0,0,1);return;}float t0,t1;if(abs(d.y)<1e-4)d.y=1e-4;float ta=(uCl.y-uEye.y)/d.y,tb=(uCl.z-uEye.y)/d.y;t0=max(min(ta,tb),0.);t1=max(ta,tb);if(d.y<0.)t1=min(t1,-uEye.y/d.y);t1=min(t1,30000.);if(t1<=t0){o=vec4(0,0,0,1);return;}
 ivec2 px=ivec2(gl_FragCoord.xy)&3;int bi=px.x+px.y*4;const float by[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);float j=(by[bi]+.5)/16.;
 float T=1.,md=0.,w=0.;vec3 C=vec3(0);float mu=dot(d,uSun);float ph=mix(.55*(1.-.36)/pow(1.36-1.2*mu,1.5),.8,.45)*.5+.12;float t=t0,st=max((t1-t0)/uN,14.);st=max(st*.55,14.+t0*.010);t+=st*j;vec3 up=uAmbU*(1.+uFlash*30.),dn=mix(uAmbD,uAmbH,.6)*(1.+uFlash*30.);
 for(int i=0;i<64;i++){if(float(i)>=uN||t>t1||T<.015)break;vec3 p=uEye+d*t;float e=den(p,true);if(e>.003){float od=den(p+uSun*35.,true)*45.+den(p+uSun*110.,false)*95.+den(p+uSun*260.,false)*190.;od*=.030;float h=(p.y-uCl.y)/(uCl.z-uCl.y);vec3 S=uSunC*ph*(exp(-od)+.45*exp(-od*.22)*.6)*(1.-exp(-e*9.)*.6)+mix(dn,up,h*.7+.3)*.62;vec3 q=p-uEa.xyz;S+=uEc.rgb*uEa.w*.25/(200.+dot(q,q));float k=1.-exp(-e*st*.030);md+=t*T*k;w+=T*k;C+=S*T*k;T*=1.-k;t+=st;}else t+=st*1.25;st*=1.035;}
 if(w>1e-4){md/=w;vec3 p=uEye+d*md;C=fogIt(C/w,p)*w;}else md=1e6;o=vec4(C,T);gl_FragDepth=md/60000.;}`;
/* everything solid, then shade from nearby things, then clouds in front */
const FS_COMP=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uAO,uD,uC,uCD;uniform vec2 uHp,uCp;uniform float uUseV,uCloudOn;uniform mat4 uIP;
vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0011);}
void main(){vec4 s=texture(uA,vU);vec3 c=un(s.rgb);if(uUseV>.5){float ao=0.;for(int i=0;i<4;i++)ao+=texture(uAO,vU+(vec2(i&1,i>>1)*2.-1.)*uHp*.5).r*.25;/* not on the sea: its big flat triangles would show */float sea=smoothstep(.62,.74,s.a)*smoothstep(.93,.80,s.a);c*=mix(ao,1.,max(sea,smoothstep(2.,8.,max(c.r,c.g))));}
 if(uCloudOn>.5){float z=texture(uD,vU).r;vec4 q=uIP*vec4(vU*2.-1.,z*2.-1.,1.);float L=length(q.xyz/q.w);vec4 k=vec4(0);float m=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 u=vU+(vec2(x,y)-1.5)*uCp;vec4 t=texture(uC,u);float cd=texture(uCD,u).r*60000.;float v=z>=1.?1.:smoothstep(cd*.96-6.,cd*1.04+6.,L);k+=vec4(t.rgb*v,mix(1.,t.a,v));}k/=16.;c=c*k.a+k.rgb;}o=vec4(c,s.a);}`;
/* the flame */
const VS_BOX=COMMON+`layout(location=0)in vec2 aP;uniform mat4 uVP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;
const FS_PLUME=COMMON+`in vec2 vU;out vec4 o;uniform sampler3D uN3;uniform sampler2D uD;uniform mat4 uIVP;uniform vec4 uPa,uPb;/* nozzle, length; way it blows, push */uniform vec4 uPg;/* ground height, engines, green, seed */uniform vec3 uPx;
float ns(vec3 p){return textureLod(uN3,p,0.).g;}
void main(){vec2 uv=vU;vec4 a=uIVP*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);float z=texture(uD,uv).r;vec4 w=uIVP*vec4(uv*2.-1.,z*2.-1.,1.);float tm=z>=1.?1e6:length(w.xyz/w.w-uEye);vec3 A=uPb.xyz,m=uEye-uPa.xyz;float Lp=uPa.w,pw=uPb.w;
 float hs=A.y<-.2?(uPa.y-uPg.x)/-A.y:1e5;float rem=max(Lp-hs,0.);vec3 X=normalize(cross(A,vec3(0,0,1.))),Z=cross(X,A);
 /* closest point of this line of sight to the flame's axis */
 float da=dot(d,A),ma=dot(m,A),k=1.-da*da;float tc=k<1e-4?0.:(da*ma-dot(d,m))/k;float sc=ma+da*tc;vec3 cp=m+d*tc-A*sc;float md=length(cp);vec3 C=vec3(0);float Rm=5.5+Lp*.09;float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uT*7.);
 if(md<Rm&&sc>-Rm*3.&&sc<Lp+Rm*3.){float H=min(sqrt(max(Rm*Rm-md*md,0.))/sqrt(max(k,.02)),60.);const int NN=26;for(int i=0;i<NN;i++){float u=(float(i)+jt)/float(NN)*2.-1.;float t=tc+H*u*abs(u);float dt=H*4.*abs(u)/float(NN)+H*.002;if(t<0.||t>tm)continue;vec3 p=m+d*t;float s=dot(p,A);if(s<-.1||s>min(Lp,hs))continue;vec3 q=p-A*s;vec2 c2=vec2(dot(q,X),dot(q,Z));float r=length(c2);
   if(uPg.y>2.){vec2 e=c2;float r3=min(r,min(length(c2-vec2(1.25,0.)),length(c2+vec2(1.25,0.))));r=mix(r3,max(r-.9,0.),smoothstep(2.,12.,s));}
   float x=s/Lp;float R=.50+.105*s*(1.-.45*x)+.25*smoothstep(0.,3.,s);vec3 np=vec3(c2*.085,s*.030-uT*3.4+uPg.w);float n=ns(np)*.62+ns(np*2.7+.3)*.38;float tb=smoothstep(.5,14.,s);float e=smoothstep(1.,.15,r/R+(n-.5)*1.7*tb)*(1.-smoothstep(.55,1.,x+(n-.5)*.5));float dark=1.-.72*smoothstep(3.6,.6,s)*smoothstep(.25,.8,r/R);
   float co=exp(-pow(r/(R*.42),2.));float dm=.62+.38*cos(s*3.1);float he=e*mix(1.,.30,x);vec3 col=mix(vec3(1.,.23,.035),vec3(1.,.62,.24),sat(he*1.5-.15+co*.35));col=mix(col,vec3(1.,.88,.68),co*exp(-s/11.)*.9);C+=col*(he*(5.5+13.*co*exp(-s/(9.+Lp*.12)))*mix(1.,dm,exp(-s/6.)*co)*dark)*dt*(.55+2.3/(1.+s*.22));}}
 /* where it hits the deck it spreads into a sheet of fire */
 if(rem>.5){vec3 I=uPa.xyz+A*hs;float q=d.y;float th=3.2+rem*.05;float t0=(uPg.x+th-uEye.y)/q,t1=(uPg.x-uEye.y)/q;if(t0>t1){float x=t0;t0=t1;t1=x;}t0=max(t0,0.);t1=min(t1,tm);float RR=4.+rem*.62;vec2 mm=uEye.xz-I.xz;float A2=dot(d.xz,d.xz),B2=dot(mm,d.xz),C2=dot(mm,mm)-RR*RR;float disc=B2*B2-A2*C2;if(disc>0.&&t1>t0){float sq=sqrt(disc);t0=max(t0,(-B2-sq)/A2);t1=min(t1,(-B2+sq)/A2);if(t1>t0){float dt=(t1-t0)/14.;for(int i=0;i<14;i++){vec3 p=uEye+d*(t0+dt*(float(i)+jt));float y=p.y-uPg.x;vec2 h=p.xz-I.xz;float r=length(h),an=atan(h.y,h.x);vec3 np=vec3(cos(an)*.5+.5,sin(an)*.5+.5,r*.035-uT*2.2);float n=ns(vec3(np.xy*.8,np.z))*.55+ns(vec3(h*.06,y*.08-uT*.9))*.45;float e=smoothstep(th,th*.3,y)*exp(-y/(.35+.075*r))*smoothstep(1.,.1,r/RR+(n-.5)*1.5);C+=mix(vec3(1.,.22,.03),vec3(1.,.66,.28),sat(e*1.3))*e*3.4*dt*(1.+3./(1.+r*.4));}}}}
 C*=pw;C=mix(C,vec3(.12,1.,.25)*dot(C,vec3(.6)),uPg.z);o=vec4(C,0.);}`;
/* smoke, steam, spray, fire and sparks */
const VS_PUFF=COMMON+`layout(location=0)in vec2 aP;layout(location=1)in vec4 i0;/* where, size */layout(location=2)in vec4 i1;/* kind, seed, strength, heat */layout(location=3)in vec4 i2;/* speed for streaks, turn */uniform mat4 uVP;uniform vec3 uR,uU;uniform vec2 uAsp;out vec2 vU;out vec3 vP;flat out vec4 vA;void main(){vA=i1;vU=aP;vec3 p=i0.xyz;vec4 c;if(i1.x>2.5){vec3 v=i2.xyz;c=uVP*vec4(p+v*(aP.y*.5),1.);vec4 e=uVP*vec4(p-v*.5,1.),f=uVP*vec4(p+v*.5,1.);vec2 dd=normalize((f.xy/f.w-e.xy/e.w)*uAsp+1e-5);c.xy+=vec2(-dd.y,dd.x)/uAsp*aP.x*max(i0.w*2.4,.0016*c.w);vP=p;}else{float s=sin(i2.w),k=cos(i2.w);vec2 q=mat2(k,s,-s,k)*aP;vP=p+(uR*q.x+uU*q.y)*i0.w;c=uVP*vec4(vP,1.);}gl_Position=c;}`;
const FS_PUFF=COMMON+LIGHT+`in vec2 vU;in vec3 vP;flat in vec4 vA;layout(location=0)out vec4 o;uniform sampler2D uD;uniform vec2 uRp;uniform mat4 uIP,uV;uniform vec3 uU;uniform float uFull;
void main(){vec2 uv=gl_FragCoord.xy*uRp;float z=texture(uD,uv).r;vec4 q=uIP*vec4(uv*2.-1.,z*2.-1.,1.);float sz=-q.z/q.w,pz=-(uV*vec4(vP,1.)).z;if(z>=1.)sz=1e6;float so=sat((sz-pz)/(vA.x>1.5?.6:2.2))*sat((pz-1.5)/4.);if(so<=0.)discard;
 if(vA.x>2.5){float a=smoothstep(1.,.0,abs(vU.x))*smoothstep(1.,.2,abs(vU.y));o=vec4(mix(vec3(1.,.25,.04),vec3(1.,.75,.35),vA.w)*vA.z*a*so*9.,0.);return;}
 float r=length(vU);if(r>1.)discard;float n=texture(uNz,vU*.15+vA.y).r,n2=texture(uNz,vU*.42+vA.y*3.).g,n3=texture(uNz,vU*1.1+vA.y*7.).b;float dn=smoothstep(1.,.1,r+(n-.5)*.95+(n2-.5)*.35)*(.55+.9*(n*.5+n2*.35+n3*.15));float a=sat(dn*vA.z)*so;
 vec3 N=normalize(vec3(vU,sqrt(max(1.-r*r,0.))));float up=dot(N.xy,vec2(0.,1.));float cs=csh(vP);float sh=vA.x<1.5?shadow(vP,vec3(0)):1.;vec3 sl=uSunC*.30*cs*sh*(.45+.35*sat(dot(uU,uSun))*N.y+.25*n2)+uSunC*.05*cs*pow(sat(dot(normalize(vP-uEye),uSun)),5.);vec3 al=vA.x<.5?vec3(.80,.79,.78):vA.x<1.5?mix(vec3(.030,.026,.024),vec3(.115,.100,.088),sat(n*1.5-.35+fract(vA.y*3.7)*.3)):vec3(1.05,1.10,1.12);
 vec3 c=al*(mix(uAmbH,uAmbU,.5+.4*up)*1.1*(1.+uFlash*9.)+sl+lamps(vP,vec3(0,1,0))*.7+fire(vP,vec3(0,1,0),normalize(uEye-vP),1.,0.,.75)*.9);
 float h=vA.w;if(vA.x>.5&&vA.x<1.5){float f=sat(h*1.6-(n2*.7+n*.5)*(1.6-h*.9)+.25);vec3 e=mix(vec3(1.,.13,.015),vec3(1.,.55,.16),f)*f*f*14.*(.5+n3);c+=e;}o=vec4(fogIt(c,vP)*a,a);}`;
/* the ring and the dotted line: guides drawn over the scene */
const VS_GUIDE=COMMON+`layout(location=0)in vec4 aP;uniform mat4 uVP;out float vA;out vec3 vP;void main(){vP=aP.xyz;vA=aP.w;gl_Position=uVP*vec4(aP.xyz,1.);}`;
const FS_GUIDE=COMMON+`in float vA;in vec3 vP;layout(location=0)out vec4 o;uniform vec4 uCol;uniform sampler2D uD;uniform vec2 uRp;uniform mat4 uIP,uV;void main(){vec2 uv=gl_FragCoord.xy*uRp;float z=texture(uD,uv).r;vec4 q=uIP*vec4(uv*2.-1.,z*2.-1.,1.);float sz=z>=1.?1e6:-q.z/q.w,pz=-(uV*vec4(vP,1.)).z;float k=sz<pz-.3?.28:1.;float a=uCol.a*vA*k;o=vec4(uCol.rgb*a,a*.55);}`;
const FS_AO=COMMON+`in vec2 vU;out vec4 o;uniform sampler2D uD;uniform mat4 uIP;uniform vec2 uPx;uniform float uPr;
ivec2 mx;vec3 vp(ivec2 q){q=clamp(q,ivec2(0),mx);float z=texelFetch(uD,q,0).r;vec4 a=uIP*vec4((vec2(q)+.5)*uPx*2.-1.,z*2.-1.,1.);return a.xyz/a.w;}
void main(){mx=textureSize(uD,0)-1;ivec2 c=clamp(ivec2(gl_FragCoord.xy)*2,ivec2(1),mx-1);vec3 p=vp(c);float D=-p.z;if(D>600.){o=vec4(1);return;}vec3 r=vp(c+ivec2(1,0)),l=vp(c-ivec2(1,0)),u=vp(c+ivec2(0,1)),b=vp(c-ivec2(0,1));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(b.z-p.z)?u-p:p-b;vec3 n=normalize(cross(dx,dy));
 float R=clamp(D*.035,.6,6.);float a=6.283*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));float oc=0.;float sr=min(R/D*uPr,.12)/uPx.x;
 for(int i=0;i<10;i++){float k=(float(i)+.5)/10.;float an=a+float(i)*2.399;vec3 q=vp(c+ivec2(floor(vec2(cos(an),sin(an))*sr*k+.5)))-p;float d=length(q);oc+=max(0.,dot(n,q)/max(d,1e-3)-.08)*smoothstep(R*1.6,R*.3,d);}
 o=vec4(clamp(1.-oc*.17,0.,1.));}`;
const FS_DOWN=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uFirst;
vec3 g(vec2 u){vec3 c=texture(uA,u).rgb;if(uFirst>.5){float m=max(c.r,max(c.g,c.b));c=min(c,vec3(60.));c/=1.+m*.03;}return c;}
void main(){vec3 c=g(vU)*.25;c+=(g(vU+uPx*vec2(1,1))+g(vU+uPx*vec2(-1,1))+g(vU+uPx*vec2(1,-1))+g(vU+uPx*vec2(-1,-1)))*.125;c+=(g(vU+uPx*vec2(2,0))+g(vU+uPx*vec2(-2,0))+g(vU+uPx*vec2(0,2))+g(vU+uPx*vec2(0,-2)))*.0625;o=vec4(c,1);}`;
const FS_UP=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;void main(){vec3 c=texture(uA,vU).rgb*.25;c+=(texture(uA,vU+uPx*vec2(1,0)).rgb+texture(uA,vU-uPx*vec2(1,0)).rgb+texture(uA,vU+uPx*vec2(0,1)).rgb+texture(uA,vU-uPx*vec2(0,1)).rgb)*.125;c+=(texture(uA,vU+uPx).rgb+texture(uA,vU-uPx).rgb+texture(uA,vU+uPx*vec2(1,-1)).rgb+texture(uA,vU+uPx*vec2(-1,1)).rgb)*.0625;o=vec4(c,1);}`;
const FS_COPY=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;void main(){o=texture(uA,vU);}`;
const FS_FINAL=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uB,uD,uNz;uniform vec2 uPx;uniform float uEx,uBl,uT,uMb,uRain,uAs;uniform mat4 uRe;uniform vec4 uHz,uHy;/* hot air: from, to on screen; width, strength */
vec3 aces(vec3 x){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
float sat(float x){return clamp(x,0.,1.);}
void main(){vec2 uv=vU;vec2 S=vec2(uAs,1.);if(uHy.y>0.){vec2 ab=(uHz.zw-uHz.xy)*S,p=(uv-uHz.xy)*S;float t=sat(dot(p,ab)/max(dot(ab,ab),1e-6));float d=length(p-ab*t);float k=smoothstep(uHy.x*(1.+t*2.),0.,d)*uHy.y;if(k>0.){vec2 n=vec2(texture(uNz,p*2.6/max(uHy.x*14.,.2)+vec2(0.,uT*1.7)).r,texture(uNz,p*2.6/max(uHy.x*14.,.2)+vec2(.5,uT*1.9)).g)-.5;uv+=n*k*.016*vec2(1.,1.3);}}
 vec4 s0=texture(uA,uv);vec3 c=s0.rgb;
 if(uMb>0.&&s0.a>.5){float z=texture(uD,uv).r;vec4 q=uRe*vec4(uv*2.-1.,z*2.-1.,1.);vec2 v=(uv-(q.xy/q.w*.5+.5))*uMb;float L=length(v);v*=min(1.,.06/max(L,1e-5));if(L>.0014){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;vec3 s=c;float w=1.;for(int i=0;i<10;i++){vec2 u=uv+v*((float(i)+.5+j)/10.-.5);vec4 t=texture(uA,u);float k=t.a;s+=t.rgb*k;w+=k;}c=s/w;}}
 c+=texture(uB,uv).rgb*uBl;c*=uEx;
 if(uRain>0.){float r=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=vU*S*vec2(16.+f*13.,1.1+f*.5);q.x+=q.y*(.9+f*.3);q.y+=uT*(4.6+f*1.1)+f*3.7;vec2 g=vec2(floor(q.x),0.);float h=fract(sin(g.x*127.1+f*31.7)*43758.5);float y=fract(q.y*.7+h*9.),x=abs(fract(q.x)-.5);r+=smoothstep(.055,.0,x)*smoothstep(0.,.08,y)*smoothstep(.42,.08,y)*step(.45,h)*(.55-f*.13);}c+=vec3(.55,.62,.68)*r*uRain*.16*(.3+dot(texture(uB,vU).rgb,vec3(1.))*.8);}
 vec2 p=vU-.5;c*=1.-dot(p,p)*.55;c=aces(c*1.2);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.10);c+=(fract(sin(dot(gl_FragCoord.xy+mod(uT,7.)*13.,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;o=vec4(clamp(c,0.,1.),1);}`;
