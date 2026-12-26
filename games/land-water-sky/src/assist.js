// A friendly hand on the wheel, so a first lap feels good. Strength depends on the rival level; Champion turns it off.
import { clamp, wrapA } from './map.js';
export class Assist {
  /** v = corner speed profile for this car (see Driver.profile) */
  constructor(car, tr, v, o) { this.c = car; this.tr = tr; this.v = v; this.o = o; this.k = 0; }
  apply(auto) {
    const c = this.c, tr = this.tr, I = c.in, n = tr.n, i0 = c.near.i; if (i0 < 0 || c.vf < 4) return; const sp = c.vf, { steer, brake } = this.o;
    const fx = Math.cos(c.a), fy = Math.sin(c.a), tx = tr.tx[i0], ty = tr.ty[i0]; if (c.mode !== 'plane' && fx * tx + fy * ty < -.2) return;   // driving the wrong way is allowed, just not helped
    if (c.mode === 'plane') { this.copilot(c, tr, I); return; }
    const half = tr.half[i0];
    // ease off before bends that this car cannot take flat out
    if (brake > 0 && !c.fly && c.mode !== 'plane' && (auto || brake > .7) && !c.drift && c.boostT <= 0) { let vt = 1e9; for (const s of [.10, .22, .34]) vt = Math.min(vt, this.v[(i0 + Math.round(sp * s / tr.ds)) % n]); const over = sp - vt * (1.45 - .10 * brake); if (over > .6) I.gas = Math.min(I.gas, .15); if (over > 2.4) I.brake = Math.max(I.brake, clamp(over / 9, .15, .75)); }
    // lean the car back towards the road when it is about to run wide
    if (steer > 0 && !c.fly) { const t = .42, j = (i0 + Math.round(sp * t / tr.ds)) % n, dx = c.x + c.vx * t - tr.cx[j], dy = c.y + c.vy * t - tr.cy[j], off = -tr.ty[j] * dx + tr.tx[j] * dy, lim = half - 2.4, wide = clamp((Math.abs(off) - lim) / 3, 0, 1);
      const la = (i0 + Math.round((6 + sp * .34) / tr.ds)) % n, o = clamp(tr.line[la] * .6 + c.near.off * .25, -lim, lim), px = tr.cx[la] - tr.ty[la] * o, py = tr.cy[la] + tr.tx[la] * o, want = clamp(wrapA(Math.atan2(py - c.y, px - c.x) - c.a) * 2.4, -1, 1); this.k += (wide * steer - this.k) * .25; const k = this.k * (c.drift ? .55 : 1); I.steer = clamp(I.steer + (want - I.steer) * k, -1, 1); }
  }
  /** let go and the plane flies itself through the rings; steer and it still leans the right way, a little less the harder you push */
  copilot(c, tr, I) {
    const f = this.o.fly ?? .8; if (!f) return; const s = c.near.s, q = tr.sky(Math.min(tr.airEnd + 10, s + 9 + c.vf * .42)), z = tr.sky(s + c.vf * .30).z, hand = Math.max(Math.abs(I.steer), Math.abs(I.pitch) * .5), up = Math.abs(I.pitch); const want = clamp(wrapA(Math.atan2(q.y - c.y, q.x - c.x) - c.a) * 2.6, -1, 1);
    const far = clamp((Math.abs(c.near.off - tr.sky(s).off) - 9) / 6, 0, 1), k = f * Math.max(1 - hand * .72, far * .8); I.steer = clamp(I.steer + (want - I.steer) * k, -1, 1); const climb = clamp((z - c.z) / 3.2, -1, 1); I.pitch = clamp(I.pitch + (climb - I.pitch) * f * (1 - up * .75), -1, 1);
  }
}
