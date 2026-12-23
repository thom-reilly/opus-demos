'use strict';
// All pictures on this page are drawn by these programs. Units are millimetres, +x is the front of the engine, +z is up.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
#define PI 3.14159265
`;
// one draw call per mesh, one instance per copy of the part
const VS = HEAD + `
layout(location=0) in vec4 aP; layout(location=2) in vec4 aN; // aP.w = which material
layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2; layout(location=6) in vec4 iE; layout(location=7) in vec4 iS;
uniform mat4 uVP; uniform vec3 uLo, uS;
invariant gl_Position; out vec3 vO, vW, vN; centroid out vec3 vR; flat out uint vM; flat out vec4 vS; flat out vec3 vE;
void main(){ vO=uLo+aP.xyz*uS; vec4 p=vec4(vO.xy,vO.z*iE.w,1.); vR=vec3(dot(i0,p),dot(i1,p),dot(i2,p)); vE=iE.xyz; vW=vR+iE.xyz; vec3 n=normalize(aN.xyz); vN=vec3(dot(i0.xyz,n),dot(i1.xyz,n),dot(i2.xyz,n)); vM=uint(aP.w*65535.+.5); vS=iS; gl_Position=uVP*vec4(vW,1.); }`;
// section plane: castings are sliced where they stood when assembled, so a cut part stays cut while it floats away
const CLIP = `
in vec3 vO, vW, vN; centroid in vec3 vR; flat in uint vM; flat in vec4 vS; flat in vec3 vE;
uniform vec3 uEye; uniform vec4 uCut; uniform float uCutOn;
bool gone(){ return uCutOn>.5 && vS.z<.5 && dot(vR,uCut.xyz)>uCut.w; }
bool capped(out vec3 P){ P=vW; if(uCutOn<.5||vS.z>.5||gl_FrontFacing) return false; vec3 e=uEye-vE, d=vR-e; float a=dot(d,uCut.xyz); if(abs(a)<1e-6) return false; float t=(uCut.w-dot(e,uCut.xyz))/a; if(t<0.) return false; P=e+d*t+vE; return true; }
`;
const FS_SHADOW = HEAD + CLIP + `void main(){ if(gone()) discard; }`;
// small first pass: normal and distance for contact shading, outlines and smoke
const FS_PRE = HEAD + CLIP + `out vec4 o; uniform vec3 uFwd;
void main(){ if(gone()) discard; vec3 P; vec3 n=normalize(vN); if(capped(P)) n=uCut.xyz; else if(!gl_FrontFacing) n=-n; o=vec4(n.xy, (n.z<0.?-1.:1.)*(1.+floor(vS.y+.5)), dot(P-uEye,uFwd)); }`;
const FS_PICK = HEAD + CLIP + `out vec4 o; void main(){ if(gone()) discard; float i=vS.x; o=vec4(mod(i,256.)/255.,floor(i/256.)/255.,1.,1.); }`;
const NOISE = `
uint hu(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; }
float h3(ivec3 p){ return float(hu(uint(p.x)*0x8da6b343u^uint(p.y)*0xd8163841u^uint(p.z)*0xcb1ab31fu)>>8)/16777216.; }
float n3(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p); f=f*f*(3.-2.*f); float a=mix(mix(mix(h3(i),h3(i+ivec3(1,0,0)),f.x),mix(h3(i+ivec3(0,1,0)),h3(i+ivec3(1,1,0)),f.x),f.y),mix(mix(h3(i+ivec3(0,0,1)),h3(i+ivec3(1,0,1)),f.x),mix(h3(i+ivec3(0,1,1)),h3(i+ivec3(1,1,1)),f.x),f.y),f.z); return a; }
`;
const LIGHT = `
uniform vec4 uLc[5], uLu[5], uLv[5]; uniform vec3 uLe[5];
// softboxes are real rectangles in the room; rough metal sees them blurred
vec3 boxes(vec3 P, vec3 d, float ro, float sh){ vec3 L=vec3(0); for(int i=0;i<5;i++){ vec3 u=uLu[i].xyz, v=uLv[i].xyz, n=cross(u,v); float dn=dot(d,n); if(abs(dn)<1e-5) continue; vec3 c=uLc[i].xyz-P; float t=dot(c,n)/dn; if(t<=0.) continue; vec3 q=d*t-c; float hu=uLu[i].w, hv=uLv[i].w; float a=abs(dot(q,u))/hu, b=abs(dot(q,v))/hv; float wa=.12+ro*t*1.5/hu, wb=.12+ro*t*1.5/hv; float e=smoothstep(1.+wa,max(1.-wa,0.),a)*smoothstep(1.+wb,max(1.-wb,0.),b); e/=(max(wa,.6)*.6+.64)*(max(wb,.6)*.6+.64); L+=uLe[i]*e*(i==0?sh:1.); } return L; }
vec3 irr(vec3 P, vec3 N, float sh){ vec3 L=vec3(0); for(int i=0;i<5;i++){ vec3 c=uLc[i].xyz-P; float d2=dot(c,c); c/=sqrt(d2); vec3 n=normalize(cross(uLu[i].xyz,uLv[i].xyz)); float A=4.*uLu[i].w*uLv[i].w; float w=max(0.,dot(N,c)*.85+.15)*abs(dot(n,c)); L+=uLe[i]*A*w/(d2+A*.3)*(i==0?sh:1.); } return L/PI; }
vec3 room(vec3 d){ float h=d.z; vec3 up=mix(vec3(.21,.215,.225),vec3(.10,.105,.115),smoothstep(0.,1.,h)); vec3 dn=mix(vec3(.13,.125,.12),vec3(.055,.052,.05),smoothstep(0.,-.8,h)); return mix(dn,up,smoothstep(-.12,.12,h)); }
`;
const FS = HEAD + CLIP + NOISE + LIGHT + `
out vec4 o; uniform mat4 uSM; uniform sampler2DShadow uSh; uniform sampler2D uAO; uniform vec2 uRes; uniform vec4 uFl[8]; uniform vec3 uFc[8]; uniform float uGhost, uT; uniform float uBelt, uAl;
const vec2 PD[12]=vec2[12](vec2(-.326,-.406),vec2(-.84,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.48),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float shadow(vec3 P, vec3 N){ vec4 q=uSM*vec4(P+N*1.6,1.); vec3 s=q.xyz*.5+.5; if(any(lessThan(s,vec3(0)))||any(greaterThan(s,vec3(1)))) return 1.; float a=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); float r=0.; for(int i=0;i<12;i++) r+=texture(uSh,vec3(s.xy+R*PD[i]*.0042,s.z-.0009)); return r/12.; }
float px; float fade(float f){ return 1.-smoothstep(.22,.8,f*px); }
vec3 bump(vec3 p, float f, float amp){ float k=fade(f); if(k<=0.) return vec3(0); float e=.35/f, a=n3(p*f); return -vec3(n3((p+vec3(e,0,0))*f)-a,n3((p+vec3(0,e,0))*f)-a,n3((p+vec3(0,0,e))*f)-a)*amp*k/.35; }
// fine arcs left by the cutting tool
vec3 turned(vec3 p){ float r=length(p.xy); if(r<1.) return vec3(0); float k=fade(1.6); float a=n3(vec3(r*3.1,3.5,1.5)), b=n3(vec3(r*3.1+.35,3.5,1.5)); return vec3(p.xy/r,0.)*(a-b)*.34*k; }
void main(){
  if(gone()) discard;
  vec3 P; bool cap=capped(P); vec3 nO; vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; if(cap) N=uCut.xyz;
  vec3 V=normalize(uEye-P); px=max(length(dFdx(vO)),length(dFdy(vO)))*.8+1e-5; vec3 q=cap?P-vE:vO;
  uint m=vM; vec3 dif=vec3(0), F0=vec3(.04), dn=vec3(0); float ro=.3, coat=0.; float sm=n3(q*.035)*.6+n3(q*.11)*.4;
  if(m==0u){ dif=vec3(.085,.081,.077)*(.75+.5*sm); F0=vec3(.10); ro=.42; dn=bump(q,1.1,.20)+bump(q,.3,.07); }             // raw cast iron
  else if(m==1u){ F0=vec3(.56,.55,.535); ro=.20+.06*sm; dn=bump(q,1.9,.014)+turned(q)*.6; }                        // machined
  else if(m==2u){ F0=vec3(.50,.495,.49); ro=.26+.10*sm; dn=bump(q,.6,.016); }                                       // forged steel
  else if(m==3u){ F0=vec3(.10,.10,.105); dif=vec3(.012); ro=.30+.08*sm; dn=bump(q,1.2,.05); }                      // black oxide
  else if(m==4u){ F0=vec3(.80,.81,.83); ro=.035; }                                                              // chrome
  else if(m==5u){ F0=vec3(.42,.42,.425); dif=vec3(.13,.13,.132); ro=.40+.08*sm; dn=bump(q,1.4,.085)+bump(q,.25,.025); }   // cast aluminium
  else if(m==6u){ F0=vec3(.68,.68,.69)*(.82+.36*sm); ro=.23+.05*sm; dn=bump(q,1.7,.03)+turned(q); }                                       // machined aluminium
  else if(m==7u){ dif=vec3(.42,.052,.012)*(.9+.2*sm); ro=.13+.08*sm; dn=bump(q,.55,.075)+bump(q,.16,.05); coat=1.; }     // engine paint on a cast surface
  else if(m==8u){ dif=vec3(.013,.013,.014); ro=.24+.06*sm; dn=bump(q,.7,.05); coat=1.; }                             // black paint
  else if(m==9u){ F0=vec3(.90,.70,.36); ro=.17+.1*sm; }                                                        // brass
  else if(m==10u){ F0=vec3(.95,.58,.40); ro=.18+.1*sm; }                                                       // copper
  else if(m==11u){ F0=vec3(.66,.46,.27); ro=.30; }                                                             // bronze
  else if(m==12u){ dif=vec3(.013); ro=.48; dn=bump(q,1.,.05); }                                                   // rubber
  else if(m==13u){ dif=vec3(.055,.022,.012); ro=.20; }                                                          // bakelite
  else if(m==14u){ dif=vec3(.009); ro=.25; }
  else if(m==15u){ dif=vec3(.76,.75,.71); ro=.09; coat=1.; }                                                    // porcelain
  else if(m==16u){ dif=vec3(.10,.075,.055); ro=.6; dn=bump(q,1.2,.12); }                                           // gasket
  else if(m==17u){ F0=vec3(.55,.55,.53); ro=.33; }                                                             // bearing metal
  else if(m==18u){ F0=vec3(.66,.655,.65); ro=.065+.03*sm; }                                                     // ground
  else if(m==19u){ F0=vec3(.40,.42,.45); ro=.16; }                                                             // spring steel
  else if(m==20u){ dif=vec3(.45,.02,.015); ro=.25; }
  else if(m==21u){ dif=vec3(.72,.46,.04); ro=.3; }
  else if(m==22u){ F0=vec3(.72,.60,.34)*(.85+.3*sm); ro=.22; }                                                  // yellow zinc
  else if(m==23u){ F0=vec3(.80,.36,.17); dif=vec3(.10,.03,.01); ro=.22; coat=1.; }                                 // enamelled copper
  else if(m==24u){ dif=vec3(.68,.52,.26); ro=.75; dn=bump(q,1.4,.1); }                                             // paper
  else if(m==25u){ dif=vec3(.05); ro=.03; }
  else if(m==26u){ dif=vec3(.72,.71,.69); ro=.3; }
  else if(m==27u){ F0=vec3(.12,.16,.30); ro=.2; }
  else if(m==28u){ dif=vec3(.13,.33,.52); ro=.38; dn=bump(q,.4,.05); }                                             // painted passages, as in a museum cutaway
  else if(m==29u){ dif=vec3(.72,.47,.05); ro=.38; }
  else if(m==30u){ dif=vec3(.36,.48,.42); ro=.38; dn=bump(q,.4,.05); }
  else if(m==31u){ dif=vec3(.20,.085,.045); ro=.45; dn=bump(q,.5,.10); }
  else if(m==32u){ float a=n3(P*.006)*.6+n3(P*.021)*.4; dif=vec3(.024,.0235,.0235)*(.65+.7*a); ro=.16+.22*a; F0=vec3(.045); dn=vec3(n3(P*.03)-.5,n3(P*.03+7.)-.5,0.)*.012; }  // studio floor
  if(cap){ bool al=uAl>.5; bool sw=(m==12u||m==14u||m==13u||m==16u||m==24u||m==15u); if(!sw){ vec3 c=al?vec3(.60,.60,.585):vec3(.66,.045,.030); if(m==9u||m==10u||m==11u||m==23u) c=F0; dif=c; F0=vec3(.04); ro=.27; coat=1.; dn=bump(q,.12,.02); } }
  if(vS.w>0.){ // hot metal
    float h=vS.w; dif*=1.-.5*h; }
  vec3 n=normalize(N+dn); if(dot(n,V)<.02) n=normalize(n+V*(.03-dot(n,V)));
  // curvature inside one pixel widens the highlight, so thin edges do not sparkle
  float cur=min(length(fwidth(vN))*.5,.4); if(cap) cur=0.; ro=sqrt(ro*ro+cur*cur*.22);
  float ao=1.; { vec2 u=gl_FragCoord.xy/uRes; ao=texture(uAO,u).r; } if(uGhost>.5) ao=1.;
  float nv=max(dot(n,V),.02), sh=shadow(P,N); vec3 R=reflect(-V,n); if(dot(R,N)<0.) R=normalize(R-N*dot(R,N)*1.6);
  float so=clamp(pow(nv+ao,2.)-1.+ao,0.,1.); vec3 spec=boxes(P,R,ro,mix(sh,1.,.25))*mix(so,1.,.12)+room(R)*(.35+.65*ao)*1.3;
  // a second, wider lobe gives metal its soft falloff
  if(F0.r>.09) spec=mix(spec,boxes(P,normalize(R+n*.35),ro+.28,mix(sh,1.,.25))*so+room(n)*ao,.32);
  vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);
  vec3 E=irr(P,n,sh)*ao+room(n)*1.5*ao+vec3(.20,.196,.19)*max(dot(n,V),0.)*(.3+.7*ao);
  vec3 C=dif*E+spec*F; if(coat>0.) C+=vec3(0);
  C+=F0*step(.09,F0.r)*vec3(.30)*pow(nv,2.)*(.25+.75*ao); // the viewer's own lamp fills deep corners
  for(int i=0;i<8;i++){ float I=uFl[i].w; if(I<=.001) continue; vec3 l=uFl[i].xyz-P; float d2=dot(l,l); if(d2>90000.) continue; l/=sqrt(d2); float w=max(dot(n,l),0.)*.9+.1; vec3 H=normalize(l+V); C+=uFc[i]*I*(dif*w+F0*(.12*w+.5*pow(max(dot(n,H),0.),16.)))*900./(d2+500.); }
  if(vS.w>0.){ float h=vS.w; C+=vec3(1.9,.34,.045)*h*h*h*1.3+vec3(.5,.02,0.)*h*h*.4; }
  if(vS.y>1.5) C+=(vec3(.95,.34,.10)*(.05+.55*pow(1.-nv,2.5)));
  if(uGhost>.5){ float r=pow(1.-nv,2.2); o=vec4(vec3(.42,.47,.52)*(.014+.40*r)+spec*F*.012,1.); return; }
  if(m==32u){ float r=length(P.xy); C*=1.-smoothstep(500.,1700.,r); C+=vec3(.0065,.0062,.006)*smoothstep(400.,1700.,r); }
  o=vec4(min(C,vec3(4.)),1.); }`;
const VSQ = HEAD + `out vec2 u; void main(){ u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; gl_Position=vec4(u*2.-1.,0,1); }`;
const FS_AO = HEAD + `in vec2 u; out vec4 o; uniform sampler2D uG; uniform vec4 uK; uniform mat4 uV; // uK: tan half-fov x, y, radius mm, height px
vec3 vp(vec2 q,float d){ return vec3((q*2.-1.)*uK.xy*d,-d); }
void main(){ vec4 g=texture(uG,u); if(g.w<=0.){ o=vec4(1); return; } vec3 n=vec3(g.xy,0); n.z=sign(g.z)*sqrt(max(0.,1.-dot(n.xy,n.xy))); n=mat3(uV)*n; vec3 P=vp(u,g.w); float a0=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float s=0.;
  for(int k=0;k<2;k++){ float R=k==0?uK.z:uK.z*.26; float rp=min(R/(g.w*uK.y*2.),.18); float c=0.; for(int i=0;i<9;i++){ float t=(float(i)+.5)/9.; float a=a0+float(i)*2.39996+float(k); vec2 q=u+vec2(cos(a)*uK.y/uK.x,sin(a))*rp*t; float d=texture(uG,q).w; if(d<=0.) continue; vec3 v=vp(q,d)-P; float vv=dot(v,v),vn=dot(v,n); float f=max(0.,1.-vv/(R*R)); c+=f*max(0.,(vn-.02*R)/sqrt(vv+1e-3)); } s+=c/9.*(k==0?2.3:1.5); }
  o=vec4(clamp(1.-s,0.,1.),g.w,0,1); }`;
const FS_AOB = HEAD + `in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uD; void main(){ vec4 c=texture(uT,u); float s=c.r,w=1.; for(int i=-3;i<=3;i++){ if(i==0)continue; vec4 q=texture(uT,u+uD*float(i)); float k=exp(-float(i*i)/7.)*step(abs(q.g-c.g),c.g*.012); s+=q.r*k; w+=k; } o=vec4(s/w,c.g,0,1); }`;
const FS_BLUR = HEAD + `in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uD; uniform float uC; void main(){ vec3 s=vec3(0); float w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/14.); vec3 c=texture(uT,u+uD*float(i)).rgb; if(uC>0.){ c=min(c,vec3(14.)); c*=smoothstep(.9,3.,max(c.r,max(c.g,c.b))); } s+=c*g; w+=g; } o=vec4(s/w,1); }`;
const FS_OUT = HEAD + `in vec2 u; out vec4 o; uniform sampler2D uT,uB,uB2,uG; uniform float uE,uTm; uniform vec2 uP;
vec3 tm(vec3 x){ x*=uE; mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081); return clamp(b*x,0.,1.); }
float st(vec2 q){ return step(2.5,abs(texture(uG,q).z)); }
void main(){ vec3 c=texture(uT,u).rgb+texture(uB,u).rgb*.13+texture(uB2,u).rgb*.13; vec2 q=u-.5; c*=1.-.6*dot(q,q); c=tm(c); c=pow(c,vec3(1./2.2));
  float s0=st(u),e=0.; for(int i=0;i<8;i++){ float a=float(i)*.7854; e=max(e,abs(st(u+vec2(cos(a),sin(a))*uP)-s0)); } c=mix(c,vec3(1.,.52,.24),e*.9);
  float g=fract(sin(dot(gl_FragCoord.xy+uTm,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(c+g*.010,1); }`;
// burning gas: the flame starts at the plug and eats its way across the chamber
const VS_GAS = HEAD + `uniform mat4 uVP; uniform vec3 uO,uA,uB2,uC2; uniform vec4 uD; out vec3 w; void main(){ int f=gl_VertexID/6,k=gl_VertexID%6; vec2 q=vec2((k==1||k==2||k==4)?1.:-1.,(k==2||k==4||k==5)?1.:-1.); if(f==0||f==3||f==4) q.x=-q.x; vec3 p; if(f<2) p=vec3(q,f==0?-1.:1.); else if(f<4) p=vec3(q.x,f==2?-1.:1.,q.y); else p=vec3(f==4?-1.:1.,q); float h=mix(uD.x,uD.y,p.z*.5+.5); w=uO+uB2*p.x*uD.z+uC2*p.y*uD.z+uA*h; gl_Position=uVP*vec4(w,1.); }`;
const FS_GAS = HEAD + NOISE + `in vec3 w; out vec4 o; uniform vec3 uEye,uFwd,uO,uA,uB2,uC2,uPl; uniform vec4 uD,uG4,uCut; uniform float uCutOn,uT; uniform sampler2D uG; uniform vec2 uRes; uniform vec3 uOff;
// uD: crown height, roof height, radius | uG4: flame radius mm, burnt share, temperature K, smoke
vec3 hot(float T){ float t=clamp((T-900.)/1700.,0.,1.); return mix(vec3(.9,.10,.01),mix(vec3(1.,.42,.08),vec3(1.,.80,.48),smoothstep(.45,1.,t)),smoothstep(0.,.5,t))*t*t; }
void main(){ vec3 e=uEye-uO, d=normalize(w-uEye); vec3 E=vec3(dot(e,uB2),dot(e,uC2),dot(e,uA)), Q=vec3(dot(d,uB2),dot(d,uC2),dot(d,uA)); float R=uD.z;
  float a=dot(Q.xy,Q.xy),b=dot(E.xy,Q.xy),c=dot(E.xy,E.xy)-R*R; float D=b*b-a*c; if(D<0.) discard; D=sqrt(D); float t0=(-b-D)/max(a,1e-6),t1=(-b+D)/max(a,1e-6);
  float z0=(uD.x-E.z)/Q.z,z1=(uD.y-E.z)/Q.z; t0=max(max(t0,min(z0,z1)),0.); t1=min(t1,max(z0,z1));
  if(uCutOn>.5){ float dn=dot(d,uCut.xyz), h=uCut.w-dot(uEye-uOff,uCut.xyz); float tc=h/dn; if(dn>0.) t1=min(t1,tc); else t0=max(t0,tc); }
  float zs=texture(uG,gl_FragCoord.xy/uRes).w; if(zs>0.) t1=min(t1,zs/dot(d,uFwd)); if(t1<=t0) discard;
  const int K=22; float ds=(t1-t0)/float(K); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 L=vec3(0); float A=1.;
  for(int i=0;i<K;i++){ vec3 p=uEye+d*(t0+(float(i)+j)*ds); vec3 l=p-uO; vec3 q=vec3(dot(l,uB2),dot(l,uC2),dot(l,uA)); float n=n3(q*.09+vec3(0,0,uT))*.6+n3(q*.23+vec3(uT*1.7,0,0))*.4; float r=length(p-uPl); float fr=uG4.x*(.80+.42*n); float in_=smoothstep(fr+1.5,fr-1.5,r);
    float edge=exp(-pow((r-fr)/3.2,2.)); vec3 em=vec3(0); float ab=0.;
    if(uG4.x>0.){ em+=hot(uG4.z)*in_*(.35+1.3*n*n)*.055*uG4.y; em+=vec3(.10,.30,1.)*edge*.060*(1.-uG4.y*.55)+vec3(1.,.55,.2)*edge*.03; }
    if(uD.w>0.) em+=vec3(.55,.70,1.)*uD.w*exp(-r*r/5.)*2.5;
    float sm=uG4.w*(.35+.65*n); ab+=sm*.012; em+=vec3(.16,.13,.115)*sm*.010+hot(uG4.z)*.02*sm;
    L+=A*em*ds; A*=exp(-ab*ds); }
  o=vec4(L*1.5,1.-A); }`;
// fluids: beads that ride along the real passages
const VS_FLOW = HEAD + `layout(location=0) in vec4 aA; uniform mat4 uVP; uniform sampler2D uPt; uniform sampler2D uSt; uniform vec2 uPx; uniform vec3 uEye; uniform float uPhi; out vec3 c; out float a; out vec2 pq; flat out float kd;
vec3 at(float s,int r){ float n=float(textureSize(uPt,0).x-1); float x=clamp(s,0.,1.)*n; int i=min(int(x),int(n)-1); return mix(texelFetch(uPt,ivec2(i,r),0).xyz,texelFetch(uPt,ivec2(i+1,r),0).xyz,x-float(i)); }
void main(){ int r=int(aA.x); vec4 S=texelFetch(uSt,ivec2(0,r),0), K=texelFetch(uSt,ivec2(1,r),0); float s=fract(aA.y+S.x); vec3 p=at(s,r)+(aA.z-.5)*vec3(0,0,0); float ph=aA.z*6.283; vec3 T=normalize(at(s+.01,r)-at(s-.01,r)+1e-5); vec3 U=normalize(cross(T,vec3(.31,.22,.92))),W=cross(T,U); float rr=K.w*sqrt(aA.w)*.8; p+=(U*cos(ph)+W*sin(ph))*rr; if(S.w>1.5){ float k=cos(uPhi), n=sin(uPhi); p.yz=vec2(k*p.y+n*p.z,k*p.z-n*p.y); }
  vec4 q=uVP*vec4(p,1.); int k=gl_VertexID; vec2 v=vec2(k&1,k>>1)*2.-1.; pq=v; float sz=S.z; q.xy+=v*uPx*sz; gl_Position=q; c=K.xyz; a=S.y*smoothstep(0.,.04,s)*smoothstep(1.,.96,s); kd=S.w==1.?1.:0.; if(a<.01) gl_Position=vec4(2,2,2,1); }`;
const FS_FLOW = HEAD + `in vec3 c; in float a; in vec2 pq; flat in float kd; out vec4 o; void main(){ float r=dot(pq,pq); if(r>1.) discard; if(kd>.5){ float g=pow(1.-r,1.5)*a; o=vec4(c*g*1.4,g*.25); return; } vec3 n=vec3(pq,sqrt(1.-r)); float l=.35+.75*max(0.,dot(n,normalize(vec3(-.4,.6,.7)))); float s=pow(max(0.,dot(n,normalize(vec3(-.3,.5,.9)))),30.); float e=smoothstep(1.,.75,r)*a; o=vec4((c*l+s*.8)*e,e); }`;
