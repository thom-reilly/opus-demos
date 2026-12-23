// ---------------------------------------------------------------------------
// GAME: loading, input, piloting, story beats, camera, HUD
// ---------------------------------------------------------------------------
const $ = id => document.getElementById(id), { ss, clamp, mix } = W, CH = W.CH, C0 = V3(CH.x, CH.y, CH.z);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = t => ss(0, 1, t);
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOGS = [
  { s: 128, dx: 2, up: 11, t: 'Log 1. We are holding at the mouth of the trench. There is something on sonar that is not on the chart.' },
  { s: 292, dx: 17, up: 9, t: 'Log 2. We lost the Meridian in eleven seconds. Whatever hit us came from below.' },
  { s: 455, dx: 0, up: 11, t: 'Log 3. Blue whale, full grown. One bite.' },
  { s: 655, dx: -2, up: 10, t: 'Log 4. The ground is warm down here. It has a pulse.' },
  { s: 0, last: true, t: 'Log 5. Whatever you do, do not ping it.' },
];
let renderer, scene, camera, pipe, sub, snow, puffs, beast, ship, whale, beacons = [], ready = false;
const G = { state: 'load', t: 0, time: 0, clock: 0, hull: 100, logs: 0, ping: 9, pr: -1, lamps: 1, flick: 0, shake: 0, hurt: 0, glitch: 0, fade: 0, fadeTo: 1, cp: null, near: 0, glimpse: 0, chase: null, saidPing: 0, boost: 1 };
const ship0 = { p: V3(0, -18, 6), v: V3(), yaw: PI, pitch: 0, roll: 0, th: 0, f: V3(0, 0, -1), yr: 0 };
const cam = { p: V3(), l: V3(), fov: 60, up: V3(0, 1, 0) };
const inp = { x: 0, y: 0, th: 0, keys: {}, touch: false, boost: false, active: false };
const setT = (o, x) => { if (o.textContent !== x) o.textContent = x; };

// --- loading ---------------------------------------------------------------
async function load() {
  const bar = v => { $('bar').style.transform = `scaleX(${v})`; }, tick = () => new Promise(r => setTimeout(r));
  renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); renderer.setPixelRatio(1); renderer.info.autoReset = false; renderer.autoClear = false; renderer.setClearColor(0, 0);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(60, 1, .15, 700);
  try { await Promise.race([Promise.all([document.fonts.load('700 40px "Saira Condensed"'), document.fonts.load('600 40px "Saira Condensed"')]), new Promise(r => setTimeout(r, 2500))]); } catch {}
  await tick(); makeTextures(renderer); makeTerrainMat(); makePropMats(); bar(.08); await tick();
  const jobs = [], h = Q.cell; for (const [name, k, ao] of [['skull', Q.hi ? .5 : .7, [1.2, 4]], ['jaw', Q.hi ? .5 : .7, [1.2, 4]], ['hull', .05, [.12, .4]], ['bone', .2, [.5, 1.5]], ['chimney', .3, [1, 3]], ['boulder', .15, [.3, .8]]]) jobs.push({ t: 'shape', name, h: k, ao });
  const shapes = {}, rockG = new THREE.Group(); for (const o of W.chunkList(h)) jobs.push({ t: 'chunk', o, h }); const total = jobs.length; let done = 0;
  const take = (j, m) => { done++; bar(.08 + .82 * done / total); if (!m) return; const g = geoFrom(m); if (j.t === 'shape') { shapes[j.name] = g; return; } g.computeBoundingSphere(); const me = new THREE.Mesh(g, terrainMat); me.matrixAutoUpdate = false; me.layers.enable(1); rockG.add(me); };
  await new Promise(res => {
    const src = `${makeWorld}\nconst W=makeWorld(); onmessage=e=>{ const m=W.job(e.data); postMessage(m,m?[m.pos.buffer,m.nor.buffer,m.ao.buffer,m.idx.buffer]:[]); };`; let live = 0, fell = false;
    const local = async () => { if (fell) return; fell = true; while (jobs.length) { const j = jobs.shift(); take(j, W.job(j)); await tick(); } res(); };
    try { const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), n = clamp((navigator.hardwareConcurrency || 4) - 1, 1, 6);
      for (let i = 0; i < n; i++) { const w = new Worker(url); let cur; const next = () => { cur = jobs.shift(); if (cur) w.postMessage(cur); else { w.terminate(); if (--live === 0) res(); } }; live++; w.onmessage = e => { take(cur, e.data); next(); }; w.onerror = () => { if (cur) jobs.unshift(cur); cur = null; w.terminate(); live--; if (live <= 0) local(); }; next(); }
    } catch { local(); }
  });
  scene.add(rockG); await tick(); scatter(scene, shapes); bar(.93); await tick();
  setLights(); ship = makeShip(); whale = makeWhale(shapes); scene.add(ship, whale); await tick(); beast = makeCreature(shapes); scene.add(beast.g); bar(.96); await tick();
  sub = makeSub(shapes); snow = makeSnow(); puffs = makePuffs(); scene.add(sub, snow, puffs.pts);
  const ew = beast.eyeWorld(1); for (const l of LOGS) { const b = makeBeacon(); if (l.last) b.position.copy(ew).add(V3(0, -1, 15)); else { const x = W.cx(l.s) + l.dx; let y = W.groundAt(x, -l.s, W.floorY(l.s) + 32); if (!(y > -999)) y = W.floorY(l.s); b.position.set(x, y + l.up - 4, -l.s); } b.userData = { base: b.position.clone(), got: false, l }; scene.add(b); beacons.push(b); }
  pipe = makePipeline(renderer, scene, camera); resize(); resetRun(); G.state = 'title'; cam.snap = true; ready = true; frame(0); await tick();
  // compile everything that is off screen now, so nothing hitches mid-dive
  const was = []; scene.traverse(o => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  U.uLI.value = 1; for (let i = 0; i < 2; i++) { pipe.render(true); await tick(); } for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } pipe.render(true); bar(1); document.body.classList.add('ready'); G.fade = 0; G.fadeTo = 1;
}
function resetRun() {
  Object.assign(G, { time: 0, hull: 100, logs: 0, ping: 9, pr: -1, lamps: 1, shake: 0, hurt: 0, glitch: 0, glimpse: 0, chase: null, cp: null, waitPing: -1, boost: 1, said: {} }); Object.assign(ship0, { yaw: PI, pitch: 0, roll: 0, th: 0, yr: 0 }); ship0.p.set(W.cx(0), -17, 4); ship0.v.set(0, 0, 0);
  for (const b of beacons) { b.userData.got = false; b.visible = true; } beast.coil(); beast.blink = 0; for (const e of beast.eyes) { e.eu.uLit.value = 0; e.eu.uPup.value = .9; } U.uSun.value = 1; U.uPingK.value = 0; hud();
}

