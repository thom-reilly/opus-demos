// The forest as a distance field: how far is a point from the nearest thing a squirrel can stand on, and which way does that surface face?
import * as THREE from 'three';

export function groundZ(x, y) {
  const d = Math.hypot(x, y), c = (v) => Math.min(1, Math.max(0, v));
  let z = .034 * Math.sin(x * 1.7 + .8) * Math.cos(y * 1.3 - .4) + .022 * Math.sin(x * 3.1 - y * 2.3 + 1.1) + .011 * Math.sin(x * 6.3 + y * 5.1);
  z = z * c(d / 1.2) + .075 * Math.exp(-Math.max(d - .38, 0) / .34);
  const far = c((d - 6) / 20), h = c((d - 45) / 130);
  return z + far * (.55 * Math.sin(x * .13 + 1) * Math.cos(y * .11) + .35 * Math.sin(x * .05 - y * .07)) + 15 * h * h * (3 - 2 * h) * (1 + .35 * Math.sin(Math.atan2(y, x) * 3 + 1));
}
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const axisX = (z) => .030 * Math.sin(z * .55 + .4) - .030 * Math.sin(.55 * 6.56 + .4), axisY = (z) => .035 * Math.sin(z * .42 + 2) - .035 * Math.sin(.42 * 6.56 + 2);
export const limbAxis = (s) => [s, .10 * Math.sin(s * 1.15 + .2) * ss(.2, 1.6, s) + .02 * Math.sin(s * 3.7), 6.395 + .070 * s + .055 * Math.sin(s * 1.55 - .6) * ss(.2, 1.4, s) + .012 * Math.sin(s * 5.1)];
const limbR = (s) => { let r = .084 * Math.pow(Math.max(1 - s / 5.35, 0), .72) + .030 * Math.exp(-(((s - .24) / .10) ** 2)); for (const [k, a] of [[1.15, .010], [2.05, .008], [2.95, .009], [3.75, .006]]) r += a * Math.exp(-(((s - k) / .05) ** 2)); return Math.max(r, .007); };
export const landAxis = (s) => [6.55 + s, -.10 + .16 * Math.sin(s * .9 + .3) + .015 * Math.sin(s * 4.3), 6.02 + .10 * s + .03 * Math.sin(s * 2.2)];
const landR = (s) => .012 + .05 * Math.pow(Math.max(s, 0) / 3.4, .7);

const CELL = .4;
export class Segments {                                    // capsules with a hash grid, in their own local frame
  constructor() { this.own = 0; this.a = []; this.grid = new Map(); }
  key(i, j, k) { return ((i + 512) * 1048576) + ((j + 512) * 1024) + (k + 512); }
  add(x0, y0, z0, r0, x1, y1, z1, r1, flags = 0) {
    const n = this.a.length; this.a.push([x0, y0, z0, r0, x1 - x0, y1 - y0, z1 - z0, r1 - r0, 1 / Math.max((x1 - x0) ** 2 + (y1 - y0) ** 2 + (z1 - z0) ** 2, 1e-12), flags, this.own]);
    const m = Math.max(r0, r1) + .20, f = (v) => Math.floor(v / CELL);
    for (let i = f(Math.min(x0, x1) - m); i <= f(Math.max(x0, x1) + m); i++) for (let j = f(Math.min(y0, y1) - m); j <= f(Math.max(y0, y1) + m); j++) for (let k = f(Math.min(z0, z1) - m); k <= f(Math.max(z0, z1) + m); k++) { const q = this.key(i, j, k); let l = this.grid.get(q); if (!l) this.grid.set(q, l = []); l.push(n); }
  }
  chain(P, R, min = 0, firstFlag = 0, lastFlag = 0) { const n = R.length; let end = n - 2; while (end > 0 && R[end] < min) end--; if (end < n - 2) lastFlag |= 1; for (let i = 0; i + 1 < n; i++) if (R[i] >= min) this.add(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], R[i], P[i * 3 + 3], P[i * 3 + 4], P[i * 3 + 5], R[i + 1], (i === 0 ? firstFlag : 0) | (i === end ? lastFlag : 0)); }
  near(x, y, z) { const f = (v) => Math.floor(v / CELL); return this.grid.get(this.key(f(x), f(y), f(z))); }
}

