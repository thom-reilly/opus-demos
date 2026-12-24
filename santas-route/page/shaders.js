'use strict';
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const NOISE=`
float h1(float n){return fract(sin(n)*43758.5453);}
float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.5+vn(p*2.03)*.27+vn(p*4.1)*.15+vn(p*8.3)*.08;}
`;
const ATM=`
const float H=.0075,KC=14.5;const vec3 BR=vec3(.058,.135,.33)/H;const float BM=.022/H;
float sunOD(float r,float mu){float a=max(r-1.,0.),d=exp(-a/H);if(mu>=0.)return H*d/(mu+1./KC);float ht=r*sqrt(max(1.-mu*mu,0.))-1.;return 2.*H*KC*exp(-ht/H)-H*d/(-mu+1./KC);}
vec3 sunT(vec3 p,vec3 s){float r=length(p),mu=dot(p,s)/r;float ht=mu<0.?r*sqrt(max(1.-mu*mu,0.))-1.:1.;float v=smoothstep(-.0035,.0022,ht);if(v<=0.)return vec3(0);return v*exp(-(BR+BM)*clamp(sunOD(r,mu),0.,2.));}
`;
const VS_FULL=HEAD+`out vec2 uv;void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,.9999,1);}`;
const FS_GLOBE=HEAD+`in vec2 uv;out vec4 o;uniform vec3 cam,rx,ry,rz,sun,moon;uniform vec2 fov;uniform float T,joyA,moonSize,expo;uniform int Q;uniform sampler2D tLand,tSky,tLight,tJoy;
`+NOISE+ATM+`
const float PI=3.14159265;
vec3 stars(vec3 d){float a=T*.0+atan(sun.y,sun.x);vec3 q=vec3(d.x*cos(a)+d.y*sin(a),-d.x*sin(a)+d.y*cos(a),d.z);vec3 c=vec3(0);
 for(int k=0;k<2;k++){float s=k==0?130.:260.;vec3 g=q*s,i=floor(g);float r=h3(i+float(k)*17.);if(r>(k==0?.9925:.985)){vec3 j=vec3(h3(i+3.1),h3(i+5.7),h3(i+9.2))*.6+.2;float l=length(g-i-j);float m=pow(h3(i+1.3),7.);float tw=.8+.2*sin(T*(2.+5.*h3(i+2.))+r*900.);vec3 tint=mix(vec3(1.,.82,.62),vec3(.68,.82,1.),h3(i+4.4));c+=tint*(smoothstep(.22,.0,l)*(.10+2.6*m)*(k==0?1.:.4))*tw;}}
 vec3 gn=normalize(vec3(-.46,.32,.83));float b=dot(q,gn);float band=exp(-b*b*22.);float n=fb(q*7.),n2=fb(q*19.+4.);c+=vec3(.40,.50,.80)*band*max(n*1.6-.55,0.)*n2*.020;return c;}
vec3 moonc(vec3 d,out float cov){float r=length(cross(d,moon));cov=0.;if(dot(d,moon)<0.)r=2.-r;float R=moonSize;vec3 c=vec3(.55,.66,.95)*(.020*exp(-r/(R*3.2))+.0065*exp(-r/(R*12.)));
 if(r<R*1.04){vec3 u=normalize(cross(vec3(0,0,1),moon)),v=cross(moon,u);vec2 p=vec2(dot(d,u),dot(d,v))/R;float z=sqrt(max(1.-dot(p,p),0.));vec3 s=vec3(p,z);float m=smoothstep(.40,.66,fb(s*1.9+vec3(3.3,7.1,1.7))+.10*(vn(s*5.)-.5)+.12*(p.y-p.x)*.5);float f=vn(s*9.)*.5+vn(s*21.)*.3+vn(s*47.)*.2;
  float cr=0.;for(int k=0;k<7;k++){float fk=float(k);vec3 c0=normalize(vec3(h1(fk*3.1+1.)*2.-1.,h1(fk*5.3+2.)*2.-1.,.55));float q=length(s-c0),w=.035+.06*h1(fk*9.7);cr+=smoothstep(w*1.35,w,q)*.10+smoothstep(.55,.0,q)*.05*pow(vn(normalize(s-c0+1e-4)*7.),2.);}
  float a=mix(1.,.50,m)*(.78+.40*f)+cr;cov=smoothstep(1.03,.975,length(p));c=mix(c,vec3(1.,.965,.90)*a*(.80+.20*z)*1.75,cov);}return c;}
/* aurora: thin folded sheets round the magnetic pole */
const vec3 MP=vec3(.0481,-.1543,.9868);
vec3 aurora(vec3 ro,vec3 rd,float tmax,float dth){float lo=1.012,hi=1.060;float b=dot(ro,rd),c=dot(ro,ro);float dh=b*b-c+hi*hi;if(dh<=0.)return vec3(0);float r0=sqrt(c);float t0=max(-b-sqrt(dh),0.),t1=min(-b+sqrt(dh),tmax);float dl=b*b-c+lo*lo;if(dl>0.&&r0>lo){float tl=-b-sqrt(dl);if(tl>0.)t1=min(t1,tl);}if(t1<=t0)return vec3(0);
 vec3 mid=normalize(ro+rd*(t0+t1)*.5),e0=normalize(ro+rd*t0),e1=normalize(ro+rd*t1);float m0=min(min(acos(clamp(dot(mid,MP),-1.,1.)),acos(clamp(dot(e0,MP),-1.,1.))),acos(clamp(dot(e1,MP),-1.,1.)));m0=min(m0,min(acos(clamp(dot(normalize(mix(ro+rd*t0,ro+rd*t1,.25)),MP),-1.,1.)),acos(clamp(dot(normalize(mix(ro+rd*t0,ro+rd*t1,.75)),MP),-1.,1.))));if(m0>.55)return vec3(0);
 int N=Q>1?44:Q==1?30:16;float ds=(t1-t0)/float(N);vec3 s=vec3(0);vec3 X=normalize(cross(MP,vec3(1,0,0))),Y=cross(MP,X);
 for(int i=0;i<N;i++){float t=t0+ds*(float(i)+dth);vec3 p=ro+rd*t;float r=length(p),a=r-1.;vec3 n=p/r;float co=acos(clamp(dot(n,MP),-1.,1.));if(co>.55||co<.16)continue;float ml=atan(dot(n,Y),dot(n,X));vec3 q=vec3(cos(ml),sin(ml),0.);
  float w=.345+.035*sin(ml*2.+T*.05)+.018*sin(ml*5.-T*.07+1.)+.034*(vn(q*2.6+T*.035)-.5)*2.+.007*(vn(q*11.-T*.09)-.5)*2.;float sh=0.;
  for(int k=0;k<3;k++){float fk=float(k);float ww=w-.045*fk+.012*sin(ml*(9.+fk*4.)+fk*2.+T*.13)+.010*(vn(q*(5.+fk*3.)+fk*7.+T*.11)-.5)*2.;float dd=(co-ww)/(.0042+.0025*fk);sh+=exp(-dd*dd)*smoothstep(.30,.72,vn(q*(2.6+fk)+fk*11.-T*.045))*(1.-.22*fk);}
  vec3 rh=rd-n*dot(rd,n);float hl=length(rh);sh*=mix(1.,smoothstep(.0,.8,abs(dot(rh/max(hl,.01),normalize(n*cos(co)-MP)))),smoothstep(.35,.8,hl));
  if(sh<.004)continue;float ray=.35+1.0*pow(vn(vec3(ml*95.,T*.55,co*8.)),2.)+.5*vn(vec3(ml*260.,T*1.1,3.));float up=(a-.0135)/.0465;float lowr=smoothstep(.0,.05,up);
  vec3 col=vec3(.10,1.,.42)*exp(-up*6.)*1.5+vec3(.16,.62,.70)*exp(-up*3.4)*.36+vec3(.62,.14,.62)*smoothstep(.12,.45,up)*exp(-up*2.6)*.62+vec3(1.,.22,.5)*exp(-up*42.)*.5;s+=col*sh*ray*lowr*ds;}
 return s*58.;}
vec2 uvOf(vec3 n){return vec2(atan(n.y,n.x)/(2.*PI)+.5,acos(clamp(n.z,-1.,1.))/PI);}
void main(){vec2 c=uv*2.-1.;vec3 rd=normalize(rz+rx*c.x*fov.x+ry*c.y*fov.y);vec3 ro=cam;float dth=h1(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+fract(T)*7.);
 float b=dot(ro,rd),cc=dot(ro,ro)-1.,h=b*b-cc;bool hit=h>0.&&b<0.;float t=hit?-b-sqrt(h):1e9;vec3 col=vec3(0);float cov=0.;
 vec3 n=vec3(0,0,1);
 if(hit){n=normalize(ro+rd*t);vec2 u=uvOf(n);vec2 dx=dFdx(u),dy=dFdy(u);dx.x-=round(dx.x);dy.x-=round(dy.x);float ld=max(length(dx),length(dy));if(ld>.05){dx=vec2(.0005);dy=vec2(.0005);}
  vec3 land=textureGrad(tLand,u,dx,dy).rgb;land*=land;vec3 sk=textureGrad(tSky,u,dx,dy).rgb;float water=smoothstep(.35,.65,sk.b);
  vec3 E=normalize(vec3(-n.y,n.x,1e-5)),N=cross(n,E);vec2 px=vec2(1./2048.,1./1024.);float cl=max(sqrt(1.-n.z*n.z),.08);
  float hx=textureGrad(tSky,u+vec2(px.x,0),dx,dy).g-textureGrad(tSky,u-vec2(px.x,0),dx,dy).g,hy=textureGrad(tSky,u-vec2(0,px.y),dx,dy).g-textureGrad(tSky,u+vec2(0,px.y),dx,dy).g;
  vec3 nn=normalize(n-(E*hx/cl+N*hy)*4.2*(1.-water));
  float lat=asin(n.z);float sn=fb(n*22.);float snow=smoothstep(.70,.90,lat+.17*(sn-.5)*2.+sk.g*.55)*(1.-water);float ice=smoothstep(1.17,1.24,lat+.05*(sn-.5)*2.)*water;snow=max(snow,ice);
  land=mix(land*vec3(.95,1.,1.05),vec3(.80,.86,.95)*(.75+.35*fb(n*160.)),snow);vec3 sea=vec3(.008,.026,.058);vec3 alb=mix(land,sea,water*(1.-ice));
  float md=max(dot(nn,moon),0.),sd=dot(nn,sun);vec3 st=sunT(n*1.0008,sun);vec3 V=-rd;
  /* clouds */
  float ta=t-.0032/max(dot(V,n),.18);vec3 cp=normalize(ro+rd*max(ta,0.));vec2 cu=uvOf(cp);cu.x+=T*.00004;float cd=textureGrad(tSky,cu,dx,dy).r;float near=smoothstep(.9,.05,t);float dn=fb(cp*210.+T*.01);cd=clamp(cd*1.15+near*(dn-.52)*.65*smoothstep(.02,.35,cd),0.,1.);cd=smoothstep(.03,.92,cd);
  vec3 ml=moon-n*dot(moon,n);vec2 so=vec2(dot(ml,E)/cl/(2.*PI),-dot(ml,N)/PI)*.0036;float cs=textureGrad(tSky,cu+so,dx,dy).r;float sh=1.-.55*smoothstep(.05,.8,cs);
  float edge=clamp((textureGrad(tSky,cu,dx,dy).r-cs)*2.2+.55,.0,1.5);
  vec3 ML=vec3(.58,.75,1.10)*.21;vec3 amb=vec3(.012,.021,.044);
  col=alb*(ML*md*sh+amb*(.35+.65*max(dot(n,moon),0.))+st*max(sd,0.)*1.5);
  vec3 hv=normalize(V+moon);float sp=pow(max(dot(n,hv),0.),420.)*2.2+pow(max(dot(n,hv),0.),60.)*.10;float rip=.6+.8*vn(n*2600.+T*.7);col+=water*(1.-ice)*(vec3(.75,.85,1.)*sp*rip*.42*sh);
  vec3 hs=normalize(V+sun);col+=water*(1.-ice)*st*pow(max(dot(n,hs),0.),140.)*3.*sh;
  /* town lights, before Santa and after */
  float day=smoothstep(-.10,.03,dot(n,sun));float L=textureGrad(tLight,u,dx,dy).r;float Lb=textureLod(tLight,u,4.5).r;float J=texture(tJoy,u).r*joyA;float sp2=mix(1.,.35+1.5*pow(vn(n*1500.),2.)*1.6,near);
  vec3 lamp=vec3(1.,.60,.26)*(L*L*1.05*sp2+L*.10)*(1.-day)*(1.-.35*J);vec3 joy=vec3(1.,.63,.20)*J*(1.-day*.8)*(.10+.55*L);
  vec3 lit=lamp+joy;col+=lit*(1.-cd*.82);
  vec3 cc3=vec3(.92,.95,1.)*(ML*1.55*max(dot(n,moon)*.8+.2,0.)*edge+amb*1.2+st*max(dot(n,sun)*.9+.1,0.)*1.7*mix(.6,1.1,edge));cc3+=vec3(1.,.56,.24)*Lb*.42*(1.-day)+vec3(1.,.62,.2)*J*Lb*.35*(1.-day);col=mix(col,cc3,cd*.90);
 }else{col=stars(rd)*smoothstep(-.35,.1,h1(1.)+.5);vec3 m=moonc(rd,cov);col=mix(col+m,m,cov);float sr=dot(rd,sun);if(sr>.9)col+=vec3(1.,.93,.8)*(smoothstep(.99984,.99992,sr)*60.+.6*pow(max(sr,0.),4000.)+.10*pow(max(sr,0.),220.));}
 /* air */
 const float RT=1.055;float dt=b*b-dot(ro,ro)+RT*RT;vec3 ext=vec3(1);if(dt>0.){float a0=max(-b-sqrt(dt),0.),a1=min(-b+sqrt(dt),t);if(a1>a0){int N=Q>1?20:Q==1?14:9;float ds=(a1-a0)/float(N);float od=0.;vec3 s=vec3(0),sm=vec3(0),smo=vec3(0);
   for(int i=0;i<N;i++){vec3 p=ro+rd*(a0+ds*(float(i)+.5+.6*(dth-.5)));float d=exp(-(length(p)-1.)/H)*ds;od+=d;vec3 tv=exp(-(BR+BM)*od*.9);vec3 l=sunT(p,sun)*tv*d;s+=l;sm+=l;smo+=tv*d*max(dot(normalize(p),moon)*.75+.25,0.);}
   float mu=dot(rd,sun);float pr=.0597*(1.+mu*mu),g=.78;float pm=.119*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
   ext=exp(-(BR*.42+BM)*od);col=col*ext+s*BR*pr*16.+sm*BM*pm*13.+smo*BR*vec3(.55,.80,1.)*.030;}}
 if(!hit&&b<0.){float ha=length(ro-rd*b)-1.;float g=(ha-.0195)/.0032;col+=vec3(.13,.42,.30)*exp(-g*g)*.026;}
 col+=aurora(ro,rd,t,dth)*(1.-.0*cov);
 o=vec4(max(col,0.)*expo,1);}`;
