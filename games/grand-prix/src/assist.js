// A friendly hand on the wheel, so a first lap feels good. Strength depends on the rival level; Champion turns it off.
import { clamp, wrapA } from './track.js';
const PLAIN = { t: .42, edge: 2.0, base: 0, drift: .55 }, THUMB = { t: .60, edge: 2.6, base: .22, drift: 1 };
export class Assist {
  /** v = corner speed profile for this car (see Driver.profile) */
  constructor(car, tr, v, o) { this.c = car; this.tr = tr; this.v = v; this.o = o; this.k = 0; }
  /** thumb: a left/right thumb wheel on a fixed camera needs the hand a little sooner, and in drifts too */
  apply(auto, thumb) {
    const H = thumb ? THUMB : PLAIN;
    const c = this.c, tr = this.tr, I = c.in, n = tr.n, i0 = c.near.i; if (i0 < 0 || c.vf < 4) return; const sp = c.vf, { steer, brake } = this.o;
    const fx = Math.cos(c.a), fy = Math.sin(c.a), tx = tr.tx[i0], ty = tr.ty[i0]; if (fx * tx + fy * ty < -.2) return;   // driving the wrong way is allowed, just not helped
    const inFore = tr.foreD(c.x, c.y) > -2.9;
    // ease off before bends that this car cannot take flat out
    if (brake > 0 && (auto || brake > .7) && !c.drift && c.boostT <= 0) { let vt = 1e9; for (const s of [.10, .22, .34]) vt = Math.min(vt, this.v[(i0 + Math.round(sp * s / tr.ds)) % n]); const over = sp - vt * (1.45 - .10 * brake); if (over > .6) I.gas = Math.min(I.gas, .15); if (over > 2.4) I.brake = Math.max(I.brake, clamp(over / 9, .15, .75)); }
    // lean the car back towards the road when it is about to run wide
    if (steer > 0 && !inFore) { const t = H.t, j = (i0 + Math.round(sp * t / tr.ds)) % n, dx = c.x + c.vx * t - tr.cx[j], dy = c.y + c.vy * t - tr.cy[j], off = -tr.ty[j] * dx + tr.tx[j] * dy, lim = tr.half - H.edge, wide = clamp((Math.abs(off) - lim) / 3, 0, 1);
      const la = (i0 + Math.round((6 + sp * .34) / tr.ds)) % n, o = clamp(tr.line[la] * .6 + c.near.off * .25, -lim, lim), px = tr.cx[la] - tr.ty[la] * o, py = tr.cy[la] + tr.tx[la] * o, want = clamp(wrapA(Math.atan2(py - c.y, px - c.x) - c.a) * 2.4, -1, 1); this.k += (Math.max(wide, H.base) * steer - this.k) * .25; const k = this.k * (c.drift ? H.drift : 1); I.steer = clamp(I.steer + (want - I.steer) * k, -1, 1); }
  }
}
