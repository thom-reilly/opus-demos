// ---------------------------------------------------------------------------
// SHADERS: one shared lighting model (two shadowed headlamps, point lights,
// filtered sunlight, sonar) with real underwater absorption on every surface.
// ---------------------------------------------------------------------------
const MAX_PL = Q.points;
const U = { // uniforms shared by every material
  uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uPass: { value: 0 },
  uL0: { value: new THREE.Vector3() }, uL1: { value: new THREE.Vector3() }, uLD0: { value: new THREE.Vector3(0, 0, -1) }, uLD1: { value: new THREE.Vector3(0, 0, -1) }, uLI: { value: 1 },
  uShM: { value: new THREE.Matrix4() }, uShT: { value: null },
  uPL: { value: Array.from({ length: MAX_PL }, () => new THREE.Vector4()) }, uPC: { value: Array.from({ length: MAX_PL }, () => new THREE.Vector3()) },
  uPing: { value: new THREE.Vector4(0, 0, 0, -1) }, uPingK: { value: 0 },
  uSig: { value: new THREE.Vector3(.0265, .0155, .0135) }, uSun: { value: 1 }, uDeep: { value: 2.3 },
  uTR: { value: null }, uTS: { value: null }, uTK: { value: null }, uTM: { value: null }, uN3: { value: null },
};
const SUN_D = 'vec3(.23,.95,.2)';
const LIB = /* glsl */`
precision highp float; precision highp sampler3D; precision highp sampler2DShadow;
uniform float uTime,uPass,uLI,uPingK,uSun,uDeep; uniform vec3 uCam,uL0,uL1,uLD0,uLD1,uSig;
uniform mat4 uShM; uniform sampler2DShadow uShT; uniform vec4 uPL[${MAX_PL}],uPing; uniform vec3 uPC[${MAX_PL}];
float sat(float x){return clamp(x,0.,1.);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// colour of open water in a direction: blue near the surface, almost nothing below
vec3 water(vec3 d){ float y=uCam.y+d.y*24.; float k=exp(min(y,0.)/34.)*uSun;
  return vec3(.010,.105,.175)*k*(.55+.75*sat(d.y*.6+.4))*(.8+.9*pow(sat(dot(d,normalize(${SUN_D}))),5.)) + vec3(.0007,.0024,.0042)*uDeep*(.7+.5*d.y); }
float caust(vec2 p){ float t=uTime*.55; mat2 m=mat2(.8,.6,-.6,.8); float a=0.,s=1.; vec2 q=p;
  for(int i=0;i<3;i++){ q=m*q*1.31+vec2(t*.4,-t*.3); a+=abs(sin(q.x+sin(q.y+t))+sin(q.y*1.1-t*.7))*s; s*=.8; } return pow(sat(1.28-a*.42),3.)*2.4; }
float shadow(vec3 P){ vec4 q=uShM*vec4(P,1.); if(q.w<=0.) return 1.; q.xyz/=q.w; if(any(greaterThan(abs(q.xy-.5),vec2(.499)))) return 1.; return texture(uShT,vec3(q.xy,q.z-.00025)); }
float lobe(vec3 P,vec3 L,vec3 D){ vec3 v=P-L; float r=length(v), c=dot(v/r,D); if(c<.6) return 0.;
  float k=smoothstep(.845,.93,c)*.32+smoothstep(.93,.985,c)*.5+pow(sat((c-.97)/.03),2.)*.75+smoothstep(.6,.9,c)*.19; return k/(r*r*.22+30.); }
vec3 lampT(vec3 P){ return exp(-uSig*distance(P,(uL0+uL1)*.5)); }
const vec3 LAMP=vec3(1.,.93,.80)*1900.;
vec3 spec(vec3 N,vec3 V,vec3 L,vec3 F0,float a){ vec3 H=normalize(V+L); float nh=sat(dot(N,H)),nl=sat(dot(N,L)),nv=abs(dot(N,V))+.03; float a2=a*a,d=nh*nh*(a2-1.)+1.;
  float g=.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+1e-4); return (F0+(1.-F0)*pow(1.-sat(dot(V,H)),5.))*(a2/(3.14159*d*d))*g*nl; }
vec3 sonar(vec3 P,vec3 N,vec3 tint){ if(uPing.w<0.) return vec3(0.); float d=distance(P,uPing.xyz), b=uPing.w-d; if(b<-1.) return vec3(0.);
  float ring=exp(-b*b*1.1), tr=exp(-max(b,0.)*.055)*step(0.,b); float ln=abs(fract(P.y*.5)-.5)*2.; float w=fwidth(P.y*.5)*2.2; float iso=smoothstep(1.-w-.05,1.,ln);
  float ln2=abs(fract(d*.25)-.5)*2.; iso=max(iso,smoothstep(1.-fwidth(d*.25)*2.2-.03,1.,ln2)*.5);
  float rim=pow(1.-abs(dot(N,normalize(uCam-P))),2.); return tint*(ring*2.6+tr*(iso*.55+rim*.16+.02))*uPingK*exp(-d*.011); }
// full surface shading. wrap = soft translucency
vec3 shade(vec3 P,vec3 N,vec3 alb,float ro,float me,float ao,float wrap){
  vec3 V=normalize(uCam-P), F0=mix(vec3(.04),alb,me), dif=alb*(1.-me)/3.14159, c=vec3(0.); float a=max(ro*ro,.012);
  float e0=lobe(P,uL0,uLD0),e1=lobe(P,uL1,uLD1);
  if((e0+e1)*uLI>1e-6){ float sh=shadow(P+N*.12); vec3 T=lampT(P)*LAMP*uLI*sh;
    vec3 l0=normalize(uL0-P),l1=normalize(uL1-P);
    c+=T*e0*(dif*sat((dot(N,l0)+wrap)/(1.+wrap))+spec(N,V,l0,F0,a)); c+=T*e1*(dif*sat((dot(N,l1)+wrap)/(1.+wrap))+spec(N,V,l1,F0,a)); }
  for(int i=0;i<${MAX_PL};i++){ if(uPL[i].w<=0.) continue; vec3 v=uPL[i].xyz-P; float r2=dot(v,v),r=sqrt(r2); if(r>uPL[i].w) continue; vec3 l=v/r; float f=sat(1.-r/uPL[i].w); vec3 E=uPC[i]*f*f/(r2+1.5)*exp(-uSig*r);
    c+=E*(dif*sat((dot(N,l)+wrap)/(1.+wrap))*ao+spec(N,V,l,F0,max(a,.05))); }
  float sk=exp(min(P.y,0.)/36.)*uSun; if(sk>.0006){ vec3 S=normalize(${SUN_D}); vec3 sc=vec3(.36,.68,.78)*sk; float nl=sat((dot(N,S)+wrap)/(1.+wrap));
    c+=sc*dif*nl*(.5+caust(P.xz*.42-P.y*vec2(.1,.08))*2.2*exp(P.y*.012))*3.2*ao; c+=sc*spec(N,V,S,F0,max(a,.08))*1.5; c+=vec3(.08,.24,.34)*sk*alb*(.55+.45*N.y)*ao*1.1; }
  c+=vec3(.0016,.0044,.0070)*uDeep*alb*ao*(1.1+N.y*.7)*2.;
  vec3 R=reflect(-V,N); c+=water(R)*(F0+(1.-F0)*pow(1.-sat(dot(N,V)),5.)*(1.-ro))*ao*1.4;
  return c; }
vec3 fog(vec3 c,vec3 P){ vec3 v=P-uCam; float d=length(v); vec3 T=exp(-uSig*d); return c*T+water(v/max(d,1e-3))*(1.-exp(-uSig*d*1.25)); }
vec3 glow(vec3 c,vec3 P){ return c*exp(-uSig*distance(P,uCam)*.8); }
`;
const LIBV = LIB.replace(/fwidth\(/g, 'sin('); // vertex stage has no derivatives
const TRI = /* glsl */`
struct Tx{vec3 n;float h;float v;};
// texture stores normal.xy, height, variation. Whiteout-blended triplanar.
Tx tri(sampler2D t,vec3 p,vec3 N,float k){ vec3 w=pow(abs(N),vec3(5.)); w/=w.x+w.y+w.z; vec4 a=texture(t,p.zy),b=texture(t,p.xz),c=texture(t,p.xy);
  vec3 na=vec3((a.xy*2.-1.)*k,1.),nb=vec3((b.xy*2.-1.)*k,1.),nc=vec3((c.xy*2.-1.)*k,1.);
  na=vec3(na.xy+N.zy,N.x); nb=vec3(nb.xy+N.xz,N.y); nc=vec3(nc.xy+N.xy,N.z);
  Tx o; o.n=normalize(na.zyx*w.x+nb.xzy*w.y+nc.xyz*w.z); vec4 m=a*w.x+b*w.y+c*w.z; o.h=m.z; o.v=m.w; return o; }
`;
const VS = (attrs, body) => /* glsl */`
precision highp float; uniform float uTime,uPass; uniform vec3 uCam; ${attrs}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
void main(){ vec3 p=position; vec3 n=normal; mat4 M=modelMatrix;
#ifdef USE_INSTANCING
 M=modelMatrix*instanceMatrix;
#endif
 ${body} }`;
const FINISH = 'vec4 wp=M*vec4(p,1.); vP=wp.xyz; vN=normalize(mat3(M)*n); gl_Position=projectionMatrix*viewMatrix*wp;';
const allMats = [];
function mat({ attrs = '', vert = '', vary = '', frag, uniforms = {}, ...opt }) {
  const v = 'VARY vec3 vP; VARY vec3 vN; ' + vary;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3,
    vertexShader: VS(attrs + v.replace(/VARY/g, 'out') + Object.keys(uniforms).filter(k => uniforms[k].v).map(k => `uniform ${uniforms[k].v} ${k};`).join(''), vert + FINISH),
    fragmentShader: LIB + 'uniform sampler2D uTR,uTS,uTK,uTM;' + TRI + Object.keys(uniforms).filter(k => uniforms[k].t).map(k => `uniform ${uniforms[k].t} ${k};`).join('') + v.replace(/VARY/g, 'in') +
      `out vec4 o; void main(){ ${opt.cut || ''} if(uPass>.5){o=vec4(1.);return;} vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; ${frag} }`,
    uniforms: { ...U }, ...Object.fromEntries(Object.entries(opt).filter(([k]) => k !== 'cut')) });
  for (const k in uniforms) m.uniforms[k] = uniforms[k]; // keep references shared
  for (const k in U) m.uniforms[k] = U[k];
  allMats.push(m); return m;
}

