// Everything on screen: the room, the table, the wooden base, the glass and what you see through it.
// Every pow() gets a number that can't be negative: Apple's graphics chips turn a tiny negative into a hole in the picture.
window.makeDraw = function (cv, opt) {
  const W = makeGL(cv, opt); if (!W) return null; const { gl } = W, D = { W }, SH = opt.phone ? 1024 : 2048;
  const envFn = `const float PI=3.14159265;vec2 eq(vec3 d){return vec2(atan(d.x,-d.z)/(2.*PI)+.5,acos(clamp(d.y,-1.,1.))/PI);}
vec3 hue(float h){int k=int(h*6.);return k==0?vec3(1.,.12,.06):k==1?vec3(1.,.55,.14):k==2?vec3(.12,.85,.22):k==3?vec3(.10,.32,1.):k==4?vec3(1.,.72,.30):vec3(.95,.12,.42);}`;
  // the room behind the globe, painted once. soft=1: out of focus, for looking at. soft=0: sharp lights, for reflections
  const pEnv = W.prog(W.quad, W.noise + envFn + `in vec2 uv;out vec4 o;uniform float soft;
void main(){float a=(uv.x-.5)*2.*PI,p=uv.y*PI;vec3 d=vec3(sin(a)*sin(p),cos(p),-cos(a)*sin(p));float el=d.y;
vec3 c=mix(vec3(.030,.017,.011),vec3(.010,.007,.007),smoothstep(-.1,.9,el));c*=.8+.4*fbm(vec2(a*3.,p*3.));
// firelight from the right, blue evening window at the left
float f=length(vec2(a-1.75,(p-1.95)*1.25));c+=vec3(1.,.30,.07)*(.55*exp(-f*f*3.2)+.10*exp(-f*f*.7));
vec2 w=vec2(a+1.55,p-1.12);vec2 q=abs(w)-vec2(.36,.46);float e=max(q.x,q.y),s=soft>.5?.09:.012;float pane=smoothstep(s,-s,e)*(1.-.8*smoothstep(.03+s,.0,abs(w.x))*1.)*(1.-.8*smoothstep(.025+s,.0,abs(w.y+.08)));c+=pane*vec3(.16,.30,.62)*(soft>.5?1.1:1.5);
if(soft<.5){vec2 k=abs(vec2(a+2.35,p-.72))-vec2(.30,.20);c+=smoothstep(.10,-.06,max(k.x,k.y))*vec3(1.,.86,.68)*1.0;}
// the tree, a cone of colored lights, and a garland along the back wall
for(int i=0;i<150;i++){float r=float(i),h=h1(vec2(r,3.1)),g=h1(vec2(r,7.7)),t=h1(vec2(r,1.3));vec2 b;vec3 l;float R=.021+.013*t,k=1.;
if(i<96){float y=pow(h,.62);b=vec2(.62+(g-.5)*1.02*y,.66+y*.98);l=hue(fract(t*7.));}else if(i<138){float u=(r-96.)/41.;b=vec2(-1.02+u*1.35,1.37+.055*sin(u*PI*5.)*sin(u*PI*5.)+.02*g);l=vec3(1.,.62,.24);R*=.62;k=.45;}else{b=vec2(2.6+(r-138.)*.09,1.25+.2*g);l=hue(g);}
float L=length((vec2(a,p)-b)*vec2(sin(p),1.));if(soft>.5){float m=smoothstep(R,R*.86,L);c+=l*m*(.55+.45*smoothstep(R*.4,R,L))*(.25+.9*h1(vec2(r,9.))*h1(vec2(r,4.)))*k*.42;}else c+=l*exp(-L*L*9000.)*26.*k;}
o=vec4(c,1.);}`);
  const envRT = (w, h, soft) => { const m = Math.log2(w) - 1 | 0, r = W.rt(w, h, { mips: m, wrap: gl.CLAMP_TO_EDGE }); gl.bindTexture(gl.TEXTURE_2D, r.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); W.to(r); W.use(pEnv, { soft }); W.tri(); gl.bindTexture(gl.TEXTURE_2D, r.t); gl.generateMipmap(gl.TEXTURE_2D); return r; };
  const envU = envFn + `uniform sampler2D envA,envB;vec3 room(vec3 d){return textureLod(envA,eq(d),0.).rgb;}vec3 refl(vec3 d,float r){return textureLod(envB,eq(d),r*8.).rgb;}`;

  // ---------- inside the globe
  const lights = `uniform vec4 LP[16];uniform vec4 LC[16];vec3 lamps(vec3 p,vec3 n,float wrap){vec3 s=vec3(0.);for(int i=0;i<16;i++){vec3 d=LP[i].xyz-p;float q=dot(d,d);if(q>.6)continue;float l=max(0.,(dot(n,d)/sqrt(q)+wrap)/(1.+wrap));s+=LC[i].rgb*l/(q+.0035);}return s;}`;
  const VS = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;layout(location=3)in float sd;layout(location=4)in vec4 c;`;
  const pIn = W.prog(VS + `uniform mat4 VP;out vec3 P,N;out vec2 U;out float S;out vec3 C;flat out int M;void main(){P=p;N=n;U=uv;S=sd;C=c.rgb;M=int(c.a*255.+.5);gl_Position=VP*vec4(p,1.);}`,
    W.noise + lights + `in vec3 P,N;in vec2 U;in float S;in vec3 C;flat in int M;out vec4 o;uniform vec3 eye,moon;uniform mat4 LM;uniform sampler2DShadow sh;uniform sampler2D ground,cover,photo,glow,sign;uniform float time,amb,lit,pal;
float shadow(vec3 p){vec4 q=LM*vec4(p+N*.004,1.);vec3 s=q.xyz*.5+.5;float a=0.;float r=1.6/${SH}.;for(int i=0;i<5;i++){vec2 k=i==0?vec2(0.):vec2(i<3?1.:-1.,(i&1)==1?1.:-1.)*r;a+=texture(sh,vec3(s.xy+k,s.z-.0012));}return a/5.;}
void main(){vec3 n=normalize(N),v=normalize(eye-P),al=pow(max(C,vec3(0.)),vec3(2.2));if(M!=4&&M!=8&&!gl_FrontFacing&&M!=7)n=-n;float sn=M==1?1.:0.,spec=0.,rough=.5,ao=1.;vec3 em=vec3(0.);vec2 g=P.xz*.5+.5;
if(M==2){float y=U.y*62.;float f=fract(y);al*=.86+.14*smoothstep(.0,.25,f);n=normalize(n+vec3(0.,-.28*smoothstep(.22,.0,f),0.));al*=.93+.1*vn(vec2(U.x*30.,floor(y)*3.));}
else if(M==3){vec2 q=U*vec2(48.,60.);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);al*=.62+.5*h1(floor(q)+r*7.);al*=.55+.45*smoothstep(0.,.18,f.y)*smoothstep(0.,.08,min(f.x,1.-f.x));}
else if(M==5){vec2 q=U*vec2(52.,130.);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);float m=smoothstep(.0,.10,min(f.x,1.-f.x))*smoothstep(0.,.18,min(f.y,1.-f.y));al=mix(vec3(.42,.38,.34),al*(.7+.6*h1(floor(q))),m);}
else if(M==6){al*=.75+.4*fbm(vec2(U.x*90.,U.y*14.));}
else if(M==4){vec2 f=abs(fract(U*vec2(2.,S>1.5?1.:2.))-.5);float bar=S>1.5?1.:smoothstep(.47,.43,max(f.x,f.y));float w=S>1.5?1.:.55+.6*fract(S*7.31+.13);vec3 q=vec3(U,1.);float cur=S>1.5?1.:mix(1.,.62,smoothstep(.20,.12,min(U.x,1.-U.x)));float in_=S>1.5?1.:.62+.38*smoothstep(1.1,.1,distance(U,vec2(.5+.3*sin(S*40.),.62)));em=al*vec3(1.1,.95,.8)*w*bar*cur*in_*(S>1.5?3.:1.55)*lit;al=vec3(.02)+.5*(1.-bar);spec=.5;rough=.1;}
else if(M==9){float t=texture(sign,U).r;al=mix(vec3(.015,.05,.036),al,t);em=al*t*1.1;}
else if(M==8||M==13){vec4 t=texture(photo,U);al=t.rgb;al*=al;float gw=texture(glow,U).r;vec3 warm=vec3(1.,.50,.16);float L=dot(al,vec3(.3,.6,.1));em=warm*gw*(.20+1.7*smoothstep(.0,.55,L))*1.05*lit;al*=1.-.75*gw;if(M==13){em*=.5;}
 float e=.0016;vec2 px=vec2(2./1024.);float a=dot(texture(photo,U+vec2(px.x,0.)).rgb-texture(photo,U-vec2(px.x,0.)).rgb,vec3(.33)),b=dot(texture(photo,U+vec2(0.,px.y)).rgb-texture(photo,U-vec2(0.,px.y)).rgb,vec3(.33));if(M==8)n=normalize(n+vec3(-a,b,0.)*.9);spec=.12;}
