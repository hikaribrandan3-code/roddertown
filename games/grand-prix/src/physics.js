// Arcade vehicle model + collisions. Deterministic, fixed step, no rendering knowledge.
import { clamp, wrapA } from './track.js';
import { BOOST_TIME, BOOST_MUL, SEGMENTS } from './config.js';
const SURF = { road: { top: 1, grip: 1 }, court: { top: 1, grip: .96 }, grass: { top: .60, grip: .72 }, sand: { top: .56, grip: .66 } };
const HULL = 1.12, RAD = .98;          // two circles per car

export class Car {
  constructor(id, spec, idx) {
    this.id = id; this.spec = spec; this.idx = idx; this.near = { i: -1, s: 0, off: 0, d: 0 };
    this.in = { steer: 0, gas: 0, brake: 0, drift: false, boost: false }; this.ev = [];
    this.place(0, 0, 0);
  }
  place(x, y, a) {
    Object.assign(this, { x, y, a, px: x, py: y, pa: a, vx: 0, vy: 0, yaw: 0, st: 0, drift: 0, driftT: 0, slide: 0, side: 0, opp: 0, charge: 0, meter: 0, boostT: 0, slowT: 0, gripT: 0, bubbleT: 0, ghostT: 0, spin: 0, hop: 0, surf: 'road', vf: 0, vl: 0, slip: 0, boostHeld: false, stuck: 0, bumpT: 0 }); this.near.i = -1;
  }
  fire(t, kind) { if (t > this.boostT) this.boostT = t; this.ev.push(kind || 'boost'); }
  step(dt, tr, live = true) {
    const c = this.spec, I = this.in; this.px = this.x; this.py = this.y; this.pa = this.a;
    tr.near(this.x, this.y, this.near.i, this.near); this.surf = tr.surface(this.x, this.y, this.near.d);
    for (const k of ['boostT', 'slowT', 'gripT', 'bubbleT', 'ghostT', 'spin', 'hop', 'bumpT']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    let { top, grip } = SURF[this.surf]; if (c.offroad) { top += (1 - top) * c.offroad; grip += (1 - grip) * c.offroad; }
    if (this.gripT > 0) { top = Math.max(top, .97); grip = Math.max(grip, 1) * 1.3; }
    if (this.boostT > 0) top = Math.max(top, .88);
    let fx = Math.cos(this.a), fy = Math.sin(this.a), vf = this.vx * fx + this.vy * fy, vl = -this.vx * fy + this.vy * fx;
    const vmax = c.top * (this.pace || 1) * top * (this.boostT > 0 ? BOOST_MUL : 1) * (this.slowT > 0 ? .60 : 1), sp = Math.abs(vf);
    // --- boost button spends one segment of the meter
    if (live && I.boost && !this.boostHeld && this.meter >= 1 / SEGMENTS - 1e-3 && this.boostT < .25) { this.meter = Math.max(0, this.meter - 1 / SEGMENTS); this.fire(BOOST_TIME, 'boost'); }
    this.boostHeld = I.boost;
    // --- longitudinal
    const gas = live ? I.gas : 0, brk = live ? I.brake : 0;
    if (this.boostT > 0 && live) vf += (vmax - vf) * Math.min(1, dt * 4.2);
    else if (brk > 0) { if (vf > .4) vf = Math.max(0, vf - 27 * brk * dt); else vf = Math.max(-6.5, vf - 9 * brk * dt); }
    else if (gas > 0 && vf < vmax) { const r = clamp(vf / vmax, 0, 1); vf = Math.min(vmax, vf + c.acc * gas * (1.12 - r * r * .92) * dt); }
    else if (gas <= 0) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 5 * dt);
    if (vf > vmax) vf = Math.max(vmax, vf - (this.surf === 'road' || this.surf === 'court' ? 12 : 26) * dt);
    // --- steering + drift
    const want = clamp(I.steer, -1, 1); this.st += (want - this.st) * Math.min(1, dt * (Math.abs(want) < Math.abs(this.st) ? 16 : 11));
    if (!this.drift && live && I.drift && Math.abs(want) > .22 && vf > 9.5) { this.drift = Math.sign(want); this.driftT = 0; this.charge = 0; this.hop = .22; this.ev.push('drift'); }
    // steering firmly the other way for a moment lets go of the slide, so holding Drift through an S-bend swings the car across
    this.opp = this.tune && this.drift && want * this.drift < -.45 ? this.opp + dt : 0; const swing = this.opp > .22;
    if (this.drift && (!I.drift || vf < 7 || !live || swing)) {
      if (this.charge >= .5 && live) this.fire(this.charge >= 1 ? 1.05 : .6, this.charge >= 1 ? 'mini2' : 'mini1');
      this.drift = 0; this.charge = 0;
    }
    const low = clamp(sp / 6.5, 0, 1) * Math.sign(vf || 1), hi = 1 - .34 * clamp(sp / c.top, 0, 1.2); let yaw = this.st * c.turn * low * hi, g = c.grip * grip;
    // the player's car leans into a drift and settles out of it; rivals switch at once
    const T = this.tune; if (T) { if (this.drift) this.side = this.drift; this.slide = clamp(this.slide + (this.drift ? dt : -dt) / T.ease, 0, 1); const k = this.slide * this.slide * (3 - 2 * this.slide); if (k > 0) { yaw += (this.side * (T.hold + T.lean * this.st * this.side) * c.turn * .60 * c.drift * low - yaw) * k; g *= 1 - (1 - T.grip) * k; } }
    if (this.drift) {
      this.driftT += dt; const into = this.st * this.drift; if (!T) { yaw = this.drift * (1.02 + .98 * into) * c.turn * .60 * c.drift * low; g *= .30; } vf -= vf * .085 * dt;
      const was = this.charge; this.charge = Math.min(1.2, this.charge + dt * (.42 + .42 * Math.max(0, into)) * c.drift); if (was < .5 && this.charge >= .5 || was < 1 && this.charge >= 1) this.ev.push('charge');
      this.meter = Math.min(1, this.meter + dt * .17 * c.drift);
    }
    this.yaw += (yaw - this.yaw) * Math.min(1, dt * 11); this.a = wrapA(this.a + this.yaw * dt);
    // --- lateral grip: sideways speed bleeds away, some of it feeds forward so slides stay quick
    fx = Math.cos(this.a); fy = Math.sin(this.a); const ox = this._vx = vf * Math.cos(this.pa) - vl * Math.sin(this.pa), oy = vf * Math.sin(this.pa) + vl * Math.cos(this.pa);
    vf = ox * fx + oy * fy; vl = -ox * fy + oy * fx; const nl = vl * Math.exp(-g * dt); vf += Math.sign(vf) * Math.abs(vl - nl) * (this.drift ? .62 : .42); vl = nl;
    this.vf = vf; this.vl = vl; this.slip = Math.abs(vl); this.vx = vf * fx - vl * fy; this.vy = vf * fy + vl * fx; this.x += this.vx * dt; this.y += this.vy * dt;
    this.walls(tr);
    // --- stuck detector (used by both the player and rivals)
    this.stuck = live && (gas > 0 || brk > 0) && Math.hypot(this.vx, this.vy) < 1.6 ? this.stuck + dt : 0;
  }
  walls(tr) {
    const fx = Math.cos(this.a), fy = Math.sin(this.a), h = this.near.i;
    for (const e of [HULL, -HULL]) {
      let x = this.x + fx * e, y = this.y + fy * e, d = tr.sd(x, y, h);
      if (d < RAD) {
        const q = .15, gx = tr.sd(x + q, y, h) - tr.sd(x - q, y, h), gy = tr.sd(x, y + q, h) - tr.sd(x, y - q, h), m = Math.hypot(gx, gy) || 1; this.push(gx / m, gy / m, RAD - d, e);
      }
      for (const [sx, sy, sr] of tr.solids) { const dx = this.x + fx * e - sx, dy = this.y + fy * e - sy, m = Math.hypot(dx, dy), r = sr + RAD * .9; if (m < r) this.push(dx / (m || 1), dy / (m || 1), r - m, e); }
    }
  }
  push(nx, ny, depth, e) {
    this.x += nx * depth; this.y += ny * depth; const vn = this.vx * nx + this.vy * ny; if (vn >= 0) return;
    const hit = -vn; this.vx -= vn * nx * 1.28; this.vy -= vn * ny * 1.28; const k = 1 - Math.min(.16, hit * .012); this.vx *= k; this.vy *= k;
    // ease the nose along the barrier so a scrape never becomes a trap
    const t = Math.atan2(this.vy, this.vx), diff = wrapA(t - this.a); if (Math.abs(diff) < 1.5) this.a = wrapA(this.a + clamp(diff, -.09, .09) * (e > 0 ? 1 : .4));
    if (hit > 3.2 && this.bumpT <= 0) { this.bumpT = .35; this.ev.push('bump'); if (this.drift && hit > 7) { this.drift = 0; this.charge = 0; } }
  }
}
const BODY = [-1.55, 0, 1.55], WIDE = 1.98;   // three discs along each car, so bodies never visibly overlap
/** soft car-to-car contact: shoves, never spins, never sticks */
export function collide(a, b) {
  if (a.ghostT > 0 || b.ghostT > 0 || Math.abs(a.x - b.x) > 5.6 || Math.abs(a.y - b.y) > 5.6) return;
  const ax = Math.cos(a.a), ay = Math.sin(a.a), bx = Math.cos(b.a), by = Math.sin(b.a); let best = WIDE, nx = 0, ny = 0;
  for (const i of BODY) for (const j of BODY) { const dx = a.x + ax * i - b.x - bx * j, dy = a.y + ay * i - b.y - by * j, d = Math.hypot(dx, dy); if (d < best && d > 1e-6) { best = d; nx = dx / d; ny = dy / d; } }
  if (best >= WIDE) return; const ma = a.spec.mass * (a.bubbleT > 0 ? 4 : 1), mb = b.spec.mass * (b.bubbleT > 0 ? 4 : 1), wa = mb / (ma + mb), wb = 1 - wa, dep = (WIDE - best) * .7;
  a.x += nx * dep * wa; a.y += ny * dep * wa; b.x -= nx * dep * wb; b.y -= ny * dep * wb;
  const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv < 0) { const J = -rv * 1.12; a.vx += nx * J * wa; a.vy += ny * J * wa; b.vx -= nx * J * wb; b.vy -= ny * J * wb; if (-rv > 3.6) for (const c of [a, b]) if (c.bumpT <= 0) { c.bumpT = .5; c.ev.push('bump'); } }
}
