'use strict';
/* Every shader. All colors are linear light; the last pass turns them into what the screen shows. */
const VS_FULL=`#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}`;
const G_NOISE=`
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.53+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.14+vn(p*8.2+1.)*.06;}`;
/* camera and light, the same for every scene: x right, y up, z toward you */
const G_CAM=`
uniform mat4 uVP;uniform vec3 uEye;uniform float uD,uAp,uT;uniform vec3 uKey,uSky,uGnd,uFogC;uniform vec2 uFog;
float coc(float d){return clamp(abs(d-uD)/max(d,uD*.05)*uAp,0.,1.);}
const vec3 L1=normalize(vec3(-.55,.62,.56)),L2=normalize(vec3(.75,.25,-.61));
vec3 env(vec3 d){return mix(uGnd,uSky,smoothstep(-.7,.9,d.y))+uKey*(smoothstep(.86,.97,dot(d,L1))*2.2+smoothstep(.8,.95,dot(d,L2))*1.1);}
vec3 fog(vec3 c,float d){return mix(uFogC,c,exp(-max(0.,d-uD*uFog.y)*uFog.x));}
vec3 lit(vec3 a,vec3 n,vec3 v,vec3 sss,float gloss,float rim){float k=dot(n,L1),b=dot(n,L2),f=pow(1.-clamp(dot(n,v),0.,1.),3.);vec3 w=sss,d=clamp((vec3(k)+w)/(1.+w),0.,1.);d*=d;
 vec3 c=a*(uKey*d*1.25+uKey*.45*clamp(b*.7+.3,0.,1.)+mix(uGnd,uSky,n.y*.5+.5)*.9);vec3 r=reflect(-v,n),h=normalize(L1+v);float s=pow(clamp(dot(n,h),0.,1.),mix(12.,190.,gloss));return c+env(r)*(.04+.7*f)*gloss*.8+uKey*s*gloss*1.4+(a*.6+uSky*.4)*f*rim;}`;