else if(M==10){spec=.8;rough=.3;}
else if(M==11){spec=.9;rough=.08;al=mix(vec3(.10,.17,.23),vec3(.55,.66,.74),smoothstep(.52,.75,fbm(P.xz*40.))*.5+.1*vn(P.xz*200.));n=normalize(n+vec3(vn(P.xz*60.)-.5,0.,vn(P.xz*60.+9.)-.5)*.05);}
// fresh snow lies where flakes have really landed
float cv=texture(cover,g).r;if(M!=4&&M!=8&&M!=9&&M!=1&&M!=11){float k=smoothstep(.45,.85,n.y+.25*(vn(P.xz*160.)-.5))*smoothstep(.10,.5,cv);sn=max(sn,k*.92);}
if(M==7)sn=smoothstep(.35,.8,al.g*1.05)*.95;
vec3 G=texture(ground,g).rgb;float gA=texture(ground,g).a;
if(M==1){float bump=.30;vec2 q=P.xz*90.;float x=fbm(q)-fbm(q+vec2(.35,0.)),z=fbm(q)-fbm(q+vec2(0.,.35));n=normalize(n+vec3(x,0.,z)*bump*2.2);al=vec3(.86,.90,.97);}
al=mix(al,vec3(.86,.90,.97),M==1||M==4?0.:sn);spec=mix(spec,.05,sn);
bool gr=M==1&&P.y<-.385&&n.y>.5;if(gr)ao=gA;else ao=mix(1.,.55+.45*gA,smoothstep(.12,.0,P.y+.40));
float s=shadow(P),ndl=dot(n,moon),dif=max(0.,mix(ndl,(ndl+.35)/1.35,sn))*mix(1.,s,ndl>-.2?1.:0.);
vec3 mc=vec3(.36,.52,1.)*.34,sky=mix(vec3(.030,.034,.055),vec3(.055,.085,.185),n.y*.5+.5)*amb;
vec3 c=al*(mc*dif+sky*ao);
if(gr)c+=al*G*.42;else{c+=al*lamps(P+n*.004,n,sn>.5?.4:.1)*.30;vec3 b=texture(ground,g+n.xz*.03).rgb;c+=al*b*.14*(1.-n.y*.6)*smoothstep(.22,.0,P.y+.42);}
vec3 h=normalize(moon+v);float nh=max(0.,dot(n,h));c+=mc*s*spec*pow(nh,mix(260.,14.,rough))*mix(2.4,.35,rough);
if(M==11){vec3 r=reflect(-v,n);float f=.06+.7*pow(max(0.,1.-max(0.,dot(n,v))),4.);c+=f*(vec3(.12,.18,.36)+lamps(P,normalize(r),.0)*.25);}
// snow glints: single crystals that catch the light from one angle
if(sn>.5){vec2 q=P.xz*520.+P.y*300.;vec2 id=floor(q);float r=h1(id);if(r>.972){vec3 k=normalize(vec3(h1(id+3.),h1(id+5.)*.8+.4,h1(id+9.))*2.-vec3(1.,.2,1.));float t=pow(max(0.,dot(k,normalize(v+moon*.4))),40.);c+=(mc*s*2.+(gr?G:vec3(.3)))*t*5.*smoothstep(.5,.2,length(fract(q)-.5));}}
c+=em;float d=distance(eye,P);o=vec4(c,1.);}`);
  const pSh = W.prog(VS + `uniform mat4 LM;void main(){gl_Position=LM*vec4(p,1.);}`, `void main(){}`);
  // flakes and little bulbs, both as glowing dots that face you
  const pFl = W.prog(lights + `layout(location=0)in vec4 a;uniform mat4 VP,LM;uniform vec3 eye,moon;uniform float H,time,close;uniform sampler2DShadow sh;out vec3 C;out vec2 Q;out float A,B;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 p=VP*vec4(a.xyz,1.);float s=.0036+.0030*a.w*a.w;s=min(s,.022*p.w/H*0.+s);p.xy+=q*vec2(1.,1.)*0.;Q=q;