export class World {
  constructor(D, B) {
    this.trees = B.trees.filter((t) => t.solid); this.trees.forEach((t, i) => { t.id = i + 2; }); const next = B.next.id;
    this.protos = B.protos.map((p) => { const s = new Segments(); for (const l of p.limbs) s.chain(l.p, l.r, .012, 0, 1); return s; });
    // whose wood it is: 0 the ground, 1 the home oak, 2 and up the other trees, -1 the fallen log
    const h = this.hero = new Segments(), put = (ax, rad, a, b, step, f0, f1, M) => { const P = [], R = [], v = new THREE.Vector3(), k = M ? M.getMaxScaleOnAxis() : 1; for (let s = a; s <= b + 1e-6; s += step) { v.fromArray(ax(s)); if (M) v.applyMatrix4(M); P.push(v.x, v.y, v.z); R.push(rad(s) * k); } h.chain(P, R, 0, f0, f1); };
    h.own = 1; put(limbAxis, limbR, .26, 4.75, .06, 0, 1); h.own = next; put(landAxis, landR, 0, 3.4, .06, 2, 0); h.own = -1; put(landAxis, landR, 0, 3.4, .06, 0, 0, B.log); for (const b of B.boughs) { h.own = b.next ? next : 1; h.chain(b.p, b.r, .012, 0, b.root ? 0 : 1); } h.own = 1;
    h.chain(B.stem.p, B.stem.r);
    const v = new THREE.Vector3(); for (const l of B.protos[1].limbs.slice(1)) { const P = new Float32Array(l.p.length); for (let i = 0; i < l.r.length; i++) v.fromArray(l.p, i * 3).applyMatrix4(B.homeM).toArray(P, i * 3); h.chain(P, l.r.map((r) => r * .98), .012, 0, 1); }
    // radius of the hollow trunk around and along its axis, read from its mesh so that paws meet the bark
    const A = 96, Z = 380, zmax = 7.6, S = new Float32Array(A * Z), W = new Float32Array(A * Z), p = D['trunk.v'], n = D['trunk.n'];
    for (let i = 0; i < p.length; i += 3) { const z = p[i + 2], x = p[i] - axisX(z), y = p[i + 1] - axisY(z), j = Math.round(z / zmax * (Z - 1)); if (j < 0 || j >= Z || n[i] * x + n[i + 1] * y < 0) continue; const a = ((Math.round(Math.atan2(y, x) / 6.2832 * A) % A) + A) % A; S[j * A + a] += Math.hypot(x, y); W[j * A + a]++; }
    const mean = (j) => { let s = 0, w = 0; for (let k = Math.max(0, j - 2); k <= Math.min(Z - 1, j + 2); k++) for (let a = 0; a < A; a++) { s += S[k * A + a]; w += W[k * A + a]; } return w ? s / w : .28; };
    const R = new Float32Array(A * Z); for (let j = 0; j < Z; j++) { const m = mean(j); for (let a = 0; a < A; a++) R[j * A + a] = W[j * A + a] ? S[j * A + a] / W[j * A + a] : m; }
    this.trunk = { A, Z, zmax, R: this.smooth(R, A, Z) };
    this.hit = { d: 0, n: new THREE.Vector3(), kind: 'leaf', ax: new THREE.Vector3(), r: 1, tip: 0, den: 0, tree: 0 };
    this._n = new THREE.Vector3(); this._m = new THREE.Vector3();
  }
  smooth(R, A, Z) { const o = new Float32Array(R.length); for (let j = 0; j < Z; j++) for (let a = 0; a < A; a++) { let s = 0, w = 0; for (let q = -1; q <= 1; q++) for (let b = -1; b <= 1; b++) { const k = Math.min(Z - 1, Math.max(0, j + q)), g = (q ? .6 : 1) * (b ? .6 : 1); s += g * R[k * A + (a + b + A) % A]; w += g; } o[j * A + a] = s / w; } return o; }
  trunkR(th, z) { const { A, Z, zmax, R } = this.trunk, u = ((th / 6.283185 * A) % A + A) % A, w = Math.min(Z - 1.001, Math.max(0, z / zmax * (Z - 1))), a = Math.floor(u), j = Math.floor(w), f = u - a, g = w - j, b = (a + 1) % A; return (R[j * A + a % A] * (1 - f) + R[j * A + b] * f) * (1 - g) + (R[(j + 1) * A + a % A] * (1 - f) + R[(j + 1) * A + b] * f) * g; }

