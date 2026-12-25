'use strict';
const HEAD=`#version 300 es
precision highp float;precision highp sampler3D;precision highp sampler2D;
uniform vec3 uA,uU,uWx,uCL,uCR;uniform vec4 uB0;uniform vec2 uB1;/* k,l,t,r ; la,ra */
uniform vec4 uCut;uniform float uSide;/* the knife: a flat plane through the resting heart */
uniform vec3 uO,uSz;uniform float uBand;uniform float uDbg;`;
/* same math as deform() in model.js */
const DEFORM=`
float RIN(float s){return s>1.6?2.5*sqrt(max(.0004,1.-pow(min(1.,(s-1.6)/6.5),2.1))):2.5;}
float outR(float x,float ri){return x<ri?uB0.x*x:sqrt(uB0.x*uB0.x*ri*ri+(x*x-ri*ri)/uB0.y);}
vec3 bend(vec3 q){float s=dot(q,uA),u=dot(q,uU),w=dot(q,uWx),r=max(.001,length(vec2(u,w))),ri=RIN(s),ro=ri+1.;float r1=r<ro?outR(r,ri):outR(ro,ri)+r-ro;float far=1.-smoothstep(4.1,5.4,w),wv=smoothstep(-1.6,.9,s)*far;
 if(r>ro){float ca=smoothstep(-.05,.42,u/r);r1-=(1.-uB0.w)*1.8*min(1.,(r-ro)/3.4)*ca*(1.-smoothstep(5.4,7.6,s));}r1=r+(r1-r)*wv;float a=uB0.z*(clamp(s/8.,-.1,1.)-.2)*wv,c=cos(a),n=sin(a);vec2 p=vec2(u*c-w*n,u*n+w*c)*r1/r;float ds=(1.-uB0.y)*(s>0.?max(0.,8.6-s):8.6*smoothstep(-6.5,0.,s))*far;
 vec3 o=q+uU*(p.x-u)+uWx*(p.y-w)+uA*ds;o+=(uCL-q)*(1.-uB1.x)*(1.-smoothstep(1.5,3.5,length(q-uCL)));o+=(uCR-q)*(1.-uB1.y)*(1.-smoothstep(1.725,4.025,length(q-uCR)));return o;}
void bendN(vec3 q,vec3 n,out vec3 P,out vec3 Nn){vec3 t=normalize(abs(n.y)<.8?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);const float e=.05;P=bend(q);vec3 a=bend(q+t*e)-P,c=bend(q+b*e)-P;Nn=normalize(cross(a,c));}`;
const VS_MAIN=HEAD+DEFORM+`
layout(location=0)in vec3 aQ;layout(location=1)in vec3 aN;layout(location=2)in vec4 aX;uniform mat4 uVP,uM;out vec3 vQ,vP,vN,vR;out vec4 vX;
void main(){vec3 P,N;bendN(aQ,aN,P,N);vQ=aQ;vR=aN;vX=aX;vP=(uM*vec4(P,1)).xyz;vN=mat3(uM)*N;gl_Position=uVP*vec4(vP,1);}`;
/* flat sheet that covers the cut, bent along with the heart */
const VS_CUT=HEAD+DEFORM+`
uniform vec3 uCx,uCy,uC0;uniform float uGrid;uniform mat4 uVP,uM;out vec3 vQ,vP,vN,vR;out vec4 vX;
void main(){int i=gl_VertexID/6,c=gl_VertexID%6,g=int(uGrid);vec2 k=vec2(i%g,i/g)+vec2(c==1||c==2||c==4?1:0,c==2||c==4||c==5?1:0);vec2 u=k/uGrid*2.-1.;vec3 q=uC0+uCx*u.x*9.4+uCy*u.y*9.4,P,N;bendN(q,uCut.xyz*uSide,P,N);vQ=q;vR=uCut.xyz*uSide;vX=vec4(0);vP=(uM*vec4(P,1)).xyz;vN=mat3(uM)*N;gl_Position=uVP*vec4(vP,1);}`;
const LIGHT=`
uniform sampler3D uD,uMt,uE,uNz;uniform vec3 uEye,uELo,uESz;uniform float uSpark,uT,uOxy,uTaps;uniform mat4 uM;in vec3 vQ,vP,vN,vR;in vec4 vX;layout(location=0)out vec4 o;
float D(vec3 q){return(texture(uD,(q-uO)/uSz).r*2.-1.)*uBand;}
float nz(vec3 q){return texture(uNz,q).r;}
bool gone(vec3 q){return uSide*(dot(q,uCut.xyz)-uCut.w)>0.;}
const vec3 L1=vec3(-.50,.62,.60),L2=vec3(.92,.12,-.36);
/* the room: a big soft lamp up left, a cold strip behind right, green cloth all round */
vec3 room(vec3 d,float r){float k=mix(60.,5.,sqrt(r));vec3 c=mix(vec3(.0075,.0215,.0205),vec3(.019,.051,.049),smoothstep(-.7,.9,d.y));vec3 a=normalize(L1);vec3 x=normalize(cross(a,vec3(0,1,0))),y=cross(x,a);float f=dot(d,a);vec2 p=vec2(dot(d,x),dot(d,y))/max(f,.05);float e=.03+r*.7;float w=f>0.?smoothstep(.42+e,.42-e,abs(p.x))*smoothstep(.62+e,.62-e,abs(p.y)):0.;c+=w*vec3(4.1,3.8,3.4)/(1.+r*5.);
 vec3 b=normalize(L2);f=dot(d,b);p=vec2(dot(d,normalize(cross(b,vec3(0,1,0)))),d.y)/max(f,.05);w=f>0.?smoothstep(.16+e,.16-e,abs(p.x))*smoothstep(1.5+e,1.5-e,abs(p.y)):0.;return c+w*vec3(1.05,1.75,2.05)/(1.+r*4.);}
/* soft shadow and closeness, felt out through the distance volume; what the knife took away casts nothing */
vec2 shade(vec3 q,vec3 n,vec3 l,float j){float ao=0.,w=.55;for(int i=1;i<=4;i++){float h=.09*float(i*i)*.55+.05;vec3 p=q+n*h;float d=gone(p)?h:min(D(p),h);ao+=w*(h-d)/h;w*=.62;}float s=1.,t=.10+.06*j;int N=int(uTaps);for(int i=0;i<N;i++){vec3 p=q+n*.07+l*t;if(gone(p))break;float d=D(p);s=min(s,.5+.5*d/(.06*t+.035));if(s<.02)break;t+=clamp(d*.9,.16,.45)+t*.10;}return vec2(clamp(1.-ao*.92,.04,1.),smoothstep(0.,1.,clamp(s,0.,1.)));}
vec3 lit(vec3 alb,vec3 sss,vec3 N,vec3 V,vec2 sh,float ro,float coat,float thin,mat3 M){vec3 a=normalize(L1),b=normalize(L2);float nl=dot(N,a),n2=dot(N,b);
 vec3 wrap=clamp((vec3(nl)+sss*.55)/(1.+sss*.55),0.,1.);vec3 lo=mix(sh.y*vec3(1),pow(vec3(sh.y+.001),1.-sss*.55),.8);vec3 c=alb*wrap*lo*vec3(2.42,2.16,1.94);c+=alb*clamp((n2+.25)/1.25,0.,1.)*vec3(.33,.55,.62)*sh.x;vec3 am=mix(vec3(.030,.055,.053),vec3(.125,.165,.163),N.y*.5+.5);c+=alb*am*pow(vec3(sh.x),1.-sss*.45);
 c+=alb*sss*thin*(.35+.65*clamp(-nl+.3,0.,1.))*vec3(.95,.37,.25);
 vec3 R=reflect(-V,N);float nv=clamp(dot(N,V),0.,1.),F=.035+.965*pow(1.-nv,5.);float occ=clamp(sh.x*1.25-.1,0.,1.);c+=room(R,ro)*F*coat*occ*mix(.35,1.,sh.y);vec3 H=normalize(a+V);float nh=max(dot(N,H),0.),al=ro*ro+.004;float dn=nh*nh*(al*al-1.)+1.;c+=al*al/(3.14*dn*dn)*.045*coat*max(nl,0.)*sh.y*vec3(3.,2.9,2.7);return c;}
vec3 spark(vec3 q,vec3 n,vec3 alb,float on){if(uSpark<=0.)return vec3(0);vec2 e=max(max(texture(uE,(q-uELo)/uESz).rg,texture(uE,(q-n*.22-uELo)/uESz).rg),texture(uE,(q-n*.50-uELo)/uESz).rg);float g=smoothstep(.10,.80,e.r);float v=e.g*e.g*e.g;return uSpark*on*(g*g*vec3(.03,.24,1.00)+g*vec3(.015,.10,.38)+v*(alb*vec3(.10,.17,.36)+vec3(.004,.013,.030)));}
float fib(vec3 q,vec3 f,float k){float s=0.;for(int i=-2;i<3;i++)s+=nz(q*k+f*float(i)*.052);return s*.2;}
vec3 fibDir(vec3 q,float dep){float s=dot(q,uA);vec3 r=q-uA*s;r=normalize(r-uU*.8*step(3.4,length(r)));vec3 c=cross(uA,r);float h=mix(-1.05,1.05,dep);return normalize(c*cos(h)+uA*sin(h));}
float dith(){return fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));}`;
const FS_SKIN=HEAD+LIGHT+`
void main(){if(gone(vQ))discard;vec3 V=normalize(uEye-vP),N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 m=texture(uMt,(vQ-uO)/uSz).rgb;vec3 n0=normalize(vR);vec3 mi=texture(uMt,(vQ-n0*.10-uO)/uSz).rgb;float inn=smoothstep(.40,.60,m.b),ves=m.g*2.-1.,va=smoothstep(.25,.75,abs(ves));float s=dot(vQ,uA);
 float n1=nz(vQ*.16),n2=nz(vQ*.43+.3),n3=nz(vQ*1.25);float lob=nz(vQ*.62+.1);float fat=(1.-inn)*smoothstep(.30,.68,m.r*1.05+(lob-.5)*.95+(nz(vQ*1.9)-.5)*.45)*(1.-va*.6);
 vec3 fd=fibDir(vQ,inn);float fb=fib(vQ,fd,.75),fb2=fib(vQ+3.,fd,1.6);
 vec3 mus=mix(vec3(.30,.036,.026),vec3(.56,.115,.080),smoothstep(.30,.72,fb*.7+n1*.3));mus=mix(mus,vec3(.62,.24,.17),smoothstep(.60,.80,fb2)*.45);float at=smoothstep(.6,-.9,s);mus=mix(mus,mus*vec3(.92,.86,.98)+vec3(.05,.022,.026),at*.75);
 vec3 art=mix(vec3(.74,.47,.36),vec3(.86,.66,.52),n1)+vec3(.02,-.05,-.05)*smoothstep(.55,.75,n2),ven=mix(vec3(.46,.29,.34),vec3(.64,.47,.50),n1);float pul=smoothstep(2.0,3.4,vQ.y+vQ.x*.55);ven=mix(ven,mix(vec3(.66,.46,.42),vec3(.78,.62,.57),n1),pul*step(-3.2,vQ.x));
 vec3 alb=mix(mus,ves>0.?art:ven,va);vec3 fa=mix(vec3(.80,.49,.15),vec3(.93,.72,.36),lob);alb=mix(alb,fa,fat*.93);
 vec3 en=mix(vec3(.335,.100,.078),vec3(.47,.215,.175),smoothstep(.3,.7,n2*.5+fb*.5));en=mix(en,vec3(.56,.365,.31),va*.8);alb=mix(alb,en,inn);if(!gl_FrontFacing)alb*=.42;
 vec3 g=vec3(nz(vQ*1.1+vec3(.02,0,0))-nz(vQ*1.1-vec3(.02,0,0)),nz(vQ*1.1+vec3(0,.02,0))-nz(vQ*1.1-vec3(0,.02,0)),nz(vQ*1.1+vec3(0,0,.02))-nz(vQ*1.1-vec3(0,0,.02)));vec3 g2=vec3(nz(vQ*.62+vec3(.12,.1,.1))-nz(vQ*.62+vec3(.08,.1,.1)),nz(vQ*.62+vec3(.1,.12,.1))-nz(vQ*.62+vec3(.1,.08,.1)),nz(vQ*.62+vec3(.1,.1,.12))-nz(vQ*.62+vec3(.1,.1,.08)));
 vec3 bu=g*.55*(1.-fat)+g2*2.2*fat;float df=fib(vQ+cross(fd,n0)*.035,fd,.75)-fb;bu+=cross(fd,n0)*df*2.2*(1.-fat)*(1.-va)*(1.-.5*inn);bu-=n0*dot(bu,n0);float bl=length(bu);if(bl>.55)bu*=.55/bl;N=normalize(N-mat3(uM)*bu*.62);vec3 nw=normalize(mat3(uM)*n0)*(gl_FrontFacing?1.:-1.);N=normalize(mix(N,nw,smoothstep(.25,-.05,dot(N,nw))*.9));
 float thin=smoothstep(.30,.05,-D(vQ-n0*.22)*1.)*(gl_FrontFacing?1.:.45)*(1.-.92*inn);vec2 sh=shade(vQ,n0*(gl_FrontFacing?1.:-1.),normalize(L1*mat3(uM)),dith());sh*=mix(1.,.42,inn);vec3 ss=mix(vec3(1.,.28,.20),vec3(1.,.62,.32),fat);
 float ro=mix(.24+.18*n2,.36,fat);vec3 c=lit(alb,ss,N,V,sh,ro,mix(1.25,.9,fat)*(gl_FrontFacing?1.:.60)*(1.-.42*inn),thin*.6,mat3(uM));c+=spark(vQ,n0*(gl_FrontFacing?1.:-1.),alb,(1.-va)*(1.-.55*fat));o=vec4(c,1);
 if(uDbg>0.){if(uDbg<1.5)o=vec4(va,fat,inn,1);else if(uDbg<2.5)o=vec4(sh.x,sh.y,thin,1);else if(uDbg<3.5)o=vec4(alb,1);else if(uDbg<4.5)o=vec4(N*.5+.5,1);else if(uDbg<5.5)o=vec4(vec3(m.b),1);else if(uDbg<6.5)o=vec4(vec3(D(vQ)/uBand*.5+.5),1);else{vec2 e=texture(uE,(vQ-uELo)/uESz).rg;o=vec4(e.r,e.g,0,1);}}}`;
