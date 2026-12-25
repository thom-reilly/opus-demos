'use strict';
/* Shared pieces */
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
`;
/* Where does the camera see the point p? The table answers, once for the direct view and again for light that went the other way around the hole (img 1) or all the way around it (img 2). */
const LENS=`
uniform sampler2D uB;uniform vec3 uC;uniform mat3 uR;/* right, up, forward */uniform vec4 uF;/* focal x, y, shift y, camera r */uniform vec2 uWK;uniform float uFlat;uniform vec4 uFm;
const float NU=${NU}.,NPB=${NP}.;const float DPH=${DP.toFixed(8)};
vec2 fetchB(float u,float ph){float x=clamp(u,0.,.5)/.5*(NU-1.),y=clamp(ph/DPH,0.,NPB-1.001);ivec2 i=ivec2(min(x,NU-1.001),y);vec2 f=vec2(x,y)-vec2(i);return mix(mix(texelFetch(uB,i,0).xy,texelFetch(uB,i+ivec2(1,0),0).xy,f.x),mix(texelFetch(uB,i+ivec2(0,1),0).xy,texelFetch(uB,i+ivec2(1,1),0).xy,f.x),f.y);}
struct Seen{vec4 clip;float swept;vec3 n;vec4 e;float psi;float b;};
Seen lens(vec3 p,int img){Seen s;float r=max(length(p),2.0004),u=1./r;vec3 ph=p/max(length(p),1e-6);float c=dot(ph,uC);vec3 e=ph-uC*c;float l=length(e);e=l>1e-6?e/l:uR[1];float a=atan(l,c),P=img==0?a:img==1?2.*PI-a:2.*PI+a,sg=img==1?-1.:1.;
 vec2 T=fetchB(u,P);float psi=T.x;if(P<=PI)psi+=atan(r*sin(P),uF.w-r*cos(P));psi=clamp(psi,0.,PI);
 vec3 d=-uC*cos(psi)+e*(sg*sin(psi)),v=d*uR;s.swept=P;s.psi=psi;float ca=clamp(T.y,-1.,1.),sa=sqrt(1.-ca*ca);
 vec3 t=(-uC*sin(a)+e*cos(a))*sg;s.n=ph*ca-t*sa;/* the way the light leaves p */s.b=sin(psi)*uF.w/(uWK.y*(1.-uWK.x*cos(psi)));
 float m=uF.w-r*ca+.4*P;s.clip=vec4(v.x*uF.x,v.y*uF.y+uF.z*v.z,(2.*(m+2.)/(m+42.)-1.)*v.z,v.z);s.e=vec4(e,(img==0&&a<1.5)?1.:0.);
 return s;}
