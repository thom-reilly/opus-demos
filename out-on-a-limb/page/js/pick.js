// Picking something up. The squirrel does what it does in the film: both paws reach, close on the nut, lift it to the face, turn it over in two quick grips, and into the cheek it goes. The jay takes peanuts from a feeder in its beak, three in a row; the walker has a woollen mitten.
import * as THREE from 'three';
import { LIGHT, HASH } from './glsl.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, D = Math.PI / 180, LAST = { squirrel: 1.75, jay: 3.0, human: 2.35 }, BITE = .95;
const VS = /* glsl */`varying vec3 vP, vN, vL; void main(){ vL = position; vP = (modelMatrix*vec4(position, 1.)).xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*vec4(vP, 1.); }`;
const BEAK_FS = /* glsl */`varying vec3 vP, vN, vL; ${LIGHT} ${HASH} void main(){ vec3 N = normalize(vN)*(gl_FrontFacing ? 1. : -1.); vec3 a = mix(vec3(.030, .028, .030), vec3(.012, .011, .012), smoothstep(.0, .03, vL.x))*(.85 + .3*vnoise(vL.xy*vec2(400., 2400.))); gl_FragColor = vec4(lit(vP, N, a, vec3(0.), .8, 1.1, canopyShadow(vP, .02)), 1.); }`;
const WOOL_FS = /* glsl */`varying vec3 vP, vN, vL; ${LIGHT} ${HASH}
// height of a knitted surface: columns of V-shaped stitches
float knit(vec2 q){ q *= vec2(190., 230.); float c = abs(fract(q.x) - .5), r = fract(q.y + c*1.15); return pow(max(sin(r*3.1416), 0.), .7)*(1. - smoothstep(.30, .5, c)*.75)*(1. - .55*smoothstep(.12, .0, c)); }
void main(){
  vec3 N = normalize(vN)*(gl_FrontFacing ? 1. : -1.), a, l = vL; float h, ao = .9; bool side = abs(l.y) > .030 && l.x > -.02;
  if (l.x > -.082){ vec2 q = vec2(side ? l.z : l.y, l.x); h = l.x < -.018 ? .5 + .5*sin((abs(l.y) + abs(l.z)*.8)*900.) : knit(q); a = mix(vec3(.23, .040, .018), vec3(.28, .058, .022), vnoise(l.xy*160.)); if (l.x < -.018) a *= .80; float band = smoothstep(.004, .0, abs(l.x - .012) - .006); a = mix(a, vec3(.55, .47, .34), band); a *= .45 + .75*h; ao = .55 + .45*h; }
  else { h = .5 + .25*sin(l.x*2600.) + .25*sin((l.y + l.z)*2600.); a = vec3(.060, .072, .040)*(.75 + .35*h)*(.8 + .4*vnoise(l.xy*40.)); }
  vec3 dx = dFdx(vP), dy = dFdy(vP), R1 = cross(dy, N), R2 = cross(N, dx); float det = dot(dx, R1), px = length(dx) + length(dy); vec3 g = sign(det)*(dFdx(h)*R1 + dFdy(h)*R2)*.0011; N = normalize(abs(det)*N - g*smoothstep(.0016, .0004, px));
  vec3 c = lit(vP, N, a, a*.10, ao, .0, canopyShadow(vP, .02)); float rim = pow(1. - max(dot(N, normalize(uEye - vP)), 0.), 3.); gl_FragColor = vec4(c + a*uSky*rim*.5, 1.);
}`;

function basis(x, z) { const X = x.clone().normalize(), Y = z.clone().cross(X).normalize(); return new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y)); }

