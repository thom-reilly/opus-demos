const COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const VS = COMMON + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in uint aM; layout(location=3) in float aA;
uniform mat4 uVP; uniform vec4 uX; uniform vec3 uLo, uS; uniform float uLift, uMir;
out vec3 vW, vO, vN; out float vA; flat out uint vM;
void main(){ vO = uLo + aP*uS; vN = aN; vM = aM; vA = aA; vec3 p = vO; vW = vec3(p.x*uX.z-p.y*uX.w+uX.x, p.x*uX.w+p.y*uX.z+uX.y, p.z+uLift); gl_Position = uVP*vec4(vW,1.); }`;
// springs: centre lines come from solved tables, blended between two rows
const VSR = COMMON + `
uniform sampler2D uTab; uniform float uRow; uniform vec3 uZ; uniform mat4 uVP; uniform vec4 uX; uniform float uLift; uniform int uMat;
out vec3 vW, vO, vN; out float vA; flat out uint vM;
vec2 P(int i){ int r=int(uRow); ivec2 s=textureSize(uTab,0); i=clamp(i,0,s.x-1); r=clamp(r,0,s.y-2); return mix(texelFetch(uTab,ivec2(i,r),0).xy,texelFetch(uTab,ivec2(i,r+1),0).xy,clamp(uRow-float(r),0.,1.)); }
void main(){ int seg=gl_VertexID/24, k=gl_VertexID%24, f=k/6, q=k%6; int e=(q==1||q==2||q==4)?1:0; int b=(q==2||q==4||q==5)?1:0; int i=seg+e;
  vec2 c=P(i), t=normalize(P(i+1)-P(i-1)); vec2 n=vec2(-t.y,t.x); float s,z; vec3 N;
  if(f==0){s=1.;z=float(b);N=vec3(n,0);} else if(f==1){s=-1.;z=float(b);N=vec3(-n,0);} else if(f==2){z=1.;s=float(b)*2.-1.;N=vec3(0,0,1);} else {z=0.;s=float(b)*2.-1.;N=vec3(0,0,-1);}
  vO=vec3(c+n*s*uZ.z*.5, mix(uZ.x,uZ.y,z)); vN=N; vA=f==2?.95:(f==3?.3:.55); vM=uint(uMat); vW=vec3(vO.x*uX.z-vO.y*uX.w+uX.x, vO.x*uX.w+vO.y*uX.z+uX.y, vO.z+uLift); gl_Position=uVP*vec4(vW,1.); }`;
const FS_DEPTH = COMMON + `void main(){}`;
const FS = COMMON + `
in vec3 vW, vO, vN; in float vA; flat in uint vM; out vec4 o;
uniform vec3 uEye; uniform vec4 uX; uniform float uL[36]; uniform mat4 uSM; uniform highp sampler2DShadow uSh; uniform sampler2D uPl, uSt; uniform float uOpen; uniform int uPart; uniform vec3 uSD;
#define PI 3.14159265
uint hu(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; }
float h1(int x,int y,int z){ return float(hu(uint(x)*0x8da6b343u^uint(y)*0xd8163841u^uint(z)*0xcb1ab31fu)>>8)/16777216.; }
float n2(float x,float y,int s){ float fx=floor(x),fy=floor(y); int i=int(fx),j=int(fy); x-=fx;y-=fy; x=x*x*(3.-2.*x); y=y*y*(3.-2.*y); float a=h1(i,j,s),b=h1(i+1,j,s),c=h1(i,j+1,s),d=h1(i+1,j+1,s); return a+(b-a)*x+(c-a)*y+(a-b-c+d)*x*y; }
float px; // object-space size of one pixel
float fade(float f){ return 1.-smoothstep(.25,.9,f*px); }
vec3 dn,T; float ax,ay; vec3 col,dif; int type;
void gr(vec3 al,vec3 n,float u,float v,float f,float amp,int s){ vec3 ac=cross(n,al); float g=0.; float a=fade(f*.23),b=fade(f),c=fade(f*2.7); if(a>0.)g+=.35*a*(n2(u*f*.23,v*f*.006,s+9)-.5); if(b>0.)g+=b*(n2(u*f,v*f*.012,s)-.5); if(c>0.)g+=.6*c*(n2(u*f*2.7,v*f*.03,s+5)-.5); dn+=ac*g*amp; T=al; ay=sqrt(ay*ay+amp*amp*.18*(1.-b)); }
void material(uint id,vec3 p,vec3 n,float cv){
  type=0; col=vec3(.77,.75,.73); ax=ay=.08; T=vec3(1,0,0); dn=vec3(0); dif=vec3(0); float r=length(p.xy)+1e-6, th=atan(p.y,p.x); vec3 er=vec3(p.xy/r,0), et=vec3(-p.y/r,p.x/r,0); float sm=n2(p.x*1.3+p.z,p.y*1.3,77);
  if(id==0u){ ax=ay=.05+.05*sm*sm; }
  else if(id==1u){ float x=p.x*.819+p.y*.574,y=-p.x*.574+p.y*.819,W=1.35,k=floor(x/W),u=x/W-k; vec3 ex=vec3(.819,.574,0),ey=vec3(-.574,.819,0); ax=.10;ay=.22; gr(normalize(ex+ey*(u-.5)*1.1),n,y+1.21*W*(u-.5)*(u-.5),x,34.,.10,int(k)*7+11); dn+=ex*(u-.5)*.34; col=vec3(.80,.785,.77); }
  else if(id==2u){ float S=.66,R=.485; float gy=p.y/(S*.866),gx=p.x/S; int by=int(floor(gy))+1; vec2 c=vec2(0); bool ok=false; int cd=0; for(int j=0;j<4&&!ok;j++){int iy=by-j; float off=(iy&1)!=0?.5:0.; int bx=int(floor(gx-off))+1; for(int i=0;i<3&&!ok;i++){int ix=bx-i; vec2 q=vec2((float(ix)+off)*S,float(iy)*S*.866)-p.xy; if(dot(q,q)<R*R){c=q+p.xy;ok=true;cd=ix*131+iy;}}}
    vec2 q=p.xy-c; float rr=length(q)+1e-5; vec3 e=vec3(q/rr,0),t=vec3(-q.y/rr,q.x/rr,0); ax=.13;ay=.28; gr(t,n,rr,atan(q.y,q.x)*.3,36.,.07,cd&255); dn+=e*(rr/R-.4)*.05*fade(1.); col=vec3(.33,.335,.34); }
  else if(id==3u){ ax=.10;ay=.24; gr(et,n,r,th*r,38.,.09,21); col=vec3(.96,.70,.49); }
  else if(id==4u){ ax=.10;ay=.25; gr(vec3(1,0,0),n,p.y+p.z*.7,p.x,26.,.10,31); col=vec3(.66,.645,.63); }
  else if(id==5u){ ax=.10;ay=.25; gr(er,n,th*17.,r,22.,.10,41); col=vec3(.68,.665,.65); }
  else if(id==6u){ ax=ay=.06+.04*sm; float k=(1.-cv)*(1.-cv); col=mix(vec3(.02,.085,.30),vec3(.14,.15,.34),k)*1.3; }
  else if(id==7u){ type=2; ax=ay=.03; }
  else if(id==8u){ ax=ay=.07+.05*sm; col=vec3(1.,.76,.40); }
  else if(id==9u){ ax=ay=.32; col=vec3(.72,.71,.70); }
  else if(id==10u){ ax=.08;ay=.15; gr(et,n,r+p.z,th*r,44.,.045,51); col=vec3(1.,.77,.45); }
  else if(id==11u){ ax=ay=.12; float k=pow(1.-cv,1.6); col=mix(vec3(.03,.13,.42),vec3(.24,.24,.46),k)*1.1; }
  else if(id==12u){ ax=.12;ay=.20; col=vec3(.50,.51,.53)*(.75+.35*n2(p.x*5.,p.y*5.,9)); }
  else if(id==13u){ type=3; ax=ay=.01; }
  else if(id==14u){ type=1; dif=vec3(.012,.013,.016); ax=.18;ay=.30; gr(er,n,th*15.,r,14.,.07,61); }
  else if(id==15u){ type=1; dif=vec3(.80,.79,.74); ax=ay=.35; }
  else if(id==16u){ type=1; dif=vec3(.020,.016,.014); ax=ay=.32; float f=fade(1.1); if(f>0.){ vec2 c=p.xy*1.5; float b1=9.,b2=9.; vec2 bv=vec2(0); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ int ix=int(floor(c.x))+i,iy=int(floor(c.y))+j; vec2 d=vec2(float(ix)+h1(ix,iy,1),float(iy)+h1(ix,iy,2))-c; float l=dot(d,d); if(l<b1){b2=b1;b1=l;bv=d;}else if(l<b2)b2=l; } float e=1.-clamp((sqrt(b2)-sqrt(b1))*3.,0.,1.); dn=vec3(bv,0)*(-.35-1.1*e*e)*f; dif*=1.2-.7*e*f; } }
  else if(id==17u){ type=1; dif=vec3(.30,.28,.25); ax=ay=.5; }
  else if(id==18u){ type=1; float h=0.,a=.5; vec2 q=p.xy*.05; for(int i=0;i<4;i++){h+=a*n2(q.x,q.y,91+i);q=q*2.03+3.7;a*=.5;} float hz=clamp((h-.42)*4.,0.,1.); dif=vec3(.0035,.0038,.0045)*1.5; ax=ay=.03+.13*hz; dn=vec3(n2(p.x*.09,p.y*.09,7)-.5,n2(p.x*.09,p.y*.09,8)-.5,0)*.010; }
  else if(id==19u){ type=4; ax=ay=.02; }
  else if(id==21u){ float a=th*96.+sin(r*9.)*1.6; float f=fade(9.); dn=(et*cos(a)*.16+er*cos(a)*cos(r*9.)*.12)*f; T=er; ax=.09;ay=.13+.1*(1.-f); col=vec3(.97,.69,.47); }
  else if(id==22u){ ax=.10;ay=.24; gr(et,n,r,th*r,30.,.08,71); col=vec3(.34,.33,.33); }
  else if(id==23u){ ax=.08;ay=.18; gr(et,n,r+p.z*.8,th*r,30.,.05,81); col=vec3(.70,.685,.67); }
  else if(id==24u){ ax=ay=.045; col=vec3(.68,.665,.65); }
  else if(id==25u){ ax=.16;ay=.28; gr(et,n,p.z,th*r,40.,.08,83); col=vec3(.95,.68,.46); }
  else if(id==26u){ ax=.08;ay=.20; gr(et,n,r,th*r,30.,.075,91); col=vec3(.98,.71,.48); }
  else if(id==27u){ ax=.07;ay=.16; gr(et,n,p.z,th*r,26.,.05,93); col=vec3(.98,.71,.48); } }