const FS_CUT=HEAD+LIGHT+`
void main(){float d=D(vQ);if(d>0.)discard;vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 m=texture(uMt,(vQ-uO)/uSz).rgb;float ves=m.g*2.-1.,va=smoothstep(.25,.7,abs(ves)),lob=nz(vQ*.62+.1),n1=nz(vQ*.16),n2=nz(vQ*.9);float fat=smoothstep(.34,.60,m.r*1.05+(lob-.5)*.5)*(1.-smoothstep(.10,.32,m.b));fat*=1.-va;
 vec3 fd=fibDir(vQ,m.b),cn=normalize(uCut.xyz);float al=abs(dot(fd,cn));vec3 fp=normalize(fd-cn*dot(fd,cn)*.85);float fb=fib(vQ,fp,1.0),fb2=fib(vQ+7.,fp,2.3);
 vec3 mus=mix(vec3(.175,.0165,.0135),vec3(.345,.052,.038),smoothstep(.28,.74,fb*.65+n1*.35));mus=mix(mus,vec3(.44,.145,.105),smoothstep(.56,.80,fb2)*.55*(1.-al*.6));mus*=mix(1.,.80,al);
 vec3 w=mix(vec3(.56,.33,.265),vec3(.70,.49,.40),n1);vec3 alb=mix(mus,w,va);alb=mix(alb,mix(vec3(.52,.335,.115),vec3(.68,.52,.26),smoothstep(.35,.65,lob)),fat);
 float rim=smoothstep(-.085,-.015,d);alb=mix(alb,vec3(.56,.325,.27),rim*.80*(1.-fat*.7));
 vec3 e1=normalize(cross(cn,fp));float df=fib(vQ+e1*.03,fp,1.)-fb;vec3 bu=e1*df*1.6*(1.-va)+vec3(nz(vQ*1.5+.02)-nz(vQ*1.5-.02))*.25;N=normalize(N-mat3(uM)*bu*.5);
 vec2 sh=shade(vQ+cn*uSide*.03,cn*uSide,normalize(L1*mat3(uM)),dith());vec3 c=lit(alb,mix(vec3(1.,.25,.18),vec3(1.,.6,.3),max(fat,va))*.55,N,V,vec2(mix(1.,sh.x,.55),mix(.55,sh.y,.75)),.46+.14*n2,.22,0.,mat3(uM));c+=spark(vQ,cn*uSide,alb,(1.-va)*(1.-.7*fat));o=vec4(c,1);}`;
