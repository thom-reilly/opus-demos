// What each of the three looks for: acorns for the squirrel, bird feeders for the jay, penny buns for the walker. And one banknote that somebody dropped.
import * as THREE from 'three';
import { HASH, LIGHT } from './glsl.js';
import { Segments, groundZ, landAxis, limbAxis } from './world.js';

const M4 = () => new THREE.Matrix4(), NONE = M4().makeScale(0, 0, 0), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Feeders: x, y, z of the tray and which way the ridge runs. Each hangs from the branch above it, a little lower if there is no room for its wire.
const FEEDERS = [[7.95, .06, 5.71, .5], [-1.73, -4.82, 6.35, 1.9], [4.82, 5.93, 2.63, .2], [10.21, .64, 11.05, 2.6], [.48, -.66, 9.23, 1.2], [6.33, -5.92, 2.83, .9], [-2.82, 4.76, 4.81, 2.2], [.3, 8.02, 3.7, .1], [3.24, -10.95, 5.86, 1.5], [5.46, 5.88, 7.69, 2.9], [12.17, -5.6, 3.06, .7]];
// Penny buns: x, y and size. The first three stand by the fallen log, where the film put them.
const BUNS = [[2.15, -1.95, 1.45], [.15, -5.05, 1.3], [-2.15, 5.0, 1.55], [9.35, .75, 1.25], [3.75, -10.75, 1.5], [-2.2, 10.2, 1.2], [-6.9, .75, 1.4], [5.55, 7.1, 1.35]];
// Where the banknote may lie. A new run moves it on to the next place.
const NOTES = [[-3.85, -3.15, 2.2], [13.1, 5.6, .6], [-5.0, 8.1, 1.2], [6.9, -11.9, 3.6]];

export const BAR = .195, RIM = .034, NUTS = 18, BITES = 3;

