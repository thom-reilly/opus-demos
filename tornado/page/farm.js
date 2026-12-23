// The farm: every shingle, board, stud wall, truss, post and branch, what holds it up, and the wind speed
// its joints are sized for (mph). Values follow the damage tables of the Enhanced Fujita scale.
window.makeFarm = function () {
  const F = { PANEL: 1, CLAD: 2, FRAME: 4, DRAG: 8, SOFT: 16, FRAGILE: 32, LOOSE: 64, ROUND: 128, FIXED: 256, NOHIT: 512, SPIN: 1024, BRACED: 2048, BRACE: 4096 };
  const MAT = { concrete: 0, siding: 1, shingle: 2, plywood: 3, stud: 4, wood: 5, redwood: 6, whitewood: 7, metal: 8, brick: 9, glass: 10, leaf: 11, bark: 12, hay: 13, paint: 14, rubber: 15, wall: 16, fabric: 17, darkmetal: 18, tin: 19 };
  const P = [], flex = [], meshes = { box: null, cyl: null, wheel: null, bale: null, leaf: null, trunk: null, stud: null, studwin: null, window: null, door: null, truss: null, arch: null, truck: null, tractor: null, blade: null };
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R();
  const qa = (x, y, z, t) => { const s = Math.sin(t / 2); return [x * s, y * s, z * s, Math.cos(t / 2)]; };
  const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const rot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
  const I = [0, 0, 0, 1], Y = t => qa(0, 1, 0, t), X = t => qa(1, 0, 0, t), Z = t => qa(0, 0, 1, t);
  let fr = { o: [0, 0, 0], q: I };
  const frame = (x, z, yaw, f) => { fr = { o: [x, 0, z], q: Y(yaw) }; f(); fr = { o: [0, 0, 0], q: I }; };
  const world = v => { const r = rot(fr.q, v); return [r[0] + fr.o[0], r[1] + fr.o[1], r[2] + fr.o[2]]; };
  // piece: part name, mesh, material, centre, half size, options
  const add = (part, mesh, mat, x, h, o = {}) => {
    const v = 8 * h[0] * h[1] * h[2], s = [...h].sort((a, b) => b - a), f = o.f || 0;
    P.push({ part, mesh, mat: MAT[mat], x: world(x), q: qm(fr.q, o.q || I), h, m: o.m || v * (o.rho || 550), area: o.a || 4 * s[0] * s[1], cd: o.cd || 1.2, vf: o.v || 0, f, bld: o.b || 0, flex: o.flex ?? -1, sup: [0, 1, 2, 3].map(k => o.s && o.s[k] !== undefined ? o.s[k] : -2), tint: o.t ?? R(), seed: R(), rest: x }); return P.length - 1;
  };
  // axis-aligned beam between two points, along local y
  const beam = (part, mesh, mat, a, b, w, d, o = {}) => { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...e), n = e.map(c => c / L), t = Math.acos(Math.max(-1, Math.min(1, n[1]))), ax = Math.hypot(n[2], n[0]) > 1e-5 ? [n[2], 0, -n[0]] : [1, 0, 0], l = Math.hypot(...ax); return add(part, mesh, mat, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [w, L / 2, d], { ...o, q: qa(ax[0] / l, 0, ax[2] / l, t) }); };
  const poly = (key, pts) => { if (!meshes[key]) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, hx = (Math.max(...xs) - Math.min(...xs)) / 2, hy = (Math.max(...ys) - Math.min(...ys)) / 2; meshes[key] = { poly: pts.map(p => [(p[0] - cx) / hx, (p[1] - cy) / hy]), c: [cx, cy], h: [hx, hy] }; } return meshes[key]; };

  // ---------------------------------------------------------------- house (building 1): damage indicator FR12
  frame(15, -3, -.16, () => {
    const b = 1, W = 4.8, D = 3.6, y0 = .5, H = 2.7, pitch = 40 * Math.PI / 180, rise = D * Math.tan(pitch);
    add('base', 'box', 'concrete', [0, .25, 0], [W + .05, .25, D + .05], { f: F.FIXED });
    const wall = { 0: {}, 1: {} };
    for (let fl = 0; fl < 2; fl++) {
      const y = y0 + H / 2 + fl * (H + .16);
      for (const [name, n, len, q, pos] of [['f', 8, W, 0, i => [-W + .6 + i * 1.2, y, D]], ['k', 8, W, Math.PI, i => [-W + .6 + i * 1.2, y, -D]], ['r', 6, D, Math.PI / 2, i => [W, y, -D + .6 + i * 1.2]], ['l', 6, D, -Math.PI / 2, i => [-W, y, -D + .6 + i * 1.2]]])
        for (let i = 0; i < n; i++) {
          const door = fl === 0 && name === 'f' && i === 4, win = !door && (n === 8 ? [1, 3, 6].includes(i) || (fl === 1 && i === 4 && 0) : [1, 4].includes(i)), p = pos(i), Q = Y(q), nn = rot(Q, [0, 0, 1]);
          const w = add('h.wall', win || door ? 'studwin' : 'stud', 'stud', p, [.6, H / 2, .06], { q: Q, f: F.PANEL | F.BRACED, b, v: 174, m: 95, s: [fl ? wall[0][name + i] : -1], t: name === 'f' || name === 'l' ? .2 : .7 }); wall[fl][name + i] = w;
          const cl = (dy, hh) => add('h.siding', 'box', 'siding', [p[0] + nn[0] * .085, p[1] + dy, p[2] + nn[2] * .085], [.6, hh, .022], { q: Q, f: F.CLAD, b, v: rr(92, 104), m: 14 * hh, s: [w] });
          if (win) { cl(-1.0, .35); cl(1.09, .26); add('h.glass', 'window', 'glass', [p[0] + nn[0] * .10, p[1] + .09, p[2] + nn[2] * .10], [.56, .74, .045], { q: Q, f: F.CLAD | F.FRAGILE, b, v: 104, m: 14, s: [w] }); }
          else if (door) { cl(1.0, .35); add('h.door', 'door', 'paint', [p[0] + nn[0] * .10, p[1] - .35, p[2] + nn[2] * .10], [.56, 1.0, .04], { q: Q, f: F.CLAD, b, v: 102, m: 40, s: [w], t: .02 }); }
          else for (let k = 0; k < 3; k++) cl(-.9 + k * .9, .45);
        }
      // inner walls
      for (let i = 0; i < 5; i++) { const s = fl ? P.findIndex(p => p.part === 'h.inner' && p.tag === 'a' + i) : -1; const w = add('h.inner', 'box', 'wall', [-1.2, y, -2.9 + i * 1.42], [.06, H / 2, .7], { f: F.FRAME | F.BRACED, b, v: 200, m: 70, a: 3.6, s: [s], t: fl ? .1 : .45 }); P[w].tag = fl ? '' : 'a' + i; }
      for (let i = 0; i < 4; i++) { const s = fl ? P.findIndex(p => p.part === 'h.inner' && p.tag === 'b' + i) : -1; const w = add('h.inner', 'box', 'wall', [-.4 + i * 1.4, y, -.3], [.68, H / 2, .06], { f: F.FRAME | F.BRACED, b, v: 200, m: 70, a: 3.6, s: [s], t: fl ? .75 : .3 }); P[w].tag = fl ? '' : 'b' + i; }
      if (!fl) for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const x = -3.6 + i * 2.4, z = -2.4 + k * 2.4, s = []; if (k === 0) s.push(wall[0]['k' + i * 2]); if (k === 2) s.push(wall[0]['f' + i * 2]); if (i === 0) s.push(wall[0]['l' + k * 2]); if (i === 3) s.push(wall[0]['r' + k * 2]); s.push(P.findIndex(p => p.tag === (i < 2 ? 'a' : 'b') + Math.min(3, i < 2 ? k * 2 : i))); add('h.floor', 'box', 'plywood', [x, y0 + H + .08, z], [1.19, .08, 1.19], { f: F.FRAME, b, v: 185, m: 150, a: .8, s: s.slice(0, 4), t: .6 }); }
      for (const [x, z] of [[W, D], [W, -D], [-W, D], [-W, -D]]) add('h.trim', 'box', 'whitewood', [x + Math.sign(x) * .05, y, z + Math.sign(z) * .05], [.085, H / 2 + .07, .085], { f: F.FRAME, b, v: 118, s: [wall[fl][(x > 0 ? 'r' : 'l') + (z > 0 ? 5 : 0)]] });
    }
    const ye = y0 + 2 * H + .32, top = [];
    for (let i = 0; i < 9; i++) { const x = -W + i * 1.2, k = Math.min(7, i); top.push(add('h.truss', 'truss', 'wood', [x, ye + rise / 2 - .1, 0], [.045, rise / 2 + .1, D + .4], { f: F.FRAME | F.BRACE, b, v: 109, m: 75, a: 1.6, s: [wall[1]['f' + k], wall[1]['k' + k]] })); }
    // gable ends
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z0 = -D + i * 1.2, z1 = z0 + 1.2, hh = z => (D - Math.abs(z)) * Math.tan(pitch), a = s > 0 ? -z0 : z0, c = s > 0 ? -z1 : z1, pts = [[Math.min(a, c), 0], [Math.max(a, c), 0], [Math.max(a, c), Math.max(.02, hh(Math.max(a, c)))], [Math.min(a, c), Math.max(.02, hh(Math.min(a, c)))]], g = poly('hg' + (s > 0 ? 5 - i : i), pts); add('h.gable', 'hg' + (s > 0 ? 5 - i : i), 'siding', [s * (W + .07), ye - .1 + g.c[1], s > 0 ? -g.c[0] : g.c[0]], [g.h[0], g.h[1], .04], { q: Y(s * Math.PI / 2), f: F.PANEL, b, v: 108, m: 22, s: [top[s > 0 ? 8 : 0]] }); }
    // roof deck and shingles
    const L = (D + .45) / Math.cos(pitch), rows = 4, dh = L / rows / 2;
    for (const s of [1, -1]) for (let r = 0; r < rows; r++) for (let c = 0; c < 4; c++) {
      const t = (r + .5) * 2 * dh, x = -3.6 + c * 2.4, ext = c === 0 ? -.17 : c === 3 ? .17 : 0, hx = 1.2 + Math.abs(ext), n = [0, Math.cos(pitch), s * Math.sin(pitch)], dn = [0, -Math.sin(pitch), s * Math.cos(pitch)], q = s > 0 ? X(-(Math.PI / 2 - pitch)) : qm(Y(Math.PI), X(-(Math.PI / 2 - pitch))), at = (u, w, o) => [x + ext + u, ye + rise + dn[1] * (t + w) + n[1] * o + .0, dn[2] * (t + w) + n[2] * o];
      const edge = r === 3 || r === 0 || c === 0 || c === 3, d = add('h.deck', 'box', 'plywood', at(0, 0, .04), [hx - .008, dh - .006, .018], { q, f: F.PANEL, b, v: edge ? 104 : 128, m: 34, s: [top[c * 2], top[c * 2 + 1], top[c * 2 + 2]] });
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) add('h.shingle', 'box', 'shingle', at((i - .5) * hx, (j - .5) * dh, .075), [hx / 2 + .004, dh / 2 + .02, .014], { q, f: F.CLAD, b, v: edge ? 90 : 100, m: 11, s: [d], t: .4 + R() * .2 });
    }
    let c = -1; for (let i = 0; i < 11; i++) c = add('h.chimney', 'box', 'brick', [W + .55, .5 + i * .95 - .02, -1.2], [i > 6 ? .33 : .42, .475, i > 6 ? .36 : .5], { f: F.FRAME, v: i > 7 ? 97 : 125, rho: 1500, m: 650, s: i ? [c, ...(i < 7 ? [-1] : [])] : [-1], t: .5 });
    // porch
    add('base', 'box', 'whitewood', [0, .22, D + 1.25], [3.6, .22, 1.2], { f: F.FIXED, t: .1 }); add('base', 'box', 'concrete', [.6, .1, D + 2.8], [.8, .11, .4], { f: F.FIXED });
    const po = [-3.4, -1.15, 1.15, 3.4].map(x => add('h.porch', 'box', 'whitewood', [x, 1.65, D + 2.3], [.075, 1.2, .075], { f: F.FRAME, v: 105, s: [-1] }));
    for (let i = 0; i < 3; i++) { const x = -2.4 + i * 2.4, d = add('h.porch', 'box', 'whitewood', [x, 3.0, D + 1.27], [1.23, .06, 1.35], { q: X(.12), f: F.DRAG, cd: 1.1, a: 6, v: 97, m: 90, s: [po[i], po[i + 1], wall[0]['f' + (1 + i * 2)]] }); add('h.porch', 'box', 'shingle', [x, 3.1, D + 1.28], [1.24, 1.36, .02], { q: X(-Math.PI / 2 + .12), f: F.CLAD, v: 90, m: 20, s: [d], t: .5 }); }
    // furniture
    const loose = (mat, x, h, m, t, parts = []) => { const r = add('stuff', 'box', mat, x, h, { f: F.LOOSE, b, m, t }); for (const [mt, dx, hh, tt] of parts) add('stuff', 'box', mt, [x[0] + dx[0], x[1] + dx[1], x[2] + dx[2]], hh, { b, m: m * .15, s: [r], v: 260, t: tt }); };
    loose('fabric', [2.6, 1.0, 1.8], [1.0, .22, .42], 45, .62, [['fabric', [0, .38, -.34], [1.0, .3, .12], .62], ['fabric', [-.9, .24, .05], [.12, .16, .4], .62], ['fabric', [.9, .24, .05], [.12, .16, .4], .62]]);
    loose('fabric', [3.2, 3.95, -1.9], [.8, .26, 1.0], 50, .95, [['wood', [0, .3, -1.0], [.84, .5, .05], .3], ['fabric', [0, .3, -.7], [.6, .08, .2], .99]]);
    loose('paint', [-3.6, 4.0, 2.4], [.42, .3, .8], 60, .98); loose('paint', [-3.9, 1.45, -2.6], [.38, .9, .36], 85, .97); loose('wood', [-2.6, 1.25, 1.2], [.7, .04, .5], 25, .4, [['wood', [-.55, -.35, 0], [.05, .35, .4], .4], ['wood', [.55, -.35, 0], [.05, .35, .4], .4]]);
  });

  // ---------------------------------------------------------------- barn (building 2): damage indicator SBO
  frame(-13, -7, .30, () => {
    const b = 2, W = 4.6, L = 6.5, H = 3.7, KX = 3.1, KY = 6.7, TY = 8.3, line = x => { x = Math.abs(x); return x > KX ? H + (W - x) / (W - KX) * (KY - H) : KY + (KX - x) / KX * (TY - KY); };
    add('base', 'box', 'concrete', [0, .06, 0], [W + .1, .07, L + .1], { f: F.FIXED, t: .2 });
    const post = [], arch = [], plate = {};
    for (let i = 0; i < 6; i++) { const z = -L + .1 + i * (2 * L - .2) / 5; post.push([-1, 1].map(s => add('b.frame', 'box', 'wood', [s * (W - .12), H / 2 + .05, z], [.11, H / 2, .11], { f: F.FRAME, b, v: 108, m: 95, s: [-1], t: .5 }))); arch.push(add('b.arch', 'arch', 'wood', [0, (H + TY) / 2, z], [W, (TY - H) / 2, .07], { f: F.FRAME | F.BRACE, b, v: 82, m: 190, a: 2.6, s: post[i], t: .5 })); }
    for (let i = 0; i < 5; i++) for (const s of [0, 1]) plate[i + '_' + s] = add('b.frame', 'box', 'wood', [(s ? 1 : -1) * (W - .1), H - .05, -L + 1.3 + i * 2.56 + .1], [.07, .1, 1.27], { f: F.FRAME, b, v: 104, m: 40, s: [post[i][s], post[i + 1][s]], t: .5 });
    for (const s of [0, 1]) for (let i = 0; i < 26; i++) { const z = -L + .25 + i * .5; add('b.wall', 'box', 'redwood', [(s ? 1 : -1) * (W + .02), H / 2 + .08, z], [.243, H / 2, .02], { q: Y(s ? Math.PI / 2 : -Math.PI / 2), f: F.PANEL | F.BRACED, b, v: 100, m: 22, s: [-1, plate[Math.min(4, i / 5.2 | 0) + '_' + s]] }); }
    for (const s of [1, -1]) for (let i = 0; i < 18; i++) {
      const x0 = -W + i * W / 9, x1 = x0 + W / 9 - .012, front = s > 0 && Math.abs((x0 + x1) / 2) < 1.55, ylo = front ? 3.15 : .08, a = s > 0 ? [x0, x1] : [-x1, -x0], pts = [[a[0], ylo], [a[1], ylo], [a[1], line(a[1]) - .02]]; for (const k of [KX, -KX, 0]) if (a[0] < k - .02 && a[1] > k + .02) pts.push([k, line(k) - .02]); pts.push([a[0], line(a[0]) - .02]);
      const key = 'bg' + (front ? 'f' : '') + i + (s > 0 ? '' : 'k'), g = poly(key, pts), ar = arch[s > 0 ? 5 : 0]; add('b.wall', key, 'redwood', [s > 0 ? g.c[0] : -g.c[0], g.c[1], s * (L + .03)], [g.h[0], g.h[1], .02], { q: s > 0 ? I : Y(Math.PI), f: F.PANEL | F.BRACED, b, v: 100, m: 7 * g.h[1] * 1.6, s: front ? [ar, ar] : [-1, ar] });
    }
    for (const s of [-1, 1]) add('b.door', 'door', 'redwood', [s * .79, 1.62, L + .1], [.78, 1.55, .04], { f: F.PANEL, b, v: 83, m: 90, s: [arch[5]], t: .93 });
    add('b.trim', 'box', 'whitewood', [0, 3.26, L + .09], [1.75, .09, .03], { f: F.FRAME, v: 90, s: [arch[5]] }); add('b.door', 'door', 'whitewood', [0, 5.5, L + .09], [.62, .72, .035], { f: F.CLAD, v: 86, m: 18, s: [arch[5]], t: .5 });
    for (const s of [-1, 1]) add('b.trim', 'box', 'whitewood', [s * (W + .02), H / 2 + .05, L + .06], [.1, H / 2, .05], { f: F.FRAME, v: 98, s: [post[5][s > 0 ? 1 : 0]] });
    // roof sheets
    for (const s of [1, -1]) for (const [ax, ay, bx, by, u] of [[W + .22, H - .44, KX, KY, 0], [KX, KY, 0, TY, 1]]) { const ln = Math.hypot(ax - bx, by - ay), an = Math.atan2(by - ay, ax - bx); for (let i = 0; i < 10; i++) { const z = -L - .25 + (i + .5) * (2 * L + .5) / 10, off = .06 + u * .02, k = Math.min(4, i / 2 | 0); // panel normal points out of the slope
          const q = qm(Y(s > 0 ? Math.PI / 2 : -Math.PI / 2), X(-(Math.PI / 2 - an))); add('b.roof', 'box', 'metal', [s * ((ax + bx) / 2 + Math.sin(an) * off), (ay + by) / 2 + Math.cos(an) * off, z], [(2 * L + .5) / 20 - .004, ln / 2 + .05, .014], { q, f: F.PANEL, b, v: i === 0 || i === 9 || u ? 80 : 94, m: 24, s: [arch[k], arch[k + 1]] }); } }
    for (let i = 0; i < 5; i++) add('b.trim', 'box', 'metal', [0, TY + .13, -L + 1.3 + i * 2.6], [.16, .02, 1.3], { f: F.FRAME, v: 84, m: 8, s: [arch[i], arch[i + 1]] });
    for (let i = 0; i < 9; i++) add('stuff', 'box', 'hay', [2.2 + (i % 3) * .62 - .3, .4 + (i / 3 | 0) * .47, -4], [.3, .22, .5], { f: F.LOOSE, b, m: 22 });
  });

  // ---------------------------------------------------------------- grain bin (building 3)
  frame(-26.5, -13, .2, () => {
    const b = 3, N = 14, r = 2.5, w = r * Math.tan(Math.PI / N), ring = []; add('base', 'cyl', 'concrete', [0, .1, 0], [r + .25, .12, r + .25], { f: F.FIXED });
    for (let k = 0; k < 4; k++) { ring[k] = []; for (let i = 0; i < N; i++) { const t = i / N * 2 * Math.PI; ring[k].push(add('g.wall', 'box', 'tin', [Math.sin(t) * r, .22 + .75 + k * 1.5, Math.cos(t) * r], [w + .012, .755, .02], { q: Y(t), f: F.PANEL | F.BRACED, b, v: 112 - k * 2, m: 24, s: [k ? ring[k - 1][i] : -1] })); } }
    const rc = r / Math.cos(Math.PI / N) + .1, sl = Math.hypot(rc, 1.5), wd = rc * Math.sin(Math.PI / N) * 1.0, g = poly('cone', [[-wd, 0], [wd, 0], [.1, sl], [-.1, sl]]); for (let i = 0; i < N; i++) { const t = (i) / N * 2 * Math.PI, an = Math.atan2(1.5, rc); add('g.roof', 'cone', 'tin', [Math.sin(t) * rc / 2, 6.22 + .75, Math.cos(t) * rc / 2], [g.h[0], g.h[1], .015], { q: qm(Y(t), X(-(Math.PI / 2 - an))), f: F.PANEL | F.BRACE, b, v: 100, m: 16, s: [ring[3][i]] }); }
    add('g.roof', 'cyl', 'tin', [0, 7.75, 0], [.32, .14, .32], { v: 96, m: 12, s: [P.length - 1, P.length - 7] });
  });

  // ---------------------------------------------------------------- windmill
  let hub;
  frame(-2.5, -19, .25, () => {
    const H = 11, lv = [0, 3.4, 6.6, 9.4, H], wd = y => 1.35 * (1 - y / H) + .16; let low = [-1, -1, -1, -1]; const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let k = 0; k < 4; k++) { const now = C.map(([x, z], i) => beam('w.tower', 'box', 'darkmetal', [x * wd(lv[k]), lv[k], z * wd(lv[k])], [x * wd(lv[k + 1]), lv[k + 1], z * wd(lv[k + 1])], .05, .05, { f: F.FRAME, v: 118, m: 28, s: [low[i]] })); C.forEach(([x, z], i) => { const [x2, z2] = C[(i + 1) % 4], a = wd(lv[k + 1]), c = wd(lv[k]); beam('w.tower', 'box', 'darkmetal', [x * a, lv[k + 1], z * a], [x2 * a, lv[k + 1], z2 * a], .03, .03, { f: F.FRAME, v: 122, m: 8, s: [now[i], now[(i + 1) % 4]] }); if (k < 3) beam('w.tower', 'box', 'darkmetal', [x * c, lv[k], z * c], [x2 * a, lv[k + 1], z2 * a], .018, .018, { f: F.FRAME, v: 122, m: 6, s: [now[i], now[(i + 1) % 4]] }); }); low = now; }
    const hb = add('w.hub', 'box', 'darkmetal', [0, H + .2, .1], [.18, .22, .4], { f: F.FRAME, v: 112, m: 60, s: low }); hub = world([0, H + .3, .55]);
    add('w.tail', 'box', 'paint', [0, H + .35, -1.9], [.015, .45, .8], { v: 104, m: 14, s: [hb], t: .02 }); beam('w.tail', 'box', 'darkmetal', [0, H + .3, -.2], [0, H + .35, -1.5], .03, .03, { v: 108, m: 8, s: [hb] });
    for (let i = 0; i < 16; i++) { const t = i / 16 * 2 * Math.PI; add('w.blade', 'blade', 'tin', [Math.sin(t) * .98, H + .3 + Math.cos(t) * .98, .55], [.17, .72, .06], { q: qm(Z(-t), Y(.5)), f: F.SPIN | F.FRAME, a: .3, v: 99, m: 4, s: [hb] }); }
  });
  const spinYaw = .25;

  // ---------------------------------------------------------------- trees
  const tree = (x, z, s, v) => frame(x, z, rr(0, 6), () => {
    const fx = flex.push({ x, y: 0, z, H: 8 * s, k: .36 }) - 1, uproot = R() < .55, o = { f: F.FRAME, flex: fx }; 
    const a = beam('t.trunk', 'trunk', 'bark', [0, -.15, 0], [.08 * s, 2.3 * s, .05], .26 * s, .26 * s, { ...o, v: uproot ? v : v + 16, m: 420 * s * s, s: [-1] }), c = beam('t.trunk', 'trunk', 'bark', [.08 * s, 2.2 * s, .05], [-.1 * s, 5 * s, -.1], .17 * s, .17 * s, { ...o, v: v + 14, m: 160 * s * s, s: [a] });
    const n = 11; for (let i = 0; i < n; i++) { const t = i * 2.4 + rr(-.3, .3), y = (2.3 + 3.3 * (i / n)) * s, l = (2.0 - 1.1 * (i / n)) * s * rr(.85, 1.15), e = [Math.cos(t) * l, y + rr(.7, 1.3) * s, Math.sin(t) * l], bp = y < 2.2 * s + .3 ? a : c, br = beam('t.branch', 'trunk', 'bark', [0, y, 0], e, .065 * s, .065 * s, { ...o, v: rr(82, 100), m: 22 * s, s: [bp] }); add('t.leaf', 'leaf', 'leaf', [e[0] * 1.05, e[1] + .25 * s, e[2] * 1.05], [1.35 * s * rr(.85, 1.15), 1.05 * s * rr(.85, 1.1), 1.35 * s * rr(.85, 1.15)], { f: F.DRAG | F.SOFT | F.FRAGILE, flex: fx, a: 2.4, cd: .5, v: rr(80, 112), m: 14, s: [br], q: Y(rr(0, 6)) }); }
    add('t.leaf', 'leaf', 'leaf', [-.1, 6.1 * s, -.1], [1.4 * s, 1.25 * s, 1.4 * s], { f: F.DRAG | F.SOFT | F.FRAGILE, flex: fx, a: 2.4, cd: .5, v: 98, m: 14, s: [c] });
  });
  tree(25.5, 4.5, 1.12, 94); tree(5.2, -9.5, 1.0, 96); tree(26, -12, 1.25, 98); tree(18, -15, 1.1, 92); tree(-24, 3.5, .95, 90); tree(33, -6, 1.0, 95); tree(-34, -5, 1.15, 96); tree(4.6, 9.8, .8, 93);

  // ---------------------------------------------------------------- fences, poles
  const fence = (pts, mat = 'whitewood') => { let last = -1, lp; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.5); for (let k = i ? 1 : 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, p = add('f.post', 'box', mat, [x, .62, z], [.065, .66, .065], { q: Y(-Math.atan2(b[1] - a[1], b[0] - a[0])), f: F.FRAME, v: rr(98, 116), m: 16, s: [-1] }); if (last >= 0) for (const y of [.35, .73, 1.1]) beam('f.rail', 'box', mat, [lp[0], y, lp[1]], [x, y, z], .022, .07, { f: F.FRAME, v: rr(80, 104), m: 7, s: [last, p], a: .4 }); last = p; lp = [x, z]; } } };
  fence([[-31, 9.5], [-3.5, 9.5]]); fence([[2.5, 13], [31, 13], [31, -1]]); fence([[-31, 9.5], [-31, -6.5]]);
  const poles = [-60, -30, 1.5, 31, 61].map(x => { const a = beam('p.pole', 'trunk', 'bark', [x, -.1, 21], [x + .05, 5, 21], .15, .15, { f: F.FRAME, v: 124, m: 200, s: [-1] }), c = beam('p.pole', 'trunk', 'bark', [x + .05, 4.95, 21], [x + .05, 9.6, 21], .12, .12, { f: F.FRAME, v: 116, m: 130, s: [a] }); add('p.arm', 'box', 'wood', [x + .05, 9.0, 21], [.06, .07, 1.2], { f: F.FRAME, v: 118, m: 25, s: [c], t: .8 }); return P.length - 1; });

  // ---------------------------------------------------------------- things that are not tied down
  const wheels = (r, x, wheel, m) => { for (const [dx, dz, R0, w] of wheel) add('v.wheel', 'wheel', 'rubber', [x[0] + dx, R0, x[2] + dz], [w, R0, R0], { q: Y(Math.PI / 2), f: F.ROUND | F.DRAG, a: .3, m, v: 330, s: [r] }); };
  frame(4.2, 3.2, 1.15, () => { const t = add('v.truck', 'truck', 'paint', [0, 1.02, 0], [2.6, .72, .95], { f: F.LOOSE, m: 1600, t: .03 }); wheels(t, [0, 0, 0], [[1.62, .82, .38, .13], [1.62, -.82, .38, .13], [-1.55, .82, .38, .13], [-1.55, -.82, .38, .13]], 30); });
  frame(-19.5, 4.0, -.5, () => { const t = add('v.tractor', 'tractor', 'paint', [0, 1.35, 0], [1.65, .95, .55], { f: F.LOOSE, m: 2100, t: .3 }); wheels(t, [0, 0, 0], [[1.15, .62, .42, .14], [1.15, -.62, .42, .14], [-.85, .78, .8, .22], [-.85, -.78, .8, .22]], 90); });
  for (const [x, z, y] of [[-27, 5, .3], [-28.6, 1.5, 1.2], [-10, 5.5, .1], [-7, 6.2, 1.9], [-33, 14, .5], [-24, 16, 2.4], [36, 6, .8], [39, -3, 2]]) frame(x, z, y, () => add('bale', 'bale', 'hay', [0, .78, 0], [.62, .78, .78], { f: F.LOOSE | F.ROUND, cd: .9, a: 1.9, m: 260 }));
  frame(9, 9.2, .4, () => { const t = add('stuff', 'box', 'wood', [0, .76, 0], [.9, .035, .4], { f: F.LOOSE, m: 30, t: .3 }); for (const s of [-1, 1]) { add('stuff', 'box', 'wood', [0, .44, s * .72], [.9, .03, .14], { s: [t], v: 240, m: 10, t: .3 }); add('stuff', 'box', 'wood', [s * .6, .37, 0], [.04, .37, .7], { s: [t], v: 240, m: 9, t: .3 }); } });
  for (const [x, z, t] of [[10.5, 2.8, .55], [11.1, 2.7, .8]]) add('stuff', 'cyl', 'paint', [x, .45, z], [.28, .45, .28], { f: F.LOOSE | F.DRAG, a: .5, m: 9, t });
  frame(23, 8.6, .5, () => { const t = add('stuff', 'box', 'redwood', [0, .42, 0], [.5, .4, .6], { f: F.LOOSE, m: 35 }); for (const s of [-1, 1]) add('stuff', 'box', 'shingle', [s * .33, 1.0, 0], [.42, .7, .02], { q: qm(Y(s * Math.PI / 2), X(-Math.PI / 2 + .7)), s: [t], v: 170, m: 6, t: .5 }); });
  const meshKeys = Object.keys(meshes);
  return { P, flex, meshes, meshKeys, F, MAT, hub, spinYaw, poles };
};
