// The jay's wings: 74 feathers on two arms, posed each frame. Slate blue coverts, black and white secondaries, long grey primaries.
import * as THREE from 'three';
import { LIGHT, HASH } from './glsl.js';

const VS = /* glsl */`
attribute vec3 aK; uniform float uFlex; varying vec3 vP, vN; varying vec2 vF; varying vec3 vK;
float wide(float x, float k){ float tip = k < .5 ? pow(x, 5.) : pow(x, 7.); return smoothstep(-.05, .22, x)*(.72 + .28*sin(x*3.0))*sqrt(max(1. - tip, 0.)); }
void main(){
  float x = position.x, y = position.y, w = wide(x, aK.x); float lead = aK.x < .5 ? mix(1., .42, step(0., y)) : 1.; vec3 p = vec3(x, y*w*lead, 0.);
  p.z += (uFlex*(aK.x < .5 ? .26 : .06) - .05)*x*x - .10*y*y*w*.12; p.y -= (aK.x < .5 ? 2.2 : .8)*x*x*.55;
  vec3 n = normalize(vec3(-(uFlex*(aK.x < .5 ? .52 : .12) - .10)*x, y*.22, 1.)); mat4 M = instanceMatrix; vP = (M*vec4(p, 1.)).xyz; vec3 X = normalize(M[0].xyz), Y = normalize(M[1].xyz), Zz = normalize(M[2].xyz); vN = normalize(X*n.x + Y*n.y + Zz*n.z); vF = vec2(x, y); vK = aK; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}`;
const FS = /* glsl */`
varying vec3 vP, vN; varying vec2 vF; varying vec3 vK;
${LIGHT}
${HASH}
void main(){
  float x = vF.x, y = vF.y, k = vK.x; vec3 N0 = normalize(vN), N = N0; float above = dot(N, uEye - vP) > 0. ? 1. : 0.; if (above < .5) N = -N;
  float barb = .5 + .5*sin((x*1.6 - abs(y)*.35)*(k < 1.5 ? 520. : 210.) + vK.y*30.), shaft = 1. - smoothstep(.025, .075, abs(y)); vec3 a;
  if (k < .5){ a = vec3(.038, .033, .034)*(1. + .5*vK.z); a = mix(a, vec3(.27, .25, .24), smoothstep(.55, .9, -y)*smoothstep(.12, .35, x)*(1. - smoothstep(.70, .9, x))); }
  else if (k < 1.5){ a = vec3(.016, .015, .019); a = mix(a, vec3(.66, .65, .63), smoothstep(.62, .40, x)*smoothstep(-.25, .05, y)*step(vK.y, .72)); a = mix(a, vec3(.17, .075, .035), step(.86, vK.y)); }
  else if (k < 2.5){ // a muted slate blue, each feather with a few soft dark bars and a dark rim: bright narrow stripes read as rippling water
    float b = abs(fract(x*5.2 + vK.z*.6) - .5)*2.; a = mix(vec3(.050, .078, .125), vec3(.125, .185, .265), smoothstep(.0, .9, x))*(.85 + .3*vK.z); a *= 1. - .42*smoothstep(.62, .92, b); a = mix(a, vec3(.020, .020, .028), max(smoothstep(-.30, -.75, y), max(smoothstep(.45, .95, y)*.7, smoothstep(.88, .99, x)))); }
  else { a = mix(vec3(.30, .165, .125), vec3(.21, .115, .09), x)*(.85 + .3*vK.z); }
  if (above < .5 || dot(N0, vec3(0., 0., 1.)) < -.2) a = mix(a, vec3(.075, .068, .068), k > 1.5 ? .7 : .5);
  a *= .90 + .16*barb; a = mix(a, k > 1.5 ? a*.55 : vec3(.055, .05, .045), shaft*.8); float sun = canopyShadow(vP, .02);
  gl_FragColor = vec4(lit(vP, N, a, a*.55 + vec3(.022, .015, .011), .8, .10, sun), 1.);
}`;
const V = () => new THREE.Vector3();