// --- geometry: boxes with softened edges, rods, a little roof
class Mesh {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  add(p, n, u, v, c) { this.p.push(...p); this.n.push(...n); this.uv.push(u, v); this.c.push(c); return this.p.length / 3 - 1; }
  box(at, h, part, tilt = 0, b = .0022) {
    const long = h[0] >= h[1] && h[0] >= h[2] ? 0 : h[1] >= h[2] ? 1 : 2, ids = {}, cs = Math.cos(tilt), sn = Math.sin(tilt), out = (q) => [q[0], q[1] * cs - q[2] * sn, q[1] * sn + q[2] * cs], seed = this.p.length * .37;
    for (let k = 0; k < 8; k++) for (let a = 0; a < 3; a++) { const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1], q = s.map((v, i) => v * (h[i] - (i === a ? 0 : b))), n = [0, 0, 0]; n[a] = s[a]; const o = out(q), across = a === long ? (long + 1) % 3 : 3 - a - long; ids[k * 3 + a] = this.add([o[0] + at[0], o[1] + at[1], o[2] + at[2]], out(n), q[long] + seed, q[across] + seed * .13 + a * .31, part); }
    const I = this.i, bit = [1, 2, 4], quad = (a, b2, c, d) => I.push(a, b2, c, b2, d, c);
    for (let a = 0; a < 3; a++) { const u = bit[(a + 1) % 3], w = bit[(a + 2) % 3]; for (const s of [0, bit[a]]) quad(ids[s * 3 + a], ids[(s | u) * 3 + a], ids[(s | w) * 3 + a], ids[(s | u | w) * 3 + a]); const c1 = (a + 1) % 3, c2 = (a + 2) % 3; for (const k of [0, u, w, u | w]) quad(ids[k * 3 + c1], ids[k * 3 + c2], ids[(k | bit[a]) * 3 + c1], ids[(k | bit[a]) * 3 + c2]); }
    for (let k = 0; k < 8; k++) I.push(ids[k * 3], ids[k * 3 + 1], ids[k * 3 + 2]); return this;
  }
  rod(a, b, r, part, sides = 10) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(), z = d.normalize(), x = Math.abs(z.z) < .9 ? V(0, 0, 1).cross(z).normalize() : V(1, 0, 0).cross(z).normalize(), y = z.clone().cross(x), base = this.p.length / 3; for (let e = 0; e < 2; e++) for (let k = 0; k <= sides; k++) { const t = k / sides * 6.2832, n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)); this.add((e ? B : A).clone().addScaledVector(n, r).toArray(), n.toArray(), e * L, k / sides * r * 6, part); } for (let k = 0; k < sides; k++) { const q = base + k, w = q + sides + 1; this.i.push(q, q + 1, w, q + 1, w + 1, w); } for (const e of [0, 1]) { const m = this.add((e ? B : A).toArray(), z.clone().multiplyScalar(e ? 1 : -1).toArray(), 0, 0, part); for (let k = 0; k < sides; k++) this.i.push(m, base + e * (sides + 1) + k, base + e * (sides + 1) + k + 1); } return this; }
  tri(a, b, c, part) { const n = V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize().toArray(), k = [a, b, c].map((q) => this.add(q, n, q[1], q[2], part)); this.i.push(...k); return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('c', new THREE.Float32BufferAttribute(this.c, 1)); g.setIndex(this.i); return g; }
}
function feederGeo() {
  const g = new Mesh(), H = .27, over = .19, pitch = .62, half = over / Math.cos(pitch);
  for (let k = 0; k < 4; k++) g.box([0, -.1125 + k * .075, .006], [.150, .0362, .006], 0);
  for (const s of [-1, 1]) { g.box([0, s * .152, .017], [.156, .006, .017], 0); g.box([s * .152, 0, .017], [.006, .146, .017], 0); for (const q of [-1, 1]) g.box([s * .134, q * .134, .02 + H / 2], [.0085, .0085, H / 2], 1); }
  for (const s of [-1, 1]) { g.rod([-.17, s * BAR, RIM - .008], [.17, s * BAR, RIM - .008], .0085, 1); g.rod([s * BAR, -.17, RIM - .008], [s * BAR, .17, RIM - .008], .0085, 1); for (const q of [-1, 1]) { g.box([q * .11, s * .172, .012], [.007, .032, .005], 1); g.box([s * .172, q * .11, .012], [.032, .007, .005], 1); } }
  // plates under the roof, gables, then three lapped boards a side
  const top = .02 + H, rise = .15 * Math.tan(pitch); for (const s of [-1, 1]) { g.box([0, s * .134, top], [.150, .007, .010], 1); g.box([s * .134, 0, top], [.007, .134, .010], 1); g.tri([s * .142, -.15, top + .006], [s * .142, .15, top + .006], [s * .142, 0, top + .006 + rise], 2); g.tri([s * .136, -.15, top + .006], [s * .136, .15, top + .006], [s * .136, 0, top + .006 + rise], 2);
    for (let k = 0; k < 3; k++) { const m = half * (k + .5) / 3, up = .012 + (2 - k) * .0034; g.box([0, s * m * Math.cos(pitch), top + .010 + rise - m * Math.sin(pitch) + up], [.205 - k * .001, half / 6 + .008, .0045], 3, -s * (pitch - .05)); } }
  g.box([0, 0, top + rise + .030], [.207, .013, .0055], 3); g.rod([0, 0, top + rise + .03], [0, 0, top + rise + .062], .003, 4, 6); return { geo: g.geo(), top: top + rise + .06 };
}
function lathe(P, sides, part, bend = 0) { const g = new Mesh(), n = P.length; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dx, dr) || 1; for (let k = 0; k <= sides; k++) { const t = k / sides * 6.2832; g.add([P[i][0], Math.cos(t) * P[i][1] + bend * P[i][0] ** 2, Math.sin(t) * P[i][1]], [-dr / l, Math.cos(t) * dx / l, Math.sin(t) * dx / l], P[i][0], k / sides, part); } } for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k, b = a + sides + 1; g.i.push(a, b, a + 1, b, b + 1, a + 1); } return g.geo(); }

