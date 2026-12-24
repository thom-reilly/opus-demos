// Injected into the page (#manual): sets up one shot and renders it frame by frame. The physics and the pictures are the page's own.
(() => {
  const T = window.__fw, { G, sim, snd } = T, F = window.FW, ev = []; let n = -1, live = false; const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = t => (t = cl(t), t * t * (3 - 2 * t));
  for (const k of ['lift', 'burst', 'pop', 'snap', 'sizzle', 'hiss', 'tick', 'pour', 'thunk', 'splash', 'sea']) snd[k] = (...a) => { if (live) ev.push([+(n / 60).toFixed(3), k, ...a.map(x => +(+x).toFixed(3))]); };
  document.body.classList.add('clean'); T.resize(); document.head.insertAdjacentHTML('beforeend', '<style>#cap{position:fixed;left:4.6vw;top:5.4vh;font:400 4.3vw/1.05 Shrikhand,Georgia,serif;color:#f7ead0;text-shadow:0 .2vw 2vw #000c,0 0 .5vw #0008;max-width:60vw;text-wrap:balance}</style>'); document.body.insertAdjacentHTML('beforeend', '<div id="cap"></div>'); const cap = document.getElementById('cap');
  const go = (s, h = 1 / 60) => { for (let i = 0; i < s / h; i++) { T.tick(h); if (G.mode === 'sky') { T.skyCam(h); T.expo(h); } } sim.all = true; }, preset = (k, o) => ({ ...F.PRE[k][1](), ...o });
  const sky = D => { G.D = D; G.close = 1; G.mode = 'sky'; document.body.className = 'sky clean'; sim.clear(); G.flash = 0; T.fire({ exact: 1 }); }, bench = D => { T.setD(D); G.mode = 'bench'; G.close = 0; };
  const half = () => { const D = preset('halves', { size: 8 }); D.inner = F.layer(1, 2); return D; }, two = () => preset('y2027', { size: 8 });
  let P, k0, D0, fl;
  // name: [seconds, setup, per frame (t seconds, dt), caption]
  const S = {
    a: [4.2, () => { const D = half(); D.outer.col.fill(0); D.inner.on = true; bench(D); G.by = -.30; G.bel = -.06; }, (t, d) => { G.by = mix(-.30, .10, sm(t / 4.2)); G.bel = mix(-.05, .05, sm(t / 4)); G.zoom = 1; const x = mix(1.15, -.05, sm((t - 1.5) / 1.7)); F.canon.forEach((c, i) => { if (t > 1.5 && c[0] > x && c[0] > 0 && G.D.outer.col[i] !== 5) { G.D.outer.col[i] = 5; T.bench.pop('o' + i, G.t); if (i % 3 === 0) snd.tick(); } }); T.tick(d); }, 'Build your own firework.'],
    b: [2.9, () => { bench(half()); go(1.5); G.by = .10; G.bel = .05; G.mode = 'closing'; G.close = 0; }, (t, d) => { G.by = mix(.10, -.08, sm(t / 2.6)); G.bel = mix(.05, -.02, sm(t / 2)); if (G.mode === 'closing' && G.close < .985) T.tick(d); else G.t += d; }, ''],
    c: [6.4, () => { G.ride = true; sky(half()); T.skyCam(1 / 60); }, (t, d) => { const s = G.track; fl = s && s.age > .7 && s.age < s.fuse - .45 ? 2.6 : 1; for (let i = 0; i < 2; i++) { T.tick(d * fl / 2); if (i) break; T.skyCam(d * fl / 2); } }, ''],
    d: [3.6, () => { G.ride = false; sky(half()); go(window.SPEC[8].fuse - .55); }, (t, d) => { T.tick(d * .85); }, 'Pack red on the left, and the left of the sky turns red.'],
    e: [2.6, () => { D0 = two(); P = D0.draw.pts; D0.draw = { ...D0.draw, pts: [] }; D0.outer.on = false; T.setD(D0); G.tab = G.view = 'draw'; G.mode = 'bench'; G.close = 0; go(1.2); k0 = 0; }, (t, d) => { G.by = mix(-.12, .12, sm(t / 2.6)); G.bel = mix(.10, .02, sm(t / 2.6)); const w = Math.min(P.length, Math.floor(cl((t - .1) / 1.95) * P.length)); while (k0 < w) { G.D.draw.pts.push(P[k0]); T.bench.pop('d' + k0, G.t); k0++; if (k0 % 2) snd.tick(); } T.tick(d); }, 'Or draw something.'],
    f: [3.4, () => { G.ride = false; sky(two()); go(window.SPEC[8].fuse - .35); }, (t, d) => { T.tick(d); }, ''],
    g: [9.4, () => { G.ride = false; G.D = half(); G.mode = 'sky'; document.body.className = 'sky clean'; sim.clear(); G.cz = 1; G.show = T.finale(); G.H = 295; G.Hs = 295; go(T.G.at || 16.4); }, (t, d) => { T.tick(d); if (t > 5.6) cap.textContent = 'It runs in your browser.'; }, ''],
    // not in the clip: a still of the long exposure
    h: [4.6, () => { const D = preset('willow', { size: 8 }); G.long = true; G.reset = 1; sky(D); go(window.SPEC[8].fuse - .2); G.reset = 1; }, (t, d) => { T.tick(d); }, ''] };
  let s; window.__set = k => { let q = 9; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647; s = S[k]; live = k === 'c'; if (live) n = 0; s[1](); n = -1; live = true; cap.textContent = s[3]; if (k === 'd') cap.style.cssText = 'font-size:3.5vw;max-width:27vw;top:16vh'; return Math.round(s[0] * 60); };
  window.__f = k => { for (let i = 0; i < k; i++) { n++; s[2](n / 60, 1 / 60); if (i < k - 1 && G.mode === 'sky') { T.skyCam(1 / 60); T.expo(1 / 60); } } T.render(1 / 60); return 1; }; window.__ev = () => JSON.stringify(ev);
  // the two parts the page's frame loop normally does
})();
