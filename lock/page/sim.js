// Pin tumbler lock, simulated as forces. Units: mm, N, kg, s. 50,000 steps a second.
// Nothing here knows what "set" or "picked" means. Clicks, sets, false sets and oversets are what the contacts do.
{
const DT = 1 / 50000, R = 6.35, G = 9.81, ACC = 1000;      // N/kg -> mm/s2
const X0 = 5, PITCH = 3.96;                                // first pin, pin spacing
const SEAT = -1.05;                                        // where key pins rest (tip height)
const PLAY = .12, CH = .03, TAPER = .46;                    // chamber play, pin edge chamfer, spool lip chamfer
const KC = 300, KS = 90, MU = .17;                         // shear contact, stack contact stiffness (N/mm), friction
const LIP = .8, WAIST = 1.6, CUT = .42;                   // spool pin: lip, waist length, waist depth, tapered by TAPER
const DL = 4.6, SPR0 = 10.5, KSPR = .075, ROOM = 17.3;      // driver length, spring free length, rate, chamber top
const LOCKS = {
  warm: { name: 'Warm-up', drop: [1.15, 1.75, .8], tol: [.03, 0, .055], spool: [0, 0, 0] },
  five: { name: 'Five pins', drop: [1.5, .75, 1.95, 1.1, 1.7], tol: [.052, .0, .078, .026, .104], spool: [0, 0, 0, 0, 0] },
  spool: { name: 'Security pins', drop: [1.45, 1.9, .85, 1.75, 1.3], tol: [.026, .104, .0, .078, .052], spool: [0, 1, 0, 1, 1] } };
function shuffled(base, rnd) {
  const n = base.drop.length, o = [...Array(n).keys()].map(i => [rnd(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  const tol = []; o.forEach((p, k) => tol[p] = k * .026 + rnd() * .005);
  const spool = base.spool.slice().sort(() => rnd() - .5);
  return { name: base.name, tol, spool, drop: tol.map((_, i) => (spool[i] ? 1.3 : .7) + rnd() * (spool[i] ? .7 : 1.25)) }; }

class Lock {
  constructor(def) { this.def = def; this.n = def.drop.length; const n = this.n, F = () => new Float64Array(n);
    // zk: key pin top, zd: driver bottom, both measured from the shear line. drop: how far below it they start
    this.drop = def.drop; this.tol = def.tol; this.spool = def.spool; this.zk = F(); this.zd = F(); this.vk = F(); this.vd = F(); this.on = {}; this.bind = F(); this.dl = def.spool.map(s => DL);
    for (let i = 0; i < n; i++) this.zk[i] = this.zd[i] = -this.drop[i];
    this.keyLen = def.drop.map(d => R - d - SEAT); this.th = 0; this.w = 0; this.px = -7; this.pz = -2.4; this.pvx = this.pvz = 0; this.tx = -7; this.tz = -2.4; this.tension = 0; this.force = 0; this.fx = 0; this.t = 0; this.events = []; this.ball = 0; this.sh = 0; this.vs = 0; this.open = false; this.steps = 0; this.last = {}; this.torque = 0; }
  x(i) { return X0 + PITCH * i; }
  hit(k, i, v) { const id = k + i; if (Math.abs(v) < 9 || this.t - (this.last[id] ?? -1) < .02) return; this.last[id] = this.t; this.events.push({ t: this.t, k, i, v: Math.abs(v) }); }
  touch(k, i, pen, v) { const id = k + i; if (pen > 0) { if (!this.on[id]) { this.on[id] = 1; this.hit(k, i, v); } } else if (pen < -.004) this.on[id] = 0; }
  // one blocked rectangle at the shear line: lateral overlap a, way out upward b, way out downward c. Leaves by the shortest way.
  block(a, b, c, ch, ch2) { if (a <= 0 || b <= 0 || c <= 0) return null; const r = Math.SQRT1_2, e = (a + b - ch) * r, f = (a + c - ch2) * r; let p = a, nx = 1, nz = 0; if (b < p) { p = b; nx = 0; nz = 1; } if (c < p) { p = c; nx = 0; nz = -1; } if (e < p) { p = e; nx = r; nz = r; } if (f < p) { p = f; nx = r; nz = -r; } return p > 0 ? [p, nx, nz] : null; }
  step() { const { n, zk, zd, vk, vd } = this, x = R * this.th, vx = R * this.w; let Fx = 0; const MK = 3.5e-4, MD = 3e-4;
    // tip of the pick: a small mass on the springy steel between it and the hand
    const KH = 1.5, KL = 4, MP = .002; let pfz = Math.max(-7, Math.min(7, KH * (this.tz - this.pz))) - .09 * this.pvz, pfx = Math.max(-9, Math.min(9, KL * (this.tx - this.px))) - .14 * this.pvx, touch = 0;
    for (let i = 0; i < n; i++) { let fk = -MK * G, fd = -MD * G, gk = 0, gd = 0;
      // spring above the driver
      const len = ROOM - (R + zd[i] + DL); fd -= KSPR * (SPR0 - len) + (len < 2.3 ? 40 * (2.3 - len) : 0); fd -= 4e-4 * vd[i];
      // driver on key pin
      let p = zk[i] - zd[i]; if (p > 0) { const f = Math.max(0, KS * p + .007 * (vk[i] - vd[i])); fd += f; fk -= f; } this.touch('stack', i, p, vk[i] - vd[i]);
      // key pin on the ledge at the bottom of its chamber
      p = -this.drop[i] - zk[i]; if (p > 0) fk += Math.max(0, KS * p - .007 * vk[i]); this.touch('seat', i, p, vk[i]);
      // pick under the key pin: a rounded hook against a cone
      const d = this.px - this.x(i), ad = Math.abs(d); if (ad < 3) { const sl = ad < .45 ? 0 : ad < 2.2 ? .8 : 3, top = this.pz - (ad < .45 ? 0 : ad < 2.2 ? (ad - .45) * .8 : 1.4 + (ad - 2.2) * 3); p = top - (R + zk[i] - this.keyLen[i]); if (p > 0) { const c = 1 / Math.hypot(1, sl), f = Math.max(0, KS * p * c + .008 * (this.pvz - vk[i])); fk += f * c; pfz -= f * c; pfx += Math.sign(d) * f * sl * c; touch += f * c; } this.touch('pick', i, p, this.pvz - vk[i]); }
      // shear line: the turned plug squeezes whatever crosses it
      const X = x + this.tol[i] - PLAY, sp = this.spool[i]; let N = 0; const u = zd[i], deep = 99; let list;
      if (!sp) list = [[X, -u, deep, CH, 0]]; else list = [[X, -u, u + LIP, CH, TAPER], [X - CUT, -u - LIP, u + LIP + WAIST, 0, 0], [X, -u - LIP - WAIST, deep, TAPER, 0]];
      for (const q of list) { const b = this.block(q[0], q[1], q[2], q[3], q[4]); if (b) { const f = Math.max(0, KC * b[0] + .009 * (vx * b[1] - vd[i] * b[2])); fd += f * b[2]; Fx -= f * b[1]; gd += 2 * MU * f * b[1]; N += f; } }
      this.touch('ledge', i, X > CH * 1.2 && !(X < 0) ? -u : -1, vd[i]); 
      { const b = this.block(X, zk[i], deep, CH, 0); if (b) { const f = Math.max(0, KC * b[0] + .009 * (vx * b[1] + vk[i] * b[2])); fk -= f * b[2]; Fx -= f * b[1]; gk += 2 * MU * f * b[1]; N += f; } this.touch('over', i, X > CH ? zk[i] : -1, vk[i]); }
      this.touch('bind', i, N > .02 ? 1 : -1, vx); this.bind[i] += (N - this.bind[i]) * .002;
      gd += .012; gk += .006;
      // friction can stop a pin but never push it
      let v = vd[i] + fd / MD * ACC * DT, m = gd / MD * ACC * DT; vd[i] = Math.abs(v) <= m ? 0 : v - Math.sign(v) * m; v = vk[i] + fk / MK * ACC * DT; m = gk / MK * ACC * DT; vk[i] = Math.abs(v) <= m ? 0 : v - Math.sign(v) * m;
      zd[i] += vd[i] * DT; zk[i] += vk[i] * DT; }
    // keyway floor and roof for the pick
    if (this.pz < -2.5) pfz += 60 * (-2.5 - this.pz); if (this.pz > 2.3) pfz -= 60 * (this.pz - 2.3);
    this.pvz += pfz / MP * ACC * DT; this.pvx += pfx / MP * ACC * DT; this.pz += this.pvz * DT; this.px += this.pvx * DT; this.force += (touch - this.force) * .004;
    // plug, wrench and actuator, turned by the wrench
    const M = .02, drive = this.tension * 13 - (this.th > 0 ? .22 : 0); let F = drive + Fx - (.012 + (x > 1 ? .035 : 0)) * vx; if (this.th < 0) F += 200 * -x; if (this.th > 1.6) F -= 60 * R * (this.th - 1.6) + .1 * vx;
    let v = vx + F / M * ACC * DT, m = .1 / M * ACC * DT; v = Math.abs(v) <= m ? 0 : v - Math.sign(v) * m; this.w = v / R; this.th += this.w * DT; this.torque = drive * R;
    // the actuator's flats let the two balls drop inward, which frees the shackle
    const cam = Math.max(0, Math.min(1, (this.th - 1.05) / .4)); this.ball = cam * cam * (3 - 2 * cam); if (this.sh > 1) this.ball = 1;
    const free = this.ball > .85; { let f = 5 * (1 - this.sh / 26) - .004 * this.vs - .6; if (!free && this.sh < 1) f = -200 * this.sh - .05 * this.vs; if (this.sh > 11) f -= 80 * (this.sh - 11) + .06 * this.vs; this.vs += f / .045 * ACC * DT; this.sh += this.vs * DT; if (free && !this.open) { this.open = true; this.events.push({ t: this.t, k: 'open', i: 0, v: 300 }); } this.touch('stop', 0, this.sh - 11, this.vs); }
    this.t += DT; this.steps++; }
  run(sec) { const n = Math.round(sec / DT); for (let i = 0; i < n; i++) this.step(); }
  isSet(i) { return this.zd[i] > -.045 && R * this.th + this.tol[i] > PLAY && this.zk[i] < .02; }
  angle() { return this.th * 180 / Math.PI; } }
const api = { Lock, LOCKS, shuffled, DT, R, X0, PITCH, SEAT, DL, ROOM, SPR0, LIP, WAIST, CUT, TAPER };
if (typeof module !== 'undefined') module.exports = api; else self.SIM = api;
}
