'use strict';
const GL_COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube;
#define PI 3.14159265
float h1(float n){return fract(sin(n*91.3458)*47453.5453);} float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){return n2(p)*.5+n2(p*2.03+7.1)*.27+n2(p*4.1+3.7)*.15+n2(p*8.3+1.9)*.08;}
vec3 sky(vec3 d){float u=clamp(d.z,0.,1.);vec3 z=vec3(.016,.034,.092),h=vec3(.19,.165,.235);vec3 c=mix(z,h,pow(1.-u,4.5));c+=vec3(.30,.115,.045)*pow(1.-u,16.)*smoothstep(-.55,.95,-d.x*.75+d.y*.35);
 vec2 q=d.xy/(d.z+.16);float w=smoothstep(.42,.86,fbm(q*1.25+vec2(3.1,.4)))*smoothstep(.02,.28,d.z);c=mix(c,vec3(.075,.085,.135)+vec3(.12,.055,.03)*pow(1.-u,6.),w*.75);
 vec3 s=d*190.;vec3 i=floor(s);float r=h3(i);if(r>.9965&&d.z>.1)c+=vec3(.75,.82,1.)*smoothstep(.45,.0,length(fract(s)-.5))*(1.-w)*(r-.9965)*230.*smoothstep(.1,.5,d.z);
 vec3 m=normalize(vec3(-.42,.78,.46));float k=dot(d,m);c+=vec3(.9,.95,1.)*(smoothstep(.99952,.99968,k)*1.5+.10*exp((k-1.)*900.)+.035*exp((k-1.)*60.))*(1.-.5*w);return c;}