// a closed surface from a distance function, one vertex per crossed cell
function skin(f, lo, hi, s) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), [a, b, c] = n, S = new Float32Array(a * b * c), at = (i, j, k) => (k * b + j) * a + i, P = (i, j, k) => [lo[0] + i * s, lo[1] + j * s, lo[2] + k * s];
  for (let k = 0; k < c; k++) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) S[at(i, j, k)] = f(...P(i, j, k));
  const id = new Int32Array(a * b * c).fill(-1), v = [], t = [];
  for (let k = 0; k + 1 < c; k++) for (let j = 0; j + 1 < b; j++) for (let i = 0; i + 1 < a; i++) {
    let m = 0, x = 0, y = 0, z = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, w = (e >> 1) & 1, p = [0, 0, 0], q = [0, 0, 0]; p[(ax + 1) % 3] = q[(ax + 1) % 3] = u; p[(ax + 2) % 3] = q[(ax + 2) % 3] = w; q[ax] = 1; const A = S[at(i + p[0], j + p[1], k + p[2])], B = S[at(i + q[0], j + q[1], k + q[2])]; if (A < 0 === B < 0) continue; const r = A / (A - B); m++; x += p[0] + (q[0] - p[0]) * r; y += p[1] + (q[1] - p[1]) * r; z += p[2] + (q[2] - p[2]) * r; }
    if (m) { id[at(i, j, k)] = v.length / 3; v.push(lo[0] + (i + x / m) * s, lo[1] + (j + y / m) * s, lo[2] + (k + z / m) * s); }
  }
  for (let k = 1; k + 1 < c; k++) for (let j = 1; j + 1 < b; j++) for (let i = 1; i + 1 < a; i++) { const A = S[at(i, j, k)] < 0; for (let ax = 0; ax < 3; ax++) { const o = [0, 0, 0], u = [0, 0, 0], w = [0, 0, 0]; o[ax] = 1; u[(ax + 1) % 3] = 1; w[(ax + 2) % 3] = 1; if (A === S[at(i + o[0], j + o[1], k + o[2])] < 0) continue; const q = [id[at(i, j, k)], id[at(i - u[0], j - u[1], k - u[2])], id[at(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])], id[at(i - w[0], j - w[1], k - w[2])]]; if (A) t.push(q[0], q[1], q[2], q[0], q[2], q[3]); else t.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
  const g = new THREE.BufferGeometry(), N = new Float32Array(v.length), e = s * .5; for (let i = 0; i < v.length; i += 3) { const [x, y, z] = [v[i], v[i + 1], v[i + 2]], d = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); d.toArray(N, i); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(t); return g;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const rod = (x, y, z, a, b, r0, r1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - r0 - (r1 - r0) * t; };
// a right hand in a mitten, palm towards +z, fingers along +x, thumb at -y, with the end of a coat sleeve
function mitten(x, y, z) {
  const bend = x > .055 ? 3.4 * (x - .055) ** 2 : 0, w = .037 - .010 * ss(.10, .165, x) - .004 * ss(.03, -.01, x), Z = z - bend, qx = Math.abs(x - .076) - .070, qy = Math.abs(y) - w + .016, qz = Math.abs(Z) - .004, o = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - .0155;
  let d = smin(o, rod(x, y, z, [.018, -.028, .002], [.050, -.054, .014], .0165, .0155), .016); d = smin(d, rod(x, y, z, [.050, -.054, .014], [.082, -.060, .030], .0155, .0125), .008); d = smin(d, rod(x, y * .92, z * 1.12, [-.010, 0, 0], [-.090, 0, -.003], .0315, .036), .010);
  d = Math.max(d, .021 - Math.hypot(x - .072, y, z - .037)); return Math.min(d, Math.max(rod(x, y, z, [-.078, 0, -.003], [-.80, 0, -.03], .043, .068), x + .080));
}

export class Pick {
  constructor(U, scene) {
    const mat = (fs, side) => new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: VS, fragmentShader: fs, side, defines: { SELF: 1 } }), add = (g, m) => { const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; scene.add(o); return o; };
    // half a beak, base at the origin, tip along +x: rounded above, flat inside
    const half = (len, w, h, hook) => { const p = [], f = [], L = 16, W = 10; for (let i = 0; i <= L; i++) { const t = i / L, k = Math.pow(1 - t, .62) * (1 - .1 * t) + .012; for (let j = 0; j <= W; j++) { const a = j / W * Math.PI; p.push(t * len, Math.cos(a) * w * k, Math.sin(a) * h * k - hook * t * t * t); } } for (let i = 0; i < L; i++) { for (let j = 0; j < W; j++) { const a = i * (W + 1) + j, b = a + W + 1; f.push(a, b, a + 1, b, b + 1, a + 1); } const a = i * (W + 1), b = a + W, c = a + W + 1, d = c + W; f.push(a, b, c, c, b, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(f); g.computeVertexNormals(); return g; };
    const bm = mat(BEAK_FS, THREE.DoubleSide); this.upper = add(half(.036, .0072, .0088, .0022), bm); this.lower = add(half(.033, .0066, -.0056, 0), bm); this.wool = mat(WOOL_FS, THREE.DoubleSide); this.add = add; this.i = -1; this.t = 0; this.rest = new THREE.Matrix4(); this.a = V(); this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.q0 = new THREE.Quaternion(); this.one = V(1, 1, 1);
  }
  ready(who) { if (who === 'human' && !this.hand) this.hand = this.add(skin(mitten, [-.80, -.085, -.10], [.175, .07, .08], .0042), this.wool); }
  get busy() { return this.i >= 0; }
  start(i, who, rest, put, o = {}) { this.ready(who); this.put = put; this.what = o.what || 'acorn'; this.size = o.size || 1; this.nut = o.nut; this.bites = 0; this.i = i; this.who = who; this.t = 0; this.bite = -1; this.rest.copy(rest); rest.decompose(this.a, this.q0, V()); this.gripped = false; this.grab = V(); }
  stop() { this.i = -1; this.bite = -1; this.upper.visible = this.lower.visible = false; if (this.hand) this.hand.visible = false; }
  hurry() { if (this.busy && this.who === 'squirrel' && this.t < 1.28) this.t = 1.28; }
  // returns true once the acorn is out of sight
  update(real, camera, player, paws, onGrip, onBite) {
    paws.grip = null; if (!this.busy) return false; this.t += real; const t = this.t, e = camera.position, F = V(0, 0, -1).applyQuaternion(camera.quaternion), Up = V(0, 1, 0).applyQuaternion(camera.quaternion), R = V(1, 0, 0).applyQuaternion(camera.quaternion), P = V(), rel = (f, u, r = 0) => V().copy(e).addScaledVector(F, f).addScaledVector(Up, u).addScaledVector(R, r);
    const world = basis(F, Up), turned = (r1, tip, r2) => this.q.setFromRotationMatrix(this.M.copy(world).multiply(new THREE.Matrix4().makeRotationZ(r1)).multiply(new THREE.Matrix4().makeRotationY(tip)).multiply(new THREE.Matrix4().makeRotationZ(r2))); let grip = 0;
    if (this.who === 'squirrel') {
      const li = ss(.30, .78, t), mo = ss(1.34, 1.58, t); P.copy(this.a).lerp(rel(.0635, -.0065), li).addScaledVector(Up, .010 * Math.sin(Math.PI * li)).lerp(rel(.010, -.060), mo);
      turned((-30 + 42 * ss(.72, .90, t) + 36 * ss(.98, 1.16, t)) * D, (38 - 32 * ss(.72, .90, t) - 27 * ss(.98, 1.16, t)) * D, (70 * ss(.72, .90, t) + 80 * ss(.98, 1.16, t)) * D); this.q.slerp(this.q0, 1 - li); grip = .28;
      const bump = (c) => Math.exp(-(((t - c) / .055) ** 2)), k = ss(0, .20, t) * (1 - ss(1.55, 1.75, t)); paws.grip = { k, at: P, F, Up, R, li, open: [Math.min(1, 1 - ss(.18, .29, t) + .55 * (bump(.76) + bump(1.04))), Math.min(1, 1 - ss(.18, .29, t) + .55 * (bump(.86) + bump(1.13)))], wag: [bump(.76) + bump(1.04), bump(.86) + bump(1.13)] };
    } else if (this.who === 'jay') {
      // three pecks: down to the seeds, a peanut in the tip of the beak, head up, gone
      const n = Math.min(2, Math.floor(this.t / BITE)), t = this.t - n * BITE; if (n !== this.bite) { this.bite = n; this.gripped = false; this.nut(n, this.rest); this.a.setFromMatrixPosition(this.rest); this.q0.setFromRotationMatrix(this.rest); }
      const inn = ss(0, .16, this.t) * (1 - ss(2.72, 2.95, this.t)), got = ss(.26, .34, t), back = ss(.62, .84, t), gape = (ss(.06, .20, t) * (1 - ss(.30, .36, t)) + .8 * ss(.56, .66, t) * (1 - ss(.80, .90, t))) * 15 * D + (t > .32 && t < .84 ? 7.5 * D : 0), base = rel(.013 + .007 * inn, -.060 + .030 * inn - .004 * back), dir = V().copy(F).addScaledVector(Up, .42 + .30 * Math.sin(Math.PI * back)).normalize(); player.peck = player.grounded ? ss(.02, .26, t) * (1 - ss(.36, .60, t)) : player.peck * Math.exp(-real * 12);
      P.copy(base).addScaledVector(dir, .036 - .040 * back).addScaledVector(Up, -.0005); if (got < 1) P.lerpVectors(this.a, P.clone(), got); turned(88 * D, 0, 0); this.q.slerp(this.q0, 1 - got); grip = .30;
      if (t > .30 && this.bites === n) { this.bites++; onBite(this.bites); } if (!player.grounded && back >= 1) this.t = 9;
      const Z = V().copy(Up).addScaledVector(dir, -Up.dot(dir) / dir.lengthSq()).normalize(); for (const [m, s] of [[this.upper, 1], [this.lower, -.8]]) { m.visible = true; const x = dir.clone().normalize().applyAxisAngle(R, gape * s); m.matrix.copy(basis(x, Z.clone().applyAxisAngle(R, gape * s))).setPosition(base); m.matrixWorldNeedsUpdate = true; }
    } else {
      const bun = this.what === 'mushroom', bill = this.what === 'bill', down = ss(.05, .62, t), li = ss(.72, 1.30, t), away = ss(1.95, 2.30, t), show = bun ? rel(.37, -.070, .01) : bill ? rel(.27, -.035, 0) : rel(.34, -.075, .035), off = rel(.10, -.42, .26); P.copy(this.a).lerp(show, li).lerp(rel(.12, -.46, .20), away); grip = .68;
      // palm down over the acorn, then turned up on the way to the eyes
      const x0 = V(F.x, F.y, 0).normalize().multiplyScalar(.75).addScaledVector(R, -.25).add(V(0, 0, -.62)), z0 = V(F.x, F.y, 0).normalize().multiplyScalar(-.5).add(V(0, 0, -.8)), x1 = V().copy(F).multiplyScalar(.70).addScaledVector(R, -.52).addScaledVector(Up, .30), z1 = V().copy(Up).multiplyScalar(.86).addScaledVector(F, -.52), x = x0.lerp(x1, li).normalize(), z = z0.lerp(z1, li).normalize(); if (z.lengthSq() < .01) z.copy(Up);
      const M = this.hand.matrix.copy(basis(x, z)), k = this.size; let seat = V(.072, 0, .0285);
      if (bun) { // stem in the palm, cap over the fingers, rolled a little on the way up
        const top = seat.clone().set(.060, 0, .020 + .036 * k); seat = top.lerp(V(.075 + .020 * k, .004, .022 + .026 * k), li); const lie = this.M.copy(M).multiply(new THREE.Matrix4().makeRotationZ(.10)).multiply(new THREE.Matrix4().makeRotationY((82 - 14 * ss(1.3, 1.9, t)) * D)).multiply(new THREE.Matrix4().makeRotationZ(.6 * ss(1.1, 1.9, t))); this.q.setFromRotationMatrix(lie); this.q.slerp(this.q0, 1 - li);
      } else if (bill) { seat = V(.078, 0, .024).lerp(V(.108, .012, .056), li); this.q.setFromRotationMatrix(this.M.copy(basis(R, V().copy(F).negate().addScaledVector(Up, .35))).multiply(new THREE.Matrix4().makeRotationZ(-.10))); this.q.slerp(this.q0, 1 - li); }
      else { turned(60 * D + .5 * ss(1.3, 1.9, t), 75 * D, .8); this.q.slerp(this.q0, 1 - li); }
      const at = off.lerp(P, down).sub(seat.applyMatrix4(M)); M.setPosition(at); this.hand.visible = t > .05 && t < 2.3; this.hand.matrixWorldNeedsUpdate = true;
    }
    if (t >= grip && !this.gripped) { this.gripped = true; onGrip(); }
    this.put(this.i, this.M.compose(P, this.q, this.one.setScalar(this.size))); if (this.t < LAST[this.who]) return false; this.stop(); player.peck = 0; return true;
  }
}
