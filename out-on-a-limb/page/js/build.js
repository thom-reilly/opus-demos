// Turns the exported film assets into GPU meshes: trees, ground, litter, plants, mushrooms.
import * as THREE from 'three';
import { texture } from './load.js';
import { GROUND, HASH, KEEP, LIGHT } from './glsl.js';
import { groundZ, landAxis, limbAxis } from './world.js';

const PROTOS = ['oakA', 'oakB', 'oakC', 'under', 'under2'];
const LEAF_ROW = 682;                       // leaves per row of the leaf data texture, three texels each

// ------------------------------------------------------------------ materials
export function makeShared() {
  const v = (x) => ({ value: x });
  return {
    uEye: v(new THREE.Vector3()), uSun: v(new THREE.Vector3(0, 0, 1)), uSunCol: v(new THREE.Color()), uSky: v(new THREE.Color()), uGroundCol: v(new THREE.Color()), uHaze: v(new THREE.Color()),
    uBeta: v(.01), uTime: v(0), uNight: v(0), uCan: v(null), uNear: v(null), uCanM: v(new THREE.Matrix4()), uNearM: v(new THREE.Matrix4()), uCanSpan: v(44), uNearSpan: v(5.2),
    uPaw: v([new THREE.Vector4(), new THREE.Vector4()]), uIndoor: v(0), uLod: v(0), uQuality: v(1),
  };
}
function material(U, vs, fs, { uniforms = {}, defines = {}, side = THREE.DoubleSide, cut = false } = {}) {
  const u = { ...U }; for (const k in uniforms) u[k] = { value: uniforms[k] };
  const main = new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: vs, fragmentShader: fs, side, alphaToCoverage: cut });
  const depth = new THREE.ShaderMaterial({ uniforms: u, defines: { ...defines, DEPTH: 1 }, vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide });
  return { main, depth };
}
const SOFT_EDGE = /* glsl */`
float edge(float a, float cut){ return clamp((a - cut)/max(fwidth(a), 1e-4) + .5, 0., 1.); }
`;