const FSH=`#version 300 es
precision highp float;precision highp int;`,VSH=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;`;
const FS_BG=FSH+G_NOISE+`in vec2 v;uniform vec3 uA,uB;uniform vec3 uC;uniform vec2 uAsp;uniform float uT,uCl;out vec4 o;void main(){vec2 q=(v-.5)*uAsp;float r=length(q-vec2(-.12,.1));vec3 c=mix(uA,uB,smoothstep(.05,1.05,r));if(uCl>0.){float n=fbm(vec3(q*2.2,uT*.03));n=smoothstep(.35,.75,n);c+=uC*n*uCl*(1.-.5*r);}o=vec4(c,0.);}`;

/* ---------- the hand ---------- */
const G_SKIN=`uniform vec3 uTone,uRed;uniform float uSpan;
vec3 skin(vec3 p,vec3 n,vec3 v,float ao,float th,float blot,float rid,float line,float pale,float wet){
 vec3 base=mix(uTone,uTone*uRed,blot);base=mix(base,uTone*vec3(1.14,1.10,1.02),pale);base*=1.-.42*line*vec3(.55,1.,1.);base*=1.+.10*rid;
 float k=dot(n,L1);vec3 w=vec3(.62,.30,.20),d=clamp((k+w)/(1.+w),0.,1.);d=pow(d,vec3(1.5,1.7,1.8));vec3 occ=pow(vec3(ao),vec3(.75,1.05,1.15));
 vec3 thru=exp(-th*vec3(1.6,6.5,9.))*uKey*vec3(1.5,.52,.34)*(.45+.55*clamp(dot(v,-L2)*.5+.6,0.,1.));
 vec3 c=base*(uKey*d*1.15*mix(vec3(1.),occ,.45)+mix(uGnd,uSky,n.y*.5+.5)*occ*1.05+uKey*.5*clamp(dot(n,L2)*.8+.15,0.,1.)*occ)+uTone*thru*occ;
 float f=pow(1.-clamp(dot(n,v),0.,1.),4.);vec3 h=normalize(L1+v);float nh=clamp(dot(n,h),0.,1.);c+=uKey*(pow(nh,22.)*.10+pow(nh,mix(70.,240.,wet))*mix(.10,.9,wet))*ao;c+=env(reflect(-v,n))*f*.35*ao;return c;}`;
const VS_HAND=VSH+G_CAM+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in float aT;uniform vec3 uLo,uHi,uF;uniform mat3 uR;uniform vec4 uPress;out vec3 vH,vW,vN;out vec2 vA;out float vP;
void main(){vec3 p=mix(uLo,uHi,aP);vec3 n=normalize(aN.xyz);float d=length(p-uPress.xyz);float k=exp(-d*d/42.)*uPress.w;vP=k;vH=p;p-=n*k*2.2;vW=uR*(p-uF);vN=n;vA=vec2(aN.w,aT);gl_Position=uVP*vec4(vW,1.);}`;
const FS_HAND=FSH+G_CAM+G_NOISE+G_SKIN+`in vec3 vH,vW,vN;in vec2 vA;in float vP;uniform mat3 uR;uniform sampler2D uRid,uLin;uniform vec4 uMap;uniform float uHole;out vec4 o;
void main(){if(uHole>0.&&length(vW.xy)<uHole&&vW.z>-4.5)discard;vec3 n=normalize(vN);vec2 uv=vec2((vH.x-uMap.x)/(uMap.y-uMap.x),(uMap.w-vH.y)/(uMap.w-uMap.z));vec2 e=1./vec2(textureSize(uRid,0)),el=1./vec2(textureSize(uLin,0));float pal=smoothstep(.12,.5,n.z);
 float r=texture(uRid,uv).r*2.-1.,l=texture(uLin,uv).r;vec2 g=vec2(texture(uRid,uv+vec2(e.x,0)).r-texture(uRid,uv-vec2(e.x,0)).r,-(texture(uRid,uv+vec2(0,e.y)).r-texture(uRid,uv-vec2(0,e.y)).r))*.95;
 vec2 gl=vec2(texture(uLin,uv+vec2(el.x,0)).r-texture(uLin,uv-vec2(el.x,0)).r,-(texture(uLin,uv+vec2(0,el.y)).r-texture(uLin,uv-vec2(0,el.y)).r));
 vec3 G=vec3(g*(1.-vP*.7)-gl*1.5,0.)*pal;vec3 q=vH*.55;float m=vn(q*3.1)+.5*vn(q*6.7);vec3 fine=(vec3(vn(q*9.+3.),vn(q*9.+11.),vn(q*9.+23.))-.5)*.10;n=normalize(n-(G-n*dot(G,n))+fine*(1.-pal*.6));
 float blot=smoothstep(.35,.75,fbm(vH*.075+4.)*.75+fbm(vH*.33)*.35);float tip=0.;blot=clamp(blot*.75+smoothstep(.5,.0,vA.y)*.22+smoothstep(165.,190.,vH.y)*.2,0.,1.);
 vec3 N=uR*n,v=normalize(uEye-vW);vec3 c=skin(vW,N,v,vA.x,vA.y,blot,r*pal,l*pal,vP,.0);float d=length(uEye-vW);o=vec4(fog(c,d),coc(d));}`;
/* the fingertip up close: a sheet of points that gets denser toward the pore in the middle */
const G_TIP=`uniform sampler2D uBase,uTile,uPor;uniform float uE,uAmp,uFine;uniform vec4 uPrs;
vec4 bi(sampler2D s,vec2 uv){vec2 z=vec2(textureSize(s,0)),p=uv*z-.5,f=fract(p),i=floor(p);vec2 f2=f*f,f3=f2*f;vec2 w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w2=(1.+3.*f+3.*f2-3.*f3)/6.,w3=f3/6.;vec2 a=w0+w1,b=w2+w3,ta=(i+.5-1.+w1/a)/z,tb=(i+.5+1.+w3/b)/z;return (textureLod(s,vec2(ta.x,ta.y),0.)*a.x+textureLod(s,vec2(tb.x,ta.y),0.)*b.x)*a.y+(textureLod(s,vec2(ta.x,tb.y),0.)*a.x+textureLod(s,vec2(tb.x,tb.y),0.)*b.x)*b.y;}
vec3 pore(vec2 p){vec2 g=p/.4+22.;ivec2 c=ivec2(floor(g));vec3 b=vec3(9.,0.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 k=c+ivec2(x,y);if(k.x<0||k.y<0||k.x>43||k.y>43)continue;vec4 q=texelFetch(uPor,k,0);if(q.z<.5)continue;float d=length(p-q.xy);if(d<b.x)b=vec3(d,q.w,0.);}return b;}
/* dead skin cells: flat plates about 0.035 mm across, edges lifting */
vec3 plates(vec2 p){p+=.006*vec2(sin(p.y*61.),sin(p.x*53.));vec2 g=p/.036,i=floor(g);float a=9.,b=9.;vec2 id=i;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y);vec2 r=h3(vec3(c,3.)).xy;float d=length((g-c-.15-.7*r)*vec2(1.,1.12));if(d<a){b=a;a=d;id=c;}else if(d<b)b=d;}return vec3(b-a,h1(vec3(id,9.)),h1(vec3(id,5.)));}
float tipH(vec2 p,out float rid,out float ln,out vec3 po,out vec3 pl){vec2 uv=(p+uE)/(2.*uE);vec2 t=bi(uTile,uv).rg;rid=t.r*2.-1.;ln=t.g;float pr=exp(-dot(p-uPrs.xy,p-uPrs.xy)/(uPrs.z*uPrs.z))*uPrs.w;po=pore(p);float s=smoothstep(-1.,1.,rid);float h=(s-.5)*.14*(1.-.8*pr)-ln*.25;
 float R=.036+.012*po.y;h-=.035*exp(-pow(po.x/(R*1.9),2.));h-=.22*smoothstep(R*1.05,R*.35,po.x);
 pl=vec3(0.);if(uFine>0.){pl=plates(p);float w=smoothstep(R*.8,R*1.5,po.x);h+=uFine*w*(.0042*smoothstep(.0,.16,pl.x)+.0050*(pl.y-.5)+.0030*(fbm(vec3(p*160.,1.))-.5)+.010*(fbm(vec3(p*26.,5.))-.5));}
 return h*uAmp*smoothstep(uE*.5,uE*.42,length(p));}`;
