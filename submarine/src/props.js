// ---------------------------------------------------------------------------
// PROPS: geometry helpers, the submersible, the wreck, the whale fall, vents and sea life
// ---------------------------------------------------------------------------
let seed = 4242; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, RR = (a, b) => a + (b - a) * R();
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
const both = o => { o.traverse(m => m.layers.enable(1)); return o; }; // layer 1 casts headlamp shadows
function geoFrom(d) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 3)); g.setAttribute('ao', new THREE.BufferAttribute(d.ao, 1)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); return g; }
function xf(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return g.applyMatrix4(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz))); }
// merge parts: [geometry, colour, roughness, metalness, emission]
function merge(parts) {
  let n = 0, m = 0; for (const [g] of parts) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n * 3), I = new Uint32Array(m); let v = 0, k = 0; const c = new THREE.Color();
  for (const [g, col = 0x888888, ro = .6, me = 0, em = 0] of parts) {
    const q = g.attributes.position.count; P.set(g.attributes.position.array.subarray(0, q * 3), v * 3); N.set(g.attributes.normal.array.subarray(0, q * 3), v * 3); c.set(col);
    for (let i = 0; i < q; i++) { C.set([c.r, c.g, c.b], (v + i) * 3); S.set([ro, me, em], (v + i) * 3); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = g.index.array[i] + v; else for (let i = 0; i < q; i++) I[k++] = i + v; v += q;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('col', new THREE.BufferAttribute(C, 3)); o.setAttribute('rme', new THREE.BufferAttribute(S, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
function tube(pts, rad, sides = 6, caps = true) { // pts: Vector3[], rad: number[]
  const n = pts.length, P = [], N = [], I = []; let u = V3(.31, .9, .17);
  for (let i = 0; i < n; i++) { const t = pts[min(i + 1, n - 1)].clone().sub(pts[max(i - 1, 0)]).normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); const b = t.clone().cross(u);
    for (let j = 0; j < sides; j++) { const a = j / sides * TAU, c = Math.cos(a), s = Math.sin(a), nx = u.x * c + b.x * s, ny = u.y * c + b.y * s, nz = u.z * c + b.z * s; P.push(pts[i].x + nx * rad[i], pts[i].y + ny * rad[i], pts[i].z + nz * rad[i]); N.push(nx, ny, nz); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; I.push(a, b, a + sides, b, b + sides, a + sides); }
  if (caps) for (const [i, f] of [[0, 0], [n - 1, 1]]) { const c = P.length / 3; P.push(pts[i].x, pts[i].y, pts[i].z); const t = pts[f ? n - 1 : 1].clone().sub(pts[f ? n - 2 : 0]).normalize().multiplyScalar(f ? 1 : -1); N.push(t.x, t.y, t.z); for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; f ? I.push(a, b, c) : I.push(b, a, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); return g;
}
const rod = (a, b, r, s = 6) => tube([a, b], [r, r], s);
const { min, max, abs, PI } = Math, TAU = PI * 2;
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z), S = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b), C = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), T = (r, t, a = 10, b = 28) => new THREE.TorusGeometry(r, t, a, b);
let M = {};
function makePropMats() {
  const attrs = 'in vec3 col; in vec3 rme;', vary = 'VARY vec3 vC; VARY vec3 vR; VARY vec3 vO;', vert = 'vC=col; vR=rme; vO=p;';
  M.col = mat({ attrs, vary, vert, uniforms: { uGain: { value: 1, t: 'float' } }, frag: 'vec3 c=shade(vP,N,vC,vR.x,vR.y,1.,0.)+vC*vR.z*uGain; c+=sonar(vP,N,vec3(.10,.85,.80)); o=vec4(fog(c,vP),1.);' });
  M.hull = mat({ attrs: 'in float ao;', vary: 'VARY float vA; VARY vec3 vO; VARY vec3 vNo;', vert: 'vA=ao; vO=p; vNo=n;', uniforms: { tT: { value: labelTexture(), t: 'sampler2D' } }, frag: `
    vec3 q=vO, no=normalize(vNo); vec3 al=vec3(.92,.37,.014); float ro=.34, me=0.;
    float gr=texture(uTM,q.zy*.31).z, gr2=texture(uTM,q.xz*.22+.4).w;
    // panel seams and rivets
    float L=1.; vec2 pz=vec2(q.z,q.y); float seam=min(min(abs(q.z+.55),abs(q.z+1.75)),min(abs(q.z-1.15),abs(q.z+2.5))); seam=min(seam,abs(q.y-.02)+step(1.1,abs(q.x))*9.); L*=smoothstep(.004,.016,seam);
    float rv=length(vec2(fract(q.y*7.)-.5,(abs(seam-.06))*7.)); float riv=smoothstep(.18,.1,rv)*step(.3,abs(no.x));
    if(abs(q.x)>.72&&q.y<-.62&&q.z<1.9){ al=mix(al,vec3(.02,.022,.025),smoothstep(-.8,-.83,q.y)); ro=.55; }
    if(abs(q.x)<.12&&q.z<-1.3&&q.y>1.02){ float s=step(.5,fract((q.z+q.y)*2.6)); al=mix(vec3(.03),al,s); }
    if(abs(q.x)>.55&&no.x*q.x>0.&&abs(no.x)>.55){ vec2 u=vec2((q.x>0.?-1.:1.)*(q.z+1.4)/1.75+.5,(q.y-.05)/.44); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) al=mix(al,vec3(.025,.03,.035),texture(tT,u).r); }
    float dirt=smoothstep(.46,.7,gr*.55+gr2*.55-no.y*.1-q.y*.05); al=mix(al,vec3(.20,.13,.07),dirt*.6); ro=mix(ro,.8,dirt); float scr=smoothstep(.64,.7,gr)*smoothstep(.5,.6,gr2); al=mix(al,vec3(.35),scr*.6); 
    al*=mix(.18,1.,L); al*=1.+riv*.25; N=normalize(N+vec3(0.,riv*.2,0.));
    vec3 c=shade(vP,N,al,ro,me,vA*vA,0.); o=vec4(fog(c,vP),1.);` });
  M.glass = mat({ transparent: true, depthWrite: false, side: THREE.FrontSide, frag: `vec3 V=normalize(uCam-vP); float f=pow(1.-abs(dot(N,V)),3.); vec3 R=reflect(-V,N); vec3 c=water(R)*(.35+f)*2.2+spec(N,V,normalize(${SUN_D}),vec3(.05),.02)*vec3(.3,.8,1.)*exp(min(vP.y,0.)/36.)*2.*uSun; c+=vec3(.10,.17,.19)*f*(.08+exp(min(vP.y,0.)/40.));
    float hl=smoothstep(.985,.995,dot(N,normalize(V+vec3(.35,.75,.0))))*.35; c+=hl*vec3(.5,.8,.9)*(.12+exp(min(vP.y,0.)/40.)); o=vec4(fog(c,vP),f*.55+.05+hl*.3);` });
  M.lens = mat({ uniforms: { uOn: { value: 1, t: 'float' } }, frag: 'o=vec4(vec3(1.,.93,.8)*(.05+uOn*22.),1.);' });
  M.rock = mat({ attrs: 'in float ao;', vary: 'VARY float vA; VARY vec3 vO; VARY vec3 vT;', vert: 'vA=ao; vO=p; vT=M[3].xyz;', frag: ROCK_FRAG.replace(/P0/g, 'vP').replace(/DUST/g, '.85').replace(/VENT/g, `vec2(${W.cx(640).toFixed(2)},-640.)`) + 'vec3 c=shade(vP,n,al,ro,0.,vA*vA*(.35+.65*cav),0.); c+=sonar(vP,n,vec3(.10,.85,.80)); o=vec4(fog(c,vP),1.);' });
  M.chim = mat({ attrs: 'in float ao;', vary: 'VARY float vA; VARY vec3 vO;', vert: 'vA=ao; vO=p;', frag: `Tx a=tri(uTR,vP*.14,N,1.5); float k=smoothstep(.45,.7,a.v); vec3 al=mix(vec3(.05,.045,.045),vec3(.36,.2,.05),k)*(.4+a.h); al=mix(al,vec3(.42,.4,.36),smoothstep(.62,.8,a.v)*.8);
    float hot=smoothstep(9.,16.5,vO.y)*smoothstep(.5,.22,a.h); vec3 c=shade(vP,a.n,al,.75,0.,vA*vA,0.)+vec3(1.,.24,.03)*hot*1.6*(.7+.3*sin(uTime*2.+vP.x)); c+=sonar(vP,a.n,vec3(.10,.85,.80)); o=vec4(fog(c,vP),1.);` });
  M.ship = mat({ attrs, vary, vert, side: THREE.DoubleSide, uniforms: { tN: { value: shipName(), t: 'sampler2D' } },
    cut: 'float hz=vO.z+13.; float hole=texture(uTM,vO.zy*.045).w; if(vR.z>.5&&vR.z<1.5&&(hz<7.*hole*1.6||hole>.735)) discard;',
    frag: `Tx a=tri(uTM,vO*.11,N,1.7), b=tri(uTM,vO*.43,N,1.4); float ru=smoothstep(.36,.6,a.v+.16*(b.h-.4)); vec3 rust=mix(vec3(.10,.040,.018),vec3(.32,.125,.035),b.v)*(.55+b.h*1.2);
    vec3 al=vC; if(vR.z>.5&&vR.z<1.5){ al=mix(vec3(.27,.045,.03),vC,smoothstep(5.3,5.5,vO.y)); vec2 u=vec2((vO.x>0.?1.:-1.)*(vO.z-21.5)/15.+.5,(vO.y-10.6)/2.1); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) al=mix(al,vec3(.75,.74,.7),texture(tN,vec2(1.-u.x,u.y)).r);
      vec2 g=vec2(fract(vO.z*.3)-.5,(vO.y-8.6)*.3); float r=length(g); if(vO.z<16.){ al=mix(al,vec3(.01),smoothstep(.115,.1,r)); ru*=smoothstep(.09,.13,r); al=mix(al,vec3(.3,.24,.14),smoothstep(.02,.0,abs(r-.13))); } }
    if(vR.z>1.5){ vec3 q=vO; vec2 g=vec2(fract((abs(N.x)>.5?q.z:q.x)*.55)-.5,fract((q.y-13.)/3.1)-.6); if(abs(N.y)<.4&&abs(g.x)<.33&&abs(g.y)<.17){ al=vec3(.008); ru*=.15; } }
    float strk=texture(uTM,vec2(vO.z*.16+vO.x*.16,vO.y*.018)).w; ru=sat(ru+smoothstep(.5,.66,strk)*.7); al=mix(al,rust,ru); vec3 n=normalize(mix(N,b.n,.75)+a.n*.35); float up=smoothstep(.55,.9,N.y+(a.h-.4)*.6); al=mix(al,vec3(.33,.30,.25)*(.6+a.v*.6),up*.85);
    vec3 c=shade(vP,n,al,mix(.45,.9,max(ru,up)),.0,.35+.65*smoothstep(0.,14.,vO.y),0.); c+=sonar(vP,n,vec3(.10,.85,.80)); o=vec4(fog(c,vP),1.);` });
  M.bone = mat({ attrs, vary, vert, frag: `Tx a=tri(uTM,vP*.12,N,1.2),b=tri(uTK,vP*.35,N,1.); vec3 al=mix(vec3(.62,.56,.43),vec3(.24,.18,.11),smoothstep(.42,.7,a.v)); al*=.55+b.h*.9; al=mix(al,vec3(.35,.10,.07),smoothstep(.62,.72,a.v+.12*b.h)*.2); vec3 n=normalize(N+b.n*.8+a.n*.5); vec3 c=shade(vP,n,al,.62,0.,.8,.25); c+=sonar(vP,n,vec3(.10,.85,.80)); o=vec4(fog(c,vP),1.);` });
  // swaying, instanced growth
  const sway = 'vec3 ip=(M*vec4(0.,0.,0.,1.)).xyz; float hh=max(p.y,0.); vSeed=h11(ip.x*3.1+ip.z*7.7); float sw=sin(uTime*(.7+vSeed*.5)+ip.x*.3+ip.z*.2+p.y*.6)*.09+sin(uTime*1.7+vSeed*9.+p.y)*.03; p.x+=sw*hh*SW; p.z+=sw*.7*hh*SW;';
  M.grow = mat({ attrs, vary: vary + 'VARY float vSeed;', vert: vert + sway.replace(/SW/g, '1.'), side: THREE.DoubleSide, frag: `vec3 al=vC*(.65+.7*vSeed); float tx=texture(uTK,vO.xy*.4+vSeed).z; al*=.6+tx; vec3 c=shade(vP,N,al,vR.x,0.,sat(.35+vO.y*.6),.45); c+=vR.z*vC*(.6+.4*sin(uTime*1.3+vSeed*20.))*1.4; c+=sonar(vP,N,vec3(.10,.85,.80)); o=vec4(fog(c,vP),1.);` });
  M.jelly = mat({ attrs: 'in vec3 col;', vary: 'VARY vec3 vC; VARY float vSeed; VARY float vY;', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vert: `vec3 ip=(M*vec4(0.,0.,0.,1.)).xyz; vSeed=h11(ip.x*3.1+ip.z*7.7); vC=col; vY=p.y; float t=uTime*(1.1+vSeed*.5)+vSeed*20.; float pu=sin(t); pu=pu*abs(pu); if(p.y>-.42){ float e=smoothstep(.9,-.3,p.y); p.xz*=1.+pu*.20*e; p.y+=pu*.07*(1.-e); } else { float d=-p.y-.4; p.x+=sin(uTime*1.1+p.y*1.4+vSeed*9.+p.z*2.)*.11*d; p.z+=cos(uTime*.9+p.y*1.2+vSeed*5.+p.x*2.)*.11*d; p.xz*=1.+sin(t-d*.9)*.12; }
      p.y+=sin(t-1.)*.12; M[3].y+=sin(uTime*.12+vSeed*30.)*5.; M[3].x+=sin(uTime*.07+vSeed*50.)*6.;`,
    frag: `vec3 V=normalize(uCam-vP); float f=pow(1.-abs(dot(N,V)),2.2); vec3 tn=mix(vec3(.12,.5,1.),mix(vec3(.9,.2,.75),vec3(.25,1.,.75),step(.66,vSeed)),step(.38,vSeed)); vec3 l=(lobe(vP,uL0,uLD0)+lobe(vP,uL1,uLD1))*uLI*LAMP*lampT(vP); l/=1.+l*.45;
    float rib=.6+.4*sin(atan(N.z,N.x)*16.); vec3 c=(tn*(.10+f*.9)*.85*rib+l*.10*(f+.12))*vC.x+vC.y*tn*2.4*(.6+.4*sin(uTime*2.+vY*3.+vSeed*20.))+vC.z*(tn*.35+l*.05); c+=sonar(vP,N,vec3(.05,.3,.3)); o=vec4(glow(c,vP)*smoothstep(3.,14.,distance(vP,uCam)),1.);` });
  M.fish = mat({ attrs: 'in vec4 sd; in vec4 ce;', vary: 'VARY vec3 vO;', vert: `vO=p; float a=uTime*(.16+.10*sd.y)*ce.w+sd.x*6.2832; float r=6.+sd.z*11.+2.*sin(uTime*.3+sd.w*20.); vec3 q=ce.xyz+vec3(cos(a)*r,(sd.w-.5)*9.+sin(a*2.+sd.x*9.)*1.4,sin(a)*r*.7); vec3 f=normalize(vec3(-sin(a)*r,cos(a*2.+sd.x*9.)*2.8,cos(a)*r*.7)*sign(ce.w)); vec3 rt=normalize(cross(vec3(0,1,0),f)),uu=cross(f,rt); p.x+=sin(uTime*9.+sd.x*40.+p.z*3.2)*.13*(.45-p.z); float k=.42+sd.y*.5; p=q+(rt*p.x+uu*p.y+f*p.z)*k; n=rt*n.x+uu*n.y+f*n.z;`,
    frag: `vec3 al=mix(vec3(.62,.70,.74),vec3(.06,.12,.17),smoothstep(-.05,.16,vO.y)); vec3 c=shade(vP,N,al,.22,.75,1.,0.); c+=vec3(.1,.7,1.)*smoothstep(.035,.0,length(vec2(vO.y+.03,fract(vO.z*5.)-.5)*vec2(1.,.2)))*.5*step(abs(vO.z),.5); c+=sonar(vP,N,vec3(.1,.8,.8)); o=vec4(fog(c,vP),1.);` });
  // sea surface seen from below
  M.surf = mat({ side: THREE.DoubleSide, frag: `vec2 p=vP.xz; vec2 g=vec2(0.); float a=1.,fq=.16; for(int i=0;i<5;i++){ float an=float(i)*2.1+.4; vec2 d=vec2(cos(an),sin(an)); float ph=dot(p,d)*fq+uTime*(.6+float(i)*.35)+sin(dot(p,d.yx)*fq*.6); g+=d*cos(ph)*a*.11; fq*=1.9; a*=.72; }
    vec3 n=normalize(vec3(g.x,-1.,g.y)); vec3 V=normalize(vP-uCam); float ct=abs(dot(V,n)); float win=smoothstep(.62,.74,ct); vec3 T=refract(V,n,1.333); vec3 S=normalize(${SUN_D}); vec3 sky=mix(vec3(.25,.62,.80),vec3(.55,.85,.95),sat(T.y)); vec3 c=mix(vec3(.004,.07,.12),sky*.75,win); c+=win*vec3(1.,.96,.85)*(pow(sat(dot(normalize(V+vec3(g.x,0.,g.y)*.8),S)),420.)*46.+pow(sat(dot(normalize(V+vec3(g.x,0.,g.y)*.5),S)),24.)*1.3); o=vec4(fog(c*uSun,vP),1.);` });
}
function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = '#fff'; f(x); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
const labelTexture = () => canvasTex(512, 128, x => { x.font = '700 92px "Saira Condensed","Arial Narrow",sans-serif'; x.textBaseline = 'middle'; x.fillText('PIP', 14, 68); x.font = '600 34px "Saira Condensed","Arial Narrow",sans-serif'; x.fillText('DEEP SURVEY', 180, 48); x.fillText('CREW 01', 180, 90); });
const shipName = () => canvasTex(1024, 144, x => { x.font = '700 128px "Saira Condensed","Arial Narrow",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText('M E R I D I A N', 512, 78); });

function makeSub(shapes) {
  const g = new THREE.Group(), blk = 0x0b0d0f, stl = 0x8d959b;
  const hull = new THREE.Mesh(shapes.hull, M.hull); g.add(hull);
  const p = [];
  // frame, skids, dome collar
  p.push([xf(T(1.27, .085, 10, 44), 0, .2, .3), blk, .4, .5], [xf(T(1.31, .035, 8, 44), 0, .2, .42), stl, .3, 1]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; p.push([xf(S(.035, 6, 5), Math.cos(a) * 1.27, .2 + Math.sin(a) * 1.27, .385), stl, .3, 1]); }
  for (const x of [-1, 1]) {
    p.push([tube([V3(x * .95, -1.52, 2.1), V3(x * .95, -1.62, 1.7), V3(x * .95, -1.62, -2), V3(x * .95, -1.5, -2.4)], [.07, .07, .07, .07], 8), blk, .5, .6]);
    for (const z of [1.3, -.2, -1.7]) p.push([rod(V3(x * .95, -1.62, z), V3(x * 1.15, -1.15, z), .05), blk, .5, .6]);
    // ducted thrusters
    p.push([xf(C(.52, .46, .55, 28), x * 1.72, .28, -2.15, PI / 2), blk, .45, .4]);
    p.push([xf(T(.5, .075, 10, 32), x * 1.72, .28, -1.87), 0xc56a08, .4, 0], [xf(T(.45, .05, 8, 28), x * 1.72, .28, -2.43), stl, .3, 1]);
    p.push([rod(V3(x * 1.0, .28, -1.9), V3(x * 1.4, .28, -2.05), .1), blk, .5, .5], [xf(S(.17, 14, 10), x * 1.72, .28, -1.86, 0, 0, 0, 1, 1, 1.6), stl, .3, 1]);
    // vertical thrusters on the shoulders
    p.push([xf(T(.27, .06, 8, 24), x * 1.42, .52, -.75, PI / 2), blk, .4, .4]);
    // lamp pods
    p.push([rod(V3(x * .55, 1.35, .05), V3(x * 1.05, 1.62, .35), .05), blk, .4, .6], [xf(C(.19, .13, .34, 20), x * 1.05, 1.62, .5, PI / 2), blk, .35, .5], [xf(T(.185, .025, 8, 22), x * 1.05, 1.62, .67), stl, .25, 1]);
    p.push([xf(C(.12, .09, .24, 16), x * .6, -1.25, 2.35, PI / 2), blk, .35, .5]);
    // manipulator arms
    const a = [V3(x * .75, -1.1, 1.9), V3(x * .95, -.95, 2.55), V3(x * .62, -1.2, 3.15)]; p.push([tube(a, [.085, .07, .055], 8), 0xb9c0c4, .3, .9], [xf(S(.12, 10, 8), a[1].x, a[1].y, a[1].z), blk, .4, .5]);
    for (const k of [-1, 1]) p.push([tube([a[2], a[2].clone().add(V3(k * .11, .02, .14)), a[2].clone().add(V3(k * .03, 0, .34))], [.03, .03, .012], 5), stl, .3, 1]);
    p.push([xf(S(.05, 8, 6), x * 1.55, -.35, -2.5), x > 0 ? 0x22ff66 : 0xff2211, .4, 0, 5]);
  }
  p.push([rod(V3(-1.05, 1.62, .35), V3(1.05, 1.62, .35), .045, 8), blk, .4, .6]);
  p.push([rod(V3(0, 1.1, -1.2), V3(0, 2.25, -1.35), .03), stl, .3, 1], [xf(S(.055, 8, 6), 0, 2.28, -1.355), 0xff5a22, .4, 0, 4]);
  for (const z of [-1.0, -1.5]) p.push([xf(T(.16, .03, 6, 16, PI), 0, 1.08, z, 0, PI / 2), stl, .3, 1]);
  // cockpit: seat, pilot, console
  p.push([xf(B(.62, .9, .16), 0, .05, -.28, -.15), 0x14181b, .7], [xf(B(.62, .14, .6), 0, -.42, .08), 0x14181b, .7], [xf(new THREE.CapsuleGeometry(.24, .38, 6, 14), 0, .0, 0, -.1), 0x9c2f14, .8], [xf(S(.185, 18, 14), 0, .52, .04), 0xc98f6b, .6], [xf(S(.2, 18, 12), 0, .57, .0), 0x22180f, .8], [xf(T(.205, .025, 6, 20, PI), 0, .54, .03), blk, .5]);
  for (const x of [-1, 1]) p.push([tube([V3(x * .25, .22, .02), V3(x * .36, -.08, .22), V3(x * .2, -.1, .56)], [.085, .07, .05], 8), 0x9c2f14, .8], [xf(S(.07, 8, 6), x * .205, .53, .04), blk, .5]);
  p.push([xf(B(1.1, .1, .3), 0, -.3, .78, .5), 0x0c0f11, .5]);
  for (let i = 0; i < 9; i++) p.push([xf(B(.09, .05, .02), -.44 + i * .11, -.235, .74, -1.05), [0x2be0c8, 0xffa030, 0x2be0c8, 0xff4020][i % 4], .4, 0, 2.2]);
  p.push([xf(B(.42, .26, .02), 0, -.12, .92, -.5), 0x0b5f66, .3, 0, 1.6]);
  g.add(new THREE.Mesh(merge(p), M.col));
  const lens = []; for (const x of [-1, 1]) lens.push([xf(new THREE.CircleGeometry(.17, 22), x * 1.05, 1.62, .675)], [xf(new THREE.CircleGeometry(.1, 18), x * .6, -1.25, 2.475)]);
  g.add(new THREE.Mesh(merge(lens), M.lens));
  const props = []; for (const x of [-1, 1]) { const b = []; for (let i = 0; i < 5; i++) { const q = B(.13, .42, .025); xf(q, 0, .24, 0, 0, .6); xf(q, 0, 0, 0, 0, 0, i / 5 * TAU); b.push([q, 0xb98a2c, .28, .9]); } const m = new THREE.Mesh(merge(b), M.col); m.position.set(x * 1.72, .28, -2.12); g.add(m); props.push(m); }
  const dome = new THREE.Mesh(S(1.3, 48, 32), M.glass); dome.position.set(0, .2, .62); dome.renderOrder = 5; g.add(dome);
  g.userData = { props, lamps: [V3(-1.05, 1.62, .8), V3(1.05, 1.62, .8)] }; return g;
}
function makeBeacon() {
  const o = 0xd8480c, p = [[xf(S(.62, 24, 16), 0, 0, 0, 0, 0, 0, 1, .9, 1), o, .4], [xf(T(.64, .09, 8, 28), 0, 0, 0, PI / 2), 0x111417, .5, .4], [xf(C(.2, .28, .4), 0, .7, 0), 0x111417, .5, .4], [xf(S(.17, 14, 10), 0, 1.02, 0), 0xff3a12, .3, 0, 9], [rod(V3(.2, .6, 0), V3(.5, 1.9, .1), .02), 0x999999, .3, 1], [tube([V3(0, -.5, 0), V3(.1, -2, .1), V3(0, -4, 0)], [.03, .03, .03], 5), 0x222222, .8]];
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; p.push([rod(V3(Math.cos(a) * .3, .5, Math.sin(a) * .3), V3(Math.cos(a) * .3, 1.3, Math.sin(a) * .3), .025), 0x999999, .3, 1]); } p.push([xf(T(.3, .025, 6, 20), 0, 1.3, 0, PI / 2), 0x999999, .3, 1]);
  return new THREE.Mesh(merge(p), M.col);
}
function makeShip() {
  const P = [], N = [], I = [], NT = 46, NV = 16, hw = (t, v) => 7.4 * Math.pow(max(1 - Math.pow(t, 2.7), 0), .8) * W.mix(Math.pow(v, .3), Math.pow(v, 1.15), Math.pow(t, 1.5)), deck = t => 12.6 + 3.6 * t * t, zz = (t, v) => -13 + 44 * t + 5.5 * v * v * t * t * t;
  for (const sg of [1, -1]) { const o = P.length / 3; for (let i = 0; i <= NT; i++) for (let j = 0; j <= NV; j++) { const t = i / NT, v = j / NV; P.push(sg * (hw(t, v) + .06), v * (deck(t) + 1.1), zz(t, v)); }
    for (let i = 0; i < NT; i++) for (let j = 0; j < NV; j++) { const a = o + i * (NV + 1) + j, b = a + NV + 1; sg > 0 ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); h.setIndex(I); h.computeVertexNormals();
  const dk = []; { const p = [], ix = []; for (let i = 0; i <= NT; i++) { const t = i / NT, w = hw(t, .93); for (let j = 0; j <= 6; j++) p.push((j / 3 - 1) * w, deck(t) + .25 * (1 - (j / 3 - 1) ** 2), zz(t, .93)); } for (let i = 0; i < NT; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j, b = a + 7; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.computeVertexNormals(); dk.push(g); }
  const wh = 0x9da19c, bl = 0x1c2b3a, q = [[h, bl, .6, 0, 1], [dk[0], 0x4a3c2c, .9]];
  q.push([xf(B(10.5, 6.2, 9), 0, 16.1, -6), wh, .6, 0, 2], [xf(B(8.6, 3.1, 6.4), 0, 20.75, -5.6), wh, .6, 0, 2], [xf(B(9.6, .25, 7.4), 0, 22.4, -5.6), wh, .6], [xf(B(11.6, .22, 10), 0, 19.25, -6), wh, .6]);
  q.push([rod(V3(0, 22, -6), V3(.8, 33, -7), .22), wh, .6], [rod(V3(-2.6, 28.5, -6.6), V3(3.8, 29, -6.6), .1), wh, .6], [xf(C(1.2, 1.4, 4.4), 0, 24.4, -9), 0x8d3012, .6]);
  q.push([rod(V3(0, 13.4, 13), V3(0, 25, 13), .32, 8), 0xa58a2a, .6], [rod(V3(0, 15, 13), V3(5.4, 24, 21), .2), 0xa58a2a, .6], [rod(V3(0, 25, 13), V3(5.4, 24, 21), .05), 0x222222, .8], [rod(V3(0, 25, 13), V3(0, 32, -6), .05), 0x222222, .8]);
  q.push([xf(B(4.4, 1.3, 4), 0, 13.9, 7), 0x6d6a5c, .8], [xf(C(.8, .8, 3, 16), 0, 15.1, 20, 0, 0, PI / 2), 0x3c3c3c, .7]);
  for (const s of [1, -1]) { const top = [], mid = []; for (let i = 3; i <= NT; i += 1) { const t = i / NT, x = s * hw(t, 1), y = deck(t) + 1.1, z = zz(t, 1), bent = Math.sin(i * 1.7) * .12; if (i % 2) q.push([rod(V3(x, y, z), V3(x + bent, y + 1.15, z), .045, 4), wh, .6]); top.push(V3(x + bent, y + 1.15, z)); mid.push(V3(x + bent * .5, y + .6, z)); } q.push([tube(top, top.map(() => .055), 5), wh, .6], [tube(mid, mid.map(() => .035), 4), wh, .6]);
    q.push([rod(V3(s * 3.6, 9.4, 28.4), V3(s * 4.0, 6.4, 28.8), .28), 0x222222, .8], [tube([V3(s * 5.3, 7.4, 27.6), V3(s * 4.2, 6.1, 28.8), V3(s * 2.6, 7.2, 30)], [.12, .3, .12], 6), 0x222222, .8]); }
  const geo = merge(q), mesh = new THREE.Mesh(geo, M.ship), s = 268; // bow faces the approaching player
  mesh.scale.setScalar(1.5); mesh.position.set(W.cx(s) - 9, W.floorY(s) - 5, -s - 8); mesh.rotation.set(-.10, .42, .20, 'YXZ'); mesh.updateMatrixWorld(); return both(mesh);
}
function makeWhale(shapes) {
  const q = [], n = 30, sp = i => V3(Math.sin(i * .09) * 2.2, 6.6 + Math.sin(i * .12) * .8 - max(0, i - 20) * .3, 16 - i * 1.55);
  for (let i = 0; i < n; i++) { const c = sp(i), k = 1 - i * .012; if (i > 22 && R() < .3) continue; q.push([xf(C(.62 * k, .62 * k, 1.05, 12), c.x, c.y, c.z, PI / 2 + RR(-.06, .06)), 0xffffff], [xf(B(.2, 1.9 * k, .62), c.x, c.y + 1.2 * k, c.z - .2, -.35), 0xffffff]);
    for (const s of [1, -1]) { q.push([xf(B(1.7 * k, .2, .5), c.x + s * 1.0 * k, c.y, c.z), 0xffffff]);
      if (i > 0 && i < 17) { const w = 6.4 * Math.sin(PI * (i + 3.4) / 22), len = 1; const pts = [], rad = []; let e = len; // the bite: a scalloped arc missing from one side
        if (s > 0 && i > 6 && i < 15) e = .30 + .32 * abs(i - 10.5) / 4.5 + R() * .05; else if (R() < .12) e = .7;
        for (let k2 = 0; k2 <= 12; k2++) { const t = k2 / 12 * e, a = t * 2.55; pts.push(V3(c.x + s * (Math.sin(a) * w + .6 * (1 - t)), c.y + .2 - (1 - Math.cos(a)) * w * .60, c.z - t * 2.2)); rad.push(.34 * (1 - t * .45)); } q.push([tube(pts, rad, 7), 0xffffff]); } } }
  for (const s of [1, -1]) { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(V3(s * (4.2 * Math.sin(t * 2.6 + .28)), .9 + Math.sin(t * 3) * .7, 19 + t * 19)); } q.push([tube(pts, pts.map((_, i) => .55 * (1 - i / 20)), 8), 0xffffff]); }
  const g = new THREE.Group(); g.add(new THREE.Mesh(merge(q), M.bone));
  const sk = shapes.bone.clone(); xf(sk, 0, 4.2, 19, .16, 0, 0, 2.1); g.add(new THREE.Mesh(merge([[sk, 0xffffff]]), M.bone));
  const s = 440; g.position.set(W.cx(s) + 2, W.groundAt(W.cx(s), -s, W.floorY(s) + 20) - .8, -s); g.rotation.y = -.22; g.updateMatrixWorld(); return both(g);
}
const LIGHTS = []; // static world lights {p, c, r, f}
function scatter(scene, shapes) {
  const G = (x, z, y) => { const e = .6, f = W.field, d = V3(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)); return d.normalize(); };
  const inst = (geo, m, list, cast) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((x, i) => im.setMatrixAt(i, x)); im.computeBoundingSphere(); if (cast) both(im); scene.add(im); return im; };
  // branching coral, tube sponge, anemone, tube worm
  const coral = (() => { const q = []; const br = (p, d, l, r, n) => { const e = p.clone().addScaledVector(d, l); q.push([tube([p, p.clone().lerp(e, .5).add(V3(RR(-.05, .05), 0, RR(-.02, .02))), e], [r, r * .85, r * .65], 5, false), n ? 0xb8401c : 0xf08a50, .7]); if (n > 0) for (const s of [-1, 1]) br(e, d.clone().applyAxisAngle(V3(0, 0, 1), s * RR(.25, .6)).applyAxisAngle(UP, RR(-.3, .3)).normalize(), l * RR(.68, .85), r * .66, n - 1); }; br(V3(0, -.2, 0), V3(0, 1, 0), .75, .1, 4); return merge(q); })();
  const sponge = (() => { const q = []; for (let i = 0; i < 6; i++) { const a = i * 1.1, r = i ? .42 : 0, h = RR(.9, 2); q.push([tube([V3(Math.cos(a) * r * .6, -.2, Math.sin(a) * r * .6), V3(Math.cos(a) * r, h * .5, Math.sin(a) * r), V3(Math.cos(a) * r * 1.3, h, Math.sin(a) * r * 1.3), V3(Math.cos(a) * r * 1.3, h * .7, Math.sin(a) * r * 1.3)], [.13, .2, .23, .13], 9, false), 0xd9b23a, .85]); } return merge(q); })();
  const anem = (() => { const q = [[tube([V3(0, -.2, 0), V3(0, .3, 0), V3(0, .5, 0)], [.2, .16, .26], 9), 0x6b2038, .7]]; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, c = Math.cos(a), s = Math.sin(a), k = i % 2 ? .6 : 1; q.push([tube([V3(c * .2, .48, s * .2), V3(c * .55 * k, .85, s * .55 * k), V3(c * .8 * k, .95 + (1 - k), s * .8 * k)], [.045, .035, .02], 4, false), 0xb04a78, .5], [xf(S(.04, 6, 4), c * .8 * k, .95 + 1 - k, s * .8 * k), 0x3fe8d8, .4, 0, 1.6]); } return merge(q); })();
  const worm = (() => { const q = [[tube([V3(0, -.3, 0), V3(.12, .7, .05), V3(.05, 1.5, .16), V3(.2, 2.3, .1)], [.1, .1, .09, .1], 7, false), 0xe6dfcf, .6]]; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; q.push([tube([V3(.2, 2.25, .1), V3(.2 + Math.cos(a) * .13, 2.6, .1 + Math.sin(a) * .13), V3(.2 + Math.cos(a) * .22, 3.0, .1 + Math.sin(a) * .22)], [.05, .075, .015], 4, false), 0xc21410, .45]); } return merge(q); })();
  const lists = {}, put = (k, seg, m) => ((lists[k] ||= {})[seg] ||= []).push(m), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion();
  const drop = (kind, s, x, sc, tilt = .6, ny = .55) => { const f = W.floorY(s), y = W.groundAt(x, -s, f + 26); if (!(y > f - 14)) return; const n = G(x, -s, y); if (n.y < ny) return; qt.setFromUnitVectors(UP, UP.clone().lerp(n, tilt).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, R() * TAU)); put(kind, s / 110 | 0, m4.clone().compose(V3(x, y - .1 * sc, -s), qt, V3(sc, sc * RR(.8, 1.25), sc))); };
  const den = Q.hi ? 1 : .55;
  for (let i = 0; i < 520 * den; i++) { const s = RR(-50, 985), w = s > 940 ? 40 : W.halfW(s); drop('rock', s, W.cx(s) + RR(-1, 1) * w, Math.pow(R(), 2.5) * 3.2 + .5, .8, .4); }
  for (let i = 0; i < 420 * den; i++) { const s = R() < .55 ? RR(-45, 75) : RR(75, 560); drop('coral', s, W.cx(s) + RR(-1, 1) * W.halfW(s), RR(.7, 1.9) * (s < 80 ? 1.3 : 1)); }
  for (let i = 0; i < 260 * den; i++) { const s = R() < .5 ? RR(-45, 75) : RR(75, 600); drop('sponge', s, W.cx(s) + RR(-1, 1) * W.halfW(s), RR(.6, 1.7)); }
  for (let i = 0; i < 480 * den; i++) { const s = RR(90, 930); drop('anem', s, W.cx(s) + RR(-1, 1) * W.halfW(s), RR(.5, 1.3)); }
  const vx = W.cx(640); const ch = []; for (const [dx, ds, k] of [[-13, 4, 1.15], [11, -7, 1.3], [17, 14, .8], [-20, -14, .95], [3, 24, .75]]) { const x = vx + dx, s = 640 + ds, y = W.groundAt(x, -s, W.floorY(s) + 22); ch.push(new THREE.Matrix4().compose(V3(x, y - .8, -s), new THREE.Quaternion().setFromAxisAngle(UP, R() * TAU), V3(k, k, k))); VENTS.push({ p: V3(x + .7 * k, y + 15.4 * k, -s), k }); LIGHTS.push({ p: V3(x + .7 * k, y + 17 * k, -s), c: V3(1, .33, .06).multiplyScalar(170 * k), r: 46, f: 1 });
    for (let i = 0; i < 100 * den; i++) { const a = R() * TAU, r = (3.6 + Math.pow(R(), 2) * 8) * k; drop('worm', s + Math.sin(a) * r, x + Math.cos(a) * r, RR(.7, 1.5), .5, .3); } }
  inst(shapes.chimney, M.chim, ch, true);
  const geos = { rock: [shapes.boulder, M.rock], coral: [coral, M.grow], sponge: [sponge, M.grow], anem: [anem, M.grow], worm: [worm, M.grow] };
  for (const k in lists) for (const s in lists[k]) inst(geos[k][0], geos[k][1], lists[k][s], k !== 'anem');
  // coral gardens on the shelf where you surface
  const top = []; for (let i = 0; i < 520 * den; i++) { const a = R() * TAU, r = 30 + Math.pow(R(), 1.5) * 70, x = W.CH.x + Math.cos(a) * r, z = W.CH.z + Math.sin(a) * r, y = W.groundAt(x, z, -30); if (!(y > -60)) continue; qt.setFromAxisAngle(UP, R() * TAU); top.push([m4.clone().compose(V3(x, y - .1, z), qt, V3(1, 1, 1).multiplyScalar(RR(1, 3))), i % 3]); }
  [coral, sponge, shapes.boulder].forEach((g, k) => inst(g, k === 2 ? M.rock : M.grow, top.filter(t => t[1] === k).map(t => t[0]), true));
  // jellyfish
  const jg = (() => { const P = [], N = [], C = [], I = []; const add = (p, n, c) => { P.push(...p); N.push(...n); C.push(...c); return P.length / 3 - 1; }; const nu = 24;
    for (const [sc, c] of [[1, [1, 0, 0]], [.55, [.5, .10, 0]]]) { const o = P.length / 3; for (let i = 0; i <= 10; i++) { const a = i / 10 * 1.75, y = (Math.cos(a) * .85 + .05) * sc, r = Math.sin(a) * sc * (i > 8 ? 1.0 - (i - 8) * .05 : 1); for (let j = 0; j <= nu; j++) { const b = j / nu * TAU; add([Math.cos(b) * r, y, Math.sin(b) * r], [Math.cos(b) * Math.sin(a), Math.cos(a), Math.sin(b) * Math.sin(a)], c); } } for (let i = 0; i < 10; i++) for (let j = 0; j < nu; j++) { const a = o + i * (nu + 1) + j, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
    for (let k = 0; k < 18; k++) { const b = k / 18 * TAU, arm = k % 4 === 0, r0 = arm ? .22 : .93, L = arm ? 2.8 : 4.2 + (k * 7 % 5) * .6, w = arm ? .13 : .018, c = Math.cos(b), s = Math.sin(b); let pr; for (let i = 0; i <= 14; i++) { const t = i / 14, y = -.1 - t * L, ww = w * (1 - t * .7) * (arm ? 1 + .5 * Math.sin(i * 2.1) : 1), bead = !arm && i % 3 === 0 ? .35 : .04; const a1 = add([c * r0 - s * ww, y, s * r0 + c * ww], [c, 0, s], [0, bead, arm ? 1 : .5]), a2 = add([c * r0 + s * ww, y, s * r0 - c * ww], [c, 0, s], [0, bead, arm ? 1 : .5]); if (pr) I.push(pr[0], pr[1], a1, a1, pr[1], a2); pr = [a1, a2]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('col', new THREE.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); return g; })();
  for (const [a, b, n] of [[150, 235, 9], [318, 412, 22], [450, 600, 12], [700, 850, 10]]) { const l = []; for (let i = 0; i < n; i++) { const s = RR(a, b), k = R() < .08 ? 3.2 : RR(.8, 1.9); l.push(new THREE.Matrix4().compose(V3(W.cx(s) + RR(-.75, .75) * W.halfW(s), W.floorY(s) + RR(9, 34), -s), new THREE.Quaternion().setFromEuler(new THREE.Euler(RR(-.35, .35), 0, RR(-.35, .35))), V3(k, k, k))); } const im = inst(jg, M.jelly, l); im.renderOrder = 3; im.frustumCulled = false; JELLY.push({ m: im, s: (a + b) / 2, w: (b - a) / 2 + 150 }); }
  // fish schools
  const fg = (() => { const g = S(.5, 9, 7); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); p.setXYZ(i, p.getX(i) * .22, y * .46 * (1 - max(0, -z) * .7), z); } g.computeVertexNormals(); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -.38, 0, .21, -.68, 0, .0, -.56, 0, 0, -.38, 0, 0, -.56, 0, -.21, -.68]), 3)); t.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(18).map((_, i) => i % 3 ? 0 : 1), 3)); return merge([[g], [t]]); })();
  for (const [s, dy, n, w] of [[22, 13, 130, 1], [66, 22, 130, -1], [150, 20, 90, 1], [252, 22, 120, -1], [1003, 'top', 160, 1]]) { const N = n * den | 0, g = new THREE.InstancedBufferGeometry(); g.index = fg.index; for (const k of ['position', 'normal']) g.setAttribute(k, fg.attributes[k]); const a = new Float32Array(N * 4).map(() => R()), c = new Float32Array(N * 4), x = W.cx(s), y = dy === 'top' ? -26 : W.floorY(s) + dy; for (let i = 0; i < N; i++) c.set([x + (s < 70 ? -14 * w : 0), y, -s, w], i * 4); g.setAttribute('sd', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('ce', new THREE.InstancedBufferAttribute(c, 4)); g.instanceCount = N; const m = new THREE.Mesh(g, fishMat()); m.frustumCulled = false; scene.add(m); JELLY.push({ m, s, w: 130 }); }
  const sf = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), M.surf); sf.rotation.x = -PI / 2; sf.renderOrder = -1; scene.add(sf); M.sea = sf;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), mat({ side: THREE.BackSide, depthWrite: false, depthTest: false, frag: 'o=vec4(water(normalize(vP-uCam)),1.);' })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); M.sky = sky;
}
const fishMat = () => (M.fish.side = THREE.DoubleSide, M.fish);
const VENTS = [], JELLY = [];
function setLights() { // faint fill so the two set pieces read from a distance
  const s1 = 268, s2 = 440; for (const [s, dx, dy, ds, k, r] of [[s1, 6, 44, -34, 520, 85.5], [s1, -24, 34, 14, 260, 70.5], [s2, 10, 30, -14, 300, 70.5], [s2, -10, 26, 22, 220, 60.5]]) LIGHTS.push({ p: V3(W.cx(s) + dx, W.floorY(s) + dy, -s - ds), c: V3(.22, .52, .62).multiplyScalar(k * 4.5), r }); }

