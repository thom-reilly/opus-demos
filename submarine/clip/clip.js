// Injected into the game page: sets up one shot and renders it frame by frame.
(() => {
  const D = window.__dd, { G, W, ship0: o, inp, cam } = D, V = o.p.constructor, ev = [];
  let n = -1, live = false;
  for (const k in D.Snd) { const f = D.Snd[k]; D.Snd[k] = (...a) => { if (live && k !== 'start') { if (k !== 'engine' || n % 6 === 0) ev.push([+(n / 60).toFixed(3), k, ...a.filter(x => x !== undefined)]); } }; }
  let ty = 0, sx = 0;
  const go = (thr = 1) => { // smoothed pilot: aims at the next signal, or along the trench above the ground
    const s = -o.p.z, nb = D.beacons.find(b => !b.userData.got); let T;
    if (nb && nb.position.distanceTo(o.p) < 34) T = nb.position; else if (s > 925) T = D.beacons[4].position; else {
      const q = s + 20, f = x => { let g = -1e9; for (let k = 0; k <= 23; k += 3) g = Math.max(g, W.groundAt(W.cx(s + k) + x, -(s + k), W.floorY(s + k) + 27)); return g; };
      let bx = 0, by = 1e9; for (const dx of [0, 5, -5, 10, -10, 15, -15]) { const h = f(dx) + Math.abs(dx) * .5; if (h < by - 1) { by = h; bx = dx; } } T = new V(W.cx(q) + bx, by - Math.abs(bx) * .5 + 9, -q); }
    const d = T.clone().sub(o.p); let y = Math.atan2(d.x, d.z) - o.yaw; y = Math.atan2(Math.sin(y), Math.cos(y));
    const X = Math.max(-1, Math.min(1, -y * 1.4)), Y = Math.max(-1, Math.min(1, -Math.atan2(d.y, Math.hypot(d.x, d.z)))); sx += (X - sx) * .06; ty += (Y - ty) * .06; inp.x = sx; inp.y = ty; inp.th = thr; };
  const at = (s, x, up, yaw = Math.PI) => { D.start(); D.say('', .01); G.said = { wreck: 1, echo: 1, mouth: 1 }; G.glimpse = 2; const y = W.floorY(s) + up; o.p.set(W.cx(s) + x, y, -s); o.v.set(0, 0, -11); o.yaw = yaw; o.pitch = 0; o.th = 1; cam.snap = true; for (const b of D.beacons) { const l = b.userData.l; if (!l.last && l.s < s - 5) { b.userData.got = true; b.visible = false; G.logs++; } } };
  const last = () => { at(960, 0, 14); for (const b of D.beacons.slice(0, 4)) { b.userData.got = true; b.visible = false; } G.logs = 4; };
  const dodge = () => { const l = G.chase.l, c = W.CH; inp.th = 0; const X = l && l.t < l.d + .2 ? ((o.p.x - c.x - l.x) >= 0 && l.x < 8 ? 1 : -1) : Math.max(-.6, Math.min(.6, -(o.p.x - c.x) * .1)); sx += (X - sx) * .15; inp.x = sx; inp.y = 0; };
  // name: [preroll seconds, length, setup, per-frame]
  const S = {
    title: [3, 2.2, () => { }, () => { }],
    reef: [.6, 3.6, () => { D.start(); D.say('', .01); o.v.set(0, 0, -11); o.th = 1; cam.snap = true; }, f => { go(); inp.y = ty = Math.min(ty, .12 + Math.max(0, f) * .0014); }],
    arch: [.6, 3.8, () => { at(468, 0, 15); }, () => { go(.9); inp.y = ty = Math.min(ty, .1); }],
    wreck: [1, 4, () => { at(206, 0, 21); }, () => go()],
    whale: [.8, 3.6, () => { at(406, 0, 15); }, () => go()],
    glimpse: [1.6, 6, () => { at(504, 0, 15); G.glimpse = 0; delete G.said.gl; }, () => { go(.6); inp.y = ty = G.glimpse === 1 ? ty * .95 - .012 : Math.min(ty, 0); }],
    vents: [.8, 2.8, () => { at(604, 0, 15); }, () => go()],
    ping: [0, 5.6, () => { last(); let i = 0; while (G.waitPing < 0 && i++ < 3000) { go(); D.step(1 / 60); } }, f => { inp.th = 0; inp.x = inp.y = 0; if (f === 168) D.ping(); }],
    eye: [2.7, 6.1, () => { document.getElementById('say').style.visibility = 'hidden'; last(); let i = 0; while (G.waitPing < 0 && i++ < 3000) { go(); D.step(1 / 60); } inp.th = 0; G.waitPing = 14; D.step(1 / 60); D.say('', .01); }, () => { }],
    coil: [10.45, 5.3, () => { S.eye[2](); }, () => { }],
    chase: [4.3, 5.6, () => { S.eye[2](); D.beginChase(); }, dodge],
    finale: [6.3, 5.6, () => { S.eye[2](); D.beginChase(); G.hull = 100; const c = W.CH; o.p.set(c.x, c.top - 20, c.z); let i = 0; while (G.state === 'chase' && i++ < 3000) { dodge(); G.hull = 100; D.step(1 / 60); } }, () => { }],
  };
  let sh, len; const anim = ms => { for (const a of document.getAnimations()) { if (a.playState !== 'paused') a.pause(); const e = a.effect.getComputedTiming().endTime, t = (a.currentTime || 0) + ms; if (t >= e) a.finish(); else a.currentTime = t; } };
  window.__set = (name, every = 1) => { document.getElementById('fps').hidden = true; sh = S[name]; sh[2](); const p = Math.round(sh[0] * 60); for (let i = 0; i < p; i++) { sh[3](-p + i); D.step(1 / 60); if (i % 10 === 0) anim(170); if (i > p - 12) D.pipe.render(G.cutF), G.cutF = 0; } G.fade = 1; for (let i = 0; i < 3; i++) anim(700); live = true; len = Math.round(sh[1] * 60); return len; };
  window.__f = every => { for (let i = 0; i < every; i++) { n++; sh[3](n); D.step(1 / 60); G.fade = Math.max(G.fade, G.fadeTo ? 1 : 0); if (i >= every - 3) { D.pipe.render(G.cutF); G.cutF = 0; } anim(1000 / 60); } };
  window.__ev = () => JSON.stringify(ev);
})();
