'use strict';
/* The picture: a frozen lake that mirrors everything, lit presents, and a sky that answers the music. */
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
`;
/* the sky is painted into one small picture, then reused for the background, the ice and every shiny thing */
const SKYMAP=`
const float SPAN=.8;
vec2 skyUV(vec3 d){float a=atan(d.x,-d.z);return vec2(a/(2.*SPAN)+.5,sqrt(clamp(abs(d.y),0.,1.)));}
`;
const VS_PART=HEAD+`layout(location=0)in vec3 P;layout(location=1)in vec3 N;layout(location=2)in vec4 a0;layout(location=3)in vec4 a1;layout(location=4)in vec4 a2;layout(location=5)in vec4 aC;layout(location=6)in vec4 aT;
uniform mat4 VP;uniform float Mi;out vec3 vW,vN,vL,vO,vP;flat out vec4 vC,vT;
void main(){vec4 p=vec4(P,1);vW=vec3(dot(a0,p),dot(a1,p),dot(a2,p));vec3 x=vec3(a0.x,a1.x,a2.x),y=vec3(a0.y,a1.y,a2.y),z=vec3(a0.z,a1.z,a2.z);float X=dot(x,x)+1e-12,Y=dot(y,y)+1e-12,Z=dot(z,z)+1e-12;vN=x*N.x/X+y*N.y/Y+z*N.z/Z;vL=P*sqrt(vec3(X,Y,Z));vO=N;vP=P;vC=aC;vT=aT;gl_Position=VP*vec4(vW.x,vW.y*Mi,vW.z,1);}`;
const VS_SHADOW=HEAD+`layout(location=0)in vec3 P;layout(location=2)in vec4 a0;layout(location=3)in vec4 a1;layout(location=4)in vec4 a2;uniform mat4 VP;void main(){vec4 p=vec4(P,1);gl_Position=VP*vec4(dot(a0,p),dot(a1,p),dot(a2,p),1);}`;
const FS_NONE=HEAD+'void main(){}';
const VS_FULL=HEAD+`out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,.99999,1);}`;
const LIGHT=SKYMAP+`uniform vec3 E,Kd,Kc,As,Ag,Fc;uniform float Fd,T;uniform mat4 SM;uniform highp sampler2DShadow Sh;uniform sampler2D Nz,Sky;uniform vec4 Lp[8];uniform vec3 Lc[8];
float shade(vec3 w,vec3 n){vec4 q=SM*vec4(w+n*.05,1.);vec3 s=q.xyz*.5+.5;if(s.x<=0.||s.x>=1.||s.y<=0.||s.y>=1.||s.z>=1.)return 1.;float k=0.;const float e=.0011;k+=texture(Sh,s+vec3(-e,-e,-.0012));k+=texture(Sh,s+vec3(e,-e,-.0012));k+=texture(Sh,s+vec3(-e,e,-.0012));k+=texture(Sh,s+vec3(e,e,-.0012));return k*.25;}
vec3 env(vec3 d){vec3 c=texture(Sky,skyUV(d)).rgb;return d.y<0.?c*.55:c;}
vec3 lamps(vec3 w,vec3 n,vec3 v,float g,out vec3 sp){vec3 L=vec3(0);sp=vec3(0);for(int i=0;i<8;i++){vec3 d=Lp[i].xyz-w;float r=dot(d,d),a=max(0.,1.-r/(Lp[i].w*Lp[i].w));if(a<=0.)continue;d*=inversesqrt(r+1e-4);a=a*a/(1.+r*1.1);L+=Lc[i]*a*(max(dot(n,d),0.)*.85+.15);if(g>0.)sp+=Lc[i]*a*pow(max(dot(reflect(-v,n),d),0.),24.)*2.*g;}return L;}
`;
const FS_PART=HEAD+`in vec3 vW,vN,vL,vO,vP;flat in vec4 vC,vT;out vec4 o;${LIGHT}
uniform float Mi;
void main(){if(vW.y<-.02&&vT.z<8.5)discard;vec3 n=normalize(vN),V=normalize(E-vW);int pt=int(vT.z+.5);float a=vT.x,b=vT.y,sd=vT.w;vec3 c=vC.rgb,em=vec3(0);float gl=.0,rough=1.,wrap=.15;
vec3 w=abs(vO);
if(pt==0){/* smooth toy */gl=a;wrap=.35;}
else if(pt==1){/* wrapping paper with a ribbon. a: pattern, b: ribbon width */vec2 q=w.y>.6?vL.xz:w.x>.6?vL.zy:vL.xy,h=w.y>.6?vP.xz:w.x>.6?vP.zy:vP.xy;int k=int(a+.5);vec3 l=mix(c,vec3(1.,.96,.88),.88);float m=0.,aa=fwidth(q.x)+fwidth(q.y);
 if(k==1){float s=abs(fract((q.x+q.y)*2.1+sd)-.5);m=smoothstep(.25+aa*2.,.25-aa*2.,s);}
 else if(k==2){vec2 g=q*3.2+sd;g.x+=.5*mod(floor(g.y),2.);float r=length(fract(g)-.5);m=smoothstep(.22+aa*2.4,.22-aa*2.4,r);}
 else if(k==3){vec2 g=q*2.3+sd,f=fract(g)-.5;float an=atan(f.y,f.x),r=length(f);m=smoothstep(aa*2.,-aa*2.,r-.21-.15*cos(an*5.)*step(.0,r));}
 else if(k==4){vec2 g=q*2.+sd,f=abs(fract(g)-.5);float an=atan(f.y,f.x),r=length(fract(g)-.5);float s=abs(sin(an*3.));m=smoothstep(.12+aa*3.,.12-aa,s*r*2.2)*step(r,.36);}
 else if(k==5){float s=abs(fract(q.x*2.6+sd)-.5),t2=abs(fract(q.y*2.6+sd)-.5);m=.45*(step(.3,s)+step(.3,t2));}
 c=mix(c,l,m*.92);float r=w.y>.6?min(abs(h.x),abs(h.y)):abs(h.x),ra=fwidth(r)+.002,rb=smoothstep(b+ra,b-ra,r);vec3 rc=k==0?vec3(.92,.88,.8):sd>.5?vec3(1.,.62,.13):vec3(.95,.9,.82);if(k==4||k==1)rc=vec3(1.,.62,.13);c=mix(c,rc,rb);c*=1.-.45*smoothstep(.0,.03,r-b)*smoothstep(.06,.03,r-b);gl=mix(.55,.85,rb);rough=.4;}
else if(pt==2){/* lantern present: paper lit from inside, stars cut out. a: how bright */vec2 q=w.y>.6?vP.xz:w.x>.6?vP.zy:vP.xy;float r=length(q),e=smoothstep(.5,.36,max(abs(q.x),abs(q.y)));vec2 f=abs(q)-vec2(.26);float an=atan(q.y,q.x)+1.5708,aa=fwidth(r)*1.5;float st=smoothstep(aa,-aa,r-(.21+.075*cos(an*5.)));vec2 g=abs(q)-.35;float d2=smoothstep(.055+aa,.055-aa,length(g));float fr=1.-e;vec3 hot=mix(c,vec3(1.,.93,.72),.62);em=(c*(.42+.55*exp(-r*r*7.))+hot*max(st,d2)*2.1)*e*a;c=mix(c*.35,vec3(.95,.6,.16),fr);gl=.6;rough=.4;}
else if(pt==3){/* clear ice. a: how frosty, b: light inside */vec3 r=refract(-V,n,.78);vec3 t=env(normalize(r+vec3(0.,.12,0.)));vec2 q=w.y>.6?vL.xz:w.x>.6?vL.zy:vL.xy;float nz=texture(Nz,q*.35+sd).g,cr=smoothstep(.030,.0,abs(texture(Nz,q*.22+sd*3.7).g-.5))*.7;vec3 el=abs(vP);float ed=smoothstep(.40,.5,max(min(el.x,el.y),max(min(el.y,el.z),min(el.x,el.z))));em=t*vec3(.62,.86,1.)*.95+c*b*(.35+.5*ed+cr);c=mix(vec3(.10,.24,.34),vec3(.75,.88,.98),clamp(a*nz*1.5+ed*.55+cr,0.,1.))*(.5+.5*a);gl=1.;rough=.0;wrap=.5;}
else if(pt==4){/* candy stripes along y */float s=fract(vL.y*1.5+atan(vO.z,vO.x)*.159*2.+(w.y>.6?0.:0.));float aa=fwidth(vL.y*1.5)+.02;if(a>.5)s=fract((vL.x+vL.y+vL.z)*1.35);c=mix(vec3(.80,.03,.05),vec3(.97,.93,.88),smoothstep(.25-aa,.25+aa,abs(s-.5)));gl=.8;rough=.25;}
else if(pt==5){/* glass ornament */float s=vP.y;float z=smoothstep(.02,.0,abs(abs(s+.03*sin(atan(vP.z,vP.x)*8.))-.13)-.022);c=mix(c,vec3(1.,.85,.5),z);gl=1.6;rough=.05;}
else if(pt==6||pt==9){/* snow */float s=texture(Nz,vL.xz*.5+vL.y*.31+sd).g;float g=texture(Nz,vL.xz*2.1+vL.yx*1.7+sd).a;c=mix(c,vec3(.92,.95,1.),.8)*(.86+.22*s);wrap=.45;vec3 H=normalize(Kd+V);em=Kc*pow(max(dot(n,H),0.),5.)*step(.982,g)*1.3*step(length(E-vW),26.);}
else if(pt==7){/* pine, with snow caught on top */float s=smoothstep(.25,.7,n.y+texture(Nz,vL.xz*.8+sd).g*.7-.3);c=mix(c,vec3(.8,.87,.97),s);wrap=.4;}
else if(pt==8){/* glowing thing */em=c*a;c*=.3;gl=.3;}
else if(pt==10){/* rock and snow for the far hills */float s=smoothstep(.42,.62,texture(Nz,vW.xz*.02+vW.y*.03).g*.7+n.y*.45);c=mix(c,vec3(.55,.66,.85),s);}
else if(pt==11){/* bang box: red with a white burst */vec2 q=w.y>.6?vP.xz:w.x>.6?vP.zy:vP.xy;float r=length(q),an=atan(q.y,q.x),aa=fwidth(r)*2.;float st=smoothstep(aa,-aa,r-(.27+.07*cos(an*9.)));float s2=smoothstep(aa,-aa,r-(.15+.04*cos(an*9.)));float bd=step(.43,max(abs(q.x),abs(q.y)));vec3 k=mix(vec3(.75,.02,.03),vec3(1.,.62,.13),bd);k=mix(k,vec3(1.,.95,.85),st);k=mix(k,vec3(.9,.05,.04),s2);c=k;em=vec3(1.,.25,.05)*(st*.35+s2*.3)*(1.+.6*sin(T*5.+sd*9.))*.8;gl=.6;rough=.35;}
if(!gl_FrontFacing&&pt==0)n=-n;
float nl=dot(n,Kd),sh=nl>-wrap?shade(vW,n):0.;vec3 S;vec3 L=Kc*clamp((nl+wrap)/(1.+wrap),0.,1.)*mix(sh,1.,.0)+mix(Ag,As,n.y*.5+.5)+lamps(vW,n,V,gl,S);
/* light bounced up from the ice */L+=env(vec3(n.x*.3,-.35,-1.))*max(0.,.35-n.y*.35)*exp(-vW.y*.18)*.8;
vec3 x=c*L+em;if(gl>0.){float f=.04+.96*pow(1.-max(dot(n,V),0.),5.);vec3 r=reflect(-V,n),e=env(r);vec3 H=normalize(Kd+V);float s=pow(max(dot(n,H),0.),mix(220.,40.,rough))*mix(2.2,.7,rough)*sh;vec3 tint=pt==5?c*1.5:vec3(1);x+=(e*(f*mix(1.,.6,rough)+(pt==5?.55:pt==3?.10:.05))*min(gl,1.2)*1.6+S+Kc*s*gl)*tint;}
/* what the ice shows fades with height */
float d=length(E-vW),fg=1.-exp(-d*d*Fd*Fd);x=mix(x,Fc*mix(1.,1.25,smoothstep(0.,14.,vW.y)*0.),pt>=9&&pt!=11||pt==7?fg:fg*.4);
o=vec4(x,1.);}`;
const VS_ICE=HEAD+`uniform mat4 VP;out vec3 vW;void main(){vec2 p=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*170.;vW=vec3(p.x,0.,p.y);gl_Position=VP*vec4(vW,1);}`;
const FS_ICE=HEAD+`in vec3 vW;out vec4 o;${LIGHT}
uniform vec4 Rp[8];uniform vec3 Rc[8];
void main(){vec2 p=vW.xz;vec3 V=normalize(E-vW);float d=length(E-vW);float n1=texture(Nz,p*.028).g,n2=texture(Nz,p*.11+.37).g,n3=texture(Nz,p*.47).r;float sn=smoothstep(.50,.72,n1*.72+n2*.34+smoothstep(14.,40.,length(p))*.35-smoothstep(9.,2.,length(p))*.25);sn=clamp(sn+(n3-.45)*.5*sn,0.,1.);
float k1=abs(texture(Nz,p*.055+vec2(.13,.71)).g-.5),k2=abs(texture(Nz,p*.021+vec2(.53,.21)).g-.5);float cr=smoothstep(.016,.0,k1)*.55+smoothstep(.010,.0,k2);cr*=1.-sn;
float f=.10+.90*pow(1.-max(V.y,0.),4.);vec3 glow=vec3(0);for(int i=0;i<8;i++){float t=Rp[i].z,s=Rp[i].w;if(s<=0.)continue;float r=length(p-Rp[i].xy),R=t*9.5,e=exp(-t*1.9)*s;float ring=exp(-pow((r-R)*mix(2.6,1.1,min(t,1.)),2.));glow+=Rc[i]*e*(ring*(.35+2.4*cr+.5*n2)+exp(-r*r*.5)*.7*exp(-t*3.)+cr*smoothstep(R,R-3.,r)*1.1);}
vec3 S;vec3 L=lamps(vW,vec3(0,1,0),V,1.,S);float sh=shade(vW,vec3(0,1,0));vec3 key=Kc*max(Kd.y,0.)*mix(.45,1.,sh);
vec3 deep=vec3(.006,.022,.040)+vec3(.02,.05,.07)*n2*.6;vec3 x=deep*(1.+4.*(key+As))+cr*(As*.6+L*.35)+L*vec3(.35,.5,.6)*.16+S*.5+glow;
vec3 snow=vec3(.62,.70,.84)*(key*.62+As+L*.8)+glow*.5;x=mix(x,snow,sn);float al=mix(.50,.96,f)*(1.-sn*.92);al*=1.-cr*.35;float fg=1.-exp(-d*d*Fd*Fd);x=mix(x,Fc,fg);al*=1.-fg;o=vec4(x,al);}`;
const FS_PANO=HEAD+`in vec2 u;out vec4 o;${SKYMAP}
uniform sampler2D Nz;uniform float T,Au;uniform vec3 S0,S1,S2,A0,A1;uniform vec4 Pu[8];uniform vec3 Sun;
void main(){float az=(u.x-.5)*2.*SPAN,y=u.y*u.y;vec3 c=mix(S2,S1,smoothstep(0.,.16,y));c=mix(c,S0,smoothstep(.10,.62,y));
float sg=exp(-(az*az*3.+y*y*34.));c+=Sun*sg;
vec3 pc=vec3(0);float pk=0.;for(int i=0;i<8;i++){float g=exp(-pow((az-Pu[i].w)*3.4,2.));pc+=Pu[i].rgb*g;}/* many notes at once deepen the colour instead of turning white */float hi=max(pc.r,max(pc.g,pc.b)),lo=min(pc.r,min(pc.g,pc.b));pc=max(pc-lo*.75,0.)/(1.+hi*.55);
for(int i=0;i<4;i++){float fi=float(i);float dr=T*(.0045+.0016*fi);float w=texture(Nz,vec2(az*.16+fi*.31+dr,fi*.27+T*.0035)).g;float base=.07+.055*fi+(w-.5)*.42;float h=y-base;float ray=texture(Nz,vec2(az*1.25+w*.9+fi*.37-dr*2.,.13+fi*.21+T*.006)).g;ray=.25+1.35*smoothstep(.30,.80,ray);float len=.10+.20*texture(Nz,vec2(az*.42+fi*.7+dr,T*.008)).g;float v=smoothstep(-.016,.012,h)*exp(-max(h,0.)/len);float den=smoothstep(.34,.62,texture(Nz,vec2(az*.23-dr+fi*.13,fi*.4+.05)).g);
vec3 tc=mix(A0,A1,clamp(h*4.2,0.,1.));c+=(tc*Au*den*.75+(tc*.25*length(pc)+pc)*(.25+.75*den)*1.25)*v*ray*(1.-.16*fi);}
o=vec4(c,1.);}`;
const FS_SKY=HEAD+`in vec2 u;out vec4 o;${SKYMAP}
uniform sampler2D Sky;uniform mat4 IV;uniform vec3 E,Moon,S2;uniform float Star,T;
void main(){vec4 q=IV*vec4(u*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-E);float m=d.y<0.?.8:1.;d.y=abs(d.y);vec3 c=texture(Sky,skyUV(d)).rgb*m;
vec2 g=vec2(atan(d.x,-d.z),asin(d.y))*62.,id=floor(g),f=fract(g)-.5;float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453),h2=fract(h*57.31);vec2 pp=(vec2(h2,fract(h*91.7))-.5)*.6;float s=smoothstep(.06,.0,length(f-pp))*step(.82,h);c+=s*vec3(.8,.9,1.)*Star*(.25+1.3*h2*h2)*smoothstep(.02,.2,d.y);
float mo=dot(d,Moon);c+=vec3(.9,.95,1.)*(smoothstep(.99962,.99975,mo)*2.2+exp((mo-1.)*900.)*.22+exp((mo-1.)*90.)*.06)*Star;o=vec4(c,1.);}`;
const VS_SPR=HEAD+`layout(location=0)in vec4 a;layout(location=1)in vec4 c;layout(location=2)in vec4 e;uniform mat4 VP;uniform vec3 Rt,Up;out vec2 q;flat out vec4 vc,ve;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=p;float s=sin(e.y),k=cos(e.y);vec2 r=vec2(p.x*k-p.y*s,p.x*s+p.y*k)*a.w;if(e.z>0.)r.y*=e.z;vc=c;ve=e;gl_Position=VP*vec4(a.xyz+Rt*r.x+Up*r.y,1);}`;
const FS_SPR=HEAD+`in vec2 q;flat in vec4 vc,ve;out vec4 o;uniform sampler2D Nz;void main(){int t=int(ve.x+.5);float r=length(q),a;vec3 c=vc.rgb;
if(t==0){a=exp(-r*r*5.)*smoothstep(1.,.7,r);}
else if(t==1){float n=texture(Nz,q*.19+ve.w).g;a=smoothstep(1.,.25,r+(n-.5)*1.1);c*=.75+.5*n;}
else if(t==2){vec2 p=abs(q);a=smoothstep(.09,.0,min(p.x,p.y))*smoothstep(1.,.0,r)+exp(-r*r*26.);}
else{a=smoothstep(.14,.0,abs(r-.82));}
a*=vc.a;o=vec4(c*a,t==1?a:0.);}`;
const VS_FALL=HEAD+`uniform mat4 VP;uniform vec3 Rt,Up,E;uniform float T;out vec2 q;flat out float al;float h(float n){return fract(sin(n*12.9898)*43758.5453);}void main(){float i=float(gl_InstanceID);vec3 b=vec3(h(i+.1),h(i+7.3),h(i+3.7)),s=vec3(26.,18.,26.);float v=.55+.75*h(i+9.1);vec3 p=b*s;p.y-=T*v;p.x+=sin(T*.5*v+i)*.9+T*.12;p.z+=cos(T*.4*v+i)*.6;p=mod(p,s)+vec3(-13.,0.,-13.);vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=k;float z=.018+.026*h(i+4.4);al=smoothstep(0.,2.,p.y)*smoothstep(18.,15.,p.y)*smoothstep(1.,4.,distance(p,E));gl_Position=VP*vec4(p+(Rt*k.x+Up*k.y)*z,1);}`;
const FS_FALL=HEAD+`in vec2 q;flat in float al;out vec4 o;uniform vec3 Kc,As;void main(){float a=smoothstep(1.,.2,length(q))*al*.8;o=vec4((Kc*.5+As*1.6)*a,a*.6);}`;
const FS_DOWN=HEAD+`in vec2 u;out vec4 o;uniform sampler2D A;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1)*2.-1.;c+=min(texture(A,u+k*px).rgb,vec3(24.));}c*=.25;if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,1.5,l);}o=vec4(c,1);}`;
const FS_UP=HEAD+`in vec2 u;out vec4 o;uniform sampler2D A,B;uniform vec2 px;uniform float k;void main(){vec3 c=texture(A,u).rgb*4.;for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;c+=texture(A,u+q*px).rgb*2.;}for(int i=0;i<4;i++){vec2 q=i<2?vec2(i*2-1,0):vec2(0,i*2-5);c+=texture(A,u+q*px*1.6).rgb;}o=vec4(mix(texture(B,u).rgb,c/16.,k),1);}`;
const FS_POST=HEAD+`in vec2 u;out vec4 o;uniform sampler2D A,Bl,Nz;uniform vec2 R;uniform float Dim,Flash;uniform vec4 Sp[3];uniform vec3 Tint;
vec3 tm(vec3 x){x*=.95;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 x=texture(A,u).rgb+texture(Bl,u).rgb*.55;float as=R.x/R.y;
for(int i=0;i<3;i++){vec4 p=Sp[i];if(p.z<=0.)continue;vec2 q=(u-p.xy)*vec2(as,1.);float dr=max(0.,p.w-.5);q.y+=dr*dr*.035;float r=length(q)/p.z;vec2 dq=q/max(length(q),1e-4);float n=smoothstep(.2,.8,texture(Nz,dq*.17+p.xy*3.).g),n2=texture(Nz,q*1.1+p.xy).g,e=r*(1.30-.85*n)+(n2-.5)*.16;float m=smoothstep(.62,.55,e)*smoothstep(3.2,1.6,p.w);x=mix(x,vec3(.70,.82,1.)*(.55+.45*n2+.4*smoothstep(.6,.3,e)),m*.95);}
x*=Tint;x+=Flash*vec3(1.,.95,.85);x=tm(x);float l=dot(x,vec3(.3,.6,.1));x=mix(vec3(l),x,1.12);vec2 v=u-.5;x*=1.-dot(v,v)*.55;x*=1.-Dim;x+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(x,1);}`;
