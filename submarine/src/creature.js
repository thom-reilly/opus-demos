// ---------------------------------------------------------------------------
// THE CREATURE: 360 m long. The head is sculpted, the body follows the exact path the head took.
// ---------------------------------------------------------------------------
const NSP = 160, BODY = 300;
const CU = { uSp: { value: null, v: 'sampler2D' }, uRock: { value: 1, t: 'float' }, uGlow: { value: 0, t: 'float' }, uWave: { value: 1e4, t: 'float' }, uThroat: { value: 0, t: 'float' } };
function makeCreature(shapes) {
  const data = new Float32Array(NSP * 2 * 4), tex = new THREE.DataTexture(data, NSP, 2, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; CU.uSp.value = tex;
  const rad = s => W.mix(12.4, 15.2, W.ss(0, 45, s)) * Math.pow(max(1 - Math.pow(s / BODY, 1.9), 0), .72) + .25;
  const SK = `uniform float uRock,uGlow,uWave,uThroat;`;
  const SKIN = /* glsl */`
   float cam=uRock; Tx a=tri(uTK,Q0*.075,NO,1.5),b=tri(uTK,Q0*.27,NO,1.2);
   vec3 nl=normalize(a.n+(b.n-NO)*.75); vec3 n=normalize(nl.x*BX+nl.y*BY+nl.z*BZ); float cav=smoothstep(.1,.6,a.h)*(.45+.55*smoothstep(.1,.5,b.h));
   vec3 al=mix(vec3(.030,.040,.052),vec3(.105,.115,.12),smoothstep(.35,.7,a.v)); al=mix(al,vec3(.30,.27,.23),smoothstep(.05,-.75,BELLY)*.75); al*=.35+cav*1.1; al=mix(al,vec3(.36,.33,.29),smoothstep(.63,.72,b.v+.06*a.v)*.55);
   vec3 rk=mix(vec3(.085,.082,.080),vec3(.20,.175,.15),a.v)*(.45+cav); float sd=smoothstep(.35,.8,n.y+(a.h-.5)*.7); rk=mix(rk,vec3(.36,.33,.28)*(.6+.6*a.v),sd); al=mix(al,rk,cam);
   float ro=mix(.34+.3*(1.-cav),.86,cam); float wv=exp(-pow((LONG-uWave)*.028,2.))*3.2; float pls=.55+.45*sin(LONG*.055+uTime*1.5); float gl=uGlow*(.35+pls*.8)+wv;`;
  const BLIP = 'float blip(vec2 q){ float r=length(q); return smoothstep(1.,.45,r)*1.0+exp(-r*r*1.1)*.16; }';
  const cu = CU, uni = { uRock: cu.uRock, uGlow: cu.uGlow, uWave: cu.uWave, uThroat: cu.uThroat };
  // body -----------------------------------------------------------------
  const frame = `float fs=sN*float(${NSP - 1}); int i0=int(min(fs,float(${NSP - 2}))); float ft=fs-float(i0); vec3 a0=texelFetch(uSp,ivec2(i0,0),0).xyz,a1=texelFetch(uSp,ivec2(i0+1,0),0).xyz; vec3 am=texelFetch(uSp,ivec2(max(i0-1,0),0),0).xyz,a2=texelFetch(uSp,ivec2(min(i0+2,${NSP - 1}),0),0).xyz; vec3 u0=texelFetch(uSp,ivec2(i0,1),0).xyz,u1=texelFetch(uSp,ivec2(i0+1,1),0).xyz;
    vec3 c0=.5*(2.*a0+(a1-am)*ft+(2.*am-5.*a0+4.*a1-a2)*ft*ft+(3.*a0-am-3.*a1+a2)*ft*ft*ft); vec3 tg=normalize(mix(a1-am,a2-a0,ft)); vec3 up=mix(u0,u1,ft); up=normalize(up-tg*dot(up,tg)); vec3 rt=normalize(cross(up,-tg));`;
  const bodyM = mat({ attrs: 'in vec2 sa; in float rr;', vary: 'VARY vec3 vQ; VARY vec3 vNO; VARY vec3 vBX; VARY vec3 vBY; VARY vec3 vBZ;', uniforms: { uSp: cu.uSp, ...uni },
    vert: `float sN=sa.x; ${frame} float br=1.+.012*sin(uTime*.5+sN*20.); vec2 e=vec2(sin(sa.y)*.92,cos(sa.y)*1.06); vec3 lp=vec3(e*rr*br,-sN*${BODY}.); vQ=lp; vNO=normalize(vec3(sin(sa.y)*1.06,cos(sa.y)*.92,0.)); vBX=rt; vBY=up; vBZ=-tg; p=c0+rt*lp.x+up*lp.y; n=rt*vNO.x+up*vNO.y;`,
    frag: `vec3 Q0=vQ,NO=normalize(vNO),BX=normalize(vBX),BY=normalize(vBY),BZ=normalize(vBZ); float LONG=-vQ.z; float BELLY=NO.y; ` + SKIN + `
     float R0=length(vQ.xy); float ang=atan(abs(vQ.x),vQ.y); vec3 em=vec3(0.); float sp=5.2; float kz=fract(LONG/sp)-.5; float fade=smoothstep(300.,250.,LONG);
     em+=vec3(.10,.75,1.)*blip(vec2(kz*sp,(ang-1.72)*R0)/vec2(.95,.62))*1.5; em+=vec3(.16,.55,1.)*blip(vec2((fract(LONG/sp*2.)-.5)*sp*.5,(ang-1.32)*R0)/.36)*.9; em+=vec3(.10,.95,.85)*blip(vec2((fract(LONG/sp*2.+.5)-.5)*sp*.5,(ang-2.2)*R0)/.34)*.8;
     float vein=smoothstep(.62,.80,a.v+.25*(1.-a.h))*smoothstep(2.6,.6,ang); em+=vec3(.02,.20,.34)*vein*.5; em*=gl*fade*(1.-cam*.9);
     vec3 c=shade(vP,n,al,ro,0.,.35+.65*cav,.06)+em; c+=sonar(vP,n,mix(vec3(1.,.42,.06),vec3(1.,.25,.05),.5)*1.3); o=vec4(fog(vec3(0.)+c,vP),1.);`.replace('fog(vec3(0.)+c,vP)', 'fog(c-em,vP)+glow(em,vP)') });
  bodyM.fragmentShader = bodyM.fragmentShader.replace('out vec4 o;', BLIP + 'out vec4 o;');
  const nS = Q.hi ? 260 : 170, nA = Q.hi ? 40 : 26; const bodyG = new THREE.BufferGeometry(); { const sa = [], rr = [], I = []; for (let i = 0; i <= nS; i++) for (let j = 0; j <= nA; j++) { sa.push(i / nS, j / nA * TAU); rr.push(rad(i / nS * BODY)); } for (let i = 0; i < nS; i++) for (let j = 0; j < nA; j++) { const a = i * (nA + 1) + j, b = a + nA + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    bodyG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rr.length * 3), 3)); bodyG.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(rr.length * 3), 3)); bodyG.setAttribute('sa', new THREE.BufferAttribute(new Float32Array(sa), 2)); bodyG.setAttribute('rr', new THREE.BufferAttribute(new Float32Array(rr), 1)); bodyG.setIndex(I); }
  const body = new THREE.Mesh(bodyG, bodyM);
  // fins: dorsal, ventral and a pair of side ribbons ----------------------
  const finM = mat({ attrs: 'in vec4 fd; uniform float uRock;', vary: 'VARY vec4 vF;', side: THREE.DoubleSide, uniforms: { uSp: cu.uSp, ...uni }, vert: `vF=fd; float sN=fd.x; ${frame} float L=sN*${BODY}.; float w=sin(L*.13-uTime*2.1+fd.z*3.)*fd.y*fd.y; vec3 dr=up*cos(fd.z)+rt*sin(fd.z), sd=cross(dr,tg); float fold=mix(1.,.25,uRock); vec3 dd=normalize(dr+tg*.75*fd.y*(2.-fold)+sd*w*.45); p=c0+dr*fd.w*.9+dd*position.x*fd.y*fold; n=normalize(sd+tg*cos(L*.13-uTime*2.1)*.35);`,
    frag: `float L=vF.x*${BODY}.; float ry=abs(fract(L/2.6+vF.y*.25)-.5)*2.; float ray=smoothstep(.72,.95,ry); vec3 al=mix(vec3(.045,.055,.075),vec3(.13,.12,.12),ray); al=mix(al,vec3(.17,.15,.13),uRock); vec3 c=shade(vP,N,al,.45,0.,1.,.6); float wv=exp(-pow((L-uWave)*.028,2.))*3.2; float gl=(uGlow*(.5+.5*sin(L*.055+uTime*1.5))+wv)*smoothstep(1.,.9,vF.x);
      vec3 em=vec3(.05,.5,.95)*(ray*pow(vF.y,3.)*1.6+smoothstep(.9,1.,vF.y)*1.3+.05)*gl*(1.-uRock*.9); c+=sonar(vP,N,vec3(1.,.34,.06)); o=vec4(fog(c,vP)+glow(em,vP),1.);` });
  finM.fragmentShader = finM.fragmentShader.replace('precision highp sampler3D;', 'precision highp sampler3D;');
  const finG = new THREE.BufferGeometry(); { const P = [], F = [], I = []; for (const [an, h, a, b] of [[0, 11, .02, .97], [PI, 5, .30, .97], [1.75, 13, .05, .20], [-1.75, 13, .05, .20], [1.7, 6, .5, .72], [-1.7, 6, .5, .72]]) { const o = P.length / 3, n = Math.round((b - a) * (Q.hi ? 260 : 150)) + 12; for (let i = 0; i <= n; i++) for (let j = 0; j <= 5; j++) { const t = i / n, s = a + (b - a) * t, v = j / 5, env = abs(an) > 1 && abs(an) < 3 ? Math.pow(Math.sin(PI * Math.min(1, t * .85 + .15)), .6) * (.75 + .25 * Math.cos(t * 22)) : Math.pow(Math.sin(PI * W.clamp(t * .93 + .05, 0, 1)), .45) * (.8 + .2 * Math.sin(t * 60)); P.push(h * env, 0, 0); F.push(s, v, an, rad(s * BODY)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const q = o + i * 6 + j, w = q + 6; I.push(q, w, q + 1, q + 1, w, w + 1); } }
    finG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); finG.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); finG.setAttribute('fd', new THREE.BufferAttribute(new Float32Array(F), 4)); finG.setIndex(I); }
  const fins = new THREE.Mesh(finG, finM); body.frustumCulled = fins.frustumCulled = false;
  // head -------------------------------------------------------------------
  const LIP = 'float lip(float z){ return -3.2-1.44*sin(clamp((z-12.)/44.,0.,1.)*4.7124)-smoothstep(40.,58.,z)*1.4; }';
  const headM = (jaw, lid) => { const m = mat({ attrs: 'in float ao;', vary: 'VARY float vA; VARY vec3 vQ; VARY vec3 vNO; VARY vec3 vBX; VARY vec3 vBY; VARY vec3 vBZ;', uniforms: uni, vert: 'vA=ao; vQ=p; vNO=n; vBX=normalize(mat3(M)[0]); vBY=normalize(mat3(M)[1]); vBZ=normalize(mat3(M)[2]);',
    frag: `vec3 Q0=vQ,NO=normalize(vNO),BX=vBX,BY=vBY,BZ=vBZ; float LONG=-vQ.z; float BELLY=NO.y*.6+${jaw ? '-.35' : '.2'}; ` + SKIN + (lid ? `float wr=sin(length(vQ.xy)*3.4+a.h*5.); al*=.75+.25*wr; ro*=.8; vec3 em=vec3(0.); float fl=0.;` : `
     float L=lip(vQ.z), ax=abs(vQ.x); float fl=${jaw ? 'smoothstep(.15,.5,NO.y)*smoothstep(-8.,-5.,vQ.y-L)*smoothstep(3.,8.,vQ.z)*step(vQ.y,L+1.)' : 'smoothstep(-.1,-.45,NO.y)*smoothstep(6.,4.,vQ.y-L)*smoothstep(3.,8.,vQ.z)*step(ax,12.)'};
     vec3 fsh=mix(vec3(.085,.014,.018),vec3(.26,.060,.062),b.h*b.h*1.6); al=mix(al,fsh,fl*(1.-cam)); ro=mix(ro,.22,fl);
     vec3 em=vec3(0.); float sp=3.4,kz=(fract(vQ.z/sp)-.5)*sp; float side=smoothstep(.25,.6,abs(NO.x))*smoothstep(5.,9.,vQ.z)*smoothstep(56.,50.,vQ.z);
     em+=vec3(.10,.75,1.)*blip(vec2(kz,vQ.y-L${jaw ? '+2.6' : '-2.7'})/vec2(.62,.42))*1.5*side; ${jaw ? 'em+=vec3(.1,.95,.85)*blip(vec2((fract(vQ.z/sp*2.)-.5)*sp*.5,vQ.y-L+4.4)/.3)*side;' : 'em+=vec3(.12,.6,1.)*blip(vec2((fract(vQ.z/2.4)-.5)*2.4,vQ.y-12.4+vQ.z*.075)/.36)*smoothstep(6.,9.,ax)*smoothstep(36.,30.,vQ.z)*smoothstep(4.,8.,vQ.z);'}
     em+=vec3(.02,.20,.34)*smoothstep(.62,.80,a.v+.25*(1.-a.h))*.5; em*=gl*(1.-cam*.9); em+=vec3(1.,.10,.035)*fl*uThroat*pow(smoothstep(46.,4.,vQ.z),1.6)*(.2+b.h*1.1)*.75;`) + `
     float ao2=mix(vA*vA,1.,.15)*(.35+.65*cav); vec3 c=shade(vP,n,al,ro,0.,ao2,.06); c+=sonar(vP,n,vec3(1.,.34,.06)); o=vec4(fog(c,vP)+glow(em,vP),1.);`, side: lid ? THREE.DoubleSide : THREE.FrontSide });
    m.fragmentShader = m.fragmentShader.replace('out vec4 o;', BLIP + LIP + 'out vec4 o;'); return m; };
  const head = new THREE.Group(), jawG = new THREE.Group(); jawG.position.set(0, -4, 7);
  const skM = headM(false), jwM = headM(true), ldM = headM(false, true);
  head.add(new THREE.Mesh(shapes.skull, skM)); const jm = new THREE.Mesh(shapes.jaw, jwM); jm.position.set(0, 4, -7); jawG.add(jm); head.add(jawG);
  // teeth
  const tooth = (p, d, l, r) => { const q = [], w = []; for (let i = 0; i <= 5; i++) { const t = i / 5; q.push(V3(p.x + d.x * l * t - Math.sign(p.x) * t * t * l * .16, p.y + d.y * l * t, p.z + d.z * l * t - t * t * l * .22)); w.push(r * (1 - t) ** .8 + .02); } return [tube(q, w, 7, false), 0xcfc4a4, .28]; };
  const up = [], lo = [], edge = (f, y, z) => { for (let x = 15; x > 0; x -= .1) if (f(x, y, z) < 0) return x; return .5; };
  for (let z = 13; z < 57.5; z += RR(1.35, 2.3)) for (const s of [-1, 1]) { const y = W.lip(z), big = R() < .28, k = W.ss(8, 40, z); let x = edge(W.skullBody, y + .7, z) - .65; if (x > .6) up.push(tooth(V3(s * x, y + .9, z), V3(s * .10, -1, .05), (big ? RR(4.6, 7) : RR(1.8, 3.4)) * (.6 + .5 * k), big ? .52 : .33)); x = edge(W.jawBody, y - 1.2, z) - .7; if (x > .6 && z < 55) lo.push(tooth(V3(s * x, y - 1.1, z + .7), V3(s * .22, 1, .1), (big ? RR(4, 6.4) : RR(1.6, 3)) * (.6 + .5 * k), big ? .48 : .3)); }
  M.tooth = mat({ attrs: 'in vec3 col; in vec3 rme;', vary: 'VARY vec3 vC; VARY vec3 vO;', vert: 'vC=col; vO=p;', uniforms: uni, frag: 'float g=texture(uTK,vO.zy*.3).z; vec3 al=mix(vC*(.5+g*.7),vec3(.2,.18,.15),uRock*.8); vec3 c=shade(vP,N,al,mix(.22,.9,uRock),0.,.9,.35)+vec3(1.,.2,.05)*uThroat*.05; c+=sonar(vP,N,vec3(1.,.34,.06)); o=vec4(fog(c,vP),1.);' });
  M.tooth.fragmentShader = M.tooth.fragmentShader.replace('out vec4 o;', '/**/out vec4 o;');
  head.add(new THREE.Mesh(merge(up), M.tooth)); const lt = new THREE.Mesh(merge(lo), M.tooth); lt.position.copy(jm.position); jawG.add(lt);
  // eyes
  head.add(new THREE.Mesh(xf(S(1, 24, 16), 0, -4.5, 8, 0, 0, 0, 8.6, 7.4, 4).setAttribute('ao', new THREE.BufferAttribute(new Float32Array(25 * 17).fill(.5), 1)), skM)); // back of the throat
  const eyes = [], E = W.EYE; const eg = S(E.r, 64, 48);
  for (const s of [1, -1]) {
    const eu = { uGaze: { value: V3(s, 0, 0), t: 'vec3' }, uPup: { value: .5, t: 'float' }, uLit: { value: 0, t: 'float' } };
    const em = mat({ vary: 'VARY vec3 vQ;', vert: 'vQ=normalize(p);', uniforms: { ...eu, ...uni }, frag: `
      mat3 Rm=mat3(normalize(dFdx(vP)),vec3(0.),vec3(0.)); vec3 q=normalize(vQ), gz=normalize(uGaze); vec3 ty=normalize(vec3(0.,1.,0.)-gz*gz.y),tx=cross(ty,gz); vec3 V=normalize(uCam-vP);
      vec2 u=vec2(dot(q,tx),dot(q,ty)); float fr=dot(q,gz); float r=length(u); float ir=.70;
      vec2 par=vec2(dot(V,mat3(MM)*tx),dot(V,mat3(MM)*ty)); float dp=max(0.,1.-r*r/(ir*ir))*.16; vec2 w=u-par*dp; float rw=length(w), an=atan(w.y,w.x);
      float f1=texture(uTR,vec2(an*.95493,rw*.55)).z, f2=texture(uTK,vec2(an*1.90986+f1*.2,rw*.35)).w, f3=texture(uTR,vec2(an*2.86479,rw*.2+.5)).w; float fib=f1*.5+f2*.5;
      float pw=mix(.05,.34,uPup), ph=mix(.46,.52,uPup); float pd=length(vec2(w.x/pw,w.y/ph)); pd+= (f3-.5)*.12; float pup=smoothstep(.94,1.05,pd);
      vec3 iri=mix(vec3(.95,.50,.05),vec3(.60,.12,.01),smoothstep(.2,ir,rw+f3*.12)); iri=mix(iri,vec3(1.,.85,.32),smoothstep(1.7,1.0,pd)*.8); iri*=.22+1.5*pow(fib,1.7); iri*=smoothstep(ir+.02,ir-.10,rw)*.93+.07;
      vec3 scl=mix(vec3(.24,.20,.15),vec3(.26,.045,.03),smoothstep(.5,.68,texture(uTK,q.yz*1.1).z+smoothstep(.75,1.,r)*.2)); float isI=smoothstep(ir+.03,ir,r)*step(0.,fr); vec3 al=mix(scl,iri*pup,isI);
      vec3 n=N; float lim=mix(.45,1.,smoothstep(1.,.80,r)); vec3 c=shade(vP,n,al*lim,.5,0.,1.,.2); 
      vec3 H; float gls=0.; c+=(spec(n,V,normalize(uL0-vP),vec3(.05),.0009)*lobe(vP,uL0,uLD0)+spec(n,V,normalize(uL1-vP),vec3(.05),.0009)*lobe(vP,uL1,uLD1))*lampT(vP)*LAMP*uLI*.5;
      vec3 em=iri*pup*isI*uLit*(.40+.45*smoothstep(.2,.6,rw)); em+=vec3(.0,.5,.55)*(1.-pup)*isI*.05*uLit; c+=water(reflect(-V,n))*.12; c+=sonar(vP,n,vec3(1.,.34,.06))*.3; o=vec4(fog(c,vP)+glow(em,vP),1.);`.replace('mat3 Rm=mat3(normalize(dFdx(vP)),vec3(0.),vec3(0.)); ', '').replace(/mat3\(MM\)/g, 'mat3(vMx,vMy,vMz)').replace('vec3 H; float gls=0.; ', '') });
    const add = 'vec3 vMx; VARY vec3 vMy; VARY vec3 vMz;'; em.vertexShader = em.vertexShader.replace('out vec3 vQ;', 'out vec3 vQ; out vec3 vMx; out vec3 vMy; out vec3 vMz;').replace('vQ=normalize(p);', 'vQ=normalize(p); vMx=normalize(mat3(M)[0]); vMy=normalize(mat3(M)[1]); vMz=normalize(mat3(M)[2]);'); em.fragmentShader = em.fragmentShader.replace('in vec3 vQ;', 'in vec3 vQ; in vec3 vMx; in vec3 vMy; in vec3 vMz;');
    const e = new THREE.Mesh(eg, em); e.position.set(s * E.x, E.y, E.z); head.add(e);
    const lid = k => { const g = new THREE.SphereGeometry(E.r + .28, 48, 20, 0, TAU, 0, PI / 2 + .03); if (k < 0) g.rotateX(PI); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.95), 1)); const rim = xf(T(E.r + .26, .25, 10, 64), 0, 0, 0, PI / 2); rim.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(rim.attributes.position.count).fill(.8), 1)); const o = new THREE.Group(); o.add(new THREE.Mesh(g, ldM), new THREE.Mesh(rim, ldM)); o.position.copy(e.position); head.add(o); return o; };
    eyes.push({ s, eu, u: lid(1), l: lid(-1), mesh: e });
  }
  const g = new THREE.Group(); g.add(body, fins, head); both(g);
  // motion ------------------------------------------------------------------
  let trail = []; const api = {
    g, head, eyes, open: 0, jaw: 0, pos: V3(), dir: V3(0, 0, 1), up: V3(0, 1, 0), gaze: V3(), blink: 0,
    setTrail(pts) { trail = pts.map(p => p.clone()); api.pos.copy(trail[0]); api.dir.copy(trail[0]).sub(trail[1]).normalize(); },
    coil() { const p = [], C = W.CH; for (let i = 0; i <= 330; i += 1) { const a = i / 180 * PI, th = -PI / 2 + .66 + a, r = 49 - 4 * W.ss(120, 200, i); p.push(V3(C.x + Math.cos(th) * r, C.floor + 16 + 45 * W.ss(45, 150, i) + 3 * Math.sin(a * 5) * W.ss(20, 60, i), C.z + Math.sin(th) * r)); } p.unshift(p[0].clone().add(V3(-1, 0, 0))); api.up.set(0, 1, 0); api.setTrail(p); api.dir.set(-1, 0, 0); CU.uRock.value = 1; CU.uGlow.value = 0; CU.uWave.value = -1e4; CU.uThroat.value = 0; api.open = 0; api.jaw = 0; api.update(0); },
    advance(p, dir) { api.pos.copy(p); if (dir) api.dir.copy(dir); if (trail[0].distanceTo(p) > .9) trail.unshift(p.clone()); if (trail.length > 1400) trail.length = 1400; },
    steer(target, speed, turn, dt) { const d = target.clone().sub(api.pos).normalize(), a = api.dir.angleTo(d), k = a > 1e-4 ? min(1, turn * dt / a) : 1; api.dir.lerp(d, k).normalize(); api.advance(api.pos.clone().addScaledVector(api.dir, speed * dt)); },
    update(dt) {
      const step = BODY / (NSP - 1), q = V3(), p0 = V3().copy(api.pos), u = api.up.clone(); u.addScaledVector(api.dir, -u.dot(api.dir)).normalize(); api.up.copy(u); let i = 0, a = p0.clone(), b = trail[0], left = 0, t = V3().copy(api.dir).negate(), pt = V3();
      for (let k = 0; k < NSP; k++) { // walk back along the path the head took
        if (k === 0) q.copy(p0); else { let need = step; for (;;) { const d = a.distanceTo(b); if (d >= need && d > 1e-6) { a.lerp(b, need / d); break; } need -= d; pt.copy(b).sub(a); a.copy(b); if (i < trail.length - 1) b = trail[++i]; else { a.addScaledVector(t, need); b = a.clone().addScaledVector(t, 1e4); break; } } t.copy(a).sub(q).normalize(); q.copy(a); }
        u.addScaledVector(t, -u.dot(t)).normalize(); data.set([q.x, q.y, q.z, 0], k * 4); data.set([u.x, u.y, u.z, 0], (NSP + k) * 4); }
      tex.needsUpdate = true;
      head.position.copy(p0); const z = api.dir, y = api.up, x = y.clone().cross(z).normalize(); head.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); head.updateMatrixWorld();
      jawG.rotation.x = api.jaw * .82; const iq = head.quaternion.clone().invert();
      for (const e of eyes) { const o = max(0, api.open * (1 - api.blink)); e.u.rotation.set(0, 0, e.s * o * .86); e.l.rotation.set(0, 0, -e.s * o * .62); const ew = V3(e.s * E.x, E.y, E.z).applyQuaternion(head.quaternion).add(p0), gz = api.gaze.clone().sub(ew).normalize().applyQuaternion(iq); const out = V3(e.s, .02, .12).normalize(), an = out.angleTo(gz); if (an > .5) gz.copy(out.lerp(gz, .5 / an)).normalize(); e.eu.uGaze.value.lerp(gz, min(1, dt * 5 + (dt === 0 ? 1 : 0))).normalize(); }
    },
    spine: k => V3(data[k * 4], data[k * 4 + 1], data[k * 4 + 2]),
    eyeWorld: s => V3(s * E.x, E.y, E.z).applyQuaternion(head.quaternion).add(head.position),
  };
  api.coil(); return api;
}
