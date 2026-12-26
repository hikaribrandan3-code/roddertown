// World renderer: streams the baked town tiles, then draws cars, props and effects in depth order.
import { GL } from './gl.js'; import { FX, TINT } from './fx.js'; import { img, json, drop } from './assets.js'; import { clamp, wrapA, TAU } from './track.js';
const CELL = 192, CM = 160 / 26, DIRS = 32, TILE = 1024;
const GLOWS = [ // neon that hums: x, y, z, size, colour
  [96, 42.5, 5.5, 13, 1, .62, .2], [69.5, 35.2, 4.8, 17, 1, .32, .22], [112, 40.8, 4.4, 8, .5, .7, 1], [135.6, 40.8, 4.1, 8, 1, .7, .3], [153, 42.3, 5, 15, 1, .72, .3], [111.5, 58.2, 11.3, 9, 1, .3, .25], [134, 57, 8, 9, 1, .4, .3], [94, 130.4, 7.5, 8, .4, 1, .9], [176, 111, 5.7, 14, 1, .4, .3], [147.3, 113, 7.4, 17, 1, .7, .25], [16.6, 101, 7.4, 17, 1, .7, .25], [79.5, 131.8, 5.2, 9, 1, .4, .3]];
export class Renderer {
  constructor(canvas, track) {
    this.gl = new GL(canvas); this.tr = track; this.e = track.elev * Math.PI / 180; this.ky = Math.sin(this.e); this.kz = Math.cos(this.e); this.P = track.ppm; this.W = track.W * this.P; this.H = track.H * this.ky * this.P;
    this.cam = { x: 0, y: 0, z: 14, vx: 0, vy: 0, shake: 0, ready: false }; this.fx = new FX(); this.tiles = new Map(); this.sheets = new Map(); this.quality = 1; this.dpr = 1; this.t = 0; this.reduced = false; this.occ = []; this.skidPrev = new Map();
    this.sea = Array.from({ length: 46 }, () => { const y = Math.random() * track.H; return [0, y, Math.random() * 9, Math.random()]; });
    const S = [...track.shore].sort((a, b) => a[1] - b[1]); for (const s of this.sea) { let i = 0; while (i < S.length - 2 && S[i + 1][1] < s[1]) i++; const t = clamp((s[1] - S[i][1]) / (S[i + 1][1] - S[i][1] || 1), 0, 1), x = S[i][0] + (S[i + 1][0] - S[i][0]) * t; s[0] = x + 2 + Math.random() * Math.max(4, 218 - x); }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.gl.init(); this.gl.texs.clear(); this.gl.bytes = 0; this.tiles.clear(); const ids = [...this.sheets.keys()]; this.sheets.clear(); this.boot(); ids.forEach(k => { const [c, i] = k.split(':'); this.loadCar(c, +i); }); });
  }
  sx(x) { return x * this.P; } sy(y, z = 0) { return (this.tr.H - y) * this.ky * this.P - z * this.kz * this.P; }
  async boot() {
    const [low, fx, meta] = await Promise.all([img('world/low.webp'), img('fx.webp'), json('world/occ.json')]); this.low = this.gl.texture(low); this.fxT = this.gl.texture(fx, false); drop('world/low.webp'); drop('fx.webp'); this.occMeta = meta;
    this.occT = null; img('world/occ.webp').then(i => { drop('world/occ.webp'); this.occT = this.gl.texture(i); });
  }
  setQuality(q) { this.quality = q; this.fx.scale = q >= 1 ? 1 : q >= .7 ? .7 : .45; if (q < .5) { for (const [k, t] of this.tiles) if (t && t.t) this.gl.free(t); this.tiles.clear(); } }
  async loadCar(id, ci, steer = false) { const k = `${id}:${ci}`; let s = this.sheets.get(k); if (!s) { s = {}; this.sheets.set(k, s); s.p = img(`cars/${id}_${ci}.webp`).then(i => { drop(`cars/${id}_${ci}.webp`); s.a = this.gl.texture(i); }, e => { this.sheets.delete(k); throw e; }); } if (steer && !s.q) s.q = img(`cars/${id}_${ci}_st.webp`).then(i => { drop(`cars/${id}_${ci}_st.webp`); s.b = this.gl.texture(i); }).catch(() => {}); await s.p; }
  freeCars(keep) { for (const [k, s] of this.sheets) if (!keep.has(k) && s.a) { this.gl.free(s.a); this.gl.free(s.b); this.sheets.delete(k); } }
  /** stream full-resolution tiles near the camera, nearest first */
  stream(x0, y0, x1, y1) {
    if (this.quality < .5) return; const nx = Math.ceil(this.W / TILE), ny = Math.ceil(this.H / TILE); let busy = 0; for (const t of this.tiles.values()) if (t === 1) busy++;
    if (busy > 3) return; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let best = null, bd = 1e18;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (this.tiles.has(k)) continue; const d = (Math.max(0, Math.abs((i + .5) * TILE - cx) - TILE / 2)) ** 2 + (Math.max(0, Math.abs((j + .5) * TILE - cy) - TILE / 2)) ** 2; if (d < bd) { bd = d; best = [k, i, j]; } }
    if (best) { const [k, i, j] = best, p = `world/t_${i}_${j}.webp`; this.tiles.set(k, 1); img(p).then(m => { drop(p); if (this.lost) return; const t = this.gl.texture(m); t.i = i; t.j = j; this.tiles.set(k, t); }).catch(() => { setTimeout(() => this.tiles.delete(k), 4000); }); }
  }
  get tilesReady() { let n = 0; for (const t of this.tiles.values()) if (t !== 1) n++; return n; }
  /** how much world to show. Portrait gets a taller forward view instead of a squashed one. */
  view(w, h, inset) { const land = w > h, uh = h - inset.b - inset.t; let z = land ? Math.min(w / 56, uh / (35 * this.ky)) : Math.min(w / 36.5, uh / (44 * this.ky)); z = clamp(z, 8.5, land ? 21 : 17); return Math.max(z, h / (this.tr.H * this.ky), w / this.tr.W); }
  follow(c, dt, w, h, inset, alpha) {
    const cam = this.cam, land = w > h, x = c.px + (c.x - c.px) * alpha, y = c.py + (c.y - c.py) * alpha, base = this.view(w, h, inset), sp = Math.hypot(c.vx, c.vy);
    const tz = base * (1 - .07 * clamp(sp / 26, 0, 1) - (c.boostT > 0 ? .055 : 0)); const uw = w - inset.l - inset.r, uh = h - inset.t - inset.b, hx = uw / 2 / tz, hy = uh / 2 / tz / this.ky;
    const lx = clamp(c.vx * (land ? .62 : .46), -hx * .56, hx * .56), ly = clamp(c.vy * (land ? .56 : .80), -hy * .52, hy * .52);
    if (!cam.ready) { cam.x = x + lx; cam.y = y + ly; cam.lx = lx; cam.ly = ly; cam.z = tz; cam.ready = true; }
    const k = 1 - Math.exp(-dt * 2.6); cam.lx += (lx - cam.lx) * k; cam.ly += (ly - cam.ly) * k; cam.x = x + cam.lx; cam.y = y + cam.ly; cam.z += (tz - cam.z) * (1 - Math.exp(-dt * 2.2)); cam.shake *= Math.exp(-dt * 7);
  }
  draw(race, dt, alpha, css, inset, o = {}) {
    if (this.lost || !this.low) return; const g = this.gl, F = this.fxT, dpr = this.dpr, w = Math.round(css.w * dpr), h = Math.round(css.h * dpr), cam = this.cam; this.t += dt;
    const z = cam.z * dpr / this.P, hw = w / 2 / z, hh = h / 2 / z, ox = (inset.l - inset.r) / 2 * dpr, oy = (inset.t - inset.b) / 2 * dpr; let cx = this.sx(cam.x), cy = this.sy(cam.y); if (cam.shake > .02 && !this.reduced) { cx += Math.sin(this.t * 71) * cam.shake * 7; cy += Math.cos(this.t * 83) * cam.shake * 7; }
    cx = clamp(cx, hw + ox / z, Math.max(hw + ox / z, this.W - hw + ox / z)); cy = clamp(cy, hh + oy / z, Math.max(hh + oy / z, this.H - hh + oy / z)); this.vc = { cx, cy, z, ox, oy, w, h, dpr };
    g.begin(w, h, cx, cy, z, ox, oy); const x0 = cx - hw - ox / z - 8, x1 = cx + hw - ox / z + 8, y0 = cy - hh - oy / z - 8, y1 = cy + hh - oy / z + 8, see = (x, y, r) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r; this.stream(x0, y0, x1, y1);
    // 1. ground: low-res safety net, then crisp tiles
    g.rect(this.low, 0, 0, this.W, this.H, 0, 0, this.low.w, this.low.h, 1, 1, 1, 1); for (const t of this.tiles.values()) if (t !== 1) { const tx = t.i * TILE, ty = t.j * TILE; if (tx < x1 && tx + t.w > x0 && ty < y1 && ty + t.h > y0) g.rect(t, tx, ty, t.w, t.h, 0, 0, t.w, t.h, 1, 1, 1, 1); }
    const P = this.P, cell = (i, j = 0) => [i * 96, j * 96], glow = cell(12), soft = cell(13), ringC = cell(14), bub = cell(15), W0 = 4 * 96 * 0;
    const G = (x, y, zz, size, u, r, gg, b, a, rot = 0, sq = 1) => g.spr(F, this.sx(x), this.sy(y, zz), size * P, size * P * sq, rot, u[0] + 1, u[1] + 1, 94, 94, r, gg, b, a);
    // sea glints
    for (const s of this.sea) { const q = Math.sin(this.t * 1.7 + s[2]) ** 9; if (q > .05 && see(this.sx(s[0]), this.sy(s[1]), 40)) G(s[0], s[1], 0, 1.4 * q + .3, cell(11), .9 * q, .95 * q, q, 0); }
    // 2. rubber on the road
    for (const s of this.fx.sk) if (s) { const a = s[5] * clamp(1 - s[6] / 14, 0, 1); if (a <= .01) continue; const ax = this.sx(s[0]), ay = this.sy(s[1]), bx = this.sx(s[2]), by = this.sy(s[3]); if (!see(ax, ay, 60)) continue; const dx = bx - ax, dy = by - ay, m = Math.hypot(dx, dy) || 1, nx = -dy / m * s[4] * P / 2, ny = dx / m * s[4] * P / 2; g.quad(F, ax + nx, ay + ny, bx + nx, by + ny, bx - nx, by - ny, ax - nx, ay - ny, 1290, 40, 8, 8, .10 * a, .09 * a, .11 * a, a); }
    // 3. boost pads breathe
    for (const p of this.tr.pads) { const X = this.sx(p.x), Y = this.sy(p.y); if (!see(X, Y, 160)) continue; const q = .5 + .5 * Math.sin(this.t * 6 + p.x), c = Math.cos(p.a), s = Math.sin(p.a); G(p.x, p.y, 0, 9, glow, .55 * q + .12, .32 * q + .07, .05, 0, 0, .7); for (let i = 0; i < 3; i++) { const f = ((this.t * 1.6 + i / 3) % 1), u = -2.1 + f * 4.2, a = Math.sin(f * Math.PI) * .55, wx = v => this.sx(p.x + c * v[0] - s * v[1]), wy = v => this.sy(p.y + s * v[0] + c * v[1]), A = [u - .5, -1.1], B = [u, -1.1], C = [u + .7, 0], D = [u + .2, 0], A2 = [u - .5, 1.1], B2 = [u, 1.1]; g.quad(F, wx(A), wy(A), wx(B), wy(B), wx(C), wy(C), wx(D), wy(D), 1290, 40, 8, 8, a, a * .8, a * .35, 0); g.quad(F, wx(A2), wy(A2), wx(B2), wy(B2), wx(C), wy(C), wx(D), wy(D), 1290, 40, 8, 8, a, a * .8, a * .35, 0); } }
    if (race) {
      // confetti zones
      for (const q of race.zones) { const X = this.sx(q.x), Y = this.sy(q.y); if (!see(X, Y, 120)) continue; const f = Math.min(1, q.t * 1.5, (q.life - q.t) * 5); G(q.x, q.y, 0, q.r * 2.7, soft, .95 * .32 * f, .8 * .32 * f, .5 * .32 * f, .32 * f, 0, .77); for (let i = 0; i < 30; i++) { const a = i * 2.399, r = q.r * Math.sqrt((i + .5) / 30) * 1.05, zz = .1 + .12 * Math.abs(Math.sin(this.t * 5 + i)); G(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, zz, .72, cell(6 + i % 4), f, f, f, f, a + this.t * (i % 2 ? .7 : -.7)); } }
      // player marker on the road
      const pl = o.focus; if (pl && !o.attract) { const X = pl.px + (pl.x - pl.px) * alpha, Y = pl.py + (pl.y - pl.py) * alpha; G(X, Y, 0, 6.6, ringC, .55, .5, .36, .16, 0, .77); }
    }
    // 4. depth-sorted cars, caps, tall scenery and particles
    const L = this.list ||= []; L.length = 0;
    if (race) { for (const c of race.cars) L.push([c.py + (c.y - c.py) * alpha, 0, c]); for (const c of race.caps) if (see(this.sx(c.x), this.sy(c.y), 90)) L.push([c.y, 1, c]); if (o.ghost) L.push([o.ghost.y + .01, 3, o.ghost]); }
    if (this.occT) for (const q of this.occMeta) if (q.x < x1 && q.x + q.w > x0 && q.y < y1 && q.y + q.h > y0) L.push([q.b, 2, q]);
    // smoke stays under the cars so nobody loses sight of theirs
    for (const p of this.fx.p) L.push([p.y + (p.k === 0 ? 3 : -1.2), 4, p]); L.sort((a, b) => b[0] - a[0]);
    const foc = o.focus, fx_ = foc ? this.sx(foc.x) : 0, fy_ = foc ? this.sy(foc.y, .6) : 0;
    for (const [, k, q] of L) {
      if (k === 0) this.car(q, alpha, q === foc); else if (k === 3) this.sheet(q.id, q.ci, q.x, q.y, q.a, 0, .36, 0);
      else if (k === 1) { if (q.t > 0) { if (q.t < .35) { const f = 1 - q.t / .35; G(q.x, q.y, .9, 2.6 * f, cell((q.i * 3) % 16, 1 + ['turbo', 'grip', 'bubble', 'confetti'].indexOf(q.kind)), f, f, f, f); } continue; } const fr = ((this.t * 9 + q.i * 2) | 0) % 16, bob = Math.sin(this.t * 3 + q.i) * .12; G(q.x + .55, q.y + .42, 0, 2.7, soft, 0, 0, 0, .42, 0, .7); g.spr(F, this.sx(q.x), this.sy(q.y, .55 + bob), 96 * P * .031, 96 * P * .031, 0, fr * 96 + 1, (1 + ['turbo', 'grip', 'bubble', 'confetti'].indexOf(q.kind)) * 96 + 1, 94, 94, 1, 1, 1, 1); }
      else if (k === 2) { let a = 1; if (foc && q.b < foc.y && fx_ > q.x - 20 && fx_ < q.x + q.w + 20 && fy_ > q.y - 20 && fy_ < q.y + q.h + 20) a = .5; q.a = q.a === undefined ? 1 : q.a + (a - q.a) * Math.min(1, dt * 10); g.rect(this.occT, q.x, q.y, q.w, q.h, q.u, q.v, q.w, q.h, q.a, q.a, q.a, q.a); }
      else { const f = q.t / q.l, X = this.sx(q.x), Y = this.sy(q.y, q.z); if (!see(X, Y, 80)) continue; const s = (q.s0 + (q.s1 - q.s0) * Math.sqrt(f)) * P, T = TINT[q.tint] || TINT[0]; let a = q.a * (q.k === 3 ? Math.min(1, (1 - f) * 4) : 1 - f * f);
        if (q.k === 0) { a *= Math.min(1, f * 9 + .3); const br = a * (q.tint === 0 ? 1.14 : 1.05); g.spr(F, X, Y, s, s, q.r, q.f * 96 + 1, 1, 94, 94, T[0] * br, T[1] * br, T[2] * br, a); } else if (q.k === 1) g.spr(F, X, Y, s, s, q.r, 11 * 96 + 1, 1, 94, 94, T[0] * a, T[1] * a, T[2] * a, 0); else if (q.k === 2) g.spr(F, X, Y, s, s, q.r, 10 * 96 + 1, 1, 94, 94, a, a, a, a); else if (q.k === 3) g.spr(F, X, Y, s, s * (.25 + .75 * Math.abs(Math.cos(q.r * 1.7 + q.flat))), q.r, (6 + q.f) * 96 + 1, 1, 94, 94, a, a, a, a); else g.spr(F, X, Y, s, s * .77, 0, ringC[0] + 1, 1, 94, 94, T[0] * a, T[1] * a, T[2] * a, 0); }
    }
    // 5. neon hum, drifting cloud shadows, gulls
    for (const n of GLOWS) { const X = this.sx(n[0]), Y = this.sy(n[1], n[2]); if (!see(X, Y, 300)) continue; const q = .13 + .035 * Math.sin(this.t * 2.2 + n[0]) + (Math.sin(this.t * 31 + n[1]) > .97 ? -.06 : 0); g.spr(F, X, Y, n[3] * P, n[3] * P * .62, 0, glow[0] + 1, 1, 94, 94, n[4] * q, n[5] * q, n[6] * q, 0); }
    if (this.quality >= .7) { for (let i = 0; i < 4; i++) { const X = ((this.t * 34 + i * 1900) % (this.W + 2400)) - 1200, Y = (i * 977 % this.H); if (see(X, Y, 1000)) { g.spr(F, X, Y, 1500, 800, .2, soft[0] + 1, 1, 94, 94, .01, .015, .03, .11); g.spr(F, X + 420, Y + 130, 1100, 620, -.1, soft[0] + 1, 1, 94, 94, .01, .015, .03, .09); } } this.gulls(g, F, see); }
    if (o.focus && o.focus.boostT > 0 && !this.reduced) this.streaks(g, F, o.focus, hw, hh, cx, cy, z); g.flush();
  }
  gulls(g, F, see) { for (let i = 0; i < 5; i++) { const t = this.t * .11 + i * .7, x = this.sx(196 + Math.cos(t * 1.3 + i) * 22 - i * 5), y = this.sy(64 + Math.sin(t) * 52, 14), fl = Math.sin(this.t * 7 + i * 2) * (Math.sin(this.t * .8 + i) > 0 ? 1 : .15), d = Math.cos(t * 1.3 + i + 1.57) > 0 ? 1 : -1; if (!see(x, y, 60)) continue; g.spr(F, x + 90, y + 190, 40, 16, 0, 13 * 96 + 1, 1, 94, 94, 0, 0, 0, .22); for (const s of [1, -1]) g.quad(F, x, y - 4, x + s * 11, y - 9 - fl * 9, x + s * 25, y - 2 - fl * 15, x + s * 9, y - 1 - fl * 6, 1290, 40, 8, 8, 1, .99, .95, 1); g.spr(F, x + d * 3, y - 1, 15, 6, d * .1, 1290, 40, 8, 8, 1, .99, .95, 1); g.spr(F, x + d * 11, y - 1, 5, 2.5, 0, 1290, 40, 8, 8, .98, .62, .15, 1); } }
  streaks(g, F, c, hw, hh, cx, cy, z) { const a = Math.atan2(-c.vy * this.ky, c.vx), ca = Math.cos(a), sa = Math.sin(a), R = Math.hypot(hw, hh); for (let i = 0; i < 16; i++) { const o = (((i * .618 + .13) % 1) - .5) * 2, side = o * R * .95, f = ((this.t * 2.3 + i * .37) % 1), u = R * (1 - 2 * f); if (Math.abs(o) < .3) continue; const x = cx + ca * u - sa * side, y = cy + sa * u + ca * side, al = .55 * Math.sin(f * Math.PI) * Math.min(1, c.boostT * 3); g.spr(F, x, y, 230 / z * this.dpr * .6, 5 / z * this.dpr, a, 12 * 96 + 1, 1, 94, 94, al, al * .95, al * .8, 0); } }
  sheet(id, ci, x, y, a, st, al, zz, flash = 0) {
    const s = this.sheets.get(`${id}:${ci}`); if (!s || !s.a) return false; const f = ((a / TAU * DIRS) % DIRS + DIRS) % DIRS, d = Math.round(f) % DIRS, res = wrapA(a - d * TAU / DIRS); let t = s.a, r = d >> 3; const c = d & 7; if (st && s.b) { t = s.b; r += st < 0 ? 4 : 0; }
    this.gl.spr(t, this.sx(x), this.sy(y, zz), CM * this.P, CM * this.P, -res * .92, c * CELL + .5, r * CELL + .5, CELL - 1, CELL - 1, al * (1 + flash), al * (1 + flash), al * (1 + flash), al); return true;
  }
  car(c, alpha, me) {
    const x = c.px + (c.x - c.px) * alpha, y = c.py + (c.y - c.py) * alpha, a = c.pa + wrapA(c.a - c.pa) * alpha, g = this.gl, F = this.fxT, P = this.P, X = this.sx(x), Y = this.sy(y); const blink = c.ghostT > 0 && Math.sin(this.t * 26) > 0 ? .45 : 1, hop = c.hop > 0 ? Math.sin(c.hop / .22 * Math.PI) * .35 : 0;
    const fx = Math.cos(a), fy = Math.sin(a), flame = () => { if (c.boostT > 0) for (const s of [.42, -.42]) { const bx = x - fx * 2.55 - fy * s, by = y - fy * 2.55 + fx * s, L = (1.5 + .5 * Math.sin(this.t * 60 + s * 9)) * Math.min(1, c.boostT * 4), ang = Math.atan2(-fy * this.ky, fx); g.spr(F, this.sx(bx - fx * L * .3), this.sy(by - fy * L * .3, .45), 2.0 * L * P * .8, 1.5 * P * .8, ang, 4 * 96 + 1, 1, 94, 94, 1, 1, 1, .85); g.spr(F, this.sx(bx), this.sy(by, .45), 3.4 * P, 3.4 * P, 0, 12 * 96 + 1, 1, 94, 94, .5, .25, .06, 0); } };
    if (fy > 0) { this.body(c, x, y, a, blink, hop, me); flame(); } else { flame(); this.body(c, x, y, a, blink, hop, me); }
    if (c.gripT > 0) { const q = Math.min(1, c.gripT) * (.35 + .15 * Math.sin(this.t * 9)); g.spr(F, X, Y - 6, 6.4 * P, 4.9 * P, 0, 14 * 96 + 1, 1, 94, 94, .3 * q, q, .8 * q, 0); }
    if (c.bubbleT > 0) { const q = Math.min(1, c.bubbleT * 2) * (c.bubbleT < 1.6 && Math.sin(this.t * 18) > .2 ? .5 : 1), w = 1 + .03 * Math.sin(this.t * 5); g.spr(F, X, Y - .6 * P * this.kz, 6.3 * P * w, 6.0 * P / w, 0, 15 * 96 + 1, 1, 94, 94, q, q, q, q); }
    if (c.slowT > 0) for (let i = 0; i < 6; i++) { const t = this.t * 4 + i * 1.05; g.spr(F, X + Math.cos(t) * 46, Y - 34 + Math.sin(t) * 15, 17, 17, t, (6 + i % 4) * 96 + 1, 1, 94, 94, 1, 1, 1, 1); }
  }
  body(c, x, y, a, blink, hop, me) { const wob = c.slowT > 0 ? Math.sin(this.t * 14) * .10 : 0, st = me && Math.abs(c.st) > .3 ? c.st : 0; this.sheet(c.id, c.ci || 0, x, y, a + wob, st, blink, hop, c.boostT > 0 ? .06 : 0); }
  /** per-step effects for one car: smoke, sparks, dust, rubber */
  trail(c, dt) {
    if (!this.on(c)) { this.skidPrev.delete(c.idx); return; } const fx = Math.cos(c.a), fy = Math.sin(c.a), R = Math.random, soft = c.surf === 'grass' || c.surf === 'sand', slide = (c.drift || c.slip > 4.2 || (c.in.brake > .5 && c.vf > 12)) && !soft, w = [[-1.35, .85], [-1.35, -.85]].map(([u, v]) => [c.x + fx * u - fy * v, c.y + fy * u + fx * v]);
    const pv = this.skidPrev.get(c.idx); if (slide && c.hop <= 0) { if (pv) for (let i = 0; i < 2; i++) this.fx.skid(pv[i][0], pv[i][1], w[i][0], w[i][1], .34, .42); this.skidPrev.set(c.idx, w); } else this.skidPrev.delete(c.idx);
    if (slide) { const lvl = c.charge >= 1 ? 2 : c.charge >= .5 ? 1 : 0; for (const p of w) { if (R() < .62 * this.fx.scale + .1) this.fx.smoke(p[0], p[1], c.vx, c.vy, c.drift ? 1.12 : .8, 0); if (lvl && R() < .7) this.fx.spark(p[0], p[1], c.vx, c.vy, lvl); } }
    if (soft && c.vf > 5 && R() < .4) this.fx.dust(w[0][0], w[0][1], c.vx, c.vy, c.surf === 'sand'); if (soft && c.vf > 5 && R() < .4) this.fx.dust(w[1][0], w[1][1], c.vx, c.vy, c.surf === 'sand');
    if (c.boostT > 0 && R() < .5) this.fx.smoke(c.x - fx * 2.8, c.y - fy * 2.8, 0, 0, .55, 2);
  }
  on(c) { const v = this.vc; if (!v) return false; return Math.abs(this.sx(c.x) - v.cx) < v.w / v.z / 2 + 120 && Math.abs(this.sy(c.y) - v.cy) < v.h / v.z / 2 + 160; }
  /** world position -> css px on screen */
  toScreen(x, y, z = 0) { const v = this.vc; if (!v) return { x: 0, y: 0 }; return { x: ((this.sx(x) - v.cx) * v.z + v.w / 2 + v.ox) / v.dpr, y: ((this.sy(y, z) - v.cy) * v.z + v.h / 2 + v.oy) / v.dpr }; }
}