// ------------------------------------------------------------------ helpers
const TMP = new THREE.Vector3();
function tube(out, P, R, sides, stride = 1, map = null) {
  const n = P.length / 3, idx = []; for (let i = 0; i < n; i += stride) idx.push(i); if (idx[idx.length - 1] !== n - 1) idx.push(n - 1);
  const pt = idx.map((i) => { const p = new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); return map ? p.applyMatrix4(map) : p; });
  const k = map ? map.getMaxScaleOnAxis() : 1;
  let N = null, len = 0; const base = out.p.length / 3, circ = 2 * Math.PI * R[idx[0]] * k, rep = circ / .95;
  for (let j = 0; j < pt.length; j++) {
    const T = pt[Math.min(j + 1, pt.length - 1)].clone().sub(pt[Math.max(j - 1, 0)]).normalize();
    if (!N) { N = Math.abs(T.z) < .9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0); }
    N = N.clone().addScaledVector(T, -N.dot(T)).normalize(); const B = T.clone().cross(N); const r = R[idx[j]] * k;
    if (j) len += pt[j].distanceTo(pt[j - 1]);
    for (let s = 0; s <= sides; s++) {
      const a = s / sides * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a), x = N.x * c + B.x * d, y = N.y * c + B.y * d, z = N.z * c + B.z * d;
      out.p.push(pt[j].x + x * r, pt[j].y + y * r, pt[j].z + z * r); out.n.push(x, y, z);
      const u = rep >= 1 ? s / sides * Math.max(1, Math.round(rep)) : (1 - Math.abs(2 * s / sides - 1)) * rep;
      out.u.push(u, len / 1.9);
    }
  }
  const w = sides + 1;
  for (let j = 0; j + 1 < pt.length; j++) for (let s = 0; s < sides; s++) { const a = base + j * w + s; out.f.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
}
const empty = () => ({ p: [], n: [], u: [], f: [] });
function geom(o, G = THREE.BufferGeometry) {
  const g = new G(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setIndex(o.f); return g;
}
function limbs(D, name) {
  const n = D[name + '.wn'], m = D[name + '.wm'], P = D[name + '.wp'], R = D[name + '.wr'], out = []; let o = 0;
  for (let i = 0; i < n.length; i++) { out.push({ p: P.subarray(o * 3, (o + n[i]) * 3), r: R.subarray(o, o + n[i]), sides: m[i] }); o += n[i]; }
  return out;
}
function leafTexture(sets) {              // sets: [{pos, ax, nr, size, tint, cell, map}]
  const n = sets.reduce((a, s) => a + s.cell.length, 0), rows = Math.ceil(n / LEAF_ROW), A = new Float32Array(LEAF_ROW * 3 * rows * 4); let i = 0;
  const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const order = sets.length > 1 ? null : 1;
  for (const s of sets) {
    const k = s.map ? s.map.getMaxScaleOnAxis() : 1;
    for (let j = 0; j < s.cell.length; j++, i++) {
      p.fromArray(s.pos, j * 3); a.fromArray(s.ax, j * 3); b.fromArray(s.nr, j * 3);
      if (s.map) { p.applyMatrix4(s.map); a.transformDirection(s.map); b.transformDirection(s.map); }
      A.set([p.x, p.y, p.z, s.size[j] * .2 * k, a.x, a.y, a.z, s.cell[j], b.x, b.y, b.z, s.tint[j]], i * 12);
    }
  }
  const t = new THREE.DataTexture(A, LEAF_ROW * 3, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return { tex: t, count: n, order };
}
const leafSet = (D, n, map) => ({ pos: D[n + '.lp'], ax: D[n + '.la'], nr: D[n + '.ln'], size: D[n + '.ls'], tint: D[n + '.lt'], cell: D[n + '.lc'], map });

// ------------------------------------------------------------------ shaders
const LEAF_VS = /* glsl */`
#include <common>
uniform sampler2D uLeaves; uniform float uCount, uTime, uShade; uniform vec3 uEye;
attribute vec4 aT; attribute vec3 aR;
varying vec3 vP, vN; varying vec2 vUv; varying float vTint, vAo;
${KEEP}
void main(){
  int id = gl_VertexID/9, k = gl_VertexID%9; ivec2 at = ivec2((id%${LEAF_ROW})*3, id/${LEAF_ROW});
  vec4 A = texelFetch(uLeaves, at, 0), B = texelFetch(uLeaves, at + ivec2(1,0), 0), C = texelFetch(uLeaves, at + ivec2(2,0), 0);
  vec2 e = vec2(max(distance(uEye.xy, aT.xy) - 2.5, 0.), max(aT.z + aR.z - uEye.z, 0.));
  float keep = keepOf(uLod > 0. ? uLod : length(e)), r = (float(id) + .5)/uCount;
  float s = A.w*aT.w*pow(keep, -.42)*(1. - smoothstep(keep, keep*1.34, r));
  mat2 R = mat2(aR.x, aR.y, -aR.y, aR.x);
  vec3 a = B.xyz, n = C.xyz, p = A.xyz; a.xy = R*a.xy; n.xy = R*n.xy; p.xy = R*p.xy; vec3 b = cross(n, a);
  float x = float(k/3)*.5, y = float(k%3) - 1., h = fract(r*917.31), h2 = fract(r*411.7);
  float X = mix(-.14, 1.04, x), Y = y*.36, fold = .30 + .5*h, curl = (h2 - .35)*.55;
  float sway = sin(uTime*(1.1 + h*1.3) + h2*30. + p.x*.7)*.05 + sin(uTime*.45 + aT.x + p.z*.3)*.04;
  vec3 q = a*X + b*Y + n*(abs(Y)*fold - curl*X*X + sway*X);
  vP = aT.xyz + p*aT.w + q*s; vN = normalize(n - b*y*fold*.8 + a*curl*X*1.4);
  float cell = floor(B.w + .5); vUv = vec2((mod(cell, 4.) + clamp(x, .004, .996))/4., (floor(cell/4.) + clamp(y*.5+.5, .004, .996))/2.);
  vTint = C.w; vAo = uShade*(.55 + .45*smoothstep(.2, 2.6, length(p.xy)));
  gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}`;
const LEAF_FS = /* glsl */`
uniform sampler2D uAtlas; varying vec3 vP, vN; varying vec2 vUv; varying float vTint, vAo;
${SOFT_EDGE}
#ifdef DEPTH
void main(){ if (texture2D(uAtlas, vUv).a < .42) discard; gl_FragColor = vec4(1.); }
#else
${LIGHT}
void main(){
  vec4 t = texture2D(uAtlas, vUv); float a = edge(t.a, .40); if (a < .02) discard;
  vec3 N = normalize(vN); if (dot(N, uEye - vP) < 0.) N = -N;
  vec3 alb = t.rgb*(.62 + .56*vTint); float g = dot(alb, vec3(.3, .6, .1)); alb = max(mix(vec3(g), alb, 1.22), 0.); float gloss = .5;
  #ifdef LITTER
  gloss *= .5*smoothstep(1.6, .15, distance(vP, uEye)); // dry leaves: a sheen up close only, or a low sun turns the forest floor into a lake
  #endif
  vec3 tr = pow(alb, vec3(.88))*vec3(.80, .74, .30);
  #ifdef FERN
  alb *= .80; tr *= vec3(.62, .50, .5);
  #endif
  #ifdef NEAR
  float sun = canopyShadow(vP + uSun*.03 + N*.01, .034)* nearShadow(vP + uSun*.004);
  #else
  float sun = canopyTaps(vP + uSun*.10 + N*.02, .045, 5);
  #endif
  gl_FragColor = vec4(haze(lit(vP, N, alb, tr, vAo, gloss, sun), vP), a);
}
#endif`;

const WOOD_VS = /* glsl */`
varying vec3 vP, vN; varying vec2 vUv; varying float vMoss;
#ifdef TREE
attribute vec4 aT; attribute vec3 aR;
#else
attribute float c;
#endif
void main(){
  vec3 p = position, n = normal; vUv = uv;
  #ifdef TREE
  mat2 R = mat2(aR.x, aR.y, -aR.y, aR.x); vMoss = .75*exp(-max(p.z - .1, 0.)/.55) + .18*smoothstep(.1, 1., n.z);
  p.xy = R*p.xy; n.xy = R*n.xy; p = aT.xyz + p*aT.w; vUv.x += aT.x;
  #else
  p = (modelMatrix*vec4(p, 1.)).xyz; n = mat3(modelMatrix)*n; vMoss = c;
  #endif
  vP = p; vN = normalize(n); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
}`;
const WOOD_FS = /* glsl */`
uniform sampler2D uBark, uBarkN, uMoss, uMossN; varying vec3 vP, vN; varying vec2 vUv; varying float vMoss;
#ifdef DEPTH
void main(){ gl_FragColor = vec4(1.); }
#else
${LIGHT}
${HASH}
void main(){
  vec3 N = normalize(vN);
  #ifdef HOLLOW
  vec3 n = texture2D(uBarkN, vUv*vec2(1.3,.35)).xyz; float g = vnoise(vec2(vUv.x*60., vUv.y*7.)), g2 = vnoise(vec2(vUv.x*14., vUv.y*3.));
  vec3 alb = mix(vec3(.20,.105,.045), vec3(.36,.21,.10), g*.55 + g2*.45)*(.6 + .6*n.z);
  N = bump(vP, N, vUv, normalize(vec3(n.xy*2.-1., 1.6)), 1.);
  vec3 H = vec3(.31, .0, 6.56) - vP; float d = length(H); H /= d;
  vec3 c = alb*uSunCol*canopyShadow(vP + uSun*.01, .006)*nearShadow(vP + uSun*.003)*max(dot(N, uSun), 0.);
  c += alb*(uSky*1.5 + uSunCol*.10)*(.12 + max(dot(N, H), 0.))*exp(-d*3.2)*.95;
  gl_FragColor = vec4(haze(c, vP), 1.);
  #else
  vec3 b = texture2D(uBark, vUv).rgb; vec3 n = texture2D(uBarkN, vUv).xyz;
  vec3 A = abs(N); vec2 m = A.z > .62 ? vP.xy : vec2(dot(vP.xy, normalize(vec2(-N.y, N.x) + 1e-5)), vP.z);
  float mm = smoothstep(.32, .62, vMoss + (n.z - .5)*.35 + (vnoise(m*9.) - .5)*.5 + (vnoise(m*41.) - .5)*.35);
  vec3 mo = texture2D(uMoss, m/.30).rgb*(.55 + .7*vnoise(m*23.)), mn = texture2D(uMossN, m/.30).xyz;
  vec3 Nb = bump(vP, N, vUv, normalize(vec3(n.xy*2.-1., .75)), 1.);
  float far = smoothstep(4., 14., distance(vP, uEye)); Nb = normalize(mix(Nb, N, far*.4));
  vec3 Nm = normalize(N + vec3(mn.xy*2.-1., 0.)*.6); N = normalize(mix(Nb, Nm, mm));
  vec3 alb = mix(b*.92, mo, mm); float ao = mix(.35 + .65*smoothstep(.1, .75, n.z), .35 + .75*mn.z*2., mm);
  float sun = canopyShadow(vP + uSun*.03 + N*.012, .034)*nearShadow(vP + uSun*.004 + N*.002);
  gl_FragColor = vec4(haze(lit(vP, N, alb, mo*mm*.35, min(ao, 1.), .35*(1.-mm), sun), vP), 1.);
  #endif
}
#endif`;

const GROUND_VS = /* glsl */`
uniform vec3 uEye; varying vec3 vP, vN;
${GROUND}
void main(){
  vec2 p = position.xy + uEye.xy; vP = vec3(p, groundZ(p)); vN = groundN(p); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}`;
const GROUND_FS = /* glsl */`
uniform sampler2D uLitter, uLitterN, uMoss, uMossN, uBase; varying vec3 vP, vN;
#ifdef DEPTH
void main(){ gl_FragColor = vec4(1.); }
#else
${LIGHT}
${HASH}
${GROUND}
// The mesh follows the walker and only roughly fits the bumps, so its points slide over them. Working out the true point under each pixel keeps the floor still.
vec3 onGround(vec3 P){
  vec3 r = normalize(P - uEye);
  for (int i = 0; i < 2; i++) { vec3 n = groundN(P.xy); P += r*clamp((groundZ(P.xy) - P.z)*n.z/min(dot(r, n), -.04), -.4, .4); }
  return P;
}
void main(){
  vec3 P = vP, G = normalize(vN); float d = distance(P, uEye);
  if (d < 45.) { P = mix(onGround(P), P, smoothstep(30., 45., d)); G = groundN(P.xy); }
  vec2 p = P.xy, q = mat2(.8, .6, -.6, .8)*p;
  float w = smoothstep(.35, .65, vnoise(p*.9) *.6 + vnoise(p*3.1)*.4);
  vec3 a = mix(texture2D(uLitter, p/1.5).rgb, texture2D(uLitter, q/1.9 + .37).rgb, w);
  vec3 n1 = texture2D(uLitterN, p/1.5).xyz, n2 = texture2D(uLitterN, q/1.9 + .37).xyz; n2.xy = mat2(.8, -.6, .6, .8)*(n2.xy - .5) + .5;
  vec3 n = mix(n1, n2, w); vec4 base = texture2D(uBase, (p - vec2(3., 0.))/64. + .5);
  float moss = smoothstep(.55, .75, vnoise(p*.55 + 9.)*.55 + vnoise(p*2.3)*.35 + base.g*.55 - .05 + (vnoise(p*19.) - .5)*.25);
  vec3 mo = texture2D(uMoss, p/.30).rgb, mn = texture2D(uMossN, p/.30).xyz;
  vec3 alb = mix(a*(.45 + .45*vnoise(p*.35))*mix(vec3(1.), vec3(.86, .76, .62), smoothstep(1., 7., d)), mo*(.5 + .7*vnoise(p*13.)), moss*.92);
  vec2 t = mix(n.xy*2. - 1., (mn.xy*2. - 1.)*.8, moss); float fade = 1. - .75*smoothstep(2., 16., d);
  vec3 N = normalize(G + vec3(t*.75*fade, 0.));
  float ao = mix(.35 + .85*n.z, .3 + 1.3*mn.z, moss)*mix(.38, 1., base.r);
  float sun = canopyShadow(P + vec3(0.,0.,.01), .034)*nearShadow(P + G*.002);
  gl_FragColor = vec4(haze(lit(P, N, alb, vec3(0.), min(ao, 1.), 0., sun), P), 1.);
}
#endif`;

// Fallen leaves are a repeating patch that always surrounds the player: the same leaf reappears one patch further on as you walk away from it.
// Every leaf has a distance of its own at which it comes and goes. When they all did so at the same distance, walking pushed a ripple through the floor.
const LITTER_VS = /* glsl */`
uniform vec3 uEye; uniform float uPatch; uniform vec4 uRange; uniform sampler2D uBase;
attribute vec4 aA, aB; varying vec3 vP, vN; varying vec2 vUv; varying float vTint, vAo;
${GROUND}
void main(){
  vec2 p = aA.xy*uPatch; p += uPatch*floor((uEye.xy - p)/uPatch + .5);
  float d = distance(p, uEye.xy); vec3 G = groundN(p); float z = groundZ(p);
  float own = fract(aA.w*91.7), out1 = mix(uRange.z, uRange.w, own), in1 = mix(uRange.x, uRange.y, fract(own*7.3));
  float s = aB.y*(1. - smoothstep(out1*.93, out1, d)); if (uRange.y > 0.) s *= smoothstep(in1, in1*1.07, d);
  float trunk = length(p); s *= step(.36, trunk);
  float ca = cos(aA.z), sa = sin(aA.z), tilt = aB.x; vec3 X = normalize(cross(vec3(-sa, ca, 0.), G)), Y = cross(G, X);
  vec3 a = X*cos(tilt) + G*sin(tilt), n = -X*sin(tilt) + G*cos(tilt), b = Y; float ro = (aA.w - .5)*.9; vec3 b2 = b*cos(ro) + n*sin(ro); n = cross(a, b2); b = b2;
  float x = position.x, y = position.y, X0 = mix(-.14, 1.04, x), Yy = y*.36, h = aA.w, h2 = fract(h*57.3), fold = (h2 - .35)*1.1, curl = (fract(h*131.7) - .4)*.9;
  float bend = (X0 - .45); vec3 q = a*(X0 - .45) + b*Yy + n*(fold*abs(Yy) + curl*bend*bend + .10*sin(x*9. + h*20.)*y*.5);
  vP = vec3(p, z + aB.w) + q*s; vN = normalize(n - b*sign(y)*fold*.7 - a*curl*bend*2.);
  float cell = aB.z; vUv = vec2((mod(cell, 4.) + clamp(x, .004, .996))/4., (floor(cell/4.) + clamp(y*.5+.5, .004, .996))/2.);
  vTint = fract(h*7.7); float base = texture2D(uBase, (p - vec2(3., 0.))/64. + .5).r; vAo = mix(.45, 1., base)*(.55 + .45*smoothstep(.0, .02, vP.z - z));
  gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}`;

const FERN_VS = /* glsl */`
attribute vec3 aP, aR; attribute float aS; uniform float uTime; varying vec3 vP, vN; varying vec2 vUv; varying float vTint, vAo;
void main(){
  float f = uv.x, h = fract(aP.x*13.1 + aP.y*7.7), ct = cos(aR.y), st = sin(aR.y), c = cos(aR.z), s = sin(aR.z); vec3 p = position, n = normal;
  p.y += (sin(uTime*.8 + h*20.)*.012 + (h - .5)*.10*f)*f; p.z += sin(uTime*1.1 + h*40.)*.008*f;
  p = vec3(p.x*ct + p.z*st, p.y, -p.x*st + p.z*ct); n = vec3(n.x*ct + n.z*st, n.y, -n.x*st + n.z*ct);
  p.xy = mat2(c, s, -s, c)*p.xy; n.xy = mat2(c, s, -s, c)*n.xy;
  vP = aP + p*aS; vN = normalize(n); vUv = uv; vTint = .25 + .6*h; vAo = .25 + .75*smoothstep(0., .5, f);
  gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}`;

const SOLID_VS = /* glsl */`
#ifdef HAS_C
attribute float c;
#endif
varying vec3 vP, vN; varying float vC, vH; varying vec2 vUv;
#ifdef PATCH
uniform vec3 uEye; uniform float uPatch; attribute vec4 aA;
${GROUND}
#endif
void main(){
  vec4 p = vec4(position, 1.); vec3 n = normal;
  #ifdef PATCH
  vec2 g = aA.xy*uPatch; g += uPatch*floor((uEye.xy - g)/uPatch + .5); float s = (1. - smoothstep(uPatch*.36, uPatch*.49, distance(g, uEye.xy)))*step(.42, length(g))*(.7 + .7*aA.w), ca = cos(aA.z), sa = sin(aA.z);
  p.xy = mat2(ca, sa, -sa, ca)*p.xy*s; p.z *= s; n.xy = mat2(ca, sa, -sa, ca)*n.xy; p.z += p.x*(groundZ(g + vec2(.1,0.)) - groundZ(g))/.1 + p.y*(groundZ(g + vec2(0.,.1)) - groundZ(g))/.1; p.xyz += vec3(g, groundZ(g) + .008); vH = aA.w;
  #else
  #ifdef USE_INSTANCING
  p = instanceMatrix*p; n = mat3(instanceMatrix)*n; vH = fract(instanceMatrix[3].x*31.7 + instanceMatrix[3].y*17.3);
  #endif
  p = modelMatrix*p; n = mat3(modelMatrix)*n;
  #endif
  vP = p.xyz; vN = normalize(n); vUv = uv; vC = 0.;
  #ifdef HAS_C
  vC = c;
  #endif
  gl_Position = projectionMatrix*viewMatrix*p;
}`;
const SOLID_FS = /* glsl */`
uniform vec3 uA, uB, uT; uniform float uGloss, uGlow, uGrain; varying vec3 vP, vN; varying float vC, vH; varying vec2 vUv;
#ifdef DEPTH
void main(){ gl_FragColor = vec4(1.); }
#else
${LIGHT}
${HASH}
void main(){
  vec3 N = normalize(vN)*(gl_FrontFacing ? 1. : -1.);
  float g = vnoise(vUv*vec2(40., 9.))*.6 + vnoise(vUv*vec2(170., 30.))*.4;
  vec3 alb = mix(uA, uB, clamp(vC*.8 + (vH - .5)*.5 + (g - .5)*uGrain, 0., 1.))*(.8 + .4*vH);
  float ao = .8;
  #ifdef TUFT
  ao = .25 + .75*smoothstep(0., .8, vUv.y); alb *= .5 + .8*vUv.y;
  #endif
  vec3 c = lit(vP, N, alb, uT, ao, uGloss, sunAt(vP + N*.002));
  c += uGlow*uNight*vec3(.05, .55, .30)*(.12 + .88*pow(1. - abs(dot(N, normalize(uEye - vP))), 1.6))*.045;
  gl_FragColor = vec4(haze(c, vP), 1.);
}
#endif`;

const MOTE_VS = /* glsl */`
uniform vec3 uEye; uniform float uTime, uScale; attribute vec3 aA; varying vec3 vP; varying float vH; 
void main(){
  float L = 3.2; vec3 p = aA*L + vec3(sin(uTime*.13 + aA.y*40.)*.2 + uTime*.02, cos(uTime*.11 + aA.x*40.)*.2, sin(uTime*.07 + aA.x*20.)*.15 - uTime*.012);
  p += L*floor((uEye - p)/L + .5); vP = p; vH = aA.x*aA.y; vec4 v = viewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*v;
  gl_PointSize = clamp(uScale*.0011/-v.z, 1., 5.)*step(.12, -v.z)*(1. - smoothstep(1.2, 1.6, distance(p, uEye)));
}`;
const MOTE_FS = /* glsl */`
varying vec3 vP; varying float vH;
${LIGHT}
void main(){
  vec2 q = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(q)); float m = max(dot(normalize(vP - uEye), uSun), 0.);
  gl_FragColor = vec4(uSunCol*canopyShadow(vP, .01)*(.10 + .9*pow(m, 6.))*a*.35, 1.);
}`;
const FALL_VS = /* glsl */`
uniform vec3 uEye; uniform float uTime; attribute vec4 aA; attribute float aCell; varying vec3 vP, vN; varying vec2 vUv; varying float vTint, vAo;
${GROUND}
void main(){
  float L = 14., H = 9., h = aA.w; vec2 g = aA.xy*L + vec2(sin(uTime*.5 + h*30.), cos(uTime*.4 + h*50.))*.35; g += L*floor((uEye.xy - g)/L + .5);
  float z = H - mod(uTime*(.42 + .3*h) + aA.z*H*3., H*1.0) , gz = groundZ(g); float low = smoothstep(0., .25, z);
  float a = uTime*(1.4 + 2.*h)*low + h*60., b = (sin(uTime*1.7 + h*90.)*.9 + .5)*low; vec3 X = vec3(cos(a)*cos(b), sin(a)*cos(b), sin(b)), Y = vec3(-sin(a), cos(a), 0.), N = cross(X, Y);
  float s = .085*(1. - smoothstep(L*.4, L*.49, distance(g, uEye.xy)))*smoothstep(H, H - 1., z);
  vec2 q = position.xy; vP = vec3(g, gz + z + .02) + (X*(q.x - .45)*1.18 + Y*q.y*.36 + N*(abs(q.y)*.15 + (q.x - .5)*(q.x - .5)*.4))*s; vN = N;
  vUv = vec2((mod(aCell, 4.) + clamp(q.x, .004, .996))/4., (floor(aCell/4.) + clamp(q.y*.5+.5, .004, .996))/2.); vTint = h; vAo = .9; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}`;

const SKY_VS = `varying vec3 vR; void main(){ vec4 p = vec4(position.xy, 1., 1.); vec4 v = inverse(projectionMatrix)*p; vR = (inverse(viewMatrix)*vec4(v.xyz, 0.)).xyz; gl_Position = p; }`;
const SKY_FS = /* glsl */`
varying vec3 vR; uniform vec3 uTop, uHor, uCloud; uniform float uCloudy;
${LIGHT}
${HASH}
void main(){
  vec3 r = normalize(vR); float z = max(r.z, 0.); vec3 c = mix(uHor, uTop, pow(z, .55));
  vec2 q = r.xy/max(r.z, .08); float n = vnoise(q*1.3)*.5 + vnoise(q*2.9 + 4.)*.28 + vnoise(q*6.7)*.15 + vnoise(q*15.)*.07;
  c = mix(c, uCloud, smoothstep(.45, .75, n)*uCloudy*smoothstep(.02, .3, z));
  float m = max(dot(r, uSun), 0.); c += uSunCol*(pow(m, 900.)*14.*step(uNight, .5) + pow(m, 24.)*.25 + pow(m, 5.)*.05);
  if (uNight > .5){
    c += uSunCol*smoothstep(.99965, .99975, m)*9.*(.75 + .4*vnoise(r.xy*260.));
    vec2 s = floor(q*70.), f = fract(q*70.) - .5; vec2 h = hash2(s); c += vec3(.8,.9,1.)*step(.985, h.x)*smoothstep(.25, 0., length(f - (h - .5)*.5))*.10*h.y*smoothstep(.05, .3, z);
  }
  gl_FragColor = vec4(haze(c, uEye + r*min(260., 16./max(r.z, .04))), 1.);
}`;

// ------------------------------------------------------------------ the whole patch
export function build(D, IMG, U) {
  const scene = new THREE.Scene(), canopy = new THREE.Scene(), near = new THREE.Scene();
  scene.matrixWorldAutoUpdate = true;
  const T = { leaf: texture(IMG.leaf, { srgb: true, wrap: false }), bark: texture(IMG.bark, { srgb: true }), barkN: texture(IMG.bark_n), litter: texture(IMG.litter, { srgb: true, aniso: 12 }), litterN: texture(IMG.litter_n, { aniso: 8 }), moss: texture(IMG.moss, { srgb: true }), mossN: texture(IMG.moss_n), fern: texture(IMG.fern, { srgb: true, wrap: false }) };
  const add = (geo, m, cast = '', make = null) => {
    const f = make || ((mat) => new THREE.Mesh(geo, mat)); const o = f(m.main); o.frustumCulled = false; scene.add(o);
    const twins = []; if (cast.includes('c')) { const s = f(m.depth); s.frustumCulled = false; canopy.add(s); twins.push(s); } if (cast.includes('n')) { const s = f(m.depth); s.frustumCulled = false; near.add(s); twins.push(s); }
    o.userData.twins = twins; return o;
  };

  // --- trees
  const trees = []; const tr = D.trees;
  for (let i = 0; i < tr.length; i += 6) trees.push({ kind: Math.round(tr[i]), x: tr[i + 1], y: tr[i + 2], z: tr[i + 3], s: tr[i + 4], a: tr[i + 5], solid: true });
  const home = { kind: 1, x: 0, y: 0, z: 1.6, s: .98, a: 2.2, home: true }; trees.push(home);
  const far = []; for (const [n, k0, count] of [['far', 0, 3], ['faru', 3, 2]]) { const p = D[n + '.p'], r = D[n + '.r'], s = D[n + '.s'], ix = D[n + '.i']; for (let i = 0; i < ix.length; i++) far.push({ kind: k0 + ix[i] % count, x: p[i * 3], y: p[i * 3 + 1], z: p[i * 3 + 2], s: s[i], a: r[i * 3 + 2] }); }
  const all = trees.concat(far);
  const crownBase = [6.6, 7.9, 5.3, 1.6, .9], crownTop = [18.7, 20.6, 15.8, 7.6, 4.5], crownR = [4.6, 5.8, 4.3, 2.7, 1.9];
  for (const t of all) { t.cos = Math.cos(t.a); t.sin = Math.sin(t.a); t.base = crownBase[t.kind] * t.s; t.c = new THREE.Vector3(t.x, t.y, t.z + crownTop[t.kind] * t.s * .5); t.R = Math.hypot(crownTop[t.kind] * .5, crownR[t.kind]) * t.s + .5; }

  const maxInst = all.length;
  const quadIndex = (n, fine) => { const I = new Uint32Array(n * (fine ? 24 : 6)); let q = 0; for (let i = 0; i < n; i++) { const b = i * 9; if (fine) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const a = b + y * 3 + x; I[q++] = a; I[q++] = a + 1; I[q++] = a + 4; I[q++] = a; I[q++] = a + 4; I[q++] = a + 3; } else { I[q++] = b; I[q++] = b + 2; I[q++] = b + 8; I[q++] = b; I[q++] = b + 8; I[q++] = b + 6; } } return new THREE.BufferAttribute(I, 1); };
  const instanced = (index, max) => { const g = new THREE.InstancedBufferGeometry(); if (index) g.setIndex(index); g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; return g; };
  const woodUniforms = { uBark: T.bark, uBarkN: T.barkN, uMoss: T.moss, uMossN: T.mossN };
  const treeWood = material(U, WOOD_VS, WOOD_FS, { uniforms: woodUniforms, defines: { TREE: 1 }, side: THREE.FrontSide });
  const BUCKETS = [1, 1, .7, .5, .35, .25, .18, .12, .085, .06, .042, .03, .021, .015, .0075], protos = PROTOS.map((name, k) => {
    const L = leafTexture([leafSet(D, name)]), N = L.count, fine = quadIndex(N, true), flat = quadIndex(N, false);
    const m = material(U, LEAF_VS, LEAF_FS, { uniforms: { uAtlas: T.leaf, uLeaves: L.tex, uCount: N, uShade: 1 }, cut: true });
    const leaves = BUCKETS.map((b, i) => { const isFine = i === 0, g = instanced(isFine ? fine : flat, i > 6 ? maxInst : 400), n = Math.ceil(N * Math.min(1, b)); g.setDrawRange(0, n * (isFine ? 24 : 6)); add(g, m, 'c'); return g; });
    const W = limbs(D, name), under = k > 2;
    const lod = [0, 1, 2, 3].map((l) => {
      const o = empty(); W.forEach((w, i) => { const trunk = i === 0; if (l === 0) tube(o, w.p, w.r, trunk ? 20 : w.sides >= 8 ? 8 : w.sides === 3 ? 3 : 5); else if (l === 1) { if (trunk || w.sides >= 8 || w.sides === 5) tube(o, w.p, w.r, trunk ? 12 : w.sides >= 8 || under ? 5 : 3, w.sides === 5 && !under ? 2 : 1); } else if (l === 2) { if (trunk || w.sides >= 8) tube(o, w.p, w.r, trunk ? 7 : 3, 2); } else if (trunk || (w.sides >= 8 && i % 2 === 0)) tube(o, w.p, w.r, trunk ? 5 : 3, 4); });
      const s = geom(o), g = instanced(null, l > 1 ? maxInst : 400); g.setIndex(s.index); for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, s.attributes[a]); add(g, treeWood, 'c'); return g;
    });
    return { leaves, lod, limbs: W, N };
  });
  const fill = (g, t) => { const i = g.instanceCount++; g.attributes.aT.array.set([t.x, t.y, t.z, t.s], i * 4); g.attributes.aR.array.set([t.cos, t.sin, t.base], i * 3); };
  const begin = () => { for (const p of protos) { for (const g of p.leaves) g.instanceCount = 0; for (const g of p.lod) g.instanceCount = 0; } };
  const end = () => { for (const p of protos) for (const g of [...p.leaves, ...p.lod]) { if (!g.instanceCount) continue; for (const n of ['aT', 'aR']) { const a = g.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, g.instanceCount * a.itemSize); a.needsUpdate = true; } } };
  const keepOf = (d) => Math.min(1, Math.max(.004, Math.pow(6 / Math.max(d, .01), 1.5) * U.uQuality.value));
  function put(t, d, wood = true) {
    const want = Math.min(1, keepOf(d) * 1.34); let b = d < 2.2 ? 0 : 1; while (b > 0 && b + 1 < BUCKETS.length && BUCKETS[b + 1] >= want) b++; const p = protos[t.kind]; fill(p.leaves[b], t);
    if (wood && !t.home) fill(p.lod[d < 12 ? 0 : d < 30 ? 1 : d < 60 ? 2 : 3], t);
  }
  const frustum = new THREE.Frustum(), M = new THREE.Matrix4(), S = new THREE.Sphere();
  function selectTrees(camera) {
    const e = U.uEye.value; begin(); frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const t of all) { S.center.copy(t.c); S.radius = t.R; if (!frustum.intersectsSphere(S)) continue; const h = Math.max(Math.hypot(e.x - t.x, e.y - t.y) - 2.5, 0), v = Math.max(t.z + t.base - e.z, 0); put(t, Math.hypot(h, v)); } end();
  }
  function selectForShadow(camera, lod) { begin(); frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let n = 0; for (const t of all) { S.center.copy(t.c); S.radius = t.R; if (!frustum.intersectsSphere(S)) continue; n++; put(t, lod); } end(); return n; }

  // --- home oak: hollow trunk, limb, neighbour's limb, crown wood, sprays of leaves near the hole
  const heroWood = material(U, WOOD_VS, WOOD_FS, { uniforms: woodUniforms }), hollow = material(U, WOOD_VS, WOOD_FS, { uniforms: woodUniforms, defines: { HOLLOW: 1 } });
  const meshGeo = (n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(D[n + '.v'], 3)); g.setAttribute('normal', new THREE.BufferAttribute(D[n + '.n'], 3)); if (D[n + '.u']) g.setAttribute('uv', new THREE.BufferAttribute(D[n + '.u'], 2)); if (D[n + '.c']) g.setAttribute('c', new THREE.BufferAttribute(D[n + '.c'], 1)); g.setIndex(new THREE.BufferAttribute(D[n + '.f'], 1)); return g; };
  const G = {}; const geo = (n) => (G[n] ??= meshGeo(n));
  add(geo('trunk'), heroWood, 'cn'); add(geo('limb'), heroWood, 'cn'); add(geo('land'), heroWood, 'cn'); add(geo('cavity'), hollow, 'n');
  const placed = D.placed, mat4 = (a) => new THREE.Matrix4().set(...a);
  const log = mat4(placed.log[1]); add(geo('land'), heroWood, 'cn', (m) => { const o = new THREE.Mesh(geo('land'), m); o.matrixAutoUpdate = false; o.matrix.copy(log); return o; });
  const homeM = new THREE.Matrix4().makeRotationZ(2.2).scale(TMP.set(.98, .98, .98)).setPosition(0, 0, 1.6), Mi = new THREE.Matrix4();
  const wood = empty(), sets = [], oakB = limbs(D, 'oakB'), stem = { p: [], r: [] };
  for (let i = 0; i < oakB[0].r.length; i++) { TMP.fromArray(oakB[0].p, i * 3).applyMatrix4(homeM); if (TMP.z > 7.9) { stem.p.push(TMP.x, TMP.y, TMP.z); stem.r.push(oakB[0].r[i] * .98); } }
  const axis = (z) => [.030 * Math.sin(z * .55 + .4) - .030 * Math.sin(.55 * 6.56 + .4), .035 * Math.sin(z * .42 + 2) - .035 * Math.sin(.42 * 6.56 + 2)];
  for (let i = 5; i >= 0; i--) { const q = i / 6, z = 7.2 + q * (stem.p[2] - 7.2), a = axis(z), w = q * q * (3 - 2 * q); stem.p.unshift(a[0] * (1 - w) + stem.p[0] * w, a[1] * (1 - w) + stem.p[1] * w, z); stem.r.unshift((.305 - .0065 * z - .02) * (1 - w) + stem.r[0] * w); }
  tube(wood, stem.p, stem.r, 20); oakB.slice(1).forEach((w) => tube(wood, w.p, w.r, w.sides >= 8 ? 8 : 5, 1, homeM));
  // branches the film never showed at the root stop short of their trunks: lead the foot of each one in an arc to the middle of the wood it grows from
  const next = trees.find((t) => Math.hypot(t.x - 10.22, t.y + .12) < .05), nextM = new THREE.Matrix4().makeRotationZ(next.a).scale(new THREE.Vector3(next.s, next.s, next.s)).setPosition(next.x, next.y, next.z), line = (P, M) => { const o = []; for (let i = 0; i < P.length / 3; i++) o.push(new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(M)); return o; };
  const nextLine = line(protos[next.kind].limbs[0].p, nextM), atZ = (L, z) => { for (let i = 0; i + 1 < L.length; i++) if (L[i + 1].z >= z) return L[i].clone().lerp(L[i + 1], Math.max(0, (z - L[i].z) / (L[i + 1].z - L[i].z))); return L[L.length - 1].clone(); };
  const rooted = (P, R, hold, core) => { let k = 0, len = 0; while (k + 2 < P.length && len < hold) { len += P[k].distanceTo(P[k + 1]); k++; } const E = P[k], A = core(E), D = E.distanceTo(A), te = P[k + 1].clone().sub(P[Math.max(k - 1, 0)]).normalize().multiplyScalar(D), ta = new THREE.Vector3(E.x - A.x, E.y - A.y, 0).normalize().add(new THREE.Vector3(0, 0, .45)).normalize().multiplyScalar(D), p = [], r = [];
    for (let i = 0; i < 12; i++) { const t = i / 12, a = t * t, b = a * t; p.push(A.clone().multiplyScalar(2 * b - 3 * a + 1).addScaledVector(ta, b - 2 * a + t).addScaledVector(E, 3 * a - 2 * b).addScaledVector(te, b - a)); r.push(R[k] * (1 + .75 * (1 - t) * (1 - t))); } return { p: p.concat(P.slice(k)).flatMap((v) => v.toArray()), r: r.concat(Array.from(R).slice(k)) }; };
  const boughs = [], homeCore = (E) => { const z = E.z - .10, a = axis(z); return new THREE.Vector3(a[0], a[1], z); }, nextCore = (E) => atZ(nextLine, E.z - .10), limbCore = (E) => new THREE.Vector3(...limbAxis(E.x - .08));
  for (const k in placed) { const m = /^(sp|la|br)(\d+)$/.exec(k); if (!m) continue; const [mesh, a] = placed[k], n = mesh.startsWith('br') ? mesh.slice(0, 3) : 'spray' + mesh.slice(-1), X = mat4(a), i = +m[2]; sets.push(leafSet(D, n, X)); limbs(D, n).forEach((w, j) => { if (m[1] === 'br' && j === 0) { const q = X.getMaxScaleOnAxis(), b = rooted(line(w.p, X), Array.from(w.r, (v) => v * q), .2, i < 4 ? homeCore : i < 9 ? nextCore : limbCore); tube(wood, b.p, b.r, 10); if (i < 9) boughs.push({ ...b, next: i > 3 }); } else tube(wood, w.p, w.r, w.sides >= 8 ? 8 : 4, 1, X); }); }
  { const P = [], R = []; for (let s = 3.2; s <= 3.39; s += .06) { P.push(new THREE.Vector3(...landAxis(s))); R.push(.0615); } const E = P[P.length - 1], A = atZ(nextLine, E.z - .06); for (let i = 1; i <= 6; i++) { P.push(E.clone().lerp(A, i / 6)); R.push(.0615 + .045 * (i / 6) ** .6); } const b = { p: P.flatMap((v) => v.toArray()), r: R, next: true, root: true }; tube(wood, b.p, b.r, 14); boughs.push(b); }
  { const g = geom(wood); g.setAttribute('c', new THREE.BufferAttribute(new Float32Array(wood.p.length / 3), 1)); add(g, heroWood, 'cn');
    const L = leafTexture(sets), q = instanced(quadIndex(L.count, true), 1), m = material(U, LEAF_VS.replace('uLod > 0. ? uLod : length(e)', '1.'), LEAF_FS, { uniforms: { uAtlas: T.leaf, uLeaves: L.tex, uCount: L.count, uShade: 1.6 }, cut: true, defines: { NEAR: 1 } }); fill(q, { x: 0, y: 0, z: 0, s: 1, cos: 1, sin: 0, base: 0 }); add(q, m, 'cn'); }

  // --- ground
  { const rings = 150, sect = 128, p = [], f = []; for (let i = 0; i <= rings; i++) { const r = i === 0 ? 0 : .03 * Math.pow(200 / .03, (i - 1) / (rings - 1)); for (let j = 0; j < sect; j++) { const a = (j + (i % 2) * .5) / sect * 2 * Math.PI; p.push(r * Math.cos(a), r * Math.sin(a), 0); } }
    for (let i = 0; i < rings; i++) for (let j = 0; j < sect; j++) { const a = i * sect + j, b = i * sect + (j + 1) % sect, c = a + sect, d = b + sect; f.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(f);
    const n = 256, B = new Uint8Array(n * n * 4), solids = trees.filter((t) => t.solid).concat([{ x: 0, y: 0, s: 1.3, kind: 1 }]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 64 - 32 + 3, y = (j + .5) / n * 64 - 32; let ao = 1, mo = 0; for (const t of solids) { const r = (t.kind > 2 ? .07 : .30) * t.s, d = Math.hypot(x - t.x, y - t.y) - r; if (d < 1.4) { ao *= 1 - (t.kind > 2 ? .25 : .55) * Math.exp(-Math.max(d, 0) / .22); mo = Math.max(mo, (t.kind > 2 ? .4 : 1) * Math.exp(-Math.max(d, 0) / .30)); } } B.set([ao * 255, mo * 255, 0, 255], (j * n + i) * 4); }
    const t = new THREE.DataTexture(B, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; T.base = t;
    add(g, material(U, GROUND_VS, GROUND_FS, { uniforms: { uLitter: T.litter, uLitterN: T.litterN, uMoss: T.moss, uMossN: T.mossN, uBase: T.base } })); }

  // --- fallen leaves
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const sheet = (nx, ny) => { const p = [], f = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) p.push(i / nx, j / ny * 2 - 1, 0); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j; f.push(a, a + ny + 1, a + 1, a + 1, a + ny + 1, a + ny + 2); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(f); return g; };
  const FALLEN = [4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 7, 7, 3, 3, 2];
  const litter = (n, L, nx, ny, range, sizeMul, cast) => {
    const g = sheet(nx, ny), a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const up = rnd() < .10; a.set([rnd(), rnd(), rnd() * 6.283, rnd()], i * 4); b.set([(rnd() - .5) * (up ? 1.7 : .55), (.062 + .055 * rnd()) * sizeMul, FALLEN[Math.floor(rnd() * FALLEN.length)], .003 + .020 * rnd() * rnd() + (up ? .012 : 0)], i * 4); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    return add(g, material(U, LITTER_VS, LEAF_FS, { uniforms: { uAtlas: T.leaf, uPatch: L, uRange: new THREE.Vector4(...range), uBase: T.base }, cut: true, defines: { LITTER: 1, ...(cast ? { NEAR: 1 } : {}) } }), cast);
  };
  // curled leaves for a nose at ground level, then two wide layers of simpler ones; a walker sees the floor from above and needs only the wide ones, right up to the boots
  const close = [litter(1700, 2.4, 4, 4, [0, 0, .5, 1.19], .92, 'n'), litter(5200, 6, 4, 4, [0, 0, 1.5, 2.97], 1, 'n')], wide = [litter(52000, 14, 2, 2, [1.5, 2.97, 3.2, 6.95], 1.06, 'n'), litter(36000, 34, 2, 1, [3.2, 6.95, 7.5, 16.9], 1.16, '')], WIDE = wide.map((o) => o.geometry.instanceCount);
  const floorFor = (who) => {
    const tall = who === 'human'; for (const o of close) for (const m of [o, ...o.userData.twins]) m.visible = !tall; for (const s of wide[0].userData.twins) s.visible = tall;
    wide.forEach((o, i) => { o.geometry.instanceCount = Math.round(WIDE[i] * (tall ? 1 : .4)); const R = o.material.uniforms.uRange.value; if (tall) R.x = R.y = 0; else { R.x = i ? 3.2 : 1.5; R.y = i ? 6.95 : 2.97; } });
  };
  { const g = sheet(3, 2), n = 70, a = new Float32Array(n * 4), c = new Float32Array(n); for (let i = 0; i < n; i++) { a.set([rnd(), rnd(), rnd(), rnd()], i * 4); c[i] = [3, 4, 5, 2][i % 4]; } g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aCell', new THREE.InstancedBufferAttribute(c, 1)); g.instanceCount = n; add(g, material(U, FALL_VS, LEAF_FS, { uniforms: { uAtlas: T.leaf }, cut: true })); }

  // --- ferns: every pinna is its own drooping blade close by, one curved strip per frond further off
  const K = 40, spine = [[0, 0, 0, 1]]; { let x = 0, z = 0; for (let i = 0; i <= K; i++) { const th = (8 + 95 * Math.pow(i / K, 1.25)) * Math.PI / 180, tx = Math.sin(th), tz = Math.cos(th); spine[i] = [x, z, tx, tz]; x += tx / K; z += tz / K; } }
  const onSpine = (s) => { const q = Math.min(K - .001, Math.max(0, s * K)), i = Math.floor(q), f = q - i; return spine[i].map((v, k) => v + (spine[i + 1][k] - v) * f); };
  const frondGeo = (fine) => {
    const p = [], n = [], u = [], f = [], vert = (s, y, lift, nx, ny, nz) => { const [x, z, tx, tz] = onSpine(s); p.push(x - tz * lift, y, z + tx * lift); n.push(tx * nx - tz * nz, ny, tz * nx + tx * nz); u.push((s + .02) / 1.04, y / .52 + .5); };
    if (!fine) { for (let i = 0; i <= 9; i++) for (const y of [-1, 0, 1]) vert(i / 9, y * .25, -Math.abs(y) * .055 * Math.sin(Math.PI * Math.pow(i / 9, .8)), 0, y * .35, 1); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; f.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
    else {
      for (let i = 0; i < 10; i++) { const s = i / 10, b = p.length / 3; vert(s, -.006, 0, 0, 0, 1); vert(s, .006, 0, 0, 0, 1); vert(s + .1, .006, 0, 0, 0, 1); vert(s + .1, -.006, 0, 0, 0, 1); f.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      for (let i = 0; i < 30; i++) for (const sd of [1, -1]) { const v = i / 29, s0 = .17 + (.985 - .17) * v, L = .235 * Math.pow(Math.sin(Math.PI * Math.pow(.17 + .83 * v, .8)), .8) * (1 - v * .18) + .004, dir = .22 + .5 * v, l = Math.hypot(1, dir), w = .0165 * (.65 + .35 * L / .235), tw = Math.sin(i * 12.9 + sd * 4.1) * .45, b = p.length / 3;
        for (let k = 0; k < 3; k++) { const q = k / 2, y = sd * q * L / l, s = s0 + q * L * dir / l, drop = -.30 * L * q * q; for (const e of [-1, 1]) vert(s + e * w, y, drop + e * w * tw, -tw, sd * .55 * q, 1); }
        for (let k = 0; k < 2; k++) { const a = b + k * 2; f.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
    }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(f); return g;
  };
  const fernM = material(U, FERN_VS, LEAF_FS, { uniforms: { uAtlas: T.fern }, cut: true, defines: { NEAR: 1, FERN: 1 } }), fronds = []; for (const n of ['ferns', 'hfern']) for (let i = 0; i < D[n + '.s'].length; i++) fronds.push([...D[n + '.p'].subarray(i * 3, i * 3 + 3), ...D[n + '.r'].subarray(i * 3, i * 3 + 3), D[n + '.s'][i]]);
  const fernSet = [true, false].map((fine) => { const g = frondGeo(fine), max = fine ? 420 : fronds.length; for (const [a, k] of [['aP', 3], ['aR', 3], ['aS', 1]]) g.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; g.userData.max = max; add(g, fernM, 'cn'); return g; });
  function sortFerns() { const e = U.uEye.value, [a, b] = fernSet; a.instanceCount = b.instanceCount = 0; for (const f of fronds) { const near = Math.hypot(f[0] - e.x, f[1] - e.y, f[2] - e.z) < 4.2 && a.instanceCount < a.userData.max, g = near ? a : b, i = g.instanceCount++; g.attributes.aP.array.set(f.slice(0, 3), i * 3); g.attributes.aR.array.set(f.slice(3, 6), i * 3); g.attributes.aS.array[i] = f[6]; } for (const g of fernSet) for (const n of ['aP', 'aR', 'aS']) g.attributes[n].needsUpdate = true; }
  sortFerns();

  // --- small solid things
  const C = (r, g, b) => new THREE.Color(r, g, b);
  const solid = (a, b, o = {}) => material(U, SOLID_VS, SOLID_FS, { uniforms: { uA: C(...a), uB: C(...b), uT: C(...(o.t || [0, 0, 0])), uGloss: o.gloss ?? .4, uGlow: o.glow ?? 0, uGrain: o.grain ?? .5 }, defines: { ...(o.c === false ? {} : { HAS_C: 1 }), ...(o.tuft ? { TUFT: 1 } : {}), ...(o.inside ? { INSIDE: 1 } : {}), ...(o.patch ? { PATCH: 1 } : {}) } });
  const many = (g, m, mats, cast) => { const f = (k) => { const o = new THREE.InstancedMesh(g, k, mats.length); mats.forEach((x, i) => o.setMatrixAt(i, x)); return o; }; return add(g, m, cast, f); };
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), eul = (r, i) => Q.setFromEuler(E.set(r[i * 3], r[i * 3 + 1], r[i * 3 + 2], 'ZYX')).clone();
  const scat = (n, kinds) => { const by = Array.from({ length: kinds }, () => []), p = D[n + '.p'], r = D[n + '.r'], s = D[n + '.s'], ix = D[n + '.i']; for (let i = 0; i < ix.length; i++) by[ix[i] % kinds].push(new THREE.Matrix4().compose(V.fromArray(p, i * 3), eul(r, i), new THREE.Vector3(s[i], s[i], s[i]))); return by; };
  const tuft = solid([.075, .13, .012], [.15, .21, .03], { t: [.07, .11, .008], tuft: true, gloss: .15 }), tufts = [];
  for (const [n, c, r] of [['mlimb', [2.4, 0, 6.5], 5.5], ['mland', [8, 0, 6.2], 5], ['mtrunk', [0, 0, 3], 6.5]]) scat(n, 3).forEach((m, k) => tufts.push({ o: many(geo('moss' + k), tuft, m, 'n'), c: new THREE.Vector3(...c), r }));
  const sorrel = solid([.030, .085, .008], [.075, .16, .02], { t: [.075, .15, .012], gloss: .35 }); scat('sorrel', 4).forEach((m, k) => many(geo('sorrel' + k), sorrel, m, 'n'));
  const bark = [.085, .055, .035], twig = solid(bark, [.16, .115, .08], { patch: true, gloss: .2, grain: .9 });
  for (let k = 0; k < 5; k++) { const s = geo('twig' + k), g = new THREE.InstancedBufferGeometry(), n = 22, a = new Float32Array(n * 4); g.setIndex(s.index); for (const q of ['position', 'normal', 'uv', 'c']) g.setAttribute(q, s.attributes[q]); for (let i = 0; i < n; i++) a.set([rnd(), rnd(), rnd() * 6.283, rnd()], i * 4); g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const m = material(U, SOLID_VS, SOLID_FS, { uniforms: { ...Object.fromEntries(Object.entries(twig.main.uniforms).filter(([q]) => /^u(A|B|T|Gloss|Glow|Grain)$/.test(q)).map(([q, v]) => [q, v.value])), uPatch: 7 }, defines: { HAS_C: 1, PATCH: 1 } }); add(g, m, 'n'); }
  const fungus = { bcap: solid([.13, .052, .017], [.24, .11, .04], { gloss: 1.1, grain: .25 }), bstem: solid([.40, .31, .19], [.55, .46, .32]), acap: solid([.40, .022, .006], [.52, .07, .012], { gloss: 1.5, grain: .2 }), awart: solid([.62, .55, .42], [.75, .70, .58]), astem: solid([.60, .54, .42], [.72, .68, .56]), agill: solid([.66, .60, .48], [.74, .70, .60], { t: [.12, .10, .07] }), mycap: solid([.30, .19, .10], [.46, .34, .22], { t: [.12, .08, .04], glow: 1, gloss: .6 }), mystem: solid([.20, .10, .05], [.32, .20, .12], { glow: .5 }) };
  const groups = {}; for (const k in placed) { const n = k.split('_')[0]; if (G[n] || D[n + '.v']) { if (/^(sp|la|br|log|land|acorn|bcap|bstem)/.test(n)) continue; (groups[n] ??= []).push(mat4(placed[k][1])); } }
  for (const n in groups) { const m = fungus[n.replace(/\d$/, '')]; if (m) many(geo(n), m, groups[n], 'n'); }
  add(geo('nest'), solid([.055, .036, .018], [.13, .088, .042], { inside: true, gloss: 0, grain: 1.6 }));
  { const v = D['nest.v'], nn = D['nest.n'], n = 95, S = { pos: [], ax: [], nr: [], size: [], tint: [], cell: [] }, a = new THREE.Vector3(), b = new THREE.Vector3(), q = v.length / 3;
    for (let i = 0; i < n; i++) { const k = Math.floor(rnd() * q) * 3, h = rnd() * 6.283; if (Math.abs(v[k + 1]) < .045 && v[k] > .02) continue; b.set(nn[k], nn[k + 1], nn[k + 2]); if (b.z < 0) b.negate(); b.x += (rnd() - .5) * .9; b.y += (rnd() - .5) * .9; b.normalize(); a.set(Math.cos(h), Math.sin(h), 0).addScaledVector(b, -a.dot(b)).normalize(); a.addScaledVector(b, -a.dot(b)).normalize(); S.pos.push(v[k], v[k + 1], v[k + 2] + .002); S.ax.push(a.x, a.y, a.z); S.nr.push(b.x, b.y, b.z); S.size.push((.045 + .03 * rnd()) / .2); S.tint.push(rnd()); S.cell.push([4, 5, 5, 6, 7][Math.floor(rnd() * 5)]); }
    const L = leafTexture([S]), g = instanced(quadIndex(L.count, true), 1), m = material(U, LEAF_VS.replace('uLod > 0. ? uLod : length(e)', '1.'), LEAF_FS, { uniforms: { uAtlas: T.leaf, uLeaves: L.tex, uCount: L.count, uShade: 1.8 }, cut: true, defines: { NEAR: 1, INSIDE: 1 } }); fill(g, { x: 0, y: 0, z: 0, s: 1, cos: 1, sin: 0, base: 0 }); add(g, m); }

  // --- acorns: some hoarded in the hollow, the rest are instanced by the game as they are found
  const nutM = solid([.20, .085, .022], [.34, .17, .05], { gloss: 1.6, grain: .8, inside: true }), cupM = solid([.13, .10, .055], [.24, .20, .12], { gloss: .1, inside: true, grain: .4 });
  const acorns = (max) => { const parts = [['nut', nutM], ['cup', cupM], ['stalk', cupM]].map(([n, m]) => { const zero = Array.from({ length: max }, () => new THREE.Matrix4().makeScale(0, 0, 0)); return many(geo(n), m, zero, 'n'); }); return { set(i, M4) { for (const o of parts) for (const q of [o, ...o.userData.twins]) { q.setMatrixAt(i, M4); q.instanceMatrix.needsUpdate = true; } } }; };
  const hoard = []; { const h = D.hoard; for (let i = 0; i < h.length; i += 16) hoard.push(new THREE.Matrix4().set(...h.subarray(i, i + 16))); }

  // --- dust in the light
  let motes; { const n = 900, a = new Float32Array(n * 3).map(rnd), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 3)); const m = new THREE.ShaderMaterial({ uniforms: { ...U, uScale: { value: 900 } }, vertexShader: MOTE_VS, fragmentShader: MOTE_FS, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }); motes = new THREE.Points(g, m); motes.frustumCulled = false; scene.add(motes); }
  // --- sky
  const skyU = { ...U, uTop: { value: C(.3, .5, .9) }, uHor: { value: C(1, 1, 1) }, uCloud: { value: C(1, 1, 1) }, uCloudy: { value: .5 } };
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, depthWrite: false, depthFunc: THREE.LessEqualDepth })); o.frustumCulled = false; o.renderOrder = 10; scene.add(o); }

  const cull = () => { const e = U.uEye.value; for (const t of tufts) { const v = e.distanceTo(t.c) < t.r + 4; t.o.visible = v; for (const s of t.o.userData.twins) s.visible = e.distanceTo(t.c) < t.r + 2; } };
  return { floorFor, scene, canopy, near, trees, protos, log, selectTrees, selectForShadow, skyU, motes, acorns, hoard, cull, sortFerns, material, geo, stem, boughs, next, homeM, groundZ, many, fungus, SOLID_VS };
}
