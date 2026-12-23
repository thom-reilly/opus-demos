// The jay: flies where it looks, slows and settles when you let go near a branch, and hops about once it is down.
import * as THREE from 'three';
import { groundZ } from './world.js';

const RAD = .065, Z = new THREE.Vector3(0, 0, 1), V = () => new THREE.Vector3(), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k, dt) => 1 - Math.exp(-k * dt);
export const EDGE = 46, TOP = 24;

export class Jay {
  constructor(world, calm) {
    this.w = world; this.calm = calm; this.kindOf = 'jay'; this.c = V(); this.v = V(); this.eye = V(); this.at = V(); this.quat = new THREE.Quaternion(); this.f = new THREE.Vector3(1, 0, 0); this.rf = this.f; this.view = Z.clone(); this.up = this.view;
    this.yaw = 0; this.pitch = 0; this.roll = 0; this.events = []; this.slow = 1; this.den = 0; this.tip = 0; this.kind = 'claw'; this.speed = 0; this.air = 0; this.grounded = true; this.phase = 0; this.flap = 0; this.open = 0; this.stand = 1; this.burst = 0; this.hop = 0; this.stride = 0; this.lag = 0; this.want = V(); this.p = V(); this.top = V(); this.table = null; this.shun = -1; this.peck = 0; this.home();
  }
  home() { this.place([1.35, .05, 6.72], [1, .05, 0]); this.pitch = -.05; }
  place(c, f) { this.c.fromArray(c); if (Math.hypot(c[0], c[1]) < .62 && c[2] > 6.2 && c[2] < 7.05) { this.c.set(1.35, .05, 6.72); f = [1, .05, 0]; } this.v.set(0, 0, 0); this.table = null; this.shun = -1; this.peck = 0; this.yaw = Math.atan2(f[1], f[0]); this.roll = 0; this.open = this.flap = 0; this.stand = 1; this.head(); const h = this.w.query(this.c, .02); this.grounded = h.d < .30 && this.perch(h); if (this.grounded) for (let i = 0; i < 20; i++) this.settle(.05); this.air = this.grounded ? 0 : 1; if (!this.grounded) { this.v.copy(this.f).multiplyScalar(4); this.open = 1; this.stand = 0; } this.at.copy(this.c); this.camera(.016); }
  look(dx, dy) { this.yaw -= dx; this.pitch = clamp(this.pitch - dy, -1.35, 1.3); this.head(); }
  head() { this.f.set(Math.cos(this.yaw), Math.sin(this.yaw), 0); }
  dir(o) { const c = Math.cos(this.pitch); return o.set(this.f.x * c, this.f.y * c, Math.sin(this.pitch)); }
  perch(h) { if (h.tree <= -10) return -10 - h.tree !== this.shun; return h.kind !== 'den' && (h.r > 5 || (h.r < .13 ? Math.abs(h.ax.z) < .82 && h.r > .010 : h.n.z > .5)); }
  // stand on top of whatever is underfoot
  settle(k) { let h = this.w.query(this.c, .02); if (h.r < .13) { const a = this.top.copy(Z).addScaledVector(h.ax, -h.ax.z).normalize(), t = this.p.copy(this.c).addScaledVector(h.n, -(h.d + h.r)).addScaledVector(a, h.r + RAD); this.c.lerp(t, k * 4 > 1 ? 1 : k * 4); } else this.c.addScaledVector(h.n, clamp(RAD - h.d, -.05, .05)); this.kind = h.kind === 'den' ? 'claw' : h.kind; return h; }

