// Every sound is synthesised here: no audio files.
window.makeSound = function () {
  let A, out, roar, roarF, low, lowF, whis, whisF, nb, last = {}; const now = () => window.__sndT ?? A.currentTime, R = Math.random;
  const gain = (v, d) => { const g = A.createGain(); g.gain.value = v; g.connect(d); return g; }, filt = (t, f, q, d) => { const b = A.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(d); return b; };
  const src = d => { const s = A.createBufferSource(); s.buffer = nb; s.connect(d); return s; };
  const burst = (t, type, f, q, v, len, pan = 0) => { const p = A.createStereoPanner(); p.pan.value = pan; p.connect(out); const g = gain(0, p), s = src(filt(type, f, q, g)); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(v, .0002), t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.start(t, R() * 3); s.stop(t + len + .02); };
  const ok = (k, gap) => { const t = now(); if (last[k] && t - last[k] < gap) return false; last[k] = t; return true; };
  return {
    get on() { return !!A && A.state === 'running'; },
    start(ctx) { if (A) { A.resume(); return; } A = ctx || new (window.AudioContext || window.webkitAudioContext)(); const c = A.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 6; c.connect(A.destination); out = gain(.95, c);
      nb = A.createBuffer(1, A.sampleRate * 5, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
      const loop = f => { const s = src(f); s.loop = true; s.start(0, R() * 4); }; roar = gain(0, out); roarF = filt('lowpass', 300, .6, roar); loop(roarF); low = gain(0, out); lowF = filt('bandpass', 62, 1.1, low); loop(lowF); whis = gain(0, out); whisF = filt('bandpass', 900, 5, whis); loop(whisF);
      for (const [f, v, g] of [[.37, 60, roarF.frequency], [2.3, .05, low.gain], [.23, 260, whisF.frequency]]) { const o = A.createOscillator(); o.frequency.value = f; o.connect(gain(v, g)); o.start(); } },
    stop() { if (A) A.suspend(); },
    wind(k, near) { if (!A) return; const t = now(), s = (p, v) => p.setTargetAtTime(v, t, .25); s(roar.gain, .10 + .42 * k * near); s(roarF.frequency, 190 + 620 * k * near); s(low.gain, .25 + 1.5 * k * near); s(whis.gain, .015 + .07 * k * near); s(whisF.frequency, 500 + 900 * k); },
    crack(v, pan) { if (!A || !ok('c', .035)) return; const t = now(); burst(t, 'bandpass', 900 + R() * 2200, 1.4, .30 * v, .05 + .05 * R(), pan); burst(t + .012, 'lowpass', 420 + R() * 300, .8, .5 * v, .13, pan); },
    rip(v, pan) { if (!A || !ok('r', .25)) return; const t = now(); for (let i = 0; i < 9; i++) burst(t + i * .045 + R() * .03, 'bandpass', 500 + R() * 1700, 1.2, .24 * v, .07, pan); burst(t, 'lowpass', 160, .7, .9 * v, .7, pan); },
    glass(pan) { if (!A || !ok('g', .08)) return; const t = now(); burst(t, 'highpass', 3200, .7, .28, .16, pan); for (let i = 0; i < 5; i++) burst(t + .03 + R() * .3, 'bandpass', 3500 + R() * 4500, 18, .4, .09, pan); },
    thud(v, pan) { if (!A || !ok('t', .06)) return; const t = now(); burst(t, 'lowpass', 130 + 90 * R(), .9, Math.min(1.2, v), .28, pan); burst(t, 'bandpass', 700 + 600 * R(), 1, .10 * v, .06, pan); },
    zap(pan) { if (!A) return; const t = now(), g = gain(0, out), o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 118; o.connect(filt('highpass', 700, 1, g)); g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.0001, t + .4); o.start(t); o.stop(t + .42); burst(t, 'highpass', 2500, .7, .3, .2, pan); },
    thunder(v) { if (!A) return; const t = now() + .3; burst(t, 'lowpass', 110, .7, 1.1 * v, 3.2, 0); burst(t + .2, 'lowpass', 220, .7, .4 * v, 1.6, .3); },
  };
};
