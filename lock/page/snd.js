// Every sound is a struck piece of metal: a handful of decaying tones plus a scrap of noise, played when the simulation reports a contact.
{
const SET = {
  //        tones (Hz)                          decay (s)                          mix                      noise, gain
  stack: [[5200, 7900, 11300], [.010, .007, .004], [1, .6, .3], .25, .10],
  pick:  [[2900, 4700, 8100], [.014, .009, .005], [1, .7, .4], .35, .14],
  seat:  [[2300, 3900, 6400], [.022, .012, .007], [1, .6, .3], .3, .16],
  ledge: [[3350, 5150, 7600, 10400], [.034, .024, .014, .008], [1, .8, .5, .3], .7, .55],
  over:  [[1900, 3100, 5600], [.020, .013, .008], [1, .6, .3], .5, .30],
  bind:  [[640, 1480, 2750, 4300, 6900], [.050, .038, .026, .016, .009], [.8, 1, .8, .5, .3], .9, .55],
  open:  [[410, 930, 2100, 3700, 6100], [.12, .09, .06, .035, .02], [1, .9, .7, .5, .3], .8, .8],
  stop:  [[290, 780, 1720, 2960, 4650, 7300], [.35, .42, .30, .20, .12, .06], [1, .9, .8, .6, .4, .2], .9, 1.1] };
const REF = { stack: 40, pick: 14, seat: 14, ledge: 60, over: 25, bind: 50, open: 300, stop: 600 };
function tone(k, i, rate) { const [f, d, a, n] = SET[k], L = Math.ceil(rate * (Math.max(...d) * 6 + .01)), o = new Float32Array(L), b = 1 + .035 * (i - 2); let s = 7 + i * 31, m = 0; for (let j = 0; j < L; j++) { const t = j / rate; let y = 0; for (let q = 0; q < f.length; q++) y += a[q] * Math.exp(-t / d[q]) * Math.sin(6.28318 * f[q] * b * t + q * 1.7); s = (s * 16807) % 2147483647; y += n * (s / 1073741823 - 1) * Math.exp(-t / .0011); o[j] = y * Math.min(1, t * 9000); m = Math.max(m, Math.abs(o[j])); } for (let j = 0; j < L; j++) o[j] /= m; return o; }
const gain = (k, v) => SET[k][4] * Math.min(1.4, Math.pow(v / REF[k], .6));
class Player { constructor() { this.c = new (window.AudioContext || window.webkitAudioContext)(); this.b = {}; const c = this.c, m = this.m = c.createGain(); m.gain.value = .55; const ir = c.createBuffer(2, c.sampleRate * .7, c.sampleRate); for (let q = 0; q < 2; q++) { const d = ir.getChannelData(q); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / c.sampleRate * 9); } const v = c.createConvolver(); v.buffer = ir; const w = c.createGain(); w.gain.value = .13; const l = c.createDynamicsCompressor(); m.connect(l); m.connect(v); v.connect(w); w.connect(l); l.connect(c.destination); }
  play(e, delay = 0) { const c = this.c, k = e.k + e.i; if (!SET[e.k] || c.state !== 'running') return; if (!this.b[k]) { const d = tone(e.k, e.i, c.sampleRate), b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0); this.b[k] = b; } const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = this.b[k]; s.playbackRate.value = .985 + Math.random() * .03; g.gain.value = gain(e.k, e.v); s.connect(g); if (p) { p.pan.value = (e.i - 2) * .12; g.connect(p); p.connect(this.m); } else g.connect(this.m); s.start(c.currentTime + delay); } }
const api = { tone, gain, Player }; if (typeof module !== 'undefined') module.exports = api; else self.SND = api;
}
