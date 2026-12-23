// The way to the nearest thing to collect: a small marker on a line at the top of the screen. Left or right of the middle is where to turn, with the distance and an up or down arrow.
import * as THREE from 'three';

const WIDE = 100 * Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Guide {
  constructor(el) { this.el = el; this.mark = el.querySelector('#mark'); this.far = el.querySelector('#far'); this.goal = -1; this.x = 0; this.side = 1; this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.text = ''; this.dist = 0; }
  // nearest on foot: climbing counts for more than running, and the choice only changes for something clearly closer
  pick(spots, found, c, me) { let best = -1, near = 1e9; spots.forEach((p, i) => { if (found.has(i) || p[2] - c.z > me.tall) return; const d = Math.hypot(p[0] - c.x, p[1] - c.y, (p[2] - c.z) * me.climb) * (i === this.goal ? .7 : 1); if (d < near) { near = d; best = i; } }); return best; }
  update(real, camera, player, spots, found, on, me) {
    const was = this.goal; this.goal = on ? this.pick(spots, found, player.c, me) : -1; const show = this.goal >= 0; if (show !== this.shown) { this.shown = show; this.el.classList.toggle('on', show); } if (!show) return;
    const p = spots[this.goal], v = this.v.fromArray(p).sub(camera.position); this.dist = v.length(); const up = p[2] - player.c.z; v.applyQuaternion(this.q.copy(camera.quaternion).invert());
    // straight behind has no left or right: keep the side it was on
    let a = Math.atan2(v.x, -v.z); if (Math.abs(a) > 2.8) a = Math.abs(a) * this.side; else this.side = Math.sign(a) || 1; const t = clamp(a / WIDE, -1, 1); this.x = was < 0 ? t : this.x + (t - this.x) * (1 - Math.exp(-real * 12)); const s = this.mark.style; s.transform = `translateX(${(this.x * 100).toFixed(2)}%)`;
    const cls = (Math.abs(a) > WIDE ? (t > 0 ? 'right ' : 'left ') : Math.abs(a) < .12 ? 'ahead ' : '') + (up > 1 ? 'up' : up < -1 ? 'down' : ''), text = this.dist < 1 ? 'here' : Math.round(this.dist) + ' m'; if (cls !== this.cls) { this.cls = cls; this.mark.className = cls; } if (text !== this.text) { this.text = text; this.far.textContent = text; }
  }
}
