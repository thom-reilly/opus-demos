'use strict';
// Loads the engine, poses every moving part from the crank angle, and draws it. No libraries.
const PI = Math.PI, TAU = 2 * PI, RAD = PI / 180;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// 3x4 row-major rigid matrices
const mm = (a, b) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); return o; };
const mmTo = (o, a, b) => { for (let r = 0; r < 12; r += 4) { const x = a[r], y = a[r + 1], z = a[r + 2]; o[r] = x * b[0] + y * b[4] + z * b[8]; o[r + 1] = x * b[1] + y * b[5] + z * b[9]; o[r + 2] = x * b[2] + y * b[6] + z * b[10]; o[r + 3] = x * b[3] + y * b[7] + z * b[11] + a[r + 3]; } return o; };
const inv = m => { const o = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0], t = [m[3], m[7], m[11]]; for (let r = 0; r < 3; r++) o[r * 4 + 3] = -(o[r * 4] * t[0] + o[r * 4 + 1] * t[1] + o[r * 4 + 2] * t[2]); return o; };
const fr = (o, x, y, z) => [x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2]];
const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; }, rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; }, tz = d => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, d];
const mv = (m, d, k) => mm(m, [1, 0, 0, d[0] * k, 0, 1, 0, d[1] * k, 0, 0, 1, d[2] * k]), opened = (t, st) => clamp((t - st) / (1 - st), 0, 1);
const mul4 = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const lookAt = (e, t) => { const f = norm(sub(t, e)), r = norm(cross(f, Math.abs(f[2]) > .999 ? [1, 0, 0] : [0, 0, 1])), u = cross(r, f); return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, e), -dot(u, e), dot(f, e), 1]); };

// ---------- how everything moves
class Rig {
  constructor(K) { this.K = K; this.S = Math.SQRT1_2; this.beltless = 0; const p = K.CHAIN_P, r1 = p / 2 / Math.sin(PI / K.SPR_CR), r2 = p / 2 / Math.sin(PI / K.SPR_CAM), C = K.CAM_Z, b = Math.asin((r2 - r1) / C), L = 2 * C * Math.cos(b) + r1 * (PI - 2 * b) + r2 * (PI + 2 * b); this.chain = { p, r1, r2, C, b, L, n: 2 * Math.round(L / p / 2) }; }
  side(c) { return c % 2 ? 1 : -1; } throw(c) { return (c - 1) >> 1; } cx(c) { return this.K.THROW_X[this.throw(c)] + this.side(c) * this.K.BANK_OFF; } tdc(c) { return this.K.FIRE.indexOf(c) * 90; }
  vx(c, k) { const m = this.throw(c) % 2 ? -1 : 1; return this.cx(c) + m * (k === 'E' ? 26.5 : -20); }
  bank(s, u, v, x) { return [x, s * this.S * (u - v), this.S * (u + v)]; }
  bdir(s, tilt = 0) { const c = Math.cos(tilt), n = Math.sin(tilt); return [0, s * this.S * (c - n), this.S * (c + n)]; }
  lift(k, c, phi) { return EngineSim.lift(k, c, phi); }
  pin(c, phi) { const K = this.K, a = (phi - this.tdc(c)) * RAD, s = K.CR * Math.sin(a); return K.CR * Math.cos(a) + Math.sqrt(K.ROD * K.ROD - s * s); }
  crank(a, z0 = 0) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, -s * z0, 0, -s, c, z0 - c * z0]; }
  frame(an, c, k, phi, out) {
    const K = this.K, X = [1, 0, 0], s = this.side(c);
    switch (an) {
      case 'crank': return this.crank(phi * RAD);
      case 'cam': return this.crank(phi * RAD / 2, K.CAM_Z);
      case 'dist': { const a = -phi * RAD / 2, C = Math.cos(a), S = Math.sin(a), x = K.DIST.x, y = K.DIST.y; return [C, -S, 0, x - C * x + S * y, S, C, 0, y - S * x - C * y, 0, 0, 1, 0]; }
      case 'piston': { const z = this.bdir(s), h = this.pin(c, phi); return fr([this.cx(c), z[1] * h, z[2] * h], X, cross(z, X), z); }
      case 'rod': { const a = 45 * RAD + phi * RAD + K.THROW_A[this.throw(c)], p = [this.cx(c), K.CR * Math.sin(a), K.CR * Math.cos(a)], d = this.bdir(s), h = this.pin(c, phi), z = norm(sub([p[0], d[1] * h, d[2] * h], p)); return fr(p, X, cross(z, X), z); }
      case 'lifter': { const r = this.lift(k, c, phi) / 1.5, z = this.bdir(s); return fr(this.bank(s, K.LIFT_U0 + r, K.LIFT_V, this.vx(c, k)), X, cross(z, X), z); }
      case 'rocker': case 'pushrod': {
        const x = this.vx(c, k), r = this.lift(k, c, phi) / 1.5, al = Math.asin(clamp(r / K.RK_P, -1, 1)), z = this.bdir(s, K.VALVE_TILT), y = [0, s * this.S * (-Math.sin(K.VALVE_TILT) - Math.cos(K.VALVE_TILT)), this.S * (-Math.sin(K.VALVE_TILT) + Math.cos(K.VALVE_TILT))], o = this.bank(s, K.PIVOT[0], K.PIVOT[1], x), ca = Math.cos(al), sa = Math.sin(al);
        if (an === 'rocker') { const y2 = add([0, y[1] * ca, y[2] * ca], z, sa), z2 = add([0, z[1] * ca, z[2] * ca], y, -sa); return fr(o, cross(y2, z2), y2, z2); }
        const cy = K.RK_P * ca + 5 * sa, cz = K.RK_P * sa - 5 * ca, up = add(add(o, y, cy), z, cz), lo = this.bank(s, K.SEAT[0] + r, K.SEAT[1], x), d = norm(sub(up, lo)); return fr(lo, X, cross(d, X), d); }
      case 'valve': case 'spring': { const z = this.bdir(s, K.VALVE_TILT), l = this.lift(k, c, phi); if (out) out.l = l; const o = this.bank(s, K.VALVE_U, K.VALVE_V, this.vx(c, k)); return fr(an === 'valve' ? add(o, z, -l) : o, X, cross(z, X), z); }
    } return null;
  }
  // position and direction on the timing chain loop at arc length t (crank sprocket low, cam sprocket high), as seen from the front
  loop(t) {
    const { r1, r2, C, b, L } = this.chain; t = ((t % L) + L) % L; const st = C * Math.cos(b), a1 = r1 * (PI - 2 * b), a2 = r2 * (PI + 2 * b); const at = (r, z, an, tn) => [[r * Math.sin(an), z + r * Math.cos(an)], tn ? tn : [Math.cos(an), -Math.sin(an)], [Math.sin(an), Math.cos(an)]];
    // angles are crank-style: from up toward +y, the way the sprockets turn
    const e = PI / 2 - b; // tangent points sit at +-e from straight up
    if (t < a1) return at(r1, 0, PI / 2 + b + t / r1); t -= a1;
    const lerp = (p, q, f) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), T = [d[0] / l, d[1] / l]; return [[p[0] + d[0] * f, p[1] + d[1] * f], T, [-T[1], T[0]]]; };
    const P = (r, z, an) => [r * Math.sin(an), z + r * Math.cos(an)];
    if (t < st) { const q = lerp(P(r1, 0, -PI / 2 - b), P(r2, C, -PI / 2 - b), t / st); return q; } t -= st;
    if (t < a2) return at(r2, C, -PI / 2 - b + t / r2); t -= a2;
    return lerp(P(r2, C, PI / 2 + b), P(r1, 0, PI / 2 + b), t / st);
  }
}

