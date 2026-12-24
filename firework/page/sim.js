// The physics. Runs on the CPU: every star is a burning ball with weight, drag and wind. Sparks and smoke are
// born here and then follow a closed-form path in the vertex shader. No drawing code in this file.
(() => {
  const { COL, TYPE, layout } = window.FW, G = 9.81, AIR = 1.2, INCH = .0254, TAU = Math.PI * 2;
  const R = Math.random, rn = () => { let u = 0; for (let i = 0; i < 4; i++) u += R(); return (u - 2) * 1.73; }, sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // --- the shell in flight ---
  const shell = s => { const d = s * INCH * .92, m = 850 * Math.PI / 6 * d ** 3; return { d, m, k: .5 * AIR * .42 * Math.PI / 4 * d * d / m }; };
  const climb = (s, v0) => { const { k } = shell(s); let v = v0, y = 2, t = 0; const h = 1 / 400; while (v > 0) { v -= (G + k * v * v) * h; y += v * h; t += h; } return [y, t]; };
  const height = s => 30.5 * 1.15 * s; // about 100 ft of height per inch of shell, a little over
  const spec = {}; for (const s of window.FW.SIZES) { let a = 20, b = 260; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; climb(s, m)[0] < height(s) ? a = m : b = m; } const [H, T] = climb(s, a); spec[s] = { v0: a, H, T, fuse: T * .93, vb: 36 * Math.pow(s, .48), r: .0030 + .00068 * s, T1: 1.25 + .19 * s }; }
  const CAP = 14000, F = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'r0', 'age', 'T', 'acc', 'seed', 'I', 'cr', 'cg', 'cb', 'g'];

  window.makeSim = function (opt) {
    const S = { t: 0, n: 0, shells: [], bursts: [], lights: [], wind: [2.2, 0, .6], ev: () => { }, gain: opt.gain || 1 };
    for (const f of F) S[f] = new Float32Array(CAP); const type = S.type = new Uint8Array(CAP), c1 = new Uint8Array(CAP), c2 = new Int8Array(CAP), bid = new Int32Array(CAP), kid = new Uint8Array(CAP);
    // ring buffers read by the renderer: 40 bytes a spark, 48 a puff
    const SN = S.SN = opt.sparks, sb = new ArrayBuffer(SN * 40), sf = new Float32Array(sb), su = new Uint8Array(sb); S.sparkBuf = su; S.head = 0; S.up = 0; S.alive = 0;
    const PN = S.PN = opt.puffs, pf = S.puffBuf = new Float32Array(PN * 12); pf.fill(-1e6); sf.fill(-1e6); S.ph = 0; S.pd = true;
    const b8 = v => v < 0 ? 0 : v > 1 ? 255 : v * 255 | 0;
    // kind: 0 cooling ember, 1 colored, 2 glitter
    const spark = (x, y, z, vx, vy, vz, t0, life, c, kind, size, gain) => { const i = S.head, o = i * 10, u = i * 40; sf[o] = x; sf[o + 1] = y; sf[o + 2] = z; sf[o + 3] = t0; sf[o + 4] = vx; sf[o + 5] = vy; sf[o + 6] = vz; sf[o + 7] = life; su[u + 32] = b8(Math.sqrt(c[0])); su[u + 33] = b8(Math.sqrt(c[1])); su[u + 34] = b8(Math.sqrt(Math.min(1, c[2]))); su[u + 35] = kind; su[u + 36] = b8(size); su[u + 37] = R() * 255; su[u + 38] = b8(gain); S.head = (i + 1) % SN; S.up++; };
    const puff = (x, y, z, vx, vy, vz, r0, r1, life, a, k = 1.1) => { const o = S.ph * 12; pf.set([x, y, z, S.t, vx, vy, vz, life, r0, r1, a, R()], o); pf[o + 11] = R() + k; S.ph = (S.ph + 1) % PN; S.pd = true; };
    const star = (b, x, y, z, vx, vy, vz, r0, T, ty, a, to, isKid, gn = 1) => { if (S.n >= CAP) return; const i = S.n++; S.x[i] = x; S.y[i] = y; S.z[i] = z; S.vx[i] = vx; S.vy[i] = vy; S.vz[i] = vz; S.r0[i] = r0; S.age[i] = 0; S.T[i] = T; S.acc[i] = R(); S.seed[i] = R(); S.I[i] = 0; type[i] = ty; c1[i] = a; c2[i] = to; bid[i] = b.id; kid[i] = isKid ? 1 : 0; S.g[i] = gn; b.live++; };
    const kill = i => { const j = --S.n; bmap.get(bid[i]).live--; if (i !== j) { for (const f of F) S[f][i] = S[f][j]; type[i] = type[j]; c1[i] = c1[j]; c2[i] = c2[j]; bid[i] = bid[j]; kid[i] = kid[j]; } };
    let ids = 0; const bmap = new Map();

    S.launch = (D, o = {}) => { const sp = spec[D.size], v = sp.v0 * Math.sqrt(D.lift) * (o.exact ? 1 : 1 + rn() * .006), an = o.lean || 0, aw = rn() * (o.exact ? .002 : .006);
      const s = { id: ++ids, D, x: o.x || 0, y: 2, z: o.z || 0, vx: v * Math.sin(an + aw), vy: v * Math.cos(an), vz: v * rn() * .003, age: 0, fuse: sp.fuse * D.fuse, k: shell(D.size).k, acc: 0, pa: 0, peak: 2, peakT: 0, spin: [rn(), rn(), rn()], tag: o.tag, quiet: o.quiet };
      S.shells.push(s); S.ev('lift', s.x, 2, s.z, D.size); const g = D.size / 6, gold = [1, .55, .2];
      for (let i = 0; i < 260 * S.gain; i++) { const a = R() * TAU, w = Math.abs(rn()) * .10, u = (10 + 60 * R()) * Math.sqrt(g); spark(s.x, 2.2, s.z, Math.cos(a) * w * u + s.vx * .2, u, Math.sin(a) * w * u, S.t, .15 + R() * .6, gold, 0, .5, .7); }
      for (let i = 0; i < 16; i++) { const u = R(); puff(s.x + rn() * .5, 2.5 + u * 3, s.z + rn() * .5, rn() * 2.2, 3 + u * 16, rn() * 2.2, .6, 6 + 5 * u * g, 9 + 5 * R(), .5); }
      S.bursts.push({ id: -1, flash: 1, t0: S.t, x: s.x, y: 4, z: s.z, lift: g, live: 0 }); return s; };

    // Packed position decides direction and speed: a star at the wall leaves fastest, one near the middle slowest.
    S.burst = s => { const { D } = s, sp = spec[D.size], V = sp.vb * Math.pow(D.burst, .6), blind = sst(1.3, 2, D.burst) * .8, b = { id: ++ids, t0: S.t, x: s.x, y: s.y, z: s.z, live: 0, flash: 1, size: D.size, lit: 0, all: 0, rad: 0, height: s.y, vy: s.vy, fuse: s.age, D, tag: s.tag, quiet: s.quiet }; bmap.set(b.id, b); S.bursts.push(b);
      let M; { const e = D.rope ? [rn() * .07, rn() * .07, rn() * .05] : [R() * TAU, R() * TAU, R() * TAU], [a, c, d] = e, ca = Math.cos(a), sa = Math.sin(a), cc = Math.cos(c), sc = Math.sin(c), cd = Math.cos(d), sd = Math.sin(d); M = [cc * cd, -cc * sd, sc, sa * sc * cd + ca * sd, -sa * sc * sd + ca * cd, -sa * cc, -ca * sc * cd + sa * sd, ca * sc * sd + sa * cd, ca * cc]; } b.M = M;
      // energy left in the case is what throws the stars, so a very full shell with weak powder opens small
      for (const q of layout(D)) { b.all++; if (R() < blind) continue; b.lit++; const ty = TYPE[q.type], v = V * ty.v * (1 + rn() * .022) * (q.k === 'draw' ? 1.12 : 1), [px, py, pz] = q.p, j = q.k === 'draw' ? .006 : .02, X = px + rn() * j, Y = py + rn() * j, Z = pz + rn() * j, x = M[0] * X + M[1] * Y + M[2] * Z, y = M[3] * X + M[4] * Y + M[5] * Z, z = M[6] * X + M[7] * Y + M[8] * Z, rr = D.size * INCH * .4;
        const small = q.k === 'inner' ? .86 : 1; star(b, s.x + x * rr, s.y + y * rr, s.z + z * rr, s.vx + x * v, s.vy + y * v, s.vz + z * v, sp.r * small * (q.type === 2 ? 1.05 : 1), sp.T1 * ty.T * small * (q.k === 'draw' ? 1.3 : 1) * (1 + rn() * .035), q.type, q.c, q.to, 0, q.k === 'draw' ? 2.8 : 1); }
      const g = D.size / 6; for (let i = 0; i < 420 * S.gain; i++) { const a = R() * TAU, u = R() * 2 - 1, w = Math.sqrt(1 - u * u), p = V * (.15 + .55 * R()); spark(s.x, s.y, s.z, Math.cos(a) * w * p, u * p, Math.sin(a) * w * p, S.t, .12 + R() * .55, [1, .62, .3], 0, .45, .6); }
      for (let i = 0; i < 34; i++) { const a = R() * TAU, u = R() * 2 - 1, w = Math.sqrt(1 - u * u), p = (10 + 34 * R()) * Math.sqrt(g); puff(s.x, s.y, s.z, Math.cos(a) * w * p + s.vx * .3, u * p + s.vy * .3, Math.sin(a) * w * p, 2.5 * g, (14 + 12 * R()) * g, 14 + 12 * R(), .34); }
      S.ev('burst', s.x, s.y, s.z, D.size, D.burst); if (S.onburst) S.onburst(b); return b; };

    const EMB = [1, .56, .20], step = h => { S.t += h; const [wx, , wz] = S.wind, t = S.t;
      for (let i = S.shells.length; i--;) { const s = S.shells[i], ux = s.vx - wx, uz = s.vz - wz, u = Math.hypot(ux, s.vy, uz), d = s.k * u; s.vx -= d * ux * h; s.vy -= (G + d * s.vy) * h; s.vz -= d * uz * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.age += h; if (s.y > s.peak) { s.peak = s.y; s.peakT = s.age; }
        s.acc += 520 * h * Math.min(1, .35 + Math.abs(s.vy) / 60) * S.gain; while (s.acc > 1) { s.acc--; const f = R() * h; spark(s.x - s.vx * f, s.y - s.vy * f, s.z - s.vz * f, s.vx * .12 + rn() * 2, s.vy * .12 + rn() * 2, s.vz * .12 + rn() * 2, t - f, .3 + R() * R() * 1.3, EMB, 0, .42, .55); }
        s.pa += h * 7; if (s.pa > 1) { s.pa = 0; puff(s.x, s.y, s.z, rn() * .6, s.vy * .06, rn() * .6, .5, 4, 8, .10); }
        if (s.age >= s.fuse) { S.shells.splice(i, 1); S.burst(s); } else if (s.y < 0) { S.shells.splice(i, 1); S.ev('splash', s.x, 0, s.z, s.D.size); for (let j = 0; j < 24; j++) puff(s.x + rn(), .5, s.z + rn(), rn() * 2, 6 + R() * 12, rn() * 2, .5, 2.5, 2.2, .5); if (S.ondud) S.ondud(s); } }
      const kd = .375 * AIR * .5 / 1700, gm = S.gain, { x, y, z, vx, vy, vz, r0, age, T, acc, seed, I, cr, cg, cb } = S;
      for (let i = S.n; i--;) { const a = age[i] += h, f = a / T[i], ty = type[i];
        if (f >= 1 || y[i] < 0) { if (f >= 1 && ty === 4) { S.pops++; for (let j = 0; j < 9 * gm; j++) spark(x[i], y[i], z[i], vx[i] * .3 + rn() * 11, vy[i] * .3 + rn() * 11, vz[i] * .3 + rn() * 11, t + R() * .28, .10 + R() * .28, [1, .82, .5], 2, .55, 1); S.ev('pop', x[i], y[i], z[i]); } kill(i); continue; }
        // the star burns from the outside in, so it gets lighter for its size and the air slows it more
        const r = r0[i] * (1 - .8 * f), ux = vx[i] - wx, uy = vy[i], uz = vz[i] - wz, d = kd / r * Math.sqrt(ux * ux + uy * uy + uz * uz); vx[i] -= d * ux * h; vy[i] -= (G + d * uy) * h; vz[i] -= d * uz * h; x[i] += vx[i] * h; y[i] += vy[i] * h; z[i] += vz[i] * h;
        if (ty === 5 && !kid[i] && f > .42) { const V = Math.hypot(vx[i], vy[i], vz[i]) || 1, n = [vx[i] / V, vy[i] / V, vz[i] / V], q = Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; let e = [n[1] * q[2] - n[2] * q[1], n[2] * q[0] - n[0] * q[2], n[0] * q[1] - n[1] * q[0]]; const l = Math.hypot(...e); e = e.map(v => v / l); const w = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]], ph = seed[i] * TAU, b = bmap.get(bid[i]); for (let k = 0; k < 4; k++) { const A = ph + k * TAU / 4, c = Math.cos(A) * 24, s = Math.sin(A) * 24; star(b, x[i], y[i], z[i], vx[i] * .6 + e[0] * c + w[0] * s, vy[i] * .6 + e[1] * c + w[1] * s, vz[i] * .6 + e[2] * c + w[2] * s, r0[i] * .72, T[i] * .5, 5, c1[i], c2[i], 1); } S.ev('snap', x[i], y[i], z[i]); kill(i); continue; }
        const mix = c2[i] >= 0 ? sst(.46, .54, f + (seed[i] - .5) * .05) : 0, A = COL[c1[i]].c, B = c2[i] >= 0 ? COL[c2[i]].c : A; cr[i] = A[0] + (B[0] - A[0]) * mix; cg[i] = A[1] + (B[1] - A[1]) * mix; cb[i] = A[2] + (B[2] - A[2]) * mix;
        let b = sst(0, .05, a) * (1 - sst(.86, 1, f)); if (ty === 2) b *= .30; else if (ty === 3) { const q = (a * (5 + seed[i] * 3) + seed[i] * 7) % 1; b *= f < .22 ? .5 : q < .26 ? 2.3 : .03; } else if (ty === 4) b *= .7; I[i] = b * S.g[i];
        const e = TYPE[ty].e; if (e && f < .97) { acc[i] += e * gm * S.budget * h * (kid[i] ? .7 : 1) * (ty === 2 ? 1 : sst(0, .08, a)); while (acc[i] > 1) { acc[i]--; const g = R() * h, sl = TYPE[ty].sl * (.35 + .65 * R()) * (kid[i] ? .8 : 1), j = ty === 2 ? .9 : 1.5, hot = c1[i] === 2 || ty === 4; const c = ty === 2 ? (c1[i] === 2 || c1[i] === 7 ? COL[c1[i]].c : [(cr[i] + 1) * .5, (cg[i] + .45) * .5, (cb[i] + .1) * .5]) : [cr[i], cg[i], cb[i]]; spark(x[i] - vx[i] * g, y[i] - vy[i] * g, z[i] - vz[i] * g, vx[i] * .16 + rn() * j, vy[i] * .16 + rn() * j, vz[i] * .16 + rn() * j, t - g, sl, c, ty === 2 ? (c1[i] === 7 ? 2 : 0) : hot ? 0 : 1, .4, ty === 2 ? .75 : .6); } }
        if (R() < h * .55) puff(x[i], y[i], z[i], vx[i] * .1, vy[i] * .1, vz[i] * .1, .8, 5 + 4 * R(), 9 + 6 * R(), .10);
      } };
    S.pops = 0; S.budget = 1;
    S.advance = dt => { S.up = 0; S.budget = Math.min(1, SN / 7 / Math.max(1, S.n * 60)) || 1; { let e = 0; for (let i = 0; i < S.n; i += 4) e += TYPE[type[i]].e * Math.max(.6, TYPE[type[i]].sl); S.budget = Math.min(1, SN * .8 / Math.max(1, e * 4 * S.gain * .7)); } const n = Math.max(1, Math.ceil(dt * 120 - 1e-6)); for (let i = 0; i < n; i++) step(dt / n);
      // one light per burst, at the middle of its burning stars, for smoke, water, city and haze
      const acc = new Map(); for (let i = 0; i < S.n; i++) { let a = acc.get(bid[i]); if (!a) acc.set(bid[i], a = [0, 0, 0, 0, 0, 0, 0]); const b = S.I[i], w = b + .02; a[0] += S.x[i] * w; a[1] += S.y[i] * w; a[2] += S.z[i] * w; a[3] += w; a[4] += S.cr[i] * b; a[5] += S.cg[i] * b; a[6] += S.cb[i] * b; }
      S.lights = []; for (const b of S.bursts) { const e = S.t - b.t0, fl = Math.exp(-e * (b.lift ? 9 : 11)) * (b.lift ? 60 * b.lift : 240 * (b.size / 6) ** 1.5), a = acc.get(b.id); let L = { x: b.x, y: b.y, z: b.z, r: 6, c: [fl, fl * .72, fl * .42] }; if (a) { L.x = a[0] / a[3]; L.y = a[1] / a[3]; L.z = a[2] / a[3]; L.c[0] += a[4]; L.c[1] += a[5]; L.c[2] += a[6]; }
        L.I = L.c[0] + L.c[1] + L.c[2]; if (L.I > .3) S.lights.push(L); b.L = L; }
      for (let i = 0; i < S.n; i++) { const b = bmap.get(bid[i]); if (b && b.L) { const d = (S.x[i] - b.L.x) ** 2 + (S.y[i] - b.L.y) ** 2 + (S.z[i] - b.L.z) ** 2; b.r2 = Math.max(b.r2 || 0, d); if (S.I[i] > .02) b.rad = Math.max(b.rad, d); } }
      for (const b of S.bursts) { b.L.r = 6 + .6 * Math.sqrt(b.r2 || 0); b.r2 = 0; }
      S.bursts = S.bursts.filter(b => { const k = b.live > 0 || S.t - b.t0 < 1.2; if (!k) { bmap.delete(b.id); if (b.size && S.ondone) S.ondone(b); } return k; }); S.lights.sort((a, b) => b.I - a.I); };
    S.busy = () => S.n > 0 || S.shells.length > 0;
    S.clear = () => { S.n = 0; S.shells = []; S.bursts = []; S.lights = []; bmap.clear(); for (let i = 0; i < SN; i++) sf[i * 10 + 3] = -1e6; for (let i = 0; i < PN; i++) pf[i * 12 + 3] = -1e6; S.pd = true; S.all = true; };
    return S; };
  window.SPEC = spec;
})();
