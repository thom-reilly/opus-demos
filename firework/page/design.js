// What a shell is made of: colors, star types, presets, and the short code used in shared links.
(() => {
  // c = light it gives off (linear), d = the tint used on the bench. Real unlit stars are dull gray.
  const COL = [
    { n: 'Red', m: 'strontium', c: [1, .055, .03], d: [.62, .07, .05] },
    { n: 'Orange', m: 'calcium', c: [1, .25, .02], d: [.72, .24, .04] },
    { n: 'Gold', m: 'charcoal, iron', c: [1, .47, .12], d: [.52, .33, .12] },
    { n: 'Yellow', m: 'sodium', c: [1, .78, .07], d: [.80, .62, .08] },
    { n: 'Green', m: 'barium', c: [.09, 1, .15], d: [.08, .44, .13] },
    { n: 'Blue', m: 'copper', c: [.10, .24, 1.35], d: [.05, .16, .60] },
    { n: 'Purple', m: 'strontium, copper', c: [.62, .09, 1.15], d: [.32, .09, .50] },
    { n: 'White', m: 'magnesium, aluminium', c: [.95, .97, 1.05], d: [.70, .70, .68] }];
  // v = speed out of the shell, T = burn time, against a plain star. e = sparks per second. sl = spark life in seconds
  const TYPE = [
    { n: 'Clean', k: 'clean', v: 1, T: 1, e: 0, sl: 0, h: 'A colored dot, no trail. Makers call the burst a peony.' },
    { n: 'Trail', k: 'trail', v: 1, T: 1.12, e: 260, sl: 1.1, h: 'Drags a line of sparks behind it, like a chrysanthemum.' },
    { n: 'Willow', k: 'willow', v: .80, T: 2.0, e: 240, sl: 3.4, h: 'Charcoal that burns long and slow, and droops.' },
    { n: 'Strobe', k: 'strobe', v: .92, T: 1.7, e: 0, sl: 0, h: 'Burns in pulses, so it blinks on the way down.' },
    { n: 'Crackle', k: 'crackle', v: .98, T: .95, e: 70, sl: .5, h: 'Each star ends in a cluster of loud pops.' },
    { n: 'Split', k: 'split', v: .95, T: 1.2, e: 150, sl: .6, h: 'Breaks into four partway out. Makers call it a crossette.' }];
  const SIZES = [3, 4, 5, 6, 8, 10, 12], COUNT = { 3: 110, 4: 144, 5: 180, 6: 230, 8: 300, 10: 390, 12: 480 };
  const HN = 150, GA = Math.PI * (3 - Math.sqrt(5));
  // n points spread evenly over half a ball. z points at the crowd; the other half of the shell is the mirror image.
  const hemi = n => Array.from({ length: n }, (_, i) => { const z = -(i + .55) / n, r = Math.sqrt(1 - z * z), a = i * GA; return [r * Math.cos(a), r * Math.sin(a), z]; });
  const canon = hemi(HN), cache = {};
  const near = n => cache[n] || (cache[n] = hemi(n).map(p => { let b = 0, bd = 9; canon.forEach((q, i) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < bd) { bd = d; b = i; } }); return b; }));
  const layer = (type, col, to = -1) => ({ type, to, on: true, col: new Array(HN).fill(col) });
  const none = () => ({ ...layer(0, 0), on: false });
  const paint = (L, f) => { L.col = canon.map((p, i) => f(p, i)); return L; };
  // Drawings: strokes of points in a unit circle, resampled so stars sit a fixed distance apart
  const resample = (pts, gap) => { const o = [pts[0]]; let q = pts[0], left = gap; for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i], d = Math.hypot(x - q[0], y - q[1]); while (d >= left && d > 0) { const f = left / d; q = [q[0] + (x - q[0]) * f, q[1] + (y - q[1]) * f]; o.push(q); d = Math.hypot(x - q[0], y - q[1]); left = gap; } left -= d; q = [x, y]; } return o; };
  const curve = (f, n = 200) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const arc = (cx, cy, rx, ry, a, b) => curve(t => { const u = (a + (b - a) * t) * Math.PI / 180; return [cx + rx * Math.cos(u), cy + ry * Math.sin(u)]; });
  const GAP = .068, DMAX = 260;
  const draw = (type, list) => ({ type, to: -1, on: true, pts: list.flatMap(([c, s, g]) => resample(s, g || GAP).map(p => [p[0], p[1], c])) });
  const noDraw = () => ({ type: 0, to: -1, on: false, pts: [] });
  const heart = (k = .052, y0 = .10) => curve(t => { const a = t * 2 * Math.PI; return [k * 16 * Math.sin(a) ** 3, y0 + k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; });
  // One-stroke letters on a 4 x 6 grid, for writing words in stars
  const GL = { H: '0006 4046 0343', I: '2026', L: '060040', M: '0006234640', N: '00064046', T: '0646 2620', V: '062046', W: '0610233046', X: '0046 0640', Y: '0623 4623 2320', Z: '06460040' };
  const line = s => s.trim().split(' ').map(t => { const o = []; for (let i = 0; i + 1 < t.length; i += 2) o.push([+t[i] / 4, +t[i + 1] / 6]); return o; });
  const oval = (a, b, cx = .5, cy = .5, rx = .5, ry = .5) => arc(cx, cy, rx, ry, a, b);
  const GLY = { ...Object.fromEntries(Object.entries(GL).map(([k, v]) => [k, line(v)])), A: [[[0, 0], [.5, 1], [1, 0]], [[.2, .36], [.8, .36]]], B: [[[0, .5], [0, 0], [.6, 0], [1, .12], [1, .38], [.6, .5], [0, .5], [0, 1], [.6, 1], [.9, .88], [.9, .62], [.6, .5]]], C: [oval(50, 310)], D: [[[0, 0], [0, 1], [.5, 1], [.9, .8], [1, .5], [.9, .2], [.5, 0], [0, 0]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[.2, .5], [.8, .5]]], F: [[[1, 1], [0, 1], [0, 0]], [[.2, .5], [.8, .5]]], G: [[...oval(50, 340), [1, .42], [.6, .42]]], J: [[[.9, 1], [.9, .25], [.65, 0], [.25, 0], [0, .22]]], K: [[[0, 1], [0, 0]], [[1, 1], [.12, .5], [1, 0]]], O: [oval(90, 450)], P: [[[0, 0], [0, 1], [.7, 1], [1, .87], [1, .62], [.7, .48], [.14, .48]]], Q: [oval(90, 450), [[.65, .25], [1.02, -.04]]], R: [[[0, 0], [0, 1], [.7, 1], [1, .87], [1, .62], [.7, .48], [.14, .48]], [[.6, .38], [1, 0]]], S: [[...arc(.5, .75, .5, .25, 30, 270), ...arc(.5, .25, .5, .25, 90, -150)]], U: [[[0, 1], [0, .28], [.2, .03], [.5, 0], [.8, .03], [1, .28], [1, 1]]], 0: [oval(90, 450)], 1: [[[.2, .8], [.55, 1], [.55, 0]]], 2: [[...arc(.5, .72, .48, .28, 165, -35), [0, 0], [1, 0]]], 3: [[...arc(.45, .75, .45, .25, 150, -80), ...arc(.45, .26, .52, .26, 80, -150)]], 4: [[[.75, 0], [.75, 1], [0, .32], [1, .32]]], 5: [[[.95, 1], [.12, 1], [.06, .56], ...arc(.45, .32, .52, .32, 115, -150)]], 6: [[[.85, 1], [.3, .72], ...arc(.5, .3, .5, .3, 160, -200)]], 7: [[[0, 1], [1, 1], [.35, 0]]], 8: [arc(.5, .75, .42, .25, 270, -90), arc(.5, .25, .5, .25, 70, -250)], 9: [[...arc(.5, .7, .5, .3, -20, 340), [.7, .2], [.2, 0]]], '!': [[[.5, 1], [.5, .34]], [[.5, 0], [.5, .001]]], '&': [[[1, 0], [.15, .75], [.35, 1], [.65, .8], [0, .25], [.3, 0], [.65, .06], [1, .42]]], '-': [[[.1, .5], [.9, .5]]] };
  const write = (text, col) => { const t = text.toUpperCase().replace(/[^A-Z0-9!& -]/g, '').slice(0, 7).trim(); if (!t) return null; const n = t.length, cw = .62, gp = .34, W = n * cw + (n - 1) * gp, k = Math.min(.80, 2 * .93 / Math.hypot(W, 1)), g = Math.max(.037, Math.min(GAP, k * .11)), o = []; [...t].forEach((ch, i) => { const w = ch === 'M' || ch === 'W' ? 1.2 : ch === 'I' || ch === '!' || ch === '1' ? .7 : 1; for (const s of GLY[ch] || []) for (const p of resample(s.map(q => [(i * (cw + gp) - W / 2 + cw / 2 + (q[0] - .5) * cw * w) * k, (q[1] - .5) * k]), g)) if (o.length < DMAX) { const f = Math.hypot(p[0], p[1]) ** .16; o.push([p[0] * f, p[1] * f, typeof col === 'number' ? col : col[i % col.length]]); } }); return o; };
  const star5 = () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .36 : .88; return [r * Math.cos(a), r * Math.sin(a)]; });
  const base = o => ({ size: 6, fuse: 1, burst: 1, lift: 1, rope: true, outer: none(), inner: none(), draw: noDraw(), ...o });
  const PRE = {
    peony: ['Peony', () => base({ outer: layer(0, 0, 5), inner: layer(0, 7) })],
    chrys: ['Chrysanthemum', () => base({ size: 8, outer: layer(1, 6), inner: layer(1, 3) })],
    willow: ['Willow', () => base({ size: 10, outer: layer(2, 2) })],
    y2027: ['2027', () => base({ size: 8, draw: { type: 0, to: -1, on: true, pts: write('2027', 2) } })],
    heart: ['Heart', () => base({ draw: draw(0, [[0, heart()]]) })],
    smile: ['Smiley', () => base({ draw: draw(0, [[3, arc(0, 0, .86, .86, 90, 450)], [5, arc(-.3, .26, .08, .14, 90, 450), .09], [5, arc(.3, .26, .08, .14, 90, 450), .09], [0, arc(0, -.02, .52, .5, 200, 340)]]) })],
    saturn: ['Saturn', () => base({ inner: layer(0, 1, 0), draw: draw(1, [[5, curve(t => { const a = t * 2 * Math.PI, x = .95 * Math.cos(a), y = .26 * Math.sin(a), c = Math.cos(.35), s = Math.sin(.35); return [x * c - y * s, x * s + y * c]; }), .05]]) })],
    split: ['Crossette', () => base({ size: 8, outer: layer(5, 4) })],
    crackle: ['Crackle', () => base({ size: 6, outer: layer(4, 2), inner: layer(0, 0) })],
    strobe: ['Strobe', () => base({ size: 8, outer: layer(3, 7), inner: layer(1, 5) })],
    halves: ['Half and half', () => base({ size: 8, outer: paint(layer(1, 0), p => p[0] < 0 ? 0 : 5) })],
    star: ['Star', () => base({ size: 8, outer: layer(3, 7), draw: draw(1, [[4, star5()]]) })]
  };
  // Shared-link code: only letters and digits
  const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', q = (x, a, b) => A[Math.max(0, Math.min(61, Math.round((x - a) / (b - a) * 61)))], uq = (c, a, b) => a + A.indexOf(c) / 61 * (b - a);
  const rle = a => { let o = ''; for (let i = 0; i < a.length;) { let n = 1; while (n < 61 && a[i + n] === a[i]) n++; o += A[a[i]] + A[n]; i += n; } return o; };
  const encode = D => { const L = l => l.on ? A[l.type + 1] + A[l.to + 1] + rle(l.col) : '0'; return 'f1' + A[SIZES.indexOf(D.size)] + q(D.fuse, .4, 1.9) + q(D.burst, .4, 2) + q(D.lift, .4, 1.3) + (D.rope ? 1 : 0) + L(D.outer) + L(D.inner) + (D.draw.on && D.draw.pts.length ? A[D.draw.type + 1] + A[D.draw.to + 1] + D.draw.pts.map(p => q(p[0], -1, 1) + q(p[1], -1, 1) + A[p[2]]).join('') : '0'); };
  const decode = s => { try { if (!/^f1[0-9A-Za-z]{8,1400}$/.test(s)) return null; let i = 2; const g = () => { if (i >= s.length) throw 0; return s[i++]; }, idx = (c, n) => { const v = A.indexOf(c); if (v < 0 || v >= n) throw 0; return v; };
    const D = base({}); D.size = SIZES[idx(g(), 7)]; D.fuse = uq(g(), .4, 1.9); D.burst = uq(g(), .4, 2); D.lift = uq(g(), .4, 1.3); D.rope = g() === '1';
    for (const k of ['outer', 'inner']) { const t = idx(g(), 7); if (!t) continue; const l = layer(t - 1, 0, idx(g(), 9) - 1); l.col = []; while (l.col.length < HN) { const c = idx(g(), 8), n = idx(g(), 62); if (!n) throw 0; for (let j = 0; j < n; j++) l.col.push(c); } l.col.length = HN; D[k] = l; }
    const t = idx(g(), 7); if (t) { D.draw = { type: t - 1, to: idx(g(), 9) - 1, on: true, pts: [] }; while (i < s.length && D.draw.pts.length < DMAX) { const x = uq(g(), -1, 1), y = uq(g(), -1, 1); D.draw.pts.push([x, y, idx(g(), 8)]); } } return D; } catch (e) { return null; } };
  // Every star in the shell: where it sits (unit ball), which layer, color, type
  const INNER = .46;
  const layout = D => { const o = [], N = COUNT[D.size]; for (const [k, r, n] of [['outer', 1, N / 2 | 0], ['inner', INNER, Math.round(N * .16)]]) { const L = D[k]; if (!L.on) continue; const h = hemi(n), nr = near(n); for (const s of [1, -1]) h.forEach((p, i) => o.push({ p: [p[0] * r, p[1] * r, p[2] * r * s], c: L.col[nr[i]], to: L.to, type: L.type, k, i: nr[i] })); } if (D.draw.on) for (const p of D.draw.pts) o.push({ p: [p[0], p[1], 0], c: p[2], to: D.draw.to, type: D.draw.type, k: 'draw' }); return o; };
  const rnd = a => a[Math.random() * a.length | 0];
  const surprise = () => { const c = () => Math.random() * 8 | 0, D = base({ size: rnd([5, 6, 8, 8, 10]) }), L = () => { const a = c(), b = c(), l = layer(rnd([0, 1, 1, 2, 3, 4, 5]), a, Math.random() < .3 ? c() : -1), w = Math.random(), k = rnd([3, 4, 5, 6]); return w < .45 ? l : w < .65 ? paint(l, p => p[0] < 0 ? a : b) : w < .85 ? paint(l, p => Math.sin(Math.atan2(p[1], p[0]) * k) > 0 ? a : b) : paint(l, p => Math.hypot(p[0], p[1]) > .72 ? a : b); }; D.outer = L(); if (Math.random() < .65) D.inner = L(); return D; };
  const copy = D => ({ ...D, outer: { ...D.outer, col: [...D.outer.col] }, inner: { ...D.inner, col: [...D.inner.col] }, draw: { ...D.draw, pts: D.draw.pts.map(p => [...p]) } });
  window.FW = { COL, TYPE, SIZES, COUNT, HN, canon, hemi, layer, paint, base, PRE, draw, GAP, DMAX, resample, encode, decode, layout, surprise, copy, INNER, write };
})();