  // signed distance to the open space inside the hollow and its mouth (negative inside it)
  voidAt(x, y, z, n) {
    const bx = x - .1145, by = y, bz = z - 6.630, hx = .165 - .05, hy = .128 - .05, hz = .130 - .05, qx = Math.abs(bx) - hx, qy = Math.abs(by) - hy, qz = Math.abs(bz) - hz;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0), l = Math.hypot(ox, oy, oz); let d1, nx, ny, nz;
    if (l > 1e-6) { d1 = l - .05; nx = ox / l * Math.sign(bx); ny = oy / l * Math.sign(by); nz = oz / l * Math.sign(bz); } else { const m = Math.max(qx, qy, qz); d1 = m - .05; nx = m === qx ? Math.sign(bx) : 0; ny = m === qx ? 0 : m === qy ? Math.sign(by) : 0; nz = m === qx || m === qy ? 0 : Math.sign(bz); }
    const e = Math.hypot(y / .052, (z - 6.560) / .062) || 1e-6, dr = (e - 1) * .055; let ty = y / (.052 * .052), tz = (z - 6.560) / (.062 * .062); const tl = Math.hypot(ty, tz) || 1; ty /= tl; tz /= tl; const cut = Math.max(.18 - x, x - .44);
    let d2 = dr, mx = 0, my = ty, mz = tz; if (cut > dr) { d2 = cut; mx = x > .3 ? 1 : -1; my = mz = 0; }
    const k = .035, w = Math.min(1, Math.max(0, .5 + .5 * (d2 - d1) / k)); n.set(mx + (nx - mx) * w, my + (ny - my) * w, mz + (nz - mz) * w).normalize(); return d2 + (d1 - d2) * w - k * w * (1 - w);
  }
  blend(h, d, n, k, set) {                         // smooth union of what has been found so far with one more surface
    const w = Math.min(1, Math.max(0, .5 + .5 * (d - h.d) / k)); if (w >= 1) return;
    h.n.multiplyScalar(w).addScaledVector(n, 1 - w); if (h.n.lengthSq() < 1e-8) h.n.copy(n); h.n.normalize(); const was = h.d; h.d = d + (was - d) * w - k * w * (1 - w); if (d < was) set(h);
  }
  segs(S, x, y, z, best) {
    const l = S.near(x, y, z); if (!l) return null;
    for (const i of l) { const a = S.a[i], px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.min(1, Math.max(0, (px * a[4] + py * a[5] + pz * a[6]) * a[8])), qx = px - a[4] * t, qy = py - a[5] * t, qz = pz - a[6] * t, r = a[3] + a[7] * t, L = Math.hypot(qx, qy, qz), d = L - r; if (d < best.d) { best.d = d; best.i = i; best.t = t; best.r = r; best.x = qx / (L || 1); best.y = qy / (L || 1); best.z = qz / (L || 1); } }
    return best.i >= 0 ? S.a[best.i] : null;
  }
  query(p, K = .05) {
    const h = this.hit, n = this._n, { x, y, z } = p, e = .03, g = groundZ(x, y); h.n.set(groundZ(x - e, y) - groundZ(x + e, y), groundZ(x, y - e) - groundZ(x, y + e), 2 * e).normalize();
    h.d = (z - g) * h.n.z; h.kind = 'leaf'; h.r = 9; h.tree = 0; h.tip = 0; h.den = 0; h.ax.set(0, 0, 0);
    // hollow trunk
    if (z < 7.6) { const ax = x - axisX(z), ay = y - axisY(z), rr = Math.hypot(ax, ay); if (rr < 1.2) {
      let d = rr - this.trunkR(Math.atan2(ay, ax), z), den = 0; n.set(ax / (rr || 1), ay / (rr || 1), 0); const er = .04; n.z = (this.trunkR(Math.atan2(ay, ax), z - er) - this.trunkR(Math.atan2(ay, ax), z + er)) / (2 * er) * .8; n.normalize();
      if (z > 6.3 && z < 6.95 && x > -.2) { const m = this._m, v = -this.voidAt(x, y, z, m), k = .02, w = Math.min(1, Math.max(0, .5 + .5 * (v - d) / k)); n.multiplyScalar(1 - w).addScaledVector(m, -w).normalize(); d = d + (v - d) * w + k * w * (1 - w); den = v < 0 ? 0 : 0; if (v > d - .03 && x < .30) den = 1; }
      this.blend(h, d, n, K, (o) => { o.kind = den ? 'den' : 'claw'; o.r = .3; o.tree = 1; o.ax.set(0, 0, 1); o.den = den; }); } }
    // limb, neighbour's limb, fallen log, crown
    const b = { d: .4, i: -1, t: 0, r: 0, x: 0, y: 0, z: 0 }; let a = this.segs(this.hero, x, y, z, b);
    if (a && !h.den) { n.set(b.x, b.y, b.z); const tip = (a[9] & 1 && b.t > .55) ? 1 : (a[9] & 2 && b.t < .45) ? -1 : 0; this.blend(h, b.d, n, Math.min(K, b.r), (o) => { o.kind = z > 6.2 && z < 7 && x < 5 && n.z > .3 ? 'moss' : 'claw'; o.r = b.r; o.tree = a[10]; o.ax.set(a[4], a[5], a[6]).normalize(); o.tip = tip; o.den = 0; }); }
    // every other tree, looked up in its own frame
    for (const t of this.trees) {
      const dx = x - t.x, dy = y - t.y; if (dx * dx + dy * dy > 40 * t.s) continue; const s = this.protos[t.kind], lx = (dx * t.cos + dy * t.sin) / t.s, ly = (-dx * t.sin + dy * t.cos) / t.s, lz = (z - t.z) / t.s; b.d = .4; b.i = -1; a = this.segs(s, lx, ly, lz, b); if (!a) continue;
      n.set(b.x * t.cos - b.y * t.sin, b.x * t.sin + b.y * t.cos, b.z); const r = b.r * t.s, tip = a[9] & 1 && b.t > .55 ? 1 : 0;
      this.blend(h, b.d * t.s, n, Math.min(K, r), (o) => { o.kind = 'claw'; o.r = r; o.tree = t.id; o.ax.set(a[4] * t.cos - a[5] * t.sin, a[4] * t.sin + a[5] * t.cos, a[6]).normalize(); o.tip = tip; });
    }
    // things only some creatures can stand on: the feeders, while you are the jay (tree -10 and down)
    if (this.extra) { b.d = .4; b.i = -1; a = this.segs(this.extra, x, y, z, b); if (a) { n.set(b.x, b.y, b.z); this.blend(h, b.d, n, Math.min(K, b.r), (o) => { o.kind = 'claw'; o.r = b.r; o.tree = a[10]; o.ax.set(a[4], a[5], a[6]).normalize(); o.tip = 0; o.den = 0; }); } }
    return h;
  }
}
