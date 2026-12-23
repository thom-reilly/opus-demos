import * as THREE from 'three';
import { loadAll } from './load.js';
import { makeShared, build } from './build.js';
import { World, groundZ, limbAxis, landAxis } from './world.js';
import { Squirrel } from './squirrel.js';
import { Jay } from './jay.js';
import { Human } from './human.js';
import { Paws } from './paws.js';
import { Wings } from './wings.js';
import { Post } from './post.js';
import { Sound } from './sound.js';
import { Guide } from './guide.js';
import { Pick } from './pick.js';
import { Score } from './score.js';
import { BAR, BITES, RIM, things } from './things.js';

const $ = (id) => document.getElementById(id), rad = Math.PI / 180;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const sun = (az, el) => new THREE.Vector3(Math.cos(el * rad) * Math.cos(az * rad), Math.cos(el * rad) * Math.sin(az * rad), Math.sin(el * rad));

// Light for each time of day. Sun, haze and sky start from the film's own values.
const MODES = {
  day: { name: 'Day', sun: sun(35, 27), sunCol: [4.6, 3.75, 2.7], sky: [.225, .275, .31], ground: [.085, .060, .028], beta: .0075, haze: [.150, .195, .235], warm: [1, .87, .68], shaft: 1.25, top: [.55, 1.05, 2.1], hor: [2.0, 2.3, 2.5], cloud: [3.4, 3.4, 3.4], cloudy: .75, exposure: 1.18, bloom: .10, sat: 1.12, tint: [1, 1, 1], night: 0 },
  fog: { name: 'Fog', sun: sun(35, 11), sunCol: [4.4, 2.5, 1.3], sky: [.24, .25, .31], ground: [.085, .06, .04], beta: .046, haze: [.33, .32, .375], warm: [1, .58, .28], shaft: 3.4, top: [.55, .60, .80], hor: [1.0, .85, .72], cloud: [1.1, .95, .85], cloudy: .5, exposure: 1.12, bloom: .17, sat: 1.10, tint: [1, 1, 1], night: 0 },
  night: { name: 'Moonlight', sun: sun(48, 34), sunCol: [.55, .74, 1.10], sky: [.026, .042, .078], ground: [.010, .012, .017], beta: .016, haze: [.026, .042, .078], warm: [.42, .62, 1], shaft: 1.0, top: [.010, .020, .055], hor: [.05, .085, .16], cloud: [.10, .14, .22], cloudy: .5, exposure: 1.9, bloom: .16, sat: .82, tint: [1, 1, 1], night: 1 },
};
const ORDER = ['day', 'fog', 'night'];

// Who you are. The forest, the light and the points are shared; the way they move and what they look for are not.
const WHO = {
  squirrel: { fov: 74, near: .006, reach: .16, tall: 99, climb: 1.7, side: .50, idle: -.03, map: 22, stray: 13, name: 'squirrel', title: 'Don’t look down', go: 'Wake up',
    lede: 'You live in the hollow of an oak, six and a half metres up. Eleven acorns lie out in the forest. Fetch them, stay high, and leap from tree to tree for points. A long fall ends the run.',
    keys: [['W A S D', 'run'], ['Shift', 'sprint'], ['Space', 'leap'], ['Mouse', 'look']], more: [['W at a trunk', 'climb it']], finger: 'Left thumb runs. Right thumb looks. Tap to leap.', act: 'Leap', hello: 'The marker at the top points to the nearest acorn. Climb down to the low ones: a long fall ends the run.' },
  jay: { fov: 76, near: .012, reach: .36, tall: 99, climb: 1, side: .34, idle: -.05, map: 34, stray: 14, name: 'bird', title: 'Free lunch', go: 'Take wing',
    lede: 'You are a bird, and somebody has hung eleven feeders among the trees. Fly where you look, land on each one and empty it. The higher it hangs, the more it is worth.',
    keys: [['Mouse', 'steer'], ['W', 'fly on'], ['Shift', 'faster'], ['Space', 'climb'], ['S', 'slow down']], more: [['Let go of W', 'land on a branch'], ['Fly at a feeder', 'land and eat']], finger: 'Left thumb flies. Right thumb steers. Hold the button to climb.', act: 'Climb', hello: 'Space to take off, W to fly on. The marker points to the nearest feeder: fly up to it and you will land.' },
  human: { fov: 60, near: .04, reach: .85, tall: 99, climb: 1, side: .30, idle: .13, map: 34, stray: 14, name: 'human', title: 'Finders keepers', go: 'Walk in',
    lede: 'You are out for a walk, and the forest has shrunk around you. Eleven brown mushrooms have come up through the leaves. Leave the red ones alone, and mind what else is lying about.',
    keys: [['W A S D', 'walk'], ['Shift', 'jog'], ['Space', 'jump'], ['Mouse', 'look']], more: [['Walk up to it', 'pick a mushroom']], finger: 'Left thumb walks. Right thumb looks. Tap to jump.', act: 'Jump', hello: 'Walk up to a mushroom to pick it. The marker at the top shows the way.' },
};
const CAST = Object.keys(WHO), DEADLY = 6;                                  // metres a squirrel can fall and get up again