const WOOD_FS = /* glsl */`
varying vec3 vP, vN; varying float vC, vH; varying vec2 vUv;
#ifdef DEPTH
void main(){ gl_FragColor = vec4(1.); }
#else
${LIGHT} ${HASH}
float paper(vec2 q){ return vnoise(q)*.6 + vnoise(q*2.7)*.4; }
void main(){
  vec3 N = normalize(vN)*(gl_FrontFacing ? 1. : -1.), a, tr = vec3(0.); int part = int(vC + .5); float g = vnoise(vUv*vec2(22., 420.) + vH*40.)*.6 + vnoise(vUv*vec2(60., 1300.))*.4, k = paper(vUv*vec2(26., 60.) + vH*70.), ao = .85, gloss = .25;
  vec3 wood = mix(vec3(.105, .066, .036), vec3(.31, .215, .125), g); wood = mix(wood, vec3(.23, .215, .185)*(.6 + .7*g), .45*k);
  if (part == 3){
    vec3 paint = vH < .34 ? vec3(.055, .165, .215) : vH < .67 ? vec3(.30, .052, .030) : vec3(.42, .245, .040);
    a = mix(paint*(.72 + .5*g), wood, smoothstep(.60, .74, k + .18*g)); float up = smoothstep(.25, .8, N.z)*smoothstep(.48, .72, vnoise(vP.xy*31.)*.6 + vnoise(vP.xy*90.)*.4); a = mix(a, vec3(.050, .085, .012)*(.6 + .8*vnoise(vP.xy*420.)), up*.8); gloss = .5*(1. - up); if (N.z < 0.) a = wood*.8;
  } else if (part == 4){ a = vec3(.050, .042, .036)*(.7 + .6*k); gloss = .9; }
  else if (part == 5){ // seeds in a heap: black and striped ovals
    vec2 q = vUv*150.; float best = 9.; vec3 col = vec3(.02); for (int i = 0; i < 9; i++){ vec2 c = floor(q) + vec2(i%3 - 1, i/3 - 1), h = hash2(c), d = q - c - h; float t = h.x*6.28; d = mat2(cos(t), sin(t), -sin(t), cos(t))*d; float e = length(d*vec2(1., 2.1)); if (e < best){ best = e; col = mix(vec3(.022, .019, .018), h.y > .45 ? vec3(.38, .33, .26) : vec3(.05, .042, .036), step(.35, fract(d.y*3.2 + .2))); } }
    a = col*smoothstep(1.05, .35, best); ao = .35 + .6*smoothstep(1., .3, best); gloss = .7; }
  else { a = part == 0 ? wood*.82 : part == 2 ? wood*.95 : wood; }
  gl_FragColor = vec4(haze(lit(vP, N, a, tr, ao, gloss, sunAt(vP + N*.003)), vP), 1.);
}
#endif`;
const NUT_FS = /* glsl */`
varying vec3 vP, vN; varying float vC, vH; varying vec2 vUv;
#ifdef DEPTH
void main(){ gl_FragColor = vec4(1.); }
#else
${LIGHT} ${HASH}
void main(){
  vec3 N = normalize(vN)*(gl_FrontFacing ? 1. : -1.); vec2 q = vec2(vUv.x*420., vUv.y*11.); float r = abs(fract(q.y + .16*sin(q.x*1.3)) - .5)*2., s = abs(fract(q.x*.5 + .3*floor(q.y)) - .5)*2., net = max(smoothstep(.55, 1., r), .8*smoothstep(.62, 1., s)), n = vnoise(q*2.3 + vH*50.);
  vec3 a = mix(vec3(.34, .20, .085), vec3(.62, .42, .21), clamp(net*.75 + n*.4, 0., 1.))*(.85 + .3*vH); gl_FragColor = vec4(haze(lit(vP, N, a, a*.05, .55 + .4*net, .15, sunAt(vP + N*.002)), vP), 1.);
}
#endif`;
const NOTE_FS = /* glsl */`
uniform sampler2D uFace; varying vec3 vP, vN; varying float vC, vH; varying vec2 vUv;
#ifdef DEPTH
void main(){ gl_FragColor = vec4(1.); }
#else
${LIGHT} ${HASH}
void main(){ vec3 N = normalize(vN)*(gl_FrontFacing ? 1. : -1.), a = texture2D(uFace, vUv).rgb; float w = vnoise(vUv*vec2(60., 26.)); a *= .80 + .16*w; float crease = smoothstep(.010, .0, abs(vUv.x - .5)); a = mix(a, a*1.25, crease*.5); gl_FragColor = vec4(haze(lit(vP, N, a, a*.28, .95, .12, sunAt(vP + N*.003)), vP), 1.); }
#endif`;

