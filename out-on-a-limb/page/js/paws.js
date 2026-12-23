// The squirrel's own forelimbs: three bones each, planted on the bark or leaves the body is running over, covered in combed fur.
import * as THREE from 'three';
import { LIGHT, HASH } from './glsl.js';

const BONES = /* glsl */`
uniform mat4 uB[3]; uniform vec2 uPose; uniform float uSide;
mat4 bones(vec3 w){ return uB[0]*w.x + uB[1]*w.y + uB[2]*w.z; }
`;
const SKIN_VS = /* glsl */`
${BONES}
attribute vec3 aD, aG;
#ifndef CLAW
attribute vec3 aW;
#endif
varying vec3 vP, vN, vR;
void main(){
  vec3 p = position + aD*uPose.x + aG*uPose.y, n = normal; p.y *= uSide; n.y *= uSide;
  #ifdef CLAW
  vec3 w = vec3(0., 1., 0.);
  #else
  vec3 w = aW/max(aW.x + aW.y + aW.z, 1e-4);
  #endif
  mat4 B = bones(w); vP = (B*vec4(p, 1.)).xyz; vN = normalize(mat3(B)*n); vR = position; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}`;
const SKIN_FS = /* glsl */`
varying vec3 vP, vN, vR;
${LIGHT}
${HASH}
void main(){
  vec3 N = normalize(vN)*(gl_FrontFacing ? 1. : -1.), n0 = normalize(vN);
  #ifdef CLAW
  vec3 alb = mix(vec3(.020,.013,.010), vec3(.11,.075,.05), smoothstep(.016, .026, vR.x)); float g = 2.4;
  #else
  float under = smoothstep(.1, -.6, n0.z); vec3 alb = mix(vec3(.050,.024,.013), vec3(.20,.095,.070), under)*(.75 + .5*vnoise(vR.xy*2600.)); float g = .5;
  #endif
  gl_FragColor = vec4(lit(vP, N, alb, vec3(0.), .55, g, canopyShadow(vP, .02)*nearShadow(vP + uSun*.004)), 1.);
}`;
const FUR_VS = /* glsl */`
${BONES}
uniform float uPx; uniform vec3 uEye;
attribute vec3 a0, a1, a2, a3, aD, aG, aW, aN, aC; varying vec3 vP, vN, vT, vC; varying float vS;
void main(){
  float s = position.x; vec3 p = s < .5 ? a0 : s < 1.5 ? a1 : s < 2.5 ? a2 : a3, t = s < .5 ? a1 - a0 : s < 1.5 ? a2 - a0 : s < 2.5 ? a3 - a1 : a3 - a2;
  p += aD*uPose.x + aG*uPose.y; vec3 n = aN; p.y *= uSide; t.y *= uSide; n.y *= uSide; mat4 B = bones(aW/max(aW.x + aW.y + aW.z, 1e-4));
  vP = (B*vec4(p, 1.)).xyz; vT = normalize(mat3(B)*t); vN = normalize(mat3(B)*n); vec3 V = uEye - vP; float d = length(V); vec3 w = normalize(cross(vT, V));
  vP += w*position.y*max(.00006, d*uPx)*(1. - s*s/10.5); vC = aC*aC*.5; vS = s/3.; gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.);
}`;
const FUR_FS = /* glsl */`
varying vec3 vP, vN, vT, vC; varying float vS;
${LIGHT}
void main(){
  vec3 T = normalize(vT), N = normalize(vN), V = normalize(uEye - vP); float tl = dot(T, uSun), sl = sqrt(max(1. - tl*tl, 0.)), wrap = clamp(dot(N, uSun)*.55 + .45, 0., 1.);
  float sun = canopyShadow(vP, .02)*nearShadow(vP + uSun*.006), ao = mix(.30, 1., vS); vec3 H = normalize(uSun + V); float th = dot(T, H), sh = pow(max(1. - th*th, 0.), 40.)*wrap;
  float back = pow(max(dot(-V, uSun), 0.), 3.)*(1. - abs(dot(N, V)));
  lightAt = vP; vec3 k = pow(vC, vec3(.80))*vec3(1.22, 1.30, 1.12); vec3 c = k*(uSunCol*sun*sl*wrap*1.05 + ambient(N, ao)*2.3) + uSunCol*sun*(sh*.045*vec3(1.,.85,.7) + back*k*3.6);
  gl_FragColor = vec4(c, 1.);
}`;

const V = () => new THREE.Vector3();
function basis(x, y) { const X = x.clone().normalize(), Y = y.clone().addScaledVector(X, -y.dot(X)).normalize(), Zz = X.clone().cross(Y); return new THREE.Matrix4().makeBasis(X, Y, Zz); }