vec3 z=normalize(eye-a.xyz),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);float near=distance(eye,a.xyz),bl=close>0.?clamp((.24-near)/.24,0.,1.):0.;s*=1.+bl*.8;A=(1.-bl*.6)*smoothstep(.06,.25,near);float t=a.w*50.+time*(1.+a.w*2.);vec2 e=vec2(1.,.62+.38*abs(sin(t)));gl_Position=VP*vec4(a.xyz+(x*q.x*e.x+y*q.y*e.y)*s,1.);B=bl;
vec4 l=LM*vec4(a.xyz,1.);float m=texture(sh,vec3(l.xy*.5+.5,l.z*.5+.498));C=vec3(.42,.58,1.)*(.25+.75*m)*.42+vec3(.03,.045,.085)+lamps(a.xyz,z,1.)*.30;C+=C*9.*pow(max(0.,sin(t*1.7+a.w*90.)),60.);}`,
    `in vec3 C;in vec2 Q;in float A,B;out vec4 o;void main(){float r=length(Q);float a=smoothstep(1.,mix(.45,.8,B),r)*A;if(a<.01)discard;o=vec4(C*a,a);}`);
  const pBu = W.prog(envFn + `layout(location=0)in vec4 a;layout(location=1)in float k;uniform mat4 VP;uniform vec3 eye;uniform float time,pal,lit;out vec3 C;out vec2 Q;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;Q=q;vec3 z=normalize(eye-a.xyz),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);float i=a.w,s=.0105*k;int h=int(mod(i,5.));