// the bank of the forest: a hundred dollars, with a squirrel where the statesman would be
function noteFace() {
  const c = document.createElement('canvas'), W = c.width = 1024, H = c.height = 434, x = c.getContext('2d'), ink = '#2f4a38'; x.fillStyle = '#cdd6bd'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgb(47 74 56 / .16)'; x.lineWidth = 1.5;
  for (let k = 0; k < 34; k++) { x.beginPath(); for (let i = 0; i <= 120; i++) { const u = i / 120; x[i ? 'lineTo' : 'moveTo'](u * W, H / 2 + Math.sin(u * 19 + k * .37) * (30 + k * 5.2) * Math.sin(u * 3.1416)); } x.stroke(); }
  x.strokeStyle = ink; x.lineWidth = 9; x.strokeRect(22, 22, W - 44, H - 44); x.lineWidth = 3; x.strokeRect(36, 36, W - 72, H - 72); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [u, v] of [[118, 88], [W - 118, 88], [118, H - 88], [W - 118, H - 88]]) { x.beginPath(); x.ellipse(u, v, 74, 44, 0, 0, 7); x.fill(); x.fillStyle = '#dfe6cf'; x.font = '800 62px Georgia, serif'; x.fillText('100', u, v + 4); x.fillStyle = ink; }
  x.font = '700 34px Georgia, serif'; x.fillText('BANK OF THE FOREST', W / 2, 66); x.font = '700 30px Georgia, serif'; x.fillText('ONE HUNDRED DOLLARS', W / 2, H - 60); x.font = '800 96px Georgia, serif'; x.fillText('$', 288, H / 2 + 6); x.fillText('$', W - 288, H / 2 + 6);
  x.beginPath(); x.ellipse(W / 2, H / 2, 112, 128, 0, 0, 7); x.fillStyle = '#b4c0a2'; x.fill(); x.lineWidth = 6; x.stroke(); x.save(); x.clip(); x.translate(W / 2, H / 2 + 14); x.fillStyle = ink;
  x.beginPath(); x.moveTo(34, 92); x.bezierCurveTo(108, 84, 104, -6, 72, -48); x.bezierCurveTo(56, -78, 16, -74, 20, -44); x.bezierCurveTo(24, -28, 46, -30, 44, -2); x.bezierCurveTo(42, 24, 22, 40, 18, 66); x.fill();
  x.beginPath(); x.moveTo(34, 94); x.bezierCurveTo(42, 38, 18, 4, -16, -6); x.bezierCurveTo(-44, 0, -42, 40, -36, 60); x.bezierCurveTo(-34, 82, -48, 88, -50, 96); x.closePath(); x.fill(); x.beginPath(); x.ellipse(-30, -26, 33, 25, -.3, 0, 7); x.fill(); x.beginPath(); x.moveTo(-22, -44); x.lineTo(-10, -80); x.lineTo(2, -38); x.fill(); x.beginPath(); x.moveTo(-34, -42); x.lineTo(-30, -74); x.lineTo(-14, -42); x.fill(); x.fillStyle = '#dfe6cf'; x.beginPath(); x.arc(-38, -30, 5, 0, 7); x.fill(); x.beginPath(); x.ellipse(-52, 14, 12, 15, 0, 0, 7); x.fill(); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function noteGeo() { const g = new Mesh(), n = 28, m = 12, L = .156, W = .066, f = (u, v) => { const x = (u - .5) * L, y = (v - .5) * W; return [x, y, .010 * Math.sin(u * 5.2 + .4) + .30 * Math.abs(x) * (.10 + .16 * v) + .006 * Math.sin(v * 5 + u * 7)]; }; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m, p = f(u, v), a = f(u + .01, v), b = f(u, v + .01), N = V(a[0] - p[0], a[1] - p[1], a[2] - p[2]).cross(V(b[0] - p[0], b[1] - p[1], b[2] - p[2])).normalize(); g.add(p, N.toArray(), u, v, 0); if (i < n && j < m) { const k = i * (m + 1) + j, q = k + m + 1; g.i.push(k, q, k + 1, q, q + 1, k + 1); } } return g.geo(); }

