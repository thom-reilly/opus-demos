'use strict';
/* The drawing programs that run on the graphics card. Every colour and pattern is worked out here: there are no image files. */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp isampler2D;precision highp sampler3D;precision highp sampler2DArrayShadow;precision highp sampler2DArray;
#define PI 3.14159265
uniform sampler2D uNz,uSky;uniform vec3 uEye,uSun,uSunC,uAmbU,uAmbH,uAmbD;uniform float uNight,uT,uFogD,uGlowC,uClock;
vec4 nzs(vec2 u){u=u*256.+.5;vec2 i=floor(u),f=u-i;return textureLod(uNz,(i+f-.5)/256.,0.);}
float h1(float n){return fract(sin(n*91.3458)*47453.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sat(float x){return clamp(x,0.,1.);}
vec3 skyL(vec3 d){float v=.5+.5*sign(d.y)*sqrt(abs(d.y));return texture(uSky,vec2(atan(d.z,d.x)/(2.*PI)+.5,v)).rgb;}
vec3 fogIt(vec3 c,vec3 p){vec3 v=p-uEye;float L=length(v);v/=max(L,.001);float H=420.;float k=v.y/H;float a=exp(-max(uEye.y,0.)/H);float od=uFogD*a*(abs(k*L)<1e-3?L:(1.-exp(-clamp(k*L,-20.,20.)))/k);od+=L*uFogD*.12;float f=1.-exp(-od);
 vec3 s=skyL(normalize(vec3(v.x,.035+max(v.y,0.)*.6,v.z)));float g=max(dot(v,uSun),0.);s+=uSunC*.018*pow(g,6.);return mix(c,s,f);}
vec4 pack(vec3 c){c=clamp(c,0.,900.);return vec4(c/(1.+max(c.r,max(c.g,c.b))),1.);}
vec3 unp(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0012);}
`;
const SHADOW=`uniform sampler2DArrayShadow uSh;uniform mat4 uSM[2];uniform vec2 uSB;
float shadow(vec3 p,vec3 n){for(int i=uSB.x>0.?0:1;i<2;i++){float tx=i==0?uSB.x:uSB.y;vec4 q=uSM[i]*vec4(p+n*tx*1.6,1.);vec3 s=q.xyz*.5+.5;if(all(greaterThan(s.xy,vec2(.012)))&&all(lessThan(s.xy,vec2(.988)))&&s.z<1.){float b=i==0?.0004:.0009;float r=0.;vec2 e=vec2(1.15/float(textureSize(uSh,0).x));
 r+=texture(uSh,vec4(s.xy+e*vec2(-.9,-.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.4,-.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(.9,.4),float(i),s.z-b));r+=texture(uSh,vec4(s.xy+e*vec2(-.4,.9),float(i),s.z-b));r+=texture(uSh,vec4(s.xy,float(i),s.z-b));return r*.2;}}return 1.;}
vec3 amb(vec3 n){float u=n.y*.5+.5;vec3 a=mix(uAmbD,uAmbU,u*u*(3.-2.*u));return mix(a,uAmbH,.45*(1.-abs(n.y)));}
float ggx(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,a2=a*a,nh=sat(dot(n,h)),d=nh*nh*(a2-1.)+1.;float D=a2/max(PI*d*d,1e-6);float nv=sat(dot(n,v))+1e-3,nl=sat(dot(n,l));float k=a*.5;return D*nl/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)+1e-4);}
vec3 lit(vec3 alb,vec3 N,vec3 P,vec3 V,float ro,float sp,float ao){float ndl=sat(dot(N,uSun)),sh=ndl>0.?shadow(P,N):0.;vec3 c=alb*(amb(N)*ao+uSunC*ndl*sh*.32);vec3 R=reflect(-V,N);float f=sp+(1.-sp)*pow(1.-sat(dot(N,V)),5.)*(1.-ro);vec3 rc=skyL(normalize(vec3(R.x,abs(R.y)*.92+.03,R.z)));rc*=mix(.45,1.,smoothstep(-.3,.1,R.y));c+=rc*f*(1.-ro*.75);c+=uSunC*sh*min(ggx(N,V,uSun,max(ro,.09)),40.)*sp*1.1;return c;}
`;

/* the ground: height comes from a picture, so walls people build show up at once */
const GEO=`uniform sampler2D uG;uniform ivec2 uN;uniform vec4 uO;/* corner x, corner z, square size */
vec3 gpos(ivec2 p){return vec3(uO.x+(float(p.x)+.5)*uO.z,texelFetch(uG,clamp(p,ivec2(0),uN-1),0).r,uO.y+(float(p.y)+.5)*uO.z);}
vec2 guv(vec2 q){return (q-uO.xy)/(vec2(uN)*uO.z);}
`;
const VS_LAND=COMMON+GEO+`uniform mat4 uVP;out vec3 vP,vN;void main(){ivec2 p=ivec2(gl_VertexID%uN.x,gl_VertexID/uN.x);vP=gpos(p);vN=normalize(vec3(gpos(p-ivec2(1,0)).y-gpos(p+ivec2(1,0)).y,2.*uO.z,gpos(p-ivec2(0,1)).y-gpos(p+ivec2(0,1)).y));gl_Position=uVP*vec4(vP,1.);}`;
const VS_FAR=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP;out vec3 vP,vN;void main(){vP=aP;vN=aN;gl_Position=uVP*vec4(vP,1.);}`;
const FS_LAND=COMMON+SHADOW+GEO+`in vec3 vP,vN;layout(location=0)out vec4 o;uniform sampler2D uMap,uF;uniform float uFar,uFull;
void main(){vec3 V=uEye-vP;float D=length(V);V/=D;vec2 p=vP.xz;float f1=1.-smoothstep(60.,420.,D),f2=1.-smoothstep(500.,3000.,D);
 vec2 pr=vec2(.8*p.x-.6*p.y,.6*p.x+.8*p.y);float w0=texture(uNz,p*.00061).r;vec4 a=texture(uNz,p*.00093),b=mix(texture(uNz,p*.0043),texture(uNz,pr*.0113),.4+.4*w0),c=mix(texture(uNz,pr*.037),texture(uNz,p*.13),.55),d=mix(texture(uNz,p*.83),texture(uNz,pr*.31),.4);if(uFar>.5){b=mix(texture(uNz,p*.0017),texture(uNz,pr*.0052),.45);c=mix(texture(uNz,pr*.013),texture(uNz,p*.031),.5);}vec3 N=normalize(vN);float sl0=1.-N.y;
 N=normalize(N+vec3(c.r-.5,0.,c.g-.5)*(.35+1.3*sl0)*mix(.3,1.,f1)+vec3(d.b-.5,0.,d.a-.5)*.5*f1+vec3(b.b-.5,0.,b.a-.5)*(.5+1.5*uFar)*mix(.7,1.,f2)+vec3(c.g-.5,0.,c.r-.5)*1.1*uFar*f2);float sl=1.-N.y;
 float n=a.r*.5+b.r*.5;vec3 grass=mix(vec3(.082,.128,.030),vec3(.200,.190,.062),sat(n*1.5-.35+.3*(c.b-.5)));grass*=.72+.55*c.g*mix(.7,1.,f1)+.25*(d.r-.5)*f1;
 vec3 wood=mix(vec3(.030,.050,.018),vec3(.062,.082,.028),b.g)*(.45+1.1*c.a);vec3 rock=mix(vec3(.20,.18,.155),vec3(.33,.305,.27),b.b)*(.55+.75*texture(uNz,vec2(p.x+p.y,vP.y*2.2)*.017).r)*(.75+.5*c.r);
 float hill=smoothstep(3.,26.,abs(vP.y)*step(.0,vP.y)+sl0*40.);vec3 al=mix(grass,mix(grass*.8,wood,.55+.45*smoothstep(.35,.55,b.a)),hill*(1.-uFar)+uFar);al=mix(al,rock,smoothstep(.30,.50,sl0+(b.g-.5)*.22+(c.b-.5)*.1));
 float snow=smoothstep(560.,760.,vP.y+(a.g-.5)*300.+(b.r-.5)*220.)*smoothstep(.50,.30,sl0+(b.a-.5)*.45+(c.r-.5)*.25);al=mix(al,rock*.9,smoothstep(380.,560.,vP.y+(b.r-.5)*260.+(c.g-.5)*90.)*.85);al=mix(al,vec3(.80,.83,.88),snow);float ro=.92,sp=.02,wet=0.;
 if(uFar<.5){vec2 u=guv(p);vec4 m=texture(uMap,u);vec4 fo=texture(uF,u);wet=fo.b;float rd=m.r*16.-4.;
  int fl=int(texelFetch(uMap,ivec2(clamp(u,0.,.9999)*vec2(uN)),0).g*255.+.5)/40;if(fl>0){vec2 r=vec2(.98*p.x-.17*p.y,.17*p.x+.98*p.y);float rows=mix(.5,.5+.5*sin(r.x*2.6),f1);vec3 k=fl==1?vec3(.27,.215,.075):fl==2?vec3(.085,.135,.030):fl==3?vec3(.155,.110,.070):fl==4?vec3(.20,.19,.055):vec3(.11,.165,.045);al=mix(al,k*(.72+.36*rows)*(.8+.4*c.g),.92*(1.-hill*.7));}
  if(m.b>.5&&fl==0){vec3 lawn=mix(vec3(.075,.125,.032),vec3(.105,.140,.040),b.g)*(.8+.4*c.g);al=mix(al,lawn,.8);}
  {float gv=smoothstep(1.6,.2,rd)*smoothstep(-.6,.2,rd);al=mix(al,vec3(.24,.215,.175)*(.8+.4*d.g),gv*.8);float as=smoothstep(.25,-.15,rd);vec3 ac=vec3(.060,.060,.063)*(.82+.36*d.r*f1+.18*c.r);al=mix(al,ac,as);ro=mix(ro,.80,as);}
  /* earth heaped up by hand */float ea=smoothstep(.99,.90,m.a);al=mix(al,mix(vec3(.17,.115,.066),vec3(.26,.185,.115),c.r)*(.7+.6*d.g),ea);
  /* what the flood leaves: mud */float mu=smoothstep(.15,.8,fo.b)*(.55+.45*smoothstep(.25,.6,c.b+.2*n));vec3 md=mix(vec3(.115,.082,.050),vec3(.165,.122,.078),b.r)*(.7+.6*c.g);al=mix(al,md,mu*.9);ro=mix(ro,.42,mu);sp=mix(sp,.04,mu);
  /* bed of the river and the drained lake */if(p.y<74.8&&length(p-vec2(0.,74.83))>143.&&vP.y<uFull+1.){float k=smoothstep(uFull+1.,uFull-1.5,vP.y);vec3 bd=mix(vec3(.21,.185,.145),vec3(.30,.27,.215),b.r)*(.7+.5*c.g)*(.86+.14*sin(vP.y*1.7+n*3.));al=mix(al,bd,k);}}
 vec3 L=lit(al,N,vP,V,ro,sp,mix(1.,.72+.28*n,.6));o=pack(fogIt(L,vP));}`;