const VS_TIP=VSH+G_CAM+G_NOISE+G_TIP+`layout(location=0)in vec2 aP;out vec2 vP;out vec3 vW;void main(){float a,b;vec3 c,d;vP=aP;float h=bi(uBase,(aP+uE)/(2.*uE)).r+tipH(aP,a,b,c,d)-1.6*exp(-dot(aP-uPrs.xy,aP-uPrs.xy)/(uPrs.z*uPrs.z*2.))*uPrs.w*uPrs.z*.35;vW=vec3(aP,h);gl_Position=uVP*vec4(vW,1.);}`;
const FS_TIP=FSH+G_CAM+G_NOISE+G_SKIN+G_TIP+`in vec2 vP;in vec3 vW;uniform float uWet;out vec4 o;void main(){float r,l,a,b;vec3 po,pl,c1,c2;float e=max(length(fwidth(vP))*.7,.00012);float h=tipH(vP,r,l,po,pl),hx=tipH(vP+vec2(e,0.),a,b,c1,c2),hy=tipH(vP+vec2(0.,e),a,b,c1,c2);vec2 uv=(vP+uE)/(2.*uE);float E=.3,bx=bi(uBase,uv+vec2(E,0.)/(2.*uE)).r-bi(uBase,uv-vec2(E,0.)/(2.*uE)).r,by=bi(uBase,uv+vec2(0.,E)/(2.*uE)).r-bi(uBase,uv-vec2(0.,E)/(2.*uE)).r;vec3 bn=normalize(vec3(-bx/(2.*E),-by/(2.*E),1.));vec2 g=vec2(hx-h,hy-h)/e;g/=max(1.,length(g)*.35);vec3 n=normalize(bn-vec3(g,0.));
 vec3 v=normalize(uEye-vW);float s=smoothstep(-.9,.6,r);float R=.036+.012*po.y,hole=smoothstep(R*1.02,R*.40,po.x);float ao=mix(.42,1.,s)*mix(1.,.10,hole);float pr=exp(-dot(vP-uPrs.xy,vP-uPrs.xy)/(uPrs.z*uPrs.z))*uPrs.w;
 float blot=clamp(.62-.35*s+.30*fbm(vec3(vP*1.3,2.))+.25*exp(-pow(po.x/(R*2.4),2.)),0.,1.);vec3 c=skin(vW,n,v,ao,.55+.3*s,blot,r*.6,l,pr,uWet*.8*smoothstep(-.4,.5,-r)+.10*uFine);
 if(uFine>0.){float w=smoothstep(R*.9,R*1.5,po.x)*uFine;c*=mix(1.,.86+.26*pl.y,w);c=mix(c,c*vec3(.70,.60,.56),w*(1.-smoothstep(.0,.055,pl.x))*.75);c+=uTone*uKey*vec3(1.,.93,.82)*.16*w*smoothstep(.12,.03,abs(pl.x-.10))*step(.55,pl.z);}
 c=mix(c,vec3(.10,.012,.010),hole*.93);float d=length(uEye-vW);o=vec4(fog(c,d),coc(d));}`;
