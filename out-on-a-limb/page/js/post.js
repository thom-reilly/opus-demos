// From light to picture: multisampled scene, shafts of light marched through the canopy's shadow, glow, film-like tone curve.
import * as THREE from 'three';
import { LIGHT } from './glsl.js';

const VS = `varying vec2 vUv; void main(){ vUv = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const SHAFT = /* glsl */`
varying vec2 vUv; uniform sampler2D uDepth; uniform mat4 uInv; uniform vec3 uWarm; uniform float uShaft, uSeed;
${LIGHT}
void main(){
  float z = texture2D(uDepth, vUv).r; vec4 q = uInv*vec4(vec3(vUv, z)*2. - 1., 1.); vec3 P = q.xyz/q.w, r = P - uEye; float D = min(length(r), 60.); r = normalize(r);
  const int N = 26; float s = 0., j = fract(ign(gl_FragCoord.xy) + uSeed), prev = 0.;
  for (int i = 0; i < N; i++){
    float u = (float(i) + j)/float(N), t = D*u*u, e = (float(i) + 1.)/float(N); e = D*e*e; float dt = e - prev; prev = e; vec3 p = uEye + r*t; vec3 c = (uCanM*vec4(p, 1.)).xyz*.5 + .5; vec2 b = abs(c.xy - .5);
    float v = max(b.x, b.y) < .495 ? texture(uCan, vec3(c.xy, c.z - .001)) : .30; s += v*exp(-uBeta*t)*(1. - exp(-uBeta*dt));
  }
  float m = max(dot(r, uSun), 0.); gl_FragColor = vec4(uWarm*(.05 + pow(m, 3.)*.42 + pow(m, 24.)*1.1)*s*uShaft, D);
}`;
const BLUR = /* glsl */`
varying vec2 vUv; uniform sampler2D uT; uniform vec2 uDir;
void main(){ vec4 c = texture2D(uT, vUv); vec3 s = c.rgb; float w = 1.; for (int i = -4; i <= 4; i++){ if (i == 0) continue; vec4 q = texture2D(uT, vUv + uDir*float(i)); float k = exp(-float(i*i)/9. - abs(q.a - c.a)/(.06*c.a + .02)); s += q.rgb*k; w += k; } gl_FragColor = vec4(s/w, c.a); }`;
const DOWN = /* glsl */`
varying vec2 vUv; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst;
void main(){ vec3 s = vec3(0.); float w = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec3 c = max(texture2D(uT, vUv + vec2(x, y)*uPx).rgb, 0.); float k = (2. - abs(float(x)))*(2. - abs(float(y))); if (uFirst > 0.) k /= 1. + dot(c, vec3(.33))*uFirst; s += min(c, 40.)*k; w += k; } gl_FragColor = vec4(s/w, 1.); }`;
const UP = /* glsl */`
varying vec2 vUv; uniform sampler2D uT, uB; uniform vec2 uPx; uniform float uMix;
void main(){ vec3 s = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture2D(uT, vUv + vec2(x, y)*uPx).rgb*(2. - abs(float(x)))*(2. - abs(float(y))); gl_FragColor = vec4(mix(texture2D(uB, vUv).rgb, s/16., uMix), 1.); }`;
const FINAL = /* glsl */`
varying vec2 vUv; uniform sampler2D uScene, uGlow, uShafts; uniform float uExposure, uBloom, uTime, uSat, uFade, uAspect; uniform vec3 uTint;
vec3 agx(vec3 c){
  const mat3 A = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859);
  const mat3 R2 = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956);
  const mat3 O = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405);
  const mat3 R7 = mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187);
  c = A*(R2*c); c = clamp((log2(max(c, 1e-10)) + 12.47393)/16.5, 0., 1.);
  vec3 x2 = c*c, x4 = x2*x2; c = 15.5*x4*x2 - 40.14*x4*c + 31.96*x4 - 6.868*x2*c + .4298*x2 + .1191*c - .00232;
  c = pow(max(c, 0.), vec3(1.16)); float l = dot(c, vec3(.2126, .7152, .0722)); c = l + (c - l)*uSat; c = O*c; c = pow(max(c, 0.), vec3(2.2)); return clamp(R7*c, 0., 1.);
}
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main(){
  vec2 q = vUv - .5; vec3 c = max(texture2D(uScene, vUv).rgb, 0.) + texture2D(uShafts, vUv).rgb; c = mix(c, texture2D(uGlow, vUv).rgb, uBloom);
  c *= uExposure*uTint*(1. - .55*pow(dot(q*vec2(min(uAspect, 1.7)/1.4, 1.), q*vec2(min(uAspect, 1.7)/1.4, 1.))*1.6, 1.25)); c = agx(c);
  c = mix(c*12.92, 1.055*pow(max(c, 1e-6), vec3(1./2.4)) - .055, step(.0031308, c));
  c += (h(gl_FragCoord.xy + fract(uTime)*91.) - .5)*.028*(1. - .5*c); gl_FragColor = vec4(c*uFade, 1.);
}`;

export class Post {
  constructor(renderer, U) {
    this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const m = (f, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false }), v = (x) => ({ value: x });
    this.shaft = m(SHAFT, { ...U, uDepth: v(null), uInv: v(new THREE.Matrix4()), uWarm: v(new THREE.Color()), uShaft: v(1), uSeed: v(0) }); this.blur = m(BLUR, { uT: v(null), uDir: v(new THREE.Vector2()) }); this.down = m(DOWN, { uT: v(null), uPx: v(new THREE.Vector2()), uFirst: v(0) }); this.up = m(UP, { uT: v(null), uB: v(null), uPx: v(new THREE.Vector2()), uMix: v(.6) });
    this.final = m(FINAL, { uScene: v(null), uGlow: v(null), uShafts: v(null), uExposure: v(1), uBloom: v(.12), uTime: U.uTime, uSat: v(1.12), uFade: v(1), uAspect: v(1.6), uTint: v(new THREE.Color(1, 1, 1)) });
    const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; this.main = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.s = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, half)); this.d = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(4, 4, half)); this.u = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, half));
  }
  size(w, h) { w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h)); if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.main.setSize(w, h); for (const t of this.s) t.setSize(Math.ceil(w / 3), Math.ceil(h / 3)); this.d.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.u.forEach((t, i) => t.setSize(this.d[i].width, this.d[i].height)); this.final.uniforms.uAspect.value = w / h; }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, camera) {
    const r = this.r; r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    const S = this.shaft.uniforms; S.uDepth.value = this.main.depthTexture; S.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); this.pass(this.shaft, this.s[0]);
    const B = this.blur.uniforms; B.uT.value = this.s[0].texture; B.uDir.value.set(1.4 / this.s[0].width, 0); this.pass(this.blur, this.s[1]); B.uT.value = this.s[1].texture; B.uDir.value.set(0, 1.4 / this.s[0].height); this.pass(this.blur, this.s[0]);
    let src = this.main; const D = this.down.uniforms; this.d.forEach((t, i) => { D.uT.value = src.texture; D.uPx.value.set(1 / src.width, 1 / src.height); D.uFirst.value = i ? 0 : .6; this.pass(this.down, t); src = t; });
    const P = this.up.uniforms; for (let i = 4; i >= 0; i--) { P.uT.value = src.texture; P.uB.value = this.d[i].texture; P.uPx.value.set(1 / src.width, 1 / src.height); this.pass(this.up, this.u[i]); src = this.u[i]; }
    const F = this.final.uniforms; F.uScene.value = this.main.texture; F.uGlow.value = src.texture; F.uShafts.value = this.s[0].texture; this.pass(this.final, null);
  }
}