export function things(D, U, B, world, noteAt = 0) {
  const { many, material, geo, fungus, SOLID_VS } = B, own = (fs, uniforms = {}) => material(U, SOLID_VS, fs, { uniforms, defines: { HAS_C: 1 } }), bank = (g, m, n) => { const o = many(g, m, Array.from({ length: n }, () => NONE), 'n'); return (i, M) => { for (const q of [o, ...o.userData.twins]) { q.setMatrixAt(i, M); q.instanceMatrix.needsUpdate = true; } }; };

  // --- the squirrel's acorns
  const g = (x, y) => [x, y, groundZ(x, y) + .014], l = limbAxis(2.95), n = landAxis(2.1), lg = V(...landAxis(1.9)).applyMatrix4(B.log), S = [[l[0], l[1], l[2] + .075], [n[0], n[1], n[2] + .062], g(2.78, 1.92), [lg.x, lg.y, lg.z + .055], g(1.15, -1.35), g(-2.1, 1.6), g(5.6, -2.4), g(7.9, 3.6), g(-1.2, -3.4), g(11.4, 1.5), g(3.2, 5.8)], nuts = B.acorns(S.length);
  const squirrel = { one: 'acorn', label: 'Acorns', all: 'All eleven are home.', spots: S, laid: S.map((p, i) => M4().makeRotationZ(i * 2.3).multiply(M4().makeRotationX(1.35 + .3 * Math.sin(i * 7))).setPosition(...p)), put: (i, M) => nuts.set(i, M), lay(found, busy) { S.forEach((p, i) => { if (i !== busy) nuts.set(i, found.has(i) ? B.hoard[[...found].indexOf(i) % B.hoard.length] : this.laid[i]); }); } };

  // --- the walker's penny buns
  const buns = []; for (const k in D.placed) if (k.startsWith('bcap')) { const m = M4().set(...D.placed[k][1]), p = V().setFromMatrixPosition(m); buns.push({ m, p: p.toArray(), s: m.getMaxScaleOnAxis() }); }
  BUNS.forEach(([x, y, s], i) => { const z = groundZ(x, y) + .064 * s, m = M4().makeRotationZ(i * 1.9).multiply(M4().makeRotationX(.13 * Math.sin(i * 5.1))).multiply(M4().makeRotationY(.13 * Math.cos(i * 3.7))).multiply(M4().makeScale(s, s, s)).setPosition(x, y, z); buns.push({ m, p: [x, y, z], s }); });
  const caps = bank(geo('bcap'), fungus.bcap, buns.length), stems = bank(geo('bstem'), fungus.bstem, buns.length), bun = (i, M) => { caps(i, M); stems(i, M); };
  const human = { one: 'mushroom', label: 'Mushrooms', all: 'All eleven are in the basket.', spots: buns.map((b) => b.p), sizes: buns.map((b) => b.s), laid: buns.map((b) => b.m), put: bun, lay(found, busy) { buns.forEach((b, i) => { if (i !== busy) bun(i, found.has(i) ? NONE : b.m); }); } };

  // --- the jay's feeders
  const F = feederGeo(), wood = own(WOOD_FS), N = FEEDERS.length, house = bank(F.geo, wood, N), wire = bank(new Mesh().rod([0, 0, 0], [0, 0, 1], .0034, 4, 6).geo(), wood, N), ring = new THREE.TorusGeometry(1, .06, 6, 24); ring.setAttribute('c', new THREE.Float32BufferAttribute(new Float32Array(ring.attributes.position.count).fill(4), 1)); const loop = bank(ring, wood, N);
  const heapGeo = lathe(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [.040 * Math.max(0, Math.cos(t * 1.5708)) ** 1.4 * (1 - .15 * t), .002 + .112 * Math.sin(t * 1.5708)]; }), 36, 5); { const p = heapGeo.attributes.position, q = heapGeo.attributes.normal, u = heapGeo.attributes.uv; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, y, z, x * (1 + .16 * Math.sin(y * 60 + z * 47))); q.setXYZ(i, q.getY(i), q.getZ(i), Math.abs(q.getX(i)) + .02); u.setXY(i, y, z); } }
  const heap = bank(heapGeo, wood, N), shell = lathe(Array.from({ length: 19 }, (_, i) => { const t = i / 18, u = t * 2 - 1; return [u * .0175, Math.max(.0004, .0078 * Math.pow(1 - u ** 6, .5) * (1 - .24 * Math.exp(-(((u + .06) / .26) ** 2))) * (u > 0 ? .92 : 1))]; }), 14, 0, 4), nutM = own(NUT_FS), peanuts = bank(shell, nutM, N * NUTS), held = bank(shell, nutM, 1), at = V(), feeders = new Segments();
  const rnd = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  const jay = { one: 'feeder', label: 'Feeders', all: 'All eleven are empty.', spots: [], laid: [], house: [], nut: [], put: (i, M) => held(0, M) };
  FEEDERS.forEach(([x, y, z0, a], i) => {
    // up to the branch it hangs from, then down again by the length of its wire
    let up = z0 + .2, r = .03, ax = V(1, 0, 0); for (let k = 0; k < 80; k++) { const h = world.query(at.set(x, y, up), .001); if (h.d < .008) { r = h.r; ax.copy(h.ax); up += r; break; } up += Math.max(.008, Math.min(h.d, .05)); } const z = Math.min(z0, up - r - F.top - .15), top = z + F.top, T = M4().makeRotationZ(a).setPosition(x, y, z);
    house(i, T); wire(i, M4().makeScale(1, 1, up - r - top).setPosition(x, y, top)); { const zz = ax.lengthSq() > .1 ? ax : V(1, 0, 0), X = V(0, 0, 1).cross(zz).normalize(), Y = zz.clone().cross(X); loop(i, M4().makeBasis(X.multiplyScalar(r * 1.04), Y.multiplyScalar(r * 1.04), zz.clone().multiplyScalar(r * 1.04)).setPosition(x, y, up)); }
    const to = (u, v, w) => V(u, v, w).applyMatrix4(T), bar = (p, q, rr, f0, f1) => feeders.add(p.x, p.y, p.z, rr, q.x, q.y, q.z, rr, f0 | f1); feeders.own = -(10 + i);
    for (const s of [-1, 1]) { bar(to(-.16, s * BAR, RIM - .008), to(.16, s * BAR, RIM - .008), .0105, 0, 0); bar(to(s * BAR, -.16, RIM - .008), to(s * BAR, .16, RIM - .008), .0105, 0, 0); bar(to(-.15, s * .10, .40), to(.15, s * .10, .40), .06, 0, 0); bar(to(-.10, s * .05, .0), to(.10, s * .05, .0), .05, 0, 0); } bar(to(-.17, 0, .455), to(.17, 0, .455), .05, 0, 0); bar(to(-.05, 0, .2), to(.05, 0, .2), .12, 0, 0);
    jay.house.push({ at: V(x, y, z), a, T, inv: T.clone().invert() }); jay.spots.push([x, y, z + .06]); jay.laid.push(T);
    const list = []; for (let k = 0; k < NUTS; k++) { const t = k / NUTS, q = .092 * Math.sqrt(t) + .004, w = k * 2.4 + i, hz = .024 + .040 * Math.pow(Math.max(0, 1 - (q / .112) ** 2), .7); list.push(T.clone().multiply(M4().makeTranslation(q * Math.cos(w), q * Math.sin(w), hz)).multiply(M4().makeRotationZ(rnd(i * 31 + k) * 6.28)).multiply(M4().makeRotationY(.35 * (rnd(k * 7 + i) - .5)))); } jay.nut.push(list);
  });
  // how full a feeder is: whole at first, a third less for every bite
  jay.fill = (i, bites) => { const left = Math.round(NUTS * (1 - bites / BITES)); for (let k = 0; k < NUTS; k++) peanuts(i * NUTS + k, k < NUTS - left ? NONE : jay.nut[i][k]); heap(i, jay.house[i].T.clone().multiply((bites >= BITES ? M4().makeScale(.34, .30, .30) : M4().makeScale(1 - .12 * bites, 1 - .10 * bites, 1 - .2 * bites)).setPosition(0, 0, .012))); };
  jay.lay = (found, busy) => { FEEDERS.forEach((_, i) => { if (i !== busy) jay.fill(i, found.has(i) ? BITES : 0); }); if (busy < 0) held(0, NONE); }; jay.segs = feeders;

  // --- the banknote
  const note = bank(noteGeo(), own(NOTE_FS, { uFace: noteFace() }), 1), bill = { n: noteAt, got: false, spot: V(), M: M4(), put: (i, M) => note(0, M), lay() { const [x, y, a] = NOTES[this.n % NOTES.length], e = .05, z = groundZ(x, y); this.M.makeBasis(V(e, 0, groundZ(x + e, y) - z).normalize(), V(0, e, groundZ(x, y + e) - z).normalize(), V((z - groundZ(x + e, y)) / e, (z - groundZ(x, y + e)) / e, 1).normalize()).multiply(M4().makeRotationZ(a)).setPosition(x, y, z + .030); this.spot.set(x, y, z + .03); note(0, this.got ? NONE : this.M); } };
  return { squirrel, jay, human, bill };
}