/* arteries, veins, valve leaflets and strings: aX.x picks which */
const FS_THIN=HEAD+LIGHT+`
void main(){if(gone(vQ))discard;vec3 V=normalize(uEye-vP),N=normalize(vN);bool bk=!gl_FrontFacing;if(dot(N,V)<0.)N=-N;float k=vX.x,n1=nz(vQ*.7);vec3 alb,ss=vec3(1.,.4,.3);float thin=0.,on=0.;
 if(k<.5)alb=mix(vec3(.60,.030,.024),vec3(.76,.10,.07),n1);else if(k<1.5)alb=mix(vec3(.20,.105,.22),vec3(.33,.19,.33),n1);else if(k<2.5){alb=mix(vec3(.84,.63,.52),vec3(.93,.78,.68),n1);thin=.55;}else alb=vec3(.92,.80,.70);
 if(k<1.5&&bk)alb*=.45;vec2 sh=shade(vQ,normalize(vR)*(k>1.5&&dot(mat3(uM)*vR,V)<0.?-1.:1.),normalize(L1*mat3(uM)),dith());if(k>1.5)sh=max(sh,vec2(.45,.12));vec3 c=lit(alb,ss,N,V,sh,k<1.5?.22:.30,1.15,thin,mat3(uM));o=vec4(c,1);}`;
