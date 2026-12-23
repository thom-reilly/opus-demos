// Records the clip: the simulation runs once from cold for the whole film, then every frame is drawn from it with real motion blur.
(async () => {
const LEN = 23, FPS = 60, SUB = 16, DT = 1 / FPS / SUB, V = __t.V, gl = V.gl, W = innerWidth, H = innerHeight;
document.head.append(Object.assign(document.createElement('style'), { textContent: `header,#read,nav,#card,#dock,#tip,#parts,body::before,body::after{display:none!important}
#cap{position:fixed;left:72px;bottom:64px;font:600 60px/1.15 "Barlow Semi Condensed",Barlow,sans-serif;color:#f2efea;text-shadow:0 0 24px #000c,0 2px 6px #000a;white-space:pre-line}#cap small{display:block;font:500 38px/1.3 Barlow,sans-serif;color:#cfc8be;font-variant-numeric:tabular-nums}#fade{position:fixed;inset:0;background:#000;pointer-events:none}` }));
const cap = document.createElement('div'); cap.id = 'cap'; const fade = document.createElement('div'); fade.id = 'fade'; document.body.append(cap, fade);
await document.fonts.load('600 44px "Barlow Semi Condensed"'); await document.fonts.load('500 28px Barlow');
const m = { exports: {} }; new Function('module', await (await fetch('engine-sim.js')).text())(m); const kit = m.exports._kit;
// ---------- the whole run, simulated first
const rig = new kit.Rig({ seed: 4242 }), sim = rig.sim, st = [], au = [], ang = (p, c) => ((p - V.rig.tdc(c)) % 720 + 720) % 720; rig.vol = .5; rig.sound(1); rig.ts = rig.target = .5;
let engage = 0, sA = 0, last = 0, pow = 0, T4 = 0, spark = 0; const MARK = { start: 2.0, C: 0, D: 0, E: 0, F: 0 }; let started = 0;
for (let i = 0; i < LEN / DT; i++) {
  const t = i * DT; if (!started && t >= MARK.start) { started = 1; sim.start(); }
  if (started && !MARK.C && sim.rpmAvg > 430) MARK.C = t; // the moment it catches
  const c = MARK.C ? t - MARK.C : -1; if (c >= 0) {
    if (c < 3.2) { rig.target = 1; sim.set('throttle', c > 1.5 && c < 1.85 ? .55 : c > 2.5 && c < 2.95 ? .8 : 0); }
    if (c >= 3.2 && !MARK.D) MARK.D = t; if (MARK.D && !MARK.E) { const d = t - MARK.D; sim.set('throttle', d < .5 ? .8 : .45); sim.set('load', d < .5 ? 0 : .9); rig.target = d < .9 ? 1 : .06; if (d > 2.5) MARK.E = t; }
    if (MARK.E && !MARK.F) { const e = t - MARK.E, a = ang(sim.snapshot().phi, 3); if (!spark) { rig.target = a > 560 && a < 675 ? .03 : .12; if (a >= 675) spark = t; } else { rig.target = a > 600 || a < 25 ? 1 / 230 : a < 150 ? 1 / 140 : 1 / 70; if (t - spark > 4.8) MARK.F = t; } }
    if (MARK.F) { const f = t - MARK.F; rig.target = f < 5.3 ? .05 : 1; sim.set('load', f < 5.2 ? .9 : 0); sim.set('throttle', f < 5.2 ? .3 : f < 6.05 ? 1 : .1); }
  }
  const o = rig.pump(DT); if (o) au.push(o); const s = sim.snapshot(); sim.events = []; s.timeScale = rig.ts; s.phiT = s.phiTotal; s.lit = [...s.misfire].map(x => !x); s.wet = s.state === 'running'; const w = DT * rig.ts; engage += ((s.starter ? 1 : 0) - engage) * Math.min(1, w * 14); s.engage = engage; if (s.starter && last) sA += (s.phiT - last) * RAD; last = s.phiT || 1e-9; s.starterA = sA; delete s.events; st.push(s); if (i % 800 === 0) await 0;
}
// ---------- cameras
const ez = x => smooth(0, 1, x), pose = (a, b, x) => a.map((v, i) => mix(v, b[i], x)); let shot = '';
const shots = {
  A: { on() { __t.open('whole', 0); __t.cut('left', 0); __t.look([0, 0, 0, 0, 0, 1]); }, cam: x => pose([140, 40, 210, 62, 9, 900], [60, 20, 170, 36, 14, 1500], ez(x)) },
  B: { on() { __t.open('start', 0); }, cam: x => pose([-200, -175, -55, 214, 9, 600], [-215, -178, -62, 222, 6, 430], x) },
  C: { on() { __t.open('whole', 0); __t.cut('left', 0); }, cam: x => pose([90, 0, 90, 22, 5, 1350], [40, 0, 120, 58, 17, 1650], ez(x)) },
  D: { on() { __t.open('valves', 0); }, cam: x => pose([130, 110, 235, 74, 22, 620], [95, 120, 235, 58, 26, 520], x) },
  E: { on() { __t.open('strokes', 3); }, cam: x => pose([67, 135, 160, 118, 14, 640], [70, 143, 158, 104, 11, 330], ez(clamp(x * 2.2, 0, 1))) },
  F: { on() { __t.open('whole', 0); __t.cut('left', 0); }, cam: x => pose([0, 0, 115, 30, 16, 1720], [0, 0, 115, 112, 18, 1640], x) },
};
const TS = gl.TEXTURE_2D, mkp = (f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VSQ], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; p.u = n => n in u ? u[n] : u[n] = gl.getUniformLocation(p, n); return p; }, cp = mkp(HEAD + 'in vec2 u; out vec4 o; uniform sampler2D uT; uniform float uK; void main(){ o=vec4(texture(uT,u).rgb*uK,1.); }');
const fbt = (inf, ty) => { const t = V.mk(W, H, inf, gl.RGBA, ty, null, gl.NEAREST), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, TS, t, 0); return { t, f }; }, one = fbt(gl.RGBA8, gl.UNSIGNED_BYTE), sum = fbt(gl.RGBA16F, gl.HALF_FLOAT);
const cv = document.getElementById('c'); cv.width = W; cv.height = H; cv.style.width = W + 'px'; V.scale = 1;
const plan = t => t < MARK.start + .02 ? ['A', t / MARK.start] : t < MARK.C ? ['B', (t - MARK.start) / (MARK.C - MARK.start)] : t < MARK.D ? ['C', (t - MARK.C) / (MARK.D - MARK.C)] : t < MARK.E ? ['D', (t - MARK.D) / (MARK.E - MARK.D)] : t < MARK.F ? ['E', (t - MARK.E) / (MARK.F - MARK.E)] : ['F', (t - MARK.F) / (LEN - MARK.F)];
const set = (a, b) => { const h = a ? a + (b ? `<small>${b}</small>` : '') : ''; if (cap.innerHTML !== h) cap.innerHTML = h; };
window.__n = Math.round(LEN * FPS); window.__mark = MARK;
window.__f = fi => {
  if (gl.isContextLost()) return 'LOST'; const N = st[Math.min(st.length - 1, fi * SUB)].timeScale < .3 ? 8 : SUB, px = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const t0 = fi / FPS, [k, x0] = plan(t0); if (k !== shot) { shot = k; shots[k].on(); __t.snap(); }
  for (let j = 0; j < N; j++) {
    const i = Math.min(st.length - 1, fi * SUB + Math.floor(j * SUB / N)), t = i * DT, x = clamp(plan(t)[0] === k ? plan(t)[1] : x0, 0, 1), s = st[i], c = shots[k].cam(x), f = t - MARK.F, L = k === 'F' ? smooth(.1, 3.3, f) * (1 - smooth(4.7, 5.5, f)) : 0, sh = s.torqueNow * .0012 * (k === 'C' || k === 'F' ? 1 - L : .3);
    __t.lift(L); Object.assign(__t.cam, { t: [c[0], c[1] + sh, c[2] + 95 * L], a: c[3], e: c[4], r: c[5] * (1 + .12 * L) }); const o = __t.options(t); o.state = s; o.flow = null; o.shift = [((j * .618) % 1 - .5) * 2 / W + (k === 'F' ? 0 : -.0), ((j * .382) % 1 - .5) * 2 / H]; o.explode = L; o.fine = .6; o.gas = k === 'E' || k === 'D';
    V.render(o, W, H, one.f); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(cp); gl.uniform1f(cp.u('uK'), 1 / N); V.quad(cp, sum.f, W, H, [['uT', one.t]]); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, one.f); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // waits, so the graphics chip never gets too long a queue
  }
  gl.useProgram(cp); gl.uniform1f(cp.u('uK'), 1); V.quad(cp, null, W, H, [['uT', sum.t]]); const s = st[Math.min(st.length - 1, fi * SUB)], n = Math.round(1 / s.timeScale);
  if (k === 'A') t0 > .5 ? set('A V8, made entirely in code') : set(''); else if (k === 'B') set('Cranking', `${Math.round(s.rpmAvg)} rpm`); else if (k === 'C') set('Every fire is simulated', `${Math.round(s.rpmAvg / 10) * 10} rpm`); else if (k === 'D') set('16 valves', n > 1 ? `${n}× slower` : `${Math.round(s.rpmAvg / 10) * 10} rpm`); else if (k === 'E') set('Inside cylinder 3', `${n > 5 ? n + '× slower   ' : ''}${s.p[2].toFixed(s.p[2] < 10 ? 1 : 0)} bar   ${Math.round(Math.max(20, s.T[2] - 273) / 10) * 10} °C`); else { const f = t0 - MARK.F; f > .6 && f < 4.9 ? set(`${(V.items.length - 1).toLocaleString('en-US')} parts`, 'Take it apart yourself') : set(''); }
  fade.style.opacity = Math.max(1 - smooth(0, .9, t0), smooth(LEN - .5, LEN - .05, t0)); gl.finish(); return gl.isContextLost() ? 'LOST' : k;
};
window.__wav = () => { const n = au.reduce((a, o) => a + o.n, 0), b = new DataView(new ArrayBuffer(44 + n * 4)), w = (p, s) => [...s].forEach((c, i) => b.setUint8(p + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, 48000, true); b.setUint32(28, 192000, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 4, true); let p = 44; const cl = v => Math.round(clamp(v, -1, 1) * 32767); for (const o of au) for (let i = 0; i < o.n; i++) { b.setInt16(p, cl(o.L[i]), true); b.setInt16(p + 2, cl(o.R[i]), true); p += 4; } let s = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 30000) s += String.fromCharCode(...u.subarray(i, i + 30000)); return btoa(s); };
window.__plan = JSON.stringify({ MARK, spark, rpm: st.filter((_, i) => i % 192 === 0).map((s, i) => [+(i * .2).toFixed(1), Math.round(s.rpmAvg), +s.timeScale.toFixed(4), Math.round(ang(s.phi, 3)), +s.p[2].toFixed(1), Math.round(s.T[2]), s.state[0]]) }); window.__clipready = 1;
})().catch(e => { window.__clipready = 'ERR ' + e.message + e.stack; });
