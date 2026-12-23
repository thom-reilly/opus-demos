// The walker: feet on the ground, trunks in the way, eyes at 1.65 metres.
import * as THREE from 'three';
import { groundZ } from './world.js';
import { EDGE } from './jay.js';

const Z = new THREE.Vector3(0, 0, 1), V = () => new THREE.Vector3(), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k, dt) => 1 - Math.exp(-k * dt), EYE = 1.65, WIDE = .24;

export class Human {
  constructor(world, calm) {
    this.w = world; this.calm = calm; this.kindOf = 'human'; this.c = V(); this.v = V(); this.eye = V(); this.quat = new THREE.Quaternion(); this.f = new THREE.Vector3(1, 0, 0); this.rf = this.f; this.view = Z.clone(); this.up = this.view; this.yaw = 0; this.pitch = 0;
    this.events = []; this.slow = 1; this.den = 0; this.tip = 0; this.kind = 'leaf'; this.speed = 0; this.grounded = true; this.stride = 0; this.lag = 0; this.vz = 0; this.stoop = 0; this.p = V(); this.want = V(); this.home();
  }
  home() { this.place([3.6, -3.1, 0], [-.72, .60, 0]); this.pitch = .16; }
  place(c, f) { this.c.set(c[0], c[1], 0); this.v.set(0, 0, 0); this.vz = 0; this.yaw = Math.atan2(f[1], f[0]); this.head(); for (let i = 0; i < 12; i++) this.clear(); this.c.z = this.floor(); this.z = this.c.z; this.grounded = true; this.camera(.016); }
  look(dx, dy) { this.yaw -= dx; this.pitch = clamp(this.pitch - dy, -1.4, 1.4); this.head(); }
  head() { this.f.set(Math.cos(this.yaw), Math.sin(this.yaw), 0); }
  dir(o) { const c = Math.cos(this.pitch); return o.set(this.f.x * c, this.f.y * c, Math.sin(this.pitch)); }
  // the ground, or the top of a log low enough to step on
  floor() {
    const g = groundZ(this.c.x, this.c.y), p = this.p.set(this.c.x, this.c.y, g + .42); this.kind = 'leaf';
    for (let i = 0; i < 14 && p.z > g + .02; i++) { const h = this.w.query(p, .01); if (h.r > .03 && h.r < .2 && Math.abs(h.ax.z) < .6 && h.d < .012) { this.kind = 'claw'; return p.z; } p.z -= h.r > 5 ? Math.max(.03, h.d * .9) : Math.max(.02, h.d * .8); } return g;
  }
  // round the trunks, not through them
  clear() { for (const z of [.4, 1.2]) { this.p.set(this.c.x, this.c.y, groundZ(this.c.x, this.c.y) + z); const h = this.w.query(this.p, .01); if (h.d < WIDE && h.r > .022 && h.r < 5 && Math.abs(h.ax.z) > .6) { const l = Math.hypot(h.n.x, h.n.y) || 1, nx = h.n.x / l, ny = h.n.y / l, q = WIDE - h.d; this.c.x += nx * q; this.c.y += ny * q; const vn = this.v.x * nx + this.v.y * ny; if (vn < 0) { this.v.x -= nx * vn; this.v.y -= ny * vn; } } } }
  update(real, input) {
    this.events.length = 0; const dt = Math.min(real, .05), push = Math.min(1, Math.hypot(input.x, input.y)); this.head(); this.stoop = Math.max(0, this.stoop - real / 1.45);
    const go = this.want.copy(this.f).multiplyScalar(input.y).add(V().crossVectors(this.f, Z).multiplyScalar(input.x)); if (push > 0) go.normalize().multiplyScalar((input.run ? 3.6 : 1.75) * push * (input.y < -.1 ? .7 : 1) * (this.stoop > 0 ? .35 : 1)); this.v.lerp(go, ease(this.grounded ? 7 : 1.5, dt)); this.v.z = 0;
    const n = Math.max(1, Math.ceil(this.v.length() * dt / .05)); for (let i = 0; i < n; i++) { this.c.addScaledVector(this.v, dt / n); this.clear(); } const R = Math.hypot(this.c.x - 3, this.c.y); if (R > EDGE) { this.c.x = 3 + (this.c.x - 3) / R * EDGE; this.c.y *= EDGE / R; }
    const fl = this.floor(); if (input.jump && this.grounded) { this.vz = 2.9; this.grounded = false; this.events.push({ type: 'step', kind: this.kind, side: 0, speed: 2, heavy: 1 }); } input.jump = false;
    if (!this.grounded) { this.vz -= 9.81 * dt; this.c.z += this.vz * dt; if (this.c.z <= fl) { this.c.z = fl; this.grounded = true; this.events.push({ type: 'land', kind: this.kind, hit: 2.4, fall: .4, air: .5, heavy: 1 }); } } else this.c.z = fl;
    this.speed = this.v.length(); const was = Math.floor(this.stride / this.strideLen()); if (this.grounded) this.stride += this.speed * dt; const now = Math.floor(this.stride / this.strideLen()); if (now !== was && this.speed > .3) this.events.push({ type: 'step', kind: this.kind, side: now % 2 ? 1 : -1, speed: this.speed * .5, heavy: 1 });
    this.camera(real);
  }
  strideLen() { return this.speed > 2.4 ? 1.15 : .74; }
  camera(real) {
    this.z += (this.c.z - this.z) * (this.grounded ? ease(9, real) : 1); const go = this.calm ? 0 : Math.min(1, this.speed / 1.6) * (this.grounded ? 1 : 0), ph = this.stride / this.strideLen() * Math.PI, dip = Math.sin(Math.PI * Math.pow(this.stoop, 1)); const side = V().crossVectors(this.f, Z);
    this.eye.set(this.c.x, this.c.y, this.z + EYE - dip * dip * .72 - go * .016 * Math.abs(Math.sin(ph))).addScaledVector(side, go * .010 * Math.sin(ph)).addScaledVector(this.f, dip * .15);
    const d = this.dir(V()), z = d.clone().negate(), x = V().crossVectors(Z, z).normalize(), y = V().crossVectors(z, x); this.quat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }
}