const VS_DOT=HEAD+`layout(location=0)in float ax;layout(location=1)in float ay;layout(location=2)in float al;layout(location=3)in float aS;layout(location=4)in float aT;uniform mat4 VP;uniform vec3 cam,sun,moon;uniform float clock,clockS,foc,mode,dpr,T,far;uniform sampler2D tSky;out vec3 vc;out float vs;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float lo=(ax-.5)*6.28318531,la=(.5-ay)*3.14159265;vec3 n=vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la));float f=dot(n,cam)-1.;if(f<0.){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vc=vec3(0);vs=0.;return;}
 vec3 p=n*1.0006;gl_Position=VP*vec4(p,1);float d=distance(p,cam);float id=float(gl_VertexID),r=h1(id),r2=h1(id+.37);float age=mode>.5?clock-aT:clockS-aS;
 float sz=foc*.00050*(.65+.8*r*r)/d;float day=smoothstep(-.10,.0,dot(n,sun));float cl=textureLod(tSky,vec2(ax,ay),0.).r;float k=(1.-.72*smoothstep(.1,.8,cl));
 vec3 c;float I;if(age<0.){c=mix(vec3(1.,.52,.20),vec3(1.,.78,.52),r2);I=(.10+.75*al)*(1.-day);sz*=.80;}
 else{float fl=exp(-age*2.6);vec3 g=vec3(1.,.70,.24);float q=h1(id+.71);if(q>.80)g=vec3(1.,.13,.09)*1.25;else if(q>.62)g=vec3(.12,.95,.28);float tw=.68+.42*sin(T*(1.6+3.*r)+r2*40.);c=mix(g,vec3(1.,.86,.55),clamp(fl*1.1,0.,1.)*.8);I=(1.05*tw+3.6*fl)*(1.-.75*day);sz*=1.12+1.3*fl;k=mix(k,1.,.35);}I*=mix(1.,.34,smoothstep(2.5*dpr,11.*dpr,sz));
 float m=1.25*dpr;float s=max(sz,m);I*=min(1.,pow(sz/m,1.15)+far*.16);float hz=smoothstep(0.,.02,f);vec3 V=normalize(cam-p);float gz=max(dot(V,n),.03);vec3 ex=exp(-vec3(.05,.12,.30)*.42/gz);vc=c*ex*I*k*hz;vs=s;gl_PointSize=min(s*2.6,64.*dpr);}`;
