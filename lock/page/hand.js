// A patient hand. It works through the same pick and wrench a player has, so it can fail like one.
{
function* picker(L, o = {}) { const T = o.tension ?? .4, pace = o.pace ?? 1, low = -1.7;
  const wait = function* (s) { const t = L.t + s; while (L.t < t) yield; };
  const move = function* (x, z, s) { const x0 = L.tx, z0 = L.tz, t0 = L.t; while (L.t < t0 + s) { const f = Math.min(1, (L.t - t0) / s), e = f * f * (3 - 2 * f); L.tx = x0 + (x - x0) * e; L.tz = z0 + (z - z0) * e; yield; } L.tx = x; L.tz = z; };
  const lift = function* (rate, stop) { while (L.tz < 5.5 && !stop()) { L.tz += rate * .001; const t1 = L.t + .001; while (L.t < t1) yield; } };
  yield* wait(o.delay ?? .05); { const t0 = L.t; while (L.t < t0 + .4) { L.tension = T * (L.t - t0) / .4; yield; } L.tension = T; }
  // brush the loose pins first, the way a person looks for the one that sticks
  for (const i of o.probe || []) { yield* move(L.x(i), low, .2 * pace); yield* move(L.x(i), -.35, .13 * pace); yield* move(L.x(i), low, .11 * pace); }
  let guard = 0; while (!L.open && L.th < .3 && guard++ < 60) { let i = -1, m = .05; for (let k = 0; k < L.n; k++) if (L.bind[k] > m && !(L.isSet(k) && L.zd[k] > -.045)) { m = L.bind[k]; i = k; } if (i < 0) { yield* wait(.05); continue; }
    if (Math.abs(L.tx - L.x(i)) > 1) yield* move(L.x(i), low, (.12 + .025 * Math.abs(L.tx - L.x(i))) * pace);
    yield* lift(12 / pace, () => L.force > .1); const g0 = L.th; let top = L.zk[i], still = 0;
    yield* lift((o.push ?? 2.6) / pace, () => L.th > .3 || (L.zd[i] > -.01 && L.isSet(i)) || L.zk[i] > .03);
    yield* wait(.05 * pace); yield* move(L.x(i), low, .13 * pace); yield* wait(.03 * pace); }
  yield* move(L.x(0) - 1, low, .25); yield* move(-7, -2.4, .3); }
const api = { picker }; if (typeof module !== 'undefined') module.exports = api; else self.HAND = api;
}
