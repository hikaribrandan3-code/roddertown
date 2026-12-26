// Arcade vehicle model for tarmac, dirt, water and air. Deterministic, fixed step, knows nothing about drawing.
import { clamp, wrapA, ROAD, DIRT, WATER, AIR, RAMP } from './map.js';
import { BOOST_TIME, BOOST_MUL, SEGMENTS } from './config.js';
const SURF = { road: { top: 1, grip: 1, turn: 1, i: 0 }, dirt: { top: .965, grip: .66, turn: 1.04, i: 1 }, grass: { top: .66, grip: .62, turn: 1, i: 1 }, water: { top: .98, grip: .46, turn: 1.06, i: 2 }, air: { top: 1.24, grip: .62, turn: 1.02, i: 3 }, jump: { top: 1, grip: .12, turn: .5, i: 0 } };
const HULL = 1.2, RAD = 1.05, G = 25;
export class Car {
  constructor(id, spec, idx) { this.id = id; this.spec = spec; this.idx = idx; this.near = { i: -1, s: 0, off: 0, d: 0 }; this.in = { steer: 0, pitch: 0, gas: 0, brake: 0, drift: false, boost: false }; this.ev = []; this.place(0, 0, 0, 0); }
  place(x, y, z, a, mode = 'car') { Object.assign(this, { x, y, z, a, px: x, py: y, pz: z, pa: a, vx: 0, vy: 0, vz: 0, yaw: 0, st: 0, pt: 0, drift: 0, driftT: 0, slide: 0, side: 0, opp: 0, charge: 0, meter: 0, boostT: 0, slowT: 0, gripT: 0, bubbleT: 0, ghostT: 0, hop: 0, surf: 'road', vf: 0, vl: 0, slip: 0, boostHeld: false, driftHeld: false, stuck: 0, bumpT: 0, mode, fly: false, airT: 0, trick: 0, trickA: 0, gz: z, gv: 0, squash: 0 }); this.near.i = -1; }
  fire(t, kind) { if (t > this.boostT) this.boostT = t; this.ev.push(kind || 'boost'); }
  step(dt, tr, live = true) {
    const c = this.spec, I = this.in, N = this.near; this.px = this.x; this.py = this.y; this.pz = this.z; this.pa = this.a; tr.near(this.x, this.y, N.i, N); this.surf = tr.surface(N.i, N.d); const kind = tr.type[N.i];
    for (const k of ['boostT', 'slowT', 'gripT', 'bubbleT', 'ghostT', 'hop', 'bumpT', 'squash']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    // --- what are we right now? wheels, hull or wings
    const plane = this.mode === 'plane'; if (kind === WATER && this.mode !== 'boat' && this.z < .7) { this.mode = 'boat'; this.ev.push('toboat'); } else if (kind === AIR && !plane && this.z > 3) { this.mode = 'plane'; this.fly = false; this.ev.push('toplane'); } else if (this.mode === 'boat' && kind !== WATER) { this.mode = 'car'; this.ev.push('tocar'); }
    let { top, grip, turn, i } = SURF[this.fly && !plane ? 'jump' : plane ? 'air' : this.surf]; if (this.surf === 'grass' && c.offroad) { top += (1 - top) * c.offroad; grip += (1 - grip) * c.offroad; } const home = c.home[i]; top *= home;
    if (this.gripT > 0 && !this.fly) { top = Math.max(top, .99 * home); grip = Math.max(grip, 1) * 1.25; } if (this.boostT > 0) top = Math.max(top, .9);
    let fx = Math.cos(this.a), fy = Math.sin(this.a), vf = this.vx * fx + this.vy * fy, vl = -this.vx * fy + this.vy * fx; const vmax = c.top * (this.pace || 1) * top * (this.boostT > 0 ? BOOST_MUL : 1) * (this.slowT > 0 ? .62 : 1), sp = Math.abs(vf);
    if (live && I.boost && !this.boostHeld && this.meter >= 1 / SEGMENTS - 1e-3 && this.boostT < .25) { this.meter = Math.max(0, this.meter - 1 / SEGMENTS); this.fire(BOOST_TIME, 'boost'); } this.boostHeld = I.boost;
    const gas = live ? (plane ? Math.max(I.gas, .9) : I.gas) : 0, brk = live ? I.brake : 0;
    if (this.fly && !plane) { /* coasting through a jump */ } else if (this.boostT > 0 && live) vf += (vmax - vf) * Math.min(1, dt * 3.8); else if (brk > 0) { if (vf > (plane ? 15 : .4)) vf = Math.max(plane ? 15 : 0, vf - (plane ? 14 : 30) * brk * dt); else if (!plane) vf = Math.max(-7, vf - 10 * brk * dt); } else if (gas > 0 && vf < vmax) { const r = clamp(vf / vmax, 0, 1); vf = Math.min(vmax, vf + c.acc * gas * (1.12 - r * r * .92) * dt); } else if (gas <= 0) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 6 * dt);
    if (vf > vmax && !this.fly) vf = Math.max(vmax, vf - (this.surf === 'grass' ? 26 : 13) * dt);
    // --- steering, power slides, tricks
    const T = plane ? null : this.tune, want = clamp(I.steer, -1, 1); this.st += (want - this.st) * Math.min(1, dt * (Math.abs(want) < Math.abs(this.st) ? 14 : T ? T.turnIn : 9)); const press = I.drift && !this.driftHeld; this.driftHeld = I.drift;
    if (this.fly && !plane && press && live && this.airT > .06 && !this.trick) { this.trick = want < -.2 ? -1 : 1; this.trickA = 0; this.ev.push('trick'); }
    if (this.trick) this.trickA = Math.min(1, this.trickA + dt * 1.9);
    if (!this.fly && !this.drift && live && I.drift && Math.abs(want) > .22 && vf > 11) { this.drift = Math.sign(want); this.driftT = 0; this.charge = 0; if (!plane) this.hop = .22; this.ev.push('drift'); }
    // steering firmly the other way for a moment lets go of the slide, so holding Drift through an S-bend swings the car across
    this.opp = T && this.drift && want * this.drift < -.45 ? this.opp + dt : 0; const swing = this.opp > .22;
    if (this.drift && (!I.drift || vf < 8 || !live || swing)) { if (this.charge >= .5 && live) this.fire(this.charge >= 1 ? 1.05 : .6, this.charge >= 1 ? 'mini2' : 'mini1'); this.drift = 0; this.charge = 0; }
    const low = clamp(sp / 7, 0, 1) * Math.sign(vf || 1), hi = 1 - .34 * clamp(sp / c.top, 0, 1.2); let yaw = this.st * c.turn * turn * low * hi, g = c.grip * grip;
    // the player's car leans into a drift and settles out of it; rivals switch at once
    if (T) { if (this.drift) this.side = this.drift; this.slide = clamp(this.slide + (this.drift ? dt : -dt) / T.ease, 0, 1); const k = this.slide * this.slide * (3 - 2 * this.slide); if (k > 0) { yaw += (this.side * (T.hold + T.lean * this.st * this.side) * c.turn * turn * .60 * c.drift * low - yaw) * k; g *= 1 - (1 - T.grip) * k; } } else this.slide = 0;
    if (this.drift) { this.driftT += dt; const into = this.st * this.drift; if (!T) { yaw = this.drift * (1.02 + .98 * into) * c.turn * turn * .60 * c.drift * low; g *= plane ? .55 : .34; } vf -= vf * .07 * dt; const was = this.charge; if (!this.fly) this.charge = Math.min(1.2, this.charge + dt * (.42 + .42 * Math.max(0, into)) * c.drift); if (was < .5 && this.charge >= .5 || was < 1 && this.charge >= 1) this.ev.push('charge'); this.meter = Math.min(1, this.meter + dt * .17 * c.drift); }
    this.yaw += (yaw - this.yaw) * Math.min(1, dt * 9); this.a = wrapA(this.a + this.yaw * dt);
    fx = Math.cos(this.a); fy = Math.sin(this.a); const ox = vf * Math.cos(this.pa) - vl * Math.sin(this.pa), oy = vf * Math.sin(this.pa) + vl * Math.cos(this.pa); vf = ox * fx + oy * fy; vl = -ox * fy + oy * fx; const nl = vl * Math.exp(-g * dt); vf += Math.sign(vf) * Math.abs(vl - nl) * (this.drift ? .62 : .42); vl = nl;
    this.vf = vf; this.vl = vl; this.slip = Math.abs(vl); this.vx = vf * fx - vl * fy; this.vy = vf * fy + vl * fx; this.x += this.vx * dt; this.y += this.vy * dt; plane ? this.lane(tr, dt) : this.walls(tr); this.height(dt, tr, kind, live);
    this.stuck = live && (gas > 0 || brk > 0) && Math.hypot(this.vx, this.vy) < 1.8 ? this.stuck + dt : 0;
  }
  height(dt, tr, kind, live) {
    const N = tr.near(this.x, this.y, this.near.i, this.near), gz = kind === AIR && this.mode === 'plane' ? -99 : tr.ground(N.s, N.off), I = this.in;
    if (this.mode === 'plane') {
      // wings: push up to climb, down to dive, let go and she finds the flight path by herself
      const landing = kind !== AIR, zc = tr.zAt(N.s + this.vf * .35), slope = (tr.zAt(N.s + 6) - tr.zAt(N.s)) / 6 * this.vf, left = this.toEnd(tr, N), band = clamp(left / 7, 0, 12), from = clamp((tr.airLen - left) / 6, 1.5, 12), p = live ? clamp(I.pitch, -1, 1) : 0; this.pt += (p - this.pt) * Math.min(1, dt * 7);
      let vz = Math.abs(this.pt) > .12 ? this.pt * 13 + slope * .4 : slope + clamp((zc - this.z) * 1.1, -9, 9); if (landing) vz = clamp((gz - this.z) * 2.2, -12, -2.5); else { const lo = zc - Math.min(band, from), hi = zc + Math.min(band, from) + 1; if (this.z < lo) vz = Math.max(vz, (lo - this.z) * 3 + slope); if (this.z > hi) vz = Math.min(vz, (hi - this.z) * 3 + slope); }
      this.vz += (vz - this.vz) * Math.min(1, dt * 5); this.z += this.vz * dt; if (landing && this.z <= gz + .05) { this.z = gz; this.mode = 'car'; this.fly = false; this.gz = gz; this.gv = 0; this.squash = .3; this.ev.push('touchdown'); } return;
    }
    const gv = (gz - this.gz) / dt; this.gz = gz;
    if (!this.fly) { const lift = this.gv, next = this.z + lift * dt - .5 * G * dt * dt; if (next > gz + .035 && this.vf > 9 && lift > .8 || this.z - gz > .5) { this.fly = true; this.airT = 0; this.vz = Math.max(lift, 0); this.z += this.vz * dt; if (lift > 2.5) this.ev.push('jump'); } else { this.z = gz; this.gv = clamp(gv, -20, 14); } }
    else { this.airT += dt; this.vz -= G * dt; this.z += this.vz * dt; if (this.z <= gz) { const hit = -this.vz; this.z = gz; this.fly = false; this.gv = 0; this.vz = 0; this.squash = Math.min(.32, .1 + hit * .02); if (this.airT > .22) this.ev.push('land'); if (this.trick) { if (this.trickA > .55) { this.fire(.85, 'tricked'); this.meter = Math.min(1, this.meter + .12); } this.trick = 0; } } }
  }
  toEnd(tr, N) { let d = tr.airEnd - N.s; if (d < 0) d += tr.L; return d; }
  /** nothing hard up here: a breeze brings strays back to the flight path */
  lane(tr, dt) {
    // towers have a soft cushion of air: you slide round them, never through
    if (this.mode === 'plane') for (const [tx, ty] of tr.towers) { const dx = this.x - tx, dy = this.y - ty, d = Math.hypot(dx, dy) || 1; if (d > 15) continue; const nx = dx / d, ny = dy / d, vn = this.vx * nx + this.vy * ny; this.x += nx * (15 - d) * Math.min(1, dt * 9); this.y += ny * (15 - d) * Math.min(1, dt * 9); if (vn < 0) { this.vx -= vn * nx; this.vy -= vn * ny; const i = this.near.i, sg = Math.sign(this.near.off), k = dt * 14; this.x += (tr.ty[i] * sg + tr.tx[i] * .5) * k; this.y += (tr.ty[i] * .5 - tr.tx[i] * sg) * k; } }
    // whatever the thumbs do, nobody ends up flying backwards or in circles
    if (this.mode === 'plane') { const i = this.near.i, d = wrapA(Math.atan2(tr.ty[i], tr.tx[i]) - this.a), m = Math.abs(d) - .85; if (m > 0) this.a = wrapA(this.a + Math.sign(d) * Math.min(m, dt * 5.5)); }
    const N = tr.near(this.x, this.y, this.near.i, this.near), over = N.d - tr.lerp(tr.half, N.s); if (over <= 0) return; const i = N.i, sg = Math.sign(N.off), k = clamp(over / 8, 0, 1); this.x += tr.ty[i] * sg * over * dt * 2.6; this.y -= tr.tx[i] * sg * over * dt * 2.6; const ta = Math.atan2(tr.ty[i], tr.tx[i]) - sg * .25 * k, d = wrapA(ta - this.a); this.a = wrapA(this.a + clamp(d, -1, 1) * dt * 2.6 * k); }
  walls(tr) { const fx = Math.cos(this.a), fy = Math.sin(this.a), h = this.near.i; for (const e of [HULL, -HULL]) { const x = this.x + fx * e, y = this.y + fy * e, d = tr.sd(x, y, h); if (d < RAD) { const q = .2, gx = tr.sd(x + q, y, h) - tr.sd(x - q, y, h), gy = tr.sd(x, y + q, h) - tr.sd(x, y - q, h), m = Math.hypot(gx, gy) || 1; this.push(gx / m, gy / m, RAD - d, e); } } }
  push(nx, ny, depth, e) {
    this.x += nx * depth; this.y += ny * depth; const vn = this.vx * nx + this.vy * ny; if (vn >= 0) return; const hit = -vn; this.vx -= vn * nx * 1.22; this.vy -= vn * ny * 1.22; const k = 1 - Math.min(.14, hit * .010); this.vx *= k; this.vy *= k; const t = Math.atan2(this.vy, this.vx), diff = wrapA(t - this.a); if (Math.abs(diff) < 1.5) this.a = wrapA(this.a + clamp(diff, -.09, .09) * (e > 0 ? 1 : .4));
    if (hit > 3.6 && this.bumpT <= 0) { this.bumpT = .35; this.ev.push('bump'); if (this.drift && hit > 9) { this.drift = 0; this.charge = 0; } }
  }
}
const BODY = [-1.55, 0, 1.55], WIDE = 2.05;
/** soft car-to-car contact: shoves, never spins, never sticks */
export function collide(a, b) {
  if (a.ghostT > 0 || b.ghostT > 0 || Math.abs(a.x - b.x) > 5.8 || Math.abs(a.y - b.y) > 5.8 || Math.abs(a.z - b.z) > 1.9) return; const ax = Math.cos(a.a), ay = Math.sin(a.a), bx = Math.cos(b.a), by = Math.sin(b.a); let best = WIDE, nx = 0, ny = 0;
  for (const i of BODY) for (const j of BODY) { const dx = a.x + ax * i - b.x - bx * j, dy = a.y + ay * i - b.y - by * j, d = Math.hypot(dx, dy); if (d < best && d > 1e-6) { best = d; nx = dx / d; ny = dy / d; } }
  if (best >= WIDE) return; const ma = a.spec.mass * (a.bubbleT > 0 ? 4 : 1), mb = b.spec.mass * (b.bubbleT > 0 ? 4 : 1), wa = mb / (ma + mb), wb = 1 - wa, dep = (WIDE - best) * .7; a.x += nx * dep * wa; a.y += ny * dep * wa; b.x -= nx * dep * wb; b.y -= ny * dep * wb;
  const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rv < 0) { const J = -rv * 1.12; a.vx += nx * J * wa; a.vy += ny * J * wa; b.vx -= nx * J * wb; b.vy -= ny * J * wb; if (-rv > 4) for (const c of [a, b]) if (c.bumpT <= 0) { c.bumpT = .5; c.ev.push('bump'); } }
}