export class Wings {
  constructor(U, scene) {
    const L = 12, W = 6, p = [], f = []; for (let i = 0; i <= L; i++) for (let j = 0; j <= W; j++) p.push(i / L, j / W * 2 - 1, 0); for (let i = 0; i < L; i++) for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + W + 1; f.push(a, b, a + 1, b, b + 1, a + 1); }
    const list = []; const row = (k, n) => { for (let i = 0; i < n; i++) list.push([k, n > 1 ? i / (n - 1) : 0]); }; row(1, 10); row(0, 10); row(3, 9); row(2, 8); this.list = list;
    this.side = [1, -1].map((s) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(f); g.setAttribute('aK', new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap(([k, u], i) => [k, u, (i * .618) % 1])), 3)); const u = { ...U, uFlex: { value: 0 } }, m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, defines: { SELF: 1 } }), list.length); m.frustumCulled = false; m.visible = false; scene.add(m); return { s, m, u }; });
    this.sway = new THREE.Vector2(); this.M = new THREE.Matrix4();
  }
  hide() { for (const a of this.side) a.m.visible = false; }
  update(dt, j) {
    const open = j.open, on = open > .06; for (const a of this.side) a.m.visible = on; if (!on) return;
    const q = j.quat, R = V().set(1, 0, 0).applyQuaternion(q), Up = V().set(0, 1, 0).applyQuaternion(q), F = V().set(0, 0, -1).applyQuaternion(q), t = j.phase * Math.PI * 2, b = j.flap, beat = Math.cos(t), fore = Math.sin(t), up = Math.max(0, -fore);
    for (const a of this.side) {
      const s = a.s, th = .33 + b * (.62 * beat - .19) - (1 - open) * .6, ph = .96 + b * (.30 * fore - .02) - (1 - open) * 1.9, ext = (1 - .22 * b * up) * (.45 + .55 * open), twist = b * (-.40 * fore) - .10; a.u.uFlex.value = .5 + b * (.9 * fore);
      const side = V().copy(R).multiplyScalar(s), lat = V().copy(side).multiplyScalar(Math.cos(th)).addScaledVector(Up, Math.sin(th)), A = V().copy(lat).multiplyScalar(Math.cos(ph)).addScaledVector(F, Math.sin(ph)).normalize(), N = V().copy(Up).multiplyScalar(Math.cos(th)).addScaledVector(side, -Math.sin(th)); N.applyAxisAngle(A, twist * s);
      const B = V().crossVectors(A, N).multiplyScalar(s).normalize(); if (B.dot(F) > 0) B.negate(); const S = V().copy(j.eye).addScaledVector(F, -.035).addScaledVector(Up, -.074).addScaledVector(side, .052), W = V().copy(S).addScaledVector(A, .125 * ext), H = V().copy(W).addScaledVector(A, .055 * ext);
      this.list.forEach(([k, u], i) => {
        let root, psi, len, wid, lift; if (k === 1) { root = V().lerpVectors(S, W, .05 + .98 * (1 - u)); psi = 1.32 + .30 * u; len = .112 - .02 * u * u; wid = .0165; lift = 0; } else if (k === 0) { root = V().lerpVectors(W, H, u); psi = 1.22 - 1.10 * Math.pow(u, .85); len = .128 + .052 * Math.sin(Math.min(1, u * 1.15) * 1.9); wid = .0135; lift = .0004; } else if (k === 3) { root = V().lerpVectors(S, W, u); psi = 1.45; len = .056; wid = .0150; lift = .0032; } else { root = V().lerpVectors(W, H, u * 1.05 - .10); psi = 1.25 - .75 * u; len = .054 - .012 * u; wid = .0090; lift = .0026; }
        psi *= .55 + .45 * open; const D = V().copy(A).multiplyScalar(Math.cos(psi)).addScaledVector(B, Math.sin(psi)), Y = V().copy(A).multiplyScalar(Math.sin(psi)).addScaledVector(B, -Math.cos(psi)); root.addScaledVector(N, lift + (k === 0 ? u : 1 - u) * .0035); if (k > 1) root.addScaledVector(B, -.008);
        const x = D.multiplyScalar(len), y = Y.multiplyScalar(wid), z = V().copy(N).multiplyScalar(len); this.M.makeBasis(x, y, z).setPosition(root); a.m.setMatrixAt(i, this.M);
      }); a.m.instanceMatrix.needsUpdate = true;
    }
  }
}