// softboxes: rays are tested against the real rectangles, edges blur with roughness
vec3 boxes(vec3 P,vec3 d,float ro,float sh){ vec3 L=vec3(0); for(int i=0;i<4;i++){ int k=i*9; vec3 c=vec3(uL[k],uL[k+1],uL[k+2])-P,u=vec3(uL[k+3],uL[k+4],uL[k+5]); float hv=uL[k+6]; vec3 n=normalize(cross(u,vec3(0,0,1))); vec3 cc=vec3(uL[k],uL[k+1],uL[k+2]); vec3 f=normalize(-cc); vec3 v=normalize(cross(f,u)); vec3 nn=normalize(cross(u,v)); float dnn=dot(d,nn); if(abs(dnn)<1e-4)continue; float t=dot(c,nn)/dnn; if(t<0.)continue; vec3 q=d*t-c; float hu_=length(u); float a=abs(dot(q,u)/hu_)/hu_, b=abs(dot(q,v))/hv; float wa=.22+ro*t*1.4/hu_, wb=.22+ro*t*1.4/hv; float e=smoothstep(1.+wa,1.-min(wa,1.),a)*smoothstep(1.+wb,1.-min(wb,1.),b); e*=min(1.,1./(max(wa,.7)*.55+.62)/(max(wb,.7)*.55+.62)*1.0); vec3 E=i==0?vec3(1,.965,.92)*uL[7]:i==1?vec3(.78,.89,1.)*uL[16]:i==2?vec3(1,.80,.60)*uL[25]:vec3(1)*uL[34]; L+=E*e*(i==0?sh:mix(sh,1.,.7)); } return L; }
vec3 irr(vec3 P,vec3 N,float sh){ vec3 L=vec3(0); for(int i=0;i<4;i++){ int k=i*9; vec3 cc=vec3(uL[k],uL[k+1],uL[k+2]); vec3 c=cc-P; float d2=dot(c,c); c/=sqrt(d2); float A=4.*length(vec3(uL[k+3],uL[k+4],uL[k+5]))*uL[k+6]; vec3 E=i==0?vec3(1,.965,.92)*uL[7]:i==1?vec3(.78,.89,1.)*uL[16]:i==2?vec3(1,.80,.60)*uL[25]:vec3(1)*uL[34]; L+=E*A*max(0.,dot(N,c))/d2*(i==0?sh:.8); } return L/PI; }
// what a reflection sees when it misses the lights
vec3 room(vec3 P,vec3 d,vec3 tint){ vec3 sky=vec3(.055,.06,.07)*(.35+.65*max(d.z,0.)); if(uPart==1){ vec3 fl=mix(vec3(.17,.145,.12),tint*.35,.5)*(.35+.65*smoothstep(1.,-.6,d.z)); return mix(fl,sky*1.4,smoothstep(-.05,.45,d.z)); } return mix(vec3(.012,.012,.013),sky,smoothstep(-.1,.2,d.z)); }
vec3 look(vec3 P,vec3 d,float ro,float ao,float sh,vec3 tint){ float so=clamp(ao*1.5-.25+.35*max(d.z,0.),0.,1.); if(uPart==1){ // case wall blocks low light inside the movement
     float hz=d.z/max(length(d.xy),1e-3); vec2 q=P.xy; float b=dot(q,normalize(d.xy+1e-5)); float dist=-b+sqrt(max(b*b+16.*16.-dot(q,q),0.)); so*=smoothstep(-.15,.25,P.z+hz*dist-4.6+uOpen*30.); }
  return boxes(P,d,ro,sh)*so+room(P,d,tint)*(.35+.65*ao); }
