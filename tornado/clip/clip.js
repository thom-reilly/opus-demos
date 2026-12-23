// Injected into the page (#manual): sets up one shot and renders it frame by frame. The physics is the page's own.
(() => {
  const T = window.__tw, { G, cam } = T, ev = []; let n = -1, live = false; const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = t => (t = cl(t), t * t * (3 - 2 * t));
  for (const k of ['crack', 'rip', 'glass', 'thud', 'zap', 'thunder', 'wind']) T.snd[k] = (...a) => { if (live) ev.push([+(n / 60).toFixed(3), k, ...a.map(x => +(+x).toFixed(3))]); };
  document.head.insertAdjacentHTML('beforeend', `<style>header,#report,footer{display:none!important}#cap{position:fixed;left:5.2vw;top:5.5vh;font:700 5.6vw/1 "Barlow Condensed",sans-serif;color:#f6f1e4;text-shadow:0 .2vw 1.6vw #000b;max-width:80vw;text-wrap:balance}#num{position:fixed;left:5.2vw;bottom:6vh;font:700 9.4vw/.8 "Barlow Condensed",sans-serif;color:#f6f1e4;text-shadow:0 .2vw 1.6vw #000b;font-variant-numeric:tabular-nums}#num small{font-size:2.6vw;font-weight:600;margin-left:.7vw}#num b{font-size:3vw;line-height:1;background:#ffc24a;color:#1a1a14;border-radius:.3vw;padding:.35vw .7vw .2vw;margin-left:1vw;text-shadow:none;vertical-align:.4vw}</style><!---->`);
  document.body.insertAdjacentHTML('beforeend', '<div id="cap"></div><div id="num"><span></span><small>mph</small><b></b></div>'); const cap = document.getElementById('cap'), num = document.getElementById('num');
  const EF = v => 'EF' + (v < 86 ? 0 : v < 111 ? 1 : v < 136 ? 2 : v < 166 ? 3 : v <= 200 ? 4 : 5);
  const go = (s, x, z) => { G.tx = x; G.tz = z; for (let i = 0; i < s * 60; i++) T.advance(1 / 60); };
  const put = (x, z, mph) => { G.x = x; G.z = z; G.vx = G.vz = 0; T.setV(mph); T.E.settop(x - 5, z - 12); };
  const look = (e, a, fov, sh = 1) => { const j = f => (Math.sin(G.time * f) + Math.sin(G.time * f * 1.7 + 1)) * .5; const k = sh * (.02 + G.shake * .10); cam.eye = [e[0], e[1], e[2]]; cam.at = [a[0] + j(23) * k * 2, a[1] + j(29) * k * 2, a[2]]; G.fov = fov; };
  const L3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  // name: [seconds, setup, per frame (t seconds), caption]
  const S = {
    a: [3.8, () => { put(-46, -40, 110); go(1.0, -34, -32); }, t => { G.tx = mix(-32, -22, t / 3); G.tz = mix(-32, -20, t / 3); look(L3([-7, 2.6, 43], [-5, 2.8, 39], sm(t / 4)), [-.5, 14, -8], .74); }, 'What wind speed takes the roof off?'],
    b: [4.8, () => { put(-34, -26, 118); go(1.3, -26, -18); }, t => { G.tx = -11; G.tz = -8; G.slowT = t < 1 ? .9 : .45; look(L3([-1.5, 2.0, 14], [-3.5, 2.2, 11.5], sm(t / 5)), [-13, 7.2, -7], .80); }, ''],
    c: [7.6, () => { put(36, -30, 112); go(.9, 27, -20); }, t => { G.tx = t < 3.4 ? 17 : 13; G.tz = t < 3.4 ? -14 : -10; T.setV(mix(112, 160, sm((t - .3) / 6.6))); G.slowT = t < .8 ? .8 : t < 6 ? .36 : .7; const tr = T.P.reduce((k, p, i) => k + (p.part === 'h.truss' && T.sta[i * 2] ? 1 : 0), 0) / 9; if (tr >= .6 && !cap.textContent) cap.textContent = `Most of the roof is gone at ${Math.round(G.mph)} mph.`; look(L3([18, 2.2, 18.5], [15.5, 3.2, 16], sm(t / 7.6)), [13.4, mix(6.6, 8, sm(t / 6)), -3], .80); }, ''],
    d: [5.2, () => { put(44, -34, 205); go(1.0, 30, -20); }, t => { G.tx = t < 2.2 ? 12 : -16; G.tz = -6; G.slowT = .8; look(L3([-14, 9, 46], [2, 10, 48], sm(t / 5.4)), [-1, 13, -6], .80); }, ''],
    e: [3.2, () => { S.d[1](); for (let i = 0; i < 5.2 * 60; i++) { S.d[2](i / 60); T.advance(1 / 60); } }, (t, f) => { if (f === 24) T.rebuild(); look(L3([2, 10, 48], [3, 9, 45], sm(t / 3.4)), [-1, 12, -6], .80); }, 'Your turn. It runs in the browser.'] };
  let s;
  window.__set = k => { s = S[k]; T.G.dist = 60; s[1](); T.camera(0); live = true; cap.textContent = s[3]; return Math.round(s[0] * 60); };
  window.__f = k => { for (let i = 0; i < k; i++) { n++; s[2](n / 60, n); T.advance(1 / 60); if (n % 9 === 0) { const d = Math.hypot(G.x - cam.eye[0], G.z - cam.eye[2]); T.snd.wind(cl((G.mph - 40) / 160, .1), cl(1.25 - d / 130, .2)); } } s[2](n / 60, -1); num.firstChild.textContent = Math.round(G.mph); num.lastChild.textContent = EF(G.mph); T.render(); return 1; };
  window.__ev = () => JSON.stringify(ev);
})();
