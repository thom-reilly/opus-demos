// Every sound is synthesised by the film's own code: footfalls follow the surface underfoot, birds sing from places in the forest.
const BIRDS = [['robin', 3, [17, -7, 9], .55, 9], ['tit', 2, [9, 14, 12], .5, 11], ['chaffinch', 1, [26, 9, 14], .7, 16], ['goldcrest', 1, [7, -12, 13], .3, 13], ['nuthatch', 1, [-6, 8, 10], .45, 21], ['pigeon', 1, [38, 26, 15], .8, 24], ['drum', 1, [-30, 34, 13], .8, 31], ['robin', 3, [3, 19, 7], .4, 14], ['tit', 2, [30, -22, 11], .45, 17]];
const FILES = ['wind', 'crickets', 'robin0', 'robin1', 'robin2', 'tit0', 'tit1', 'chaffinch0', 'goldcrest0', 'nuthatch0', 'pigeon0', 'drum0', 'owl0'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class Sound {
  constructor(steps) { this.steps = steps; this.on = false; this.buf = {}; this.mode = 'day'; this.timers = []; }
  async start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const x = this.ctx = new C(); this.on = true;
    this.master = x.createGain(); this.master.gain.value = .9; const comp = x.createDynamicsCompressor(); this.master.connect(comp).connect(x.destination);
    this.out = x.createBiquadFilter(); this.out.type = 'lowpass'; this.out.frequency.value = 900; this.out.connect(this.master);
    for (const n in this.steps) { const s = this.steps[n], b = x.createBuffer(1, s.pcm.length, s.rate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = s.pcm[i] / 32768; this.buf[n] = b; }
    const len = x.sampleRate * 2, nb = x.createBuffer(1, len, x.sampleRate), d = nb.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { l += (Math.random() * 2 - 1 - l) * .22; d[i] = l; }
    const r = x.createBufferSource(); this.noise = nb; r.buffer = nb; r.loop = true; this.rushF = x.createBiquadFilter(); this.rushF.type = 'bandpass'; this.rushF.frequency.value = 500; this.rushF.Q.value = .5; this.rush = x.createGain(); this.rush.gain.value = 0; r.connect(this.rushF).connect(this.rush).connect(this.master); r.start();
    await Promise.all(FILES.map(async (f) => { try { const q = await fetch(`snd/${f}.mp3`); this.buf[f] = await x.decodeAudioData(await q.arrayBuffer()); } catch { /* one missing song does not stop the rest */ } }));
    const soft = x.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 650; soft.Q.value = .6; soft.connect(this.out); // only the low breath of the wind: its hiss under crackling leaves is heard as rain
    this.windG = this.loop('wind', 26, .35, soft); this.cricketG = this.loop('crickets', 11, 0); this.setMode(this.mode);
    BIRDS.forEach((b, i) => this.later(() => this.sing(b), 1500 + i * 1700 + Math.random() * 3000)); this.later(() => this.owl(), 4000);
  }
  later(f, ms) { this.timers.push(setTimeout(f, ms)); if (this.timers.length > 200) this.timers.splice(0, 100); }
  loop(n, len, g, to = this.out) { const b = this.buf[n], G = this.ctx.createGain(); G.gain.value = g; if (b) { const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = Math.min(1, b.duration / 3); s.loopEnd = Math.min(b.duration, s.loopStart + len); s.connect(G).connect(to); s.start(0, s.loopStart); } return G; }
  at(n, pos, g) { const b = this.buf[n]; if (!b) return; const x = this.ctx, s = x.createBufferSource(), G = x.createGain(), p = x.createPanner(); s.buffer = b; G.gain.value = g; p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 9; p.rolloffFactor = .8; p.positionX.value = pos[0]; p.positionY.value = pos[1]; p.positionZ.value = pos[2]; s.connect(G).connect(p).connect(this.out); s.start(); }
  sing(b) { if (this.mode !== 'night' && !document.hidden) this.at(b[0] + Math.floor(Math.random() * b[1]), b[2], b[3] * (this.mode === 'fog' ? .55 : 1)); this.later(() => this.sing(b), b[4] * 1000 * (.6 + Math.random() * .9) * (this.mode === 'fog' ? 1.6 : 1)); }
  owl() { if (this.mode === 'night' && !document.hidden) this.at('owl0', pick([[-16, 18, 12], [28, -14, 13], [20, 24, 12]]), .8); this.later(() => this.owl(), 14000 + Math.random() * 16000); }
  setMode(m) { this.mode = m; if (!this.windG) return; const t = this.ctx.currentTime; this.windG.gain.setTargetAtTime(m === 'fog' ? .22 : m === 'night' ? .24 : .35, t, .8); this.cricketG.gain.setTargetAtTime(m === 'night' ? .22 : 0, t, .8); }
  play(n, g = 1, rate = 1, pan = 0) { const b = this.buf[n]; if (!this.ctx || !b) return; const s = this.ctx.createBufferSource(), G = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; G.gain.value = g; s.connect(G); if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; G.connect(p).connect(this.master); } else G.connect(this.master); s.start(); }
  event(e, slow) {
    const r = (.92 + Math.random() * .16) * (.55 + .45 * slow), n = (k) => k === 'leaf' ? 'leaf' + Math.floor(Math.random() * 6) : k === 'claw' ? 'claw' + Math.floor(Math.random() * 6) : 'moss' + Math.floor(Math.random() * 5);
    // a boot has clips of its own; the squirrel's leaves slowed down for weight sounded wet
    if (e.heavy) { const leaf = e.kind === 'leaf', land = e.type === 'land', g = (land ? .85 : .46 + .10 * Math.min(2, e.speed)) * (.85 + Math.random() * .3); this.boot = ((this.boot ?? 0) + 1 + Math.floor(Math.random() * 3)) % (leaf ? 8 : 4); this.play((leaf ? 'boot' : 'log') + this.boot, g, r, (e.side || 0) * .18); if (land) this.play('land', .22, .8); return; }
    if (e.type === 'flap') { this.whoosh(.10 + .16 * e.power, 1); return; } if (e.type === 'brush') { this.play('rustle', .32, 1); return; }
    if (e.type === 'step') this.play(n(e.kind), (e.kind === 'leaf' ? .30 : e.kind === 'claw' ? .34 : .40) * (.55 + .2 * Math.min(3, e.speed)), r, e.side * .25);
    if (e.type === 'leap') { this.play(n(e.kind), .6, r); this.play('rustle', .10, 1.1); }
    if (e.type === 'land') { const k = Math.min(1, .25 + e.hit * .16); this.play('land', .55 * k, r); this.play(n(e.kind), .8 * k, r); this.play('rustle', .22 * k, .95); }
  }
  // one wingbeat: a soft breath of air, falling in pitch
  whoosh(g) { const x = this.ctx; if (!x || !this.on) return; const t = x.currentTime, s = x.createBufferSource(), F = x.createBiquadFilter(), G = x.createGain(); s.buffer = this.noise; F.type = 'bandpass'; F.Q.value = .8; F.frequency.setValueAtTime(760 + Math.random() * 120, t); F.frequency.exponentialRampToValueAtTime(230, t + .15); G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(g, t + .035); G.gain.exponentialRampToValueAtTime(.0005, t + .17); s.connect(F).connect(G).connect(this.master); s.start(t, Math.random() * 1.5, .2); }
  frame(s, dt) {
    if (!this.ctx) return; const t = this.ctx.currentTime, L = this.ctx.listener, u = s.view; this.out.frequency.setTargetAtTime(s.den && s.eye.x < .25 ? 900 : 18000, t, .12); const v = (s.grounded ? s.speed * .55 : s.v.length()) * (s.kindOf === 'jay' ? .6 : 1); this.rush.gain.setTargetAtTime(s.kindOf === 'human' ? 0 : Math.min(.5, v * v * .012), t, .08); this.rushF.frequency.setTargetAtTime(250 + v * 130, t, .1);
    if (L.positionX) { L.positionX.value = s.eye.x; L.positionY.value = s.eye.y; L.positionZ.value = s.eye.z; L.forwardX.value = s.rf.x; L.forwardY.value = s.rf.y; L.forwardZ.value = s.rf.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; } else { L.setPosition?.(s.eye.x, s.eye.y, s.eye.z); L.setOrientation?.(s.rf.x, s.rf.y, s.rf.z, u.x, u.y, u.z); }
  }
  toggle() { if (!this.ctx) return this.on; this.on = !this.on; this.master.gain.setTargetAtTime(this.on ? .9 : 0, this.ctx.currentTime, .05); return this.on; }
}