// --- drifting particles ---------------------------------------------------
function makeSnow() {
  const N = Q.snow, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3).map(() => R()), a = new Float32Array(N).map(() => R()); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('sd', new THREE.BufferAttribute(a, 1));
  const u = { ...U, uH: { value: 800 } };
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: LIBV + `in float sd; uniform float uH; out vec3 vL; out float vF; void main(){ float R0=sd<.5?17.:46.; vec3 dr=vec3(sin(uTime*.21+sd*40.)*.8,-uTime*(.25+sd*.4),cos(uTime*.17+sd*70.)*.8); vec3 q=(fract(position+(dr-uCam)/(2.*R0))-.5)*2.*R0; vec3 P=uCam+q; vec4 mv=viewMatrix*vec4(P,1.); float d=length(q);
     vec3 l=(lobe(P,uL0,uLD0)+lobe(P,uL1,uLD1))*uLI*LAMP*lampT(P); if(l.x>.01) l*=shadow(P); for(int i=0;i<${MAX_PL};i++){ if(uPL[i].w<=0.) continue; vec3 v=uPL[i].xyz-P; float r=length(v); float f=sat(1.-r/uPL[i].w); l+=uPC[i]*f*f/(r*r+2.)*.6; } l+=vec3(.05,.3,.42)*exp(min(P.y,0.)/34.)*uSun*.55+vec3(.001,.004,.006);
     float sz=(.018+pow(sd,14.)*.07)*(sd<.5?1.:1.35); float px=sz*uH/max(-mv.z,.2); float blur=smoothstep(3.,.4,-mv.z); px+=blur*sz*uH*.5; vF=min(1.,px*px*.35)/(1.+blur*14.)*smoothstep(R0,R0*.55,d)*smoothstep(.25,1.,-mv.z); vL=l*exp(-uSig*d)*.55; gl_PointSize=clamp(px*1.6,1.6,38.); gl_Position=projectionMatrix*mv; if(P.y>-.3) gl_Position=vec4(9.); }`,
    fragmentShader: 'precision highp float; in vec3 vL; in float vF; out vec4 o; void main(){ vec2 c=gl_PointCoord*2.-1.; float r=dot(c,c); if(r>1.) discard; o=vec4(vL*vF*(1.-r)*(1.-r*.3),1.); }' });
  const q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = 4; q.userData.u = u; return q;
}
// a small CPU pool for bubbles, kicked-up silt and vent smoke
function makePuffs() {
  const N = Q.hi ? 520 : 300, g = new THREE.BufferGeometry(), P = new Float32Array(N * 3), A = new Float32Array(N * 4), K = new Float32Array(N); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 4)); g.setAttribute('kd', new THREE.BufferAttribute(K, 1));
  const u = { ...U, uH: { value: 800 } }, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u,
    vertexShader: LIBV + `in vec4 a; in float kd; uniform float uH; out vec4 vC; out vec2 vS; out float vK; void main(){ vec3 P=position; vec4 mv=viewMatrix*vec4(P,1.); vec3 l=(lobe(P,uL0,uLD0)+lobe(P,uL1,uLD1))*uLI*LAMP*lampT(P); for(int i=0;i<${MAX_PL};i++){ if(uPL[i].w<=0.) continue; vec3 v=uPL[i].xyz-P; float r=length(v); float f=sat(1.-r/uPL[i].w); l+=uPC[i]*f*f/(r*r+5.)*.7; } l+=vec3(.05,.3,.4)*exp(min(P.y,0.)/34.)*uSun*.6+vec3(.001,.003,.004); vK=kd; vS=vec2(a.z,a.w); float d=length(mv.xyz); vec3 tn=kd<.5?vec3(.8,.95,1.):kd<1.5?vec3(.34,.30,.24):vec3(.075,.07,.07);
     vC=vec4(l*tn*exp(-uSig*d)*(kd<.5?.5:.34),a.y*smoothstep(.6,3.,d)); gl_PointSize=a.y<=0.?0.:clamp(a.x*uH/max(-mv.z,.3),1.,uH*.6); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: LIB + `uniform sampler2D uTK,uTR; in vec4 vC; in vec2 vS; in float vK; out vec4 o; void main(){ vec2 c=gl_PointCoord*2.-1.; float r=length(c); if(r>1.) discard; if(vK<.5){ float b=smoothstep(.55,.95,r)*smoothstep(1.,.93,r)+smoothstep(.35,.0,length(c-vec2(-.35,-.4)))*.8; o=vec4(vC.rgb*b*vC.a,b*vC.a*.25); } else { float an=vS.x*6.28+uTime*.1*(vS.x-.5); vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*c; float n=texture(uTR,q*.17+vS.x).w; float d=smoothstep(1.,.1,r)*smoothstep(.28,.72,n+.18*(1.-r)); o=vec4(vC.rgb*d*vC.a,d*vC.a*.85); } }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4; const it = Array.from({ length: N }, () => ({ t: 1e9, L: 1 })); let nx = 0;
  return { pts, u, emit(kind, p, v, size, life, al = 1, grow = 0) { const o = it[nx]; nx = (nx + 1) % N; o.k = kind; o.x = p.x; o.y = p.y; o.z = p.z; o.vx = v.x; o.vy = v.y; o.vz = v.z; o.s = size; o.L = life; o.t = 0; o.al = al; o.g = grow; o.r = Math.random(); },
    step(dt) { for (let i = 0; i < N; i++) { const o = it[i]; o.t += dt; const f = o.t / o.L; if (f >= 1) { A[i * 4 + 1] = 0; continue; } const dr = Math.exp(-dt * (o.k ? .7 : 1.2)); o.vx *= dr; o.vz *= dr; if (o.k === 0) o.vy += (3.2 - o.vy) * dt; else if (o.k === 1) o.vy *= dr; o.x += (o.vx + (o.k ? 0 : Math.sin(o.t * 7 + o.r * 9) * .5)) * dt; o.y += o.vy * dt; o.z += o.vz * dt; P[i * 3] = o.x; P[i * 3 + 1] = o.y; P[i * 3 + 2] = o.z; A[i * 4] = o.s * (1 + o.g * f); A[i * 4 + 1] = o.al * min(1, f * 7) * (1 - f) ** 1.2; A[i * 4 + 2] = o.r; A[i * 4 + 3] = f; K[i] = o.k; }
      for (const k in g.attributes) g.attributes[k].needsUpdate = true; } };
}