async function boot(saved) {
  const canvas = $('view'), bar = $('bar'), note = $('loadnote');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(0x000000, 1); renderer.info.autoReset = false;
  const assets = await loadAll((p) => { bar.style.transform = `scaleX(${p})`; note.textContent = `Loading the forest, ${Math.round(p * 100)}%`; });
  note.textContent = 'Growing the trees'; await new Promise((r) => setTimeout(r, 30));

  THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
  const { data: D, img, steps } = assets, U = makeShared(), B = build(D, img, U), world = new World(D, B), animals = { squirrel: new Squirrel(world, calm), jay: new Jay(world, calm), human: new Human(world, calm) }, paws = new Paws(D, U, B.scene, world, calm), wings = new Wings(U, B.scene), post = new Post(renderer, U), sound = new Sound(steps);
  const camera = new THREE.PerspectiveCamera(74, 1, .006, 420); let who = WHO[saved.who] ? saved.who : 'squirrel', player = animals[who], me = WHO[who];

  // --- shadow maps
  const depthTarget = (n) => { const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const t = new THREE.WebGLRenderTarget(n, n, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); return t; };
  const mapSize = window.__mapSize || (touch ? 2048 : 4096), canT = depthTarget(mapSize), nearT = depthTarget(2048), canCam = new THREE.OrthographicCamera(-22, 22, 22, -22, .1, 100), nearCam = new THREE.OrthographicCamera(-2.6, 2.6, 2.6, -2.6, .1, 14);
  U.uCan.value = canT.depthTexture; U.uNear.value = nearT.depthTexture; const nearAt = new THREE.Vector3(1e9, 0, 0), tmp = new THREE.Vector3();
  const aim = (cam, at, dist, M) => { cam.up.set(0, 0, 1); cam.position.copy(at).addScaledVector(U.uSun.value, dist); cam.lookAt(at); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); };
  // the big shadow map covers what is around you: finer for the squirrel, wider for the others, redrawn when you have strayed from its middle
  const canAt = new THREE.Vector3(3.4, 0, 4);
  function drawCanopy(at) {
    if (at) { canAt.set(at.x, at.y, 4); } const half = me.map, S = U.uSun.value, step = half * 2 / mapSize; canCam.left = canCam.bottom = -half; canCam.right = canCam.top = half; U.uCanSpan.value = half * 2;
    const x = new THREE.Vector3(0, 0, 1).cross(S).normalize(), y = new THREE.Vector3().crossVectors(S, x), a = canAt.dot(x), b = canAt.dot(y); tmp.copy(canAt).addScaledVector(x, Math.round(a / step) * step - a).addScaledVector(y, Math.round(b / step) * step - b); aim(canCam, tmp, 45, U.uCanM.value); U.uLod.value = 9; B.selectForShadow(canCam, 9); renderer.setRenderTarget(canT); renderer.clear(); renderer.render(B.canopy, canCam); U.uLod.value = 0; nearAt.x = 1e9; }
  function drawNear() { nearAt.copy(U.uEye.value); const w = who === 'human' ? 6 : 2.6; U.uNearSpan.value = w * 2; nearCam.left = nearCam.bottom = -w; nearCam.right = nearCam.top = w; B.sortFerns(); aim(nearCam, nearAt, 7, U.uNearM.value); renderer.setRenderTarget(nearT); renderer.clear(); renderer.render(B.near, nearCam); }

  // --- time of day
  let mode = MODES[saved.mode] ? saved.mode : 'day', fade = 0, fadeTo = 1, pending = null;
  const buttons = Object.fromEntries(ORDER.map((m) => [m, $('mode-' + m)]));
  function apply(m) {
    mode = m; const k = MODES[m], set = (u, a) => u.value.setRGB(...a); U.uSun.value.copy(k.sun).normalize(); set(U.uSunCol, k.sunCol); set(U.uSky, k.sky); set(U.uGroundCol, k.ground); set(U.uHaze, k.haze); U.uBeta.value = k.beta; U.uNight.value = k.night; set(B.skyU.uTop, k.top); set(B.skyU.uHor, k.hor); set(B.skyU.uCloud, k.cloud); B.skyU.uCloudy.value = k.cloudy;
    const F = post.final.uniforms; set(post.shaft.uniforms.uWarm, k.warm); post.shaft.uniforms.uShaft.value = k.shaft; F.uBloom.value = k.bloom; F.uSat.value = k.sat; set(F.uTint, k.tint); drawCanopy(); sound.setMode(m);
    for (const b of ORDER) buttons[b].setAttribute('aria-pressed', String(b === m)); document.documentElement.dataset.mode = m;
  }
  const choose = (m) => { if (m === mode || pending === m) return; pending = m; fadeTo = 0; for (const b of ORDER) buttons[b].setAttribute('aria-pressed', String(b === m)); };
  for (const m of ORDER) buttons[m].addEventListener('click', () => { choose(m); if (playing && !touch) grab(); });

  // --- eleven things to find for each of the three, and one banknote
  const kits = things(D, U, B, world, saved.note?.n || 0), bill = kits.bill; world.tables = kits.jay.house.map((h) => ({ ...h, bar: BAR, rail: RIM + .0025 })); bill.got = !!saved.note?.got; const old = saved.sets || { squirrel: saved.found }, sets = {}; for (const k of CAST) sets[k] = new Set(Array.isArray(old[k]) ? old[k].filter((i) => i >= 0 && i < kits[k].spots.length) : []);
  let kit = kits[who], spots = kit.spots, found = sets[who]; const glints = new Float32Array(11 * 3).fill(-99);
  const glintGeo = new THREE.BufferGeometry(); glintGeo.setAttribute('position', new THREE.BufferAttribute(glints, 3)); const glint = new THREE.Points(glintGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uFar: { value: 16 }, uTime: U.uTime, uEye: U.uEye, uScale: B.motes.material.uniforms.uScale, uNight: U.uNight }, vertexShader: `uniform float uTime, uScale, uFar; uniform vec3 uEye; varying float vA; void main(){ vec4 v = viewMatrix*vec4(position, 1.); gl_Position = projectionMatrix*v; float d = distance(position, uEye); vA = (.55 + .45*sin(uTime*2.4 + position.x*9.))*smoothstep(uFar, uFar*.56, d)*smoothstep(.15, .6, d); gl_PointSize = clamp(uScale*.075/-v.z, 10., 60.); }`, fragmentShader: `varying float vA; uniform float uNight; void main(){ vec2 q = abs(gl_PointCoord - .5)*2.; float s = exp(-length(q)*6.) + .6*exp(-q.x*26.)*exp(-q.y*3.) + .6*exp(-q.y*26.)*exp(-q.x*3.); s *= smoothstep(1., .55, max(q.x, q.y)); gl_FragColor = vec4(vec3(2.4, 1.7, .8)*s*vA*mix(1., .3, uNight), 1.); }` })); glint.frustumCulled = false; B.scene.add(glint);
  // put everything where it belongs: what has been found is gone, what this creature still looks for glints
  function layOut() {
    kit = kits[who]; spots = kit.spots; found = sets[who]; world.extra = who === 'jay' ? kits.jay.segs : null; for (const k of CAST) kits[k].lay(sets[k], pick.busy && pick.who === k && pick.what !== 'bill' ? pick.i : -1); if (!(pick.busy && pick.what === 'bill')) bill.lay();
    spots.forEach((p, i) => { glints.set(found.has(i) ? [0, 0, -99] : [p[0], p[1], p[2] + (who === 'human' ? .06 : .012)], i * 3); }); glintGeo.attributes.position.needsUpdate = true; glint.material.uniforms.uFar.value = who === 'jay' ? 30 : 16; $('what').textContent = kit.label; $('count').textContent = `${found.size} of ${spots.length}${who === 'human' && bill.got ? ', and $100' : ''}`; nearAt.x = 1e9;
  }
  const pick = new Pick(U, B.scene), guide = new Guide($('guide')), score = new Score({ score: $('score'), high: $('high'), pops: $('pops') }, world, saved.points); layOut();

  // --- input
  const input = { x: 0, y: 0, run: false, jump: false, up: false }, keys = new Set(); let playing = false, locked = false, dragging = false, said = '';
  const say = (t, ms = 5200) => { if (said === t) return; said = t; const h = $('hint'); h.textContent = t; h.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => { h.classList.remove('on'); said = ''; }, ms); };
  const grab = () => { if (touch || locked) return; try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => { }); } catch { /* dragging still turns the head */ } };
  const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  const read = () => { input.x = 0; input.y = 0; for (const k of keys) if (MOVE[k]) { input.x += MOVE[k][0]; input.y += MOVE[k][1]; } input.run = keys.has('ShiftLeft') || keys.has('ShiftRight'); };
  addEventListener('keydown', (e) => { if (dead) { if (dead.t > 1.4 && swap !== opening) { if (e.code === 'KeyR') startOver(); else if (/^(Space|Enter)$/.test(e.code) && document.activeElement !== $('fresh')) { e.preventDefault(); again(); } } return; } if (!playing || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Space') { if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); if (!e.repeat) input.jump = true; input.up = true; e.preventDefault(); } if (MOVE[e.code] || e.code.startsWith('Shift')) { keys.add(e.code); read(); if (e.code.startsWith('Arrow')) e.preventDefault(); } if (/^Digit[123]$/.test(e.code)) choose(ORDER[+e.code[5] - 1]); if (/^Digit[456]$/.test(e.code)) become(CAST[+e.code[5] - 4]); if (e.code === 'KeyC' && !e.repeat) help(); if (e.code === 'Escape' && helping) help(false); if (e.code === 'KeyM') mute(); if (e.code === 'KeyF') { const el = $speed; el.hidden = !el.hidden; } if (e.code === 'KeyH') { score.lost(); player.home(); nearAt.x = 1e9; } if (e.code === 'KeyR') { if (performance.now() - sure < 4000 || found.size === spots.length) { sure = -1e9; startOver(); } else { sure = performance.now(); say('Press R again to start over from the title screen.', 4000); } } }); let sure = -1e9;
  addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'Space') input.up = false; read(); }); addEventListener('blur', () => { keys.clear(); input.up = false; read(); });
  document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; document.documentElement.classList.toggle('locked', locked); if (!locked) { keys.clear(); input.up = false; read(); } });
  const turn = (dx, dy, k) => player.look(Math.max(-90, Math.min(90, dx)) * k, Math.max(-90, Math.min(90, dy)) * k);
  document.addEventListener('mousemove', (e) => { if (playing && (locked || dragging)) turn(e.movementX, e.movementY, locked ? .0021 : .0042); });
  canvas.addEventListener('mousedown', () => { if (playing) { dragging = true; grab(); } }); addEventListener('mouseup', () => { dragging = false; });
  const fingers = new Map(), stick = $('stick'), knob = $('knob');
  canvas.addEventListener('touchstart', (e) => { if (!playing) return; e.preventDefault(); for (const t of e.changedTouches) { const left = t.clientX < innerWidth * .45 && ![...fingers.values()].some((f) => f.left); fingers.set(t.identifier, { left, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, at: performance.now(), far: 0 }); if (left) { stick.style.left = t.clientX + 'px'; stick.style.top = t.clientY + 'px'; stick.classList.add('on'); knob.style.transform = ''; } } }, { passive: false });
  canvas.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) { const f = fingers.get(t.identifier); if (!f) continue; if (f.left) { let x = (t.clientX - f.x0) / 52, y = (t.clientY - f.y0) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.x = x; input.y = -y; input.run = l > 1.15; knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`; } else { f.far += Math.abs(t.clientX - f.x) + Math.abs(t.clientY - f.y); turn(t.clientX - f.x, t.clientY - f.y, .0062); } f.x = t.clientX; f.y = t.clientY; } }, { passive: false });
  const lift = (e) => { for (const t of e.changedTouches) { const f = fingers.get(t.identifier); fingers.delete(t.identifier); if (!f) continue; if (f.left) { input.x = input.y = 0; input.run = false; stick.classList.remove('on'); } else if (performance.now() - f.at < 260 && f.far < 14) input.jump = true; } }; canvas.addEventListener('touchend', lift); canvas.addEventListener('touchcancel', lift);
  // the list of controls: stays beside the game, so that you can try them while you read
  let helping = false; const help = (on = !helping) => { helping = on; $('help').classList.toggle('on', on); $('controls').setAttribute('aria-expanded', String(on)); };
  $('controls').addEventListener('click', () => { help(); if (playing && !touch) grab(); }); $('helpclose').addEventListener('click', () => { help(false); if (playing && !touch) grab(); });
  const mute = () => { const on = sound.toggle(); $('sound').setAttribute('aria-pressed', String(on)); $('sound').textContent = on ? 'Sound on' : 'Sound off'; }; $('sound').addEventListener('click', mute);

  // --- frame
  const $speed = document.getElementById('speed');
  let quality = touch ? .7 : 1, slowFor = 0, fastFor = 0, avg = 16; const maxRatio = Math.min(devicePixelRatio || 1, 1.5);
  let lens = 74; const resize = () => { const w = innerWidth, h = innerHeight, r = maxRatio * quality; renderer.setPixelRatio(1); renderer.setSize(Math.round(w * r), Math.round(h * r), false); camera.aspect = w / h; lens = w / h < 1 ? me.fov + 14 : me.fov; camera.fov = lens; camera.near = me.near; camera.updateProjectionMatrix(); post.size(w * r, h * r); const s = h * r / (2 * Math.tan(camera.fov * rad / 2)); B.motes.material.uniforms.uScale.value = s; paws.px.value = .42 / s; };
  if (touch) U.uQuality.value = .6;                                         // phones start with fewer leaves and fewer pixels; the pixels climb if the phone keeps up
  addEventListener('resize', resize); resize();
  let last = performance.now(), T = 0, idle = 0, expo = 1, morph = null, swap = null, told = false, dead = null; const stopped = { x: 0, y: 0, run: false, jump: false }, F0 = new THREE.Vector3(), tip = new THREE.Quaternion();
  // --- the end of a run, and a fresh one: acorns back where they lay, points at nothing, the best score kept
  function die(fall) {
    dead = { t: 0, side: Math.random() < .5 ? -1 : 1 }; help(false); pick.stop(); layOut(); paws.grip = null; $('hint').classList.remove('on'); sound.play('land', 1, .7); const record = score.total > 0 && score.total >= score.best; $('fell').textContent = `You fell ${fall.toFixed(1)} metres`; $('tally').textContent = `${Math.round(score.total).toLocaleString('en-US')} points, ${found.size} of ${spots.length} ${kit.label.toLowerCase()}. ` + (record ? 'That is your best run.' : `Your best is ${Math.round(score.best).toLocaleString('en-US')}.`); document.exitPointerLock?.();
    setTimeout(() => { if (!dead) return; $('over').classList.add('on'); setTimeout(() => { if (dead) $('retry').focus({ preventScroll: true }); }, 80); }, calm ? 200 : 1100);   // a card that is still invisible cannot take the focus
  }
  function wipe() { pick.stop(); dead = null; $('over').classList.remove('on'); $('again').hidden = true; for (const k of CAST) sets[k].clear(); if (bill.got) { bill.got = false; bill.n++; } score.again(); keys.clear(); read(); input.jump = input.up = false; }
  function again() { wipe(); layOut(); player.home(); paws.fresh(); fade = 0; fadeTo = 1; nearAt.x = 1e9; drawCanopy(player.c); keep(); grab(); canvas.focus({ preventScroll: true }); }
  // starting over goes all the way back: through black to the title screen, the squirrel and daylight, as if the page had just opened
  function opening() {
    wipe(); playing = false; document.documentElement.classList.remove('playing', 'risky'); clearTimeout(say.t); said = ''; $('hint').classList.remove('on'); morph = null; pending = null; idle = 0;
    who = CAST[0]; me = WHO[who]; player = animals[who]; stage(); paws.fresh(); dress(); resize(); apply('day'); drawCanopy(player.c); keep(); setTimeout(() => { if (!playing) $('enter').focus({ preventScroll: true }); }, 80);   // the title is still invisible in this instant, and an invisible button cannot take the focus
  }
  function startOver() { if (swap === opening || !playing) return; help(false); document.exitPointerLock?.(); keys.clear(); read(); swap = opening; fadeTo = 0; }
  $('retry').addEventListener('click', again); for (const b of ['again', 'fresh']) $(b).addEventListener('click', startOver);
  // --- changing places: on the spot when the new eyes are close by, through a blink when they are not
  const whoButtons = Object.fromEntries(CAST.map((k) => [k, $('who-' + k)]));
  const rows = (L) => L.map(([k, t]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = t; d.append(a, b); return d; });
  $('helpmore').replaceChildren(...rows([['1 2 3', 'day, fog, moonlight'], ['4 5 6', 'squirrel, bird, human'], ['H', 'back home'], ['R', 'start over, press twice'], ['M', 'sound on or off'], ['F', 'show the frame rate'], ['C', 'hide this list']]));
  function dress() {
    for (const k of CAST) whoButtons[k].setAttribute('aria-pressed', String(k === who)); $('mode').textContent = `${me.name[0].toUpperCase()}${me.name.slice(1)} mode`; $('name').textContent = me.title; $('lede').textContent = me.lede; if (!$('enter').disabled) $('enter').textContent = me.go; $('leap').textContent = me.act; $('finger').textContent = me.finger;
    document.documentElement.dataset.who = who; $('keys').replaceChildren(...rows([...me.keys, ['C', 'show controls']])); $('helpname').textContent = `${me.name[0].toUpperCase()}${me.name.slice(1)} controls`; $('helpkeys').replaceChildren(...rows([...me.keys, ...me.more])); $('helpfinger').textContent = me.finger;
    B.floorFor(who); nearAt.x = 1e9; if (who !== 'squirrel') paws.hide(); if (who !== 'jay') wings.hide(); told = false; pick.ready(who); layOut();
  }
  function become(next) {
    if (next === who || swap || dead) return; if (pick.busy) { pick.stop(); player.peck = 0; layOut(); paws.grip = null; } score.lost(); for (const k of CAST) whoButtons[k].setAttribute('aria-pressed', String(k === next));
    const go = () => {
      const old = player, d = old.dir(new THREE.Vector3()), flat = new THREE.Vector3(d.x, d.y, 0); if (flat.lengthSq() < .02) flat.set(old.view.x, old.view.y, 0); if (flat.lengthSq() < 1e-4) flat.set(1, 0, 0); flat.normalize(); const f = [flat.x, flat.y, 0], c = old.c, was = { e: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, t: 0 }, fl = groundZ(c.x, c.y);
      who = next; me = WHO[who]; player = animals[who]; input.jump = false;
      if (!playing) stage(); else {
        if (who === 'human') player.place([c.x, c.y, 0], f); else if (who === 'jay') player.place(old.kindOf === 'human' ? [c.x + f[0] * .5, c.y + f[1] * .5, old.eye.z - .1] : [c.x, c.y, c.z + .03], f);
        else { const h = world.query(c), near = old.kindOf === 'jay' && h.d < .4; player.place(near ? [c.x, c.y, c.z] : [c.x + f[0] * .35, c.y + f[1] * .35, groundZ(c.x + f[0] * .35, c.y + f[1] * .35) + .04], f); }
        player.pitch = who === 'squirrel' ? 0 : Math.max(-.6, Math.min(.5, Math.asin(Math.max(-1, Math.min(1, d.z))))); player.update(.016, { x: 0, y: 0 }); say(me.hello, 6500);
      }
      paws.fresh(); dress(); resize(); drawCanopy(player.c); keep(); morph = !calm && playing && was.e.distanceTo(player.eye) < 3.2 ? was : null; return morph;
    };
    // a short hop of the eyes needs no blink
    const near = playing && !calm && (next === 'human' ? player.eye.z - groundZ(player.c.x, player.c.y) < 1.6 : who === 'human' || player.eye.z - groundZ(player.c.x, player.c.y) < 1.6 || player.grounded); if (near) { if (!go()) { fade = 0; fadeTo = 1; } } else { swap = go; fadeTo = 0; }
  }
  for (const k of CAST) whoButtons[k].addEventListener('click', () => { become(k); if (playing && !touch) grab(); });
  let side = 0; const stage = () => { player.home(); side = innerWidth > 900 ? me.side : 0; if (side) player.look(-side, 0); }; if (!saved.c) stage(); dress();
  // close enough to take: the squirrel by its paws, the walker by a stoop, the jay once it sits on the rail
  function seekThings() {
    if (pick.busy) return; const c = player.c;
    for (let i = 0; i < spots.length; i++) {
      const p = spots[i]; if (found.has(i) || !(who === 'human' ? Math.hypot(c.x - p[0], c.y - p[1]) < me.reach : who === 'jay' ? player.table?.i === i && player.table.ready : c.distanceTo(tmp.fromArray(p)) < me.reach)) continue;
      found.add(i); if (who === 'jay') pick.start(i, who, kit.laid[i], kit.put, { what: 'peanut', nut: (n, M) => M.copy(kit.nut[i][n * 6]) }); else pick.start(i, who, kit.laid[i], kit.put, { what: kit.one, size: kit.sizes?.[i] }); layOut(); score.got(kit.one); if (who === 'human') player.stoop = 1;
      if (found.size === spots.length) { const rest = CAST.filter((k) => sets[k].size < spots.length), more = rest.length ? ` The ${WHO[rest[0]].name} has ${kits[rest[0]].label.toLowerCase()} to find.` : ''; say(`${kit.all} ${Math.round(score.total).toLocaleString('en-US')} points.${more}`, 12000); $('again').hidden = false; } keep(); return;
    }
    // the banknote is worth something to one of the three
    const near = bill.got ? 9 : c.distanceTo(bill.spot); if (who === 'human' ? near < me.reach : near < .5) { if (who === 'human') { bill.got = true; pick.start(0, who, bill.M, bill.put, { what: 'bill' }); layOut(); player.stoop = 1; score.add(1000, 'a hundred dollar bill'); say('A hundred dollars, just lying there. Finders keepers.', 8000); keep(); } else if (!told) { told = true; say('A piece of paper. No use to you, but a human might like it.', 6000); } }
  }
  function tick(real) {
    T += real * player.slow; U.uTime.value = T;
    if (!playing) { idle += real; player.pitch = me.idle + .02 * Math.sin(idle * .4); } else if (side) { const d = side * Math.min(1, real * 5); side = Math.abs(side - d) < .002 ? 0 : side - d; player.look(d, 0); }
    if (dead) { dead.t += real; player.update(real, stopped); } else if (playing) { if (pick.busy && who === 'squirrel') { if (input.jump) pick.hurry(); const k = pick.t < 1.3 ? .25 : 1; player.update(real, { x: input.x * k, y: input.y * k, run: input.run && k === 1, jump: input.jump }); input.jump = false; } else player.update(real, input); if (who === 'squirrel') for (const e of player.events) if (e.type === 'land' && e.fall > DEADLY) die(e.fall); }
    else { player.speed = 0; player.update(real, { x: 0, y: 0 }); }
    camera.position.copy(player.eye); camera.quaternion.copy(player.quat);
    if (morph) { morph.t += real / 1.15; const s = Math.min(1, morph.t), k = s * s * (3 - 2 * s); camera.position.lerpVectors(morph.e, player.eye, k); camera.quaternion.copy(morph.q).slerp(player.quat, k); camera.fov = morph.fov + (lens - morph.fov) * k; camera.near = s < 1 ? Math.min(.012, me.near) : me.near; camera.updateProjectionMatrix(); if (s >= 1) morph = null; }
    if (dead && !calm) { const k = 1 - Math.pow(1 - Math.min(1, dead.t / .75), 3); camera.position.addScaledVector(player.view, -.038 * k); camera.quaternion.premultiply(tip.setFromAxisAngle(F0.set(0, 0, -1).applyQuaternion(player.quat), 1.25 * k * dead.side)); }
    U.uEye.value.copy(camera.position); if (Math.hypot(player.c.x - canAt.x, player.c.y - canAt.y) > me.stray) drawCanopy(player.c); const inside = player.den ? 1 - THREE.MathUtils.smoothstep(player.eye.x, .20, .33) : 0; U.uIndoor.value += (inside - U.uIndoor.value) * (1 - Math.exp(-real * 9));
    camera.updateMatrixWorld(true); if (pick.busy && pick.update(real, camera, player, paws, () => sound.play('nut' + (pick.i + pick.bites) % 3, .7), (n) => { if (n < BITES) kits.jay.fill(pick.i, n); else kits.jay.fill(pick.i, BITES); nearAt.x = 1e9; })) { layOut(); }
    if (who === 'squirrel' && !morph) paws.update(Math.min(real, .05) * player.slow, player); else if (who === 'jay') wings.update(real, player); for (const e of player.events) sound.event(e, player.slow); sound.frame(player, real);
    if (playing && !dead) { score.update(real, player, true); document.documentElement.classList.toggle('risky', who === 'squirrel' && score.high >= DEADLY - .6); seekThings(); if (score.dirty) { score.dirty = false; keep(); } if (player.tip && who === 'squirrel') say('End of the branch. Look at the next one and press ' + (touch ? 'the leap button' : 'Space') + '.', 2600); }
    if (swap && fade === 0) { swap(); swap = null; if (!pending) fadeTo = 1; }
    if (pending || swap || fade !== fadeTo) { fade += Math.sign(fadeTo - fade) * Math.min(Math.abs(fadeTo - fade), real * 2.6); if (fade === 0 && pending) { apply(pending); pending = null; fadeTo = 1; keep(); } }
    const k = MODES[mode]; expo += ((1 + 1.5 * U.uIndoor.value) - expo) * (1 - Math.exp(-real * 1.8)); post.final.uniforms.uExposure.value = k.exposure * expo; guide.update(real, camera, player, spots, found, playing && !dead, me); post.final.uniforms.uFade.value = fade * fade * (3 - 2 * fade) * (dead ? 1 - .72 * Math.min(1, Math.max(0, (dead.t - .5) / .8)) : 1);
    B.cull(); if (nearAt.distanceTo(U.uEye.value) > (who === 'squirrel' ? .45 : 1)) drawNear(); B.selectTrees(camera); renderer.info.reset(); post.render(B.scene, camera);
  }
  function loop(now) {
    requestAnimationFrame(loop); const real = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden || window.__hold) return; tick(real);
    avg += (real * 1000 - avg) * .05; if (avg > 21) { slowFor += real; fastFor = 0; } else if (avg < 14 || (avg < 17.6 && quality < .99)) { fastFor += real; slowFor = 0; } else slowFor = fastFor = 0;
    if (slowFor > 1.2 && quality > .5) { quality = Math.max(.5, quality * .86); if (quality < .7) U.uQuality.value = .6; slowFor = 0; resize(); } else if (fastFor > 9 && quality < 1) { quality = Math.min(1, quality * 1.1); fastFor = -20; resize(); }
  }
  const keep = () => { try { localStorage.setItem('out-on-a-limb', JSON.stringify({ mode, who, ...taken(), points: points() })); } catch { /* private window */ } };
  const taken = () => ({ sets: Object.fromEntries(CAST.map((k) => [k, [...sets[k]]])), note: { n: bill.n, got: bill.got } });
  const points = () => ({ score: score.total, best: score.best, top: score.top });

  function enter() { if (playing) return; playing = true; document.documentElement.classList.add('playing'); sound.start().catch(() => { }); grab(); canvas.focus({ preventScroll: true }); say(me.hello, 8000); }
  apply(mode); if (saved.c) { player.place(saved.c, saved.f || [1, 0, 0]); player.pitch = saved.pitch || 0; } fadeTo = 1; tick(.016);
  $('leap').addEventListener('pointerdown', (e) => { e.preventDefault(); input.jump = input.up = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('leap').addEventListener(n, () => { input.up = false; });
  $('enter').disabled = false; $('enter').textContent = me.go; $('loading').hidden = true; $('enter').addEventListener('click', enter); $('enter').focus({ preventScroll: true });
  if (saved.playing) { playing = true; document.documentElement.classList.add('playing'); }
  setInterval(() => { if (!$speed.hidden) $speed.textContent = `${Math.round(1000 / avg)} frames a second, ${Math.round(quality * 100)}% resolution`; }, 500);
  window.squirrel = { guide, pick, score, again, startOver, die, get dead() { return dead; }, get spots() { return spots; }, get found() { return found; }, kits, sets, bill, layOut, animals, become, wings, get who() { return who; }, get player() { return player; }, get morph() { return morph; }, world, U, B, paws, renderer, post, tick, input, choose, apply, camera, enter, MODES, stats: () => ({ fps: 1000 / avg, quality, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }) };
  requestAnimationFrame((t) => { last = t; loop(t); });
}

let stored = {}; try { stored = JSON.parse(localStorage.getItem('out-on-a-limb') || '{}') || {}; } catch { /* nothing stored */ }
const go = () => boot(stored).catch((e) => { console.error(e); $('loadnote').textContent = /WebGL|context/i.test(String(e)) ? 'This browser could not start 3D graphics. Try Chrome or Safari on a computer.' : 'The forest did not load. Reload the page to try again.'; $('enter').hidden = true; });
go();