/* blood cells */
const VS_CELL=HEAD+DEFORM+`
layout(location=0)in vec3 aQ;layout(location=1)in vec3 aN;layout(location=3)in vec4 aC;layout(location=4)in vec4 aR;uniform mat4 uVP,uM;uniform float uRad;out vec3 vQ,vP,vN,vR;out vec4 vX;
vec3 rot(vec3 v,vec3 a,float t){return v*cos(t)+cross(a,v)*sin(t)+a*dot(a,v)*(1.-cos(t));}
void main(){vec3 ax=normalize(aR.xyz);float z=aC.w<0.?0.:uRad*(.8+.4*fract(aR.w*7.3));vec3 c=bend(aC.xyz);vP=(uM*vec4(c+rot(aQ,ax,aR.w)*z,1)).xyz;vN=mat3(uM)*rot(aN,ax,aR.w);vQ=aC.xyz;vR=aN;vX=vec4(aC.w,0,0,0);if(uSide*(dot(aC.xyz,uCut.xyz)-uCut.w)>0.)z=0.;gl_Position=z==0.?vec4(2,2,2,1):uVP*vec4(vP,1);}`;
const FS_CELL=HEAD+LIGHT+`
void main(){vec3 V=normalize(uEye-vP),N=normalize(vN);vec3 alb=mix(vec3(.085,.018,.115),vec3(.80,.020,.014),clamp(vX.x,0.,1.));vec2 sh=shade(vQ,normalize(uEye-vP)*mat3(uM),normalize(L1*mat3(uM)),dith());sh=max(sh,vec2(.35,.10));vec3 c=lit(alb,vec3(1.,.25,.2),N,V,sh,.26,1.2,.25,mat3(uM));o=vec4(c+alb*.10,1);}`;
const VS_FULL=`#version 300 es
out vec2 v;void main(){v=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1);gl_Position=vec4(v,0,1);v=v*.5+.5;}`;
const FS_BACK=`#version 300 es
precision highp float;in vec2 v;uniform float uAsp,uPulse;uniform vec2 uCen;out vec4 o;void main(){vec2 p=(v-uCen)*vec2(uAsp,1.);float r=length(p*vec2(.85,1.));vec3 c=mix(vec3(.0115,.0385,.0375),vec3(.0014,.0072,.0082),smoothstep(.0,.95,r));c*=1.+.05*uPulse;o=vec4(c,1);}`;
const FS_DOWN=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D uS;uniform vec2 uPxl;uniform float uFirst;out vec4 o;vec3 t(float x,float y){vec3 c=texture(uS,v+uPxl*vec2(x,y)).rgb;return uFirst>.5?max(c-1.1,0.)*min(1.,6./(1.+max(c.r,max(c.g,c.b)))):c;}void main(){o=vec4((t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))*.19+t(0.,0.)*.24,1);}`;
const FS_UP=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D uS;uniform vec2 uPxl;uniform float uMul;out vec4 o;vec3 t(float x,float y){return texture(uS,v+uPxl*vec2(x,y)).rgb;}void main(){o=vec4(uMul*((t(-1.,0.)+t(1.,0.)+t(0.,-1.)+t(0.,1.))*.15+(t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))*.06+t(0.,0.)*.16),1);}`;
const FS_FIN=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D uS,uBl;uniform float uBloom,uExp,uT;out vec4 o;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec3 c=texture(uS,v).rgb+texture(uBl,v).rgb*uBloom;c=aces(c*uExp);c=pow(c,vec3(1./2.2));float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)/170.,1);}`;
