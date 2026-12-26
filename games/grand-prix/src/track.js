// Circuit geometry: nearest-point queries, collision field, surfaces and checkpoints.
export const TAU = Math.PI * 2;
export const wrapA = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class Track {
  constructor(d) {
    Object.assign(this, { W: d.world[0], H: d.world[1], elev: d.elev, ppm: d.ppm, half: d.half, run: d.run, L: d.length, pads: d.pads, caps: d.caps, solids: d.solids, fore: d.forecourt, shore: d.shore, gates: d.checkpoints });
    const n = this.n = d.center.length / 2; this.ds = this.L / n;
    this.cx = new Float32Array(n); this.cy = new Float32Array(n); this.line = Float32Array.from(d.line);
    this.tx = new Float32Array(n); this.ty = new Float32Array(n); this.lx = new Float32Array(n); this.ly = new Float32Array(n); this.k = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.cx[i] = d.center[i * 2]; this.cy[i] = d.center[i * 2 + 1]; }
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n, b = (i + 1) % n, x = this.cx[b] - this.cx[a], y = this.cy[b] - this.cy[a], m = Math.hypot(x, y);
      this.tx[i] = x / m; this.ty[i] = y / m;
    }
    for (let i = 0; i < n; i++) { this.lx[i] = this.cx[i] - this.ty[i] * this.line[i]; this.ly[i] = this.cy[i] + this.tx[i] * this.line[i]; }
    // racing-line curvature, smoothed over ~8 m
    const raw = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = (i + n - 4) % n, q = (i + 4) % n, ax = this.lx[i] - this.lx[p], ay = this.ly[i] - this.ly[p], bx = this.lx[q] - this.lx[i], by = this.ly[q] - this.ly[i];
      raw[i] = wrapA(Math.atan2(by, bx) - Math.atan2(ay, ax)) / ((Math.hypot(ax, ay) + Math.hypot(bx, by)) / 2);
    }
    for (let i = 0; i < n; i++) { let s = 0; for (let j = -3; j <= 3; j++) s += raw[(i + j + n) % n]; this.k[i] = s / 7; }
    this.wall = this.half + this.run;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of this.fore) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    this.fb = [x0 - 3, y0 - 3, x1 + 3, y1 + 3];
  }
  /** nearest centre-line point. hint = previous index; result written into o {i,s,off,d} */
  near(x, y, hint, o) {
    const n = this.n; let bi = 0, bd = 1e18;
    if (hint >= 0) { for (let j = -10; j <= 10; j++) { const i = (hint + j + n) % n, d = (this.cx[i] - x) ** 2 + (this.cy[i] - y) ** 2; if (d < bd) { bd = d; bi = i; } } }
    if (hint < 0 || bd > 200) { bd = 1e18; for (let i = 0; i < n; i++) { const d = (this.cx[i] - x) ** 2 + (this.cy[i] - y) ** 2; if (d < bd) { bd = d; bi = i; } } }
    const dx = x - this.cx[bi], dy = y - this.cy[bi], u = dx * this.tx[bi] + dy * this.ty[bi], v = -dx * this.ty[bi] + dy * this.tx[bi];
    o.i = bi; o.off = v; o.d = Math.abs(v); let s = bi * this.ds + clamp(u, -this.ds, this.ds); if (s < 0) s += this.L; if (s >= this.L) s -= this.L; o.s = s; return o;
  }
  /** signed distance to the forecourt polygon, + inside */
  foreD(x, y) {
    const b = this.fb; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return -3;
    const P = this.fore; let c = false, m = 1e9;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
      const ex = xj - xi, ey = yj - yi, t = clamp(((x - xi) * ex + (y - yi) * ey) / (ex * ex + ey * ey), 0, 1); m = Math.min(m, Math.hypot(x - xi - ex * t, y - yi - ey * t));
    }
    return c ? m : -m;
  }
  /** distance to the nearest barrier, + inside the drivable area */
  sd(x, y, hint) { const o = this.near(x, y, hint, this._o ||= {}); return Math.max(this.wall - o.d, this.foreD(x, y)); }
  /** 'road' | 'court' | 'grass' | 'sand' */
  surface(x, y, d) { if (d <= this.half + .5) return 'road'; if (this.foreD(x, y) > 0) return 'court'; return x > 170 && y < 95 ? 'sand' : 'grass'; }
  at(s, off = 0) { const f = ((s % this.L) + this.L) % this.L / this.ds, i = Math.floor(f) % this.n, j = (i + 1) % this.n, t = f - Math.floor(f), tx = this.tx[i] + (this.tx[j] - this.tx[i]) * t, ty = this.ty[i] + (this.ty[j] - this.ty[i]) * t; return { x: this.cx[i] + (this.cx[j] - this.cx[i]) * t - ty * off, y: this.cy[i] + (this.cy[j] - this.cy[i]) * t + tx * off, a: Math.atan2(ty, tx) }; }
}