const FS_DOT=HEAD+`in vec3 vc;in float vs;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float g=exp(-r*5.5)-.004;o=vec4(vc*g*1.35,0);}`;
const VS_MESH=HEAD+`layout(location=0)in vec3 ap;layout(location=1)in vec2 am;layout(location=2)in vec3 an;layout(location=3)in float ao;layout(location=5)in vec4 i0;layout(location=6)in vec4 i1;uniform mat4 VP,M;uniform float ph,deer,inst,amp;out vec3 vw,vN,vl;flat out int vm;out float va;
vec3 rx3(vec3 p,vec3 c,float a){p-=c;float s=sin(a),k=cos(a);return vec3(p.x,p.y*k-p.z*s,p.y*s+p.z*k)+c;}vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 p=ap*4.*32767./8192.,n=an;int leg=int(am.y*255.+.5);vm=int(am.x*255.+.5);
 if(inst>.5){p=qr(i1,p)*i0.w;n=qr(i1,n);vl=p;vw=p+i0.xyz;vN=n;va=ao;gl_Position=VP*vec4(vw,1);return;}
 if(deer>.5){if(leg>0){bool bk=leg>2;float o=leg==1?0.:leg==2?.55:leg==3?2.75:3.3;float s=sin(ph+o),c=sin(ph+o+(bk?1.5:1.25));float zh=bk?-.52:.44;float a=(-s*.72-(bk?-.05:.12))*amp;float kn=max(c,0.)*(bk?-1.05:1.45)*amp+(bk?-.15:.25);float yk=bk?.60:.56;float wk=smoothstep(yk+.10,yk-.08,p.y),wh=smoothstep(1.12,.86,p.y);vec3 kc=vec3(0,yk,zh+(bk?.05:0.));p=rx3(p,kc,kn*wk);n=rx3(n,vec3(0),kn*wk);p=rx3(p,vec3(0,1.,zh),a*wh);n=rx3(n,vec3(0),a*wh);}
  float hd=smoothstep(.45,1.1,p.z)*smoothstep(1.,1.5,p.y);float na=.10*sin(ph+.6)*amp*hd;p=rx3(p,vec3(0,1.2,.6),na);n=rx3(n,vec3(0),na);float pi=.085*sin(ph+.2)*amp;p=rx3(p,vec3(0,1.,0.),pi);n=rx3(n,vec3(0),pi);p.y+=.09*sin(ph+1.4)*amp;}
 vl=p;vec4 w=M*vec4(p,1);vw=w.xyz;vN=mat3(M)*n;va=ao;gl_Position=VP*w;}`;