/* the photo of a real hand, if there is one */
const FS_PHOTO=FSH+`in vec2 v;uniform sampler2D uPic;uniform vec4 uM;uniform vec3 uBg;out vec4 o;void main(){vec2 p=(v-.5)*uM.xy+uM.zw;vec3 c=uBg;if(p.x>0.&&p.y>0.&&p.x<1.&&p.y<1.){c=texture(uPic,p).rgb;c=pow(c,vec3(2.2));c=c/(1.03-min(c,vec3(.97)))*.62;}o=vec4(c,0.);}`;

/* ---------- looking down a tube: the sweat duct and the blood vessel ---------- */
const G_LUM=`uniform vec4 uTu;uniform vec4 uTw;uniform float uKind,uHalf;/* uTu: radius, length, where it ends (z), bulge. uTw: corkscrew radius, turns per unit, cell size around, cell size along */
vec2 axis(float z){return uTw.x*vec2(cos(z*uTw.y),sin(z*uTw.y))*smoothstep(0.,uTu.x*4.,z-uTu.z);}
vec4 cells(vec2 g,float per){vec2 i=floor(g);float a=9.,b=9.;vec2 id=i,at=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y),k=vec2(mod(c.x,per),c.y);vec2 r=h3(vec3(k,7.)).xy,q=g-c-.5-(r-.5)*(uKind<.5?.5:.62);float d=dot(q,q);if(d<a){b=a;a=d;id=k;at=q;}else if(d<b)b=d;}return vec4(sqrt(b)-sqrt(a),h1(vec3(id,2.)),at);}
float rad(float th,float z,out vec4 c){float per=floor(6.28318*uTu.x/uTw.z+.5);vec2 g=vec2(th/6.28318*per,z/uTw.w);if(uKind<.5)g.x+=0.;c=cells(g,per);float dead=uKind<.5?smoothstep(.55,.95,(z-uTu.z)/uTu.y):0.;float b=uKind<.5?1.-smoothstep(.0,1.,dot(c.zw,c.zw)*1.55)*.999:smoothstep(0.,.55,c.x);float r=uTu.x*(1.-uTu.w*b*(1.-.75*dead)-(uKind>.5?.07*exp(-dot(c.zw,c.zw)*9.):0.));r-=dead*uTu.x*.09*(.5+.5*sin(z/uTw.w*7.+1.6*sin(th*3.+z*.02)+.8*sin(th*7.)));
 r*=1.+.10*sin(z*.021+1.)+.05*sin(th*2.+z*.05)+.03*sin(z*.09-uT*1.3);r*=mix(1.,.72,smoothstep(uTu.x*2.2,0.,z-uTu.z)*(uKind<.5?1.:0.));return r;}`;
const VS_LUM=VSH+G_NOISE+G_CAM+G_LUM+`layout(location=0)in vec2 aP;out vec3 vW;out vec2 vQ;void main(){float th=aP.x*6.28318,z=uTu.z+uTu.y*aP.y;vec4 c;float r=rad(th,z,c);vQ=vec2(th,z);vW=vec3(axis(z)+r*vec2(cos(th),sin(th)),z);gl_Position=uVP*vec4(vW,1.);}`;
const FS_LUM=FSH+G_NOISE+G_CAM+G_LUM+`in vec3 vW;in vec2 vQ;uniform vec3 uCa,uCb,uCn,uGlow;out vec4 o;void main(){vec4 c,k;float th=vQ.x,z=vQ.y,e=.035,ez=uTu.x*e;float r=rad(th,z,c),ra=rad(th+e,z,k),rz=rad(th,z+ez,k);vec3 er=vec3(cos(th),sin(th),0.),et=vec3(-er.y,er.x,0.);vec3 n=normalize(-er+et*(ra-r)/(e*r)+vec3(0.,0.,1.)*(rz-r)/ez);vec3 v=normalize(uEye-vW);
 float dead=uKind<.5?smoothstep(.5,.95,(z-uTu.z)/uTu.y):0.;vec3 a=mix(uCa,uCb,.25+.75*c.y);a=mix(a,a*vec3(1.05,.95,.75)+.05,dead);float nu=smoothstep(.16,.03,dot(c.zw*vec2(1.,uKind>.5?1.5:1.),c.zw))*(1.-dead);a=mix(a,uCn,nu*.62);float edge=smoothstep(.16,.0,c.x);a*=1.-.45*edge;
 float hd=max(0.,dot(n,normalize(vec3(uEye.xy*.2,uEye.z)-vW)));float dist=length(uEye-vW);float head=1./(1.+pow(dist/(uTu.x*4.2),2.));float fr=pow(1.-clamp(dot(n,v),0.,1.),2.);
 vec3 col=a*uKey*(hd*head*1.9+.05)+a*uGlow*(.35+fr*1.2)*exp(-max(0.,z-uTu.z)/(uTu.y*.30))*1.6+a*uSky*.25*(.4+fr);vec3 h=normalize(v+normalize(uEye-vW+vec3(-.3,.5,0.)*uTu.x));float w=fbm(vec3(cos(th)*3.,sin(th)*3.,z*.05)*2.);col+=uKey*head*(pow(max(0.,dot(n,h)),70.)*1.3+pow(max(0.,dot(n,h)),16.)*.12)*(.5+w)*(1.-.6*dead);col+=a*fr*head*.6*uSky;
 o=vec4(fog(col,dist),coc(dist));}`;

