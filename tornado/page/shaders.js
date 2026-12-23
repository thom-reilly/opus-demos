// All GLSL. The wind function matches sim.cpp so grass and dust move with the same air as the debris.
window.SH = (() => {
const head = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DShadow;
uniform mat4 uVP;uniform vec3 uEye,uSun;uniform float uT;uniform vec4 uTw;uniform vec4 uTop;uniform float uFlash;
const vec3 SUNC=vec3(1.,.76,.50)*2.75;const float PI=3.14159265;
float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
vec2 axis(float y){float k=clamp(y/150.,0.,1.);k*=k;float w=clamp(y/60.,0.,1.);return mix(uTw.xy,uTop.xy,k)+w*vec2(sin(y*.035+uT*.55),cos(y*.028+uT*.43))*vec2(2.6,2.2);}
vec3 wind(vec3 x){float y=max(x.y,0.);vec2 d=x.xz-axis(0.);float rr=length(d)+1e-3,r=rr/uTw.z,g=2.*r/(1.+r*r),e=exp(-y/8.);d/=rr;float V=uTw.w,vt=V*g,vr=-.45*V*g*e,s=1./(1.+r*r);return vec3(d.x*vr+d.y*vt,V*.45*4.*s*s*8.*(1.-e)/uTw.z,d.y*vr-d.x*vt);}
// the sky: a supercell overhead, open country light behind the camera
vec3 skyBase(vec3 d){float s=dot(normalize(vec2(d.x,d.z)+1e-5),normalize(uSun.xz)),open=smoothstep(-.35,.9,s),y=max(d.y,0.);
  vec3 storm=mix(vec3(.25,.30,.285),vec3(.028,.038,.052),smoothstep(-.02,.42,y));storm=mix(storm,vec3(.070,.092,.105),smoothstep(.05,.16,y)*(1.-smoothstep(.16,.5,y))*.8);
  vec3 clr=mix(vec3(1.5,.98,.52),vec3(.22,.33,.46),smoothstep(0.,.5,y));clr+=vec3(2.6,1.5,.7)*pow(max(dot(d,uSun),0.),24.);
  return mix(storm,clr,open*(1.-smoothstep(.12,.5,y)*.75));}
vec3 sky(vec3 d,vec3 o){vec3 c=skyBase(d);
  // tree line and far barns on the horizon
  if(d.y>.004){float H=150.,t=(H-o.y)/d.y;vec2 p=o.xz+d.xz*t;vec2 q=p-uTop.xy;float r=length(q);float a=uT*.06*exp(-r/420.)*6.+1.6*exp(-r/260.);mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 w=m*q;
    float f=fbm(w*.0062+vec2(uT*.004,0.)),g=fbm(w*.021+f*2.2);float band=.5+.5*sin(r*.028-f*7.+atan(q.y,q.x)*2.+uT*.1);
    float n=f*.62+g*.38;float wall=exp(-pow(r/150.,2.));float far=exp(-t/1500.);
    vec3 dark=vec3(.016,.022,.031),lit=vec3(.115,.140,.152);vec3 cc=mix(dark,lit,smoothstep(.32,.72,n+band*.08-wall*.22));
    float rim=smoothstep(.45,.8,g)*smoothstep(-.6,.8,dot(normalize(q+.01),normalize(uSun.xz)));cc+=vec3(.26,.165,.09)*rim*(.35+wall*.5);
    cc+=vec3(.55,.62,.8)*uFlash*smoothstep(.35,.8,g)*exp(-r/500.);c=mix(c,cc,far*smoothstep(.004,.07,d.y));}
  float az=atan(d.x,-d.z);float tl=.008+.007*fbm(vec2(az*34.,3.))+.004*h2(vec2(floor(az*420.),1.));if(d.y<tl){vec3 f=skyBase(vec3(d.x,.0,d.z));c=mix(vec3(.05,.062,.058),f,.42);}
  return c;}
vec3 fog(vec3 c,vec3 p){vec3 d=p-uEye;float l=length(d);return mix(c,skyBase(normalize(vec3(d.x,abs(d.y)*.2,d.z)))*.85,1.-exp(-l/620.));}
`;
const shadow = `uniform sampler2DShadow uSh;uniform mat4 uSVP;
float funnelShade(vec3 p){float s=0.;for(int i=0;i<5;i++){float h=10.+float(i)*20.;float t=(h-p.y)/uSun.y;vec2 q=p.xz+uSun.xz*t;float r=length(q-axis(h)),w=uTw.z*(.4+h*.012);s+=(1.-smoothstep(w*.6,w*1.7,r))*.42;}return 1.-min(s,.72);}
float shade(vec3 p,vec3 n){vec4 q=uSVP*vec4(p+n*.06,1.);vec3 s=q.xyz*.5+.5;float v=1.;if(all(greaterThan(s.xy,vec2(.002)))&&all(lessThan(s.xy,vec2(.998)))&&s.z<1.){v=0.;float o=1./2048.;s.z-=.0011;for(int i=0;i<4;i++)v+=texture(uSh,vec3(s.xy+vec2(i&1,i>>1)*o*1.5-o*.75,s.z));v*=.25;}return v*funnelShade(p);}
vec3 ambient(vec3 n){return mix(vec3(.17,.135,.085),mix(vec3(.24,.29,.35),vec3(.62,.50,.38),smoothstep(-.4,1.,dot(n,normalize(vec3(uSun.x,.1,uSun.z))))),n.y*.5+.5)*1.15+vec3(.5,.6,.8)*uFlash*.35*max(n.y+.4,0.);}
`;
const dmg = `uniform sampler2D uDm;vec4 dm(vec2 p){vec2 u=(p+vec2(88.,96.))/176.;return (u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec4(0.,0.,.5,.5):texture(uDm,u);}
float yard(vec2 p){vec2 q=abs(p-vec2(.5,-4.))-vec2(33.5,18.);float d=length(max(q,0.))+min(max(q.x,q.y),0.);return 1.-smoothstep(-.3,.6,d+(vn(p*.35)-.5)*1.6);}
float roadD(vec2 p){return abs(p.y-25.6);}
float drive(vec2 p){float c=p.y>6.?1.0+sin(p.y*.2)*1.2:mix(1.0+1.1,4.8,smoothstep(6.,1.,p.y));float a=abs(p.x-c)-1.7;if(p.y<-.5)a=max(a,-p.y-.5+0.);vec2 q=p-vec2(-5.,3.);float b=length(q*vec2(.42,1.))-4.2;return min(p.y<-1.5||p.y>26.?9.:a,b);}
`;
const piece_vs = head + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aC;layout(location=3)in vec3 iP;layout(location=4)in vec4 iQ;layout(location=5)in vec3 iH;layout(location=6)in vec4 iM;
uniform mat4 uSVP2;uniform int uPass;out vec3 vP,vN,vL,vLN;flat out vec4 vM;flat out vec3 vH;out float vC;
vec3 rt(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
void main(){vec3 l=aP*iH;vec3 n=normalize(aN/iH);if(iM.x==11.)n=aN;vec3 p=iP+rt(iQ,l);if(iM.x==11.){vec3 w=wind(p);float k=min(length(w)*.012,.5);p+=vec3(sin(uT*13.+p.x*5.+p.y*3.),sin(uT*11.+p.z*6.),cos(uT*12.+p.y*4.))*.10*k;}vP=p;vN=rt(iQ,n);vL=l;vLN=n;vM=iM;vH=iH;vC=aC;if(iM.w<0.)p=vec3(0.,-50.,0.);gl_Position=(uPass==1?uSVP2:uVP)*vec4(p,1.);}`;
const depth_fs = `#version 300 es
precision highp float;void main(){}`;
const piece_fs = head + shadow + `in vec3 vP,vN,vL,vLN;flat in vec4 vM;flat in vec3 vH;in float vC;out vec4 o;
vec3 pal(float t){return t<.1?vec3(.40,.045,.03):t<.4?vec3(.055,.20,.07):t<.7?vec3(.16,.25,.32):t<.9?vec3(.40,.30,.12):vec3(.72,.70,.65);}
void main(){int m=int(vM.x+.5);float sd=vM.y,tn=vM.z;vec3 L=vL,n=normalize(vN),b=n;vec3 c=vec3(.5);float sp=.04,gl=12.,tr=0.;int k=int(vC+.5);
  vec3 an=abs(vLN);vec2 uv=an.z>.6?L.xy:an.x>.6?L.zy:L.xz;float g=fbm(uv*7.+sd*40.);float ao=1.;
  if(m==0){c=vec3(.40,.385,.36)*(.75+.4*g);if(tn>.15&&tn<.25)c*=.9;}
  else if(m==1){float y=fract((L.y+vH.y)/.15);c=vec3(.80,.785,.74)*(.86+.18*vn(vec2(L.x*1.5+sd*30.,floor((L.y+vH.y)/.15)*7.)));c*=mix(.52,1.,smoothstep(0.,.13,y));c*=.93+.1*g;if(vLN.z<-.5||vH.y>.5&&vLN.z<0.)c=vec3(.42,.30,.19)*(.7+.5*g);}
  else if(m==2){vec2 q=an.z>.6?L.xy:L.xz;q.y+=vH.y*(an.z>.6?1.:0.);float r=floor(q.y/.155);float x=q.x+mod(r,2.)*.15+sd;vec2 f=vec2(fract(x/.3),fract(q.y/.155));c=mix(vec3(.115,.105,.10),vec3(.21,.175,.15),h2(vec2(floor(x/.3),r+sd*91.)));c*=.72+.5*vn(q*60.);c*=mix(.42,1.,smoothstep(0.,.18,1.-f.y))*mix(.5,1.,smoothstep(0.,.05,f.x));if(vLN.z<-.5&&an.z>.6)c=vec3(.05);}
  else if(m==3){c=mix(vec3(.52,.36,.20),vec3(.62,.46,.28),fbm(vec2(uv.x*2.+sd*9.,uv.y*18.)));c*=.8+.25*g;}
  else if(m==4){c=vC>.5?mix(vec3(.50,.36,.21),vec3(.60,.45,.27),fbm(uv*vec2(3.,14.)+sd*9.)):vec3(.66,.49,.29)*(.8+.3*vn(uv*vec2(30.,2.)));if(vC>.5&&vLN.z<0.)c*=.78;}
  else if(m==5){c=mix(vec3(.36,.25,.15),vec3(.52,.38,.23),fbm(vec2(uv.x*22.,uv.y*2.)+sd*20.));c*=.85+.3*tn;}
  else if(m==6){c=vec3(.40,.052,.032);if(vC>.5)c=vec3(.74,.71,.65);float w=fbm(vec2(uv.x*26.+sd*50.,uv.y*1.3+sd*9.));c=mix(c,vec3(.24,.19,.15),smoothstep(.50,.86,w+.10*sd)*(vC>.5?.3:.62));c*=.80+.30*sd;c*=.88+.2*g;if(vLN.z<-.5)c=vec3(.33,.24,.16)*(.7+.5*w);if(vC<.5&&vH.x>.5&&vH.y>1.)c*=mix(.55,1.,smoothstep(0.,.06,abs(fract((L.x+vH.x)/.2)-.5)*2.));}
  else if(m==7){c=vec3(.76,.74,.68)*(.82+.22*g);float w=fbm(vec2(uv.x*20.,uv.y*5.)+sd*50.);c=mix(c,vec3(.36,.30,.24),smoothstep(.62,.85,w)*.6);if(vC>.5)c=vec3(.74,.71,.65);}
  else if(m==8){float s=sin(L.x*60.);c=mix(vec3(.46,.475,.48),vec3(.55,.55,.53),sd)*(.80+.2*s);float rs=smoothstep(.50,.78,fbm(vec2(L.x*3.+sd*40.,L.y*1.1))+.08*sd);c=mix(c,vec3(.34,.145,.06),rs*.78);sp=.4*(1.-rs);gl=30.;if(vLN.z<0.)c*=.55;}
  else if(m==9){vec2 q=uv;float r=floor(q.y/.075);vec2 f=vec2(fract(q.x/.22+mod(r,2.)*.5),fract(q.y/.075));float mo=step(.08,f.x)*step(.14,f.y);c=mix(vec3(.46,.43,.39),mix(vec3(.36,.12,.075),vec3(.46,.20,.12),h2(vec2(floor(q.x/.22+mod(r,2.)*.5),r+sd*77.))),mo)*(.8+.3*g);}
  else if(m==10){if(k==2){vec3 v=normalize(vP-uEye),r=reflect(v,n);c=vec3(.012,.016,.02);o=vec4(fog(mix(c,skyBase(vec3(r.x,abs(r.y),r.z))*.8,.12+.75*pow(1.-max(dot(-v,n),0.),4.)),vP),1.);return;}c=vec3(.78,.77,.72);}
  else if(m==11){c=mix(vec3(.050,.105,.022),vec3(.125,.175,.035),vC*.9+.2*sd-.2);tr=.55;ao=smoothstep(.35,1.05,vC)*.85+.15;}
  else if(m==12){c=mix(vec3(.10,.075,.055),vec3(.23,.18,.14),fbm(vec2(atan(L.x,L.z)*5.,L.y*2.+sd*9.)));}
  else if(m==13){float s=k==1?fract(length(L.yz)*9.):vn(vec2(L.x*5.,atan(L.y,L.z)*60.));c=mix(vec3(.40,.28,.10),vec3(.66,.50,.23),s*.6+.4*g);if(vH.x<.55)c=mix(vec3(.42,.31,.12),vec3(.68,.53,.25),fbm(uv*vec2(8.,40.)));}
  else if(m==14){c=pal(tn);if(k==1)c=c*1.1;if(k==2)c=vec3(.028);if(k==3){c=vec3(.5);sp=.7;}if(k==4){c=vec3(.02,.025,.03);sp=1.;gl=80.;}if(k==5)c=vec3(.85,.85,.75);if(k==6)c=vec3(.45,.02,.02);if(k==0){sp=.45;gl=50.;c*=.85+.2*g;}}
  else if(m==15){c=k==3?vec3(.42,.40,.36):vec3(.024)*(1.+.8*step(.5,fract(atan(L.y,L.z)*7.)));}
  else if(m==16){c=mix(vec3(.62,.58,.50),pal(tn)*.0+(tn<.2?vec3(.42,.53,.60):tn<.4?vec3(.70,.60,.40):tn<.6?vec3(.50,.58,.44):vec3(.68,.50,.46)),.85);c*=.9+.1*step(.5,fract(uv.x*4.));if(L.y>vH.y-.1||L.y<-vH.y+.12)c=vec3(.7);}
  else if(m==17){c=pal(tn)*(.7+.4*vn(uv*50.));if(tn>.5&&tn<.7)c=vec3(.13,.22,.36);}
  else if(m==18){c=vec3(.30,.31,.31)*(.7+.4*g);sp=.3;gl=24.;}
  else {float s=sin(L.y*70.);c=vec3(.56,.575,.58)*(.80+.17*s)*(.85+.2*vn(vec2(sd*50.,L.y*.6)));c=mix(c,vec3(.35,.18,.09),smoothstep(.62,.85,fbm(uv*1.7+sd*30.))*.6);sp=.5;gl=22.;if(vLN.z<0.)c*=.6;}
  // seams: a thin dark line where one piece meets the next
  if(m!=11&&m!=12&&m!=13&&m!=14&&m!=15&&vH.x+vH.y>.3){vec2 e=an.z>.6?vH.xy-abs(L.xy):vec2(1.);float s=min(e.x,e.y);c*=mix(.62,1.,smoothstep(0.,.018,s));}
  if(!gl_FrontFacing)b=-b;float s=shade(vP,b),d=max(dot(b,uSun),0.);if(tr>0.)d=mix(d,1.,.25)*1.+tr*max(-dot(b,uSun),0.)*.6;
  float gao=smoothstep(-.3,1.8,vP.y)*.4+.6;vec3 v=normalize(uEye-vP),h=normalize(v+uSun);
  vec3 r=c*(SUNC*d*s*ao+ambient(b)*gao*ao);float fr=pow(1.-max(dot(v,b),0.),5.);r+=sp*(SUNC*s*pow(max(dot(b,h),0.),gl)*(gl*.04)+skyBase(reflect(-v,b)*vec3(1.,.8,1.))*(.10+.8*fr))*.5;
  o=vec4(fog(r,vP),1.);}`;
const ground_vs = head + `layout(location=0)in vec3 aP;out vec3 vP;void main(){vP=vec3(aP.x*3000.,0.,aP.y*3000.);gl_Position=uVP*vec4(vP,1.);}`;
const ground_fs = head + shadow + dmg + `in vec3 vP;out vec4 o;void main(){vec2 p=vP.xz;float l=length(vP-uEye);float lod=exp(-l/60.);
  float y=yard(p),n=fbm(p*.6),f=vn(p*9.)*lod+.5*(1.-lod);vec4 D=dm(p);
  vec3 grass=mix(vec3(.085,.115,.030),vec3(.20,.19,.065),n*.9+.15*f)*(.7+.5*f);
  // wheat seen from afar: rows, ripples of wind, and patchwork fields
  vec2 cell=floor((p+vec2(60.,-26.))/vec2(330.,260.));float ch=h2(cell+7.);float near=step(-1.5,cell.x)*0.;vec3 wheat=mix(vec3(.36,.25,.085),vec3(.50,.37,.15),n);
  if(p.y<25.6&&abs(p.x)<330.&&p.y>-240.)ch=.1;if(p.y>25.&&p.y<200.&&abs(p.x)<300.)ch=.1;
  vec3 far=ch<.45?wheat*.8:ch<.7?vec3(.10,.15,.045):ch<.85?vec3(.21,.14,.085):vec3(.30,.27,.10);wheat=mix(far,far*(.8+.4*fbm(p*.03)),.8);
  vec3 w=wind(vP+vec3(0.,.5,0.));float rip=fbm(p*.09-vec2(uT*1.6,uT*.5));wheat*=.72+.55*smoothstep(.3,.75,rip);wheat*=mix(1.,.45+.4*f,lod);
  vec3 c=mix(wheat,grass,y);vec3 soil=mix(vec3(.20,.13,.080),vec3(.31,.215,.135),fbm(p*1.3))*(.7+.5*f);
  float dr=drive(p);c=mix(c,vec3(.36,.29,.205)*(.65+.55*f)*(.85+.3*n),1.-smoothstep(-.35,.5,dr+(n-.5)*1.4));
  float rd=roadD(p);c=mix(c,grass*1.05,1.-smoothstep(5.2,6.4,rd));c=mix(c,vec3(.40,.35,.285)*(.6+.55*f)*(.85+.25*vn(vec2(p.x*.3,p.y*3.))),1.-smoothstep(2.9,3.3,rd+(n-.5)*.5));
  c=mix(c,c*.72+soil*.18,D.g*.6);c=mix(c,soil*.85,D.r);
  vec3 N=normalize(vec3((vn(p*4.)-.5)*.35*lod,1.,(vn(p*4.+9.)-.5)*.35*lod));float s=shade(vP,vec3(0,1,0));
  o=vec4(fog(c*(SUNC*max(dot(N,uSun),0.)*s*1.25+ambient(N)),vP),1.);}`;
const wheat_vs = head + shadow + dmg + `layout(location=0)in vec3 aP;layout(location=1)in vec4 iA;out vec3 vC,vP;
void main(){vec3 b=vec3(iA.x,0.,iA.y);vec4 D=dm(b.xz);float y=yard(b.xz),h=mix(.95,.17,y)*(.75+.5*iA.z);h*=1.-D.r;if(roadD(b.xz)<3.3)h=0.;else if(roadD(b.xz)<5.8)h=.22;if(drive(b.xz)<.3)h*=.1;
  if(abs(b.x-15.)<6.&&abs(b.z+2.5)<6.||abs(b.x+13.)<6.&&abs(b.z+7.)<7.)h=0.;
  float a=iA.w*6.283,t=aP.y;vec3 q=vec3(aP.x*cos(a)-aP.z*sin(a),0.,aP.x*sin(a)+aP.z*cos(a));vec3 w=wind(b+vec3(0.,1.,0.));float s=length(w.xz);vec2 dir=s>.01?w.xz/s:vec2(1,0);
  float fl=.5+.5*sin(uT*(3.+s*.14)-dot(b.xz,vec2(.55,.30))+iA.z*2.)+.25*sin(uT*17.+iA.w*60.)*min(s*.02,1.);float be=clamp(.10+s*.021*(.55+.6*fl),0.,1.32);vec2 pd=normalize(D.ba*2.-1.+1e-4);be=max(be,D.g*1.42);dir=normalize(mix(dir,pd,D.g*step(s,20.))+1e-4);
  float an=be*t;vec3 p=b+q+vec3(dir.x*sin(an)*h*t,cos(an)*h*t,dir.y*sin(an)*h*t);
  vec3 stalk=mix(vec3(.30,.21,.07),vec3(.62,.46,.20),t),gr=mix(vec3(.05,.075,.02),vec3(.23,.26,.08),t);vec3 c=mix(stalk*(.78+.4*iA.z),gr*(.7+.6*iA.z),max(y,1.-smoothstep(5.,6.5,roadD(b.xz))));
  float sh=shade(vec3(p.x,p.y+.1,p.z),vec3(0,1,0));vC=c*(SUNC*sh*(.35+.5*t)*(.75+.5*fl*(1.-y))+ambient(vec3(0,1,0))*(.35+.65*t));vP=p;gl_Position=uVP*vec4(h<.03?vec3(0,-9,0):p,1.);}`;
const wheat_fs = head + `in vec3 vC,vP;out vec4 o;void main(){o=vec4(fog(vC,vP),1.);}`;
const bit_vs = head + `layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iV;out vec3 vC,vP;
void main(){float id=float(gl_InstanceID),t=iA.w;vec3 v=iV.xyz;float s=length(v);vec3 d=s>.5?v/s:vec3(1,0,0);float a=uT*(5.+h1(id)*9.)+id;vec3 r=normalize(cross(d,vec3(sin(a),cos(a),sin(a*.7))));vec2 z=t<.5?vec2(.16,.018):t<1.5?vec2(.075,.055):t<2.5?vec2(.05,.03):vec2(.055,.05);z*=.7+.8*h1(id*3.1);if(t<.5)z.x+=min(s*.004,.2);float e=min(iV.w*3.,1.);
  vec3 p=iA.xyz+(d*aP.x*z.x+r*aP.y*z.y)*e;vec3 c=t<.5?vec3(.72,.54,.24):t<1.5?vec3(.10,.17,.035):t<2.5?vec3(.60,.62,.60):vec3(.17,.115,.07);c*=.6+.7*h1(id*7.7);vec3 n=normalize(cross(d,r));vC=c*(SUNC*(.25+.6*abs(dot(n,uSun)))+vec3(.3,.33,.36));vP=p;gl_Position=uVP*vec4(iV.w<=0.?vec3(0,-9,0):p,1.);}`;
const puff_vs = head + `layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iV;uniform vec3 uRt,uUp;out vec2 vU;out vec4 vC;out vec3 vP;void main(){vec3 p=iA.xyz+(uRt*aP.x+uUp*aP.y)*iA.w;vU=aP;vC=iV;vP=p;gl_Position=uVP*vec4(p,1.);}`;
const puff_fs = head + `in vec2 vU;in vec4 vC;in vec3 vP;out vec4 o;void main(){float r=length(vU);float a=vC.a*smoothstep(1.,.1,r+(fbm(vU*2.2+vC.r*9.+vP.xz*.1)-.5)*.9);if(a<.004)discard;vec3 c=vC.rgb*(SUNC*.36+vec3(.28,.31,.34));o=vec4(fog(c,vP)*a,a);}`;
const sky_vs = `#version 300 es
layout(location=0)in vec2 aP;out vec2 vU;void main(){vU=aP;gl_Position=vec4(aP,.99999,1.);}`;
const sky_fs = head + `in vec2 vU;uniform mat4 uIV;out vec4 o;void main(){vec4 a=uIV*vec4(vU,1.,1.);o=vec4(sky(normalize(a.xyz/a.w-uEye),uEye),1.);}`;
// the funnel and its dust, marched through a volume at reduced resolution
const vol_fs = head + `in vec2 vU;uniform mat4 uIV;uniform sampler2D uD;uniform sampler3D uN;uniform int uSteps;uniform float uFr;out vec4 o;
float str;vec2 dens(vec3 p){float h=p.y;vec2 c=axis(h),d=p.xz-c;float r=length(d),R=uTw.z,k=clamp(h/150.,0.,1.);
  float rf=R*(.24+.0085*h+2.2*k*k*k*k+.14*str);float reach=mix(46.,0.,smoothstep(.12,.42,str));
  float a=uT*(1.9+1.3*str)-h*.035,s=sin(a),cs=cos(a);vec2 q=mat2(cs,-s,s,cs)*d;
  vec3 u=vec3(q.x,h*.42-uT*7.,q.y);float n=texture(uN,u*.028).r,n2=texture(uN,u*.10+.3).r,n4=texture(uN,u*.27+.6).r;float w=n*.55+n2*.30+n4*.15;
  float f=smoothstep(0.,rf*.10+.7,rf*(.30+1.35*w)-r)*smoothstep(reach-8.,reach+14.,h+w*22.)*(.9-.35*smoothstep(110.,150.,h));
  // dust and debris cloud thrown up around the foot
  float a2=uT*(1.0+.8*str);s=sin(a2);cs=cos(a2);q=mat2(cs,-s,s,cs)*d;float m=texture(uN,vec3(q.x,h-uT*4.,q.y)*.031).r*.62+texture(uN,vec3(q.x,h-uT*6.,q.y)*.095).r*.38;
  float H=3.5+7.*str,x=r/(R*(1.05+.35*str)+h*.30);float g=exp(-h/H)*smoothstep(1.45,.35,x+(m-.5)*1.5)*(.35+.65*smoothstep(.1,.6,x))*smoothstep(.02,.35,str+.12);g*=smoothstep(.34,.66,m+.18*str);
  return vec2(f*.85,g*(.07+.13*str-.07*str*str));}
void main(){vec4 a=uIV*vec4(vU,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);str=clamp((uTw.w-24.)/72.,0.,1.);float z=texture(uD,vU*.5+.5).r;vec4 b=uIV*vec4(vU,z*2.-1.,1.);float tm=z>=1.?1e4:length(b.xyz/b.w-uEye);
  // enter and leave a cylinder around the funnel
  vec2 C=mix(uTw.xy,uTop.xy,.30);float Rb=uTw.z*3.0+16.+.35*length(uTop.xy-uTw.xy);vec2 oc=uEye.xz-C;float A=dot(d.xz,d.xz),B=dot(oc,d.xz),Q=B*B-A*(dot(oc,oc)-Rb*Rb);o=vec4(0.,0.,0.,1.);if(Q<0.)return;Q=sqrt(Q);float t0=max((-B-Q)/A,0.),t1=min((-B+Q)/A,tm);if(d.y>0.)t1=min(t1,(152.-uEye.y)/d.y);if(d.y<0.)t1=min(t1,-uEye.y/d.y);if(t1<=t0)return;
  int N=uSteps;float st=(t1-t0)/float(N);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFr*.61803);float T=1.;vec3 L=vec3(0.);
  for(int i=0;i<N;i++){vec3 p=uEye+d*(t0+(float(i)+j)*st);vec2 e=dens(p);float den=e.x+e.y;if(den>.002){vec2 e1=dens(p+uSun*2.2),e2=dens(p+uSun*7.);float sh=exp(-(e1.x+e1.y)*3.2-(e2.x+e2.y)*5.);
      vec3 alb=mix(vec3(.62,.63,.64),vec3(.34,.255,.185),e.y/den);alb=mix(alb,vec3(.36,.28,.21),smoothstep(40.,0.,p.y)*.5*str*e.x/den);float up=clamp(p.y/150.,0.,1.);
      vec3 li=SUNC*.42*sh*(1.-.80*up)+mix(vec3(.13,.14,.145),vec3(.055,.07,.085),up)+vec3(.8,.9,1.2)*uFlash*.6*up;float tr=exp(-den*st);L+=T*(1.-tr)*alb*li;T*=tr;if(T<.012)break;}}
  float fg=exp(-t0/900.);L=mix(skyBase(normalize(vec3(d.x,.05,d.z)))*(1.-T),L,fg);o=vec4(L,T);}`;
const quad_vs = `#version 300 es
layout(location=0)in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;
const comp_fs = `#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uC,uV,uD;uniform vec2 uPx,uVx;uniform mat4 uIP;uniform float uAO;out vec4 o;
float lz(vec2 u){vec4 p=uIP*vec4(u*2.-1.,texture(uD,u).r*2.-1.,1.);return -p.z/p.w;}
void main(){vec3 c=texture(uC,vU).rgb;float z=lz(vU);if(uAO>0.&&z<160.){float s=0.,r=.75/z;float an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;for(int i=0;i<8;i++){float a=an+float(i)*2.4,q=r*sqrt((float(i)+.5)/8.);vec2 u=vU+vec2(cos(a),sin(a)*uPx.x/uPx.y*1.0)*q*vec2(uPx.x/uPx.y,1.)*vec2(1.,uPx.y/uPx.x);float dz=z-lz(u);s+=smoothstep(.03,.35,dz)*smoothstep(2.4,.8,dz);}c*=1.-uAO*s/8.;}
  vec4 v=vec4(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float k=(x==0?2.:1.)*(y==0?2.:1.);v+=k*texture(uV,vU+vec2(x,y)*uVx);w+=k;}v/=w;o=vec4(c*v.a+v.rgb,1.);}`;
const blur_fs = `#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uC;uniform vec2 uS;uniform float uTh;out vec4 o;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-4;i<=4;i++){float k=exp(-float(i*i)/8.);vec3 a=texture(uC,vU+uS*float(i)).rgb;if(uTh>0.)a=max(a-uTh,0.);c+=k*min(a,vec3(8.));w+=k;}o=vec4(c/w,1.);}`;
const post_fs = `#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uC,uB;uniform float uT;uniform vec2 uRes;uniform float uFade;out vec4 o;
void main(){vec3 c=texture(uC,vU).rgb+texture(uB,vU).rgb*.42;c*=1.04;vec2 q=vU-.5;c*=1.-dot(q,q)*.62;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.32);c+=vec3(-.006,.002,.010)*(1.-l);
  float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=n*.018;o=vec4(c*uFade,1.);}`;
// a faint crosshair on the ground at the tornado's center, drawn over the dust so it stays readable; dimmer where something tall stands in front
const aim_vs = head + `layout(location=0)in vec2 aP;uniform float uAR;out vec2 vQ;out vec3 vP;void main(){vQ=aP*1.7;vec2 g=uTw.xy+vQ*uAR;vP=vec3(g.x,.12,g.y);gl_Position=uVP*vec4(vP,1.);}`;
const aim_fs = head + `in vec2 vQ;in vec3 vP;uniform float uAR;uniform mat4 uIV;uniform sampler2D uD;uniform vec2 uPx;out vec4 o;
// x: the light line, y: a soft dark edge around it, so it reads on pale dust and dark soil alike; never thinner than about a pixel and a half
vec2 ln(float d,float w){float a=max(fwidth(d),1e-4);w=max(w,a*.8);d=abs(d);return vec2(clamp((w-d)/a+.5,0.,1.),1.-smoothstep(w,w+max(.13,a*2.),d));}
void main(){vec2 p=vQ*uAR;float r=length(p),w=.065;vec2 c=ln(r-uAR,w);
  float arm=max(step(uAR*.70,r)*step(r,uAR*1.45),step(r,uAR*.30));c=max(c,max(ln(p.x,w),ln(p.y,w))*arm);
  vec2 u=gl_FragCoord.xy*uPx;vec4 q=uIV*vec4(vec3(u,texture(uD,u).r)*2.-1.,1.);float k=mix(1.,.55,smoothstep(2.5,6.,distance(vP,uEye)-distance(q.xyz/q.w,uEye)));
  float a=c.x*.75*k,b=c.y*.42*k;o=vec4(vec3(1.,.96,.84)*a+vec3(.03,.025,.02)*b*(1.-a),a+b*(1.-a));}`;
return { aim_vs, aim_fs, piece_vs, piece_fs, depth_fs, ground_vs, ground_fs, wheat_vs, wheat_fs, bit_vs, puff_vs, puff_fs, sky_vs, sky_fs, vol_fs, quad_vs, comp_fs, blur_fs, post_fs };
})();
