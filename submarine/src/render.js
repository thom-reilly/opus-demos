// ---------------------------------------------------------------------------
// RENDER: shadow map -> HDR scene -> volumetric light (temporal) -> bloom -> grade
// ---------------------------------------------------------------------------
const FSV = 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
function makePipeline(renderer, scene, camera) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); qs.add(quad); quad.frustumCulled = false;
  const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(qs, qc); };
  const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const fs = (frag, uniforms, extra) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FSV, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra });
  // shadow map from the headlamps
  const depthRT = n => { const r = new THREE.WebGLRenderTarget(n, n, { depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    r.depthTexture.compareFunction = THREE.LessEqualCompare; r.depthTexture.minFilter = r.depthTexture.magFilter = THREE.LinearFilter; renderer.setRenderTarget(r); renderer.clear(); return r; };
  const sh = depthRT(Q.shadow), blank = depthRT(4); // blank stands in while the real map is being drawn
  U.uShT.value = sh.depthTexture;
  const lcam = new THREE.PerspectiveCamera(104, 1, .8, 140); lcam.layers.set(1);
  const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  let main, vol = [], blur, mips = [], vi = 0, w = 0, h = 0;
  const prevVP = new THREE.Matrix4(), vp = new THREE.Matrix4(), ivp = new THREE.Matrix4();
  const volU = { ...U, tD: { value: null }, tH: { value: null }, uIVP: { value: ivp }, uPVP: { value: prevVP }, uFr: { value: 0 }, uMix: { value: .86 }, uSilt: { value: 1 }, uPx: { value: new THREE.Vector2() } };
  const volM = fs(LIB + `uniform sampler3D uN3; uniform sampler2D tD,tH; uniform mat4 uIVP,uPVP; uniform float uFr,uMix,uSilt; uniform vec2 uPx; in vec2 vUv; out vec4 o;
   float hg(float c,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796; }
   void main(){ float z=texture(tD,vUv).r; vec4 q=uIVP*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 P=q.xyz/q.w,v=P-uCam; float D=min(length(v),${Q.hi ? '150.' : '110.'}); v=normalize(v);
    float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFr*.61803); vec3 c=vec3(0.); const int N=${Q.steps}; float prev=0.;
    bool sun=uCam.y>-190.;
    for(int i=0;i<N;i++){ float u=(float(i)+j)/float(N); float t=D*u*u*(.35+.65*u)+.01*u; t=min(t,D); float dt=t-prev; prev=t; vec3 p=uCam+v*t; vec3 Tc=exp(-uSig*t);
      float e=(lobe(p,uL0,uLD0)*hg(dot(v,uLD0)*-1.,-.35)+lobe(p,uL1,uLD1)*hg(dot(v,uLD1)*-1.,-.35))*uLI;
      if(e>2e-6){ vec3 w=p*.045+vec3(0.,uTime*.012,uTime*.02); float s=texture(uN3,w).r; s=mix(s,texture(uN3,w*3.3+.3).g,.4); s=.22+pow(s*1.5,3.2)*1.25; c+=e*s*uSilt*shadow(p)*lampT(p)*Tc*LAMP*.0021*(1.-.85*exp(-distance(p,uL0)*.13))*dt; }
      if(sun){ float k=exp(min(p.y,0.)/30.)*uSun; if(k>.002&&p.y<0.){ vec2 g=(p.xz-p.y*vec2(.242,.21))*.075; float r=caust(g+7.)*.75+.18; r*=.4+1.2*texture(uN3,vec3(g*.16,uTime*.01)).r; c+=vec3(.05,.34,.46)*k*r*Tc*.034*dt*(.5+2.2*pow(sat(dot(v,normalize(${SUN_D}))),3.)); } } }
    for(int i=0;i<${MAX_PL};i++){ if(uPL[i].w<=0.||fract(uPL[i].w)>.25) continue; vec3 L=uPL[i].xyz-uCam; float b=dot(L,v), H=sqrt(max(dot(L,L)-b*b,.0)+.6); float I=(atan((D-b)/H)-atan(-b/H))/H; float R=uPL[i].w; c+=uPC[i]*I*exp(-uSig*length(L))*.0038*sat(1.-H/R)*sat(1.3-H/R); }
    // temporal accumulation, reprojected through the middle of the beam
    vec4 pr=uPVP*vec4(uCam+v*min(D,26.),1.); vec2 pu=pr.xy/pr.w*.5+.5; float m=uMix; if(pr.w<=0.||any(greaterThan(abs(pu-.5),vec2(.5)))) m=0.; vec3 hc=texture(tH,pu).rgb; hc=clamp(hc,c*.25,c*3.+.004); o=vec4(mix(c,hc,m),1.); }`, volU);
  const blurM = fs(`precision highp float; uniform sampler2D tV,tD; uniform vec2 uDir; uniform vec2 uNF; in vec2 vUv; out vec4 o; float lz(float z){ return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
   void main(){ float d=lz(texture(tD,vUv).r); vec3 c=vec3(0.); float s=0.; for(int i=-3;i<=3;i++){ vec2 u=vUv+uDir*float(i)*1.4; float w=exp(-float(i*i)*.16)/(1.+abs(lz(texture(tD,u).r)-d)*(.6+4./d)); c+=texture(tV,u).rgb*w; s+=w; } o=vec4(c/s,d); }`,
    { tV: { value: null }, tD: { value: null }, uDir: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2(camera.near, camera.far) } });
  const dnM = fs(`precision highp float; uniform sampler2D t,tV; uniform vec2 e; uniform float k; in vec2 vUv; out vec4 o; vec3 s(vec2 d){ vec3 c=texture(t,vUv+d*e).rgb; if(k>.5){ c+=texture(tV,vUv+d*e).rgb; c=min(c,vec3(60.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.25,1.6,l); c/=1.+l*.06; } return c; }
   void main(){ o=vec4(s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625,1.); }`, { t: { value: null }, tV: { value: null }, e: { value: new THREE.Vector2() }, k: { value: 0 } });
  const upM = fs(`precision highp float; uniform sampler2D t; uniform vec2 e; in vec2 vUv; out vec4 o; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=texture(t,vUv+vec2(x,y)*e).rgb*(x==0?2.:1.)*(y==0?2.:1.); o=vec4(c/16.*.85,0.); }`, { t: { value: null }, e: { value: new THREE.Vector2() } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const outU = { tV: { value: null }, tS: { value: null }, tB: { value: null }, tD: { value: null }, uT: U.uTime, uExp: { value: 1 }, uFade: { value: 1 }, uHurt: { value: 0 }, uGl: { value: 0 }, uAsp: { value: 1 }, uRes: { value: new THREE.Vector2() }, uIVP: volU.uIVP, ...U };
  const outM = fs(LIB + `uniform sampler2D tS,tB,tD,tV; uniform mat4 uIVP; uniform float uT,uExp,uFade,uHurt,uGl,uAsp; uniform vec2 uRes; in vec2 vUv; out vec4 o;
   float lz(float z){ return .15*700./(700.-z*699.85); }
   vec3 beams(vec2 u){ vec2 sz=vec2(textureSize(tV,0)); vec2 q=u*sz-.5,f=fract(q); ivec2 b=ivec2(floor(q)); float d=lz(texture(tD,u).r); vec3 c=vec3(0.); float s=0.; // depth-aware upsample
     for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec4 t=texelFetch(tV,clamp(b+ivec2(x,y),ivec2(0),ivec2(sz)-1),0); float w=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)+.002; w*=1./(.02+abs(t.a-d)/min(d,t.a)); c+=t.rgb*w; s+=w; } return c/s; }
   vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; x=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
   void main(){ vec2 u=vUv,c=u-.5; float r2=dot(c*vec2(min(uAsp,1.4),1.),c*vec2(min(uAsp,1.4),1.)); if(uGl>0.){ float l=floor(u.y*90.); u.x+=(h11(l+floor(uT*24.)*7.)-.5)*.035*uGl*step(.72,h11(l*1.7+floor(uT*18.))); }
    vec2 d=c*r2*(.012+uHurt*.03+uGl*.03); vec3 s=vec3(texture(tS,u-d).r,texture(tS,u).g,texture(tS,u+d).b);
    vec3 b=vec3(texture(tB,u-d*1.5).r,texture(tB,u).g,texture(tB,u+d*1.5).b);
    s+=beams(u);
    s+=b*.115; s*=uExp*(1.-.62*smoothstep(.06,.62,r2)); s=mix(s,s*vec3(1.6,.35,.25)+vec3(.05,0.,0.)*r2*4.,uHurt*smoothstep(.02,.35,r2));
    s=aces(s*1.28); s=pow(s,vec3(1./2.2)); float l=dot(s,vec3(.3,.59,.11)); s=mix(vec3(l),s,1.12); s=mix(s,s*s*(3.-2.*s),.16);
    float g=h21(gl_FragCoord.xy+fract(uT*7.13)*341.)+h21(gl_FragCoord.xy*1.3+fract(uT*3.7)*177.)-1.; s+=g*.018*(1.-l*.6); o=vec4(s*uFade,1.); }`, outU);
  const api = {
    volU, outU, lcam, frame: 0,
    resize(W2, H2) {
      w = Math.max(2, W2 | 0); h = Math.max(2, H2 | 0); for (const r of [main, ...vol, blur, ...mips]) if (r) { r.depthTexture?.dispose(); r.dispose(); }
      main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: Q.msaa, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType), minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      const a = Math.max(2, w / Q.volDiv | 0), b = Math.max(2, h / Q.volDiv | 0); vol = [0, 1].map(() => new THREE.WebGLRenderTarget(a, b, HF)); blur = new THREE.WebGLRenderTarget(a, b, HF);
      mips = []; let x = w, y = h; for (let i = 0; i < 6; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); mips.push(new THREE.WebGLRenderTarget(x, y, HF)); }
      outU.uRes.value.set(w, h); outU.uAsp.value = w / h; volU.uMix.value = 0;
    },
    render(reset) {
      api.frame++; camera.updateMatrixWorld(); U.uCam.value.copy(camera.position);
      // headlamp shadow map
      const L0 = U.uL0.value, L1 = U.uL1.value; lcam.position.copy(L0).add(L1).multiplyScalar(.5); lcam.lookAt(lcam.position.clone().add(U.uLD0.value).add(U.uLD1.value)); lcam.updateMatrixWorld();
      U.uShM.value.multiplyMatrices(bias, lcam.projectionMatrix).multiply(lcam.matrixWorldInverse);
      if (U.uLI.value > .001) { const t = U.uShT.value; U.uShT.value = blank.depthTexture; U.uPass.value = 1; renderer.setRenderTarget(sh); renderer.clear(); renderer.render(scene, lcam); U.uPass.value = 0; U.uShT.value = t; }
      renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); ivp.copy(vp).invert();
      volU.tD.value = blurM.uniforms.tD.value = outU.tD.value = main.depthTexture; volU.tH.value = vol[vi].texture; volU.uFr.value = api.frame % 64; if (reset) volU.uMix.value = 0;
      pass(volM, vol[1 - vi]); vi = 1 - vi; volU.uMix.value = .86; prevVP.copy(vp);
      const a = vol[0].width, b = vol[0].height, bu = blurM.uniforms, tmp = blur;
      bu.tV.value = vol[vi].texture; bu.uDir.value.set(1 / a, 0); pass(blurM, tmp);
      if (!api.blur2 || api.blur2.width !== a || api.blur2.height !== b) { api.blur2?.dispose(); api.blur2 = new THREE.WebGLRenderTarget(a, b, HF); }
      bu.tV.value = tmp.texture; bu.uDir.value.set(0, 1 / b); pass(blurM, api.blur2);
      renderer.autoClear = false;
      dnM.uniforms.tV.value = outU.tV.value = api.blur2.texture;
      let src = main; mips.forEach((m, i) => { dnM.uniforms.t.value = src.texture; dnM.uniforms.e.value.set(1 / src.width, 1 / src.height); dnM.uniforms.k.value = i ? 0 : 1; pass(dnM, m); src = m; });
      for (let i = mips.length - 1; i > 0; i--) { upM.uniforms.t.value = mips[i].texture; upM.uniforms.e.value.set(1 / mips[i].width, 1 / mips[i].height); pass(upM, mips[i - 1]); }
      outU.tS.value = main.texture; outU.tB.value = mips[0].texture; pass(outM, null); renderer.autoClear = false;
    },
  };
  return api;
}