// --- input -----------------------------------------------------------------
let scale = 1, vw = 1, vh = 1;
function resize() { vw = innerWidth; vh = innerHeight; const dpr = min(devicePixelRatio || 1, Q.dpr), k = Math.sqrt(min(1, Q.maxPx / (vw * vh * dpr * dpr))) * scale * dpr; const w = max(2, vw * k | 0), h = max(2, vh * k | 0); renderer.setSize(w, h, false); pipe.resize(w, h); camera.aspect = vw / vh; snow.userData.u.uH.value = puffs.u.uH.value = h * 1.0; }
function bind() {
  const cv = $('c'), K = inp.keys; let id = null, ox = 0, oy = 0;
  addEventListener('resize', () => ready && resize());
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.code; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k) && e.target.tagName !== 'BUTTON') e.preventDefault(); if (e.repeat) return; K[k] = 1; if (k === 'Space' && G.state === 'play') ping(); if (k === 'KeyM') mute(); if (k === 'KeyF') { const f = $('fps'); f.hidden = !f.hidden; } if (k === 'KeyP' || k === 'Escape') pause(); if (k === 'Enter' && e.target.tagName !== 'BUTTON' && ready && (G.state === 'title' || G.state === 'end')) start(); });
  addEventListener('keyup', e => { K[e.code] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; inp.th = 0; });
  cv.addEventListener('pointerdown', e => { if (G.paused) return pause(); if (e.pointerType === 'mouse') { inp.th = 1; inp.touch = false; mouse(e); } else if (id === null) { inp.touch = true; id = e.pointerId; ox = e.clientX; oy = e.clientY; inp.x = inp.y = 0; inp.th = .7; $('stick').style.cssText = `left:${ox}px;top:${oy}px;opacity:1`; } try { cv.setPointerCapture(e.pointerId); } catch {} });
  const mouse = e => { const m = min(vw, vh * 1.5) / 2; inp.x = clamp((e.clientX - vw / 2) / m, -1, 1); inp.y = clamp((e.clientY - vh / 2) / (vh / 2), -1, 1); inp.active = true; };
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') return mouse(e); if (e.pointerId !== id) return; let x = (e.clientX - ox) / 62, y = (e.clientY - oy) / 62; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; if (l > 1.6) { ox += (e.clientX - ox) * .06; oy += (e.clientY - oy) * .06; } } inp.x = x; inp.y = y; inp.th = 1; $('knob').style.transform = `translate(${x * 40}px,${y * 40}px)`; });
  const up = e => { if (e.pointerType === 'mouse') { inp.th = 0; return; } if (e.pointerId === id) { id = null; inp.th = inp.x = inp.y = 0; $('stick').style.opacity = 0; $('knob').style.transform = ''; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  $('ping').addEventListener('pointerdown', e => { e.preventDefault(); if (G.state === 'play') ping(); }); const bo = $('boost'); bo.addEventListener('pointerdown', e => { e.preventDefault(); inp.boost = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) bo.addEventListener(n, () => { inp.boost = false; });
  $('go').addEventListener('click', start); $('again').addEventListener('click', start); $('snd').addEventListener('click', mute); $('pau').addEventListener('click', pause); $('res').addEventListener('click', pause);
  $('share').addEventListener('click', async () => { const x = $('sum').textContent; try { await navigator.clipboard.writeText(x); $('share').textContent = 'Copied'; } catch { $('share').textContent = 'Select the text above to copy'; } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !G.paused && !['title', 'load', 'end'].includes(G.state)) pause(); });
}
let muted = false; function mute() { muted = !muted; Snd.mute(muted); $('snd').setAttribute('aria-pressed', muted); $('snd').textContent = muted ? 'Sound off' : 'Sound on'; }
function pause() { if (['title', 'load', 'end'].includes(G.state)) return; G.paused = !G.paused; document.body.classList.toggle('paused', G.paused); Snd.pause(G.paused); if (!G.paused) last = 0; }
function start() { if (!ready || (G.state !== 'title' && G.state !== 'end')) return; inp.x = inp.y = inp.th = 0; const re = G.state === 'end'; Snd.start(); Snd.deep(); document.activeElement?.blur(); document.body.classList.remove('ended'); document.body.classList.add('playing'); if (re) { resetRun(); G.fade = 0; } G.state = 'play'; G.t = 0; G.fadeTo = 1; say(inp.touch || matchMedia('(pointer: coarse)').matches ? 'Drag anywhere to steer. Follow the first signal into the trench.' : 'Point to steer. Hold the mouse or W to dive. Follow the first signal into the trench.', 7); }

// --- story text and HUD ----------------------------------------------------
let sayT = 0, sayQ = []; function say(x, d = 5, now = true) { if (!now && sayT > 0) { sayQ.push([x, d]); return; } if (now) sayQ = []; $('say').textContent = x; $('say').className = 'on'; sayT = d; }
const metres = y => 180 + Math.pow(clamp((-y - 17) / 299, 0, 1.05), 1.35) * 10722;
let shown = 180; function hud() {
  setT($('dep'), Math.round(shown).toLocaleString('en-US')); $('hul').style.transform = `scaleX(${clamp(G.hull / 100, 0, 1)})`; $('hud').classList.toggle('low', G.hull < 35); setT($('lg'), `${G.logs} of 5 logs`);
  $('ping').style.setProperty('--k', clamp(G.ping / 3.2, 0, 1)); const m = $('mark'); const b = target(); let on = false;
  if (b && G.state === 'play' && !G.paused) { const v = b.position.clone().project(camera), d = b.position.distanceTo(ship0.p); if (d > 9) { on = true; const bh = v.z > 1; let x = v.x, y = v.y; if (bh) { x = -x; y = -1; } const e = max(abs(x) / .86, abs(y) / .72); const off = e > 1 || bh; if (off) { x /= max(e, .01); y /= max(e, .01); if (bh && abs(x) < .5) y = -.72; } if (x > .55 && y < -.4) y = -.36; m.style.transform = `translate(${(x * .5 + .5) * vw}px,${(-y * .5 + .5) * vh}px)`; setT($('md'), `${Math.round(d)} m`); m.classList.toggle('off', off); m.classList.toggle('dn', off && y < 0); $('arr').style.transform = `rotate(${Math.atan2(x, y)}rad)`; } }
  m.style.opacity = on ? 1 : 0;
}
const target = () => { const s = -ship0.p.z; return beacons.find(b => !b.userData.got && (b.userData.l.last || b.userData.l.s > s - 45)); };

// --- piloting ---------------------------------------------------------------
const _v = V3(), _q = new THREE.Quaternion();
function solid(p) { // distance-like: positive is open water
  let d = W.field(p.x, p.y, p.z); const s = -p.z;
  if (abs(s - 268) < 62) { _v.copy(p); ship.worldToLocal(_v); const t = clamp((_v.z + 13) / 50, 0, 1), w = 7.2 * Math.pow(max(1 - Math.pow(t, 2.7), 0), .8); const q = V3(abs(_v.x) - w, abs(_v.y - 7) - 7, abs(_v.z - 11) - 25), h2 = V3(abs(_v.x) - 5, abs(_v.y - 18) - 5, abs(_v.z + 6) - 4); for (const k of [q, h2]) d = min(d, 1.5 * (Math.hypot(max(k.x, 0), max(k.y, 0), max(k.z, 0)) + min(max(k.x, k.y, k.z), 0))); }
  if (abs(s - 640) < 50) for (const v of VENTS) { const y = clamp((p.y - v.p.y) / 15 / v.k + 1, 0, 1.05); d = min(d, Math.hypot(p.x - v.p.x + .5, p.z - v.p.z, max(0, p.y - v.p.y - 1)) - mix(3.6, 1.2, y) * v.k); }
  if (s > 900 && G.state === 'play') { _v.copy(p).sub(beast.head.position).applyQuaternion(_q.copy(beast.head.quaternion).invert()); const z = clamp(_v.z, 0, 56); d = min(d, Math.hypot(_v.x, _v.y * .9, _v.z - z) - mix(13.5, 7, ss(16, 56, z))); }
  return d;
}
function grad(p, e = .7) { const f = (x, y, z) => solid(V3(p.x + x, p.y + y, p.z + z)); return V3(f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)).normalize(); }
function hurt(n, kick) { G.hull -= n; G.hurt = min(1, G.hurt + .25 + n / 40); G.shake = max(G.shake, .4 + n / 30); Snd.hit(min(1, .35 + n / 25)); if (kick) ship0.v.add(kick); }
function controls() { const K = inp.keys; let x = inp.x, y = inp.y, th = inp.th; const dz = v => abs(v) < .07 ? 0 : (v - Math.sign(v) * .07) / .93; if (!inp.touch) { x = dz(x); y = dz(y); }
  const kx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), ky = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0); if (kx) x = kx * .8; if (ky) y = ky * .75; if (K.KeyW) th = 1; if (K.KeyS) th = -.6; return { x, y, th, b: (K.ShiftLeft || K.ShiftRight || inp.boost) ? 1 : 0, lift: (K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0) }; }