const FS_DEPTH=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1);}`;
/* every solid thing: a mesh, where it stands, a colour. The colour's 4th number is the kind plus a random part */
const VS_OBJ=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aK;layout(location=3)in vec4 m0;layout(location=4)in vec4 m1;layout(location=5)in vec4 m2;layout(location=6)in vec4 iC;uniform mat4 uVP;out vec3 vP,vN,vL,vLN;flat out vec4 vC;flat out float vS;out float vK;
void main(){vec3 a=vec3(m0.x,m1.x,m2.x),b=vec3(m0.y,m1.y,m2.y),c=vec3(m0.z,m1.z,m2.z),t=vec3(m0.w,m1.w,m2.w);vec3 w=a*aP.x+b*aP.y+c*aP.z+t;vP=w;vN=normalize(cross(b,c)*aN.x+cross(c,a)*aN.y+cross(a,b)*aN.z);vL=aP*vec3(length(a),length(b),length(c));vLN=aN;vC=vec4(iC.rgb,floor(iC.w));vS=fract(iC.w);vK=aK;gl_Position=uVP*vec4(w,1.);}`;
const FS_OBJ=COMMON+SHADOW+`in vec3 vP,vN,vL,vLN;flat in vec4 vC;flat in float vS;in float vK;layout(location=0)out vec4 o;
void main(){int k=int(vK+.5),mt=int(vC.w+.5);vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float D=length(uEye-vP);vec3 al=vC.rgb;float ro=.75,sp=.03,ao=1.;vec4 n=texture(uNz,vP.xz*.21+vP.y*.17),n2=texture(uNz,vP.xy*1.3+vP.z*.7);
 if(k==5){float tq=texture(uNz,vec2(vL.x+vL.z*.6,vL.y*1.7-vL.z*.3)*.42).g;if(D<240.&&tq<.40*smoothstep(240.,90.,D))discard;al*=.6+.8*smoothstep(.3,.75,tq);al*=.62+.75*n2.r*mix(.6,1.,smoothstep(600.,60.,D));al*=.55+.6*sat(vL.y/max(9.,1.)*.8+.25);float th=sat(dot(-V,uSun));vec3 c=lit(al,N,vP,V,.9,.015,.85);c+=al*uSunC*shadow(vP,vec3(0))*.09*(.3+th*th*3.);o=pack(fogIt(c,vP));return;}
 if(k==0){vec2 u=abs(vLN.x)>.5?vL.zy:vL.xy;float sid=abs(vLN.x)>.5?3.:7.;al*=.90+.16*n.r;
  if(mt==1||mt==2){float cd=mt==1?.22:.09;float ln=fract(u.y/cd);al*=1.-.16*smoothstep(.75,1.,ln)*smoothstep(90.,15.,D);vec2 c=mt==1?vec2(2.3,2.55):vec2(2.1,3.0);vec2 q=vec2(u.x/c.x+.5,(u.y-.35)/c.y);vec2 f=fract(q),id=floor(q);float w=step(.27,f.x)*step(f.x,.73)*step(.28,f.y)*step(f.y,.80)*step(abs(vLN.y),.3)*step(0.,q.y);if(mt==1)w*=step(.28,h2(id+sid+vS*91.));if(mt==2&&vLN.z>.5&&u.y<3.2)w=0.;if(mt==1)w*=step(u.y,5.4);float fr=step(.22,f.x)*step(f.x,.78)*step(.24,f.y)*step(f.y,.84)*step(abs(vLN.y),.3)*step(0.,q.y)*sign(w+.0);
   float fw=sat(1.8-max(fwidth(q.x),fwidth(q.y))*3.);vec3 gl=vec3(.025,.03,.035);al=mix(al,vec3(.62,.60,.56),(fr-w)*fw*step(.5,fr));al=mix(al,gl,w*mix(.35,1.,fw));ro=mix(ro,.10,w*fw);sp=mix(sp,.08,w*fw);}
  if(mt>9&&abs(vLN.y)>.5){/* a wall torn loose keeps its windows */vec2 q=mt==10?vL.xz:vL.zx;q=q/vec2(2.1,2.9)+.5;vec2 f=fract(q);float w=step(.27,f.x)*step(f.x,.73)*step(.25,f.y)*step(f.y,.78)*sat(1.8-max(fwidth(q.x),fwidth(q.y))*3.);al=mix(al,vec3(.03,.034,.038),w);ro=mix(ro,.2,w);}
  if(mt==3){/* boards */float ln=fract(u.x/.3);al*=1.-.3*smoothstep(.8,1.,ln)*smoothstep(120.,20.,D);}}
 else if(k==1){vec3 rc=vS<.35?vec3(.115,.105,.10):vS<.65?vec3(.17,.09,.065):vS<.85?vec3(.09,.105,.12):vec3(.15,.13,.105);al=rc*(.75+.5*n2.g)*(1.-.22*step(.8,fract(vL.y*2.6))*smoothstep(120.,20.,D));ro=.8;}
 else if(k==2){al=vec3(.70,.69,.66)*(.9+.15*n.r);ro=.6;}else if(k==3){al=vec3(.02,.025,.03);ro=.06;sp=.09;}else if(k==4){al=vec3(.045)*(.8+.5*n2.r);ro=.7;}
 else if(k==6){al=mt==9?al*(.7+.5*n2.r):vec3(.15,.10,.062)*(.6+.8*n2.r);ro=.85;}else if(k==7){al=vec3(.34,.35,.36);ro=.45;sp=.12;}else if(k==8){al*=.92+.12*n.r;ro=mt==5?.75:.22;sp=.05;}
 else if(k==9){al=vec3(.85,.84,.80);vec3 c=al*(amb(N)+uSunC*(.10+.16*sat(abs(dot(N,uSun))))*shadow(vP,N));o=pack(fogIt(c,vP));return;}
 vec3 c=lit(al,N,vP,V,ro,sp,ao);o=pack(fogIt(c,vP));}`;