// ---------- drawing
class View {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); this.cv = cv;
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw Error('This browser cannot run the 3D view (it needs WebGL 2).');
    gl.getExtension('OES_texture_float_linear');
    // Metal takes a triangle's flat values from its first corner, WebGL from its last. Left at the WebGL rule, Safari rewrites the whole
    // triangle list for every part to swap them: 17 GB, and the page is killed. All corners of a triangle hold the same values, so use the first.
    const pv = gl.getExtension('WEBGL_provoking_vertex'); if (pv) pv.provokingVertexWEBGL(pv.FIRST_VERTEX_CONVENTION_WEBGL);
    this.phone = Math.min(innerWidth, innerHeight) < 600; this.scale = 1; this.tex = {}; this.hot = 0; this.ghosting = false;
    const pr = (v, f) => { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.linkProgram(p); const u = {}; p.u = n => n in u ? u[n] : u[n] = gl.getUniformLocation(p, n); p.check = () => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('Drawing program failed: ' + (gl.getProgramInfoLog(p) || '') + sh.map(s => gl.getShaderInfoLog(s) || '').join('')); }; return p; };
    this.P = { main: pr(VS, FS), pre: pr(VS, FS_PRE), shadow: pr(VS, FS_SHADOW), pick: pr(VS, FS_PICK), ao: pr(VSQ, FS_AO), aob: pr(VSQ, FS_AOB), blur: pr(VSQ, FS_BLUR), out: pr(VSQ, FS_OUT), gas: pr(VS_GAS, FS_GAS), flow: pr(VS_FLOW, FS_FLOW) };
  }
  mk(w, h, inf, fmt, ty, data = null, filt) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, fmt, ty, data); filt = filt || gl.LINEAR; for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filt); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; }
  async load(say) {
    const gl = this.gl, get = async u => { const r = await fetch(u); if (!r.ok) throw Error('Could not load ' + u + '.'); return r; };
    // unpacked as it arrives, so the file never sits in memory in several copies
    const model = get('engine-model.json').then(async r => {
      const rd = r.body.getReader(), gz = new DecompressionStream('gzip'), wr = gz.writable.getWriter(), all = new Response(gz.readable).arrayBuffer(), td = new TextDecoder('latin1'); let n = 0, left = ''; all.catch(() => { });
      for (; ;) { const { done, value } = await rd.read(); let t = left + (done ? '' : td.decode(value, { stream: true }).replace(/[^A-Za-z0-9+/=]/g, '')); const k = done ? t.length : t.length & ~3; left = t.slice(k); t = t.slice(0, k); if (t) { const x = atob(t), u = new Uint8Array(x.length); for (let i = 0; i < u.length; i++) u[i] = x.charCodeAt(i); await wr.write(u); } if (done) break; n += value.length; say.load(n / 11626586, `${(n / 1e6).toFixed(1)} of 11.6 MB`); }
      await wr.close(); return new Uint8Array(await all); });
    const [G, B] = await Promise.all([get('engine.json').then(r => r.json()), model]); this.G = G; for (const p of Object.values(this.P)) p.check(); say.load(1, 'Putting it together'); await new Promise(r => setTimeout(r, 30));
    const nv = G.nv, ni = G.ni, d = G.dir, V = new ArrayBuffer(nv * 12 + 48), u16 = new Uint16Array(V), u8 = new Uint8Array(V), i8 = new Int8Array(V), I = new Uint32Array(ni + 6);
    { const o = d.pos[0], n3 = nv * 3; for (let k = 0; k < 3; k++) { let a = 0; for (let i = 0; i < nv; i++) { const j = k * nv + i; a = (a + (B[o + j] | B[o + n3 + j] << 8)) & 65535; u16[i * 6 + k] = a; } } const o2 = d.nrm[0], o3 = d.mat[0]; for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) i8[i * 12 + 8 + k] = B[o2 + k * nv + i] << 24 >> 24; u8[i * 12 + 6] = B[o3 + i]; } const o4 = d.idx[0]; let a = 0; for (let i = 0; i < ni; i++) { a = (a + (B[o4 + i] | B[o4 + ni + i] << 8 | B[o4 + 2 * ni + i] << 16 | B[o4 + 3 * ni + i] << 24)) | 0; I[i] = a; } }
    for (const p of G.parts) for (const [v0, i0, n] of [[p.v0, p.i0, p.n], p.mid, p.far].filter(Boolean)) for (let i = i0; i < i0 + n; i++) I[i] += v0;
    // the studio floor
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach((q, i) => { const j = nv + i; u16[j * 6] = q[0] * 65535; u16[j * 6 + 1] = q[1] * 65535; u8[j * 12 + 6] = 32; i8[j * 12 + 10] = 127; }); I.set([nv, nv + 1, nv + 2, nv, nv + 2, nv + 3], ni);
    G.floor = { k: '_floor', v0: nv, i0: ni, n: 6, lo: [-1900, -1900, -331], s: [3800, 3800, 1], anim: 'static', cut: 2, inst: [{ M: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0] }], ex: [0, 0, 1, 0], ord: 1, sys: '', floor: true, info: '', label: '' };
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    const rig = this.rig = new Rig(G.K); this.items = []; this.fc = {}; let slot = 0; this.parts = [...G.parts, G.floor];
    for (const p of this.parts) {
      p.c0 = [p.lo[0] + p.s[0] / 2, p.lo[1] + p.s[1] / 2, p.lo[2] + p.s[2] / 2]; p.rad = Math.hypot(...p.s) / 2; p.items = []; let list = p.inst;
      if (p.anim === 'chain') { list = []; for (let i = 0; i < rig.chain.n; i++) if ((i % 2 ? 'outer' : 'inner') === (p.tags.link || 'inner')) list.push({ M: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], i }); }
      for (const q of list) { const F = rig.frame(p.anim, q.c || 1, q.k || 'I', 0), it = { p, q, id: this.items.length + 1, M: q.M, L: F ? mm(inv(F), q.M) : q.M, c: q.c || 0, k: q.k || '', ex: q.explode || p.ex, ord: q.order ?? p.ord, label: q.label || p.label, hidden: false }; it.moves = !!F; it.wm = F ? new Array(12).fill(0) : null; it.home = [0, 1, 2].map(r => q.M[r * 4] * p.c0[0] + q.M[r * 4 + 1] * p.c0[1] + q.M[r * 4 + 2] * p.c0[2] + q.M[r * 4 + 3]); p.items.push(it); this.items.push(it); }
      p.slot = slot; slot += p.items.length;
    }
    this.nslot = slot; this.bufs = [0, 1].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, slot * 80, gl.DYNAMIC_DRAW); return b; }); this.arr = [new Float32Array(slot * 20), new Float32Array(slot * 20)];
    // Every part reads the one vertex buffer from its start, with whole 4-byte steps, and the triangle lists hold absolute vertex numbers.
    // Starting each part at its own place in the buffer made Safari and Chrome on a Mac keep a private copy of the model per part: 17 GB.
    for (const p of this.parts) { const vao = this.bufs.map(b => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (const i of [0, 2, 3, 4, 5, 6, 7]) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 12, 0); gl.vertexAttribPointer(2, 4, gl.BYTE, true, 12, 8); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 5; i++) { gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 80, p.slot * 80 + i * 16); gl.vertexAttribDivisor(3 + i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); return v; }), lv = (l, or) => l ? { vao, i0: l[1], n: l[2] } : or; p.near = { vao, i0: p.i0, n: p.n }; p.mid = lv(p.mid, p.near); p.far = lv(p.far, p.mid); p.use = p.near; }
    this.empty = gl.createVertexArray(); this.flows(G.flows);
    const S = this.SM = this.phone ? 1024 : 2048; this.tex.sm = this.mk(S, S, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); this.sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex.sm, 0); gl.drawBuffers([gl.NONE]);
    this.pf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.pf); this.tex.pk = this.mk(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex.pk, 0); const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, 1, 1); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r);
    this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  }
  flows(F) { // every fluid path becomes a row of points; beads ride along it in the vertex program
    const gl = this.gl, N = 96, R = this.rows = []; for (const [key, f] of Object.entries(F)) f.paths.forEach((p, i) => { let L = [0]; for (let j = 1; j < p.length; j++) L.push(L[j - 1] + Math.hypot(...sub(p[j], p[j - 1]))); const len = L[L.length - 1]; if (len < 5) return; const o = []; for (let j = 0, k = 0; j < N; j++) { const t = len * j / (N - 1); while (k < p.length - 2 && L[k + 1] < t) k++; const f_ = clamp((t - L[k]) / ((L[k + 1] - L[k]) || 1), 0, 1); o.push(mix(p[k][0], p[k + 1][0], f_), mix(p[k][1], p[k + 1][1], f_), mix(p[k][2], p[k + 1][2], f_), 1); } R.push({ key, turn: f.moves_with === 'crank', kind: f.kind, c: f.c ? f.c[i] : 0, len, r: f.r || 4, pts: o, s: 0, a: 0 }); });
    if (!R.length) return; this.tex.fp = this.mk(N, R.length, gl.RGBA32F, gl.RGBA, gl.FLOAT, new Float32Array(R.flatMap(r => r.pts)), gl.NEAREST); this.fst = new Float32Array(R.length * 8); this.tex.fs = this.mk(2, R.length, gl.RGBA32F, gl.RGBA, gl.FLOAT, this.fst, gl.NEAREST);
    const D = { air: 26, mix: 26, exhaust: 22, coolant: 15, oil: 11, fuel: 8, spark: 9, electric: 11 }, a = []; for (let i = 0; i < R.length; i++) { const n = Math.min(260, Math.max(4, Math.round(R[i].len / (D[R[i].kind] || 14) * clamp(R[i].r * R[i].r / 40, 1, 5)))); for (let j = 0; j < n; j++) a.push(i, (j + Math.random() * .6) / n, Math.random(), Math.random()); } this.nb = a.length / 4;
    this.fv = gl.createVertexArray(); gl.bindVertexArray(this.fv); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null);
  }
  targets(w, h) {
    if (this.RT && this.RT.w === w && this.RT.h === h) return this.RT; const gl = this.gl; if (this.RT) this.RT.del.forEach(f => f()); const del = [], fb = () => { const f = gl.createFramebuffer(); del.push(() => gl.deleteFramebuffer(f)); gl.bindFramebuffer(gl.FRAMEBUFFER, f); return f; }, rb = (f, a, W, H, n) => { const r = gl.createRenderbuffer(); del.push(() => gl.deleteRenderbuffer(r)); gl.bindRenderbuffer(gl.RENDERBUFFER, r); n ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, W, H) : gl.renderbufferStorage(gl.RENDERBUFFER, f, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); };
    const o = { w, h, del }, n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); o.ms = fb(); rb(gl.R11F_G11F_B10F, gl.COLOR_ATTACHMENT0, w, h, n); rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT, w, h, n);
    const mk = (a, b, inf, fmt, ty, filt, z) => { a = Math.max(1, a | 0); b = Math.max(1, b | 0); const x = { w: a, h: b, t: this.mk(a, b, inf, fmt, ty, null, filt) }; del.push(() => gl.deleteTexture(x.t)); x.f = fb(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x.t, 0); if (z) rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT, a, b, 0); return x; }, H = [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT], A2 = [gl.RG16F, gl.RG, gl.HALF_FLOAT];
    const q = this.preScale || .5; o.pre = mk(w * q, h * q, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, 1); o.ao = mk(w * q, h * q, ...A2, gl.LINEAR); o.ao2 = mk(w * q, h * q, ...A2, gl.LINEAR); o.a = mk(w, h, ...H); for (const [n, k] of [['b1', 4], ['b2', 4], ['c1', 16], ['c2', 16]]) o[n] = mk(w / k, h / k, ...H); return this.RT = o;
  }
  // the pose of one copy of a part: matrix, squash along z
  posed(it, s, out) {
    const p = it.p, phi = s.phi; let M = it.M; out.z = 1; let F = null; if (it.moves) { const c = it.c || 1, k = it.k || 'I', id = p.anim + c + k, h = this.fc[id] || (this.fc[id] = { phi: NaN, F: null, l: 0 }); if (h.phi !== phi) { h.F = this.rig.frame(p.anim, c, k, phi, out); h.l = out.l; h.phi = phi; } F = h.F; out.l = h.l; }
    if (F) { M = mmTo(it.wm, F, it.L); if (p.anim === 'spring') out.z = (this.G.K.SPRING_H - out.l) / this.G.K.SPRING_H; return M; }
    switch (p.anim) {
      case 'spin': if (/^fan_(rivets|bolt)$/.test(p.k)) { const R = rx((s.phiT * p.tags.ratio % 360) * RAD); R[7] = -R[6] * 150; R[11] = 150 - R[10] * 150; return mm(R, M); } return mm(M, rz((s.phiT * p.tags.ratio % 360) * RAD));
      case 'throttle': return mm(M, rz(p.tags.open * RAD * opened(s.throttle, p.tags.start || 0))); case 'choke': return mm(M, rz(p.tags.open * RAD * s.choke));
      case 'starter': return mm(M, mm(tz((p.tags.slide || 0) * s.engage), rz((s.starterA || 0) * (p.tags.ratio || 1))));
      case 'fuelarm': return mm(M, rx(p.tags.amp * RAD * Math.cos((phi - (p.tags.phase || 0)) / 2 * RAD)));
      case 'fuelslide': return mv(M, p.tags.slide, Math.cos((phi - p.tags.phase) / 2 * RAD));
      case 'tstat': return mv(M, p.tags.slide, smooth(80, 92, s.coolant)); case 'tslide': return mv(M, p.tags.slide, s.throttle);
      case 'starterlever': return mm(M, rx(p.tags.amp * RAD * s.engage)); case 'starterspring': out.z = 1 - p.tags.squash / p.tags.length * s.engage; return M;
      case 'tlink': { const g = p.tags, q = (P, O, o, st) => { const a = o * RAD * opened(s.throttle, st), c = Math.cos(a), n = Math.sin(a), x = P[0] - O[0], z = P[2] - O[2]; return [O[0] + x * c + z * n, P[1], O[2] - x * n + z * c]; }, a = q(g.A, g.Ap, g.Aopen, g.Astart), b = q(g.B, g.Bp, g.Bopen, g.Bstart), t = Math.atan2(b[2] - a[2], b[0] - a[0]) - Math.atan2(g.B[2] - g.A[2], g.B[0] - g.A[0]), c = Math.cos(t), n = Math.sin(t); return mm([c, 0, -n, a[0] - c * g.A[0] + n * g.A[2], 0, 1, 0, 0, n, 0, c, a[2] - n * g.A[0] - c * g.A[2]], M); }
      case 'breaker': { const x = ((phi + 10) % 90) / 90; return mm(M, rz(p.tags.amp * RAD * smooth(0, .12, x) * (1 - smooth(.25, .4, x)))); }
      case 'chain': { const c = this.rig.chain, q = c.L / c.n, t = phi * RAD * c.r1 + (it.q.i + .5) * q + (this.chainOff || 0), a = this.rig.loop(t - q / 2)[0], b = this.rig.loop(t + q / 2)[0], T = norm([0, b[0] - a[0], b[1] - a[1]]), o = [this.G.K.CHAIN_X, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let z = [0, T[2], -T[1]]; const c0 = [0, o[1], o[2] - mix(0, c.C, .5)]; const m = this.rig.loop(t)[2]; if (z[1] * m[0] + z[2] * m[1] < 0) z = [0, -z[1], -z[2]]; return fr(o, T, cross(z, T), z); }
      default: if (p.motion) return p.motion(it, s, M) || M;
    } return M;
  }
  // opt: {eye,target,fov,shift:[x,y],cut:[n,d]|null,explode,state,flowing,gas,exposure}
  compose(o) {
    const m = this.vp, ey = this.eye, fw = this.fwd, h1 = Math.hypot(m[0] - m[3], m[4] - m[7], m[8] - m[11]), h2 = Math.hypot(m[0] + m[3], m[4] + m[7], m[8] + m[11]), h3 = Math.hypot(m[1] - m[3], m[5] - m[7], m[9] - m[11]), h4 = Math.hypot(m[1] + m[3], m[5] + m[7], m[9] + m[11]);
    const [A, B] = this.arr, out = { z: 1, l: 0 }, e = o.explode, cut = o.cut; this.ghosting = false;
    for (const p of this.parts) {
      let a = 0, g = 0, z = 0, dn = 1e9; this.late.length = 0; for (const it of p.items) {
        const st = p.floor ? (o.nofloor ? -1 : 0) : o.look(it); it.vis = st; if (st < 0) continue; if (cut && p.cut === 1 && dot(it.home, cut.n) > cut.d + 4) { it.vis = -1; continue; }
        const M = this.posed(it, o.state, out), k = e > 0 ? smooth(0, 1, (e * 1.32 - it.ord) / .32 + 0) : 0, d = it.ex[3] * k + 0, arr = st === 1 ? B : A, w = o.offset ? o.offset(it) : null; it.ox = it.ex[0] * d + (w ? w[0] : 0); it.oy = it.ex[1] * d + (w ? w[1] : 0); it.oz = it.ex[2] * d + (w ? w[2] : 0); it.W = M; let seen = true; if (!p.floor) { const c = p.c0, r = p.rad, qx = M[0] * c[0] + M[1] * c[1] + M[2] * c[2] + M[3] + it.ox, qy = M[4] * c[0] + M[5] * c[1] + M[6] * c[2] + M[7] + it.oy, qz = M[8] * c[0] + M[9] * c[1] + M[10] * c[2] + M[11] + it.oz, near = (qx - ey[0]) * fw[0] + (qy - ey[1]) * fw[1] + (qz - ey[2]) * fw[2] - r;
          const cw = m[3] * qx + m[7] * qy + m[11] * qz + m[15], cx = m[0] * qx + m[4] * qy + m[8] * qz + m[12], cy = m[1] * qx + m[5] * qy + m[9] * qz + m[13]; seen = cw > -r && cx < cw + r * h1 && cx > -cw - r * h2 && cy < cw + r * h3 && cy > -cw - r * h4; /* is it anywhere in the picture */ if (seen && near < dn) dn = near; } if (!seen) { if (st !== 1) this.late.push(it, M, out.z, st); continue; } const j = (p.slot + (st === 1 ? g++ : a++)) * 20;
        for (let i = 0; i < 12; i++) arr[j + i] = M[i]; arr[j + 12] = it.ox; arr[j + 13] = it.oy; arr[j + 14] = it.oz; arr[j + 15] = out.z; arr[j + 16] = it.id; arr[j + 17] = st; arr[j + 18] = p.cut; arr[j + 19] = o.heat ? o.heat(it) : 0; it.W = M;
      } for (let l = 0; l < this.late.length; l += 4) { const it = this.late[l], M = this.late[l + 1], j = (p.slot + a + z++) * 20; for (let i = 0; i < 12; i++) A[j + i] = M[i]; A[j + 12] = it.ox; A[j + 13] = it.oy; A[j + 14] = it.oz; A[j + 15] = this.late[l + 2]; A[j + 16] = it.id; A[j + 17] = this.late[l + 3]; A[j + 18] = p.cut; A[j + 19] = 0;
      } { const mm = dn > 1e8 ? 0 : dn * this.mmpx * (o.fine || (this.scale < .75 ? 1.5 : 1)); p.use = mm > 1.1 ? p.far : mm > .33 ? p.mid : p.near; } p.nt = a + z; p.na = a; p.ng = g; if (g) this.ghosting = true;
    }
    const gl = this.gl; [A, B].forEach((x, i) => { if (i && !this.ghosting) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.bufs[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, x); });
  }
  at(it) { const m = it.W || it.M, c = it.p.c0; return [m[0] * c[0] + m[1] * c[1] + m[2] * c[2] + m[3] + (it.ox || 0), m[4] * c[0] + m[5] * c[1] + m[6] * c[2] + m[7] + (it.oy || 0), m[8] * c[0] + m[9] * c[1] + m[10] * c[2] + m[11] + (it.oz || 0)]; }
  draw(P, i, skip, full, far) { const gl = this.gl; gl.uniform4fv(P.u('uCut'), this.cutv); gl.uniform1f(P.u('uCutOn'), this.cutOn); if (P.u('uEye')) gl.uniform3fv(P.u('uEye'), this.eye); const caps = this.cutOn && !i && (P !== this.P.shadow || full) && P !== this.P.pick; for (const p of this.parts) { const n = i ? p.ng : far ? p.nt : p.na, u = far ? p.mid : p.use; if (!n || (skip && skip(p)) || (caps && p.cut === 0)) continue; if (!p.floor && n === 1 && p.rad / this.dist < this.tiny) continue; if (P.u('uAl')) gl.uniform1f(P.u('uAl'), p.al || 0); gl.uniform3fv(P.u('uLo'), p.lo); gl.uniform3fv(P.u('uS'), p.s); gl.bindVertexArray(u.vao[i]); gl.drawElementsInstanced(gl.TRIANGLES, u.n, gl.UNSIGNED_INT, u.i0 * 4, n); }
    // cut castings go in two passes: insides first, pulled a hair closer, so paper-thin creases in the mesh cannot scratch the painted cut
    if (caps) { gl.enable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); for (const [f, h] of [[gl.FRONT, -520], [gl.BACK, 0]]) { gl.cullFace(f); gl.polygonOffset(0, h); for (const p of this.parts) { const n = p.na, u = p.use; if (!n || p.cut !== 0) continue; if (P.u('uAl')) gl.uniform1f(P.u('uAl'), p.al || 0); gl.uniform3fv(P.u('uLo'), p.lo); gl.uniform3fv(P.u('uS'), p.s); gl.bindVertexArray(u.vao[0]); gl.drawElementsInstanced(gl.TRIANGLES, u.n, gl.UNSIGNED_INT, u.i0 * 4, n); } } gl.disable(gl.CULL_FACE); gl.disable(gl.POLYGON_OFFSET_FILL); } }
  bind(P, list) { const gl = this.gl; list.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u(n), i); }); }
  quad(P, dst, w, h, t) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.viewport(0, 0, w, h); gl.useProgram(P); this.bind(P, t); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  lights(az) { // big softboxes that half-follow the camera, so metal always has something to reflect
    const c = Math.cos(az), s = Math.sin(az), C = [], U = [], V = [], E = []; const L = this.L || 1, box = (x, y, z, w, h, col, k) => { const p = [x * c - y * s, x * s + y * c, z], f = norm(sub([0, 0, 90], p)), u = norm(cross(f, Math.abs(f[2]) > .98 ? [0, 1, 0] : [0, 0, 1])), v = cross(u, f); C.push(...p, 0); U.push(...u, w); V.push(...v, h); E.push(...col.map(q => q * k * L)); };
    box(700, 900, 1350, 620, 380, [1, .965, .92], 5.4); box(1500, -900, 500, 130, 640, [.80, .89, 1], 6.5); box(-700, 1500, 420, 110, 600, [1, .86, .70], 5.5); box(-300, -300, 1750, 900, 260, [1, 1, 1], 2.6); { const q = norm(sub(this.eye, [0, 0, 60])), g = norm([q[0] + q[1] * .35, q[1] - q[0] * .35, Math.max(q[2], -.1) + .12]), p = [g[0] * 1900, g[1] * 1900, 60 + g[2] * 1900], f = norm(sub([0, 0, 60], p)), u = norm(cross(f, [0, 0, 1])), v = cross(u, f); C.push(...p, 0); U.push(...u, 560); V.push(...v, 330); E.push(3.4 * L, 3.3 * L, 3.2 * L); } return { C, U, V, E }; }
  camera(o, w, h) { const tf = Math.tan(o.fov * RAD / 2), eye = o.eye, dist = this.dist = Math.hypot(...sub(eye, o.target)), near = Math.max(4, dist * .06), far = dist + 5200, sx = o.shift ? o.shift[0] : 0, sy = o.shift ? o.shift[1] : 0; this.eye = eye; this.tan = [tf * w / h, tf]; const pr = new Float32Array([h / w / tf, 0, 0, 0, 0, 1 / tf, 0, 0, sx, sy, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]); this.V = lookAt(eye, o.target); this.fwd = norm(sub(o.target, eye)); this.vp = mul4(pr, this.V); this.sh = [sx, sy]; }
  render(o, w, h, dst = null) {
    const gl = this.gl, R = this.targets(w, h), P = this.P; this.camera(o, w, h); this.tiny = .0006; this.cutOn = o.cut ? 1 : 0; this.cutv = o.cut ? [...o.cut.n, o.cut.d] : [0, 0, 1, 1e6]; this.mmpx = 2 * this.tan[1] / h; this.late = this.late || []; this.compose(o);
    const L = this.lights(o.light ?? 0), key = L.C.slice(0, 3), e = o.explode, half = 430 + 720 * e, ct = [0, 0, 60], ld = norm(sub(key, ct)), lv = lookAt(add(ct, ld, 2600), ct), lp = new Float32Array([1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, -2 / 5200, 0, 0, 0, -1, 1]), half2 = this.scale < .9 && !dst && !o.fine && (this.odd = !this.odd) && this.sm0 && Math.abs(this.half0 - half) < 1, sm = half2 ? this.sm0 : mul4(lp, lv); this.sm0 = sm; this.half0 = half; // when the picture is already being drawn smaller to keep up, shadows are redrawn every other frame
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true);
    if (!half2) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, this.SM, this.SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2); gl.useProgram(P.shadow); gl.uniformMatrix4fv(P.shadow.u('uVP'), false, sm); this.draw(P.shadow, 0, p => p.floor || p.rad < 5, 0, 1); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.pre.f); gl.viewport(0, 0, R.pre.w, R.pre.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P.pre); gl.uniformMatrix4fv(P.pre.u('uVP'), false, this.vp); gl.uniform3fv(P.pre.u('uFwd'), this.fwd); this.draw(P.pre, 0);
    gl.disable(gl.DEPTH_TEST); gl.useProgram(P.ao); gl.uniform4f(P.ao.u('uK'), this.tan[0], this.tan[1], o.aoR || 46, R.ao.h); gl.uniformMatrix4fv(P.ao.u('uV'), false, this.V); this.quad(P.ao, R.ao.f, R.ao.w, R.ao.h, [['uG', R.pre.t]]);
    gl.useProgram(P.aob); gl.uniform2f(P.aob.u('uD'), 1 / R.ao.w, 0); this.quad(P.aob, R.ao2.f, R.ao.w, R.ao.h, [['uT', R.ao.t]]); gl.uniform2f(P.aob.u('uD'), 0, 1 / R.ao.h); this.quad(P.aob, R.ao.f, R.ao.w, R.ao.h, [['uT', R.ao2.t]]); gl.enable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.ms); gl.viewport(0, 0, w, h); gl.clearColor(.0065, .0062, .006, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.colorMask(false, false, false, false); gl.useProgram(P.shadow); gl.uniformMatrix4fv(P.shadow.u('uVP'), false, this.vp); this.draw(P.shadow, 0, null, 1); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); // depth first, so only what is seen gets shaded
    const M = P.main; gl.useProgram(M); gl.uniformMatrix4fv(M.u('uVP'), false, this.vp); gl.uniformMatrix4fv(M.u('uSM'), false, sm); gl.uniform2f(M.u('uRes'), w, h); gl.uniform4fv(M.u('uLc'), L.C); gl.uniform4fv(M.u('uLu'), L.U); gl.uniform4fv(M.u('uLv'), L.V); gl.uniform3fv(M.u('uLe'), L.E); const fl = this.flames(o); gl.uniform4fv(M.u('uFl'), fl.p); gl.uniform3fv(M.u('uFc'), fl.c); gl.uniform1f(M.u('uGhost'), 0); this.bind(M, [['uSh', this.tex.sm], ['uAO', R.ao.t]]); this.draw(M, 0); gl.depthFunc(gl.LESS);
    if (o.gas) this.gas(o, w, h, R);
    if (this.nb && o.flow) this.beads(o, w, h);
    if (this.ghosting) { // only the nearest skin of the glass parts is drawn, so what matters stays readable
      gl.colorMask(false, false, false, false); gl.useProgram(P.shadow); gl.uniformMatrix4fv(P.shadow.u('uVP'), false, this.vp); this.draw(P.shadow, 1); gl.colorMask(true, true, true, true);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.useProgram(M); this.bind(M, [['uSh', this.tex.sm], ['uAO', R.ao.t]]); gl.uniform1f(M.u('uGhost'), 1); this.draw(M, 1); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.a.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST);
    const bl = (s, d, x, y, c) => { gl.useProgram(P.blur); gl.uniform2f(P.blur.u('uD'), x / d.w, y / d.h); gl.uniform1f(P.blur.u('uC'), c); this.quad(P.blur, d.f, d.w, d.h, [['uT', s.t]]); }; bl(R.a, R.b1, 1, 0, 1); bl(R.b1, R.b2, 0, 1, 0); bl(R.b2, R.c1, 1.2, 0, 0); bl(R.c1, R.c2, 0, 1.2, 0);
    gl.useProgram(P.out); gl.uniform1f(P.out.u('uE'), o.exposure || 1.15); gl.uniform1f(P.out.u('uTm'), (o.time * 1000) % 977); gl.uniform2f(P.out.u('uP'), 1.3 / R.pre.w, 1.3 / R.pre.h); this.quad(P.out, dst, w, h, [['uT', R.a.t], ['uB', R.b2.t], ['uB2', R.c2.t], ['uG', R.pre.t]]);
  }
  cyl(c, phi) { const s = this.rig.side(c), z = this.rig.bdir(s), x = this.rig.cx(c), K = this.G.K; return { s, z, o: [x, 0, 0], crown: this.rig.pin(c, phi) + K.COMP_H, plug: this.rig.bank(s, K.PLUG.u - 3, K.PLUG.v + 6, K.plug_x[c - 1]) }; }
  flames(o) { const p = [], c = [], S = o.state; for (let i = 1; i <= 8; i++) { const y = this.cyl(i, S.phi), b = o.gas ? S.burn[i - 1] : 0, T = S.T[i - 1], hot = clamp((T - 900) / 1700, 0, 1), I = b > .002 && !o.dark?.(i) ? (.25 + .75 * b) * hot * hot * 5 : 0, u = mix(y.crown, 240, .5), off = o.gasOff ? o.gasOff(i) : [0, 0, 0]; p.push(y.o[0] + off[0], y.z[1] * u + off[1], y.z[2] * u + off[2], I); c.push(1, mix(.35, .62, hot), mix(.08, .3, hot)); } return { p, c }; }
  gas(o, w, h, R) {
    const gl = this.gl, P = this.P.gas, S = o.state; gl.useProgram(P); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.empty); gl.uniformMatrix4fv(P.u('uVP'), false, this.vp); gl.uniform3fv(P.u('uEye'), this.eye); gl.uniform3fv(P.u('uFwd'), this.fwd); gl.uniform2f(P.u('uRes'), w, h); gl.uniform4fv(P.u('uCut'), this.cutv); gl.uniform1f(P.u('uCutOn'), this.cutOn); gl.uniform1f(P.u('uT'), (S.phiT / 14) % 4096); this.bind(P, [['uG', R.pre.t]]);
    gl.enable(gl.CULL_FACE); const list = []; for (let c = 1; c <= 8; c++) { if (o.dark?.(c)) continue; const i = c - 1, y = this.cyl(c, S.phi), a = ((S.phi - this.rig.tdc(c)) % 720 + 720) % 720, ex = a > 130 && a < 380 ? smooth(130, 165, a) * (1 - smooth(340, 380, a)) : 0; const sp = S.sparkAge[i] < 16 && S.wet ? 1 - S.sparkAge[i] / 16 : 0; if (S.burn[i] < .002 && ex < .01 && !sp) continue; const off = o.gasOff ? o.gasOff(c) : [0, 0, 0]; list.push({ c, y, sp, ex: S.wet && S.lit[i] ? ex : 0, off, d: Math.hypot(...sub(this.eye, [y.o[0], y.z[1] * 200, y.z[2] * 200])) }); } list.sort((a, b) => b.d - a.d);
    for (const { c, y, sp, ex, off } of list) { const i = c - 1, X = [1, 0, 0], Yv = cross(y.z, X); gl.uniform3fv(P.u('uO'), add(y.o, off)); gl.uniform3fv(P.u('uOff'), off); gl.uniform3fv(P.u('uA'), y.z); gl.uniform3fv(P.u('uB2'), X); gl.uniform3fv(P.u('uC2'), Yv); gl.uniform3fv(P.u('uPl'), add(y.plug, off)); gl.uniform4f(P.u('uD'), y.crown + .3, this.G.K.DECK + 24, this.G.K.BORE / 2 - .3, sp); gl.uniform4f(P.u('uG4'), S.burn[i] > .002 ? Math.max(4, S.flame[i]) : 0, S.burn[i], S.T[i], ex); gl.cullFace(this.cullSign ? gl.BACK : gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, 36); }
    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  beads(o, w, h) {
    const gl = this.gl, P = this.P.flow, C = { air: [.55, .80, 1], mix: [.62, .90, .72], exhaust: [1, .42, .16], coolant: [.18, .55, 1], oil: [1, .66, .08], fuel: [1, .30, .42], spark: [.62, .70, 1], electric: [1, .84, .34] }, Z = { air: 2.1, mix: 2, exhaust: 2.2, coolant: 2.6, oil: 1.9, fuel: 1.6, spark: 2.8, electric: 2.2 }, G = { electric: 1, air: 1, mix: 1, exhaust: 1, spark: 1 }; let any = false;
    this.rows.forEach((r, i) => { const f = o.flow(r), a = f ? f.a : 0, j = i * 8, c = f && f.c || C[r.kind] || [1, 1, 1]; if (a > .01) any = true; this.fst.set([f ? f.s : 0, a, (Z[r.kind] || 2) * (f && f.z || 1), r.turn ? 2 : G[r.kind] ? 1 : 0, c[0], c[1], c[2], Math.max(0, r.r - 1.5)], j); }); if (!any) return;
    gl.useProgram(P); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex.fs); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2, this.rows.length, gl.RGBA, gl.FLOAT, this.fst); this.bind(P, [['uPt', this.tex.fp], ['uSt', this.tex.fs]]); gl.uniformMatrix4fv(P.u('uVP'), false, this.vp); gl.uniform1f(P.u('uPhi'), o.state.phi * RAD); gl.uniform2f(P.u('uPx'), 1 / this.tan[0], 1 / this.tan[1]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (o.flowOver) gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.fv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nb); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  // which part is under the pointer (px, py in 0..1 from the top left)
  pick(px, py) { const gl = this.gl, P = this.P.pick, nx = px * 2 - 1, ny = 1 - py * 2, { w, h } = this.RT, m = new Float32Array([w, 0, 0, 0, 0, h, 0, 0, 0, 0, 1, 0, -nx * w, -ny * h, 0, 1]); gl.bindFramebuffer(gl.FRAMEBUFFER, this.pf); gl.viewport(0, 0, 1, 1); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.useProgram(P); gl.uniformMatrix4fv(P.u('uVP'), false, mul4(m, this.vp)); this.draw(P, 0); const b = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); const it = this.items[b[0] + b[1] * 256 - 1]; return it && !it.p.floor ? it : null; }
  project(p) { const m = this.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5, .5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5, w]; }
}