vec3 c=i<-1.5?vec3(1.,.66,.32)*.55:i<0.?vec3(1.,.8,.4):pal<.5?(h==0?vec3(1.,.10,.05):h==1?vec3(1.,.62,.12):h==2?vec3(.10,.85,.20):h==3?vec3(.10,.30,1.):vec3(1.,.30,.60)):vec3(1.,.68,.34);
float tw=i<0.?1.:.72+.28*sin(time*1.6+i*2.4);C=c*tw*lit;gl_Position=VP*vec4(a.xyz+z*.006+(x*q.x+y*q.y)*s,1.);}`,
    `in vec3 C;in vec2 Q;out vec4 o;void main(){float r=length(Q);if(r>1.)discard;float g=exp(-r*r*5.)-.0067,b=smoothstep(.30,.20,r);o=vec4((C*g*.30+mix(C,vec3(1.),.2)*b*1.9),b*.9);}`);

  // ---------- outside: table, base, glass
  const glassF = `uniform mat4 VP,Bm;uniform vec3 eye,bp;uniform vec4 crop;uniform sampler2D inn;uniform float inL;
bool ball(vec3 o,vec3 d,vec3 c,float r,out float t){vec3 q=o-c;float b=dot(q,d),k=b*b-dot(q,q)+r*r;if(k<0.)return false;t=-b-sqrt(k);return t>0.;}
vec2 toIn(vec3 x){vec4 q=VP*vec4(x,1.);vec2 n=q.xy/q.w;return (n-crop.xz)/(crop.yw-crop.xz);}`;
  const pRoom = W.prog(`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,.99999,1.);}`, W.noise + envU + glassF + `in vec2 uv;out vec4 o;uniform mat4 iVP;uniform float ty,fire,glowI;uniform vec3 gc;
void main(){vec4 a=iVP*vec4(uv,-1.,1.),b=iVP*vec4(uv,1.,1.);vec3 d=normalize(b.xyz/b.w-a.xyz/a.w);vec3 c=room(d);
if(d.y<-.001){float t=(ty-eye.y)/d.y;vec3 p=eye+d*t;float far=smoothstep(4.5,12.,t);
// dark polished boards, softer the further they are from the globe
float r=length(p.xz-bp.xz),bl=smoothstep(1.5,7.,r);vec2 q=p.xz*vec2(.55,1.);float bd=floor(q.y/.62),e=abs(fract(q.y/.62)-.5);q.x+=bd*3.7;float gr=fbm(vec2(q.x*1.3,q.y*17.)+2.*vn(q*vec2(.7,2.)));float ring=sin((q.y*9.+1.6*vn(vec2(q.x*.8,q.y*2.+bd)))*7.)*.5+.5;
vec3 w=mix(vec3(.050,.019,.009),vec3(.185,.080,.034),mix(gr*.75+ring*.25,.45,bl*.8));w*=.8+.35*h1(vec2(bd,3.));w*=1.-.75*smoothstep(.485,.5,e)*(1.-bl);
vec3 n=normalize(vec3((gr-.5)*.02,1.,(ring-.5)*.012)),rf=reflect(d,n);
float lift=max(0.,bp.y),con=smoothstep(.70,1.35,r);float ao=mix(mix(.10,1.,con),1.,clamp(lift*2.5,0.,1.));ao*=mix(1.,.72+.28*smoothstep(.8,2.6,r),1.-clamp(lift,0.,1.));
vec3 key=vec3(.26,.17,.11)*(.4+.6*smoothstep(-6.,3.,-p.x))+vec3(1.,.36,.10)*.22*fire*smoothstep(-2.,7.,p.x);
// light the globe gives the table
float gl2=1./(1.+pow(length(vec3(p.x-bp.x,(bp.y-ty)*.9,p.z-bp.z)),2.));vec3 G=gc*gl2*glowI*smoothstep(.85,1.7,r);
c=w*(key*ao*1.7+G*.6);
float fr=.035+.55*pow(max(0.,1.-max(0.,-d.y)),5.);float tt;vec3 R;if(ball(p,rf,bp,1.0,tt)){vec3 h=p+rf*tt;R=textureLod(inn,clamp(toIn(h),0.,1.),inL+2.5+tt*.6).rgb*.9+refl(reflect(rf,h-bp),.2)*.15;}else{R=refl(rf,.45);float k=length((p+rf*max(0.,dot(bp-vec3(0.,1.05,0.)-p,rf))-bp+vec3(0.,1.05,0.)));R*=smoothstep(.5,1.1,k);}
c+=R*fr*(.5+.8*gr)*.9;c=mix(c,room(vec3(d.x,abs(d.y)+.0,d.z))*1.,far);}
else c*=1.;o=vec4(c,1.);}`);
  const pBase = W.prog(VS + `uniform mat4 VP,Bm;out vec3 P,N,L;out vec2 U;flat out int M;void main(){L=p;P=(Bm*vec4(p,1.)).xyz;N=mat3(Bm)*n;U=uv;M=int(c.a*255.+.5);gl_Position=VP*vec4(P,1.);}`, W.noise + envU + `in vec3 P,N,L;in vec2 U;flat in int M;out vec4 o;uniform vec3 eye,gc,bp;uniform sampler2D plate;uniform float fire,glowI,ty;