/* ---------- round things: cells, germs, beads, atoms, nucleons ---------- */
const VS_BLOB=VSH+G_NOISE+G_CAM+`layout(location=0)in vec3 aV;layout(location=1)in vec4 a0;layout(location=2)in vec4 a1;layout(location=3)in vec4 a2;layout(location=4)in vec4 a3;uniform int uShape;uniform vec4 uReach;uniform mat4 uM;uniform float uGrow;out vec3 vW,vN,vL,vC;out vec4 vX;
vec3 rot(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
vec3 shape(vec3 p){float s=a0.w;
 if(uShape==1){float r=min(1.,length(p.xz)),r2=r*r;float f=.5*sqrt(max(0.,1.-r2))*(.207+2.0026*r2-1.1228*r2*r2);float k=a2.w;vec3 q=vec3(p.x,sign(p.y)*f*1.02,p.z);q.y+=k*.35*q.x*q.x-k*.1;q.x*=1.-abs(k)*.2;q.y+=.03*sin(q.z*3.+uT*2.+s*20.);return q;}
 if(uShape==2)return p*(1.+a2.w*(fbm(p*2.1+s*31.+vec3(0.,uT*.12,0.))-.5)*2.);
 if(uShape==3){float y=p.y;vec3 q=p;q.x+=.42*(y*y-.4)*(1.+.3*sin(uT*.9+s*9.))/a2.x*.5;q.z+=.16*sin(y*2.6+s*17.+uT*.7)/a2.z*.5;q.xz*=1.+.07*sin(y*9.+s*40.);return q;}
 if(uShape==4){float f=fbm(p*2.6+vec3(0.,uT*.10,s));float m=smoothstep(.42,.66,vn(p*13.+f*2.));float d=1.+.10*(f-.5)+.030*m;float c=dot(p,normalize(uReach.xyz+1e-6));float g=smoothstep(.55,1.,c)*uReach.w;d+=g*.75-.10*uReach.w*(1.-g);float cup=smoothstep(.93,1.,c)*uReach.w;d-=cup*.30;return p*d;}
 if(uShape==5)return p*(1.+.05*sin(uT*3.+s*50.)*a2.w);
 return p;}
void main(){vec3 p=aV,q=shape(p);vec3 n;if(uShape==0||uShape==5||uShape==6)n=p;else{vec3 t=normalize(cross(p,abs(p.y)<.9?vec3(0,1,0):vec3(1,0,0))),b=cross(p,t);float e=.02;vec3 A=shape(normalize(p+t*e)),B=shape(normalize(p+b*e));A=uShape==1&&abs(p.y)<.03?q+t*e:A;n=cross(A-q,B-q);if(dot(n,p)<0.)n=-n;if(uShape==1&&abs(p.y)<.05)n=vec3(p.x,0.,p.z);}
 if(uShape==6)n=vec3(p.x,0.,p.z);vec3 S=a2.xyz*uGrow;vL=p;vX=vec4(a0.w,a3.w,a2.w,0.);vC=a3.rgb;vec3 w=a0.xyz+rot(a1,q*S);vN=mat3(uM)*rot(a1,normalize(n/S));vec4 W=uM*vec4(w,1.);vW=W.xyz;gl_Position=uVP*W;}`;
