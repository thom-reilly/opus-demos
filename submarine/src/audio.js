// ---------------------------------------------------------------------------
// AUDIO: everything is synthesised, no sound files
// ---------------------------------------------------------------------------
const Snd = (() => {
  let A, out, wet, hum, humG, whine, whineG, drone, wash, washG, muted = false, tens, tensG;
  const now = () => A.currentTime;
  const env = (g, t, pts) => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.0001, t); for (const [dt, v] of pts) g.gain.exponentialRampToValueAtTime(max(v, .0001), t + dt); };
  const osc = (type, f, dest) => { const o = A.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest); return o; };
  const gain = (v, d) => { const g = A.createGain(); g.gain.value = v; if (d) g.connect(d); return g; };
  const filt = (type, f, q, d) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(d); return b; };
  let nb; const noiseSrc = (d, loop) => { const s = A.createBufferSource(); s.buffer = nb; s.loop = loop; s.connect(d); return s; };
  return {
    start() {
      if (A) { A.resume(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
      const comp = A.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(A.destination); out = gain(muted ? 0 : .9, comp);
      const n = A.sampleRate * 4, ir = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.5 * (1 - t) + .04); d[i] = lp * Math.pow(1 - t, 2.6); } }
      const cv = A.createConvolver(); cv.buffer = ir; cv.connect(out); wet = gain(.9, cv);
      nb = A.createBuffer(1, A.sampleRate * 3, A.sampleRate); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      drone = gain(.0, out); const lf = filt('lowpass', 190, .6, drone); for (const [f, v] of [[41.2, .5], [41.5, .5], [61.9, .22], [82.1, .12]]) osc('sawtooth', f, gain(v * .5, lf)).start(); const lfo = osc('sine', .06, gain(70, lf.frequency)); lfo.start(); drone.gain.linearRampToValueAtTime(.17, now() + 5);
      washG = gain(.0, out); wash = filt('lowpass', 420, .4, washG); noiseSrc(wash, true).start(); washG.gain.linearRampToValueAtTime(.05, now() + 2);
      humG = gain(0, out); const hf = filt('lowpass', 320, 1, humG); hum = osc('sawtooth', 48, gain(.6, hf)); hum.start(); whineG = gain(0, out); whine = osc('triangle', 220, whineG); whine.start();
      tensG = gain(0, out); const tf = filt('bandpass', 700, 1.2, tensG); tens = [osc('sawtooth', 220, gain(.4, tf)), osc('sawtooth', 233, gain(.4, tf)), osc('sawtooth', 311, gain(.25, tf))]; tens.forEach(o => o.start());
    },
    mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .9, now(), .05); },
    pause(v) { if (A) v ? A.suspend() : A.resume(); },
    engine(th, sp) { if (!A) return; const t = now(); hum.frequency.setTargetAtTime(42 + th * 26 + sp, t, .15); humG.gain.setTargetAtTime(.02 + abs(th) * .11, t, .15); whine.frequency.setTargetAtTime(180 + sp * 26, t, .2); whineG.gain.setTargetAtTime(abs(th) * .012, t, .2); wash.frequency.setTargetAtTime(260 + sp * 45, t, .2); washG.gain.setTargetAtTime(.035 + sp * .004, t, .2); },
    tension(v) { if (A) tensG.gain.setTargetAtTime(v * .05, now(), .8); },
    ping(back) { if (!A) return; const t = now() + (back || 0), g = gain(0, out), w = gain(back ? .9 : .7, wet); g.connect(w); const o = osc('sine', back ? 640 : 1180, g); o.frequency.exponentialRampToValueAtTime(back ? 540 : 1120, t + .9); env(g, t, [[.008, back ? .10 : .22], [.12, .07], [1.3, .0001]]); o.start(t); o.stop(t + 1.4); },
    chime() { if (!A) return; [523, 784, 1047].forEach((f, i) => { const t = now() + i * .11, g = gain(0, out); g.connect(gain(.6, wet)); const o = osc('sine', f, g); env(g, t, [[.01, .09], [.7, .0001]]); o.start(t); o.stop(t + .8); }); },
    radio() { if (!A) return; const t = now(), g = gain(0, out), f = filt('bandpass', 1700, 2.5, g), s = noiseSrc(f); env(g, t, [[.02, .10], [.12, .03], [.5, .02], [.62, .0001]]); s.start(t); s.stop(t + .7); },
    hit(k = 1) { if (!A) return; const t = now(), g = gain(0, out); g.connect(gain(.8, wet)); const o = osc('sine', 90, g); o.frequency.exponentialRampToValueAtTime(34, t + .3); env(g, t, [[.005, .6 * k], [.5, .0001]]); o.start(t); o.stop(t + .6); const g2 = gain(0, out), s = noiseSrc(filt('bandpass', 900, 1.5, g2)); env(g2, t, [[.005, .3 * k], [.18, .0001]]); s.start(t); s.stop(t + .25); [311, 497, 733].forEach(f => { const g3 = gain(0, wet), q = osc('triangle', f * (1 + Math.random() * .05), g3); env(g3, t, [[.004, .05 * k], [.8, .0001]]); q.start(t); q.stop(t + .9); }); },
    creak() { if (!A) return; const t = now(), g = gain(0, wet), b = filt('bandpass', 380 + Math.random() * 300, 9, g), o = osc('sawtooth', 55 + Math.random() * 30, b); for (let i = 0; i < 8; i++) o.frequency.linearRampToValueAtTime(45 + Math.random() * 65, t + i * .16); env(g, t, [[.2, .22], [.8, .12], [1.3, .0001]]); o.start(t); o.stop(t + 1.4); },
    down() { if (!A) return; const t = now(), g = gain(0, out), o = osc('sawtooth', 210, filt('lowpass', 500, 1, g)); o.frequency.exponentialRampToValueAtTime(22, t + 1.5); env(g, t, [[.02, .16], [1.5, .0001]]); o.start(t); o.stop(t + 1.6); },
    clunk() { if (!A) return; const t = now(), g = gain(0, out); g.connect(gain(.5, wet)); const s = noiseSrc(filt('bandpass', 1300, 3, g)); env(g, t, [[.004, .35], [.09, .0001]]); s.start(t); s.stop(t + .12); },
    beat() { if (!A) return; for (const [d, v] of [[0, .5], [.22, .34]]) { const t = now() + d, g = gain(0, out), o = osc('sine', 58, g); o.frequency.exponentialRampToValueAtTime(32, t + .16); env(g, t, [[.012, v], [.24, .0001]]); o.start(t); o.stop(t + .3); } },
    // the creature's voice: slow, detuned, sub-heavy
    call(k = 1, len = 4, pitch = 1) { if (!A) return; const t = now(), g = gain(0, out); g.connect(gain(1, wet)); const f = filt('lowpass', 520, 3, g); f.frequency.setValueAtTime(160, t); f.frequency.linearRampToValueAtTime(900 * k, t + len * .35); f.frequency.linearRampToValueAtTime(140, t + len);
      for (const [r, v, ty] of [[1, .5, 'sawtooth'], [1.013, .5, 'sawtooth'], [.5, .8, 'sine'], [1.498, .2, 'square'], [2.02, .12, 'sawtooth']]) { const o = osc(ty, 0, gain(v, f)), b = 62 * pitch * r; o.frequency.setValueAtTime(b * .7, t); o.frequency.linearRampToValueAtTime(b * 1.35, t + len * .3); o.frequency.linearRampToValueAtTime(b * 1.1, t + len * .55); o.frequency.exponentialRampToValueAtTime(b * .42, t + len); const m = osc('sine', 17 + 9 * k, gain(b * .22 * k, o.frequency)); m.start(t); m.stop(t + len); o.start(t); o.stop(t + len); }
      env(g, t, [[len * .22, .34 * k], [len * .6, .26 * k], [len, .0001]]); },
    bubble() { if (!A) return; const t = now(), g = gain(0, out), o = osc('sine', 300 + Math.random() * 500, g); o.frequency.exponentialRampToValueAtTime(900 + Math.random() * 900, t + .07); env(g, t, [[.01, .02], [.08, .0001]]); o.start(t); o.stop(t + .1); },
    end() { if (!A) return; [130.8, 196, 261.6, 329.6, 392, 493.9].forEach((f, i) => { const t = now() + i * .35, g = gain(0, out); g.connect(gain(.8, wet)); for (const d of [-1, 1]) { const o = osc('sawtooth', f + d * .6, gain(.5, filt('lowpass', 700, .5, g))); o.start(t); o.stop(t + 15); } env(g, t, [[3, .05], [9, .045], [15, .0001]]); }); drone.gain.setTargetAtTime(.05, now(), 3); },
    deep() { if (drone) drone.gain.setTargetAtTime(.17, now(), 1); },
  };
})();