void main(){vec3 n=normalize(N),v=normalize(eye-P);float ro=.12;vec3 al,f0=vec3(.04);float k=1.;
if(M==6){float a=atan(L.x,L.z);vec2 q=vec2(a*2.4,L.y*7.);float g=fbm(vec2(q.x*2.,q.y*4.)+1.5*vn(vec2(q.x*3.,L.y*3.))),r=sin((L.y*16.+vn(vec2(a*2.5,L.y*2.))*3.)*5.)*.5+.5;al=mix(vec3(.085,.022,.010),vec3(.30,.105,.038),g*.8+r*.2);}
else{al=vec3(0.);f0=vec3(.95,.66,.30);ro=.26;if(M==9){vec2 px=vec2(1./1024.,1./256.);float t=texture(plate,U).r;vec2 d=vec2(texture(plate,U+px*vec2(2.,0.)).r-texture(plate,U-px*vec2(2.,0.)).r,texture(plate,U+px*vec2(0.,2.)).r-texture(plate,U-px*vec2(0.,2.)).r);vec3 tx=normalize(cross(vec3(0.,1.,0.),n));n=normalize(n+(tx*d.x+vec3(0.,1.,0.)*d.y)*.8);n=normalize(n+vec3(0.,(vn(vec2(U.x*3.,U.y*260.))-.5)*.05,0.));k=mix(1.,.10,t);ro=.34;}else n=normalize(n+vec3(0.,(vn(vec2(1.,L.y*900.))-.5)*.05,0.));}
vec3 r=reflect(-v,n);float nv=max(0.,dot(n,v));vec3 F=f0+(1.-f0)*pow(max(0.,1.-nv),5.)*(M==6?.7:1.);
float ao=smoothstep(-1.46,-1.2,L.y)*.75+.25;ao=mix(1.,ao,step(P.y-L.y,.3));vec3 ir=vec3(.20,.14,.10)*(.6+.4*n.y)+vec3(.5,.42,.33)*max(0.,dot(n,normalize(vec3(-.7,.6,.5))))+vec3(1.,.34,.09)*.45*fire*max(0.,dot(n,normalize(vec3(.95,.1,.1))));ir+=gc*glowI*.5*smoothstep(-.95,-.70,L.y)*max(0.,n.y+.3);
vec3 R=refl(r,ro*.55);if(r.y<-.02)R=mix(R,vec3(.028,.012,.006)+gc*.03,smoothstep(-.02,-.2,r.y));R+=vec3(.10,.065,.04)*(M==6?.12:1.1)*(.5+.5*r.y)+(M==6?0.:1.)*vec3(.55,.45,.34)*pow(max(0.,dot(r,normalize(vec3(-.6,.45,.65)))),6.);
o=vec4((al*ir*.85+R*F*.9)*ao*k,1.);}`);
  const pGlass = W.prog(`layout(location=0)in vec3 p;uniform mat4 VP;uniform vec3 bp;out vec3 P;void main(){P=p+bp;gl_Position=VP*vec4(P,1.);}`, W.noise + envU + glassF + `in vec3 P;out vec4 o;uniform float ty,haze;uniform vec3 fw,gc;
