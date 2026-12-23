// ---------------------------------------------------------------------------
// WORLD: density field for the trench, sculpted shapes, and a surface-nets mesher.
// Self-contained on purpose: the same function runs on the page and inside workers.
// Field convention everywhere: negative = solid, positive = open water.
// Travel runs toward -Z, so s = -z is distance along the trench.
// ---------------------------------------------------------------------------
function makeWorld() {
  const { min, max, abs, floor, sin, cos, sqrt, hypot, PI } = Math;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => a + (b - a) * t;
  const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
  const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * .25; };

  // --- gradient noise -----------------------------------------------------
  const P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256), GZ = new Float32Array(256);
  { let r = 1337; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const a = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    for (let i = 0; i < 512; i++) P[i] = a[i & 255];
    for (let i = 0; i < 256; i++) { const z = rnd() * 2 - 1, t = rnd() * 2 * PI, q = sqrt(1 - z * z); GX[i] = q * cos(t); GY[i] = q * sin(t); GZ[i] = z; } }
  function noise(x, y, z) {
    const X = floor(x), Y = floor(y), Z = floor(z); x -= X; y -= Y; z -= Z;
    const xi = X & 255, yi = Y & 255, zi = Z & 255;
    const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
    const A = P[xi] + yi, B = P[xi + 1] + yi, AA = P[A] + zi, AB = P[A + 1] + zi, BA = P[B] + zi, BB = P[B + 1] + zi;
    const g = (h, a, b, c) => { h = P[h]; return GX[h] * a + GY[h] * b + GZ[h] * c; };
    const x1 = x - 1, y1 = y - 1, z1 = z - 1;
    const a = g(AA, x, y, z), b = g(BA, x1, y, z), c = g(AB, x, y1, z), d = g(BB, x1, y1, z);
    const e = g(AA + 1, x, y, z1), f = g(BA + 1, x1, y, z1), h = g(AB + 1, x, y1, z1), i = g(BB + 1, x1, y1, z1);
    const k0 = a + u * (b - a), k1 = c + u * (d - c), k2 = e + u * (f - e), k3 = h + u * (i - h);
    const m0 = k0 + v * (k1 - k0), m1 = k2 + v * (k3 - k2);
    return (m0 + w * (m1 - m0)) * 1.6;
  }

  // --- trench layout ------------------------------------------------------
  const curve = (S, V) => s => {
    if (s <= S[0]) return V[0]; const n = S.length - 1; if (s >= S[n]) return V[n];
    let i = 0; while (s > S[i + 1]) i++; const t = (s - S[i]) / (S[i + 1] - S[i]); return mix(V[i], V[i + 1], t * t * (3 - 2 * t));
  };
  const floorY = curve([-80, 42, 80, 122, 178, 300, 430, 560, 640, 760, 880, 930, 1000],
                       [-32, -34, -56, -122, -150, -178, -205, -232, -250, -285, -314, -326, -330]);
  const halfW = curve([-80, 40, 100, 178, 268, 350, 440, 540, 640, 760, 880, 940],
                      [52, 46, 38, 24, 40, 19, 38, 18, 38, 17, 13, 15]);
  const cx = s => { const r = ss(30, 160, s); return r * (26 * sin(s / 95) + 13 * sin(s / 43 + 1)); };
  const CH = { x: cx(1003), y: -282, z: -1003, R: 70, floor: -330, shaft: 32, top: -44 };
  const calm = s => max(max(ss(70, 30, s), .8 * ss(52, 30, abs(s - 158))), max(ss(48, 26, abs(s - 268)), max(ss(44, 26, abs(s - 440)), max(ss(20, 8, abs(s - 640)), ss(840, 880, s)))));
  const arches = [[168, 34, 6], [372, 30, 7], [510, 24, 5.5], [705, 27, 7], [812, 22, 5]].map(([s, h, r]) => {
    const c = cx(s), f = floorY(s); return { ax: c - 46, ay: f + h + 4, az: -s - 9, bx: c + 46, by: f + h + 15, bz: -s + 8, r, s };
  });
  const capsule = (x, y, z, a, r0, r1) => {
    const bx = a.bx - a.ax, by = a.by - a.ay, bz = a.bz - a.az; x -= a.ax; y -= a.ay; z -= a.az;
    const t = clamp((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz), 0, 1);
    return hypot(x - bx * t, y - by * t, z - bz * t) - mix(r0, r1, t);
  };
  const cap = (x, y, z, ax, ay, az, bx, by, bz, r0, r1) => {
    bx -= ax; by -= ay; bz -= az; x -= ax; y -= ay; z -= az;
    const t = clamp((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz), 0, 1);
    return hypot(x - bx * t, y - by * t, z - bz * t) - mix(r0, r1, t);
  };

  const info = { fl: 0 };
  function base(x, y, z) {
    const s = -z; let d = -99; info.fl = 0;
    if (s < 1010) {
      const f = floorY(s), c = cx(s); let h = y - f;
      const side = halfW(s) + .32 * max(h, 0) - abs(x - c);
      let sp = 0; if (h > -30 && h < 45 && side > -12) { // rock spires on the floor
        const q = 1 - calm(s); if (q > 0) h -= (sp = ss(.2, .84, noise(x / 15, 7.3, z / 15)) * q) * (28 + 9 * noise(x / 6, 2.2, z / 6));
      }
      d = smin(side, h, 15);
      if (h < side) info.fl = clamp((side - h) / 10, 0, 1) * (sp > .03 && sp < .9 ? .1 : 1);
      if (s > 780) d = min(d, 95 - (y - f));
      d = min(d, s + 72, 1004 - s);
      for (let i = 0; i < arches.length; i++) { const a = arches[i]; if (abs(s - a.s) < 34) d = smin(d, capsule(x, y, z, a, a.r * 1.4, a.r), 9); }
    }
    if (s > 850) {
      const dx = x - CH.x, dy = y - CH.y, dz = z - CH.z, r = hypot(dx, dz);
      let ch = CH.R - hypot(dx, dy * 1.12, dz); const cf = y - CH.floor;
      if (cf < ch) info.fl = clamp((ch - cf) / 10, 0, 1);
      ch = smin(ch, cf, 14); d = smax(d, ch, 8);
      d = smax(d, min(CH.shaft + 9 * ss(-70, -40, y) - r, y - CH.y), 14);
      const tp = min(y - CH.top - 3 * noise(x / 20, 1, z / 20), 150 - r); if (tp > d && y > -80) { d = smax(d, tp, 6); if (r > CH.shaft + 4) info.fl = 1; }
    }
    return d;
  }
  function field(x, y, z) {
    let d = base(x, y, z); if (d > 21 || d < -21) return d;
    const fl = info.fl, rk = 1 - fl * .72;
    d += noise(x / 33, y / 33, z / 33) * 13 * rk;
    if (d > 10 || d < -10) return d;
    const l = y / 6.5 + noise(x / 38, y / 60, z / 38) * 2.2, q = l - floor(l);
    d += (ss(0, .8, q) - ss(.8, 1, q) - .5) * 3.4 * (1 - fl);
    d += (.42 - abs(noise(x / 12.5, y / 11, z / 12.5)) * 1.6) * 3.9 * rk;
    if (d > 4 || d < -4) return d;
    d += noise(x / 5.2, y / 4.4, z / 5.2) * 2.3 * rk + noise(x / 2.3, y / 2, z / 2.3) * .85 * (1 - fl * .5);
    return d;
  }
  function groundAt(x, z, from) { let y = from; for (let i = 0; i < 90; i++) { const d = field(x, y, z); if (d < .05) return y; y -= max(d * .55, .12); } return NaN; }

  // --- sculpted shapes ----------------------------------------------------
  const ell = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), q = hypot(x / (a * a), y / (b * b), z / (c * c)); return q < 1e-9 ? -min(a, b, c) : k * (k - 1) / q; };
  const rbox = (x, y, z, a, b, c, r) => { x = abs(x) - a + r; y = abs(y) - b + r; z = abs(z) - c + r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r; };
  const EYE = { x: 10.6, y: 5.4, z: 27, r: 5.4 };
  const lip = z => -3.2 - 1.6 * sin(clamp((z - 12) / 44, 0, 1) * PI * 1.5) * .9 - ss(40, 58, z) * 1.4;
  function skullBody(x, y, z) {
    x = abs(x);
    let d = ell(x, y - 2.5, z - 11, 13.5, 12.5, 21);
    d = smin(d, cap(x, (y + .2) * 1.12, z, 3.2, 2, 14, 1.4, 0, 53, 9.8, 5.4), 7);
    d = smin(d, cap(x, y, z, 7.5, 12.2, 8, 9.6, 10.2, 34, 3.2, 1.6), 4);         // brow ridge
    d = smin(d, cap(x, y, z, 1.6, 8.6, 30, 1.2, 4.6, 55, 1.6, .9), 3);           // nose ridge
    d = smin(d, cap(x, y, z, 11.2, -1.5, 12, 6.6, -3.2, 46, 3.1, 1.8), 4);       // cheek
    return d;
  }
  const horns = [[4, 13, 4, 7, 25, -17, 2.2], [8.5, 11, 3, 16, 20, -19, 2], [12, 6, 2, 24, 9.5, -18, 2], [13, -.5, 2, 25, -3.5, -15, 1.7], [0, 14.5, 7, 0, 23, -7, 1.9], [0, 13, 19, 0, 17.5, 11, 1.2]];
  function skull(X, y, z) {
    const x = abs(X); let d = skullBody(X, y, z);
    for (const h of horns) d = smin(d, cap(x, y, z, h[0], h[1], h[2], h[3], h[4], h[5], h[6], .12), 2.6);
    d = smin(d, hypot(x - EYE.x + 1.7, y - EYE.y, z - EYE.z) - 6.7, 2.6);            // socket swelling
    d += noise(X / 5, y / 5, z / 5) * .75 + (.4 - abs(noise(X / 2.4, y / 2.4, z / 3.4))) * .42;
    d = smax(d, -(hypot(x - EYE.x, y - EYE.y, z - EYE.z) - EYE.r - .55), .4);       // eye hole
    d = smax(d, -(hypot(x - 3.1, y - 4.4, (z - 52) * .6) - .85), .8);               // nostril
    const m = lip(z); d = smax(d, m - y, 1.1);                                      // mouth cut
    d = smax(d, -cap(x, y, z, 1.5, m - .5, 6, .4, -3.6, 50, 7.5, 3.1), 1.2);        // palate
    if (z < 9) d = smax(d, -(max(abs(((z + 1) / 2.6 - floor((z + 1) / 2.6)) - .5) * 2.6 - .34, abs(y - 1) - 7, 9.5 - x)), .5); // gills
    return d;
  }
  function jawBody(x, y, z) {
    x = abs(x);
    let d = cap(x, (y + 6) * 1.15, z, 3.6, -1.4, 6, 1, -.6, 52, 9.6, 4.5);
    return smin(d, cap(x, y, z, 11.4, -5, 8, 5.2, -5.6, 48, 2.6, 1.7), 3.5);
  }
  function jaw(X, y, z) {
    const x = abs(X); let d = jawBody(X, y, z);
    d = smin(d, cap(x, y, z, 1.4, -12.5, 46, 2.6, -18, 38, 1.4, .1), 2); d = smin(d, cap(x, y, z, 5, -14, 26, 8, -21, 17, 1.6, .1), 2);
    d += noise(X / 5, y / 5, z / 5 + 9) * .7 + (.4 - abs(noise(X / 2.4, y / 2.4, z / 3.4 + 5))) * .4;
    const m = lip(z) - .35; d = smax(d, y - m, 1);
    d = smax(d, -cap(x, y, z, 1.6, m + .6, 4, .4, m - .1, 49, 7.4, 3), 1.2);
    return d;
  }
  // sub hull: twin pontoons, spine fairing, tail; dome volume is carved out
  function hull(X, y, z) {
    const x = abs(X);
    let d = rbox(x - 1.22, y + .78, z + .15, .5, .46, 2.55, .42);
    d = smin(d, rbox(x, y - .28, z + 1.35, 1.0, .82, 1.35, .6), .35);
    d = smin(d, cap(x, y, z, 0, .45, -2.2, 0, .5, -3.35, .72, .2), .3);
    d = smin(d, rbox(x, y - 1.32, z + 2.0, .07, .62, .62, .06), .22);
    d = smin(d, rbox(x - 1.0, y - .05, z + 1.5, .7, .16, .5, .15), .3);
    d = smax(d, -(hypot(x, y - .2, z - .62) - 1.36), .1);
    d = smax(d, -(hypot(x - 1.22, (y + .78) * 1.1, z - 2.72) - .34), .08);
    d = smax(d, -(rbox(x - 1.05, y - .5, z + 1.5, .12, .2, .75, .05)), .06);
    return d;
  }
  const bone = (X, y, z) => { // whale skull, nose toward +z, ~11 long
    const x = abs(X); let d = ell(x, y - .3, z + 1, 2.3, 1.7, 2.2);
    d = smin(d, cap(x, y, z, .5, .8, 0, .15, .1, 9, 1.25, .28), 1); d = smin(d, cap(x, y, z, 1.7, .2, -.6, 2.7, -.6, 1.6, .7, .45), .6);
    d = smax(d, -(hypot(x - 2.1, y + .1, z - .5) - .8), .4); d = smax(d, -(rbox(x, y + .8, z - 4.5, .5, .6, 4, .3)), .4);
    return d + noise(X * 1.3, y * 1.3, z * 1.3) * .14;
  };
  const chimney = (x, y, z) => { // hydrothermal vent, ~16 tall
    const w = noise(x * .3, y * .22, z * .3); let d = cap(x + w * 1.2, y, z, 0, -1, 0, .7, 15, .4, 3.1, .95);
    d = smin(d, cap(x, y + w, z, 1.4, 0, 1, 3.4, 9, 2.3, 1.7, .6), 1); d = smin(d, cap(x, y + w, z, -1.4, 0, -.6, -3.1, 6, 1.6, 1.6, .55), 1);
    d = smax(d, -cap(x + w * 1.2, y, z, .6, 12, .3, .72, 18, .4, .5, .6), .3);
    return (d + noise(x * .8, y * .6, z * .8) * .75 + (.4 - abs(noise(x * 1.7, y * 1.2, z * 1.7))) * .45) * .8;
  };
  const boulder = (x, y, z) => ell(x, y, z, 1.25, .85, 1.05) + noise(x * 1.1 + 5, y * 1.1, z * 1.1) * .42 + (.4 - abs(noise(x * 2.4, y * 2.4, z * 2.4))) * .16;
  const SHAPES = {
    skull: [skull, [-27, -7, -21], [27, 27, 62]], jaw: [jaw, [-15, -23, -7], [15, 2, 60]],
    hull: [hull, [-2.1, -1.5, -3.8], [2.1, 2.2, 2.7]], bone: [bone, [-4, -2, -4], [4, 3, 10]],
    chimney: [chimney, [-6, -1, -4], [6, 17, 5]], boulder: [boulder, [-1.8, -1.4, -1.6], [1.8, 1.4, 1.6]],
  };

  // --- surface nets -------------------------------------------------------
  // Samples run from index -1 to n; quads belong to the lattice edges 0..n-1, so chunks join exactly.
  function nets(f, ox, oy, oz, nx, ny, nz, h, aoF, aoD) {
    const X = nx + 2, Y = ny + 2, Z = nz + 2, g = new Float32Array(X * Y * Z); let any = 0, i = 0;
    for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let a = 0; a < X; a++, i++) { const v = f(ox + (a - 1) * h, oy + (j - 1) * h, oz + (k - 1) * h); g[i] = v; any |= v < 0 ? 1 : 2; }
    if (any !== 3) return null;
    const id = new Int32Array(X * Y * Z).fill(-1), pos = [], nor = [], ao = [], idx = [], XY = X * Y;
    const off = [0, 1, X, X + 1, XY, XY + 1, XY + X, XY + X + 1], E = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7], v = new Float32Array(8);
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let a = 0; a < X - 1; a++) {
      const c = a + j * X + k * XY; let m = 0; for (let q = 0; q < 8; q++) { v[q] = g[c + off[q]]; if (v[q] < 0) m |= 1 << q; }
      if (m === 0 || m === 255) continue;
      let px = 0, py = 0, pz = 0, n = 0;
      for (let e = 0; e < 24; e += 2) { const p = E[e], q = E[e + 1]; if (((m >> p) & 1) === ((m >> q) & 1)) continue; const t = v[p] / (v[p] - v[q]);
        px += (p & 1) + t * ((q & 1) - (p & 1)); py += ((p >> 1) & 1) + t * (((q >> 1) & 1) - ((p >> 1) & 1)); pz += (p >> 2) + t * ((q >> 2) - (p >> 2)); n++; }
      px /= n; py /= n; pz /= n;
      const x1 = px, x0 = 1 - px, y1 = py, y0 = 1 - py, z1 = pz, z0 = 1 - pz;
      let gx = (v[1] - v[0]) * y0 * z0 + (v[3] - v[2]) * y1 * z0 + (v[5] - v[4]) * y0 * z1 + (v[7] - v[6]) * y1 * z1;
      let gy = (v[2] - v[0]) * x0 * z0 + (v[3] - v[1]) * x1 * z0 + (v[6] - v[4]) * x0 * z1 + (v[7] - v[5]) * x1 * z1;
      let gz = (v[4] - v[0]) * x0 * y0 + (v[5] - v[1]) * x1 * y0 + (v[6] - v[2]) * x0 * y1 + (v[7] - v[3]) * x1 * y1;
      const l = 1 / (hypot(gx, gy, gz) || 1); gx *= l; gy *= l; gz *= l;
      const wx = ox + (a - 1 + px) * h, wy = oy + (j - 1 + py) * h, wz = oz + (k - 1 + pz) * h;
      let o = 1; for (const D of aoD) o *= clamp(.25 + .75 * aoF(wx + gx * D, wy + gy * D, wz + gz * D) / D, .12, 1);
      id[c] = pos.length / 3; pos.push(wx, wy, wz); nor.push(gx, gy, gz); ao.push(sqrt(o));
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); };
    for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let a = 1; a < X - 1; a++) {
      const c = a + j * X + k * XY, s = g[c] < 0;
      if (s !== g[c + 1] < 0) quad(id[c - X - XY], id[c - XY], id[c - X], id[c], !s);
      if (s !== g[c + X] < 0) quad(id[c - 1 - XY], id[c - 1], id[c - XY], id[c], !s);
      if (s !== g[c + XY] < 0) quad(id[c - 1 - X], id[c - X], id[c - 1], id[c], !s);
    }
    // drop floating crumbs: small pieces that touch no side of the block
    const nv = pos.length / 3, par = new Int32Array(nv).map((_, i) => i), find = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
    for (let q = 0; q < idx.length; q += 3) { const a = find(idx[q]), b = find(idx[q + 1]), c = find(idx[q + 2]); par[b] = a; par[find(c)] = a; }
    const cnt = new Int32Array(nv), edge = new Uint8Array(nv), lo = [ox + h, oy + h, oz + h], hi = [ox + (nx - 1) * h, oy + (ny - 1) * h, oz + (nz - 1) * h];
    for (let q = 0; q < nv; q++) { const r = find(q); cnt[r]++; for (let w = 0; w < 3; w++) if (pos[q * 3 + w] < lo[w] || pos[q * 3 + w] > hi[w]) edge[r] = 1; }
    const keep = []; for (let q = 0; q < idx.length; q += 3) { const r = find(idx[q]); if (cnt[r] > 260 || (edge[r] && cnt[r] > 40)) keep.push(idx[q], idx[q + 1], idx[q + 2]); }
    if (!keep.length) return null;
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), ao: new Float32Array(ao), idx: new Uint32Array(keep) };
  }
  const CELLS = 32;
  function chunkList(h) {
    const S = CELLS * h, out = [], D = S * .87 + 24, seen = new Set();
    const add = (x0, x1, y0, y1, z0, z1) => { for (let k = floor(z0 / S); k <= floor(z1 / S); k++) for (let j = floor(y0 / S); j <= floor(y1 / S); j++) for (let i = floor(x0 / S); i <= floor(x1 / S); i++) {
      const K = i + ',' + j + ',' + k; if (seen.has(K)) continue; seen.add(K);
      if (abs(base((i + .5) * S, (j + .5) * S, (k + .5) * S)) < D) out.push([i * S, j * S, k * S]); } };
    for (let s = -84; s < 960; s += S / 2) { const c = cx(s), f = floorY(s), w = halfW(s) + 34; add(c - w, c + w, f - 14, min(f + 74, 4), -s - 2, -s + 2); }
    add(CH.x - 88, CH.x + 88, CH.floor - 14, CH.y + 78, CH.z - 88, CH.z + 88);
    add(CH.x - 54, CH.x + 54, CH.y + 56, CH.top + 8, CH.z - 54, CH.z + 54);
    add(CH.x - 130, CH.x + 130, CH.top - 12, CH.top + 10, CH.z - 130, CH.z + 130);
    return out;
  }
  function job(j) {
    if (j.t === 'chunk') return nets(field, j.o[0], j.o[1], j.o[2], CELLS, CELLS, CELLS, j.h, base, [3, 8, 17]);
    const [f, a, b] = SHAPES[j.name], n = i => Math.ceil((b[i] - a[i]) / j.h);
    return nets(f, a[0], a[1], a[2], n(0), n(1), n(2), j.h, f, j.ao);
  }
  return { noise, field, base, floorY, halfW, cx, CH, groundAt, chunkList, job, EYE, lip, skullBody, jawBody, clamp, ss, mix, smin, arches };
}