const FS_BLOB=FSH+G_NOISE+G_CAM+`in vec3 vW,vN,vL,vC;in vec4 vX;uniform vec4 uMt;uniform vec3 uSS;uniform int uPat;uniform vec2 uAl;uniform float uFade;out vec4 o;
void main(){vec3 v=normalize(uEye-vW),n=normalize(vN);if(dot(n,v)<0.&&uAl.x>=1.)n=normalize(n-v*dot(n,v)*1.02);vec3 a=vC;float f=1.-clamp(abs(dot(n,v)),0.,1.),d=length(uEye-vW),g=uMt.x;vec3 em=vec3(0.);
 if(uPat==1){float y=vL.y*7.+1.2*sin(atan(vL.z,vL.x)*2.+vX.x*9.);float s=smoothstep(.15,.5,abs(fract(y)-.5));a*=mix(.62,1.18,s);em=vC*vec3(1.,.55,.25)*(vX.y+.12*sin(uT*2.+vX.x*30.)+.12)*(1.-s*.6);}
 if(uPat==2){vec3 q=vL*13.;vec3 i=floor(q);float m=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 c=i+vec3(x,y,z)+.5+(h3(i+vec3(x,y,z))-.5)*.5;vec3 k=normalize(c)*13.;if(abs(length(c)-13.)<.8)m=min(m,length(k-q));}float ring=smoothstep(.34,.27,m)*smoothstep(.12,.2,m);a=mix(a,a*1.9+.05,ring);a*=1.-.75*smoothstep(.17,.10,m);a*=.8+.4*fbm(vL*5.);}
 if(uPat==3){vec3 r=refract(-v,n,1./1.33),e=env(reflect(-v,n));float fr=.02+.98*pow(f,5.);vec3 in_=vC*(.55+.9*clamp(-r.z*.5+.5+dot(r,-L1)*.6,0.,1.))*uKey+vC*uKey*1.4*pow(clamp(dot(r,-L1),0.,1.),5.);vec3 h=normalize(L1+v);vec3 c=in_*(1.-fr)*.82+e*fr*1.2+uKey*3.5*pow(clamp(dot(n,h),0.,1.),420.);c*=1.-.35*smoothstep(.75,1.,f);o=vec4(fog(c,d),coc(d));return;}
 if(uPat==4){float s=fbm(vL*2.4+vec3(uT*.25,vX.x*20.,-uT*.2)),s2=fbm(vL*5.+s*2.-uT*.3);a=vC*(.65+.9*s2);em=vC*(.10+1.6*pow(s*s2*2.2,3.))+vC*vX.y*2.;}
 if(uPat==5){em=vC*(1.6+vX.y*3.)*(.65+.35*(1.-f));a=vC;}
 if(uPat==6){float h=fbm(vL*3.2+vX.x*9.);if(h<.40+.05*vX.z+.42*smoothstep(-.35,.45,dot(vL,vec3(.55,.45,.7))))discard;vec3 q=vL*40.;vec3 r=h3(floor(q));float s=smoothstep(.32,.18,length(fract(q)-.3-.4*r))*step(.35,r.x);a=mix(a*(.75+.6*h),vec3(.95,.72,.45),s*.8);}
 if(uPat==7){float r=length(vL.xz);a*=mix(.80,1.12,smoothstep(.2,.85,r));em=vC*vec3(1.,.25,.2)*f*f*.35;}
 if(uPat==8){em=vC*vX.y;a*=.86+.28*vn(vL*3.+vX.x*40.);}
 if(uPat==9){a*=.7+.6*smoothstep(.40,.66,fbm(vL*2.6+vec3(0.,uT*.10,vX.x)));em=vC*f*f*.10;}
 vec3 c=lit(a,n,v,uSS,g,uMt.y)+em;c=mix(c,c*(.35+.65*smoothstep(1.,.2,f)),uMt.z);float al=mix(uAl.x,uAl.y,pow(f,1.6))*uFade;c=fog(c,d);o=vec4(c,uAl.x>=1.&&uFade>=1.?coc(d):al*mix(1.,smoothstep(.12,.5,d/uD),uMt.w));}`;