function pilot(dt) {
  const o = ship0, c = controls(); if (c.b && c.th === 0) c.th = 1; o.th = damp(o.th, c.th * (c.b ? 1.7 : 1), 3, dt);
  o.yr = damp(o.yr, -c.x * abs(c.x) * .55 - c.x * .75, 4, dt); o.yaw += o.yr * dt; o.pitch = damp(o.pitch, clamp(-c.y * 1.0, -.95, .85), 2.6, dt); o.roll = damp(o.roll, c.x * .42, 3, dt);
  o.f.set(Math.sin(o.yaw) * Math.cos(o.pitch), Math.sin(o.pitch), Math.cos(o.yaw) * Math.cos(o.pitch));
  const want = o.f.clone().multiplyScalar(11.5 * o.th); want.y += c.lift * 6; o.v.lerp(want, 1 - Math.exp(-1.7 * dt));
  const s = -o.p.z, fl = s > 930 ? CH.floor : W.floorY(s), lim = s > 930 ? CH.y + 26 : min(fl + 46, -5); if (o.p.y > lim) o.v.y -= (o.p.y - lim) * 3 * dt + max(0, o.v.y) * dt * 3; if (s < -55) o.v.z -= 14 * dt;
  move(dt); if (o.p.y > -3.5) { o.p.y = -3.5; o.v.y = min(0, o.v.y); }
}
function move(dt) { const o = ship0, n = max(1, Math.ceil(o.v.length() * dt / .8)); for (let i = 0; i < n; i++) { o.p.addScaledVector(o.v, dt / n); const d = solid(o.p), r = 2.5; if (d < r) { const g = grad(o.p); o.p.addScaledVector(g, min(1.2, (r - d) * .6)); const vn = o.v.dot(g); if (vn < 0) { o.v.addScaledVector(g, -vn * 1.35); if (-vn > 4.5 && G.near <= 0) { hurt(min(16, (-vn - 3) * 1.3)); G.near = .7; for (let k = 0; k < 14; k++) puffs.emit(1, o.p.clone().addScaledVector(g, -2), g.clone().multiplyScalar(RR(1, 4)).add(V3(RR(-3, 3), RR(-1, 3), RR(-3, 3))), RR(1, 2.4), RR(2, 4.5), .5, 1.6); } } } } }
function ping() { if (G.ping < 3.2) return; G.ping = 0; G.pr = 0; U.uPing.value.set(ship0.p.x, ship0.p.y, ship0.p.z, 0); U.uPingK.value = 1; Snd.ping(); const s = -ship0.p.z; if (s > 500 && s < 900) Snd.ping(2.1); if (s > 660 && s < 900 && !G.said.echo) { G.said.echo = 1; say('Something pinged back.', 4); }
  if (s > 905 && !G.said.bio) { G.said.bio = 1; if (G.waitPing < 0) say('That wall is reading as organic.', 4); } if (G.waitPing >= 0) G.waitPing = max(G.waitPing, 6.2); }

