// The water and the flakes. The water is a small fluid simulation in a box that turns with the globe; the flakes ride in it, sink, bounce off walls and settle.
window.makeSnow = function (count) {
  const N = 26, N2 = N * N, N3 = N2 * N, C = 2 / N, F = () => new Float32Array(N3); let u = F(), v = F(), w = F(), u1 = F(), v1 = F(), w1 = F(), p = F(), p1 = F(); const dv = F(), open = new Uint8Array(N3), wall = F();
  const HN = 192; let H = new Float32Array(HN * HN).fill(-.45);
  const S = { n: count, pos: new Float32Array(count * 4), vel: new Float32Array(count * 3), rest: new Uint8Array(count), cover: new Float32Array(96 * 96), energy: 0, falling: 0, pump: 0, HN }, P = S.pos, V = S.vel, R = S.rest, siz = new Float32Array(count);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const top = (x, z) => { const i = Math.max(0, Math.min(HN - 1, (x + 1) * HN / 2 | 0)), j = Math.max(0, Math.min(HN - 1, (z + 1) * HN / 2 | 0)); return H[j * HN + i]; }; S.top = top;
  const RAD = .968;
  S.setGround = h => { H = h; for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) * C - 1, y = (j + .5) * C - 1, z = (k + .5) * C - 1, r = Math.hypot(x, y, z), q = i + j * N + k * N2, edge = i && j && k && i < N - 1 && j < N - 1 && k < N - 1; open[q] = edge && r < 1.0 && y > top(x, z) - C * .35 ? 1 : 0; wall[q] = Math.max(0, 1 - (1 - r) / (C * 1.6)); } list(); for (let i = 0; i < count; i++) if (R[i]) drop(i, 1); };
  function drop(i, settled) { let x, z, r; do { x = rnd() * 2 - 1; z = rnd() * 2 - 1; r = x * x + z * z; } while (r > .84); const y0 = top(x, z), ym = Math.sqrt(RAD * RAD - r); P[i * 4] = x; P[i * 4 + 2] = z; P[i * 4 + 1] = settled ? Math.min(y0 + .002, ym) : y0 + (ym - y0) * rnd(); V[i * 3] = V[i * 3 + 1] = V[i * 3 + 2] = 0; R[i] = settled ? 1 : 0; }
  for (let i = 0; i < count; i++) { P[i * 4 + 3] = rnd(); siz[i] = .75 + .5 * P[i * 4 + 3]; }
  S.scatter = share => { for (let i = 0; i < count; i++) drop(i, rnd() > share); };
  // The loops below are kept as small separate functions on plain number arrays: Safari only makes them fast that way.
  const at = new Float64Array(3); // water speed at a point
  function flow(u, v, w, x, y, z) {
    let a = (x + 1) * 13 - .5, b = (y + 1) * 13 - .5, c = (z + 1) * 13 - .5; if (a < 0) a = 0; else if (a > 24.99) a = 24.99; if (b < 0) b = 0; else if (b > 24.99) b = 24.99; if (c < 0) c = 0; else if (c > 24.99) c = 24.99;
    const i = a | 0, j = b | 0, k = c | 0; a -= i; b -= j; c -= k; const q = (i + j * 26 + k * 676) | 0, r = q + 676, c1 = 1 - c, A0 = (1 - a) * (1 - b), B0 = a * (1 - b), D0 = (1 - a) * b, E0 = a * b, A = A0 * c1, B = B0 * c1, D = D0 * c1, E = E0 * c1, A1 = A0 * c, B1 = B0 * c, D1 = D0 * c, E1 = E0 * c;
    at[0] = A * u[q] + B * u[q + 1] + D * u[q + 26] + E * u[q + 27] + A1 * u[r] + B1 * u[r + 1] + D1 * u[r + 26] + E1 * u[r + 27];
    at[1] = A * v[q] + B * v[q + 1] + D * v[q + 26] + E * v[q + 27] + A1 * v[r] + B1 * v[r + 1] + D1 * v[r + 26] + E1 * v[r + 27];
    at[2] = A * w[q] + B * w[q + 1] + D * w[q + 26] + E * w[q + 27] + A1 * w[r] + B1 * w[r + 1] + D1 * w[r + 26] + E1 * w[r + 27]; }
  // the open cells in one list, each with its six neighbors; a closed neighbor counts as the cell itself
  const X = new Float32Array(N3), Y = new Float32Array(N3), Z = new Float32Array(N3); let cells = new Int32Array(0), near = new Int32Array(0), lift = new Float32Array(N3);
  const list = () => { const L = []; for (let q = 0; q < N3; q++) if (open[q]) L.push(q); cells = Int32Array.from(L); near = new Int32Array(L.length * 6); L.forEach((q, m) => [1, -1, N, -N, N2, -N2].forEach((d, e) => { near[m * 6 + e] = open[q + d] ? q + d : q; })); for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = i + j * N + k * N2; X[q] = (i + .5) * C - 1; Y[q] = (j + .5) * C - 1; Z[q] = (k + .5) * C - 1; const r = Math.hypot(X[q], Z[q]); lift[q] = r > .52 && Y[q] < .35 ? 1.5 * (r - .4) : 0; } for (const f of [u, v, w, u1, v1, w1]) for (let q = 0; q < N3; q++) if (!open[q]) f[q] = 0; };
  // the water wants to stay where it is while the glass turns around it (Euler), and drifts sideways while turning (Coriolis)
  function force(u, v, w, dt, o0, o1, o2, a0, a1, a2, pump) { const k1 = Math.exp(-dt * 7) - 1, k0 = Math.exp(-dt * .28), n = cells.length; for (let m = 0; m < n; m++) { const q = cells[m], x = X[q], y = Y[q], z = Z[q], a = u[q], b = v[q], c = w[q], f = (1 + wall[q] * k1) * k0; u[q] = (a + (a2 * y - a1 * z - 2 * (o1 * c - o2 * b) - z * pump * .12) * dt) * f; v[q] = (b + (a0 * z - a2 * x - 2 * (o2 * a - o0 * c) + pump * lift[q]) * dt) * f; w[q] = (c + (a1 * x - a0 * y - 2 * (o0 * b - o1 * a) + x * pump * .12) * dt) * f; } }
  // carry the speed along with itself
  function carry(u, v, w, u1, v1, w1, dt) { const n = cells.length; for (let m = 0; m < n; m++) { const q = cells[m]; flow(u, v, w, X[q] - u[q] * dt, Y[q] - v[q] * dt, Z[q] - w[q] * dt); u1[q] = at[0]; v1[q] = at[1]; w1[q] = at[2]; } }
  // water can't be squeezed: find the pressure that keeps it so
  function squeeze(u, v, w, p) { const n = cells.length; for (let m = 0; m < n; m++) { const q = cells[m]; dv[q] = .5 * (u[q + 1] - u[q - 1] + v[q + N] - v[q - N] + w[q + N2] - w[q - N2]); p[q] *= .8; } }
  function relax(p, p1) { const n = cells.length; for (let m = 0, e = 0; m < n; m++, e += 6) { const q = cells[m]; p1[q] = (p[near[e]] + p[near[e + 1]] + p[near[e + 2]] + p[near[e + 3]] + p[near[e + 4]] + p[near[e + 5]] - dv[q]) * .16666667; } }
  function settle(u, v, w, p) { let s = 0; const n = cells.length; for (let m = 0, e = 0; m < n; m++, e += 6) { const q = cells[m], a = u[q] - .5 * (p[near[e]] - p[near[e + 1]]), b = v[q] - .5 * (p[near[e + 2]] - p[near[e + 3]]), c = w[q] - .5 * (p[near[e + 4]] - p[near[e + 5]]); u[q] = a; v[q] = b; w[q] = c; s += a * a + b * b + c * c; } return s; }
  let rs = 12345; const rn = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) * 2.3283064e-10; };
  // which flakes let go: a quarter of the resting ones is asked each step
  function wake(u, v, w, dt, tip, jolt, pump) { const d = dt * 4; for (let i = S.k & 3; i < count; i += 4) { if (!R[i]) continue; const a = i * 4, b = i * 3; flow(u, v, w, P[a], P[a + 1] + .03, P[a + 2]); const s = Math.sqrt(at[0] * at[0] + at[1] * at[1] + at[2] * at[2]); if (tip || (s > .10 && rn() < s * d * 14) || (jolt > 4 && rn() < jolt * d * .5) || (pump && rn() < d * .11)) { R[i] = 0; const h = pump && s < .2 && !tip ? .5 * rn() : 0; V[b] = at[0] + (rn() - .5) * .3; V[b + 1] = .12 + h + at[1]; V[b + 2] = at[2] + (rn() - .5) * .3; } } }
  function drift(u, v, w, dt, k, t, c0, c1, c2, g0, g1, g2) { let air = 0; const push = .32 * dt, up = g1 > .6; c0 *= push; c1 *= push; c2 *= push;
    for (let i = 0, a = 0, b = 0; i < count; i++, a += 4, b += 3) { if (R[i]) continue; air++; const x = P[a], y = P[a + 1], z = P[a + 2]; flow(u, v, w, x, y, z); const f0 = at[0], f1 = at[1], f2 = at[2], sz = siz[i], sink = .105 * sz, sp = Math.sqrt(f0 * f0 + f1 * f1 + f2 * f2), ph = P[a + 3] * 90, fl = .035 + sp * .22;
      // flakes are flat, so they flutter; the water model is coarse, so faster water also gets small eddies
      const wx = Math.sin(t * (1.9 + sz) + ph + y * 9) * fl, wz = Math.cos(t * (1.6 + sz * 1.3) + ph * 1.7 + x * 9) * fl, wy = Math.sin(t * 2.3 + ph * 2.1 + z * 8) * fl * .5;
      let v0 = V[b], v1 = V[b + 1], v2 = V[b + 2]; v0 += (f0 + wx - g0 * sink - v0) * k - c0; v1 += (f1 + wy - g1 * sink - v1) * k - c1; v2 += (f2 + wz - g2 * sink - v2) * k - c2;
      let nx = x + v0 * dt, ny = y + v1 * dt, nz = z + v2 * dt; const h = top(nx, nz);
      if (ny < h) { const h0 = top(x, z); if (y >= h - .012 || h - h0 < .03) { ny = h + .002; if (up && sp < .22) R[i] = 1; v0 *= .5; v1 = Math.abs(v1) * .1; v2 *= .5; } else { nx = x; nz = z; v0 *= -.3; v2 *= -.3; if (ny < h0) ny = h0 + .002; } }
      const r2 = nx * nx + ny * ny + nz * nz; if (r2 > RAD * RAD) { const s = RAD / Math.sqrt(r2); nx *= s; ny *= s; nz *= s; const d = (v0 * nx + v1 * ny + v2 * nz) / (RAD * RAD); if (d > 0) { v0 -= d * nx; v1 -= d * ny; v2 -= d * nz; } if (up && ny < top(nx, nz) + .004) R[i] = 1; }
      V[b] = v0; V[b + 1] = v1; V[b + 2] = v2; P[a] = nx; P[a + 1] = ny; P[a + 2] = nz; } return air; }
  function count_(c) { c.fill(0); for (let i = 0; i < count; i++) if (R[i]) { const a = i * 4, m = (P[a] + 1) * 48 | 0, j = (P[a + 2] + 1) * 48 | 0; if (m > 0 && j > 0 && m < 95 && j < 95) { const q = j * 96 + m; c[q] += 1; c[q + 1] += .5; c[q - 1] += .5; c[q + 96] += .5; c[q - 96] += .5; } } }
  // om: how fast the globe turns, al: how that changes, ac: how its middle speeds up, up: which way is up. All as seen from inside the globe.
  const len = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
  S.step = (dt, om, al, ac, up) => { S.k = (S.k || 0) + 1; S.t = (S.t || 0) + dt; const pump = S.pump || 0, busy = S.energy > 1e-5 || len(al) + len(om) > .02 || pump > 0, jolt = len(ac), tip = up[1] < .55; let q;
    if (busy) { force(u, v, w, dt, om[0], om[1], om[2], al[0], al[1], al[2], pump); carry(u, v, w, u1, v1, w1, dt); q = u; u = u1; u1 = q; q = v; v = v1; v1 = q; q = w; w = w1; w1 = q; squeeze(u, v, w, p); for (let i = 0; i < 14; i++) { relax(p, p1); q = p; p = p1; p1 = q; } S.energy = settle(u, v, w, p) / N3; }
    if (busy || jolt > 2 || tip) wake(u, v, w, dt, tip, jolt, pump); S.falling = drift(u, v, w, dt, 1 - Math.exp(-dt / .07), S.t, ac[0], ac[1], ac[2], up[0], up[1], up[2]) / count; if (S.k % 6 === 0) count_(S.cover); S.fresh = S.k % 6 === 0; };
  return S;
};
