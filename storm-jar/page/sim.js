// The weather. A small cloud-resolving model: anelastic air on a staggered grid, moist thermodynamics,
// Kessler rain, a simple ice scheme and charge separation. Every field lives in a flat texture atlas and
// every pass is one fragment shader. Lengths in cells, times in seconds, water in g/kg, charge in nC/m3.
const SIZE = { R: 6000, H: 15000 };                 // metres of sky inside the glass

// Standard storm sounding: Weisman & Klemp (1982). Hydrostatic pressure is integrated on half levels.
function sounding(M) {
  const g = 9.81, cp = 1004, Rd = 287, ztr = 12000, dz = SIZE.H / M / 2, out = new Float32Array((2 * M + 1) * 4);
  const th = z => z < ztr ? 300 + 43 * (z / ztr) ** 1.25 : 343 * Math.exp(g / (cp * 213) * (z - ztr));
  let pi = 1;
  for (let i = 0; i <= 2 * M; i++) {
    const z = i * dz, t = th(z); if (i) pi -= g / cp * dz / th(z - dz / 2);
    const T = t * pi, p = 1e5 * pi ** (cp / Rd), es = 611.2 * Math.exp(17.67 * (T - 273.15) / (T - 29.65));
    const rh = z < ztr ? 1 - .75 * (z / ztr) ** 1.25 : .25;
    out.set([t, pi, p / (Rd * T), rh * 622 * es / (p - es)], i * 4);
  }
  return out;
}

const LIB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform int N, M, C; uniform float dt, dx, Rs; uniform int sc; uniform vec2 AS; uniform sampler2D PR;
const float KW = 1.3, G = 9.81, CP = 1004., RD = 287., LV = 2.5e6, LF = 3.34e5;
ivec3 cell() { ivec2 f = ivec2(gl_FragCoord.xy), t = f / N; return ivec3(f.x - t.x * N, t.y * C + t.x, f.y - t.y * N); }
ivec2 at(ivec3 c) { return ivec2((c.y % C) * N + c.x, (c.y / C) * N + c.z); }
vec4 F(sampler2D t, ivec3 c) { return texelFetch(t, at(clamp(c, ivec3(0), ivec3(N, M, N) - 1)), 0); }
vec4 S(sampler2D t, vec3 p) {
  float y = clamp(p.y - .5, 0., float(M) - 1.001), j = floor(y); vec2 h = clamp(p.xz, .5, float(N) - .5); int a = int(j), b = a + 1;
  return mix(textureLod(t, (h + float(N) * vec2(a % C, a / C)) * AS, 0.), textureLod(t, (h + float(N) * vec2(b % C, b / C)) * AS, 0.), y - j); }
bool solid(ivec3 c) { return length(vec2(c.xz) + .5 - float(N) * .5) > Rs || c.y < 0 || c.y >= M; }
vec3 wall(vec3 p) { vec2 d = p.xz - float(N) * .5; float r = length(d), m = float(N) * .5 - 1.5; if (r > m) p.xz = float(N) * .5 + d * m / r; p.y = clamp(p.y, .5, float(M) - .5); return p; }
vec4 prof(int half2) { return texelFetch(PR, ivec2(clamp(half2, 0, 2 * M), 0), 0); }
float th0(float y) { float z = max(y * dx, 0.); return z < 12000. ? 300. + 43. * pow(z / 12000., 1.25) : 343. * exp(4.5872e-5 * (z - 12000.)); }
vec3 vel(sampler2D V, vec3 p) { return vec3(S(V, p + vec3(.5,0,0)).x, S(V, p + vec3(0,.5,0)).y, S(V, p + vec3(0,0,.5)).z); }
vec3 back(sampler2D V, vec3 p, float h) { vec3 a = vel(V, p); return p - h * vel(V, p - .5 * h * a); }
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
`;
const NB = `void rng(sampler2D t, vec3 p, inout vec4 lo, inout vec4 hi) { ivec3 b = ivec3(floor(p - .5)); lo = vec4(1e9); hi = -lo;
  for (int i = 0; i < 8; i++) { vec4 v = F(t, b + ivec3(i & 1, i >> 1 & 1, i >> 2)); lo = min(lo, v); hi = max(hi, v); } }`;

const PO = `uniform sampler2D P, D;
  vec2 nb(ivec3 c) { float r = prof((2 * c.y + 1) * sc).z, u = prof((2 * c.y + 2) * sc).z, d = prof(2 * c.y * sc).z, s = 0., w = 0.; ivec3 k;
    k = c + ivec3(1,0,0); if (!solid(k)) { s += r * F(P, k).x; w += r; } k = c - ivec3(1,0,0); if (!solid(k)) { s += r * F(P, k).x; w += r; }
    k = c + ivec3(0,0,1); if (!solid(k)) { s += r * F(P, k).x; w += r; } k = c - ivec3(0,0,1); if (!solid(k)) { s += r * F(P, k).x; w += r; }
    if (c.y + 1 < M) { s += u * F(P, c + ivec3(0,1,0)).x; w += u; } if (c.y > 0) { s += d * F(P, c - ivec3(0,1,0)).x; w += d; } return vec2(s, max(w, 1e-6)); }