/* color shift of light from something moving with p (dx/dtau) at x, for light leaving along n */
float shift(vec3 x,vec3 p,vec3 n,float psi){float r=max(length(x),2.0004),f=max(1.-2./r,1e-5),q=sqrt(f);vec3 h=x/length(x);float pr=dot(p,h);vec3 pt=p-h*pr;float g=sqrt(1.+pr*pr/f+dot(pt,pt));float vn=(pr/q*dot(n,h)+dot(pt,n))/g;return q/(g*(1.-min(vn,.995)))/(uWK.y*max(1.-uWK.x*cos(psi),.02));}
`;
const NOISE=`uniform sampler2D uN;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3+1.)*.08;}
`;
const BB=`uniform sampler2D uBB;vec3 bb(float T){return textureLod(uBB,vec2(clamp(log2(max(T,1000.)/1000.)/4.4,0.,1.),.5),0.).rgb;}
`;
const VS_FULL=HEAD+`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`;
/* matter: holding shape */
const FS_POSE=HEAD+`uniform sampler2D uQ;uniform vec3 uX,uP;uniform mat3 uA,uBd;uniform float uK;uniform int uDstRow,uSrcRow;layout(location=0)out vec4 oX;layout(location=1)out vec4 oP;
void main(){ivec2 i=ivec2(gl_FragCoord.xy);i.y+=uSrcRow-uDstRow;vec4 q=texelFetch(uQ,i,0);vec3 d=uA*q.xyz;float r=length(uX);vec3 h=uX/r;float a=dot(d,h);/* seen on the far-away clock, a falling thing is squashed along the fall */oX=vec4(normalize(uX+d-h*a)*max(2.001,r+a*uK),0.);oP=vec4(uP+uBd*q.xyz,1.);}`;
/* matter: every point on its own path. Exact free fall, plus drag for the bits that plow through the disk's gas. */
const FS_SIM=HEAD+`uniform sampler2D uX0,uP0;uniform float uDt,uT;uniform int uN,uDusty;uniform float uGas;layout(location=0)out vec4 oX;layout(location=1)out vec4 oP;
vec3 acc(vec3 x,vec3 p){float r2=dot(x,x),r=sqrt(r2);vec3 h=cross(x,p);return -x*(1.+3.*dot(h,h)/r2)/(r2*r);}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 X=texelFetch(uX0,i,0),P=texelFetch(uP0,i,0);vec3 x=X.xyz,p=P.xyz;float dt=uDt/float(uN);float seed=uDusty==1?fract(sin(float(i.x*7+i.y*131))*43758.5):.5;
 for(int k=0;k<uN;k++){float r=length(x),f=max(1.-2./r,1e-6);vec3 h=x/r;float pr=dot(p,h);vec3 pt=p-h*pr;float E=sqrt(max(1e-8,pr*pr+f*(1.+dot(pt,pt)))),dT=dt*f/E;
  p+=acc(x,p)*dT*.5;x+=p*dT;r=length(x);if(r<2.0004)x*=2.0004/r;p+=acc(x,p)*dT*.5;
  if(uDusty>0){r=length(x);float g=uGas*smoothstep(5.6,7.,r)*(1.-smoothstep(13.,19.,r))*exp(-x.y*x.y*(.8+seed));if(g>.0005){vec3 c=normalize(cross(vec3(0,1,0),x))*(.985/sqrt(max(r-3.,.6)));vec3 d=c-p;d.y-=x.y*.10;float w=1.-exp(-g*dt*(.022+.03*seed));float hit=dot(d,d);p+=d*w;X.w=min(1.6,X.w+hit*w*7.);P.w=max(0.,P.w-w*(1.-smoothstep(.0,.06,hit))*.22);}
   X.w*=exp(-dt*.012);}
 }
 oX=vec4(x,X.w);oP=vec4(p,P.w);}`;
const GET=`uniform sampler2D uPos,uVel,uQ;uniform int uRow,uQRow;ivec2 at(int i){return ivec2(i&${TW-1},uRow+(i>>10));}ivec2 aq(int i){return ivec2(i&${TW-1},uQRow+(i>>10));}
`;
const VS_MESH=HEAD+LENS+GET+`layout(location=0)in uvec4 nb;out vec3 vX,vQ,vNr,vN;out vec4 vE;out vec3 vG;/* shift, stretch, swept */out vec3 vV;flat out int vI;
void main(){int id=gl_VertexID;vec4 X=texelFetch(uPos,at(id),0);vec3 p=texelFetch(uVel,at(id),0).xyz;vec3 a=texelFetch(uPos,at(int(nb.x)),0).xyz,b=texelFetch(uPos,at(int(nb.y)),0).xyz,c=texelFetch(uPos,at(int(nb.z)),0).xyz,d=texelFetch(uPos,at(int(nb.w)),0).xyz;
 vec3 qa=texelFetch(uQ,aq(int(nb.x)),0).xyz,qb=texelFetch(uQ,aq(int(nb.y)),0).xyz,qc=texelFetch(uQ,aq(int(nb.z)),0).xyz,qd=texelFetch(uQ,aq(int(nb.w)),0).xyz;vQ=texelFetch(uQ,aq(id),0).xyz;
 vN=cross(c-a,d-b);vNr=cross(qc-qa,qd-qb);float s=max(length(c-a)/max(length(qc-qa),1e-5),length(d-b)/max(length(qd-qb),1e-5));vN=length(vN)>1e-12?normalize(vN):vec3(0,1,0);vNr=length(vNr)>1e-12?normalize(vNr):vec3(0,1,0);vX=X.xyz;vI=gl_InstanceID;
 if(uFlat>.5){vec3 v=(vQ)*uR;vN=vNr;gl_Position=vec4(v.x*uFm.x,v.y*uFm.x,v.z*.2,1);vE=vec4(1,0,0,1);vG=vec3(1,1,1);vV=vec3(uR[2])*-1.;return;}
 Seen S=lens(X.xyz,gl_InstanceID);gl_Position=S.clip;vE=S.e;vV=S.n;vG=vec3(shift(X.xyz,p,S.n,S.psi),s,S.swept);}`;
const FS_MESH=HEAD+NOISE+BB+`uniform vec3 uC;uniform mat3 uR;uniform int uMat;uniform float uT,uFlat,uLum,uHeat,uWear;uniform sampler2D uPic;uniform vec2 uHalf;in vec3 vX,vQ,vNr,vN;in vec4 vE;in vec3 vG;in vec3 vV;flat in int vI;out vec4 o;
float bx(vec2 p,vec2 c,vec2 h,float r){vec2 d=abs(p-c)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){/* triangles that would cut straight across the ring, and slivers too red to see */if(uFlat<.5&&(vE.w<.5&&length(vE.xyz)<.95||vI>0&&vG.x<.14))discard;float st=vG.y;vec3 q=vQ,N=normalize(vN),V=normalize(vV);
 /* holes open where it has been pulled too far */float n=0.;float open=max(smoothstep(3.5,26.,st),uWear);if(uFlat<.5&&open>0.){n=vn(q*9.)*.6+vn(q*27.)*.4;if(n<open*1.02)discard;}
 bool inside=dot(N,V)<0.;vec3 al=vec3(.8),em=vec3(0);float sp=.15,gl=20.;
 if(uMat==0){/* Earth, from NASA's pictures */vec3 d=normalize(q);vec2 uv=vec2(atan(-d.z,d.x)/(2.*PI)+.5,acos(clamp(d.y,-1.,1.))/PI);vec2 dx=dFdx(uv),dy=dFdy(uv);if(abs(dx.x)>.5)dx.x-=sign(dx.x);if(abs(dy.x)>.5)dy.x-=sign(dy.x);al=textureGrad(uPic,uv,dx,dy).rgb;al=al*al*1.7+vec3(.004,.012,.03);float sea=smoothstep(.02,.10,al.b-al.r);sp=mix(.02,.5,sea);gl=40.;float fr=pow(1.-abs(dot(N,V)),3.);em+=vec3(.16,.42,1.)*fr*.55*(uFlat>.5?.8:1.);}
 else if(uMat==1){/* Saturn */float R=length(q.xz);if(abs(q.y)<1e-4&&R>1.45){float t=(R-1.57)/1.18;float g=texture(uN,vec2(t*1.7,.37)).r*.6+texture(uN,vec2(t*5.,.11)).g*.4;al=mix(vec3(.62,.54,.43),vec3(.98,.9,.76),g);float gap=smoothstep(.0,.012,abs(t-.66)-.028)*smoothstep(0.,.05,t+.01)*smoothstep(0.,.02,1.-t);if(gap*(.35+g*.9+.25*smoothstep(.25,.5,t))<h31(floor(vec3(gl_FragCoord.xy,3.)))*.55+.08)discard;inside=false;if(dot(N,V)<0.)N=-N;sp=.05;}
  else{float y=q.y*.88+.02*texture(uN,vec2(atan(q.z,q.x)/6.2832,q.y*.4)).r;float g=texture(uN,vec2(.31,y*.35)).r*.7+texture(uN,vec2(.77,y*1.1)).g*.3;al=mix(vec3(.62,.42,.22),vec3(1.,.86,.6),smoothstep(.25,.75,g));al*=al*1.05;sp=.03;}}
 else if(uMat==2){/* the Sun */vec3 d=normalize(q);float a=fbm(d*9.+uT*.01),b=vn(d*34.+a*3.),c=abs(dot(N,V));float w=smoothstep(.28,.70,a*.6+b*.45);em=mix(vec3(.85,.16,.015),vec3(1.9,.86,.22),w)*(.35+1.0*pow(c,.6))*1.15;al=vec3(0);sp=0.;if(uFlat>.5)em*=vec3(.62,.5,.4);}
 else if(uMat==3){/* astronaut */al=vec3(.86,.85,.82);float X=abs(q.x);vec3 h=q-vec3(0,.98,0);if(length(h)<.36&&h.z>.10&&bx(h.xy,vec2(0,.0),vec2(.235,.175),.13)<0.){al=vec3(.95,.58,.12);sp=1.6;gl=70.;em+=vec3(.5,.24,.03)*pow(1.-abs(dot(N,V)),1.5)*.5+vec3(1.,.7,.3)*.12;}
  else if(q.z>.255&&bx(q.xy,vec2(0,.36),vec2(.15,.10),.02)<0.){al=vec3(.16,.18,.22);if(length(q.xy-vec2(-.08,.40))<.025)al=vec3(.9,.12,.08);if(length(q.xy-vec2(-.01,.40))<.025)al=vec3(.1,.5,.9);if(bx(q.xy,vec2(.08,.33),vec2(.05,.03),.01)<0.)al=vec3(.3,.8,.5);}
  else if(q.z<-.22&&X<.31&&q.y>-.1&&q.y<.8)al=vec3(.62,.64,.67);else if(abs(X-.60)<.045&&q.y>.2)al=vec3(.85,.14,.08);else if(abs(q.y+.62)<.045)al=vec3(.85,.14,.08);else if(q.y<-1.18)al=vec3(.35,.36,.39);else if(X>.93)al=vec3(.5,.52,.55);else if(abs(q.y-.02)<.025&&X<.32)al=vec3(.3);al*=.86+.2*vn(q*14.);}
 else if(uMat==4){/* school bus */al=vec3(1.,.55,.015);float side=step(.44,abs(q.z));sp=.45;gl=50.;float wx=min(length(q.xy-vec2(1.12,-.42)),length(q.xy-vec2(-1.02,-.42)));if(wx<.262&&abs(q.z)>.29&&q.y<-.1){al=wx<.11?vec3(.75):wx<.13?vec3(.2):vec3(.035);}
  else if(q.y>.60)al=q.x<1.2?vec3(.93,.92,.88):al;else if(q.y>.22&&q.y<.50&&q.x<1.27&&q.x>-1.71){if(side>.5){float c=fract((q.x+1.66)/.345);if(c>.09&&c<.91&&q.x>-1.62&&q.x<1.12&&q.y>.25&&q.y<.47){al=vec3(.03,.045,.06);sp=1.3;gl=90.;}}}
  if(q.x>1.22&&q.y>.2&&q.y<.54&&abs(q.z)<.42&&abs(q.z)>.02){al=vec3(.03,.045,.06);sp=1.3;gl=90.;}if(q.x<-1.68&&q.y>.2&&q.y<.5&&abs(q.z)<.36){al=vec3(.03,.045,.06);sp=1.3;}
  if(side>.5&&q.x<1.2&&wx>.3&&(abs(q.y-.12)<.014||abs(q.y+.03)<.014||abs(q.y+.17)<.014))al=vec3(.02);if(q.y<-.27&&wx>.262)al=vec3(.03);if(q.x>1.76&&abs(abs(q.z)-.33)<.07&&abs(q.y+.05)<.07){al=vec3(1);em=vec3(1.,.9,.7)*1.6;}if(q.x>1.76&&abs(q.z)<.22&&q.y>-.2&&q.y<.08)al=vec3(.05)+.25*step(.5,fract(q.y*22.));if(q.x<-1.70&&abs(abs(q.z)-.42)<.05&&abs(q.y-.02)<.09){al=vec3(.9,.03,.02);em=vec3(.8,.02,.01);}if(q.y>.44&&abs(abs(q.z)-.36)<.05&&(q.x>1.24||q.x<-1.68)&&q.y>.53){al=vec3(.9,.05,.02);em=vec3(.7,.05,.02);}}
 else{vec2 uv=vec2(q.x/uHalf.x*.5+.5,.5-q.y/uHalf.y*.5);al=texture(uPic,uv).rgb;al*=al;sp=.35;gl=30.;}
 if(uMat!=2){if(inside&&!(uMat==1&&length(q.xz)>1.45)){N=-N;float raw=1.-smoothstep(1.6,3.2,st);/* only a fresh break shows its insides; a long string is seen from both sides */if(uMat<2){em+=bb(2300.+900.*vn(q*8.))*1.5*raw;al*=1.-.8*raw;}else al*=1.-.65*raw;}}
 vec3 c;if(uFlat>.5){vec3 L=normalize(uR*vec3(-.5,.7,-.75));float d=max(dot(N,L),0.);c=al*(d*1.25+.16)+em+sp*pow(max(dot(reflect(-L,N),V),0.),gl);}
 else{float r=length(vX);vec3 L=normalize(mix(-vX/r,vec3(0,sign(vX.y+.01),0),.25));float w=clamp(dot(N,L)*.75+.25,0.,1.);vec3 dk=vec3(1.,.62,.32)*uLum*26./(r*r+30.);vec3 K=normalize(uC*.8+uR[0]*-.75+vec3(0,.75,0));float d=max(dot(N,K),0.);vec3 H=normalize(K+V);c=al*(dk*w+vec3(1.,.97,.93)*d*1.05+vec3(.09,.10,.13))+em;c+=sp*(vec3(1)*pow(max(dot(N,H),0.),gl)*.9+dk*pow(max(dot(reflect(-L,N),V),0.),gl*.5));
  float hot=smoothstep(2.,12.,st)*uHeat;c=mix(c,c*.55,hot)+bb(1500.+1500.*hot)*vec3(1.,.72,.5)*hot*hot*.75*(uMat==2?0.:1.);if(open>.02)c+=bb(2600.)*smoothstep(.10,.0,n-open)*step(.02,open)*2.4*max(uHeat,.25);
  float g=clamp(vG.x,0.,1.45);g=mix(pow(g,.35),g,smoothstep(4.6,2.3,length(vX)));c*=g<1.?vec3(pow(g,1.5),pow(g,2.2),pow(g,3.1)):vec3(pow(g,1.2),pow(g,1.5),pow(g,2.));}
 o=vec4(min(c,vec3(30.)),max(vG.z,1e-3));}`;
const VS_DUST=HEAD+LENS+GET+BB+`uniform float uPx,uShow,uKind,uT;flat out vec3 vC;void main(){int id=gl_VertexID;vec4 X=texelFetch(uPos,at(id),0),P=texelFetch(uVel,at(id),0);float w=texelFetch(uQ,aq(id),0).w;vec3 col=vec3(mod(w,256.),mod(floor(w/256.),256.),floor(w/65536.))/255.;col*=col;
 Seen S=lens(X.xyz,gl_InstanceID);gl_Position=S.clip;float r=length(X.xyz);float g=clamp(shift(X.xyz,P.xyz,S.n,S.psi),0.,1.9);float seed=fract(float(id)*.61803);
 float T=2000.+2600.*X.w+(uKind>1.5?1500.:0.);vec3 c=col*(uKind>1.5?3.:1.1)+bb(T*max(g,.3))*vec3(1.,.74,.5)*(X.w*2.6+(uKind>1.5?1.4:uKind>.5?.5:.15));c*=vec3(pow(g,2.2),pow(g,3.),pow(g,4.));
 float d=max(uF.w-S.n.x*0.+0.,1.);float dist=length(X.xyz-uC*uF.w);float sz=uPx*(.013+.036*seed*seed*seed)/max(dist,1.5)*1.;float a=min(1.,sz*sz);vC=c*uShow*P.w*a*(gl_InstanceID==1?.8:1.);gl_PointSize=clamp(sz,1.,9.);if(P.w<.01||uShow<.001)gl_Position=vec4(9,9,9,1);}`;
const FS_DOT=HEAD+`flat in vec3 vC;out vec4 o;void main(){vec2 d=gl_PointCoord-.5;float a=max(exp(-dot(d,d)*13.)-.04,0.);o=vec4(vC*a,0.);}`;
/* stars: dots, bent one by one, so they stay sharp; close to the hole the bending also makes them brighter */
const VS_STAR=HEAD+LENS+`layout(location=0)in vec4 aD;layout(location=1)in vec4 aC;uniform float uPx;flat out vec3 vC;void main(){Seen S=lens(aD.xyz*1e6,gl_InstanceID);gl_Position=S.clip;gl_Position.z=gl_Position.w*.99995;float a=S.swept,e=.01;float a2=a+e;vec2 T=fetchB(0.,a2);float p2=T.x;if(a2<=PI)p2+=PI-a2;/* the straight-line direction of something infinitely far */float p1=S.psi;float mu=abs(sin(p1)*(p2-p1)/e/max(abs(sin(a)),1e-3));mu=clamp(mu,0.,40.);float k=1./(uWK.y*max(1.-uWK.x*cos(S.psi),.05));k=min(k,2.1);float br=aD.w*mu*pow(k,3.);br=min(br,aD.w*9.+1.);float s=(1.5+1.5*sqrt(br))*max(uPx/1.9,.6);vC=aC.rgb*min(br*3.4,7.)*vec3(pow(k,-.6),1.,pow(k,.7));gl_PointSize=clamp(s,1.6,14.);if(br<.0015)gl_Position=vec4(9,9,9,1);}`;
/* dotted guide lines: the path you're aiming, and the ring where the thing would tear */
const VS_LINE=HEAD+LENS+`layout(location=0)in vec4 aP;uniform float uPx;uniform vec3 uCol;flat out vec3 vC;void main(){Seen S=lens(aP.xyz,gl_InstanceID);gl_Position=S.clip;gl_Position.z=gl_Position.w*-.99;gl_PointSize=uPx*(.7+.6*aP.w);vC=uCol*aP.w*(gl_InstanceID==0?1.:.35);}`;
/* jets */
const VS_JET=HEAD+LENS+`uniform float uPx,uT,uJet;flat out vec3 vC;float h(float n){return fract(sin(n*12.9898)*43758.5453);}void main(){float id=float(gl_VertexID),s=gl_VertexID%2==0?1.:-1.,a=h(id),b=h(id+.31),c=h(id+.77);float t=fract(a+uT*.022);float y=2.8+t*30.;float R=(.10+.07*y)*sqrt(b)*(.85+.3*sin(y*.35-uT*.25));float an=c*6.2832+y*.32-uT*.06;vec3 p=vec3(R*cos(an),s*y,R*sin(an));Seen S=lens(p,gl_InstanceID);gl_Position=S.clip;vec3 v=vec3(0,s,0);float g=.44/(1.-.90*dot(S.n,v));float f=smoothstep(0.,.12,t)*pow(1.-t,1.2)*1.6;float k=.6+.4*sin(y*.9-uT*.8);vC=mix(vec3(.45,.62,1.),vec3(.85,.9,1.),1.-b)*uJet*f*k*k*min(g*g*g,3.)*.55;float dist=length(p-uC*uF.w);float sz=uPx*(.16+.16*h(id+.5))*(.7+t*4.)/max(dist,2.);gl_PointSize=clamp(sz,1.5,60.);float q=uPx/720.;vC*=min(1.,60.*q*q/max(sz*sz,4.));}`;
/* the disk and the sky, per pixel */
const FS_SKY=HEAD+BB+`in vec2 v;out vec4 o;uniform sampler2D uS,uA,uD,uN,uSig;uniform samplerCube uNeb;uniform vec3 uC;uniform mat3 uR;uniform vec4 uF;uniform vec2 uWK;uniform float uPsc,uT,uTp,uDk,uH,uDith,uGain,uDen,uPix;uniform int uSteps;
const float NS=${NS}.,NPA=${NP}.,PHM=${PHM.toFixed(7)};
float sOf(float p){return p<uPsc?.5-.5*pow((uPsc-p)/uPsc,.3333333):.5+.5*pow((p-uPsc)/(PI-uPsc),.3333333);}
float uAt(float s,float ph){return textureLod(uA,vec2((s*(NS-1.)+.5)/NS,(ph/PHM*(NPA-1.)+.5)/NPA),0.).r;}
float gas(float r,float az,float y,float t){/* streaks that shear as the inside laps the outside; two copies take turns so they never wind up too tight */float Om=pow(r,-1.5),P=95.,d=0.;for(int k=0;k<2;k++){float q=t/P+float(k)*.5,c=floor(q),f=q-c;float a=az+Om*(f-.5)*P;float w=1.-abs(2.*f-1.);vec2 u=vec2(a*.1591549,log2(r)*1.9+c*.37+float(k)*.21);float m=textureLod(uN,u*vec2(2.,1.)+vec2(0.,y*.04),0.).r,n=textureLod(uN,vec2(u.x*3.,u.y*2.9+y*.12),0.).g,l=textureLod(uN,vec2(u.x*5.,u.y*7.3-y*.2),0.).b;d+=w*(m*.42+n*.33+l*.25);}return d;}
void main(){vec2 n=v*2.-1.;vec3 d=normalize(uR[2]+uR[0]*n.x/uF.x+uR[1]*(n.y-uF.z)/uF.y);vec4 S=texture(uS,v);float c=-dot(d,uC),psi=acos(clamp(c,-1.,1.));vec3 e=d+uC*c;float l=length(e);e=l>1e-6?e/l:uR[1];
 if(psi<.02||psi>PI-.02)psi=atan(l,c);float s=sOf(psi),b=sin(psi)*uF.w/(uWK.y*(1.-uWK.x*cos(psi))),k=min(1./(uWK.y*max(1.-uWK.x*cos(psi),.03)),uF.w<20.?1.9:9.);
 float lam=-b*cross(uC,e).y;float stop=S.a>0.?S.a:99.;vec3 col=vec3(0);float tr=1.;
 if(uDk>0.){float H=length(vec2(uC.y,e.y)),p0=atan(-uC.y,e.y);if(p0<0.)p0+=PI;float hd=uH;float w=min(asin(min(1.,hd*2./max(H,1e-4))),1.1);
  for(int q=0;q<2;q++){float px=p0+float(q)*PI;if(px-w>PHM-.05||px-w>stop||tr<.01)break;
   float ua=uAt(s,max(px-w,0.)),ub=uAt(s,min(px+w,PHM-.01)),um=uAt(s,px);float lo=min(min(ua,ub),um),hi=max(max(ua,ub),um);if(hi<1./21.||lo>1./4.6)continue;
   int N=q==0?uSteps:uSteps*3/4;float dp=2.*w/float(N);float dz=fract(uDith+52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   for(int i=0;i<N;i++){float ph=px-w+(float(i)+dz)*dp;if(ph<0.)continue;if(ph>stop||ph>PHM-.02)break;float u=uAt(s,ph);if(u<1./21.||u>1./4.6)continue;float r=1./u,cs=cos(ph),sn=sin(ph);vec3 p=r*(uC*cs+e*sn);float h=r*hd*(.55+.45*smoothstep(6.,12.,r));float y=p.y/h;if(abs(y)>2.3)continue;
    float sg=textureLod(uSig,vec2((r-6.)/21.6,.5),0.).r;sg*=smoothstep(5.2,6.6,r);if(sg<.003)continue;float az=atan(p.z,p.x),m=gas(r,az,y,uT);float den=sg*exp(-y*y*1.3)*(.03+pow(smoothstep(.32,.74,m+.08*sg),1.6))*uDen;if(den<.002)continue;
    float un=uAt(s,ph+dp),r2=un>.02?1./un:r;float ds=min(length(vec2(r2-r,r*dp)),3.);
    float g=sqrt(1.-3./r)/(1.-pow(r,-1.5)*lam)*k;float sh=pow(max(1.-sqrt(5./r),0.),.25)*pow(r/7.,-.75)*1.42;float T=uTp*sh*g;float I=pow(max(sh*g,0.),3.3);
    float a=1.-exp(-den*ds*uDk*.62);col+=tr*a*bb(T)*I*(.10+3.4*m*m)*uGain;tr*=1.-a*.93;if(tr<.01)break;}
  }}
 /* the thin ring: light that went all the way around */if(stop>9.){float dv=psi-uPsc,wd=max(uPix,.0011*uF.w/26.);float gd=.8/(1.-.068*clamp(lam,-6.,6.))*k;col+=tr*bb(uTp*1.15*gd)*pow(gd,3.)*exp(-pow((dv-wd*.8)/wd,2.))*uGain*.85*uDk*min(1.,.0014/wd*1.2);}
 col*=vec3(1.,.68,.44);vec3 bg=S.rgb;if(S.a<=0.){if(psi<uPsc)bg=vec3(0);else{float x=s*(NS-1.);int i=int(min(x,NS-1.001));float A=texelFetch(uD,ivec2(i,0),0).r,B=texelFetch(uD,ivec2(i+1,0),0).r;if(A>90.)A=B;float ph=mix(A,B,x-float(i));vec3 q=uC*cos(ph)+e*sin(ph);bg+=textureLod(uNeb,q,0.).rgb*pow(k,3.)*vec3(pow(k,-.6),1.,pow(k,.7));}}
 o=vec4(col+bg*tr,1.);}`;
/* the Milky Way */
const FS_NEB=HEAD+NOISE+`in vec2 v;out vec4 o;uniform mat3 uFace;void main(){vec3 d=normalize(uFace*vec3(v*2.-1.,1.));vec3 a=normalize(vec3(.35,.80,-.48)),g=normalize(cross(a,vec3(.2,.1,1.)));float y=dot(d,a),c=dot(d,g);float w=fbm(d*2.3+3.),band=exp(-pow(y/(.13+.12*smoothstep(-.2,1.,c)),2.));float cl=fbm(d*5.+w*2.),dust=smoothstep(.42,.70,fbm(d*6.5+vec3(9.)+w))*exp(-pow((y+.02*w)/.085,2.));vec3 k=mix(vec3(.30,.36,.62),vec3(.95,.70,.48),smoothstep(-.1,.95,c+cl*.3));vec3 col=k*band*(.25+cl*1.2)*(.35+.9*smoothstep(-.3,1.,c))*(1.-.93*dust)*.16;float n=fbm(d*3.1+20.);col+=vec3(.10,.16,.38)*pow(n,4.)*.09+vec3(.4,.12,.22)*pow(fbm(d*4.3+40.),6.)*.25*band;o=vec4(col+vec3(.0012,.0016,.003),1.);}`;
const FS_DOWN=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uPxl;uniform float uFirst;vec3 g(vec2 a){vec3 c=min(textureLod(uS,v+a*uPxl,0.).rgb,vec3(24.));return uFirst>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;}void main(){vec3 c=g(vec2(0))*4.;c+=g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1));o=vec4(c/8.,1);}`;
const FS_UP=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uPxl;uniform float uMul;void main(){vec3 c=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.785398;c+=textureLod(uS,v+vec2(cos(a),sin(a))*uPxl*1.3,0.).rgb;}o=vec4(c/8.*uMul,1);}`;
const FS_FIN=HEAD+`in vec2 v;out vec4 o;uniform sampler2D uS,uBl;uniform float uExp,uBloom,uT,uFlash;float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}vec3 tm(vec3 c){c*=uExp;float L=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(L),c,1.22),0.);c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return clamp(c,0.,1.);}
vec3 at(vec2 p){return tm(textureLod(uS,p,0.).rgb+textureLod(uBl,p,0.).rgb*uBloom);}
void main(){vec2 px=1./vec2(textureSize(uS,0));vec3 c=at(v);float M=lu(c),a=lu(at(v+px*vec2(-1,-1))),b=lu(at(v+px*vec2(1,-1))),d=lu(at(v+px*vec2(-1,1))),e=lu(at(v+px*vec2(1,1)));float lo=min(M,min(min(a,b),min(d,e))),hi=max(M,max(max(a,b),max(d,e)));if(hi-lo>max(.06,hi*.16)){vec2 D=vec2(-((a+b)-(d+e)),(a+d)-(b+e));float k=1./(min(abs(D.x),abs(D.y))+max((a+b+d+e)*.03125,.0078));D=clamp(D*k,-6.,6.)*px;vec3 A=.5*(at(v+D*(1./3.-.5))+at(v+D*(2./3.-.5))),B=A*.5+.25*(at(v-D*.5)+at(v+D*.5));float q=lu(B);c=q<lo||q>hi?A:B;}
 c=mix(c,vec3(1.,.97,.92),uFlash);vec2 z=v-.5;c*=1.-.30*dot(z,z);c=pow(c,vec3(1./2.2));float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)*.012,1);}`;
