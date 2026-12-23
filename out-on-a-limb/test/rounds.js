// Plays a whole round as each creature and checks the falls. Run it after any change to the trees, the movement or where things lie. node test/rounds.js
const { open } = require('./page.js');

// A simple player: turn toward the nearest thing that is left, go, and step aside when stuck.
const play = (who) => {
  BE(who); const s = squirrel, P = s.player, dt = 1 / 40; let time = 0;
  const left = () => s.spots.map((p, i) => [i, p]).filter(([i]) => !s.found.has(i)).sort((a, b) => far(a[1]) - far(b[1])), far = (p) => Math.hypot(p[0] - P.c.x, p[1] - P.c.y, p[2] - P.c.z), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  const go = (to, done, limit) => {
    const from = time, last = P.c.clone(); let stuck = 0, aside = 0, n = 0;
    while (time - from < limit && !done()) {
      const dx = to[0] - P.c.x, dy = to[1] - P.c.y, flat = Math.hypot(dx, dy), dz = to[2] + .12 - (who === 'jay' ? P.c.z : P.eye.z), off = wrap(Math.atan2(dy, dx) + aside - P.yaw), at = P.table, keys = { y: Math.abs(off) < 1.2 ? 1 : 0 };
      const turn = Math.max(-3 * dt, Math.min(3 * dt, off)), nod = Math.max(-2 * dt, Math.min(2 * dt, (who === 'jay' ? Math.atan2(dz, flat) : -.3) - P.pitch));
      if (!at || at.t > 1.2) P.look(-turn, -nod);                                 // eating at a feeder: leave the head alone
      if (who === 'jay') { if (P.grounded && (!at || s.found.has(at.i))) keys.jump = true; keys.up = dz > .6 && !P.grounded && flat < 6; }
      Q(1, keys, dt); time += dt;
      if (++n % 40 === 0) { if (P.c.distanceTo(last) < .25) stuck++; aside = stuck % 2 ? (stuck % 4 === 1 ? 1.2 : -1.2) : 0; if (stuck % 2) stuck++; last.copy(P.c); }
    }
  };
  const wait = () => { for (let i = 0; s.pick.busy && i < 200; i++) { Q(1, {}, dt); time += dt; } };
  for (const missed = new Set(); ;) { const next = left().find(([i]) => !missed.has(i)); if (!next) break; go(next[1], () => s.found.has(next[0]), 35); if (!s.found.has(next[0])) missed.add(next[0]); wait(); }
  if (who === 'human') { go(s.bill.spot.toArray(), () => s.bill.got, 40); wait(); }
  return { found: s.found.size, seconds: Math.round(time), score: Math.round(s.score.total), bill: !!s.bill.got };
};

// The squirrel runs on bark, so it steers along the surface it is on and leaps off when its acorn is below.
const hunt = () => {
  const s = squirrel, p = s.player, V = p.c.constructor, keys = s.input, at = new V(); let time = 0, stuck = 0; s.found.clear(); p.home();
  while (s.found.size < 11 && time < 120) {
    time += 1 / 60; const goal = new V().fromArray(s.spots[s.guide.pick(s.spots, s.found, p.c, { tall: 99, climb: 1.7 })]), d = goal.sub(p.c), way = d.clone().addScaledVector(p.up, -d.dot(p.up)).normalize(), below = p.grounded && p.c.z > 1 && d.z < -1;
    const off = Math.atan2(p.up.dot(new V().crossVectors(p.f, way)), p.f.dot(way)); Object.assign(keys, { x: 0, y: 1, run: Math.hypot(d.x, d.y) > 2, jump: false });
    if (!p.tip || below) p.look(Math.max(-.12, Math.min(.12, off)) * -1, 0);
    if (p.grounded && ((p.tip && Math.abs(off) < .3) || (below && Math.abs(off) < .25) || stuck > 60)) { keys.jump = true; stuck = 0; }
    p.update(1 / 60, keys); stuck = p.c.distanceTo(at) < .004 ? stuck + 1 : Math.max(0, stuck - 1); at.copy(p.c);
    s.spots.forEach((q, i) => { if (Math.hypot(p.c.x - q[0], p.c.y - q[1], p.c.z - q[2]) < .16) s.found.add(i); });
  }
  return { found: s.found.size, seconds: Math.round(time) };
};

const fall = (height) => { const s = squirrel, p = s.player; p.home(); p.takeoff(); p.c.set(3.4, 2.6, height); p.high = height; p.air = .2; p.v.set(0, 0, 0); for (let i = 0; i < 150 && !p.grounded && !s.dead; i++) Q(1); const dead = !!s.dead; if (dead) s.again(); Q(3); return dead; };

(async () => {
  const { page, check, close } = await open({ width: 320, height: 180, shadows: 256 }); await page.evaluate(() => { Q(1); squirrel.enter(); Q(40); });
  for (const height of [3, 5, 6.6, 9]) check(`a ${height} m fall ${height > 6 ? 'ends' : 'does not end'} the run`, await page.evaluate(fall, height) === height > 6);
  const a = await page.evaluate(hunt); check('squirrel finds eleven acorns', a.found === 11, JSON.stringify(a));
  const b = await page.evaluate(play, 'jay'); check('bird eats at eleven feeders', b.found === 11, JSON.stringify(b));
  const c = await page.evaluate(play, 'human'); check('human finds eleven mushrooms', c.found === 11, JSON.stringify(c)); check('human finds the $100', c.bill); await close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