// --- textures, drawn once on the GPU -------------------------------------
const TILE = /* glsl */`precision highp float; in vec2 vUv; out vec4 o; uniform float uK;
vec2 h2(vec2 p,float P){ p=mod(p,P); vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+uK*.137); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p,float P){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i,P).x,h2(i+vec2(1,0),P).x,f.x),mix(h2(i+vec2(0,1),P).x,h2(i+1.,P).x,f.x),f.y); }
float fb(vec2 u,float P,int n){ float a=0.,s=.5; for(int i=0;i<n;i++){ a+=vn(u*P,P)*s; P*=2.; s*=.5; } return a; }
float rg(vec2 u,float P,int n){ float a=0.,s=.5; for(int i=0;i<n;i++){ float v=1.-abs(vn(u*P,P)*2.-1.); a+=v*v*s; P*=2.; s*=.5; } return a; }
vec3 vo(vec2 u,float P){ vec2 p=u*P,i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),r=h2(i+g,P); vec2 d=g+r*.9+.05-f; float q=dot(d,d); if(q<a){b=a;a=q;id=r.x;}else if(q<b)b=q; } return vec3(sqrt(a),sqrt(b),id); }
float H(vec2 u){
 if(uK<.5){ vec2 w=u+(vec2(fb(u,4.,6),fb(u+.37,4.,6))-.5)*.42; vec3 a=vo(w,4.),b=vo(w*vec2(1.,2.)+.31,8.); float cr=mix(1.,smoothstep(0.,.07,a.y-a.x)*.5+.5,smoothstep(.45,.62,fb(u+.6,5.,4))); return (rg(w,3.,8)*.55+fb(u,7.,7)*.45+a.z*.13+b.z*.10)*cr; }
 if(uK<1.5){ vec2 w=u+(vec2(fb(u,3.,3),fb(u+.4,3.,3))-.5)*.13; float r=.5+.5*sin(6.2832*(w.y*13.+w.x*2.)); float g=vn(u*190.,190.); vec3 v=vo(u,24.); float peb=v.z>.8?sat1(1.-v.x*2.6):0.; return r*.22*fb(u+.2,4.,3)*1.6+fb(u,7.,5)*.45+g*.05+peb*.35; }
 if(uK<2.5){ vec2 w=u+(vec2(fb(u,5.,3),fb(u+.7,5.,3))-.5)*.1; vec3 a=vo(w*vec2(1.,1.),16.),b=vo(w+.2,48.); float pl=smoothstep(.02,.34,a.y-a.x); float wr=rg(w,6.,5); return pl*.42*(1.-a.x*.4)+smoothstep(0.,.3,b.y-b.x)*.14+wr*.34; }
 float r=fb(u,5.,6); float s=smoothstep(.48,.62,r); vec3 p=vo(u,30.); return s*.35*rg(u,9.,5)+fb(u,40.,3)*.12*s+.3-s*smoothstep(.25,.0,p.x)*.12; }
`.replace('float H(', 'float sat1(float x){return clamp(x,0.,1.);}\nfloat H(');
function makeTextures(renderer) {
  const g = new THREE.PlaneGeometry(2, 2), sc = new THREE.Scene(), cam = new THREE.Camera(), N = Q.tex;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uK: { value: 0 } }, vertexShader: 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: TILE + `void main(){ float e=1./${N}.; float h=H(vUv),x=H(fract(vUv+vec2(e,0.))),y=H(fract(vUv+vec2(0.,e))); vec3 n=normalize(vec3((h-x)*${N}./26.,(h-y)*${N}./26.,1.)); o=vec4(n.xy*.5+.5,h,fb(vUv+.13,3.,6)); }` });
  sc.add(new THREE.Mesh(g, m)); const an = renderer.capabilities.getMaxAnisotropy();
  ['uTR', 'uTS', 'uTK', 'uTM'].forEach((k, i) => {
    const rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(an, Q.aniso) });
    m.uniforms.uK.value = i; renderer.setRenderTarget(rt); renderer.render(sc, cam); U[k].value = rt.texture;
  });
  renderer.setRenderTarget(null); m.dispose();
  const n = 32, d = new Uint8Array(n * n * n * 2); // tiling 3D noise for silt in the beams
  const lat = (p, seed) => { const a = new Float32Array(p * p * p); let r = seed; for (let i = 0; i < a.length; i++) a[i] = (r = (r * 16807) % 2147483647) / 2147483647; return (x, y, z) => { const f = Math.floor, X = f(x), Y = f(y), Z = f(z), w = t => t * t * (3 - 2 * t), u = w(x - X), v = w(y - Y), q = w(z - Z), g = (i, j, k) => a[((X + i) % p) + ((Y + j) % p) * p + ((Z + k) % p) * p * p], l = W.mix; return l(l(l(g(0, 0, 0), g(1, 0, 0), u), l(g(0, 1, 0), g(1, 1, 0), u), v), l(l(g(0, 0, 1), g(1, 0, 1), u), l(g(0, 1, 1), g(1, 1, 1), u), v), q); }; };
  const a = lat(4, 7), b = lat(8, 77), c = lat(16, 777); let i = 0;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { d[i++] = 255 * (a(x / 8, y / 8, z / 8) * .5 + b(x / 4, y / 4, z / 4) * .32 + c(x / 2, y / 2, z / 2) * .18); d[i++] = 255 * b(x / 4 + 3, y / 4 + 1, z / 4 + 5); }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.uN3.value = t;
}