const vec2 PD[12]=vec2[12](vec2(-.326,-.406),vec2(-.84,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.48),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float shadow(vec3 P,vec3 N){ vec4 q=uSM*vec4(P+N*.05,1.); vec3 s=q.xyz*.5+.5; if(any(lessThan(s,vec3(0)))||any(greaterThan(s,vec3(1))))return 1.; float a=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); float r=0.; for(int i=0;i<12;i++)r+=texture(uSh,vec3(s.xy+R*PD[i]*.0055,s.z-.0006)); return r/12.; }
void main(){
  vec3 V=normalize(uEye-vW); vec3 nO=normalize(vN); px=length(fwidth(vO))*.7; float c=uX.z,s=uX.w; 
  vec3 Nw=vec3(nO.x*c-nO.y*s,nO.x*s+nO.y*c,nO.z); if(dot(Nw,V)<0.&&vM!=7u&&vM!=13u){ Nw=normalize(Nw-V*dot(Nw,V)*1.02);} 
  material(vM,vO,nO,abs(dot(Nw,V))); float ao=vA; if(vM==2u||(vM==22u&&abs(vO.z)<1.1&&uPart==1&&nO.z>.5&&length(vO.xy)<13.))ao=mix(texture(uPl,vO.xy/30.+.5).r,1.,uOpen*.7); if(vM==18u)ao=texture(uSt,vO.xy/130.+.5).r;
  if(uPart==1)ao=mix(ao,1.,uOpen*.35);
  vec3 n=normalize(nO+dn); vec3 N=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z); if(dot(N,V)<.03)N=normalize(N+V*(.04-dot(N,V))); vec3 Tt=vec3(T.x*c-T.y*s,T.x*s+T.y*c,T.z); Tt=Tt-N*dot(N,Tt); if(dot(Tt,Tt)<1e-5)Tt=cross(N,vec3(0,0,1)); Tt=normalize(Tt+1e-6); vec3 B=cross(N,Tt);
  float sh=shadow(vW,Nw); float nv=max(dot(N,V),.02);
  // curvature seen in one pixel also widens the highlight, which keeps thin edges from sparkling
  float cur=min(length(fwidth(nO))*.35,.35); ax=sqrt(ax*ax+cur*cur*.25); ay=sqrt(ay*ay+cur*cur*.25);
  vec3 C=vec3(0); float al=1.;
  if(type==0||type==1){ vec3 sp=vec3(0); float w=0.; float R0=ax*.8+.012; for(int i=-3;i<=3;i++){ float k=float(i)*.62; float g=1./((1.+k*k)*(1.+k*k)); if(abs(ay-ax)<.02&&abs(i)>1)continue; vec3 H=normalize(N+B*k*ay); vec3 d=reflect(-V,H); if(dot(d,Nw)<0.)d=normalize(d-Nw*dot(d,Nw)*1.9); sp+=g*look(vW,d,R0+ay*.22,ao,sh,col); w+=g; } sp/=w;
    if(type==0){ vec3 F=col+(1.-col)*pow(1.-nv,5.)*(1.-.6*ay); C=sp*F; }
    else { float F=.04+.96*pow(1.-nv,5.)*(1.-min(ax*1.8,.9)); if(vM==18u){ vec3 d=reflect(-V,N); // the watch's own reflection in the stone
        vec2 a=vW.xy,b=d.xy; float qa=dot(b,b),qb=dot(a,b),qc=dot(a,a)-19.6*19.6; float D=qb*qb-qa*qc; if(D>0.&&qa>1e-6){ float t=(-qb-sqrt(D))/qa; float z=vW.z+d.z*t; if(t>0.){ float cv=smoothstep(4.8+ax*t*.6,3.8-ax*t*.6,z); vec3 cn=normalize(vec3(a+b*t,0.)); vec3 r2=reflect(d,cn); sp=mix(sp,(boxes(vW+d*t,r2,.15,1.)+room(vW,r2,vec3(.5)))*.62,cv); } } }
      C=sp*F+dif*(irr(vW,N,sh)*ao+vec3(.05)*ao); } }
  else if(type==2){ if(dot(N,V)<0.)N=-N; float F=.077+.92*pow(1.-nv,5.); vec3 r=reflect(-V,N), t=refract(-V,N,1./1.77); vec3 t2=t; t2.z=abs(t2.z); vec3 t3=reflect(t,vec3(normalize(t.xy+1e-4),0)); t3.z=abs(t3.z); vec3 in_=look(vW,normalize(t2+vec3(.3,.2,0)),.25,1.,sh,vec3(.5))*.10+look(vW,normalize(t3),.2,1.,sh,vec3(.5))*.13+irr(vW,vec3(0,0,1),sh)*.045+.05; C=look(vW,r,.04,ao,sh,vec3(.3,.05,.06))*F+in_*vec3(.92,.035,.10)*(.4+.6*ao); }
  else if(type==3){ N=dot(N,V)<0.?-N:N; float F=(.075+.92*pow(1.-nv,5.))*mix(.05,.75,pow(1.-nv,3.)); vec3 r=reflect(-V,N); C=boxes(vW,r,.01,1.)*F*vec3(.72,.82,1.15); al=clamp(F*.6,0.,1.); o=vec4(C,al); return; }
  else { float F=.02+.98*pow(1.-nv,5.); vec3 r=reflect(-V,N),t=refract(-V,N,1./1.33); vec3 g=reflect(t,vec3(0,0,1)); C=(boxes(vW,r,.02,sh)+room(vW,r,vec3(.1)))*F; vec3 L=normalize(vec3(uL[0],uL[1],uL[2])); float cs=pow(max(0.,dot(normalize(vec3(-N.xy,.35)),L)),6.); C+=vec3(.05,.047,.043)*cs+boxes(vW,g,.05,1.)*.012; }
  o=vec4(C,1.); }`;
const VSQ = COMMON + `out vec2 u; void main(){ u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; gl_Position=vec4(u*2.-1.,0,1); }`;
const FS_BLUR = COMMON + `in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uD; uniform float uC; void main(){ vec3 s=vec3(0); float w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/14.); vec3 c=texture(uT,u+uD*float(i)).rgb; if(uC>0.){ c=min(c,vec3(12.)); c*=smoothstep(.7,2.6,max(c.r,max(c.g,c.b))); } s+=c*g; w+=g; } o=vec4(s/w,1); }`;
// depth of field: gathers a disc sized by each pixel's distance from the focus plane
const FS_DOF = COMMON + `in vec2 u; out vec4 o; uniform sampler2D uT,uZ; uniform vec4 uF; uniform vec2 uR; float coc(vec2 p){ float z=texture(uZ,p).r*2.-1.; float d=2.*uF.z*uF.w/(uF.w+uF.z-z*(uF.w-uF.z)); return clamp((d-uF.x)/d*uF.y,-1.,1.); }
void main(){ float c0=coc(u); vec3 s=texture(uT,u).rgb; float w=1./(c0*c0*3.+.12); s*=w; float a=6.283*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); const int K=48; float M=uR.y; for(int i=0;i<K;i++){ float r=sqrt((float(i)+.5)/float(K)); float t=float(i)*2.39996+a; vec2 q=u+vec2(cos(t),sin(t))*r*M*vec2(uR.x,1.); float c=coc(q); float e=c>c0+.02?min(abs(c),abs(c0)*1.5):abs(c); float k=smoothstep(r-.03,r+.07,e)/(e*e*3.+.12); s+=min(texture(uT,q).rgb,vec3(14.))*k; w+=k; } o=vec4(s/w,1); }`;
const FS_OUT = COMMON + `in vec2 u; out vec4 o; uniform sampler2D uT,uB,uB2; uniform float uE,uTm; 
vec3 tm(vec3 x){ x*=uE; mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081); return clamp(b*x,0.,1.); }
void main(){ vec3 c=texture(uT,u).rgb+texture(uB,u).rgb*.10+texture(uB2,u).rgb*.10; vec2 q=u-.5; c*=1.-.75*dot(q,q); c=tm(c); c=pow(c,vec3(1./2.2)); float g=fract(sin(dot(gl_FragCoord.xy+uTm,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(c+g*.012,1); }`;
