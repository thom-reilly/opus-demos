{
const $ = i => document.getElementById(i), cv = $('c'), Q = new URLSearchParams(window.JAR || ''), num = (k, d) => Q.has(k) ? +Q.get(k) : d;
const fail = t => { $('err').textContent = t; $('err').hidden = false; };
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const full = gl && gl.getExtension('EXT_color_buffer_float') && gl.getExtension('OES_texture_float_linear') && !num('half', 0), half = gl && (gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'));
if (!gl || !(full || half)) fail('This demo needs WebGL 2 with float textures, which this browser does not offer. A recent Chrome, Safari or Firefox will run it.');
else {
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics card dropped the page. Reload to start again.'); });
  const small = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 500, tiers = [80, 64, 48]; let ti = small ? 2 : 0;
  let sim, view, el = new Electric(), flashes = 0, last = -999, gap = 0, rnd = Math.random, peak = 0, stats = { w: 0, top: 0, base: 0, rain: 0, q: 0 }, hx = 0, S = { slow: 0 };
  const build = N => { const o = sim; sim = new Sim(gl, N, !!full); const v = view; view = new View(sim); view.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; if (v) for (const k of ['az', 'el', 'xr', 'pad']) view[k] = v[k]; if (o) { sim.spot = o.spot; for (const l of [o.V, o.A, o.B, o.E, o.K, o.corT || [], o.L.flatMap(x => [...x.P, x.D, x.R])]) l.forEach(t => gl.deleteTexture(t)); } if (small) { view.steps = 64; view.vs = .5; view.drops = 6000; } sync(); sim.reset(); $('cells').textContent = Math.round(Math.PI / 4 * N * N * sim.M / 1000).toLocaleString('en-US') + ',000'; $('cell').textContent = Math.round(sim.dx * 3.281 / 10) * 10 + ' feet'; };
  const sync = () => { for (const k of ['heat', 'wet', 'spin']) $(k).style.setProperty('--v', $(k).value + '%'); sim.heat = $('heat').value / 100; sim.wet = $('wet').value / 100; sim.spin = ($('spin').value / 100) ** 1.5 * .008; };
  const size = () => { const r = Math.min(devicePixelRatio || 1, num('dpr', small ? 1.6 : 1.5)), w = Math.round(innerWidth * r), h = Math.round(innerHeight * r); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const b = $('panel').getBoundingClientRect(); view.pad = innerWidth <= 1080 ? { r: 0, b: b.height / innerHeight, t: 66 / innerHeight, w: 1.42 } : { r: Math.min(.36, (innerWidth - b.left) / innerWidth) * .55, b: 0, t: 0 }; view.size(w, h); };
  const strike = () => { const b = el.strike(rnd); if (!b) return; last = sim.time; gap = 80 + 230 * rnd() ** 2; flashes++; $('fl').textContent = flashes; sim.bolts = b.pts; view.strike(b); if (Snd.on) Snd.thunder(b.ground ? 1 : .6, !!b.ground); if (window.onstrike) onstrike(b); };
  const look = () => { // what the coarse copy of the storm says
    const c = sim.cb; let w = 0, top = -1, base = 99, rain = 0, q = 0; for (let j = 0; j < 25; j++) for (let k = 0; k < 400; k++) { const o = (((j / 5 | 0) * 20 + (k / 20 | 0)) * 100 + (j % 5) * 20 + k % 20) * 4; w = Math.max(w, c[o + 2]); if (c[o + 1] > .04) { top = Math.max(top, j); base = Math.min(base, j); } if (!j) rain += c[o + 3]; if (Math.abs(c[o]) > q) q = Math.abs(c[o]); }
    stats = { w, top: top < 0 ? 0 : (top + 1) * .6, base: base * .6, rain: rain / 400, q }; el.solve(c, 16); if (el.strongest() > 1 && sim.time - last > gap && !view.bolt) strike(); };
  const say = () => { const s = stats, t = s.top < .6 ? sim.heat < .05 ? 'No heat, so the air stays put.' : sim.time > 1500 ? 'The air is too dry to make a cloud.' : 'Warm air is rising. No cloud yet.' : sim.time - last < 220 ? 'Lightning. The charge has split the air.' : s.rain > .25 ? 'Rain is reaching the ground.' : s.top > 10.5 && s.w > 15 ? 'The cloud has hit the top of the weather and is spreading out.' : s.q > .5 ? 'Hail and ice are colliding and building charge.' : s.top > 6 && s.w > 12 ? 'The cloud is feeding itself with its own heat.' : s.w < 8 && s.top > 4 ? 'The storm is running down.' : 'Droplets are forming.'; if ($('now').textContent !== t) $('now').textContent = t; $('up').textContent = Math.round(s.w * 2.237) + ' mph'; $('top').textContent = s.top < .6 ? 'none' : (s.top / 1.609).toFixed(1) + ' mi'; };
  const marks = [2, 4, 6, 8].map(m => { const e = document.createElement('span'); e.textContent = m + ' mi'; $('scale').append(e); return [m * 1.609 / 6, e]; });
  const proj = p => { const c = view.camera(), d = p.map((v, i) => v - c.ro[i]), m = c.m, x = m[0] * d[0] + m[1] * d[1] + m[2] * d[2], y = m[3] * d[0] + m[4] * d[1] + m[5] * d[2], z = -(m[6] * d[0] + m[7] * d[1] + m[8] * d[2]); return [(x / z / view.tf / (view.w / view.h) * .5 + .5) * innerWidth, (.5 - y / z / view.tf * .5) * innerHeight]; };
  const tick = () => { const c = view.camera().m; for (const [y, e] of marks) { const p = proj([c[0] * 1.075, y, c[2] * 1.075]); e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; } };
  let acc = 0;
  const advance = (dt, quick) => { acc += dt * 120; const n = quick ? 3 : 1; for (let i = 0; i < n; i++) { const h = quick ? 3 : Math.min(4, Math.max(1.2, acc)); if (!quick && acc < 1.2) break; acc = quick ? 0 : Math.max(0, Math.min(acc - h, 4)); sim.step(h); view.ang += sim.spin / 2 * h; if (sim.poll()) look(); } view.touch *= Math.exp(-dt * 1.2); view.xr += ((S.xr ? 1 : 0) - view.xr) * Math.min(1, dt * 5); };
  // pointer: drag turns the view, a tap on the ground moves the heat
  let d = null; cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); d = { x: e.clientX, y: e.clientY, m: 0, id: e.pointerId }; });
  cv.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; const x = e.clientX - d.x, y = e.clientY - d.y; d.m += Math.abs(x) + Math.abs(y); if (d.m > 6) { view.az -= x * .006; view.el = Math.max(.03, Math.min(1.1, view.el + y * .005)); $('hint').style.opacity = 0; } d.x = e.clientX; d.y = e.clientY; });
  cv.addEventListener('pointerup', e => { if (d && d.m <= 6) { const r = view.ray(e.clientX / innerWidth, 1 - e.clientY / innerHeight), t = -r.o[1] / r.d[1], x = r.o[0] + r.d[0] * t, z = r.o[2] + r.d[2] * t, R = Math.hypot(x, z); if (r.d[1] < 0 && R < 1.05) { const k = Math.min(1, .62 / R), q = view.toSim(x * k, z * k); sim.spot = [q[0] * 6000, q[1] * 6000]; view.touch = 1; $('hint').style.opacity = 0; } } d = null; });
  cv.addEventListener('pointercancel', () => d = null);
  for (const k of ['heat', 'wet', 'spin']) $(k).addEventListener('input', () => { sync(); if (k === 'heat') view.touch = 1; });
  $('again').onclick = () => { sim.reset(); el = new Electric(); flashes = 0; last = -999; $('fl').textContent = 0; view.bolt = null; S.warm = true; };
  $('xr').onclick = () => { S.xr = !S.xr; $('xr').setAttribute('aria-pressed', S.xr); };
  $('snd').onclick = () => { if (!Snd.c) Snd.start(); else { Snd.on = !Snd.on; Snd.out.gain.setTargetAtTime(Snd.on ? 1 : 0, Snd.c.currentTime, .1); Snd.c.resume(); } $('snd').setAttribute('aria-pressed', Snd.on); };
  const about = o => { $('about').hidden = !o; $('how').setAttribute('aria-expanded', o); (o ? $('shut') : $('how')).focus(); }; $('how').onclick = () => about($('about').hidden); $('shut').onclick = () => about(false); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('about').hidden) about(false); });
  try {
    build(num('n', tiers[ti])); S.warm = true; size();
    let t0 = performance.now(), n = 0, win = [];
    const loop = t => { requestAnimationFrame(loop); const raw = (t - t0) / 1000; t0 = t; const dt = Math.min(Math.max(raw, .001), .05); n++;
      if (raw < 1.5) win.push(raw); if (win.length >= (raw > .2 ? 12 : 40) && !Q.has('n')) { const m = win.sort((a, b) => a - b)[win.length >> 1]; win = []; if (m > .030) { S.slow++; if (sim.time < 700 && ti < 2 && m > .040) { build(tiers[++ti]); S.warm = true; } else if (view.vs > .32) view.vs = Math.max(.32, view.vs - .1); else if (view.steps > 44) view.steps -= 10; else if (sim.cycles > 1) sim.cycles = 1; } }
      size(); if (S.warm && (stats.top > 2.2 || sim.time > 660)) S.warm = false; advance(dt, S.warm); view.draw(dt); if (n % 6 === 0) { say(); tick(); if (Snd.on) Snd.set(Math.min(1, stats.rain / 1.2), Math.min(1, stats.w / 45)); } };
    window.__jar = { get sim() { return sim; }, get view() { return view; }, get stats() { return stats; }, get el() { return el; }, get flashes() { return flashes; }, size, advance, strike, look, say, tick, build, S, sync, seed: s => rnd = () => (s = s * 16807 % 2147483647) / 2147483647 };
    if (!Q.has('manual')) requestAnimationFrame(loop); document.body.classList.add('ready');
  } catch (e) { fail('Something went wrong starting the simulation: ' + String(e.message).slice(0, 300)); throw e; }
}
}