`;
const FS = {
  // scalars: semi-Lagrangian step (dir=1 forward in time, -1 the return trip that measures its own error)
  advS: `uniform sampler2D V, A, B; uniform float dir; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
  void main() { vec3 c = vec3(cell()) + .5, q = wall(c), p = wall(back(V, q, dt * dir / dx)); a = S(A, p); b = S(B, p); a.x += th0(p.y) - th0(q.y); }`,
  corS: NB + `uniform sampler2D V, A, B, A1, B1, A2, B2; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
  void main() { ivec3 i = cell(); vec3 q = wall(vec3(i) + .5), p = wall(back(V, q, dt / dx)); vec4 lo, hi; ivec2 t = at(i); bool s = solid(i);
    a = texelFetch(A1, t, 0); b = texelFetch(B1, t, 0); if (s) return;
    a += .5 * (texelFetch(A, t, 0) - texelFetch(A2, t, 0)); rng(A, p, lo, hi); float d = th0(p.y) - th0(q.y); lo.x += d; hi.x += d; a = clamp(a, lo, hi);
    b += .5 * (texelFetch(B, t, 0) - texelFetch(B2, t, 0)); rng(B, p, lo, hi); b = clamp(b, lo, hi); }`,
  // condensation, freezing, rain, evaporation, charging, ground heating
  micro: `uniform sampler2D A, B, V; uniform float heat, wet, time, nb; uniform vec2 spot; uniform vec4 bolt[24];
  layout(location=0) out vec4 a; layout(location=1) out vec4 b;
  float vt(float q, float r) { return q < .001 ? 0. : 36.34 * pow(1e-6 * r * q, .1346) * sqrt(1.16 / r); }
  float ice(float T) { return smoothstep(-2., -34., T - 273.15); }
  float qsat(float T, float p) { float t = T - 273.15, i = ice(T), e = mix(611.2 * exp(17.67 * t / (t + 243.5)), 611.2 * exp(22.46 * t / (t + 272.62)), i); return 622. * e / max(p - e, 1.); }
  void main() { ivec3 c = cell(); a = F(A, c); b = F(B, c); if (solid(c)) return;
    vec4 P = prof(2 * c.y + 1); float pi = P.y, rho = P.z, p = 1e5 * pow(pi, CP / RD), z = (float(c.y) + .5) * dx, w = .5 * (F(V, c).y + F(V, c + ivec3(0,1,0)).y);
    // rain, hail and the charge they carry fall as a flux between cells
    float up = c.y < M - 1 ? 1. : 0.; ivec3 u = c + ivec3(0,1,0); float ru = prof(2 * c.y + 3).z; vec4 au = F(A, u) * up, bu = F(B, u) * up;
    float v0 = min(vt(a.w, rho) * dt / dx, .9), v1 = min(vt(au.w, ru) * dt / dx, .9);
    a.w += (ru * au.w * v1) / rho - a.w * v0; b.x += bu.x * v1 - b.x * v0;
    a.yzw = max(a.yzw, 0.);
    float T = (P.x + a.x) * pi, fi = ice(T), L = (LV + fi * LF) / CP * 1e-3 / pi;   // K of theta per g/kg
    // cloud: condense what the air cannot hold, evaporate cloud where it can. Ice crystals go slowly.
    float qs = qsat(T, p), dq = (a.y - qs) / (1. + (LV + fi * LF) * LV * qs * 1e-3 / (CP * 461.5 * T * T));
    if (dq < 0.) dq = max(dq * mix(1., min(1., dt / 240.), fi), -a.z);
    a.y -= dq; a.z += dq; a.x += L * dq;
    // droplets freeze as they rise and release a little more heat
    float dT = -G / CP * w * dt; if (dT < 0.) a.x += LF / CP * 1e-3 / pi * (a.z + .6 * a.w) * max(ice(T + dT) - fi, 0.);
    // rain: droplets merge, drops sweep up droplets, drops dry out below the cloud
    float au1 = min(dt * mix(.001, .0005, fi) * max(a.z - 1., 0.) + dt * 2.2 * a.z * pow(a.w * 1e-3, .875), a.z); a.z -= au1; a.w += au1;
    float sub = max(1. - a.y / qs, 0.), rq = rho * 1e-6 * a.w, ev = min(a.w, dt * 1e3 / (rho * 1e-3) * sub * (1.6 + 124.9 * pow(rq, .2046)) * pow(rq, .525) / (5.4e5 + 2.55e6 / (p * .01 * qs * 1e-3)));
    if (a.w > 1e-4) { a.w -= ev; a.y += ev; a.x -= (LV + fi * LF) / CP * 1e-3 / pi * ev; }
    // charge: hail bumps ice crystals. Colder than -15 C the hail leaves negative, warmer it leaves positive.
    float t = T - 273.15, zone = smoothstep(-2., -8., t) * smoothstep(-42., -28., t);
    float k = 2e-2 * zone * min(a.w, 5.) * min(a.z, 3.) * clamp((-t - 15.) / 5., -KW, 1.) * dt; b.x -= k; b.y += k;
    float leak = dt / mix(120., 1500., smoothstep(.01, .1, a.z + a.w)); b.xy *= 1. - min(leak, 1.);
    b.xy = clamp(b.xy, -12., 12.);
    for (int i = 0; i < int(nb); i++) { vec3 d = (vec3(c) + .5) * dx - bolt[i].xyz; b.xy *= 1. - .75 * exp(-dot(d, d) / 1.7e6); }
    // the ground: a warm wet patch, and slow recovery of the rest of the jar towards the starting sky
    vec2 h = (vec2(c.xz) + .5) * dx - ${SIZE.R}. - spot; float s = exp(-dot(h, h) / 6e6), cap = mix(4., 16.5, wet), q0 = min(cap, P.w);
    float low = exp(-z * z / 2.5e5), n = hash(vec3(c) + floor(time / 60.) * 7.);
    a.x += (heat * 5.5 * s * (.7 + .6 * n) - a.x) * step(a.x, heat * 5.5 * s) * low * dt / 100.;
    a.y += (q0 + 1. * wet * s - a.y) * low * dt / (a.y < q0 ? 300. : 900.) * (.4 + s);
    float clear = 1. - smoothstep(.0, .05, a.z + a.w); a.x -= a.x * dt / mix(9e3, 1500., clear); a.y += (q0 - a.y) * clear * dt / 1500.; }`,
  advV: `uniform sampler2D V, W; uniform float dir; out vec4 o;
  void main() { vec3 c = vec3(cell()); float h = dt * dir / dx; o = vec4(S(W, back(V, c + vec3(0,.5,.5), h) + vec3(.5,0,0)).x, S(W, back(V, c + vec3(.5,0,.5), h) + vec3(0,.5,0)).y, S(W, back(V, c + vec3(.5,.5,0), h) + vec3(0,0,.5)).z, 0.); }`,
  // velocity: error correction, then buoyancy, spin, drag and the walls
  corV: NB + `uniform sampler2D V, V1, V2, A; uniform float f, wet; out vec4 o;
  float buoy(ivec3 c) { vec4 a = F(A, c); vec4 P = prof(2 * c.y + 1); return G * (a.x / P.x + .00061 * (a.y - min(P.w, mix(4., 16.5, wet))) - .001 * (a.z + a.w)); }
  void main() { ivec3 c = cell(); ivec2 t = at(c); vec3 q = vec3(c); float h = dt / dx; vec4 lo, hi; o = texelFetch(V1, t, 0) + .5 * (texelFetch(V, t, 0) - texelFetch(V2, t, 0));
    rng(V, back(V, q + vec3(0,.5,.5), h) + vec3(.5,0,0), lo, hi); o.x = clamp(o.x, lo.x, hi.x);
    rng(V, back(V, q + vec3(.5,0,.5), h) + vec3(0,.5,0), lo, hi); o.y = clamp(o.y, lo.y, hi.y);
    rng(V, back(V, q + vec3(.5,.5,0), h) + vec3(0,0,.5), lo, hi); o.z = clamp(o.z, lo.z, hi.z);
    if (c.y > 0) o.y += dt * .5 * (buoy(c) + buoy(c - ivec3(0,1,0)));
    float un = S(V, q + vec3(1.,.5,0)).x, wn = S(V, q + vec3(0,.5,1.)).z;
    o.x += dt * f * wn; o.z -= dt * f * un;
    if (c.y == 0) o.xz *= 1. - min(dt * .002, 1.);
    float z = (float(c.y) + .5) * dx; o.xyz *= 1. - min(dt * .02 * smoothstep(12800., 15000., z), 1.);
    bool s = solid(c); if (s || solid(c - ivec3(1,0,0))) o.x = 0.; if (s || solid(c - ivec3(0,1,0))) o.y = 0.; if (s || solid(c - ivec3(0,0,1))) o.z = 0.; o.w = 0.; }`,
  div: `uniform sampler2D V; out vec4 o; void main() { ivec3 c = cell(); if (solid(c)) { o = vec4(0); return; } float r = prof(2 * c.y + 1).z; vec3 v = F(V, c).xyz;
    float vt = c.y + 1 < M ? F(V, c + ivec3(0,1,0)).y : 0.;
    o = vec4(r * (F(V, c + ivec3(1,0,0)).x - v.x + F(V, c + ivec3(0,0,1)).z - v.z) + prof(2 * c.y + 2).z * vt - prof(2 * c.y).z * v.y); }`,
  // pressure: multigrid. sm smooths, res measures what is left, up brings the coarse correction back
  sm: PO + `uniform float om; out vec4 o; void main() { ivec3 c = cell(); if (solid(c)) { o = vec4(0); return; } vec2 s = nb(c); float p = F(P, c).x; o = vec4(p + om * ((s.x - F(D, c).x) / s.y - p)); }`,
  res: PO + `out vec4 o; void main() { ivec3 c = cell(); if (solid(c)) { o = vec4(0); return; } vec2 s = nb(c); o = vec4(F(D, c).x - s.x + s.y * F(P, c).x); }`,
  up: `uniform sampler2D P, Q; uniform int N2, C2, M2; uniform vec2 AS2; out vec4 o;
  void main() { ivec3 c = cell(); if (solid(c)) { o = vec4(0); return; } vec3 p = (vec3(c) + .5) * .5; float y = clamp(p.y - .5, 0., float(M2) - 1.001), j = floor(y); vec2 h = clamp(p.xz, .5, float(N2) - .5); int a = int(j), b = a + 1;
    o = vec4(F(P, c).x + mix(textureLod(Q, (h + float(N2) * vec2(a % C2, a / C2)) * AS2, 0.).x, textureLod(Q, (h + float(N2) * vec2(b % C2, b / C2)) * AS2, 0.).x, y - j)); }`,
  down: `uniform sampler2D Q; uniform int C2; out vec4 o; uniform int N2; void main() { ivec3 c = cell(); float s = 0.; for (int i = 0; i < 8; i++) { ivec3 k = 2 * c + ivec3(i & 1, i >> 1 & 1, i >> 2); s += texelFetch(Q, ivec2((k.y % C2) * N2 + k.x, (k.y / C2) * N2 + k.z), 0).x; } o = vec4(solid(c) ? 0. : .5 * s); }`,
  proj: `uniform sampler2D V, P; out vec4 o; void main() { ivec3 c = cell(); o = F(V, c); if (solid(c)) { o = vec4(0); return; } float p = F(P, c).x;
    if (!solid(c - ivec3(1,0,0))) o.x -= p - F(P, c - ivec3(1,0,0)).x; if (!solid(c - ivec3(0,1,0))) o.y -= p - F(P, c - ivec3(0,1,0)).x; if (!solid(c - ivec3(0,0,1))) o.z -= p - F(P, c - ivec3(0,0,1)).x; }`,
  // displacement fields: they carry the fine cloud texture along with the wind
  disp: `uniform sampler2D V, E, K; uniform vec2 keep; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
  void main() { vec3 c = wall(vec3(cell()) + .5), p = wall(back(V, c, dt / dx)); vec4 d = vec4(p - c, 0); a = (S(E, p) + d) * keep.x; b = (S(K, p) + d) * keep.y; }`,
  gnd: `uniform sampler2D A, R; out vec4 o; void main() { ivec2 q = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(A, q, 0); o = texelFetch(R, q, 0); float v = a.w < .001 ? 0. : 36.34 * pow(1.16e-6 * a.w, .1346);
    float f = 1.16e-3 * a.w * v; o.x += f * dt; o.y = o.y * (1. - dt / 1500.) + f * dt; o.z = f * 3600.; o.w = a.x; }`,
  coarse: `uniform sampler2D A, B, V; uniform ivec2 cn; out vec4 o; void main() { ivec2 f = ivec2(gl_FragCoord.xy), t = f / cn.x; int j = t.y * 5 + t.x; vec3 c = vec3(f.x - t.x * cn.x, j, f.y - t.y * cn.x), k = vec3(N, M, N) / vec3(cn.x, cn.y, cn.x);
    float q = 0., m = 0., w = -99., r = 0.; for (int i = 0; i < 8; i++) { vec3 p = (c + .25 + .5 * vec3(i & 1, i >> 1 & 1, i >> 2)) * k; vec4 a = S(A, p); vec2 b = S(B, p).xy; q += b.x + b.y; m += a.z; r += a.w; w = max(w, S(V, p + vec3(0,.5,0)).y); } o = vec4(q / 8., m / 8., w, r / 8.); }`,
};

class Sim {
  constructor(gl, N, full = true) {
    const M = N * 5 / 4, C = Math.ceil(Math.sqrt(M)); this.gl = gl; this.N = N; this.M = M; this.C = C; this.W = C * N; this.Hh = Math.ceil(M / C) * N; this.dx = SIZE.H / M;
    this.rf = full ? gl.R32F : gl.R16F; this.fmt = full ? gl.RGBA32F : gl.RGBA16F; this.time = 0; this.heat = .7; this.wet = .8; this.spin = 0; this.spot = [0, 0]; this.bolts = []; this.p = {};
    for (const k in FS) this.p[k] = this.prog(k, LIB + FS[k]);
    const A = (n, w = this.W, h = this.Hh, f = this.fmt) => Array.from({ length: n }, () => this.tex(w, h, f));
    this.V = A(4); this.A = A(3); this.B = A(3); this.cycles = 2; this.L = []; for (let l = 0, n = N, m = M, Rs = N / 2 - 1; ; l++) { const c = Math.ceil(Math.sqrt(m)), w = c * n, h = Math.ceil(m / c) * n; this.L.push({ n, m, c, Rs, sc: 1 << l, u: { N: n, M: m, C: c, AS: [1 / w, 1 / h], Rs, sc: 1 << l }, P: A(2, w, h, this.rf), D: A(1, w, h, this.rf)[0], R: A(1, w, h, this.rf)[0] }); if (n % 2 || m % 2 || n < 16) break; n /= 2; m /= 2; Rs = Rs / 2 + .3; }
    this.D = this.L[0].D; this.E = A(2); this.K = A(2); this.R = A(2, N, N); this.cn = 20; this.cm = 25; this.Q = this.tex(100, 100, gl.RGBA32F);
    if (gl.checkFramebufferStatus && !this.ok(this.Q)) this.Q = this.tex(100, 100, gl.RGBA16F);
    this.PR = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.PR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 2 * M + 1, 1, 0, gl.RGBA, gl.FLOAT, sounding(M)); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    this.cb = new Float32Array(40000); this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, 160000, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.reset();
  }
  tex(w, h, f) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); t.w = w; t.h = h; return t; }
  prog(name, fs, vs) { const gl = this.gl, p = gl.createProgram(), sh = []; for (const [t, s] of [[gl.VERTEX_SHADER, vs || `#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); sh.push(h); }
    gl.linkProgram(p); return { p, name, sh, u: null }; }
  use(P) { const gl = this.gl; if (!P.u) { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw Error(P.name + ': ' + P.sh.map(h => gl.getShaderInfoLog(h)).join('\n') + gl.getProgramInfoLog(P.p)); P.u = {}; const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i); P.u[a.name.replace('[0]', '')] = [gl.getUniformLocation(P.p, a.name), a.type]; } } gl.useProgram(P.p); }
  set(P, o) { const gl = this.gl; let n = 0; for (const k in o) { const u = P.u[k], v = o[k]; if (!u) continue; const [l, t] = u; if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, n++); } else if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.INT) gl.uniform1i(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (t === gl.INT_VEC2) gl.uniform2iv(l, v); } }
  fb(out) { const gl = this.gl, k = out[0]; const m = k.fbs || (k.fbs = new Map()), k2 = out[1] || 0; let f = m.get(k2); if (!f) { f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); out.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(out.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); m.set(k2, f); } gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, k.w, k.h); }
  ok(t) { this.fb([t]); return this.gl.checkFramebufferStatus(this.gl.FRAMEBUFFER) === this.gl.FRAMEBUFFER_COMPLETE; }
  run(name, out, o) { const P = this.p[name]; this.use(P); this.fb(out); this.set(P, { N: this.N, M: this.M, C: this.C, AS: [1 / this.W, 1 / this.Hh], Rs: this.N / 2 - 1, sc: 1, dx: this.dx, dt: this.dt, PR: this.PR, ...o }); this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }
  reset() { const { gl, N, M, C, W, Hh } = this, clr = t => { this.fb([t]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }; gl.disable(gl.BLEND); [...this.V, ...this.A, ...this.B, ...this.L.flatMap(l => [...l.P, l.D, l.R]), ...this.E, ...this.K, ...this.R].forEach(clr); const s = sounding(M), d = new Float32Array(W * Hh * 4), cap = 4 + 12.5 * this.wet;
    for (let j = 0; j < M; j++) { const q = Math.min(cap, s[(2 * j + 1) * 4 + 3]); for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) d[(((j / C | 0) * N + k) * W + (j % C) * N + i) * 4 + 1] = q; }
    gl.bindTexture(gl.TEXTURE_2D, this.A[0]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, Hh, gl.RGBA, gl.FLOAT, d); this.time = 0; this.bolts = []; this.n = 0; this.cb.fill(0); this.sync && gl.deleteSync(this.sync); this.sync = null; }
  smooth(L, n) { for (let i = 0; i < n; i++) { this.run('sm', [L.P[1]], { ...L.u, P: L.P[0], D: L.D, om: i & 1 ? 1.39 : .56 }); L.P.reverse(); } }
  cycle(l) { const L = this.L[l], K = this.L[l + 1], gl = this.gl; if (!K) return this.smooth(L, 24); this.smooth(L, 2); this.run('res', [L.R], { ...L.u, P: L.P[0], D: L.D }); this.run('down', [K.D], { ...K.u, Q: L.R, C2: L.c, N2: L.n });
    this.fb([K.P[0]]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.cycle(l + 1); this.run('up', [L.P[1]], { ...L.u, P: L.P[0], Q: K.P[0], N2: K.n, C2: K.c, M2: K.m, AS2: K.u.AS }); L.P.reverse(); this.smooth(L, 2); }
  step(dt) {
    const s = this, sw = (a, i = 0, j = 1) => { const t = a[i]; a[i] = a[j]; a[j] = t; }; s.dt = dt; s.gl.disable(s.gl.BLEND);
    const [v, v1, v2, v3] = s.V;
    s.run('advS', [s.A[1], s.B[1]], { V: v, A: s.A[0], B: s.B[0], dir: 1 }); s.run('advS', [s.A[2], s.B[2]], { V: v, A: s.A[1], B: s.B[1], dir: -1 });
    s.corT = s.corT || [s.tex(s.W, s.Hh, s.fmt), s.tex(s.W, s.Hh, s.fmt)];
    s.run('corS', s.corT, { V: v, A: s.A[0], B: s.B[0], A1: s.A[1], B1: s.B[1], A2: s.A[2], B2: s.B[2] });
    const bl = new Float32Array(96); s.bolts.slice(0, 24).forEach((b, i) => bl.set(b, i * 4));
    s.run('micro', [s.A[1], s.B[1]], { A: s.corT[0], B: s.corT[1], V: v, heat: s.heat, wet: s.wet, time: s.time, spot: s.spot, nb: Math.min(24, s.bolts.length), bolt: bl }); s.bolts = []; sw(s.A); sw(s.B);
    s.run('advV', [v1], { V: v, W: v, dir: 1 }); s.run('advV', [v2], { V: v, W: v1, dir: -1 });
    s.run('corV', [v3], { V: v, V1: v1, V2: v2, A: s.A[0], f: s.spin, wet: s.wet }); s.run('div', [s.D], { V: v3 });
    for (let i = 0; i < s.cycles; i++) s.cycle(0);
    s.run('proj', [v1], { V: v3, P: s.L[0].P[0] }); s.V = [v1, v, v2, v3];
    const T = 260, ph = (s.time / T) % 1, p2 = ((s.time + dt) / T) % 1; const k1 = p2 < ph ? 0 : 1, a = (ph + .5) % 1, b = (p2 + .5) % 1, k2 = b < a ? 0 : 1; s.phase = p2;
    s.run('disp', [s.E[1], s.K[1]], { V: v1, E: s.E[0], K: s.K[0], keep: [k1, k2] }); sw(s.E); sw(s.K);
    s.run('gnd', [s.R[1]], { A: s.A[0], R: s.R[0] }); sw(s.R); s.time += dt; s.n++;
  }
  // coarse copy of charge, cloud, updraft and rain for the lightning model and the read-outs, fetched without stalling
  poll(force) { const gl = this.gl; if (this.sync) { const r = force ? gl.WAIT_FAILED : gl.clientWaitSync(this.sync, 0, 0); if (force) gl.finish(); else if (r === gl.TIMEOUT_EXPIRED) return false; gl.deleteSync(this.sync); this.sync = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.cb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); return true; }
    this.run('coarse', [this.Q], { A: this.A[0], B: this.B[0], V: this.V[0], cn: [20, 25] }); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.readPixels(0, 0, 100, 100, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return force ? this.poll(true) : false; }
  read(t) { const gl = this.gl, d = new Float32Array(t.w * t.h * 4); this.fb([t]); gl.readPixels(0, 0, t.w, t.h, gl.RGBA, gl.FLOAT, d); return d; }
}