/* ---------- strings: DNA, fibers, gluon ropes. Points live in a texture ---------- */
const VS_TUBE=VSH+G_CAM+`layout(location=0)in vec2 aV;uniform sampler2D uP,uQ;uniform int uOff;uniform mat4 uM;uniform float uFat,uClr;out vec3 vW,vN,vC;out vec2 vS;vec4 F(sampler2D s,int i){return texelFetch(s,ivec2(i&1023,i>>10),0);}
void main(){int i=uOff+gl_InstanceID,j=i+int(aV.y);vec4 A=F(uP,i),B=F(uP,i+1),P=aV.y<.5?A:B,Q=F(uQ,j);float on=A.w*B.w>0.?1.:0.;vec4 a=F(uP,max(j-1,0)),b=F(uP,j+1);if(a.w<=0.||j==0)a=P;if(b.w<=0.)b=P;vec3 t=normalize(b.xyz-a.xyz+1e-9),n=normalize(Q.xyz-t*dot(Q.xyz,t)),m=cross(t,n);float an=aV.x*6.28318;vec3 r=cos(an)*n+sin(an)*m;float cl=mix(1.,smoothstep(.30,.80,length((uM*vec4(P.xyz,1.)).xyz-uEye)/uD),uClr);vec3 p=P.xyz+r*P.w*uFat*on*cl;float c=Q.w;vC=vec3(mod(c,256.),mod(floor(c/256.),256.),floor(c/65536.))/255.;vC*=vC;vS=vec2(float(j),an);vN=mat3(uM)*r;vec4 W=uM*vec4(p,1.);vW=W.xyz;gl_Position=on>0.?uVP*W:vec4(2.,2.,2.,1.);}`;
const FS_TUBE=FSH+G_NOISE+G_CAM+`in vec3 vW,vN,vC;in vec2 vS;uniform vec4 uMt;uniform vec3 uSS,uHot;uniform int uPat;uniform vec4 uAl;out vec4 o;void main(){vec3 v=normalize(uEye-vW),n=normalize(vN),a=vC,em=vec3(0.);float d=length(uEye-vW),f=1.-clamp(dot(n,v),0.,1.);
 if(uPat==1){float s=fract(vS.x*.5);a*=.72+.42*smoothstep(.0,.5,abs(s-.5)*2.)*(.8+.4*vn(vW*30.));}
 if(uPat==2){float w=vn(vec3(vS.x*.55-uT*6.,vS.y*1.,uT*2.))*vn(vec3(vS.x*.2+uT*9.,3.,uT));em=mix(vC,uHot,(1.-f)*.5)*(1.+3.*w)*uAl.z;a=vec3(0.);}
 if(uPat==5){/* the string is a pile of tiny spools: bumps 0.011 thousandths of a millimeter across */float w=uAl.w;vec3 q=vW*72.+vec3(vn(vW*40.),vn(vW*40.+9.),vn(vW*40.+21.))*.8,i=floor(q);float m=9.,id=0.;vec3 t=vec3(0.);for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 c=i+vec3(x,y,z),k=h3(c),e=q-c-.2-.6*k;float g=dot(e,e);if(g<m){m=g;t=e;id=k.x;}}n=normalize(mix(n,normalize(n*.55+t*1.25),w*smoothstep(1.,.6,f)));a*=mix(1.,(1.2-.85*smoothstep(.10,.75,m))*(.78+.44*id),w);}
 if(uPat==3)a*=.8+.3*step(.5,fract(vS.x*.25+vS.y/6.283));
 if(uPat==4)em=a*uAl.z;
 vec3 c=lit(a,n,v,uSS,uMt.x,uMt.y)+em;c=fog(c,d);o=vec4(c,uAl.x>=1.?coc(d):mix(uAl.x,uAl.y,f));}`;

/* ---------- glowing dots: electrons, sparks, dust ---------- */
const VS_DOT=VSH+G_NOISE+G_CAM+`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform mat4 uM;uniform float uPx,uSz,uTw,uFr;uniform vec4 uCatch;uniform int uMode;uniform vec2 uLg;out vec3 vC;out float vA;void main(){vec3 p=a0.xyz;float s=a0.w,tw=1.;
 if(uMode==1){float k=uFr*(.6+.8*fract(s*7.31)),c=floor(k+s*17.);float g=fract(k+s*17.);vec3 r=h3(vec3(s*911.,c,3.))-.5;p+=r*a1.w*.55;tw=smoothstep(0.,.25,g)*smoothstep(1.,.55,g)*1.7;p=mix(p,uCatch.xyz,smoothstep(0.,1.,clamp(uCatch.w*1.6-.6*fract(s*3.7),0.,1.)));}
 if(uMode==2){float L=fract(s+uLg.x);p=normalize(p)*exp(mix(-1.6,4.4,L))*uD*.12;tw=smoothstep(0.,.12,L)*smoothstep(1.,.8,L)*(.5+.8*fract(s*91.));}
 if(uMode==3){p+=.02*uD*vec3(sin(uT*.31+s*50.),cos(uT*.27+s*70.),sin(uT*.21+s*90.));}
 if(uMode==4){float k=uT*(.5+1.2*fract(s*7.3)),c=floor(k+s*9.),g=fract(k+s*9.);vec3 r=h3(vec3(s*717.,c,5.))*2.-1.;p=normalize(r)*max(abs(r.x),max(abs(r.y),abs(r.z)))*a1.w;tw=smoothstep(0.,.15,g)*smoothstep(1.,.3,g);}
 vec4 W=uM*vec4(p,1.);gl_Position=uVP*W;float d=gl_Position.w;float sz=a1.w*uSz;if(uMode==2)sz=uSz*uD*.004*(.4+fract(s*13.));if(uMode==4||uMode==1)sz=uSz;float co=coc(d);float px=uPx*sz/d;float bl=co*uPx*.022;float P=max(1.3,px+bl);vA=tw*min(1.,px*px/(P*P))*uTw*exp(-max(0.,d-uD*uFog.y)*uFog.x)*smoothstep(.04,.25,d/uD);gl_PointSize=min(P*2.2,160.);vC=a1.rgb;}`;