// --- surface materials ----------------------------------------------------
const ROCK_FRAG = /* glsl */`
 float far=distance(P0,uCam); vec3 n0=N; Tx a=tri(uTR,P0*.085,N,1.25); ${Q.hi ? 'Tx b=tri(uTR,P0*.31+.37,N,1.1);' : 'Tx b=a;'}
 float up=n0.y+(a.h-.5)*.9+(b.h-.5)*.35; float sed=smoothstep(.52,.86,up)*DUST;
 vec3 n=normalize(a.n+(b.n-n0)*.8); float cav=smoothstep(.12,.55,a.h)*mix(1.,smoothstep(.1,.5,b.h),.6);
 float dp=-P0.y; float st=fract(P0.y*.09+a.v*.5);
 vec3 al=mix(vec3(.085,.082,.080),vec3(.20,.175,.15),a.v)*mix(.7,1.25,smoothstep(.2,.8,st)); al=mix(al,vec3(.22,.105,.05),smoothstep(.56,.75,a.v)*.55);
 al*=.45+cav*.95;
 float top=smoothstep(95.,35.,dp); vec3 crust=mix(vec3(.16,.20,.09),vec3(.33,.11,.16),smoothstep(.4,.65,b.v)); crust=mix(crust,vec3(.42,.25,.10),smoothstep(.6,.72,b.h)); al=mix(al,crust*(.5+b.h),top*.75);
 float vent=exp(-pow(distance(P0.xz,VENT)/27.,2.)); al=mix(al,vec3(.34,.17,.035)*(.4+b.h),vent*smoothstep(.45,.62,b.v)*.8); al*=1.-vent*.35;
 ${Q.hi ? 'Tx s=tri(uTS,P0*.16,N,.9); vec3 sc=mix(vec3(.30,.27,.22),vec3(.43,.40,.34),s.h)*(.6+.6*a.v); sc=mix(sc,vec3(.5,.47,.38)*(.6+.6*s.h),top);' : 'Tx s=a; vec3 sc=vec3(.36,.33,.28)*(.6+.6*a.v);'}
 al=mix(al,sc,sed*(1.-vent*.6)); n=normalize(mix(n,s.n,sed)); float ro=mix(.72-.25*b.h,.95,sed);
`;
let terrainMat;
function makeTerrainMat() {
  terrainMat = mat({ attrs: 'in float ao;', vary: 'VARY float vA;', vert: 'vA=ao;',
    frag: ROCK_FRAG.replace(/P0/g, 'vP').replace(/DUST/g, '1.').replace(/VENT/g, `vec2(${W.cx(640).toFixed(2)},-640.)`) + 'float o2=vA*vA*(.35+.65*cav); vec3 c=shade(vP,n,al,ro,0.,o2,0.); c+=sonar(vP,n,vec3(.10,.85,.80)); o=vec4(fog(c,vP),1.);' });
}