const FS_MESH=HEAD+`in vec3 vw,vN,vl;flat in int vm;in float va;out vec4 o;uniform vec3 cam,sun,moon,up,nose,lamp;uniform float glow,scl,sunv,expo,noseI,T;uniform vec3 suncol;
`+NOISE+`
vec3 env(vec3 r){float u=dot(r,up);vec3 c=mix(vec3(.30,.16,.055)*(.5+glow*2.2),vec3(.03,.05,.11),smoothstep(-.25,.15,u));c+=vec3(.7,.82,1.)*pow(max(dot(r,moon),0.),24.)*1.6;c+=suncol*pow(max(dot(r,sun),0.),16.)*2.5;c+=vec3(.16,.26,.5)*exp(-u*u*60.)*.6;return c;}
void main(){vec3 n=normalize(vN),V=normalize(cam-vw);if(dot(n,V)<0.)n=normalize(n-V*dot(n,V)*1.02);int m=vm;vec3 a;float gl=.25,sh=28.,metal=0.,wrap=.25;vec3 em=vec3(0);
 if(m==0){float f=fb(vl*vec3(26.,9.,26.));a=mix(vec3(.20,.095,.042),vec3(.40,.215,.105),f)*mix(.62,1.12,smoothstep(.5,1.35,vl.y));wrap=.4;gl=.10;sh=12.;}else if(m==1){a=vec3(.030,.022,.02);gl=.7;sh=50.;}else if(m==2){a=mix(vec3(.42,.30,.18),vec3(.72,.60,.42),smoothstep(1.8,2.5,vl.y));gl=.3;}else if(m==3){a=vec3(.60,.018,.020);gl=.36;sh=70.;if(vl.y>1.0&&abs(vl.z)<.75&&abs(vl.x)<.62){gl=.08;sh=10.;wrap=.45;a=vec3(.55,.020,.024)*(.85+.3*fb(vl*30.));}}
 else if(m==4){a=vec3(1.,.66,.24);metal=1.;sh=60.;gl=1.;}else if(m==5){a=vec3(.86,.86,.88)*(.82+.25*fb(vl*38.));wrap=.55;gl=.05;}else if(m==6){a=vec3(.78,.42,.30);wrap=.45;}else if(m==7){a=vec3(.36,.215,.105)*(.75+.4*fb(vl*vec3(16.,40.,16.)));gl=.05;wrap=.3;}else if(m==8){a=vec3(.028,.025,.028);gl=.6;}else if(m==9)a=vec3(.02,.30,.09);else if(m==11){a=vec3(.16,.07,.035);}else if(m==12){a=vec3(.70,.58,.44);wrap=.5;}else if(m==13)a=vec3(.04,.16,.52);else a=vec3(0);
 if(m==10){vec3 e=vl.y<1.55&&vl.z>1.2&&abs(vl.x)<.1?vec3(1.,.045,.02)*7.*noseI:vec3(1.,.62,.22)*6.;o=vec4(e*(.45+.55*max(dot(n,V),0.))*expo,1);return;}
 float ao=mix(.28,1.,va);vec3 L=vec3(0),S=vec3(0);vec3 mc=vec3(.66,.80,1.1)*.92;float d=max((dot(n,moon)+wrap)/(1.+wrap),0.);L+=mc*d;S+=mc*pow(max(dot(n,normalize(V+moon)),0.),sh)*gl;
 float s=max((dot(n,sun)+wrap)/(1.+wrap),0.);L+=suncol*s*1.6;S+=suncol*pow(max(dot(n,normalize(V+sun)),0.),sh)*gl*1.5;
 float u=dot(n,up);L+=vec3(1.,.56,.22)*(.10+.70*glow)*max(-u*.65+.35,0.)*ao;L+=vec3(.075,.105,.20)*(u*.4+.6)*ao;
 vec3 q=(lamp-vw)/scl;float r2=dot(q,q);L+=vec3(1.,.58,.22)*2.1/(1.+r2*.55)*max(dot(n,normalize(q))*.7+.3,0.)*ao;q=(nose-vw)/scl;r2=dot(q,q);L+=vec3(1.,.05,.025)*3.*noseI/(.35+r2*1.3)*max(dot(n,normalize(q))*.7+.3,0.);
 float fr=pow(clamp(1.-dot(n,V),0.,1.),3.);vec3 c;if(metal>.5){c=a*(env(reflect(-V,n))*1.35*ao+L*.42)+a*S*1.4;}else{c=a*L+S*.6*ao+env(reflect(-V,n))*(.04+.5*fr)*(gl>.5?1.:.35)*ao;}c+=vec3(.42,.58,1.)*fr*max(dot(n,moon)*.6+.4,0.)*.34*(.4+.6*ao);
 o=vec4(max(c,0.)*expo*.92,1);}`;
