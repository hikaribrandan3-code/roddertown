// Rival drivers: follow the racing line, brake for corners, pass cleanly, use boosts, never stay stuck.
import { clamp, wrapA, DIRT, WATER, AIR } from './map.js';
export class Driver {
  constructor(car, tr, seed, pace) {
    this.c = car; this.tr = tr; this.pace = pace; this.bias = Math.sin(seed * 12.9898) * .9; this.ph = seed * 1.7; this.off = 0; this.t = 0; this.wantDrift = false; this.react = 0;
    this.v = this.profile(car.spec);
  }
  /** corner speeds from curvature, then a backwards pass so braking starts early enough */
  profile(sp) {
    const { n, k, ds } = this.tr, v = new Float32Array(n); for (let i = 0; i < n; i++) { const ty = this.tr.type[i], h = sp.home[ty === DIRT ? 1 : ty === WATER ? 2 : ty === AIR ? 3 : 0], yawMax = sp.turn * (ty === WATER ? .60 : ty === DIRT ? .64 : .70); v[i] = Math.min(sp.top * h * 1.6, yawMax / Math.max(1e-3, Math.abs(k[i]))); }
    for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * 19 * ds)); }
    return v;
  }
  drive(dt, cars, band) {
    const c = this.c, tr = this.tr, I = c.in, n = tr.n; this.t += dt; const sp = Math.max(0, c.vf), i0 = c.near.i < 0 ? 0 : c.near.i;
    c.pace = this.pace * band;
    // lateral choice: racing line + personality + overtaking
    let want = this.bias * .55 + Math.sin(this.t * .45 + this.ph) * .35;
    for (const o of cars) {
      if (o === c || o.ghostT > 0) continue; let gap = o.near.s - c.near.s; if (gap > tr.L / 2) gap -= tr.L; if (gap < -tr.L / 2) gap += tr.L;
      if (gap > -2.5 && gap < 15 && (gap < 5 || o.vf < sp + 1.5)) { const B = o.isPlayer ? 3.9 : 3.1, side = c.near.off - o.near.off; if (Math.abs(side) < B) { const room = o.near.off > 0 ? -1 : 1, dir = Math.abs(side) > 1.1 ? Math.sign(side) : room; want += dir * (B - Math.abs(side)) * (1 - Math.max(0, gap) / 17); } }
    }
    this.off += (want - this.off) * Math.min(1, dt * 3.4);
    const plane = c.mode === 'plane', half = tr.half[i0], la = 6 + sp * .34, j = (i0 + Math.round(la / tr.ds)) % n, lim = half - 1.8, o = clamp(tr.line[j] + this.off, -lim, lim);
    const tx = tr.cx[j] - tr.ty[j] * o, ty = tr.cy[j] + tr.tx[j] * o, err = wrapA(Math.atan2(ty - c.y, tx - c.x) - c.a);
    I.steer = clamp(err * 2.5, -1, 1);
    const vt = this.v[(i0 + Math.round(sp * .10 / tr.ds)) % n] * (.94 + .06 * this.pace) * (band < 1 ? Math.max(.5, 1 - (1 - band) * .95) : 1); const straight = Math.abs(err) < .16 && this.v[(i0 + Math.round(30 / tr.ds)) % n] > c.spec.top * 1.1;
    I.gas = sp < vt ? 1 : 0; I.brake = sp > vt + 2.2 ? clamp((sp - vt) / 7, .2, 1) : 0;
    // showy, useful drifts through the long bends
    const kk = tr.k[(i0 + Math.round(5 / tr.ds)) % n];
    if (!this.wantDrift && Math.abs(kk) > .019 && sp > 17 && !c.fly && Math.sign(kk) === Math.sign(I.steer) && Math.abs(I.steer) > .28 && Math.abs(c.near.off) < half - 1.6) this.wantDrift = true;
    if (this.wantDrift && (Math.abs(kk) < .012 || c.near.off * Math.sign(-kk) > half - 2 || I.steer * c.drift < -.25)) this.wantDrift = false;
    // never shove the car in front: tuck in and wait for room
    for (const o of cars) if (o !== c && o.ghostT <= 0) { let gap = o.near.s - c.near.s; if (gap > tr.L / 2) gap -= tr.L; if (gap < -tr.L / 2) gap += tr.L; if (gap > .5 && gap < 5.6 + Math.max(0, sp - o.vf) * .55 && Math.abs(o.near.off - c.near.off) < (o.isPlayer ? 2.6 : 2.2) && sp > Math.max(5, o.vf - .5)) { I.gas = 0; if (sp > o.vf + 2) I.brake = Math.max(I.brake, clamp((sp - o.vf) / 10, .15, .7)); } }
    if (plane) { let zt = tr.zAt(c.near.s + 12) + Math.sin(this.t * .7 + this.ph) * 1.5; for (const R of tr.rings) { let g = R.s - c.near.s; if (g < -tr.L / 2) g += tr.L; if (g > 0 && g < 45) { zt = R.z + Math.sin(this.ph) * 2; break; } } I.pitch = clamp((zt - c.z) / 5, -1, 1); } else I.pitch = 0;
    I.drift = this.wantDrift; if (c.fly && !plane) I.drift = c.airT > .12 && c.airT < .3 && Math.sin(this.ph * 9 + Math.floor(this.t)) > .1; if (c.drift) { I.gas = 1; I.brake = sp > vt + 6 ? .4 : 0; }
    I.boost = straight && c.meter > .34 && Math.sin(this.t * 1.3 + this.ph) > .2;
    // escape artist: reverse out first, the race marshal resets after that
    if (c.stuck > .9 && c.stuck < 1.9) { I.gas = 0; I.brake = 1; I.steer = -Math.sign(err || 1); I.drift = false; }
  }
}
