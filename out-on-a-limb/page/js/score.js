// Points: height multiplies everything, whatever you collect pays a flat hundred, and a leap from one tree to another pays by the distance crossed. Leaps in a row without touching the ground pay more each time.
import { groundZ } from './world.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US'), m1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

export class Score {
  constructor(ui, world, saved) { this.ui = ui; this.w = world; this.total = saved?.score || 0; this.best = saved?.best || 0; this.top = saved?.top || 6; this.shown = this.total; this.chain = 0; this.from = null; this.tree = 0; this.high = 0; this.draw(true); }
  get times() { return 1 + Math.max(0, this.high) / 4; }                 // x1 on the ground, x2 at 4 metres, x3 at 8
  add(n, what) { n = Math.round(n / 5) * 5; this.total += n; this.best = Math.max(this.best, this.total); const { pops } = this.ui, p = document.createElement('p'), b = document.createElement('strong'); b.textContent = '+' + fmt(n); p.append(b, ' ' + what); pops.append(p); while (pops.children.length > 3) pops.firstChild.remove(); setTimeout(() => p.classList.add('gone'), 2600); setTimeout(() => p.remove(), 3300); this.dirty = true; return n; }
  got(what) { this.add(100 * this.times, this.high > .5 ? `${what}, ${m1(this.high)} m up` : what); }
  again() { this.total = 0; this.shown = 0; this.top = 6; this.chain = 0; this.from = null; this.ui.pops.replaceChildren(); this.dirty = true; this.draw(true); }
  lost() { this.from = null; this.chain = 0; }                          // changing creature or going home breaks a run of leaps
  update(real, player, on) {
    const c = player.c; this.high = Math.max(0, c.z - groundZ(c.x, c.y));
    if (on && player.kindOf === 'squirrel') {
      for (const e of player.events) if (e.type === 'leap' && this.tree > 0) this.from = { tree: this.tree, x: c.x, y: c.y, high: this.high };
      if (player.grounded) {
        const t = this.w.query(c).tree; if (this.from && player.air < .2) { const f = this.from; if (!player.events.some((e) => e.type === 'leap')) { this.from = null; if (t > 0 && t !== f.tree) { this.chain++; const far = Math.hypot(c.x - f.x, c.y - f.y), k = Math.min(this.chain, 5); this.add((100 + 50 * far) * this.times * k, `tree to tree, ${m1(far)} m across${k > 1 ? `, ${k} in a row` : ''}`); } } }
        if (t === 0) this.chain = 0; this.tree = t; const step = Math.floor(this.high); if (t > 0 && step > this.top) { let n = 0; for (let i = this.top + 1; i <= step; i++) n += 10 * i; this.top = step; this.add(n, `new height, ${step} m`); }
      }
    }
    if (this.shown !== this.total) { const d = this.total - this.shown; this.shown = Math.abs(d) < 1 ? this.total : this.shown + d * (1 - Math.exp(-real * 7)); } this.draw();
  }
  draw(force) { const { score, high } = this.ui, a = fmt(this.shown), b = `${m1(this.high)} m up, points ×${m1(this.times)}`; if (force || a !== this.a) { this.a = a; score.textContent = a; } if (force || b !== this.b) { this.b = b; high.textContent = b; } }
}
