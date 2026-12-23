// Runs the physics (sim.wasm, from sim.cpp) off the main thread, in step with real time.
const WORKER_SRC = `
let x, speed = 1, hold = false, last = 0, swirl = 0, lean = 0;
const S = () => new Float64Array(x.memory.buffer, x.state(), 10);
onmessage = async e => {
  const m = e.data;
  if (m.wasm) try {
    x = (await WebAssembly.instantiate(m.wasm, { env: { jexp: Math.exp } })).instance.exports;
    x.init(); x.set(...m.init); last = performance.now(); loop();
  } catch (err) { postMessage({ fail: String(err) }); }
  if ('speed' in m) speed = m.speed;
  if ('hold' in m) hold = m.hold;
  if (m.dead) x.init();
};
function loop() {
  const now = performance.now(), el = Math.min(now - last, 40); last = now;
  const n = Math.max(1, Math.ceil(el * speed / 4)), out = [], ev = [];
  for (let i = 0; i < n; i++) {
    const h = el * speed / n / 1000;
    // winding: the hand swirls the watch, gravity turns the rotor
    lean += ((hold ? 1 : 0) - lean) * Math.min(1, h * 6); swirl += h * 2 * Math.PI * 1.9;
    x.grav(lean > .02 ? .95 * lean * Math.cos(swirl) : 0, lean > .02 ? .86 * lean * Math.sin(swirl) : 0);
    carry += h / 2e-6; const k = Math.floor(carry); carry -= k; x.step(k);
    const s = S(); out.push(now - el + el * (i + 1) / n, s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[8]);
    if (s[9]) { const v = new Float64Array(x.memory.buffer, x.events(), s[9] * 3); for (let j = 0; j < s[9]; j++) ev.push(v[j * 3 + 1], v[j * 3 + 2]); x.clearev(); }
  }
  postMessage({ s: out, ev, cost: performance.now() - now, off: performance.timeOrigin });
  setTimeout(loop, 3);
}
let carry = 0;`;