const FS_DOT=FSH+`in vec3 vC;in float vA;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(vC*vA*exp(-r*3.2)*(1.-r),1.);}`;

/* ---------- the finish ---------- */
const FS_MIX=FSH+`in vec2 v;uniform sampler2D uA,uB;uniform vec4 uK;uniform vec2 uAsp;uniform vec3 uEdge;uniform float uHoleB;out vec4 o;void main(){vec4 a=texture(uA,v);float cov=uHoleB>.5?smoothstep(-.9,-.1,a.a):1.;a.a=max(a.a,0.);if(cov>0.&&cov<1.)a.rgb/=1.;vec4 b=texture(uB,v);b.a=max(b.a,0.);float r=length((v-.5)*uAsp);float m=uK.x*(1.-smoothstep(uK.y*(1.-uK.z),uK.y*(1.+uK.z),r));m=clamp(m,0.,1.);if(uHoleB>.5)m=max(m,1.-cov);o=mix(a,b,m);o.rgb+=uEdge*uK.w*exp(-pow((r-uK.y)/(uK.y*.10+.002),2.));}`;
const FS_DOWN=FSH+`in vec2 v;uniform sampler2D uS;uniform vec2 uPxl;uniform float uFirst;out vec4 o;void main(){vec4 c=vec4(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)-.5;vec4 s=texture(uS,v+d*uPxl);if(uFirst>.5)s.rgb=min(s.rgb,vec3(14.))*smoothstep(.55,2.2,max(s.r,max(s.g,s.b)));c+=s;}o=c*.25;}`;
const FS_HALF=FSH+`in vec2 v;uniform sampler2D uS;uniform vec2 uPxl;out vec4 o;void main(){vec3 c=vec3(0.);float w=0.,m=0.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)-.5;vec4 s=texture(uS,v+d*uPxl);float k=1./(1.+max(s.r,max(s.g,s.b)));c+=min(s.rgb,vec3(12.))*k;w+=k;m=max(m,s.a);}o=vec4(c/w,m);}`;
const FS_DOF=FSH+`in vec2 v;uniform sampler2D uS;uniform vec2 uPxl;uniform float uMax;uniform int uTaps;out vec4 o;void main(){vec4 c0=texture(uS,v);float w0=mix(1.6,.5,smoothstep(.0,.4,c0.a));vec3 c=c0.rgb*w0;float w=w0,m=c0.a*w0;float ja=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28;for(int i=1;i<uTaps;i++){float r=sqrt(float(i)/float(uTaps)),a=float(i)*2.39996+ja*.35;vec4 s=texture(uS,v+uPxl*uMax*r*vec2(cos(a),sin(a)));float k=smoothstep(r-.16,r+.06,s.a)*smoothstep(.03,.16,s.a+(c0.a<.05?.2:0.)*step(r,.12));c+=s.rgb*k;m+=s.a*k;w+=k;}o=vec4(c/w,m/w);}`;
const FS_UP=FSH+`in vec2 v;uniform sampler2D uS;uniform vec2 uPxl;uniform float uMul;out vec4 o;void main(){vec4 c=vec4(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(uS,v+vec2(x,y)*uPxl)*float((2-abs(x))*(2-abs(y)));o=c/16.*uMul;}`;
const FS_FIN=FSH+`in vec2 v;uniform sampler2D uS,uDf,uBl;uniform float uExp,uBloom,uT,uFlash,uVig;out vec4 o;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec4 s=texture(uS,v),d=texture(uDf,v);vec3 c=mix(s.rgb,d.rgb,smoothstep(.04,.22,max(s.a,d.a*.9)));c+=texture(uBl,v).rgb*uBloom;c*=uExp;vec2 q=v-.5;c*=1.-uVig*dot(q,q);c+=uFlash;c=aces(c);c=pow(c,vec3(1./2.2));float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)*.012,1.);}`;
