// Lightning. The electric field is solved from the charge the storm has separated. Where it passes the strength
// at which air of that density breaks down, a leader starts there and feels its way both up and down the field.
class Electric {
  constructor() { this.n = 20; this.m = 25; this.h = 600; this.phi = new Float32Array(20 * 25 * 20); this.q = new Float32Array(10000); this.E = 0; }
  id(i, j, k) { return (j * 20 + k) * 20 + i; }
  // charge from the coarse read-back, then successive over-relaxation of Poisson's equation (ground at 0 volts)
  solve(cb, it = 14) { this.cb = cb; const { q, phi } = this, n = 20, m = 25, s = this.h * this.h / 8.854e-12 * 1e-9; for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) q[(j * n + k) * n + i] = cb[(((j / 5 | 0) * n + k) * 100 + (j % 5) * n + i) * 4] * s;
    for (let t = 0; t < it; t++) for (let c = 0; c < 2; c++) for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) for (let i = (j + k + c) & 1; i < n; i += 2) { const o = (j * n + k) * n + i, p = phi[o];
      const sum = (i ? phi[o - 1] : p * .7) + (i < n - 1 ? phi[o + 1] : p * .7) + (k ? phi[o - n] : p * .7) + (k < n - 1 ? phi[o + n] : p * .7) + (j ? phi[o - n * n] : -p) + (j < m - 1 ? phi[o + n * n] : p * .7);
      phi[o] = p + 1.75 * ((sum + q[o]) / 6 - p); } }
  pot(x, y, z) { const { phi } = this, c = (v, a) => Math.max(0, Math.min(a - 1.001, v / 600 - .5)), a = c(x, 20), b = c(y, 25), d = c(z, 20), i = a | 0, j = b | 0, k = d | 0, u = a - i, v = b - j, w = d - k, f = (i, j, k) => phi[(j * 20 + k) * 20 + i]; const L = (j) => (f(i, j, k) * (1 - u) + f(i + 1, j, k) * u) * (1 - w) + (f(i, j, k + 1) * (1 - u) + f(i + 1, j, k + 1) * u) * w; const r = L(j) * (1 - v) + L(j + 1) * v; return y < 300 ? r * Math.max(y, 0) / 300 : r; }
  grad(x, y, z) { const e = 350; return [(this.pot(x + e, y, z) - this.pot(x - e, y, z)) / (2 * e), (this.pot(x, y + e, z) - this.pot(x, Math.max(0, y - e), z)) / (Math.min(y, e) + e), (this.pot(x, y, z + e) - this.pot(x, y, z - e)) / (2 * e)]; }
  // strongest field relative to the break-even strength, 201.7 kV/m at the ground falling with air density (Marshall et al. 1995)
  strongest() { const { phi } = this, n = 20; let b = 0, at = null; const hot = this.hot = []; for (let j = 1; j < 23; j++) for (let k = 2; k < 18; k++) for (let i = 2; i < 18; i++) { const o = (j * n + k) * n + i, E = Math.hypot(phi[o + 1] - phi[o - 1], phi[o + n] - phi[o - n], phi[o + n * n] - phi[o - n * n]) / 1200, r = E / (201700 * Math.exp(-(j + .5) * 600 / 8400)); if (r > .95) hot.push([i + .5, j + .5, k + .5].map(v => v * 600)); if (r > b) { b = r; at = [i + .5, j + .5, k + .5].map(v => v * 600); this.E = E; } } this.ratio = b; this.at = at; return b; }
  cloudy(p) { const i = Math.min(19, p[0] / 600 | 0), j = Math.min(24, p[1] / 600 | 0), k = Math.min(19, p[2] / 600 | 0), o = (((j / 5 | 0) * 20 + k) * 100 + (j % 5) * 20 + i) * 4; return this.cb[o + 1] + this.cb[o + 3] > .03; }
  strike(rnd) { const H = this.hot, o = H.length ? H[Math.floor(rnd() * H.length)] : this.at, seg = [], ends = { ground: null }; if (!o) return null; const v0 = this.pot(...o), nrm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, R3 = () => nrm([rnd() - .5, rnd() - .5, rnd() - .5]);
    for (const sg of [1, -1]) { // +1 is the negative leader (climbs the potential), -1 the positive one
      const g0 = nrm(this.grad(...o)).map(x => x * sg), tips = [{ p: o, d: g0, t: 0, main: 1, s: 0 }]; let c = 0; while (tips.length && c++ < 700) { const a = tips.shift(); let { p, d } = a; const g = nrm(this.grad(...p)).map(x => x * sg), out = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], ol = Math.hypot(...out) || 1, r = R3(), st = 130 + 90 * rnd();
        d = nrm([0, 1, 2].map(i => .9 * d[i] + .22 * g[i] + .24 * out[i] / ol + .68 * r[i])); const e = [0, 1, 2].map(i => p[i] + d[i] * st), rr = Math.hypot(e[0] - 6000, e[2] - 6000); if (rr > 5600 || e[1] > 13500) continue; if (e[1] > 4500 && !this.cloudy(e) && rnd() < .5) continue; // leaders rarely leave the cloud up here
        const gap = (this.pot(...e) - v0) * sg; // how much voltage is left to drive the tip
        const hit = e[1] < 60; if (hit) e[1] = 0; seg.push({ a: p, b: e, t: a.t, w: a.main, s: a.s }); if (hit) { if (!ends.ground) ends.ground = e; continue; }
        if (gap < 2e6 && a.t > 8) continue; if (a.t > (a.main > .9 ? 110 : a.s + 7 + 16 * a.main)) continue;
        tips.push({ p: e, d, t: a.t + 1, main: a.main, s: a.s }); if (rnd() < (a.main > .9 ? .16 : .09) && tips.length < 9) { const b = R3(); tips.push({ p: e, d: nrm(d.map((x, i) => x + .9 * b[i])), t: a.t + 1, main: a.main * (.35 + .35 * rnd()), s: a.t + 1 }); } } }
    // light up the path that reached the ground: walk back from the strike point
    if (ends.ground) { let q = ends.ground; for (let i = seg.length - 1; i >= 0; i--) if (seg[i].b === q) { seg[i].w = 1.6; q = seg[i].a; } }
    const pts = []; if (!seg.length) return null; for (let i = 0; i < 24; i++) pts.push([...seg[Math.floor(i * seg.length / 24)].b, 1]); return { seg, pts, ground: ends.ground, from: o }; }
}