// --- story beats --------------------------------------------------------------
function beats(dt) {
  const o = ship0, s = -o.p.z;
  for (const b of beacons) { const u = b.userData; if (u.got) continue; const d = b.position.distanceTo(o.p); if (d < 8.5) { u.got = true; b.visible = false; G.logs++; G.hull = min(100, G.hull + 30); Snd.chime(); Snd.radio(); say(u.l.t, u.l.last ? 9 : 6.5); G.cp = { p: o.p.clone(), yaw: o.yaw }; for (let i = 0; i < 14; i++) puffs.emit(0, b.position, V3(RR(-2, 2), RR(0, 3), RR(-2, 2)), RR(.1, .3), RR(1, 2.4), .8); if (u.l.last) G.waitPing = 0; } }
  if (!G.said.wreck && s > 205) { G.said.wreck = 1; Snd.creak(); }
  if (!G.glimpse && s > 512) { // a first look: something crosses the trench ahead
    G.glimpse = 1; G.gt = 0; const z = -640, x = W.cx(640), y = W.floorY(640) + 37; const p = []; for (let i = 0; i < 40; i++) p.push(V3(x - 75 - i * 8, y + 4 + Math.sin(i * .5) * 3, z - 14 - i * 1)); beast.up.set(0, 1, 0); beast.setTrail(p); CU.uRock.value = 0; CU.uGlow.value = .75; Snd.call(.55, 5, .8); }
  if (G.glimpse === 1) { G.gt += dt; const k = G.gt; beast.steer(V3(beast.pos.x + 60, W.floorY(640) + 36 + Math.sin(k * .9) * 4, -640 - 10 + Math.sin(k * .5) * 10), 46, .8, dt); beast.gaze.copy(o.p); beast.open = 1; for (const e of beast.eyes) e.eu.uLit.value = .9; beast.update(dt); G.shake = max(G.shake, .22 * ss(0, 2, k) * ss(11, 8, k)); if (k > 3.5 && !G.said.gl) { G.said.gl = 1; say('What was that?', 3.5); } if (k > 11.5) { G.glimpse = 2; beast.coil(); for (const e of beast.eyes) e.eu.uLit.value = 0; } }
  if (!G.said.mouth && s > 850) { G.said.mouth = 1; say('The last signal is coming from inside that wall.', 5); Snd.tension(1); }
  if (G.waitPing >= 0) { G.waitPing += dt; if (G.waitPing > 13 || (G.waitPing > 7.5 && G.pr > 25)) { G.state = 'wake'; G.t = 0; G.ev = {}; G.waitPing = -1; } }
  if (G.hull <= 0) die('Hull breach.');
}
function die(x) { G.back = G.state; G.state = 'dead'; G.t = 0; say(x, 3); Snd.down(); G.fadeTo = 0; }
function revive() { G.hull = 100; G.fadeTo = 1; G.hurt = 0; G.lamps = 1; if (G.back === 'chase') return beginChase(true); G.state = 'play'; const c = G.cp || { p: V3(W.cx(0), -17, 4), yaw: PI }; ship0.p.copy(c.p); ship0.yaw = c.yaw; ship0.v.set(0, 0, 0); ship0.pitch = 0; cam.snap = true; say('Back to the last signal.', 3); }
const once = (k, t, f) => { if (G.t >= t && !G.ev[k]) { G.ev[k] = 1; f(); } };
function wake(dt) { // the wall opens its eye
  const o = ship0, t = G.t, e = beast.eyes[0], ew = beast.eyeWorld(1); document.body.classList.add('cine');
  const spot = t > 10.4 ? V3(C0.x + 4, CH.floor + 27, C0.z + 4) : ew.clone().add(V3(3.5, -4.2, 21)); o.p.lerp(spot, 1 - Math.exp(-1.1 * dt)); o.v.multiplyScalar(Math.exp(-2 * dt)); o.yaw = damp(o.yaw, PI, 1.4, dt); o.pitch = damp(o.pitch, .1, 1.5, dt); o.roll = damp(o.roll, 0, 2, dt); o.th = damp(o.th, 0, 2, dt); o.f.set(Math.sin(o.yaw) * Math.cos(o.pitch), Math.sin(o.pitch), Math.cos(o.yaw) * Math.cos(o.pitch));
  once('dn', 0, () => { Snd.down(); Snd.tension(0); }); G.lamps = t < 1.5 ? (h1(t * 14) > .45 ? .9 : .06) * (1 - t / 1.7) : t < 6.4 ? 0 : t < 7.1 ? (h1(t * 17) > .5 ? 1 : .1) : 1; G.glitch = t < 1.6 ? .7 : t > 6.3 && t < 7 ? .4 : 0;
  once('b1', 2.0, () => Snd.beat()); once('b2', 3.0, () => Snd.beat()); once('b3', 3.9, () => Snd.beat()); once('op', 3.4, () => { Snd.call(.35, 4.5, .62); G.shake = max(G.shake, .25); }); once('dust', 3.5, () => { for (let i = 0; i < 40; i++) puffs.emit(1, ew.clone().add(V3(RR(-8, 8), RR(-6, 7), RR(5, 7))), V3(RR(-1, 1), RR(-2.5, .3), RR(.5, 2.5)), RR(1.2, 3), RR(3, 6), .4, 1.4); });
  beast.open = ss(3.4, 6.0, t) * (.9 + .1 * Math.sin(t * 5) * ss(7, 5, t)); e.eu.uLit.value = ss(3.2, 5.2, t) * .85; e.eu.uPup.value = t < 6.5 ? .95 : mix(.95, .08, ss(6.5, 7.3, t)); once('lamp', 6.4, () => Snd.clunk());
  beast.blink = t > 9.1 && t < 9.6 ? Math.sin((t - 9.1) / .5 * PI) : 0; beast.gaze.copy(t > 8.3 && t < 12 ? camera.position : o.p); CU.uRock.value = 1 - ss(9.6, 12.6, t);
  once('wide', 10.4, () => { cam.cut = true; Snd.call(1, 6, 1); }); CU.uWave.value = t > 10.4 ? (t - 10.4) * 95 - 40 : -1e4; CU.uGlow.value = ss(11, 14.5, t); beast.jaw = ss(11.6, 13, t) * ss(17.5, 15.8, t) * .85; CU.uThroat.value = beast.jaw * 1.4; if (t > 11.2) G.shake = max(G.shake, .55 * ss(16, 12, t));
  once('shed', 10.6, () => { for (let i = 0; i < 160; i++) { const p = beast.spine((R() * 110) | 0).add(V3(RR(-9, 9), RR(4, 14), RR(-9, 9))); puffs.emit(1, p, V3(RR(-2, 2), RR(-3, 1), RR(-2, 2)), RR(3, 7), RR(4, 8), .5, 1.5); } });
  if (t > 13.4) beast.steer(V3(C0.x - 8 * Math.sin(t), CH.floor + 34, C0.z + 22), 13 * ss(13.4, 15.5, t), .5, dt); beast.update(dt);
  if (t > 16.4) { G.logs = max(G.logs, 1); beginChase(false); }
}
const h1 = x => { x = Math.sin(Math.floor(x) * 127.1) * 43758.5; return x - Math.floor(x); };
const LUNGE = [[5.2, 1.5], [10.2, 1.4], [14.6, 1.3], [18.6, 1.2], [22.2, 1.1], [25.6, 1.0]];
function beginChase(again) { // sprint up the shaft with it underneath
  G.state = 'chase'; G.t = 0; G.ev = {}; document.body.classList.remove('cine'); document.body.classList.add('chase'); G.lamps = 1; G.glitch = 0; cam.cut = true; G.chase = { gap: 40, x: 0, z: 0, i: 0, l: null }; ship0.p.set(C0.x, CH.y + 28, C0.z); ship0.v.set(0, 9, 0); ship0.yaw = PI; ship0.pitch = ship0.roll = 0; ship0.f.set(0, 0, -1); CU.uRock.value = 0; CU.uGlow.value = 1; CU.uWave.value = -1e4; beast.open = 1; beast.blink = 0; for (const e of beast.eyes) { e.eu.uLit.value = 1; e.eu.uPup.value = .1; }
  const p = []; const y0 = ship0.p.y - 40 - 62; for (let i = 0; i < 300; i += 2) { const a = max(0, i - 14) * .034; const r = min(38, max(0, i - 10) * .5); p.push(V3(C0.x + Math.sin(a) * r, max(CH.floor + 14, y0 - i * .75) + max(0, i - 40) * .06, C0.z + (1 - Math.cos(a)) * r * .6)); } beast.up.set(0, 0, -1); beast.setTrail(p); beast.dir.set(0, 1, 0); beast.update(0); say(inp.touch ? 'Ballast dropped. Drag to dodge.' : 'Ballast dropped. Dodge with the mouse or A, D, W, S.', 4); Snd.clunk(); Snd.call(.9, 4, 1.15); Snd.tension(2.4);
  for (let i = 0; i < 40; i++) puffs.emit(0, ship0.p, V3(RR(-4, 4), RR(-6, 1), RR(-4, 4)), RR(.15, .5), RR(1.5, 3), .9);
}
function chase(dt) {
  const o = ship0, c = controls(), q = G.chase, t = G.t; let x = c.x, y = c.y; const K = inp.keys; if (K.KeyW) y = -.9; if (K.KeyS) y = .9; if (K.KeyA) x = -.9; if (K.KeyD) x = .9;
  const vy = 8.7 + min(2.2, t * .08); o.v.x = damp(o.v.x, x * 19, 3.4, dt); o.v.z = damp(o.v.z, y * 19, 3.4, dt); o.v.y = damp(o.v.y, vy, 2, dt); o.roll = damp(o.roll, -x * .5, 4, dt); o.pitch = damp(o.pitch, y * .45, 4, dt); o.th = 1.5; o.f.set(0, Math.sin(o.pitch), -Math.cos(o.pitch)); move(dt);
  const rx = o.p.x - C0.x, rz = o.p.z - C0.z, r = Math.hypot(rx, rz), lim = 17.5; if (r > lim) { o.p.x = C0.x + rx / r * lim; o.p.z = C0.z + rz / r * lim; }
  let gap = 17 + 4 * Math.sin(t * .8) + 17 * ss(3.5, 0, t), jaw = .30 + .1 * Math.sin(t * 2.3), k = 1.3, tx = o.p.x - C0.x, tz = o.p.z - C0.z;
  if (!q.l && q.i < LUNGE.length && t > LUNGE[q.i][0]) { q.l = { t: 0, x: tx, z: tz, d: LUNGE[q.i][1] }; q.i++; Snd.call(.8, 1.5, 1.5); if (q.i === 1) say('Move. It is lunging.', 2.4); }
  if (q.l) { const l = q.l, d = l.d; l.t += dt; tx = l.x; tz = l.z; k = 7; const a = l.t / d; jaw = a < 1 ? mix(.3, 1.05, ss(0, .7, a)) : mix(1.05, .02, ss(1, 1.13, a)); gap = a < .62 ? mix(21, 27, ss(0, .6, a)) : a < 1.12 ? mix(27, -10, ss(.62, 1.0, a)) : mix(-10, 23, ss(1.12, 2.1, a)); q.warn = a < 1 ? a : 0;
    if (a >= 1 && !l.hit) { l.hit = 1; Snd.hit(.8); G.shake = max(G.shake, .7); const dx = o.p.x - l.x, dz = o.p.z - l.z, D = Math.hypot(dx, dz); for (let i = 0; i < 26; i++) puffs.emit(0, V3(C0.x + l.x + RR(-7, 7), o.p.y - 2, C0.z + l.z + RR(-7, 7)), V3(RR(-6, 6), RR(2, 9), RR(-6, 6)), RR(.2, .8), RR(1, 2.4), .9); if (Math.hypot(o.p.x - C0.x - l.x, o.p.z - C0.z - l.z) < 7.2) { const a2 = Math.atan2(o.p.z - C0.z - l.z, o.p.x - C0.x - l.x); hurt(34, V3(Math.cos(a2) * 22, 5, Math.sin(a2) * 22)); } }
    if (a > 2.1) q.l = null; }
  q.gap = damp(q.gap, gap, 9, dt); q.x = damp(q.x, clamp(tx, -11, 11), k, dt); q.z = damp(q.z, clamp(tz, -11, 11), k, dt); beast.jaw = damp(beast.jaw, jaw, 24, dt); CU.uThroat.value = .5 + beast.jaw * 1.5; CU.uGlow.value = .9 + .4 * Math.sin(t * 5);
  const np = V3(C0.x + q.x + Math.sin(t * 1.3) * 1.2, o.p.y - q.gap - 58, C0.z + q.z - 9 + Math.cos(t * 1.1) * 1.2), tilt = V3(clamp((tx - q.x) * .02, -.25, .25) + Math.sin(t * 1.1) * .05, 1, clamp((tz - q.z) * .02, -.25, .25) + .16).normalize(); if (np.y > beast.pos.y || q.l) beast.advance(np, tilt); beast.pos.copy(np); beast.dir.copy(tilt); beast.gaze.copy(o.p); beast.update(dt); G.shake = max(G.shake, .13);
  if (G.hull <= 0) die('It has you.');
  if (o.p.y > CH.top + 8 && G.state === 'chase') { G.state = 'finale'; G.t = 0; G.ev = {}; document.body.classList.remove('chase'); document.body.classList.add('cine'); Snd.tension(0); beast.jaw = .1; G.fin = { p: o.p.clone() }; }
}
const ARC = [[0, -70, 0], [4, -48, -6], [16, -27, -26], [44, -21, -44], [84, -22, -22], [90, -23, 32], [58, -22, 78], [6, -21, 92], [-46, -21, 72], [-72, -22, 26], [-62, -24, -28], [-26, -28, -40], [-4, -40, -14], [0, -75, 2], [2, -150, 0], [0, -240, 0]];
function finale(dt) { // it follows you out, circles once, and leaves
  const o = ship0, t = G.t; const A = V3(C0.x + 6, -27, C0.z + 44); o.v.set(0, 0, 0); o.p.lerp(A, (1 - Math.exp(-.55 * dt)) * ss(0, 2, t)); o.p.y += dt * 1.5 * ss(3, 0, t); o.roll = damp(o.roll, 0, 2, dt); o.pitch = damp(o.pitch, .05, 2, dt); o.yaw = PI + .5 * ss(4, 12, t) - .9 * ss(12, 20, t); o.f.set(Math.sin(o.yaw) * Math.cos(o.pitch), Math.sin(o.pitch), Math.cos(o.yaw) * Math.cos(o.pitch)); o.th = damp(o.th, .2, 1, dt);
  if (!G.arc) { G.arc = new THREE.CatmullRomCurve3(ARC.map(a => V3(C0.x + a[0], a[1], C0.z + a[2])), false, 'centripetal'); G.arcL = G.arc.getLength(); }
  const u = clamp((t - .6) * 24 / G.arcL, 0, .999), p = G.arc.getPointAt(u), d = G.arc.getTangentAt(u); if (t > .6) { const k = ss(.6, 2.2, t); p.lerp(beast.pos.clone().addScaledVector(d, 24 * dt), 1 - k); const upw = V3(0, 1, 0).addScaledVector(d, -d.y); if (upw.length() > .3) beast.up.lerp(upw.normalize(), min(1, dt * 1.2)).normalize(); beast.advance(p, d); } beast.jaw = damp(beast.jaw, .06, 1, dt); CU.uThroat.value = damp(CU.uThroat.value, 0, 1, dt); CU.uGlow.value = .65; beast.gaze.copy(o.p); for (const e of beast.eyes) e.eu.uPup.value = damp(e.eu.uPup.value, .3, 1, dt); beast.update(dt);
  once('c', 1.2, () => Snd.call(.8, 6, 1.1)); once('m', 3, () => Snd.end()); once('a', 7, () => say('It is not hunting.', 4.5)); once('b', 14, () => { say('It only wanted to see who was knocking.', 6); Snd.call(.45, 6, 1.5); }); if (t < 3) G.shake = max(G.shake, .4 * (1 - t / 3));
  if (t > 25.5 && G.state === 'finale') finish();
}
function finish() { G.state = 'end'; document.body.classList.remove('cine'); document.body.classList.add('ended'); document.body.classList.remove('playing'); const m = Math.floor(G.time / 60), s = String(Math.floor(G.time % 60)).padStart(2, '0'); $('sum').textContent = `I went down to 10,902 m and it opened its eye. Back at the surface in ${m}:${s} with ${G.logs} of 5 logs and ${Math.max(1, Math.round(G.hull))}% hull.`; $('share').textContent = 'Copy result'; $('again').focus({ preventScroll: true }); }