  update(real, input) {
    this.events.length = 0; const dt = Math.min(real, .05); this.head(); if (this.grounded) this.walk(dt, input); else this.soar(dt, input); input.jump = false; this.camera(real);
    if (!isFinite(this.c.x + this.c.y + this.c.z)) this.home();
  }
  // close to a feeder: that is where it lands, whatever the wings were up to
  dine() { const T = this.w.tables; if (T) for (let i = 0; i < T.length; i++) { const a = T[i].at; if (i === this.shun || Math.hypot(a.x - this.c.x, a.y - this.c.y, a.z + .15 - this.c.z) > .42) continue; this.events.push({ type: 'land', kind: 'claw', hit: .5, fall: 0, air: 1 }); this.grounded = true; this.air = 0; this.hop = 0; this.v.set(0, 0, 0); this.sitAt(i); return true; } return false; }
  // down on a feeder: round to the nearest rail, facing the seeds
  sitAt(i) {
    const H = this.w.tables[i], q = this.p.copy(this.c).applyMatrix4(H.inv), ax = Math.abs(q.x) > Math.abs(q.y) ? 0 : 1, l = [q.x, q.y], s = Math.sign(l[ax]) || 1, u = clamp(l[1 - ax], -.05, .05); const o = [0, 0, H.rail + RAD]; o[ax] = s * H.bar; o[1 - ax] = u; const w = [0, 0, .30]; w[ax] = s * .33; w[1 - ax] = u;
    this.table = { i, t: 0, over: q.z > .16 && Math.abs(l[ax]) < .27, at: V().fromArray(o).applyMatrix4(H.T), way: V().fromArray(w).applyMatrix4(H.T), mid: H.at }; this.shun = -1;
  }
  feed(dt) {
    const T = this.table; T.t += dt; const to = T.over ? T.way : T.at, L = this.c.distanceTo(to); this.c.lerp(to, L < 1e-4 ? 1 : Math.min(1, dt * Math.max(8, 1.1 / L))); if (T.over && L < .07) T.over = false;
    const yaw = Math.atan2(T.mid.y - T.at.y, T.mid.x - T.at.x); if (T.t < 1.6) { const e = ((yaw - this.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, k = ease(5, dt) * Math.min(1, T.t * 5), m = 1.7 * dt; this.yaw += clamp(e * k, -m, m); this.pitch += clamp((-.50 - this.pitch) * k, -m * .6, m * .6); T.off = Math.abs(e); this.head(); }
    T.ready = !T.over && this.c.distanceTo(T.at) < .03 && (T.off < .35 || T.t > 1.2); this.kind = 'claw'; this.speed = 0; this.v.set(0, 0, 0); this.tip = 0; this.lift = 0;
  }
  walk(dt, input) {
    const d = this.dir(this.want), push = Math.min(1, Math.hypot(input.x, input.y));
    // off a feeder: back and up, clear of its roof
    if (this.table) { if (!(input.jump || input.up)) return this.feed(dt); const T = this.table; this.shun = T.i; this.table = null; this.v.copy(this.c).sub(T.mid).setZ(0).normalize().multiplyScalar(1.9); this.v.z = 2.6; this.grounded = false; this.air = 0; this.burst = .5; this.back = .55; this.phase = .02; this.events.push({ type: 'leap', kind: this.kind }); return; }
    if (input.jump || input.up) { this.v.multiplyScalar(.5).addScaledVector(d, 2.4); this.v.z = Math.max(this.v.z, 0) + 2.7; this.grounded = false; this.air = 0; this.burst = .55; this.phase = .02; this.events.push({ type: 'leap', kind: this.kind }); return; }
    let h = this.w.query(this.c, .02); const go = this.p.copy(this.f).multiplyScalar(input.y).add(V().crossVectors(this.f, Z).multiplyScalar(input.x)); if (push > 0) go.normalize();
    if (h.r < .13 && push > 0) { const s = go.dot(h.ax); if (Math.abs(s) > .3) go.copy(h.ax).multiplyScalar(Math.sign(s)); else go.set(0, 0, 0); if (h.tip * go.dot(h.ax) > 0) { go.set(0, 0, 0); this.tip = 1; } else this.tip = 0; } else this.tip = 0;
    // hops: up and along, a short pause between
    const moving = go.lengthSq() > .1; if (moving || this.hop % 1 > .02) { const was = this.hop; this.hop += dt * (input.run ? 4.2 : 3.4); if (Math.floor(this.hop) !== Math.floor(was)) { this.hop = Math.floor(this.hop) + (moving ? 0 : .0); this.events.push({ type: 'step', kind: this.kind, side: 0, speed: .6 }); } }
    const arc = Math.sin(Math.PI * clamp((this.hop % 1) / .8, 0, 1)); this.v.lerp(go.multiplyScalar((input.run ? 1.7 : 1.15) * push * (.35 + .9 * arc)), ease(16, dt)); this.c.addScaledVector(this.v, dt); h = this.settle(dt * 4); this.lift = arc * .022 * (moving || this.hop % 1 > .02 ? 1 : 0); this.speed = this.v.length();
    if (h.r > .13 && h.r < 5 && h.n.z < .5) { this.c.x += h.n.x * Math.max(0, RAD - h.d); this.c.y += h.n.y * Math.max(0, RAD - h.d); this.c.z = Math.max(groundZ(this.c.x, this.c.y) + RAD, this.c.z - dt * 2); }
    if (h.d > RAD + .16) { this.grounded = false; this.air = .4; this.burst = .3; }
  }
  soar(dt, input) {
    const d = this.dir(this.want), fwd = input.y > .1, brake = input.y < -.1, up = input.up || this.burst > 0; this.air += dt; this.burst = Math.max(0, this.burst - dt); let s = this.v.length();
    const to = this.top.copy(d); let k = 3.2;
    if (fwd) s += ((input.run ? 10.5 : 6.6) - s) * ease(1.5, dt) - 9.81 * d.z * .16 * dt; else if (brake) s += (1.5 - s) * ease(2.8, dt); else s += (4.3 - s) * ease(.4, dt) - 9.81 * d.z * .55 * dt;
    s = clamp(s, 1.2, 13); to.multiplyScalar(s); if (!fwd && !up) { to.z -= .35 + Math.max(0, 2.6 - s) * (d.z > 0 ? 1.4 : .5); } if (up) to.z += 2.9; if (input.x) to.addScaledVector(V().crossVectors(this.f, Z), input.x * 2.2);
    this.near = null; if (!fwd && !up && this.air > .45) { const T = this.seek(d, s); if (T) { const L = T.distanceTo(this.c); to.copy(T).sub(this.c).multiplyScalar(clamp(L * 3.4, .9, 3.6) / Math.max(L, .001)); to.z += .10; k = 5.5; this.near = L; } }
    // keep clear of trunks a little ahead, and inside the wood
    { const q = this.p.copy(this.c).addScaledVector(this.v, .16 + .22 / Math.max(this.v.length(), 1)), h = this.w.query(q, .02); if (h.d < .22 && h.r > .03 && h.r < 5 && !this.perch(h) && this.v.dot(h.n) < 0) to.addScaledVector(h.n, (.22 - Math.max(h.d, -.1)) * 11 * Math.min(1, s / 4)); }
    const R = Math.hypot(this.c.x - 3, this.c.y); if (R > EDGE) { const b = Math.min(9, (R - EDGE) * 2); to.x -= (this.c.x - 3) / R * b; to.y -= this.c.y / R * b; } if (this.c.z > TOP) to.z -= (this.c.z - TOP) * 2;
    if (this.shun >= 0 && this.c.distanceTo(this.w.tables[this.shun].at) > 1.6) this.shun = -1; if (this.back > 0) { this.back -= dt; to.x = this.v.x; to.y = this.v.y; to.z = Math.max(to.z, 1.6); }
    this.v.lerp(to, ease(k, dt)); const n = Math.max(1, Math.ceil(this.v.length() * dt / .035)), q = dt / n;
    for (let i = 0; i < n; i++) {
      this.c.addScaledVector(this.v, q); this.shut(); if (!input.up && this.air > .4 && this.dine()) break; const h = this.w.query(this.c, .02); if (h.d > RAD) continue; if (h.r < .022 && fwd && h.tree > -10) continue;
      const vn = this.v.dot(h.n), sit = this.perch(h) && this.air > .4 && vn < .3 && (!fwd || (h.r > 5 && d.z < -.22) || (h.r < .13 && this.v.length() < 4.6)) && !input.up;
      if (sit) { this.events.push({ type: 'land', kind: h.kind, hit: Math.min(1.4, Math.max(0, -vn) * .5), fall: 0, air: 1 }); this.grounded = true; this.v.multiplyScalar(.15); this.air = 0; this.hop = 0; this.settle(dt * 3); break; }
      this.c.addScaledVector(h.n, RAD - h.d); if (vn < 0) { this.v.addScaledVector(h.n, -vn * 1.05); if (vn < -1.6 && !this.hush) { this.events.push({ type: 'brush' }); this.hush = .4; } }
    }
    this.hush = Math.max(0, (this.hush || 0) - dt); this.speed = this.v.length();
    // wingbeats: strong when climbing or braking, steady when flying on, none in a glide
    const beat = up ? 1 : brake || this.near !== null ? .8 : fwd ? .72 : 0, was = this.phase; this.flap += (beat - this.flap) * ease(6, dt); if (this.flap > .04 || this.phase % 1 > .06) this.phase += dt * (up ? 6.2 : this.near !== null || brake ? 6.6 : input.run ? 5.6 : 4.6); if (Math.floor(this.phase) !== Math.floor(was) && beat) this.events.push({ type: 'flap', power: beat });
  }
  // the hollow is the squirrel's: a jay stays outside it
  shut() { const c = this.c; if (c.x > -.2 && c.x < .52 && Math.abs(c.y) < .36 && c.z > 6.25 && c.z < 7) { c.x = .52; if (this.v.x < 0) this.v.x = 0; } }
  // somewhere to sit, just ahead of the beak
  seek(d, s) {
    const dir = V().copy(this.v).normalize().lerp(d, .6).normalize(), q = this.p; let best = null, cost = 1e9;
    for (let t = .15; t < 1.7; t += .14) { q.copy(this.c).addScaledVector(dir, t); q.z -= t * .12; const h = this.w.query(q, .02); if (h.d > .10 + .16 * t || !this.perch(h) || h.r < .014) continue; const e = Math.max(0, h.d) + t * .12; if (e < cost) { cost = e; best = V(); if (h.r < .13) { const a = Z.clone().addScaledVector(h.ax, -h.ax.z).normalize(); best.copy(q).addScaledVector(h.n, -(h.d + h.r)).addScaledVector(a, h.r + RAD * .8); } else best.copy(q).addScaledVector(h.n, RAD * .7 - h.d); } if (h.d < .02) break; }
    return best;
  }
  camera(real) {
    const g = this.grounded, k = ease(g ? 13 : 40, real); this.stand += ((g ? 1 : 0) - this.stand) * ease(5, real); this.open += ((g ? 0 : 1) - this.open) * ease(g ? 7 : 12, real); this.at.lerp(this.p.copy(this.c), k); if (!g) this.at.copy(this.c);
    const heave = this.calm || g ? 0 : -Math.sin(this.phase * 6.2832) * .011 * this.flap; this.eye.copy(this.at).addScaledVector(this.f, .035); this.eye.z += .025 + .085 * this.stand + heave + (g && !this.calm ? this.lift || 0 : 0); if (this.peck) { this.eye.addScaledVector(this.f, .070 * this.peck); this.eye.z -= .062 * this.peck; }
    if (!this.table) { const h = this.w.query(this.eye, .02); if (h.d < .03) this.eye.addScaledVector(h.n, .03 - h.d); }
    // lean gently into turns
    let lean = 0; if (!g && !this.calm) { const vx = this.v.x, vy = this.v.y, l = Math.hypot(vx, vy); if (l > 1) lean = clamp((vx * this.f.y - vy * this.f.x) / l * .55, -.24, .24) * Math.min(1, l / 5); } this.roll += (-lean - this.roll) * ease(4, real);
    const d = this.dir(V()), z = d.clone().negate(), x = V().crossVectors(Z, z).normalize(), y = V().crossVectors(z, x); this.quat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); if (this.roll) this.quat.premultiply(new THREE.Quaternion().setFromAxisAngle(d, this.roll));
  }
  strideLen() { return .3; }
}