vec4 seen(vec3 e,vec3 d,float eta,out vec3 wd){vec3 n=normalize(e-bp);vec3 r=refract(d,n,1./eta);
// where the bent ray crosses the middle of the globe is where the village would appear to be
float t=dot(bp+fw*-.10-e,fw)/dot(r,fw);vec3 x=e+r*max(t,0.);float l=length(x-bp);if(l>.985)x=bp+(x-bp)*.985/l;
float b=-2.*dot(e-bp,r);vec3 q=e+r*b;vec3 m=-normalize(q-bp);wd=refract(r,m,eta);if(dot(wd,wd)<.01)wd=reflect(r,m);return textureLod(inn,clamp(toIn(x),0.,1.),inL);}
void main(){vec3 d=normalize(P-eye);float t;if(!ball(eye,d,bp,1.,t))discard;vec3 e=eye+d*t,n=normalize(e-bp);float nv=max(0.,dot(n,-d));vec3 w0,w1,w2;vec4 a=seen(e,d,1.322,w0),b=seen(e,d,1.333,w1),c=seen(e,d,1.346,w2);vec4 s=vec4(a.r,b.g,c.b,b.a);
vec3 bg=room(w1);if(w1.y<0.){float k=(ty-e.y)/min(w1.y,-.02);vec3 p=e+w1*k;bg=mix(vec3(.05,.022,.011),bg,.25)*(.5+.6*smoothstep(1.,3.,length(p.xz-bp.xz)));}
bg=bg*vec3(.40,.52,.85)*.8+haze*vec3(.004,.010,.032);vec3 col=s.rgb+bg*(1.-s.a);
float F=.035+.965*pow(max(0.,1.-nv),5.);vec3 r=reflect(d,n);vec3 R=refl(r,0.);if(r.y<-.05)R=mix(R,vec3(.02,.009,.004)+gc*.03,.85);
// the far wall of the glass mirrors the room too, upside down and faint
vec3 q=refract(d,n,1./1.33);vec3 m=e+q*(-2.*dot(e-bp,q));vec3 r2=reflect(q,-normalize(m-bp));vec3 R2=refl(normalize(r2),.12);
float rim=pow(max(0.,1.-nv),3.);col*=1.-.55*rim;col+=R*min(F,.8)*1.15+R2*.022;col+=vec3(.10,.15,.28)*rim*.25;o=vec4(col,1.);}`);
  const pCopy = W.prog(W.quad, `in vec2 uv;out vec4 o;uniform sampler2D t;void main(){o=vec4(texture(t,uv).rgb,1.);}`);
  // seen from inside: the room through the curved glass, far away and out of focus
  const pOut = W.prog(`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,.99999,1.);}`, W.noise + envU + `in vec2 uv;out vec4 o;uniform mat4 iVP,Bm;uniform vec3 eye;uniform float inside;void main(){if(inside<.5){o=vec4(0.);return;}vec4 a=iVP*vec4(uv,-1.,1.),b=iVP*vec4(uv,1.,1.);vec3 d=normalize(b.xyz/b.w-a.xyz/a.w);float k=dot(eye,d),t=-k+sqrt(max(0.,k*k-dot(eye,eye)+1.));vec3 e=eye+d*t,n=-normalize(e);vec3 w=refract(d,n,1.333);if(dot(w,w)<.01)w=reflect(d,n);w=mat3(Bm)*w;vec3 c=textureLod(envA,eq(w),1.2).rgb;c=mix(c,vec3(.010,.018,.05),.45);c+=refl(mat3(Bm)*reflect(d,n),.1)*.03;c+=vec3(.02,.035,.09)*smoothstep(.5,-.1,d.y);o=vec4(c,1.);}`);
  W.link();

  D.envA = envRT(opt.phone ? 1024 : 2048, opt.phone ? 512 : 1024, 1); D.envB = envRT(1024, 512, 0);
  const vao = b => { const v = W.vao(() => { W.buf(b); W.at(0, 3, 40, 0); W.at(1, 3, 40, 12); W.at(2, 2, 40, 24); W.at(3, 1, 40, 32); W.at(4, 4, 40, 36, 0, gl.UNSIGNED_BYTE, true); }); return v; };
  // the turned wooden base, with a brass ring and a name plate
  { const B = new Mesh(), pr = [[.0, -1.44], [.93, -1.44], [.965, -1.425], [.975, -1.39], [.965, -1.345], [.93, -1.325], [.90, -1.315], [.885, -1.29], [.872, -1.20], [.852, -1.09], [.838, -.99], [.842, -.955], [.862, -.935], [.872, -.905], [.862, -.872], [.83, -.855], [.80, -.850]], n = 96, nm = pr.map((p, i) => { const a = pr[Math.max(0, i - 1)], b = pr[Math.min(pr.length - 1, i + 1)], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y); return [x / l, y / l]; });
    const lathe = (pr, nm, m) => { B.set(m, [255, 255, 255]); for (let j = 0; j < pr.length - 1; j++) for (let i = 0; i < n; i++) { const V = (j, i) => { const a = i / n * 6.283185, s = Math.sin(a), c = Math.cos(a); B.v([pr[j][0] * s, pr[j][1], pr[j][0] * c], [nm[j][0] * s, nm[j][1], nm[j][0] * c]); }; V(j, i); V(j, i + 1); V(j + 1, i + 1); V(j, i); V(j + 1, i + 1); V(j + 1, i); } }; lathe(pr, nm, MAT.wood);
    const r = [], q = []; for (let i = 0; i <= 10; i++) { const a = (i / 10 - .5) * Math.PI; r.push([.775 + Math.cos(a) * .036, -.822 + Math.sin(a) * .040]); q.push([Math.cos(a), Math.sin(a)]); } lathe(r, q, MAT.metal);
    B.set(MAT.sign); const PW = .47, H0 = -1.262, H1 = -1.048, nn = 24, R = y => .884 - (y + 1.262) * .165; for (let i = 0; i < nn; i++) { const V = (u, v) => { const a = (u - .5) * 2 * PW, y = H0 + (H1 - H0) * v, r = R(y); B.v([Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a), .12, Math.cos(a)], [u, v]); }; const a = i / nn, b = (i + 1) / nn; V(a, 0); V(b, 0); V(b, 1); V(a, 0); V(b, 1); V(a, 1); }
    B.set(MAT.metal); for (const [u, v] of [[.03, .12], [.97, .12], [.03, .88], [.97, .88]]) { const a = (u - .5) * 2 * PW, y = H0 + (H1 - H0) * v; B.ball(Math.sin(a) * R(y), y, Math.cos(a) * R(y), .011, 6); }
    const d = B.data(); D.base = vao(d.buf); D.baseN = d.n; }
  { const B = new Mesh(); B.ball(0, 0, 0, 1.012, 24); const d = B.data(); D.globe = vao(d.buf); D.globeN = d.n; }
  const canvasTex = (t, c) => { if (t) gl.deleteTexture(t); t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const blank = document.createElement('canvas'); blank.width = blank.height = 4; const bx = blank.getContext('2d'); bx.fillRect(0, 0, 4, 4); D.photo = canvasTex(null, blank); D.glow = canvasTex(null, blank);
  D.setPhoto = (c, g) => { D.photo = canvasTex(D.photo, c); D.glow = canvasTex(D.glow, g); }; D.setGlow = g => { D.glow = canvasTex(D.glow, g); };
  // the name: once in brass on the base, once in gold paint over the shop
  D.setName = name => { const f = (w, h, t, font, k) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; let s = h * k; do { x.font = font.replace('$', s | 0); s *= .96; } while (x.measureText(t).width > w * .86); const m = x.measureText(t); x.fillText(t, w / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); return [c, x]; }; const [a, x] = f(1024, 256, name || ' ', '$px "Yeseva One",Georgia,serif', .50); x.lineWidth = 4; x.strokeRect(22, 22, 980, 212); D.plate = canvasTex(D.plate, a); D.sign = canvasTex(D.sign, f(1024, 168, name || 'Toys', '$px "Yeseva One",Georgia,serif', .74)[0]); };

  const shRT = W.rt(SH, SH, { depthOnly: 1 }), fb = gl.createBuffer(); let fv, nf = 0; const n8 = 96, cT = W.tex(n8, n8, gl.RGBA8), cB = new Uint8Array(n8 * n8 * 4), cS = new Float32Array(n8 * n8);
  D.moon = (() => { const v = [-.42, .74, .52], l = Math.hypot(...v); return v.map(x => x / l); })(); D.LM = M4.mul(M4.ortho(1.02, .5, 5), M4.look(D.moon.map(x => x * 2.6), [0, 0, 0]));
  D.setWorld = w => { for (const k of ['va', 'vb', 'vu']) if (D[k]) gl.deleteVertexArray(D[k]); D.va = vao(w.a.buf); D.na = w.a.n; D.vb = vao(w.b.buf); D.nb = w.b.n; const u = new Float32Array(w.bulbs.flat()); D.nu = w.bulbs.length; D.vu = W.vao(() => { W.buf(u); W.at(0, 4, 20, 0, 1); W.at(1, 1, 20, 16, 1); }); D.LP = new Float32Array(64); D.LC = new Float32Array(64); w.lights.forEach((l, i) => { D.LP.set(l.p, i * 4); D.LC.set(l.c, i * 4); });
    if (!D.gT) D.gT = W.tex(w.n, w.n, gl.RGBA16F); gl.bindTexture(gl.TEXTURE_2D, D.gT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w.n, w.n, gl.RGBA, gl.FLOAT, w.L);
    const g = [0, 0, 0]; for (const l of w.lights) for (let k = 0; k < 3; k++) g[k] += l.c[k]; D.gc = [g[0] * .55 + .06, g[1] * .55 + .10, g[2] * .55 + .20];
    W.to(shRT); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); W.use(pSh, { LM: D.LM }); for (const [v, n] of [[D.va, D.na], [D.vb, D.nb]]) { gl.bindVertexArray(v); n && gl.drawArrays(gl.TRIANGLES, 0, n); } };
  D.setCover = (c, dt, now) => { let ch = 0; for (let i = 0; i < c.length; i++) { const t = Math.min(1, c[i] / D.per), d = t - cS[i]; cS[i] += now ? d : d * (d > 0 ? .10 : .22); cB[i * 4] = cS[i] * 255; } gl.bindTexture(gl.TEXTURE_2D, cT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n8, n8, gl.RGBA, gl.UNSIGNED_BYTE, cB); };
  let inn, inR, inW = 0, inH = 0; const msI = opt.phone ? 2 : 4;
  const inside = (e, cam, s, VP, snow, inn_) => { W.to(inn); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const T = { VP, LM: D.LM, eye: e, moon: D.moon, time: s.t, sh: shRT.dt, 'LP': { v4: D.LP }, 'LC': { v4: D.LC } };
    W.use(pIn, { ...T, ground: D.gT, cover: cT, photo: D.photo, glow: D.glow, sign: D.sign, amb: 1, lit: s.lit, pal: s.pal }); for (const [v, n] of [[D.va, D.na], [D.vb, D.nb]]) { gl.bindVertexArray(v); n && gl.drawArrays(gl.TRIANGLES, 0, n); }
    if (inn_) { gl.depthMask(false); W.use(pOut, { iVP: M4.inv(VP), Bm: s.body, eye: e, envA: D.envA.t, envB: D.envB.t, inside: 1 }); W.tri(); }
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); W.use(pBu, { VP, eye: e, time: s.t, pal: s.pal, lit: s.lit }); gl.bindVertexArray(D.vu); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, D.nu);
    W.use(pFl, { ...T, H: inn.h, close: inn_ ? 1 : 0 }); gl.bindVertexArray(fv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nf); gl.depthMask(true); gl.disable(gl.BLEND); };
  // s: { eye, at, fov, body (16 numbers), t, lit, pal, inside, ex, fire }
  D.frame = (s, snow) => { const asp = W.w / W.h, V = M4.look(s.eye, s.at), bp = [s.body[12], s.body[13], s.body[14]], VP = M4.mul(M4.persp(s.fov, asp, .02, 60), V);
    if (nf !== snow.n) { nf = snow.n; gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, snow.pos.byteLength, gl.DYNAMIC_DRAW); fv = W.vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, fb); W.at(0, 4, 16, 0, 1); }); } gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, snow.pos); gl.disable(gl.CULL_FACE);
    const el = M4.un(s.body, s.eye, 1); let w, h, crop = [-1, 1, -1, 1];
    if (s.inside) { w = W.w; h = W.h; } else { const f = 1 / Math.tan(s.fov / 2), c = M4.pt(V, bp), z = -c[2], r = 1 / Math.sqrt(Math.max(.05, z * z - 1)) * 1.06 * f * 1.02, x = c[0] / z * f, y = c[1] / z * f, cl = v => Math.max(-1, Math.min(1, v)); crop = [Math.max(-1.05, (x - r) / asp), Math.min(1.05, (x + r) / asp), Math.max(-1.05, y - r), Math.min(1.05, y + r)]; const k = Math.min(1.3, (opt.phone ? 1000 : 1500) / Math.max((crop[1] - crop[0]) * W.w / 2, (crop[3] - crop[2]) * W.h / 2)); w = Math.max(16, Math.round((crop[1] - crop[0]) * W.w / 2 * k)); h = Math.max(16, Math.round((crop[3] - crop[2]) * W.h / 2 * k)); w = w + 31 & ~31; h = h + 31 & ~31; }
    if (w !== inW || h !== inH) { W.free(inn); W.free(inR); inW = w; inH = h; inn = W.rt(w, h, { ms: msI, depth: 1 }); inR = W.rt(w, h, { mips: Math.max(1, Math.log2(Math.min(w, h)) - 1 | 0) }); }
    const Pi = M4.persp(s.fov, asp, s.inside ? .008 : .05, 60, crop); inside(el, 0, s, M4.mul(M4.mul(Pi, V), s.body), snow, s.inside); W.resolve(inn, inR);
    if (s.inside) { W.finish(inR, { time: s.t, ex: s.ex * 1.05, bl: .09 }); return; }
    gl.bindTexture(gl.TEXTURE_2D, inR.t); gl.generateMipmap(gl.TEXTURE_2D);
    W.to(W.ms); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const fw = [s.at[0] - s.eye[0], s.at[1] - s.eye[1], s.at[2] - s.eye[2]], fl = Math.hypot(...fw), T = { VP, Bm: s.body, eye: s.eye, bp, envA: D.envA.t, envB: D.envB.t, inn: inR.t, crop: { v4: crop }, inL: 0, ty: -1.44, fire: s.fire, glowI: .55 * s.lit, gc: D.gc, haze: 1, fw: fw.map(x => x / fl) };
    gl.depthMask(false); W.use(pRoom, { ...T, iVP: M4.inv(VP) }); W.tri(); gl.depthMask(true); W.use(pBase, { ...T, plate: D.plate }); gl.bindVertexArray(D.base); gl.drawArrays(gl.TRIANGLES, 0, D.baseN);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); W.use(pGlass, T); gl.bindVertexArray(D.globe); gl.drawArrays(gl.TRIANGLES, 0, D.globeN); gl.disable(gl.CULL_FACE); W.resolve(W.ms, W.res); W.finish(W.res, { time: s.t, ex: s.ex, bl: .085 }); };
  return D;
};
