// The player: runs along any surface, climbs whatever it runs into, leaps where it looks.
import * as THREE from 'three';
import { groundZ } from './world.js';

const BODY = .032, Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);

export class Squirrel {
  constructor(world, calm) {
    this.w = world; this.calm = calm; this.c = new THREE.Vector3(); this.up = Z.clone(); this.view = Z.clone(); this.f = new THREE.Vector3(1, 0, 0); this.v = new THREE.Vector3(); this.pitch = 0;
    this.kindOf = 'squirrel'; this.eye = new THREE.Vector3(); this.quat = new THREE.Quaternion(); this.grounded = true; this.air = 0; this.slow = 1; this.dip = 0; this.dipV = 0; this.stride = 0; this.speed = 0; this.events = []; this.kind = 'den'; this.den = 1; this.tip = 0; this.high = 0; this.coyote = 0;
    // The body turns with the bark at once. The head (`rig`) follows it on a damped spring, so the view eases round corners.
    this.rig = new THREE.Quaternion(); this.spin = new THREE.Vector3(); this.rf = new THREE.Vector3(1, 0, 0); this.nose = Z.clone(); this.vs = new THREE.Vector3(); this.top = Z.clone(); this.lag = 0; this.near = 0;
    this.q = new THREE.Quaternion(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.m = new THREE.Matrix4(); this.last = new THREE.Vector3(); this.home();
  }
  home() { this.place([.085, .0, 6.56], [1, 0, 0]); this.pitch = -.02; }
  place(c, f) { this.c.fromArray(c); this.f.fromArray(f); this.v.set(0, 0, 0); this.grounded = true; this.up.copy(Z); this.settle(30); this.f.addScaledVector(this.up, -this.f.dot(this.up)).normalize(); this.aimHead(this.rig); this.spin.set(0, 0, 0); this.nose.copy(this.up); this.vs.set(0, 0, 0); this.eye.set(1e3, 0, 0); this.frame(); }
  settle(n) { for (let i = 0; i < n; i++) { const h = this.w.query(this.c); this.c.addScaledVector(h.n, Math.max(-.02, Math.min(.02, BODY - h.d))); this.up.copy(h.n); this.kind = h.kind; this.den = h.den; this.crown(h, this.top); } }
  // the mouse turns head and body together, with no easing
  look(dx, dy) { this.f.applyAxisAngle(this.up, -dx); this.rig.multiply(this.q.setFromAxisAngle(Z, -dx)); this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - dy)); this.turning = Math.abs(dx) > .0015 ? .25 : this.turning; this.frame(); }
  frame() { this.rf.set(1, 0, 0).applyQuaternion(this.rig); this.view.set(0, 0, 1).applyQuaternion(this.rig); }
  dir(out) { this.b.crossVectors(this.rf, this.view).normalize(); return out.copy(this.rf).applyAxisAngle(this.b, this.pitch); }
  // which way is up for the head: straight up on a branch, away from the bark on a trunk
  crown(h, out) { if (h.den) return out.copy(Z); out.copy(h.n); const w = Math.min(1, Math.max(0, (.15 - h.r) / .04)) * Math.min(1, Math.max(0, (.88 - Math.abs(h.ax.z)) / .12)); if (w > 0) { const a = this.t1 ??= new THREE.Vector3(); a.copy(Z).addScaledVector(h.ax, -h.ax.z).normalize(); if (a.dot(out) < -.98) out.addScaledVector(a.clone().cross(h.ax), .2); out.lerp(a, w).normalize(); } return out; }
  // the orientation the head wants: heading carried from the body's surface on to `top`
  aimHead(out) {
    const u = this.top, f = this.f, flat = f.clone().addScaledVector(u, -f.dot(u)), k = Math.min(1, flat.lengthSq()); if (k < .98) flat.lerp(f.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(this.up, u)), 1 - k); flat.addScaledVector(u, -flat.dot(u)).normalize();
    return out.setFromRotationMatrix(this.m.makeBasis(flat, new THREE.Vector3().crossVectors(u, flat), u));
  }
  // change heading and pitch without moving the picture: the rig takes up the difference and eases it out
  hold(f, pitch) { const seen = this.rig.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Y, -this.pitch)); this.f.copy(f); this.pitch = Math.max(-1.35, Math.min(1.35, pitch)); this.rig.copy(seen).multiply(new THREE.Quaternion().setFromAxisAngle(Y, this.pitch)).normalize(); this.frame(); }
  takeoff() {
    const d = this.dir(new THREE.Vector3()), f = d.clone(); if (Math.abs(d.z) > .8) f.addScaledVector(this.view, -Math.sign(d.z) * (Math.abs(d.z) - .8) * 3); f.z = 0; if (f.lengthSq() < 1e-4) f.copy(this.rf).setZ(0); if (f.lengthSq() < 1e-4) f.set(1, 0, 0);
    this.hold(f.normalize(), Math.asin(Math.max(-1, Math.min(1, d.z)))); this.up.copy(Z); this.top.copy(Z); this.grounded = false; this.high = this.c.z;
  }
  touchdown(h) {
    if (h.r < .11 && Math.abs(h.ax.z) < .8) {              // along the branch, whichever way the leap was going, and never on its very end
      const ax = h.ax.clone(), a = Z.clone().addScaledVector(ax, -ax.z).normalize(), d = this.dir(new THREE.Vector3()), way = Math.sign(h.tip || (Math.abs(this.v.dot(ax)) > .3 ? this.v.dot(ax) : d.dot(ax)) || 1) * (h.tip ? -1 : 1);
      if (Math.abs(h.n.dot(ax)) > .5) { this.c.addScaledVector(h.n, -(h.r + h.d)).addScaledVector(ax, way * .05).addScaledVector(a, h.r + BODY); h = this.w.query(this.c); }
      const flat = d.clone().addScaledVector(a, -d.dot(a)), turn = flat.dot(ax) / (flat.length() || 1); this.v.copy(ax).multiplyScalar(way * Math.min(2.2, Math.abs(this.v.dot(ax))));
      const f = (Math.abs(turn) > .55 ? ax.multiplyScalar(Math.sign(turn)) : flat).addScaledVector(h.n, -flat.dot(h.n) * (Math.abs(turn) > .55 ? 0 : 1)); this.up.copy(h.n); f.addScaledVector(h.n, -f.dot(h.n)).normalize(); this.crown(h, this.top); this.hold(f, Math.max(-.6, Math.min(.7, Math.asin(Math.max(-1, Math.min(1, d.dot(a))))))); this.r = h.r; this.grounded = true; return;
    }
    const d = this.dir(new THREE.Vector3()), u = this.crown(h, this.top), f = d.clone().addScaledVector(u, -d.dot(u)), k = Math.min(1, f.lengthSq() * 2); f.lerp(this.f.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Z, u)), 1 - k); f.addScaledVector(h.n, -f.dot(h.n)); if (f.lengthSq() < .02) f.copy(this.view).addScaledVector(h.n, -this.view.dot(h.n)); f.normalize();
    this.up.copy(h.n); this.r = h.r; this.hold(f, Math.max(u.z > .5 ? -.75 : -.2, Math.min(.7, Math.asin(Math.max(-1, Math.min(1, d.dot(u))))))); this.grounded = true;
  }

  update(real, input) {
    this.events.length = 0; this.turning = Math.max(0, (this.turning || 0) - real);
    const dt = Math.min(real, .05) * this.slow, side = this.b.crossVectors(this.f, this.up).normalize().clone();
    const mx = input.x, my = input.y, push = Math.min(1, Math.hypot(mx, my));
    if (this.grounded) {
      this.ahead();
      const top = (this.den ? .75 : input.run ? 3.9 : 2.0) * (my < -.1 ? .6 : 1) * push * (1 - .65 * this.near) * (1 - .45 * Math.min(1, Math.max(0, (this.lag - .4) / 1.1))), want = this.a.copy(this.f).multiplyScalar(my).addScaledVector(side, mx); if (push > 0) want.normalize().multiplyScalar(top);
      this.v.lerp(want, 1 - Math.exp(-dt * (this.near > 0 ? 18 : push > 0 ? 9 : 13)));
      const len = this.v.length() * dt, n = Math.max(1, Math.ceil(len / .010)); this.tip = 0;
      for (let i = 0; i < n; i++) if (!this.step(dt / n, mx)) break;
      this.stride += this.v.length() * dt; this.speed = this.v.length();
      if (input.jump) this.leap(input);
    }
    if (!this.grounded) this.fly(dt);
    input.jump = false;
    this.camera(real, dt);
  }
  // Over the side of a branch: beside a trunk the paws go on to the trunk, high up they hold on and only a leap leaves the wood, low down it is a drop. True for a drop.
  clings(h) {
    const ax = this.p2 ??= new THREE.Vector3(), p = this.p3 ??= new THREE.Vector3(); ax.copy(h.ax); const go = this.v.length();
    for (const s of [1, -1]) { const t = this.w.query(p.copy(this.c).addScaledVector(ax, s * .15)); if (t.r > .11 && t.r < 5 && Math.abs(t.ax.z) > .8 && t.d < .12) { this.v.copy(ax).multiplyScalar(s * Math.max(.9, go * .8)); return false; } }
    if (this.c.z - groundZ(this.c.x, this.c.y) < 4.5) { this.w.query(this.c); return true; } this.v.copy(ax).multiplyScalar(this.v.dot(ax)); return false;
  }
  // on the ground, a trunk met head on is climbed; a glancing one is brushed past
  climbs(h, v) { return -(h.n.x * v.x + h.n.y * v.y) / ((Math.hypot(h.n.x, h.n.y) * v.length()) || 1) > (h.r < .03 ? .85 : .55); }
  step(dt, strafe) {
    this.c.addScaledVector(this.v, dt); let h = this.w.query(this.c);
    if (this.r > 5 && h.r < 5 && Math.abs(h.ax.z) > .8 && h.d < BODY && this.speed > .05 && !this.climbs(h, this.v)) {
      const n = this.a.copy(h.n).setZ(0).normalize(), into = this.v.dot(n); this.c.addScaledVector(n, BODY - h.d); if (into < 0) this.v.addScaledVector(n, -into); this.c.z = Math.max(this.c.z, groundZ(this.c.x, this.c.y) + BODY); return true;
    }
    if (h.d > BODY + .07) { this.takeoff(); this.air = .12; return false; }
    // inside the hollow: feet on the floor, walls only stop you
    if (h.den) {
      const from = this.up.z < .9 ? this.up : null; this.c.z -= Math.min(.012, dt * .9); h = this.w.query(this.c); for (let i = 0; i < 2 && h.d < BODY; i++) { this.c.addScaledVector(h.n, Math.min(.03, BODY - h.d)); h = this.w.query(this.c); }
      if (from) { this.q.setFromUnitVectors(this.up, Z); this.f.applyQuaternion(this.q); this.v.applyQuaternion(this.q); } this.up.copy(Z); this.top.copy(Z); this.v.z = 0; this.f.z = 0; if (this.f.lengthSq() < 1e-4) this.f.set(1, 0, 0); this.f.normalize(); this.kind = h.kind; this.den = h.den; this.r = h.r; return true;
    }
    // on thin wood, keep to its line unless the player steers off on purpose; on a branch, also swing round to its top
    if (h.r < .4 && !h.den) {
      const thin = h.r < .11, along = this.f.dot(h.ax), keep = Math.abs(strafe) < .5 && Math.abs(along) > (thin ? .55 : .8); if (keep) { if (thin) { const w = this.v.dot(h.ax); this.v.lerp(this.a.copy(h.ax).multiplyScalar(w), 1 - Math.exp(-dt * 16)); } if (this.speed > .3 && !this.turning) this.f.lerp(this.a.copy(h.ax).multiplyScalar(Math.sign(along)), 1 - Math.exp(-dt * (thin ? 2.4 : 1.5))).normalize(); }
      if (thin && Math.abs(h.ax.z) < .8) {
        const a = this.a.copy(Z).addScaledVector(h.ax, -h.ax.z).normalize(), s = this.b.crossVectors(h.n, a).dot(h.ax), ang = Math.atan2(s, h.n.dot(a)), most = 4.5 * dt, by = Math.max(-most, Math.min(most, ang * Math.min(1, dt * (keep ? 9 : 1.2))));
        if (!keep && h.n.dot(a) < .1 && this.v.z < -.25 && !this.clings(h)) h = this.w.query(this.c); else if (!keep && h.n.dot(a) < .1 && this.v.z < -.25) { const n = h.n.clone(); this.takeoff(); this.v.addScaledVector(n, 1.3); this.air = 0; return false; }        // over the side and off
        this.q.setFromAxisAngle(h.ax, by); const off = this.b.copy(h.n).multiplyScalar(h.r + h.d); this.c.sub(off); this.c.add(off.applyQuaternion(this.q)); h = this.w.query(this.c);
      }
      if (h.tip && this.v.dot(h.ax) * h.tip > 0) { const q = this.v.dot(h.ax); this.v.addScaledVector(h.ax, -q); this.c.addScaledVector(h.ax, -q * dt); h = this.w.query(this.c); this.tip = 1; } else if (h.tip) this.tip = 1;
    }
    this.c.addScaledVector(h.n, Math.max(-.012, Math.min(.03, BODY - h.d)));
    this.q.setFromUnitVectors(this.up, h.n); this.v.applyQuaternion(this.q); this.f.applyQuaternion(this.q); this.up.copy(h.n);
    this.v.addScaledVector(this.up, -this.v.dot(this.up)); this.f.addScaledVector(this.up, -this.f.dot(this.up)).normalize(); this.kind = h.kind; this.den = h.den; this.r = h.r; this.crown(h, this.top); return true;
  }
  // feel for a wall just in front: slow down for it and start raising the head before the paws arrive
  ahead() {
    let want = 0; if (this.speed > .25 && !this.den) { const p = this.p1 ??= new THREE.Vector3(), L = .06 + .13 * this.speed, v = this.a.copy(this.v).normalize(); p.copy(this.c).addScaledVector(v, L); const h = this.w.query(p); if (h.d < BODY && h.n.dot(v) < -.25 && !(this.r > 5 && h.r < 5 && Math.abs(h.ax.z) > .8 && !this.climbs(h, v))) { want = Math.min(1, (BODY - h.d) / L); this.crown(h, this.wall ??= new THREE.Vector3()); } }
    this.near = want;
  }
  leap(input) {
    if (this.den) return;
    const d = this.dir(new THREE.Vector3()); if (d.dot(this.up) < .22) d.addScaledVector(this.up, .22 - d.dot(this.up)).normalize(); if (this.up.z > .6 && d.z < .20) { d.z = .20; d.normalize(); }
    this.takeoff(); this.v.copy(d).multiplyScalar(3.5 + (input.run ? 1.0 : 0) + .28 * this.speed); this.aim(); this.air = 0; this.events.push({ type: 'leap', kind: this.kind });
  }
  // would this leap land on wood? If not, look for one close to it that does
  lands(v, limit = 1.1) { const p = this.p1 ??= new THREE.Vector3(), w = this.p2 ??= new THREE.Vector3(); p.copy(this.c); w.copy(v); for (let t = 0; t < limit; t += .018) { w.z -= 9.81 * .018; p.addScaledVector(w, .018); if (t < .14) continue; const h = this.w.query(p, .02); if (h.d < .085) return h.kind === 'leaf' ? 0 : (h.r < 9 && p.distanceTo(this.c) > .45 ? 1 : 0); } return 0; }
  aim() {
    const v0 = this.v.clone(); if (this.lands(v0)) return; const v = new THREE.Vector3(), side = new THREE.Vector3().crossVectors(v0, Z).normalize(); if (side.lengthSq() < .5) return; let best = 1e9; const keep = new THREE.Vector3();
    for (const yaw of [0, -.06, .06, -.13, .13, -.22, .22, -.32, .32]) for (const lift of [0, .10, .20, .32]) for (const k of [1, .86, 1.14]) { const cost = Math.abs(yaw) * 2 + lift + Math.abs(k - 1); if (cost >= best || !cost) continue; v.copy(v0).multiplyScalar(k).applyAxisAngle(Z, yaw).applyAxisAngle(side, lift); if (this.lands(v)) { best = cost; keep.copy(v); } }
    if (best < 1e9) this.v.copy(keep);
  }
  fly(dt) {
    const n = Math.max(1, Math.ceil(this.v.length() * dt / .012)), k = dt / n;
    for (let i = 0; i < n; i++) {
      this.v.z -= 9.81 * k; this.v.multiplyScalar(1 - .10 * k); this.c.addScaledVector(this.v, k); this.air += k; const h = this.w.query(this.c, .02); this.clear = h.d;
      if (this.air < .10) { if (h.d < BODY) this.c.addScaledVector(h.n, BODY - h.d); continue; }
      const vn = this.v.dot(h.n); if (h.kind !== 'leaf' && h.d < .16 && h.d > BODY) { this.v.addScaledVector(h.n, -k * 38 * (.17 - h.d) / .16); }
      if (h.d < (h.r < 9 && this.air > .14 ? .085 : BODY + .012) && vn < .6) {
        const hit = Math.max(0, -vn); this.v.addScaledVector(h.n, -vn); this.v.clampLength(0, 3.2); this.kind = h.kind; this.dipV -= Math.min(.34, hit * .07); this.events.push({ type: 'land', kind: h.kind, hit, fall: this.high - this.c.z, air: this.air });
        this.touchdown(h); this.air = 0; return;
      }
    }
    this.high = Math.max(this.high, this.c.z);
    if (this.c.z < -30 || !isFinite(this.c.z)) this.home();
  }
  camera(real, dt) {
    // where the head should end up; a wall ahead pulls it round early
    if (this.grounded && this.near > 0) this.top.lerp(this.wall, this.near * .7).normalize();
    const want = this.aimHead(this.want ??= new THREE.Quaternion()), stiff = this.calm ? 5 : this.grounded ? 6.5 : 4.5, most = this.calm ? 2.4 : 3.7, n = Math.max(1, Math.ceil(real * 120)), h = real / n;
    for (let i = 0; i < n; i++) {
      const e = this.q.copy(this.rig).invert().premultiply(want); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); const s = Math.hypot(e.x, e.y, e.z), ang = 2 * Math.atan2(s, e.w), g = s > 1e-9 ? ang / s : 0; this.lag = ang;
      const c = 1 / (1 + stiff * h) ** 2; this.a.set(e.x, e.y, e.z).multiplyScalar(g * stiff * stiff * h); this.spin.add(this.a).multiplyScalar(c).clampLength(0, most);
      const w = this.spin.length() * h; if (w > 1e-7) this.rig.premultiply(this.q.setFromAxisAngle(this.a.copy(this.spin).normalize(), w)).normalize();
    }
    this.frame();
    const slow = !this.calm && !this.grounded && this.air > .10 && this.clear > .45 ? .5 : 1; this.slow += (slow - this.slow) * (1 - Math.exp(-real * (slow < 1 ? 7 : 12)));
    this.dipV += (-this.dip * 260 - this.dipV * 26) * real; this.dip += this.dipV * real; this.dip = Math.max(-.014, Math.min(.014, this.dip));
    const sp = Math.min(1, this.speed / 2.2) * (this.grounded ? 1 : 0), ph = this.stride / this.strideLen() * Math.PI * 2, bob = this.calm ? 0 : sp * .0030 * Math.sin(ph) * (this.den ? .4 : 1), nod = this.calm ? 0 : sp * .0035 * Math.cos(ph);
    // the eye rides above the body, rounding off its corners
    this.nose.lerp(this.grounded ? this.up : this.view, 1 - Math.exp(-real * 11)).normalize(); const p = new THREE.Vector3().copy(this.c).addScaledVector(this.nose, .034 + this.dip * .8).addScaledVector(this.rf, this.den ? -.004 : .012);
    if (!this.at || this.eye.distanceTo(p) > .5) { this.at = p.clone(); this.vs.copy(this.v); }
    this.vs.lerp(this.a.copy(this.v).multiplyScalar(this.slow), 1 - Math.exp(-real * 11)); this.at.addScaledVector(this.vs, Math.min(real, .05)); this.at.lerp(p, 1 - Math.exp(-real * 13));
    this.eye.copy(this.at).addScaledVector(this.nose, bob); { const h = this.w.query(this.eye, .02); if (h.d < .020) { this.eye.addScaledVector(h.n, .020 - h.d); this.at.addScaledVector(h.n, .020 - h.d); } }
    const d = this.dir(new THREE.Vector3()).applyAxisAngle(this.b, nod), z = d.clone().negate(), x = new THREE.Vector3().crossVectors(this.view, z).normalize(), y = new THREE.Vector3().crossVectors(z, x); this.m.makeBasis(x, y, z); this.quat.setFromRotationMatrix(this.m);
  }
  strideLen() { return .13 + .055 * Math.min(4, this.speed); }
}