// --- camera -----------------------------------------------------------------
function cameraRig(dt) {
  const o = ship0, t = G.t, port = vw / vh < .8; let p = V3(), l = V3(), fov = 58, k = 4, up = UP;
  if (G.state === 'title') { const a = 2.45 + Math.sin(G.clock * .07) * .22, r = port ? 17 : 10.5; p.copy(o.p).add(V3(Math.sin(a) * r, -.4 + Math.sin(G.clock * .11) * .5, Math.cos(a) * r)); const side = V3(Math.cos(a), 0, -Math.sin(a)); l.copy(o.p).add(V3(0, port ? -4.4 : 1.1, 0)).addScaledVector(side, port ? 0 : -3.1); fov = 52; k = 3; }
  else if (G.state === 'play' || (G.state === 'dead' && G.back !== 'chase')) { const back = o.f.clone(); back.y *= .8; const r = port ? 16 : 13; p.copy(o.p).addScaledVector(back, -r - o.v.length() * .14).add(V3(0, 4.7, 0)); l.copy(o.p).addScaledVector(o.f, 16).add(V3(0, 2.6, 0)); fov = 62 + min(12, max(0, o.v.length() - 9) * 1.3); k = 5; let q = .25; for (; q < 1; q += .125) if (W.field(mix(o.p.x, p.x, q + .125), mix(o.p.y, p.y, q + .125), mix(o.p.z, p.z, q + .125)) < 1.2) break; cam.q = cam.snap ? q : damp(cam.q ?? 1, q, q < (cam.q ?? 1) ? 9 : 2, dt); p.lerpVectors(o.p.clone().add(V3(0, 1.2, 0)), p, max(cam.q, .3)); }
  else if (G.state === 'wake') { const ew = beast.eyeWorld(1); if (t < 10.4) { const z = mix(37, 30, ss(2, 10, t)); p.copy(ew).add(V3(mix(9, 6.5, ss(2, 10, t)), mix(-3, -4.2, ss(2, 9, t)), z)); l.copy(ew).add(V3(1.2, -1.2, 0)); fov = port ? 76 : 42; k = t < 2.5 ? 1.8 : 3; } else { const a = .75 - (t - 10.4) * .05; p.set(C0.x + Math.sin(a) * 37, CH.floor + 38 - (t - 10.4) * .5, C0.z + Math.cos(a) * 37); l.set(C0.x - 6, CH.floor + 24, C0.z - 26); fov = port ? 88 : 72; k = 6; } }
  else if (G.state === 'chase' || G.state === 'dead') { const sw = Math.sin(t * .35) * .5; p.set(mix(o.p.x, C0.x, .45) + Math.sin(sw) * 6, o.p.y + 10, C0.z + 21); l.set(mix(o.p.x, C0.x, .4), o.p.y - 17, mix(o.p.z, C0.z, .5) - 2); fov = port ? 80 : 68; k = 9; const r = Math.hypot(p.x - C0.x, p.z - C0.z); if (r > 25) { p.x = C0.x + (p.x - C0.x) / r * 25; p.z = C0.z + (p.z - C0.z) / r * 25; } }
  else { const a = mix(.35, -1.15, ss(1, 26, t)), r = mix(17, port ? 28 : 23, ss(1, 9, t)); p.copy(o.p).add(V3(Math.sin(a) * r, mix(-1.5, -4.2, ss(1, 6, t)), Math.cos(a) * r)); const h = beast.pos.clone().addScaledVector(beast.dir, 26); if (t > 21) h.lerp(V3(C0.x, -50, C0.z), ss(21, 25, t)); l.copy(o.p).lerp(h, .22 + .08 * Math.sin(t * .2)); fov = port ? 80 : 70; k = 2.2; const g = W.groundAt(p.x, p.z, -20); if (g > -60) p.y = max(p.y, g + 2.2); if (G.state === 'end') { l.copy(o.p).add(V3(0, port ? -5 : 1.5, 0)); if (!port) l.add(V3(-Math.cos(a) * 7, 0, Math.sin(a) * 7)); fov = 58; } }
  if (cam.cut || cam.snap) { cam.p.copy(p); cam.l.copy(l); cam.up.copy(up); cam.fov = fov; if (cam.cut) pipe.volU.uMix.value = 0; cam.cut = cam.snap = false; G.cutF = 1; }
  const a = 1 - Math.exp(-k * dt); cam.p.lerp(p, a); cam.l.lerp(l, 1 - Math.exp(-k * 1.4 * dt)); cam.fov = damp(cam.fov, fov, 3, dt); cam.up.lerp(up, a).normalize(); const sh = G.shake * G.shake * (calmMotion ? .15 : 1), q = G.clock * 23; camera.position.copy(cam.p).add(V3(Math.sin(q * 1.1), Math.sin(q * 1.37 + 1), Math.sin(q * .93 + 2)).multiplyScalar(sh * .55)); if (camera.position.y > -.8) camera.position.y = -.8;
  camera.up.copy(cam.up); camera.lookAt(cam.l.x + Math.sin(q * .8) * sh * .7, cam.l.y + Math.sin(q * 1.21) * sh * .7, cam.l.z); camera.rotateZ((G.state === 'play' ? -ship0.roll * .16 : 0) + Math.sin(q) * sh * .02); camera.fov = cam.fov * (vw / vh < .8 && G.state === 'play' ? 1.14 : 1); camera.updateProjectionMatrix();
}