/* the wall */
const VS_DAM=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aD;layout(location=3)in vec2 aU;uniform sampler2D uPose;uniform mat4 uVP;out vec3 vP,vN;out vec3 vE;out vec2 vU;flat out float vK,vM,vLd,vId;
vec3 rot(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
void main(){int i=int(aD.x+.5);vec4 a=texelFetch(uPose,ivec2(i,0),0),q=texelFetch(uPose,ivec2(i,1),0),d=texelFetch(uPose,ivec2(i,2),0);vP=a.xyz+rot(q,aP);vN=rot(q,aN);int s=int(mod(aD.y+.5,8.));vK=floor((aD.y+.5)/8.);vM=d[s];vLd=a.w;vId=aD.x;vE=vec3(aD.z,aD.w,length(rot(q,vec3(0,0,1))-0.));vU=aU;gl_Position=uVP*vec4(vP,1.);if(vK>1.5&&vK<2.5&&vM<.11)gl_Position=vec4(2.,2.,2.,1.);}`;
const FS_DAM=COMMON+SHADOW+`in vec3 vP,vN;in vec3 vE;in vec2 vU;flat in float vK,vM,vLd,vId;layout(location=0)out vec4 o;uniform float uFull,uLoad,uLake;
vec3 heat(float x){x=sat(x);return x<.35?mix(vec3(.05,.16,.55),vec3(.05,.55,.75),x/.35):x<.65?mix(vec3(.05,.55,.75),vec3(.98,.82,.12),(x-.35)/.3):mix(vec3(.98,.82,.12),vec3(.95,.06,.02),(x-.65)/.35);}
void main(){vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float D=length(uEye-vP);vec2 u=vU;vec4 a=texture(uNz,u*.0091),b=texture(uNz,u*vec2(.043,.0052)),c=texture(uNz,u*.16),d=texture(uNz,u*1.1);float f1=smoothstep(420.,60.,D);
 vec3 al=mix(vec3(.40,.385,.355),vec3(.50,.485,.45),a.r);float ro=.88;int k=int(vK+.5);
 if(k<2){/* streaks where rain has run, a line at every pour, a joint every few metres */float st=smoothstep(.40,.80,b.r)*smoothstep(-4.,40.,u.y);al*=1.-.20*st;al*=.90+.16*c.g+.10*(d.r-.5)*f1;float ln=abs(fract(u.y/2.4)-.5)*2.4;al*=1.-.20*smoothstep(1.13,1.19,ln)*mix(.35,1.,f1);float js=abs(fract(u.x/13.66)-.5)*13.66;al*=1.-.26*smoothstep(6.72,6.80,js)*mix(.4,1.,f1);al=mix(al,al*vec3(.72,.76,.62),smoothstep(26.,0.,u.y+c.r*14.)*.6);
  if(k==0){float w=smoothstep(uFull+.4,uFull-.8,u.y);al=mix(al,al*vec3(.40,.42,.36),w);al=mix(al,vec3(.55,.53,.48),smoothstep(2.4,.2,abs(u.y-uFull-.9))*.5*(1.-w));}
  /* cracks follow the crooked joints between blocks */
  float m0=sat((vM-.12)/.6);if(m0>0.){float e=vE.x*2.9;float wd=(.05+.25*m0*m0)*(.55+.9*d.g)+.0009*D;float cr=smoothstep(wd,wd*.35,e)*smoothstep(0.,.25,m0);al*=1.-.93*cr;float ch=smoothstep(wd*4.5,wd,e)*m0;al*=1.-.28*ch*(.4+c.a);
   }}
 else if(k==2){al=mix(vec3(.34,.32,.29),vec3(.52,.49,.45),c.r)*(.55+.8*d.g);float pb=smoothstep(.56,.72,texture(uNz,u*.7+vP.z*.31+vP.x*.2).a);al=mix(al,vec3(.30,.27,.24)*(.6+.9*d.r),pb*.7);ro=.95;N=normalize(N+(vec3(d.r,d.g,d.b)-.5)*.9);}
 else if(k==3){float T=6.;float z=vE.y;al=vec3(.075)*(.85+.3*d.r);float q=abs(z-.5);al=mix(al,vec3(.60,.58,.52),smoothstep(.022,.012,abs(z-.5))*step(.45,fract(u.x/6.)));al=mix(al,vec3(.42,.41,.38)*(.85+.2*d.g),smoothstep(.335,.345,q));}
 else{al=vec3(.47,.455,.425)*(.82+.25*c.r);al*=1.-.45*smoothstep(.45,.75,b.g)*step(u.y,2000.);}
 if(uLoad>0.&&k<2){vec3 h=heat(vLd*.60);al=mix(al,h*.8,uLoad*.92);}
 vec3 L=lit(al,N,vP,V,ro,.03,1.);if(uLoad>0.&&k<2)L+=heat(vLd*.60)*uLoad*.22*amb(vec3(0,1,0));o=pack(fogIt(L,vP));}`;
/* smooth slopes and speeds of the water, ready for drawing */
const FS_SURF=COMMON+`uniform sampler2D uA,uB;uniform ivec2 uN;uniform vec4 uO;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;
ivec2 cl(ivec2 p){return clamp(p,ivec2(0),uN-1);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(uA,p,0);float b=texelFetch(uB,p,0).r,z=c.r+b;float s[9];float hs=0.,hw=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=cl(p+ivec2(i,j));float h=texelFetch(uA,q,0).r,y=h+texelFetch(uB,q,0).r;int k=(j+1)*3+i+1;s[k]=h>.03&&abs(y-z)<uO.z*3.?y:z;hs+=h;hw+=1.;}
 vec2 g=vec2(s[2]+2.*s[5]+s[8]-s[0]-2.*s[3]-s[6],s[6]+2.*s[7]+s[8]-s[0]-2.*s[1]-s[2])/(8.*uO.z);if(c.r<.03)g=vec2(0);
 vec4 l=texelFetch(uA,cl(p-ivec2(1,0)),0),u=texelFetch(uA,cl(p-ivec2(0,1)),0);o0=vec4(clamp(g,-3.,3.),c.r,hs/hw);o1=vec4(.5*(c.g+l.g),.5*(c.b+u.b),0.,1.);}`;
const VS_WATER=COMMON+GEO+`uniform sampler2D uA,uB;uniform mat4 uVP;out vec3 vP;out float vH;
float H(ivec2 q){return texelFetch(uA,clamp(q,ivec2(0),uN-1),0).r;}float Bb(ivec2 q){return texelFetch(uB,clamp(q,ivec2(0),uN-1),0).r;}
void main(){ivec2 p=ivec2(gl_VertexID%uN.x,gl_VertexID/uN.x);vec3 g=gpos(p);float h=H(p),b=Bb(p),y;if(h>.03){y=h+b;if(h<1.4){float s=h*(h+b)*2.,w=h*2.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=p+ivec2(i,j);float k=H(q);if(k>.03){s+=k*(k+Bb(q));w+=k;}}y=mix(s/w,y,smoothstep(.2,1.4,h));}}else{float s=0.,w=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=p+ivec2(i,j);float k=H(q);if(k>.03){s+=k+Bb(q);w+=1.;}}y=w>0.?min(s/w,b-.08):g.y-1.5;if(b-g.y>2.)y=w>0.?min(s/w,b-.3):g.y-1.5;}
 vP=vec3(g.x,y,g.z);vH=h;gl_Position=uVP*vec4(vP,1.);}`;
const FS_WATER=COMMON+SHADOW+GEO+`in vec3 vP;in float vH;layout(location=0)out vec4 o;uniform sampler2D uS0,uS1,uF,uCol,uDep;uniform mat4 uVP;uniform vec2 uRp,uNF;uniform float uSteps;
float lin(float z){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));}
void main(){vec2 u=guv(vP.xz);vec4 s=texture(uS0,u),v4=texture(uS1,u),f=texture(uF,u);vec2 vel=v4.xy;float sp=length(vel),h=max(s.z,0.);vec3 E=uEye-vP;float D=length(E);vec3 V=E/D;vec2 p=vP.xz;float rough=f.a,foam=f.r,silt=f.g;
 /* fine waves ride along with the flow: two copies fading in and out so they never stretch */
 float T=1.3,t=uT/T,pa=fract(t),pb=fract(t+.5),wa=1.-abs(pa*2.-1.);vec2 qa=p-vel*(pa-.5)*T,qb=p-vel*(pb-.5)*T+37.3;float f1=1.-smoothstep(120.,1000.,D),f2=1.-smoothstep(30.,260.,D);
 vec2 dr=vec2(.013,.021)*uT;
 #define NN(k) (mix(texture(uNz,qb*k+dr*.6).rg,texture(uNz,qa*k+dr*.6).rg,wa)+texture(uNz,p*k*1.31-dr.yx).ba*.35-.675)
 vec2 g=s.xy;float ch=.10+.75*rough+.05*sat(sp*.2);g+=NN(.021)*ch*1.5*mix(.45,1.,f1)+NN(.083)*ch*1.6*f1+NN(.31)*ch*1.3*f2;vec3 N=normalize(vec3(-g.x,1.,-g.y));if(dot(N,V)<.02)N=normalize(N+V*(.03-dot(N,V)));
 float F=.02+.98*pow(1.-sat(dot(N,V)),5.);F*=mix(1.,.55,sat(rough))*mix(1.,.45,smoothstep(.1,.6,silt));
 /* mirror: walk along the reflected line through the picture already drawn, or take the sky */
 vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;R=normalize(R);vec3 rc=skyL(vec3(R.x,max(R.y,.03),R.z));if(F>.035&&uSteps>0.){float st=2.+D*.012,q=st*(.6+.7*h2(gl_FragCoord.xy));for(int i=0;i<int(uSteps);i++){vec3 w=vP+R*q;vec4 c=uVP*vec4(w,1.);if(c.w<=0.)break;vec2 e=c.xy/c.w*.5+.5;if(any(lessThan(e,vec2(0)))||any(greaterThan(e,vec2(1))))break;float z=lin(textureLod(uDep,e,0.).r);float df=c.w-z;if(df>0.&&df<st*2.2+c.w*.02){float ed=smoothstep(0.,.06,min(min(e.x,1.-e.x),1.-e.y));rc=mix(rc,unp(textureLod(uCol,e,0.).rgb),ed);break;}st*=1.33;q+=st;}}
 /* what shows through, dimmed by the depth of water the light crosses */
 vec2 e0=gl_FragCoord.xy*uRp;vec2 of=N.xz*min(h*.05,.35)*sat(18./D);float z0=lin(texture(uDep,e0+of).r),zs=lin(gl_FragCoord.z);vec2 e1=z0<zs?e0:e0+of;float z1=max(lin(texture(uDep,e1).r)-zs,0.);float path=max(z1,h*.9*step(0.,h));path=mix(path,z1,smoothstep(.0,.6,h)*.0+1.*step(h,.5));vec3 bg=unp(texture(uCol,e1).rgb);
 float sh=shadow(vP,vec3(0,1,0));vec3 L=amb(vec3(0,1,0))*1.0+uSunC*(.30*sat(dot(normalize(vec3(-s.x,1.,-s.y)),uSun)))*sh;
 float mk=smoothstep(.02,.55,silt);vec3 ab=mix(vec3(.34,.085,.060),vec3(1.6,2.1,3.0),mk)*mix(1.,2.2,mk);vec3 body=mix(vec3(.004,.055,.062),vec3(.165,.112,.062)*(.8+.5*texture(uNz,qa*.011).r),mk)*L*1.15;vec3 tr=exp(-ab*path);vec3 c=mix(body,bg,tr);c+=mix(vec3(.02,.12,.11),vec3(.20,.13,.07),mk)*uSunC*.05*sh*sat(rough)*pow(sat(dot(-V,uSun)*.5+.5),3.)*(1.-tr);
 c=mix(c,rc,F);float gr=mix(.06,.30,sat(rough+.25*smoothstep(50.,900.,D)));c+=uSunC*sh*min(ggx(N,V,uSun,gr),30.)*.022;
 /* foam in torn lace: noise smeared along the flow, thick at the front, lit like a rough cloth */
 vec2 vd=sp>.3?vel/sp:vec2(.8,.6);float sm=sat(sp*.12);
#define SM(q,k) (.25*(texture(uNz,(q)*k+vd*sm*.10)+texture(uNz,(q)*k+vd*sm*.045)+texture(uNz,(q)*k-vd*sm*.015)+texture(uNz,(q)*k-vd*sm*.07)))
 vec4 m1=mix(SM(qb,.021),SM(qa,.021),wa),m2=mix(SM(qb,.083),SM(qa,.083),wa),m3=mix(texture(uNz,qb*.41),texture(uNz,qa*.41),wa);
 float nn=(m1.r-.5)*1.5+(m2.g-.5)*1.25*mix(.6,1.,f1)+(m3.b-.5)*.75*f2+.5;float fa=sat(foam);float th0=1.12-fa*.98;float fo=smoothstep(th0,th0+.34,nn);fo=max(fo,.35*smoothstep(th0-.30,th0+.1,nn));
 vec3 nf=normalize(vec3((m2.b-.5)*2.6*mix(.5,1.,f1)+(m1.b-.5)*2.2+(m3.r-.5)*1.6*f2-s.x*1.1,1.,(m2.a-.5)*2.6*mix(.5,1.,f1)+(m1.a-.5)*2.2+(m3.g-.5)*1.6*f2-s.y*1.1));float cav=sat(.38+1.05*(nn-th0));
 vec3 fc=mix(vec3(.80,.84,.86),vec3(.60,.49,.355),mk*.85)*(mix(vec3(dot(amb(nf),vec3(.3,.5,.2))),amb(nf),.45)*.80+uSunC*.235*sat(dot(nf,uSun)*1.15)*sh)*mix(.50,1.05,cav);c=mix(c,fc,sat(fo)*.95);
 float ed=smoothstep(.0,.16,z1+h*.4)*smoothstep(.03,.42,s.w+foam*.05);c=mix(bg,c,ed);o=pack(fogIt(c,vP));}`;
/* water shooting through a hole: a tube that follows the flight of what's inside it */
const VS_JET=COMMON+`layout(location=0)in vec3 aP;layout(location=3)in vec4 i0;/* start, width */layout(location=4)in vec4 i1;/* speed, flight time */layout(location=5)in vec4 i2;/* seed, height of the hole */uniform mat4 uVP;out vec3 vP,vN;out vec3 vQ;
void main(){float t=aP.y*i1.w;vec3 v=vec3(i1.x,i1.y-9.81*t,i1.z),c=i0.xyz+i1.xyz*t+vec3(0.,-4.905*t*t,0.);vec3 f=normalize(v),r=normalize(cross(f,vec3(0,1,0))),q=cross(r,f);float w=i0.w*(.52+1.0*aP.y);float n=texture(uNz,vec2(atan(aP.z,aP.x)*.16+i2.x,t*.35-uT*.55)).r;w*=.72+.62*n;float up=mix(i2.y,1.,aP.y);vP=c+(r*aP.x*w)+(q*aP.z*w*up);vN=normalize(r*aP.x+q*aP.z);vQ=vec3(atan(aP.z,aP.x),t,i2.x);gl_Position=uVP*vec4(vP,1.);}`;
const FS_JET=COMMON+SHADOW+`in vec3 vP,vN,vQ;layout(location=0)out vec4 o;void main(){vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float a=texture(uNz,vec2(vQ.x*.32+vQ.z,vQ.y*.42-uT*.62)).r,b=texture(uNz,vec2(vQ.x*1.1+vQ.z*3.,vQ.y*1.5-uT*2.1)).g;if(a*.6+b*.55<.30+.22*smoothstep(1.2,3.2,vQ.y))discard;float w=smoothstep(.30,.75,a*.5+b*.6);vec3 L=amb(N)*1.15+uSunC*(.10+.24*sat(dot(N,uSun)*.6+.4))*shadow(vP,N);vec3 c=mix(vec3(.42,.58,.60),vec3(.93,.96,.97),w)*L;float bk=pow(sat(dot(-V,uSun)),4.);c+=uSunC*.10*bk;c=mix(c,skyL(reflect(-V,N)),.12);o=pack(fogIt(c,vP));}`;
/* spray and dust: every drop's flight is worked out from the moment it left */
const VS_SPRAY=COMMON+`layout(location=0)in vec2 aP;layout(location=3)in vec4 i0;/* where, when */layout(location=4)in vec4 i1;/* speed, size */layout(location=5)in vec4 i2;/* kind, seed, how long it lasts, mud */uniform mat4 uVP;uniform vec3 uR,uU;out vec2 vU;out vec3 vP;flat out vec4 vA;out float vZ;
void main(){float t=uClock-i0.w,life=i2.z;if(t<0.||t>life){gl_Position=vec4(2.,2.,2.,1.);return;}float ty=i2.x,dr=ty<.5?.35:ty<1.5?1.1:1.6,k=(1.-exp(-t*dr))/dr;vec3 p=i0.xyz+vec3(i1.x*k,0.,i1.z*k);p.y+=ty<.5?i1.y*k-4.3*t*t:ty<1.5?i1.y*k-.7*t*t:i1.y*k*.7;float s=i1.w*(ty<.5?1.+t*1.3:1.+t*.9);p+=(ty>.5?vec3(1.2,0.,.6)*t*.8:vec3(0));vP=p;vU=aP;vA=vec4(ty,i2.y,t/life,i2.w);vec4 q=uVP*vec4(p,1.);float cs=cos(i2.y*6.28+t*.3),sn=sin(i2.y*6.28+t*.3);vec2 e=mat2(cs,sn,-sn,cs)*aP;vec3 w=p+(uR*e.x+uU*e.y)*s;gl_Position=uVP*vec4(w,1.);vZ=gl_Position.w;if(q.w<s*.6)gl_Position=vec4(2.,2.,2.,1.);}`;
const FS_SPRAY=COMMON+SHADOW+`in vec2 vU;in vec3 vP;flat in vec4 vA;in float vZ;layout(location=0)out vec4 o;uniform sampler2D uDep;uniform vec2 uHp,uNF,uSS;float lin(float z){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x));}
void main(){float r=length(vU);if(r>1.)discard;float z=lin(textureLod(uDep,gl_FragCoord.xy*uHp,0.).r);float sf=sat((z-vZ)*(vA.x<.5?.8:.22));if(sf<=0.)discard;vec4 q1=texture(uNz,vU*.17+vA.y*7.),q2=texture(uNz,vU*.5+vA.y*3.);float n=q1.r,n2=q2.g;float a=vA.x<.5?smoothstep(1.,.25,r+(n-.5)*1.1)*smoothstep(.30,.62,n*.5+n2*.55)*pow(1.-vA.z,.8)*.85:vA.x<1.5?smoothstep(1.,.05,r+(n-.5)*.6)*smoothstep(.12,.75,n*.6+n2*.5)*pow(1.-vA.z,1.25)*smoothstep(0.,.08,vA.z)*.34:smoothstep(1.,.05,r+(n-.5)*.7)*(1.-vA.z)*smoothstep(0.,.1,vA.z)*.42;a*=sf*smoothstep(1.5,7.,vZ);
 vec3 al=vA.x>1.5?vec3(.52,.47,.40):mix(vec3(.93,.96,.97),vec3(.62,.52,.39),vA.w);float sh=shadow(vP,vec3(0));vec3 c=al*(amb(vec3(0,1,0))*.80+uSunC*.27*sat(.40+.75*(dot(vU,uSS)*.75+(q1.g-.5)*1.5+(q2.b-.5)*.8))*sh);c*=.72+.28*fract(vA.y*13.7);float fw=pow(sat(dot(normalize(vP-uEye),uSun)),5.);c+=uSunC*al*.17*fw*sh;vec4 q=pack(fogIt(c,vP));o=vec4(q.rgb*a,a);}`;
const FS_PUT=`#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;void main(){o=texture(uA,vU);}`;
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
void main(){mx=textureSize(uD,0)-1;ivec2 c=clamp(ivec2(gl_FragCoord.xy)*2,ivec2(1),mx-1);vec3 p=vp(c);float D=-p.z;if(D>1100.){o=vec4(1);return;}vec3 r=vp(c+ivec2(1,0)),l=vp(c-ivec2(1,0)),u=vp(c+ivec2(0,1)),b=vp(c-ivec2(0,1));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(u.z-p.z)<abs(b.z-p.z)?u-p:p-b;vec3 n=normalize(cross(dx,dy));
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
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uB,uAO;uniform vec2 uPx,uHp;uniform float uEx,uBl,uT,uUnder;
vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0011);}float sat(float x){return clamp(x,0.,1.);}
vec3 aces(vec3 x){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
void main(){vec4 s=texture(uA,vU);vec3 c=un(s.rgb);float ao=0.;for(int i=0;i<4;i++)ao+=texture(uAO,vU+(vec2(i&1,i>>1)*2.-1.)*uHp*.5).r*.25;c*=mix(1.,ao,sat(s.a));c+=texture(uB,vU).rgb*uBl;c*=uEx;vec2 p=vU-.5;c*=1.-dot(p,p)*.42;c=aces(c*1.18);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.13);c+=(fract(sin(dot(gl_FragCoord.xy+uT*13.,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;o=vec4(clamp(c,0.,1.),1);}`;