vec3 heat(float t){t=clamp(t,0.,1.);vec3 c=mix(vec3(.004,.0,.035),vec3(.13,.0,.38),smoothstep(0.,.22,t));c=mix(c,vec3(.62,.02,.35),smoothstep(.2,.45,t));c=mix(c,vec3(1.,.22,.02),smoothstep(.42,.66,t));c=mix(c,vec3(1.,.72,.08),smoothstep(.64,.84,t));return mix(c,vec3(1.,1.,.82),smoothstep(.84,1.,t));}
vec3 warm(float t){return t<.5?mix(vec3(.05,.34,1.),vec3(.55,.42,.75),t*2.):mix(vec3(.55,.42,.75),vec3(1.,.16,.05),t*2.-1.);}
`;
const VS_MAIN = GL_COMMON + `
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=3)in vec2 aQ;layout(location=4)in vec4 aG;layout(location=5)in vec4 aA;layout(location=6)in vec4 aS;layout(location=7)in vec4 aM;
uniform mat4 uVP,uMv;uniform vec4 uG[16];uniform float uHot;
out vec3 vP,vL,vN,vE,vC2,vC3,vC4;out vec4 vC;out vec2 vQ;out vec4 vK;out float vI,vGl;
vec3 dc(vec3 c){c*=c;return c/(1.004-c);}
void main(){vec4 p=uMv*vec4(aP,1.);vP=p.xyz;vL=aP;vN=mat3(uMv)*aN.xyz;vC=aC;vQ=aQ;gl_Position=uVP*p;ivec4 g=ivec4(aG*255.+.5);vI=uG[g.x].w;vec4 a=uG[g.y],b=uG[g.z],c=uG[g.w];vC2=a.rgb*a.w;vC3=b.rgb*b.w;vC4=c.rgb*c.w;if(g.y==14)vC2=vec3(0);if(g.z==14)vC3=vec3(0);if(g.w==14)vC4=vec3(0);
 float mode=floor(aN.w*127.+.5);if(mode!=1.){vec3 m=dc(aM.rgb);vE=dc(aA.rgb)*(g.x==14?0.:vI)+m.r*vC2+m.g*vC3+m.b*vC4+dc(aS.rgb)*uG[14].w;}else vE=vec3(0);if(g.x==14&&mode!=1.)vE+=vec3(0);
 float ob=floor(aM.a*255.+.5);vK=vec4(mode,floor(aA.a*255.+.5),floor(aS.a*255.+.5),ob);vGl=abs(ob-uHot)<.5?1.:0.;}`;
const FS_MAIN = GL_COMMON + `
in vec3 vP,vL,vN,vE,vC2,vC3,vC4;in vec4 vC;in vec2 vQ;in vec4 vK;in float vI,vGl;layout(location=0)out vec4 o;
uniform sampler2D uLA,uLS,uLM,uSt;uniform samplerCube uCube;uniform vec3 uEye,uB0,uB1,uBc;uniform float uT,uOpen,uProbe,uGhost,uAlpha,uGlow,uFl,uSkyI,uTherm,uSys[8],uRoomT[11],uTv,uLvl,uRm;uniform vec4 uG[16];
vec3 lin(vec3 c){return pow(clamp(c,0.,1.),vec3(2.2));} vec3 dc(vec3 c){c*=c;return c/(1.004-c);} float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
vec4 st(float row,float s,float len){float c=clamp(s/len,0.,1.)*127.;int i=int(c);return mix(texelFetch(uSt,ivec2(1+i,int(row)),0),texelFetch(uSt,ivec2(1+min(i+1,127),int(row)),0),fract(c));}
float ln(float x,float w){float f=fwidth(x),d=abs(fract(x-.5)-.5);return 1.-smoothstep(w,w+max(f,1e-4)*1.2,d);} // thin line at whole numbers
vec3 tv(vec2 u,float t){float s=floor(t/4.),k=h1(s);vec3 c;vec2 p=u;p.x+=t*.02;if(k<.35){float h=.35+.18*fbm(vec2(p.x*3.+s,1.))+.08*n2(p*vec2(22.,1.));c=mix(vec3(.9,.45,.2),vec3(.15,.3,.7),u.y);c=mix(c,vec3(.02,.07,.09)*(1.+u.y),step(u.y,h));c+=vec3(1.,.8,.4)*smoothstep(.09,.07,length((u-vec2(.65,.62))*vec2(1.78,1.)));}else if(k<.7){c=mix(vec3(.02,.12,.3),vec3(.05,.5,.6),u.y+.2*sin(u.x*9.+t));c+=.6*smoothstep(.75,.9,n2(u*vec2(16.,9.)+vec2(0.,-t*1.3)));}else{c=mix(vec3(.05,.3,.08),vec3(.1,.45,.12),step(.5,fract(u.x*7.+t*.1)));c+=smoothstep(.03,.02,length((u-vec2(.5+.3*sin(t*1.7),.5+.25*sin(t*2.3)))*vec2(1.78,1.)))*2.;c+=vec3(1)*(smoothstep(.006,.003,abs(u.x-.5)));}return c*1.6;}
void main(){
 int mat=int(vC.a*255.+.5);float mode=vK.x,layer=vK.y,room=floor(vK.z+.5);vec3 N=normalize(vN+vec3(0.,0.,1e-6)),Vw=normalize(uEye-vP);if(!gl_FrontFacing&&mode<.5&&layer<2.5){}if(dot(N,Vw)<0.)N=-N;vec3 p=vL,an=abs(N);
 if(layer>1.5&&layer<2.5&&mode<1.5&&p.y>.04&&(uOpen<.001||p.x>mix(-8.2,9.,uOpen)-.22*(p.z-1.)-.35*p.y+.12)&&abs(dot(N,Vw))<.14)discard;
 float edge=0.;if(layer>.5&&layer<1.5&&uOpen>.001){float sw=mix(-8.2,9.,uOpen)-.22*(p.z-1.)-.35*p.y;float d=p.x-sw+.02*sin(p.z*5.+p.y*3.);if(d<0.)discard;edge=smoothstep(.05,.0,d);}
 vec2 q=an.z>.7?p.xy:an.y>.7?p.xz:p.yz;vec3 c=lin(vC.rgb),em=vec3(0);float ro=.75,me=0.,ao=1.,spec=1.;vec3 bn=vec3(0);float T=uRoomT[int(room)];float n;
 float fw=length(fwidth(p));
 if(mat==1){n=n2(q*90.);c*=.97+.05*n;ro=.72;}
 else if(mat==2){float w=.13;float r=floor(q.x/w);bool z=an.z>.7;if(!z){r=0.;}float L=1.6+h1(r)*.7,y=q.y+h1(r*3.7)*3.;float b=floor(y/L);float id=h1(r*7.+b*13.);n=fbm(vec2(q.x*26.+id*40.,y*1.7+id*9.));float g=.5+.5*sin((n*5.+q.x*30.+id*20.)*2.);c*=.62+.42*id+.25*n;c*=mix(vec3(1.),vec3(.82,.72,.62),g*.35);if(z){float e=max(ln(q.x/w,.012),ln(y/L,.0015));c*=1.-.65*e;}ro=.30+.2*n;c*=1.05;}
 else if(mat==3){vec2 u=an.x>.7?p.yz:an.y>.7?p.xz:p.xy;n=fbm(u*vec2(4.,38.));c*=.72+.5*n;ro=.42;}
 else if(mat==4){vec3 e=fwidth(p);float a=an.x>.7?fbm(vec2(p.y*30.,p.z*2.+p.y*4.)):an.y>.7?fbm(vec2(p.x*34.+p.z*.6,p.z*2.4)):fbm(vec2(p.x*28.,p.y*2.));vec3 cell=floor(p*vec3(9.,9.,.7));c*=.74+.42*a;float kn=smoothstep(.075,.02,length(fract(q*vec2(1.3,1.1)+h3(cell))-.5));c*=1.-.45*kn;ro=.8;}
 else if(mat==5){vec2 u=q*17.;vec2 i=floor(u);float a=h2(i),b=h2(i+3.1);n=n2(vec2(u.x*cos(a*6.)+u.y*sin(a*6.),u.y*cos(a*6.)-u.x*sin(a*6.))*vec2(1.,5.));c*=.68+.35*a+.22*n;ro=.72;}
 else if(mat==6){n=fbm(q*9.)*.6+n2(q*60.)*.4;c*=.62+.6*n;ro=1.;spec=.2;bn=vec3(n2(q*22.)-.5,0.,n2(q*22.+9.)-.5)*.7;}
 else if(mat==7){float h=.115,y=fract(p.z/h);if(an.z<.6){c*=.82+.2*y;c*=1.-.75*smoothstep(.09,.0,y);c*=.96+.08*n2(vec2((p.x+p.y)*3.,p.z*90.));bn.z=-.35;}ro=.6;}
 else if(mat==8){float w=.32,h=.14;vec2 u=vec2(p.y,p.x*1.17);float r=floor(u.y/h),x=u.x/w+h1(r)*3.;c*=.6+.7*h2(vec2(floor(x*2.),r));c*=1.-.6*ln(u.y/h,.05);ro=.9;}
 else if(mat==9){n=n2(p.xy*7.+p.z*5.);float g=h3(floor(p*340.));c*=.95+.05*n;ro=.65;bn=vec3(n2(p.xy*16.)-.5,n2(p.xy*16.+5.)-.5,0.)*.22;if(uProbe<.5&&g>.993)em+=vec3(.35,.45,.6)*lum(texelFetch(uLS,ivec2(0),0).rgb+.4)*step(.82,h1(g*999.+floor(uT*1.5)))*.5;T=uRoomT[0]-1.;}
 else if(mat==10){float z=p.z+.18*n2(vec2(p.x*.55+p.y,2.))+.06*n2(vec2(p.x*2.7+p.y,7.));vec3 A=vec3(.060,.034,.020),B=vec3(.17,.098,.052),C=vec3(.26,.165,.088),D=vec3(.145,.125,.105);c=mix(D,C,smoothstep(-3.65,-3.45,z));c=mix(c,B,smoothstep(-2.25,-1.95,z));c=mix(c,A,smoothstep(-.93,-.82,z));n=fbm(q*3.3)*.6+n2(q*23.)*.25+n2(q*71.)*.15;c*=.45+1.05*n;vec2 g=q*6.5,i=floor(g);float s=h2(i);float k=smoothstep(.34*s,.26*s,length(fract(g)-.5+.25*(vec2(h2(i+2.),h2(i+5.))-.5)));c=mix(c,vec3(.17,.14,.115)*(.5+s),k*step(.8,s)*.8);c+=.02*smoothstep(-3.5,-4.2,z)*n2(q*vec2(2.,14.));ro=.95;spec=.3;T=mix(uRoomT[0],10.,smoothstep(-.4,-2.6,p.z));}
 else if(mat==11){n=n2(q*150.);c*=.65+.8*n;float w=smoothstep(.45,.7,fbm(p.xy*vec2(1.4,.5)));c=mix(c,vec3(.55,.6,.68),w*.35*step(.5,an.z));ro=mix(.5,.85,n);if(an.z>.7){float l=smoothstep(.07,.05,abs(p.x-12.3))*step(.45,fract(p.y*.18));c=mix(c,vec3(.6,.42,.08),l*.7);}T=uRoomT[0]+1.;}
 else if(mat==12){vec2 u=q/vec2(.4,.2);float r=floor(u.y);u.x+=.5*mod(r,2.);float e=max(ln(u.x,.012),ln(u.y,.024));n=fbm(q*14.);c*=.72+.4*n+.12*h2(vec2(floor(u.x),r));c=mix(c,vec3(.32,.31,.29)*(.7+.4*n),e);ro=.95;T-=3.5;}
 else if(mat==13){n=fbm(q*5.);c*=.66+.5*n+.12*n2(q*60.);ro=.6+.3*n;T-=3.;}
 else if(mat==39){vec2 g=q*24.;vec2 i=floor(g);c*=.4+.9*h2(i)*smoothstep(.6,.2,length(fract(g)-.5));ro=.9;}
 else if(mat==14){float w=.2;vec2 u=q/w;float e=max(ln(u.x,.012),ln(u.y,.012));vec2 i=floor(u);c*=.86+.2*h2(i)+.1*fbm(q*7.);if(vC.r<.4)c=mix(c,lin(vec3(.88,.86,.8)),step(.5,mod(i.x+i.y,2.)));c=mix(c,vec3(.33,.32,.3),e*.8);ro=mix(.13,.8,e);}
 else if(mat==15){vec2 u=q/vec2(.15,.075);float r=floor(u.y);u.x+=.5*mod(r,2.);float e=max(ln(u.x,.012),ln(u.y,.024));vec2 i=vec2(floor(u.x),r);c*=.84+.24*h2(i);c=mix(c,vec3(.55),e*.75);ro=mix(.1,.8,e);bn=(vec3(h2(i+1.),h2(i+2.),h2(i+3.))-.5)*.05;}
 else if(mat==16){n=n2(q*170.)*.6+n2(q*37.)*.4;c*=.72+.5*n;ro=1.;spec=.15;}
 else if(mat==17){n=n2(vec2(q.x*420.,q.y*60.))*.5+n2(vec2(q.x*60.,q.y*420.))*.5;if(fw>.004)n=.5;c*=.84+.32*n;ro=.95;spec=.3;c+=lin(vC.rgb)*pow(1.-max(dot(N,Vw),0.),3.)*.35;}
 else if(mat==37){vec2 u=q*vec2(90.,70.);n=.5+.5*sin(u.x)*sin(u.y+sin(u.x*.5)*1.5);if(fw>.008)n=.6;c*=.68+.45*n;ro=1.;spec=.2;}
 else if(mat==18){ro=.22;} else if(mat==19){me=1.;ro=.09;c=max(c,vec3(.7));if(vC.r>.99&&vC.b>.99){ro=.015;c=vec3(.88);}}
 else if(mat==20){me=1.;n=n2(q*vec2(9.,300.));ro=.26+.14*n;c*=.8+.2*n;}
 else if(mat==21){me=1.;ro=.25;} else if(mat==30){me=1.;ro=.2;} else if(mat==22){ro=.35;}
 else if(mat==23){float e=an.z>.7?.5:1.;if(an.z>.7)c=vec3(.7,.65,.52)*(.7+.3*n2(q*300.));else c*=.85+.4*step(.86,fract(p.z*17.+c.r*7.))+.0;ro=.55;}
 else if(mat==24){em=c*(layer>3.5&&vK.w<.5&&vI<=0.?1.:vI)*2.6;float f=max(dot(N,Vw),0.);em*=.55+.6*f;c*=.3;if(room<.5)em=c*8.;else if(c.b>c.r*2.)em*=uG[15].x;T+=38.*vI;}
 else if(mat==25){vec2 u=vQ;u=vec2(p.x,p.z);if(uTv>.0&&room<1.5){u=vec2((p.x+4.31)/1.42,(p.z-.82)/.79);em=tv(u,uT)*uTv;}else if(room>7.5){u=vec2((p.x-3.535)/.57,(p.z-3.575)/.32);em=(mix(vec3(.05,.02,.12),vec3(.3,.1,.5),u.y)+vec3(.1,.8,.9)*step(.7,h2(floor(u*vec2(30.,16.)+vec2(0.,floor(uT*3.)))))*step(u.x,.6)+vec3(1.,.4,.1)*smoothstep(.12,.1,length((u-vec2(.78,.55))*vec2(1.7,1.))))*uG[15].w;}c=vec3(.01);ro=.12;T+=9.*uTv;}
 else if(mat==27){n=fbm(q*2.2+fbm(q*3.)*1.6);float v=smoothstep(.05,.0,abs(n-.5));c=mix(c*(.93+.1*n2(q*40.)),vec3(.38,.37,.38),v*.35);ro=.11;}
 else if(mat==28){vec2 u=q;float b=.0;vec2 g=floor(u/.02);float m=step(.5,fract(length(floor(mod(u*4.,2.)-1.+.0)+0.)+0.));float d=abs(fract(u.x*1.6)-.5)+abs(fract(u.y*1.6)-.5);float k=smoothstep(.02,.0,abs(d-.36)-.03)+smoothstep(.02,.0,abs(d-.16)-.02);c=mix(c,lin(vec3(.9,.82,.66)),clamp(k,0.,1.)*.75);c=mix(c,lin(vec3(.12,.17,.24)),smoothstep(.09,.07,d)*.8);n=n2(u*vec2(260.,120.));c*=.72+.45*n;ro=1.;spec=.15;}
 else if(mat==29){ro=.5;c*=.8+.3*n2(p.xz*40.);if(room<.5){T=uRoomT[0];spec=.3;ro=.9;}}
 else if(mat==31){c*=.88+.16*n2(q*vec2(8.,130.));ro=.85;if(room>8.5&&p.y>4.6&&p.x>4.3){vec2 g=fract(q*39.)-.5;c*=1.-.75*smoothstep(.2,.12,length(g));}}
 else if(mat==33){n=fbm(q*vec2(24.,5.));c*=.5+.9*n;ro=.95;T=uRoomT[0];}
 else if(mat==36){ro=.3;c*=.97+.05*n2(q*4.);}
 else if(mat==38){ro=.8;float l=step(.35,fract(q.y*70.))*step(.3,n2(q*vec2(210.,70.)));c*=1.-.7*l*.6;}
 else if(mat==40){ro=.45;}
 else if(mat==32){if(room>8.5&&room<9.5&&(vP.y<0.||vP.y>4.62||abs(vP.x)>6.02))discard;ro=.04;c*=.35;float rp=n3(vec3(p.xy*16.,uT*2.4)),r2=n3(vec3(p.xy*34.+4.,uT*4.));bn=vec3(rp-.5,r2-.5,0.)*(.10+.7*uGlow);if(room>8.5){rp=n3(vec3(p.xy*5.,uT*1.6));r2=n3(vec3(p.yx*7.+4.,uT*2.2));bn=vec3(rp-.5,r2-.5,0.)*(.03+.16*uGlow);}if(room<.5&&uGlow<.01){c=vC.rgb*.25;bn*=0.;}}
 else if(mat==34){float f=n3(vec3(p*36.-vec3(0.,uT*9.,uT*7.)));em=mix(vec3(.08,.22,1.5),vec3(.5,.75,2.),f)*uGlow*1.6;c=vec3(0);if(uGlow<.02)discard;T=600.;}
 else if(mat==35){em=mix(vec3(1.,.07,.005),vec3(1.,.42,.08),uGlow)*uGlow*uGlow*6.;c=vec3(.04);T=20.+260.*uGlow;}
 float tubeE=0.;
 if(mode>1.5){vec4 m=texelFetch(uSt,ivec2(0,int(vQ.y+.5)),0);float len=m.x,ph=m.y,act=m.z;vec4 v=st(vQ.y+.5,vQ.x,len);int sys=int(m.w+.5);float foc=uSys[sys];float s=vQ.x-ph;
  if(sys==0||sys==1||sys==7){float t=clamp((v.x-6.)/48.,0.,1.);vec3 w=warm(t);float k=.55+.45*sin(s*20.)*.5+.5*n2(vec2(s*9.,vQ.y*7.));em=w*(act*(.42+1.15*k*k)+foc*.16);c=mix(c,w*.6,.25+.4*act);if(sys==7)c=lin(vC.rgb)*.5+w*.12*act;ro=.3;T=v.x;tubeE=act;}
  else if(sys==2||sys==3){float f=v.x;float vert=1.-abs(dot(normalize(cross(dFdx(vP),dFdy(vP))),vec3(0,0,1)));float h=N.z;vec3 wat=mix(vec3(.10,.42,.78),vec3(.02,.80,.62),clamp(v.w*1.3,0.,1.));float hz=v.z;float lvl=f*2.-1.+.10*sin(s*17.)*f+.06*sin(s*41.+uT*5.);float wet=hz>.5?smoothstep(lvl+.10,lvl-.10,h)*step(.012,f):smoothstep(.62-f*1.2,.98-f*1.2,n2(vec2(s*5.,atan(N.y,N.x)*2.2+vQ.y))+.18*f)*step(.012,f);float rim=hz>.5?smoothstep(.14,.0,abs(h-lvl))*step(.012,f)*step(f,.96):0.;float fr=pow(1.-clamp(dot(N,Vw),0.,1.),2.);c=mix(c*.42,wat*.5,wet*.9);c+=vec3(.25)*fr;em=wat*(wet*(.55+.5*n2(vec2(s*8.,h*3.)))*(.35+.85*min(1.,v.y*1.4)))+wat*rim*1.2+foc*wat*.10;ro=.12;tubeE=wet*(.25+.75*min(1.,v.y*2.));T=mix(uRoomT[int(room)],v.w>.5?21.:26.,wet);}
  else if(sys==4){float a=min(act,1.);em=vec3(1.,.72,.18)*a*(.35+.9*smoothstep(.55,1.,sin(s*26.)*.5+.5))+foc*vec3(1.,.72,.18)*.09;ro=.4;tubeE=a;}
  else if(sys==6){float a=act;vec3 w=mix(vec3(1.,.66,.20),vec3(1.,.10,.02),clamp(v.x,0.,1.));float k=pow(.5+.5*sin(s*23.),7.);float b=smoothstep(0.,.06,a)*(.30+.85*min(1.,sqrt(a)));em=w*b*(.32+2.4*k)+foc*w*.14*smoothstep(.0,.02,m.z+.021);ro=.5;tubeE=b;T+=v.x*46.+6.*a;}
  else {me=1.;ro=.32;float rib=.5+.5*sin(vQ.x*60.);bn=normalize(vec3(.01))*0.;c*=.72+.2*n2(q*30.)-.12*smoothstep(.9,1.,rib);T=mix(T,v.x,.85);}
  float any=0.;for(int i=0;i<7;i++)any=max(any,uSys[i]);if(sys==2||sys==3)em*=1.+1.7*foc;if(sys==6)em*=1.+2.6*foc;if(sys!=5)em*=1.-.72*any*(1.-foc);
  if(uGhost>.5){if(sys==6)tubeE*=foc;o=vec4(em*.30*tubeE,1.);return;}
 }else if(mat==43){me=1.;ro=.32;c*=.75+.2*n2(q*30.);T=mix(T,uRoomT[9]+20.*uSys[5],.8);}
 if(length(bn)>0.)N=normalize(N+bn);
 vec3 E;if(mode>.5&&mode<1.5){vec3 m=dc(texture(uLM,vQ).rgb);E=dc(texture(uLA,vQ).rgb)*vI+m.r*vC2+m.g*vC3+m.b*vC4+dc(texture(uLS,vQ).rgb)*uG[14].w;}else E=vE;E=max(E,vec3(0));
 if(uTherm>.5){if(mat!=34&&mat!=35){T+=min(lum(E)*2.6,7.)-1.1;if(room>.5&&(mode<1.5)){float ex=smoothstep(5.6,6.05,abs(p.x))+smoothstep(4.45,4.63,p.y)*step(-.3,p.z);T-=ex*4.5*smoothstep(-5.,20.,T-uRoomT[0]);if(layer<1.5&&layer>.5&&ex>.3){float a=an.x>.7?p.y-.19:p.x+6.18;T-=1.4*smoothstep(.07,.03,abs(fract(a/.4064)-.05)*.4064);}}if(mat==26)T=mix(uRoomT[0],uRoomT[int(room)],.4);}float t=(T+7.)/48.;t=t<.55?t:.55+(1.-exp(-(t-.55)*1.5))*.45;o=vec4(heat(t)*(.9+.1*max(dot(N,Vw),0.))*1.15+vGl*.15,1.);if(layer>2.5&&layer<3.5)o.a=.4;if(layer>4.5)o.a=.85;return;}
 vec3 R=reflect(-Vw,N);float nv=clamp(dot(N,Vw),0.,1.);vec3 F0=mix(vec3(.04),c,me);vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);vec3 re;
 if(uProbe>.5){o=vec4(c*E*(1.-.6*me)+em,1.);return;}
 if(room<.5||uRm<.5){re=ro<.5?sky(normalize(vec3(R.xy,abs(R.z)+.02)))*uSkyI:mix(vec3(.06,.08,.14),vec3(.09,.10,.17),R.z*.5+.5);re*=.9;}
 else{vec3 iv=1./(R+step(abs(R),vec3(1e-4))*1e-4),a=(uB0-vP)*iv,b=(uB1-vP)*iv,mx=max(a,b);float t=min(min(mx.x,mx.y),mx.z);vec3 d=vP+R*max(t,0.)-uBc;re=textureLod(uCube,d,ro*5.6).rgb;}
 float so=clamp(lum(E)*2.2+.12,0.,1.);so=mix(so,1.,me*.5);vec3 col=c*(1.-me)*E*(1.-F)+re*F*spec*so*(ro>.85?.4:1.)+em;
 if(me>.5)col+=c*E*.28;
 if(mat==26){float f=.05+.95*pow(1.-nv,5.);o=vec4(re*f*1.3+vec3(.01,.014,.02)*E,clamp(f+.06,0.,1.));if(vGl>0.)o.rgb+=.05;return;}
 if(mat==32){vec3 dp=vC.rgb*vC.rgb;col=mix(dp*E*.7,re,.08+.9*pow(1.-nv,4.))+dp*uGlow*.25*E;}
 col+=edge*vec3(1.,.93,.8)*.9;if(vGl>0.)col+=(.10+.45*pow(1.-nv,2.))*vec3(1.,.86,.6)*(.55+.2*sin(uT*5.));
 if(room<.5){float d=length(uEye.xy-vP.xy);float f=1.-exp(-max(0.,vP.y-6.)*.035);col=mix(col,vec3(.075,.085,.14)*uSkyI,f*.8);}
 col=clamp(col,vec3(0),vec3(60.));float al=1.;if(layer>4.5)al=uAlpha;o=vec4(col*al,al);}`;
const VQ = GL_COMMON + `out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,1.,1.);}`;
const FS_SKY = GL_COMMON + `in vec2 u;out vec4 o;uniform mat4 uIV;uniform vec3 uEye;uniform float uSkyI,uTherm;void main(){vec4 a=uIV*vec4(u*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);if(uTherm>.5){o=vec4(heat(.02+.05*(1.-max(d.z,0.))),1.);return;}vec3 c=sky(vec3(d.xy,max(d.z,.0)));if(d.z<0.)c=mix(c,vec3(.028,.032,.055),smoothstep(0.,-.22,d.z));o=vec4(c*uSkyI,1.);}`;
// sprites: water drops, warm air, steam, sparks. Each one a soft streak
const VS_SPR = GL_COMMON + `layout(location=0)in vec4 iP;layout(location=1)in vec4 iC;layout(location=2)in vec4 iV;uniform mat4 uVP;uniform vec3 uEye;out vec2 u;out vec4 c;out float soft;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 f=normalize(uEye-iP.xyz),v=iV.xyz;float l=length(v);vec3 a=l>1e-4?v/l:normalize(cross(f,vec3(0,0,1)));vec3 b=normalize(cross(f,a));vec3 p=iP.xyz+b*q.x*iP.w+a*q.y*(iP.w+l*.5);u=q;c=iC;soft=iV.w;gl_Position=uVP*vec4(p,1.);}`;
const FS_SPR = GL_COMMON + `in vec2 u;in vec4 c;in float soft;out vec4 o;uniform float uK;void main(){float r=dot(u,u);if(r>1.)discard;float a=soft>.5?pow(1.-r,2.):smoothstep(1.,.3,r);o=vec4(c.rgb*a,c.a*a)*uK;}`;
const VS_SNOW = GL_COMMON + `uniform mat4 uVP;uniform float uT;uniform vec3 uEye;uniform vec2 uPx;out vec2 u;out float a;void main(){float i=float(gl_InstanceID);vec3 h=vec3(h1(i+.5),h1(i*1.7+9.),h1(i*2.3+4.));vec3 p=vec3(-14.+32.*h.x,-5.+22.*h.y,0.);float sp=.55+.5*h1(i*3.1);p.z=mod(h.z*14.-uT*sp,14.)-1.2;p.x+=.35*sin(uT*.6+i)+.3*sin(uT*.23+i*2.);p.y+=.25*cos(uT*.5+i*1.3);a=1.;float roof=5.6+(6.2-abs(p.x))*.62;if(abs(p.x)<6.75&&p.y>-.05&&p.y<5.2&&p.z<roof)a=0.;a*=smoothstep(1.2,3.5,length(p-uEye));if(p.y<0.&&p.z<-.4)a*=smoothstep(-1.2,-.4,p.z);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;u=q;vec4 c=uVP*vec4(p,1.);float s=(.011+.014*h1(i*5.))*(p.y<0.?.8:1.);vec2 r=max(vec2(s)*uPx/c.w,vec2(0.0009,.0009*uPx.y/uPx.x));a*=min(1.,s*uPx.y/c.w/.0016)*.8;c.xy+=q*r*c.w;gl_Position=a<.01?vec4(2,2,2,1):c;}`;
const FS_SNOW = GL_COMMON + `in vec2 u;in float a;out vec4 o;uniform float uSkyI;void main(){float r=dot(u,u);if(r>1.)discard;o=vec4(vec3(.42,.47,.60)*uSkyI*a*(1.-r),a*(1.-r)*.6);}`;
const FS_DOWN = GL_COMMON + `in vec2 u;out vec4 o;uniform sampler2D uX;uniform vec2 uD;uniform float uC;void main(){vec3 s=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)*.075);vec3 c=clamp(texture(uX,u+uD*float(i)).rgb,vec3(0),vec3(40.));if(uC>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.9,l);}s+=c*k;w+=k;}o=vec4(s/w,1.);}`;
const FS_OUT = GL_COMMON + `in vec2 u;out vec4 o;uniform sampler2D uX,uB1,uB2,uB3;uniform float uE,uTm,uTherm,uVg;uniform vec2 uR;
vec3 tone(vec3 x){x=mat3(.842479,.0423282,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879142)*x;x=clamp((log2(max(x,vec3(1e-6)))+12.47393)/16.5,0.,1.);vec3 a=x*x,b=a*a;x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;
 float l=dot(x,vec3(.2126,.7152,.0722));x=pow(max(x,0.),vec3(1.22));x=l+(x-l)*1.24;x=mat3(1.19688,-.0528969,-.0529716,-.0980209,1.1519,-.0980434,-.0990297,-.0989612,1.15107)*x;return pow(clamp(x,0.,1.),vec3(1.));}
void main(){vec3 c=texture(uX,u).rgb;vec3 b=texture(uB1,u).rgb*.34+texture(uB2,u).rgb*.32+texture(uB3,u).rgb*.30;c+=b*(uTherm>.5?.15:.40);vec2 q=(u-.5)*vec2(1.,.92);c*=1.-uVg*smoothstep(.25,.95,length(q)*1.25);if(uTherm>.5)c=pow(clamp(c,0.,1.),vec3(1./2.2));else c=tone(c*uE);c+=(h2(u*uR+uTm)-.5)*.014;o=vec4(c,1.);}`;