// --- lights ------------------------------------------------------------------
const pool = []; function lights(dt) {
  const o = ship0, m = sub.matrixWorld, [a, b] = sub.userData.lamps; U.uL0.value.copy(a).applyMatrix4(m); U.uL1.value.copy(b).applyMatrix4(m); const r = V3(1, 0, 0).transformDirection(m); let f = o.f.clone(); f.y -= .06;
  if (G.state === 'chase' || (G.state === 'dead' && G.back === 'chase')) { f.copy(beast.pos).addScaledVector(beast.dir, 40).sub(o.p).normalize(); U.uL0.value.copy(o.p).addScaledVector(r, -1.05).add(V3(0, -1.9, 0)); U.uL1.value.copy(o.p).addScaledVector(r, 1.05).add(V3(0, -1.9, 0)); } else if (G.state === 'wake' && G.t > 1.5) f = beast.eyeWorld(1).sub(o.p).normalize(); else if (G.state === 'play') f.addScaledVector(r, clamp(o.yr * .16, -.25, .25)).normalize();
  if (!cam.ld) cam.ld = f.clone(); cam.ld.lerp(f, 1 - Math.exp(-9 * dt)).normalize(); f = cam.ld; U.uLD0.value.copy(f).addScaledVector(r, .055).normalize(); U.uLD1.value.copy(f).addScaledVector(r, -.055).normalize(); G.flick = damp(G.flick, G.hull < 35 && h1(G.clock * 11) > .8 ? .5 : 0, 20, dt); const near = G.state === 'wake' && G.t > 1.6 ? .13 : G.state === 'chase' ? .6 : mix(.16, 1, ss(4, 50, G.bd ?? 40)), on = G.lamps * (1 - G.flick) * near; U.uLI.value = on; M.lens.uniforms.uOn.value = on / near;
  pool.length = 0; const add = (p, c, rad, w = 1) => { const d = p.distanceTo(camera.position); if (d < rad + 130) pool.push({ p, c, r: rad, k: (c.x + c.y + c.z) * w / (d * d + 60) }); };
  add(V3(0, .5, 1.2).applyMatrix4(m), V3(1, .72, .42).multiplyScalar(1.5), 4.5, 1e4);
  add(V3(1.5, 4.2, -5.5).applyMatrix4(m), V3(1, .93, .82).multiplyScalar(G.state === 'chase' ? 210 : 60), 11.5, 1e4); // work light, so the hull stays readable
  let td = 3; for (let i = 0; i < 26 && td < 60; i++) { const q = W.field(o.p.x + f.x * td, o.p.y + f.y * td, o.p.z + f.z * td); if (q < .6) break; td += max(q * .8, .7); } G.bd = damp(G.bd ?? 20, td, 8, dt); if (G.bd < 58) add(o.p.clone().addScaledVector(f, G.bd - 2.5), V3(.95, .85, .70).multiplyScalar(on * 26 / (1 + G.bd * G.bd * .004)), 34.5, 1e3);
  for (const l of LIGHTS) add(l.p, l.f ? l.c.clone().multiplyScalar(.8 + .2 * Math.sin(G.clock * 2.3 + l.p.x)) : l.c, l.r);
  for (const q of beacons) if (q.visible) { const bl = .25 + 1.6 * Math.pow(max(0, Math.sin(G.clock * 2.6 + q.userData.base.z)), 6); add(q.position.clone().add(V3(0, 1.3, 0)), V3(1, .22, .06).multiplyScalar(52 * bl), 30, 2); }
  if (beast.g.visible) { const gl = CU.uGlow.value * (1 - CU.uRock.value) + 0; for (const e of beast.eyes) if (e.eu.uLit.value > .05 && beast.open > .1) add(beast.eyeWorld(e.s).addScaledVector(V3(e.s, 0, 0).applyQuaternion(beast.head.quaternion), 5), V3(1, .52, .10).multiplyScalar(26 * e.eu.uLit.value * beast.open), 32); if (gl > .05 || (CU.uWave.value > 0 && CU.uWave.value < 330)) { const wv = clamp(CU.uWave.value / BODY * NSP, 0, NSP - 1) | 0; if (CU.uWave.value < 330) { const wp = beast.spine(wv).lerp(V3(C0.x, CH.floor + 30, C0.z), .32); add(wp, V3(.12, .75, 1).multiplyScalar(420 * mix(.03, 1, ss(14, 52, wp.distanceTo(camera.position)))), 70, 4); } for (const i of [4, 14, 26, 40, 56]) add(beast.spine(i).add(V3(0, 0, 0)).addScaledVector(beast.up, i % 4 ? 17 : -17), V3(.08, .55, .85).multiplyScalar(130 * gl), 46); }
    if (CU.uThroat.value > .1) add(beast.head.localToWorld(V3(0, -4, 20)), V3(1, .20, .05).multiplyScalar(95 * CU.uThroat.value), 30, 3); }
  pool.sort((x, y) => y.k - x.k); for (let i = 0; i < MAX_PL; i++) { const l = pool[i]; if (l) { U.uPL.value[i].set(l.p.x, l.p.y, l.p.z, l.r); U.uPC.value[i].copy(l.c); } else U.uPL.value[i].set(0, -9999, 0, 0); }
}