const VS_PART=HEAD+`layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 VP;uniform float t,foc,dpr;uniform vec3 up;out vec4 vc;void main(){float g=t-a.w,L=.9+1.5*fract(b.w*7.31);if(g<0.||g>L){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vc=vec4(0);return;}vec3 p=a.xyz+b.xyz*(1.-exp(-g*2.))*.5-up*.0016*g*g;gl_Position=VP*vec4(p,1);float w=gl_Position.w;float k=1.-g/L;float s=foc*.00042*(.35+1.3*fract(b.w*3.7))*(.4+.6*k)/w;float tw=.5+.5*sin(t*(9.+20.*fract(b.w*5.1))+b.w*60.);vec3 c=mix(vec3(1.,.66,.22),vec3(1.,.93,.78),fract(b.w*9.7));vc=vec4(c*k*k*(.4+1.7*tw)*1.7*min(1.,s/dpr),0);gl_PointSize=clamp(s*3.2,dpr*1.6,40.*dpr);}`;
const FS_PART=HEAD+`in vec4 vc;out vec4 o;uniform float expo;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float st=max(0.,1.-abs(p.x)*9.)*max(0.,1.-abs(p.y))+max(0.,1.-abs(p.y)*9.)*max(0.,1.-abs(p.x));o=vec4(vc.rgb*(exp(-r*9.)+st*.35)*expo,0);}`;
const VS_RIB=HEAD+`layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 VP;uniform vec2 px;uniform float t,wd,tailLen;uniform vec3 cam;out vec2 q;out float al;void main(){vec4 A=VP*vec4(a.xyz,1),B=VP*vec4(b.xyz,1);vec2 d=A.w>0.&&B.w>0.?normalize((B.xy/B.w-A.xy/A.w)/px+1e-6):vec2(1,0);float e=(gl_VertexID&1)==0?-1.:1.;bool s=gl_VertexID>1;vec4 P=s?B:A;P.xy+=vec2(-d.y,d.x)*e*wd*px*P.w;vec3 w=s?b.xyz:a.xyz;float tt=s?b.w:a.w;gl_Position=tt>t?vec4(2,2,2,1):P;q=vec2(e,0);vec3 v=w-cam;float bb=dot(cam,normalize(v)),h=bb*bb-dot(cam,cam)+1.;bool hid=h>0.&&bb<0.&&(-bb-sqrt(h))<length(v);al=hid?0.:mix(.28,1.,exp(-(t-tt)/tailLen));if(A.w<=0.||B.w<=0.)al=0.;}`;
const FS_RIB=HEAD+`in vec2 q;in float al;out vec4 o;uniform float I;void main(){float g=exp(-q.x*q.x*4.5);o=vec4(vec3(1.,.72,.30)*g*al*I+vec3(1.)*exp(-q.x*q.x*40.)*al*I*.6,0);}`;
const FS_DOWN=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D s;uniform vec2 px;uniform float first;vec3 g(vec2 d){vec3 c=texture(s,uv+d*px).rgb;return min(c,vec3(24.));}void main(){vec3 a=g(vec2(-2,2)),b=g(vec2(0,2)),c=g(vec2(2,2)),d=g(vec2(-2,0)),e=g(vec2(0)),f=g(vec2(2,0)),h=g(vec2(-2,-2)),i=g(vec2(0,-2)),j=g(vec2(2,-2)),k=g(vec2(-1,1)),l=g(vec2(1,1)),m=g(vec2(-1,-1)),n=g(vec2(1,-1));vec3 r=e*.125+(a+c+h+j)*.03125+(b+d+f+i)*.0625+(k+l+m+n)*.125;if(first>.5){float q=max(max(r.r,r.g),r.b);r*=smoothstep(.25,1.4,q)*.9+.10;}o=vec4(r,1);}`;
const FS_UP=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D s;uniform vec2 px;uniform float w;void main(){vec3 r=vec3(0);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)r+=texture(s,uv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(r/16.*w,1);}`;
const FS_FIN=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D s,bl;uniform float T,blm;uniform vec2 res;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec3 c=texture(s,uv).rgb+texture(bl,uv).rgb*blm;c=min(c,vec3(60.));vec2 q=(uv-.5)*vec2(res.x/res.y,1.)*.9;c*=1.-.34*smoothstep(.25,1.1,length(q));c=aces(c*1.25);c=pow(c,vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+T)*43758.5);c+=(g-.5)*.014;o=vec4(c,1);}`;
