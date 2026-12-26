// Race rules: grid, countdown, gates and laps, positions, pickups, confetti, resets, finish.
import { Track, clamp, wrapA, AIR } from './map.js';
import { Car, collide } from './physics.js';
import { Driver } from './ai.js'; import { Assist } from './assist.js';
import { PLAYER, CARS, CAR_IDS, LAPS, LEVELS, PICK, SEGMENTS } from './config.js';

export class Race {
  /** opts: {player:'marazul'|null, mode:'race'|'trial', level, laps, seed, ghost} — player null = attract mode */
  constructor(track, opts) {
    this.tr = track instanceof Track ? track : new Track(); this.o = opts; this.mode = opts.mode || 'race'; this.laps = opts.laps || LAPS; this.seed = opts.seed ?? 1;
    this.t = 0; this.clock = -3.6; this.state = 'count'; this.ev = []; this.zones = []; this.order = []; this.caps = this.tr.caps.map((c, i) => ({ ...c, t: 0, i })); this.rocket = null; this.finishers = 0;
    const others = CAR_IDS.filter(c => c !== opts.player); this.shuffle(others);
    const ids = this.mode === 'trial' ? [opts.player] : [...others.slice(0, 5), opts.player || others[5]];
    this.cars = ids.map((id, i) => new Car(id, CARS[id], i)); this.player = opts.player ? this.cars[ids.length - 1] : null; if (this.player) this.player.tune = PLAYER;
    const lv = LEVELS[opts.level] || LEVELS.race;
    // the grid: player starts 4th so there is someone to chase and someone to escape
    const slots = this.mode === 'trial' ? [0] : [0, 1, 2, 4, 5, 3];
    this.cars.forEach((c, i) => {
      const g = slots[i], p = this.tr.at(this.tr.L - 7 - g * 5.2, g % 2 ? -3.2 : 3.2); c.place(p.x, p.y, p.z, p.a); this.tr.near(p.x, p.y, -1, c.near); c.gz = c.z = this.tr.ground(c.near.s, c.near.off);
      Object.assign(c, { gate: 0, gates: 0, rings: 0, lap: 0, lapT: 0, lapTimes: [], best: Infinity, total: 0, done: false, place_: i + 1, wrong: 0, ps: c.near.s, isPlayer: c === this.player, meter: 0 });
      c.ai = c.isPlayer ? null : new Driver(c, this.tr, i + 1 + this.seed * .37, lv.pace[i] ?? 1);
    });
    this.band = lv.band; this.wait = lv.wait; this.want = lv.want; if (this.player) { const a = this.mode === 'trial' ? LEVELS.race.assist : lv.assist; this.assist = new Assist(this.player, this.tr, new Driver(this.player, this.tr, 0, 1).v, a); } this.gateLen = this.tr.L / this.tr.gates; this.rank();
  }
  shuffle(a) { let s = this.seed * 9301 + 49297; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
  score(c) { let into = c.near.s - ((c.gates - 1 + this.tr.gates * 9) % this.tr.gates) * this.gateLen; if (into < -this.tr.L / 2) into += this.tr.L; if (into > this.tr.L / 2) into -= this.tr.L; return c.done ? 1e6 - c.total : c.gates * this.gateLen + clamp(into, -this.gateLen, this.gateLen); }
  rank() { this.order = [...this.cars].sort((a, b) => this.score(b) - this.score(a)); this.order.forEach((c, i) => c.pos = i + 1); }
  emit(type, car, data) { this.ev.push({ type, car, data }); }
  /** rocket start: a fresh press in the last half second before GO */
  press() { if (this.state === 'count' && this.player) { if (this.clock > -.55) this.rocket = 'ok'; else if (this.clock > -1.6 && this.rocket !== 'ok') this.rocket = 'early'; } }
  step(dt) {
    this.t += dt; const before = this.clock; this.clock += dt; const live = this.clock >= 0;
    if (this.state === 'count') {
      for (const k of [3, 2, 1]) if (before < -k && this.clock >= -k) this.emit('count', null, k);
      if (live) { this.state = 'run'; this.emit('go'); if (this.rocket === 'ok') { this.player.fire(1.0, 'rocket'); this.player.meter = 1 / SEGMENTS; } for (const c of this.cars) if (c.ai && Math.sin(c.idx * 7 + this.seed) > .35) c.fire(.7, 'boost'); }
    }
    const lead = this.player && !this.player.done ? this.score(this.player) : this.score(this.order[0]);
    for (const c of this.cars) {
      if (c.ai) { const w = this.player ? this.want[c.idx] * Math.min(1, Math.max(0, this.clock) / 18) : 0, g = lead + w - this.score(c), m = clamp(g / 50, -1, 1); let k = 1 + m * this.band; if (this.player) { c.adj = clamp((c.adj ?? 1) + m * dt * .17, 1 - this.wait, 1 + this.band); k = clamp(c.adj + m * .16, 1 - this.wait, 1 + this.band); } c.ai.drive(dt, this.cars, k); if (this.state === 'count') { c.in.gas = 0; } }
      else if (this.assist && !this.o.raw) this.assist.apply(this.o.auto);
      c.step(dt, this.tr, live);
    }
    for (let k = 0; k < 2; k++) for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) collide(this.cars[i], this.cars[j]);
    for (const c of this.cars) { this.tr.near(c.x, c.y, c.near.i, c.near); if (live) { this.gates(c, dt); this.pads(c); this.hoops(c); this.pickups(c); this.rescue(c, dt); } }
    for (const c of this.caps) if (c.t > 0) c.t -= dt;
    this.zones = this.zones.filter(z => (z.t -= dt) > 0);
    for (const c of this.cars) for (const z of this.zones) if (z.owner !== c.idx && c.slowT <= 0 && Math.hypot(c.x - z.x, c.y - z.y) < z.r + .8 && Math.abs(c.z - z.z) < 3 && !(c.immune > this.t)) { c.immune = this.t + 2.4; if (c.bubbleT > 0) { c.bubbleT = 0; this.emit('pop', c); } else { c.slowT = PICK.confettiSlow; c.boostT = 0; this.emit('confettied', c); } }
    for (const c of this.cars) { for (const e of c.ev) this.emit(e, c); c.ev.length = 0; }
    this.rank();
  }
  gates(c, dt) {
    const s = c.near.s, L = this.tr.L; let d = s - c.ps; if (d > L / 2) d -= L; if (d < -L / 2) d += L; const from = c.ps; c.ps = s; if (!c.done) c.lapT += dt * (c.lap > 0 ? 1 : 0), c.total = this.clock;
    if (d > 0 && d < 12) { const g = c.gate * this.gateLen; let rel = g - from; if (rel < 0) rel += L; if (rel <= d || (rel === 0)) { c.gates++; if (c.gate === 0) this.line(c, (d - rel) / Math.max(1e-6, d) * dt); c.gate = (c.gate + 1) % this.tr.gates; } }
    const dot = Math.cos(c.a) * this.tr.tx[c.near.i] + Math.sin(c.a) * this.tr.ty[c.near.i]; c.wrong = dot < -.35 && c.vf > 3 ? c.wrong + dt : 0;
  }
  line(c, extra) {
    if (c.done) return; if (c.lap > 0) { const t = c.lapT - extra; c.lapTimes.push(t); const best = t < c.best; if (best) c.best = t; this.emit('lap', c, { t, best, n: c.lap }); c.lapT = extra; } else { c.lapT = extra; this.emit('start', c); }
    c.lap++;
    if (c.lap > this.laps && this.mode !== 'attract') { c.done = true; c.total = this.clock - extra; c.finish = ++this.finishers; this.emit('finish', c, { pos: c.finish }); if (c === this.player) { this.state = 'over'; c.ai = new Driver(c, this.tr, 3, .8); } }
    else if (c.lap === this.laps && this.laps > 1) this.emit('lastlap', c);
  }
  pads(c) { for (const p of this.tr.pads) { const dx = c.x - p.x, dy = c.y - p.y; if (dx * dx + dy * dy > 16) continue; const u = dx * Math.cos(p.a) + dy * Math.sin(p.a), v = -dx * Math.sin(p.a) + dy * Math.cos(p.a); if (Math.abs(u) < 3.2 && Math.abs(v) < 2.5 && !c.fly && !(c.padT > this.t)) { c.padT = this.t + 1; c.fire(1.05, 'pad'); } } }
  /** flying through a hoop feeds the boost bar */
  hoops(c) { if (c.mode !== 'plane') return; for (const [i, h] of this.tr.rings.entries()) { const dx = c.x - h.x, dy = c.y - h.y, u = dx * Math.cos(h.a) + dy * Math.sin(h.a); if (Math.abs(u) > 1.6 || c.hoop === i && this.t - c.hoopT < 5) continue; const v = -dx * Math.sin(h.a) + dy * Math.cos(h.a); if (Math.hypot(v, c.z + .8 - h.z) < h.r) { c.hoop = i; c.hoopT = this.t; c.rings++; c.meter = Math.min(1, c.meter + .14); c.fire(.55, 'hoop'); this.emit('ring', c, { i }); } } }
  pickups(c) {
    if (c.done) return; for (const k of this.caps) if (k.t <= 0 && Math.hypot(c.x - k.x, c.y - k.y) < 2.5 && Math.abs(c.z + .8 - k.z) < 3.4) {
      k.t = PICK.respawn; this.emit('pick', c, { kind: k.kind, x: k.x, y: k.y, z: k.z });
      if (k.kind === 'turbo') { c.meter = Math.min(1, c.meter + 1 / SEGMENTS); c.fire(1.2, 'turbo'); }
      if (k.kind === 'grip') c.gripT = PICK.grip; if (k.kind === 'bubble') c.bubbleT = PICK.bubble;
      if (k.kind === 'confetti') { const x = c.x - Math.cos(c.a) * 4.6, y = c.y - Math.sin(c.a) * 4.6; this.zones.push({ x, y, z: c.z, r: 3, t: PICK.confettiLife, life: PICK.confettiLife, owner: c.idx }); }
      break;
    }
  }
  rescue(c, dt) { c.away = c.near.d > this.tr.wallA[c.near.i] + (c.mode === 'plane' ? 22 : 3) ? (c.away || 0) + dt : 0; if (c.ai && !c.done) { const q = this.score(c); if (q > (c.far ?? -1e9) + 2) { c.far = q; c.farT = 0; } else if ((c.farT = (c.farT || 0) + dt) > 5) { c.farT = 0; this.reset(c); return; } } if (c.stuck > 2.6 || c.away > .4) this.reset(c); }
  reset(c) { const s = c.near.s, off = clamp(c.near.off, -3, 3), p = this.tr.at(s + 1, off), m = c.meter, keep = c.near.i, air = this.tr.typeAt(s + 1) === AIR; c.place(p.x, p.y, air ? p.z : this.tr.ground(s + 1, off), p.a, air ? 'plane' : 'car'); c.near.i = keep; if (air) { c.vf = 20; c.vx = Math.cos(p.a) * 20; c.vy = Math.sin(p.a) * 20; } c.meter = m; c.ghostT = 1.6; c.resets = (c.resets || 0) + 1; this.emit('reset', c); }
}