// --- frame ---------------------------------------------------------------------
let smokeT = 0, bubT = 0, creakT = 20, depMax = 0;
function step(dt) {
  G.clock += dt; G.t += dt; U.uTime.value = G.clock; if (!['title', 'end', 'load'].includes(G.state)) G.time += dt; const o = ship0;
  G.near -= dt; G.ping += dt; G.shake = max(0, G.shake - dt * .9); G.hurt = max(0, G.hurt - dt * .8);
  if (G.state === 'title') { o.p.y = -17 + Math.sin(G.clock * .6) * .25; o.roll = Math.sin(G.clock * .5) * .03; o.pitch = Math.sin(G.clock * .4) * .025; o.th = .15; }
  else if (G.state === 'play') { pilot(dt); beats(dt); } else if (G.state === 'wake') wake(dt); else if (G.state === 'chase') chase(dt); else if (G.state === 'finale' || G.state === 'end') finale(dt); else if (G.state === 'dead') { o.v.multiplyScalar(Math.exp(-dt)); o.p.y -= dt * 1.5; if (G.t > 2.2) { revive(); } }
  if (G.pr >= 0) { G.pr += dt * 46; U.uPing.value.w = G.pr; U.uPingK.value = ss(230, 60, G.pr); if (G.pr > 230) { G.pr = -1; U.uPing.value.w = -1; } }
  if (sayT > 0) { sayT -= dt; if (sayT <= 0) { $('say').className = ''; if (sayQ.length) say(...sayQ.shift(), false); } }
  // sub pose
  sub.position.copy(o.p); sub.position.y += Math.sin(G.clock * 1.1) * .08; sub.rotation.set(-o.pitch, o.yaw, o.roll, 'YXZ'); sub.updateMatrixWorld(); for (const [i, p] of sub.userData.props.entries()) p.rotation.z += (i ? -1 : 1) * (o.th * 24 + 1.2) * dt;
  bubT -= dt * (abs(o.th) * 1.6 + .2) * (G.state === 'chase' ? 5 : 1); while (bubT < 0) { bubT += .09; const s = R() < .5 ? -1 : 1, p = V3(s * 1.72 + RR(-.3, .3), .28 + RR(-.3, .3), -2.6).applyMatrix4(sub.matrixWorld); puffs.emit(0, p, o.f.clone().multiplyScalar(-2.5 * o.th - 1).add(V3(RR(-.5, .5), RR(0, .6), RR(-.5, .5))).addScaledVector(o.v, .4), RR(.03, .13), RR(1, 2.6), .7); }
  if (abs(-o.p.z - 640) < 170) { smokeT -= dt; if (smokeT < 0) { smokeT = Q.hi ? .055 : .1; const v = VENTS[R() * VENTS.length | 0]; puffs.emit(2, v.p, V3(RR(-.6, .6), RR(4, 7) * v.k, RR(-.6, .6)), RR(1.4, 2.2) * v.k, RR(4, 7), .62, 5); } }
  creakT -= dt; if (creakT < 0 && G.state === 'play') { creakT = RR(14, 30); if (o.p.y < -140) Snd.creak(); }
  puffs.step(dt); for (const b of beacons) { b.position.y = b.userData.base.y + Math.sin(G.clock * .9 + b.userData.base.x) * .35; b.rotation.y += dt * .4; }
  const s = -o.p.z; for (const j of JELLY) j.m.visible = abs(j.s - s) < j.w; ship.visible = abs(s - 268) < 190; whale.visible = abs(s - 440) < 190; beast.g.visible = G.glimpse === 1 || s > 830 || G.state !== 'play'; if (G.state === 'title') beast.g.visible = false; M.sea.position.set(o.p.x, 0, o.p.z); M.sea.visible = o.p.y > -170;
  if (G.state === 'play') Snd.engine(o.th, o.v.length()); else Snd.engine(G.state === 'chase' ? 1.5 : 0, G.state === 'chase' ? 12 : 0);
  cameraRig(dt); M.sky.position.copy(camera.position); lights(dt); const dy = G.state === 'wake' ? 10902 : metres(o.p.y); shown = damp(shown, dy, 5, dt); G.fade = damp(G.fade, G.fadeTo, 3.2, dt); const u = pipe.outU; u.uFade.value = G.fade; u.uHurt.value = G.hurt; u.uGl.value = calmMotion ? 0 : G.glitch; u.uExp.value = mix(1.0, 1.8, ss(-60, -160, o.p.y)); hud();
}
let last = 0, acc = [], hold = 0, manual = /[#&]manual/.test(location.hash);
function frame(now) {
  if (!manual) requestAnimationFrame(frame); if (!ready || G.paused) { last = now; return; } const raw = last ? now - last : 16; last = now; step(clamp(raw / 1000, .001, .05)); renderer.info.reset(); pipe.render(G.cutF); G.cutF = 0;
  // keep it smooth: drop or raise internal resolution to match the machine
  if (raw < 250) acc.push(raw); if (acc.length >= 45) { acc.sort((a, b) => a - b); const m = acc[acc.length * .6 | 0]; acc = []; hold--; if (hold <= 0) { const p = scale; if (m > 21) scale = max(.45, scale * clamp(17 / m, .7, .92)); else if (m < 12.5 && scale < 1) scale = min(1, scale * 1.08); if (abs(p - scale) > .02) { resize(); hold = scale > p ? 6 : 1; } } G.ms = m; $('fps').textContent = `${Math.round(1000 / m)} fps, ${m.toFixed(1)} ms, ${renderer.domElement.width}x${renderer.domElement.height}`; }
}
bind(); load().catch(e => { console.error(e); $('err').hidden = false; $('err').textContent = 'This game needs WebGL 2, which this browser did not provide. Try Chrome, Edge, Firefox or Safari on a newer device.'; });
if (manual) window.__dd = { THREE, G, ship0, cam, inp, U, CU, step, get beast() { return beast; }, get pipe() { return pipe; }, W, start, beginChase, get camera() { return camera; }, get renderer() { return renderer; }, beacons, get scene() { return scene; }, frame, ping, resize };