export class Paws {
  constructor(D, U, scene, world, calm) {
    this.w = world; this.U = U; this.calm = calm; const J = D.pawjoints, w0 = V().fromArray(J, 0), el = V().fromArray(J, 3), sh = V().fromArray(J, 6), yy = new THREE.Vector3(0, 1, 0);
    this.rest = { w0, el, sh, F: basis(w0.clone().sub(el), yy).invert(), H: basis(new THREE.Vector3(1, 0, 0), yy).invert(), Up: basis(el.clone().sub(sh), yy).invert(), fore: el.distanceTo(w0), upper: sh.distanceTo(el) };
    let low = 0; for (let i = 0; i < D['paw.v'].length; i += 3) if (D['paw.w'][i + 1] > .8) low = Math.min(low, D['paw.v'][i + 2]); this.low = -low;
    const mesh = (p, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(D[p + '.v'], 3)); g.setAttribute('normal', new THREE.BufferAttribute(D[p + '.n'], 3)); g.setAttribute('aD', new THREE.BufferAttribute(D[p + '.d'], 3)); g.setAttribute('aG', new THREE.BufferAttribute(D[p + '.g'], 3)); if (extra) g.setAttribute('aW', new THREE.BufferAttribute(D[p + '.w'], 3)); g.setIndex(new THREE.BufferAttribute(D[p + '.f'], 1)); return g; };
    const skin = mesh('paw', true), claw = mesh('claw', false), fur = new THREE.InstancedBufferGeometry();
    fur.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0, 2, -1, 0, 2, 1, 0, 3, -1, 0, 3, 1, 0], 3)); fur.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5, 5, 6, 7]);
    const pts = new THREE.InstancedInterleavedBuffer(D['fur.p'], 12); for (let i = 0; i < 4; i++) fur.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(pts, 3, i * 3));
    for (const [a, n] of [['aD', 'd'], ['aG', 'g'], ['aW', 'w'], ['aN', 'n'], ['aC', 'c']]) fur.setAttribute(a, new THREE.InstancedBufferAttribute(D['fur.' + n], 3)); fur.instanceCount = D['fur.d'].length / 3;
    this.px = { value: .0005 };
    this.parts = []; this.arms = [1, -1].map((side) => {
      const uB = { value: [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()] }, uPose = { value: new THREE.Vector2() }, u = { ...U, uB, uPose, uSide: { value: side }, uPx: this.px }, defs = { SELF: 1, INSIDE: 1 };
      for (const [g, v, f, d] of [[skin, SKIN_VS, SKIN_FS, {}], [claw, SKIN_VS, SKIN_FS, { CLAW: 1 }], [fur, FUR_VS, FUR_FS, {}]]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, defines: { ...defs, ...d }, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); this.parts.push(m); }
      return { side, uB, uPose, planted: true, pos: V(), n: new THREE.Vector3(0, 0, 1), from: V(), t: 0, dur: .1, last: 0, fresh: true, d: 0, g: 0, dir: new THREE.Vector3(1, 0, 0) };
    });
  }
  hide() { for (const m of this.parts) m.visible = false; for (const v of this.U.uPaw.value) v.set(0, 0, -99, 0); }
  fresh() { for (const a of this.arms) a.fresh = true; }
  surface(p, up) { const h = this.w.query(p, .02); const d = Math.max(-.05, Math.min(.05, h.d)); p.addScaledVector(h.n, -d); return h.n.dot(up) > .15 ? h.n : up; }
  touch(events, a, s) { events.push({ type: 'step', kind: s.kind, side: a.side, speed: s.speed }); }

  update(dt, s, look) {
    for (const m of this.parts) m.visible = true;
    const { eye, rf: f, view: up, c } = s, right = V().crossVectors(f, up).normalize(), run = Math.min(1, Math.max(0, (s.speed - .7) / 1.2)), L = s.strideLen(), phase = s.stride / L, moving = s.speed > .12 && s.grounded;
    const base = V().copy(eye).addScaledVector(up, -.064), ahead = .066 + .016 * run, wide = .0165 - .002 * run;
    this.arms.forEach((a, i) => {
      const home = V().copy(base).addScaledVector(f, ahead).addScaledVector(right, a.side * wide), ph = ((phase + (i ? .5 - .36 * run : 0)) % 1 + 1) % 1, duty = .62 - .30 * run;
      if (a.fresh) { a.pos.copy(home); a.n.copy(this.surface(a.pos, up)); a.fresh = false; }
      if (!s.grounded) { a.planted = false; a.air = true; a.t = 0; const reach = Math.min(1, s.air / .22), t = V().copy(eye).addScaledVector(f, .045 + .048 * reach).addScaledVector(up, -.052 + .020 * reach).addScaledVector(right, a.side * (.017 + .005 * reach)); a.pos.lerp(t, 1 - Math.exp(-dt * 22)); if (a.pos.distanceTo(eye) > .14) a.pos.copy(t); a.n.lerp(V().copy(up).addScaledVector(f, -.30 * reach), 1 - Math.exp(-dt * 14)).normalize(); a.dT = .9; a.gT = 0; }
      else if (a.planted && !a.air) {
        a.dT = 0; a.gT = 0; const off = V().subVectors(a.pos, home), start = moving ? ph >= duty && a.last < duty : off.length() > .016 && this.arms[1 - i].planted;
        if (start || off.length() > .15) { a.planted = false; a.t = 0; a.from.subVectors(a.pos, base); a.dur = moving ? Math.max(.05, (1 - duty) * L / s.speed) : .13; }
      }
      if (s.grounded && (!a.planted || a.air)) {
        if (a.air) { a.air = false; a.planted = false; a.t = .55; a.from.subVectors(a.pos, base); a.dur = .09; }
        a.t = Math.min(1, a.t + dt / a.dur); const q = a.t * a.t * (3 - 2 * a.t), goal = V().copy(home).addScaledVector(s.v, moving ? .012 : 0), n = this.surface(goal, up).clone(), lift = Math.sin(Math.PI * Math.pow(a.t, .8)) * (moving ? .020 : .010);
        const rel = V().copy(a.from).addScaledVector(f, Math.max(0, -.02 - a.from.dot(f)) * (1 - 0)); a.pos.copy(base).add(rel.lerp(V().subVectors(goal, base), q)).addScaledVector(up, lift); a.n.lerp(n, .3 + .7 * q).normalize(); a.dT = Math.max(0, a.t * 1.6 - .7); a.gT = Math.sin(Math.PI * Math.min(1, a.t * 1.3)) * .9;
        if (a.t >= 1) { a.planted = true; a.pos.copy(goal); a.n.copy(n); this.touch(s.events, a, s); }
      }
      a.last = ph; const k = 1 - Math.exp(-dt * 30); a.d += ((a.dT || 0) - a.d) * k; a.g += ((a.gT || 0) - a.g) * k; a.uPose.value.set(a.d, a.g * (1 - a.d)); a.dir.lerp(f, 1 - Math.exp(-dt * 16)).normalize(); this.solve(a, eye, f, up, right);
      this.U.uPaw.value[i].set(a.pos.x + f.x * .008, a.pos.y + f.y * .008, a.pos.z + f.z * .008, a.planted ? 1 : .35);
    });
  }
  solve(a, eye, f, up, right) {
    const R = this.rest, wrist = V().copy(a.pos).addScaledVector(a.n, this.low), S = V().copy(eye).addScaledVector(f, .000).addScaledVector(up, -.050).addScaledVector(right, a.side * .017);
    const x = V().copy(a.dir).addScaledVector(right, a.side * .16).addScaledVector(a.n, -a.dir.dot(a.n)).normalize(), left = V().crossVectors(a.n, x);
    const G = this.grip; let palm = a.n; if (G && G.k > 0) {
      // both hands on the acorn, fingers up along its sides, as in the film
      const o = V().copy(G.R).multiplyScalar(a.side), i = a.side > 0 ? 0 : 1, op = G.open[i], w = G.wag[i], hx = V().copy(G.F).multiplyScalar(.86 - .26 * G.li).addScaledVector(G.Up, -.42 + 1.06 * G.li).addScaledVector(o, -.10 - .06 * G.li).normalize(), hz = V().copy(o).multiplyScalar(.78 + .15 * G.li).addScaledVector(G.Up, .60 - .48 * G.li).addScaledVector(G.F, .10 - .40 * G.li).normalize();
      wrist.lerp(V().copy(G.at).addScaledVector(o, .0137 + .0085 * op).addScaledVector(hx, -.0085 + .004 * w).addScaledVector(hz, .0018), G.k); x.lerp(hx, G.k).normalize(); palm = V().copy(a.n).lerp(hz, G.k); palm.addScaledVector(x, -palm.dot(x)).normalize(); left.crossVectors(palm, x); const d = a.uPose.value; d.set(d.x * (1 - G.k) + .75 * op * G.k, d.y * (1 - G.k) + .92 * (1 - op) * G.k);
    }
    const D = V().subVectors(wrist, S); let l = D.length(); const k = Math.max(1, l / ((R.fore + R.upper) * .985)), A = R.upper * k, B = R.fore * k; l = Math.max(l, Math.abs(A - B) + .002); D.normalize();
    const cosA = (A * A + l * l - B * B) / (2 * A * l), h = A * Math.sqrt(Math.max(0, 1 - cosA * cosA)), pole = V().copy(right).multiplyScalar(a.side * .35).addScaledVector(up, -.80).addScaledVector(f, -.35); pole.addScaledVector(D, -pole.dot(D)).normalize(); const E = V().copy(S).addScaledVector(D, A * cosA).addScaledVector(pole, h);
    const put = (m, at, B4, inv, pivot) => m.copy(B4).multiply(inv).multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z)).premultiply(new THREE.Matrix4().makeTranslation(at.x, at.y, at.z));
    const [F, H, U] = a.uB.value; put(F, E, basis(V().subVectors(wrist, E), left), R.F, R.el); put(H, wrist, basis(x, left), R.H, R.w0); put(U, S, basis(V().subVectors(E, S), left), R.Up, R.sh);
  }
}
