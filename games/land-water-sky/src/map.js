// The lap: one closed 3D ribbon through town, farm, canal and sky. x east, y north, z up, metres. No rendering here.
export const TAU = Math.PI * 2;
export const wrapA = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const ROAD = 0, DIRT = 1, WATER = 2, AIR = 3, RAMP = 4;
// x, y, z, half width, kind of ground from this point on
const P = [
  [250, 150, 2, 8.5, ROAD], [300, 150, 2, 8.5, ROAD], [350, 150, 2, 8.5, ROAD], [400, 154, 2, 8.5, ROAD], [441, 172, 2.4, 8.5, ROAD], [463, 208, 3.6, 8.5, DIRT],
  [462, 250, 7, 8.5, DIRT], [434, 286, 11.5, 8.5, DIRT], [396, 288, 14, 8.5, DIRT], [358, 292, 17, 8.5, DIRT], [330, 326, 21, 8.5, DIRT], [290, 356, 23, 8.5, DIRT], [246, 344, 19.5, 8.5, DIRT], [206, 350, 16, 8.5, DIRT], [168, 380, 12, 9, DIRT], [130, 374, 7.4, 9.5, DIRT], [110, 342, 2.6, 10, DIRT],
  [104, 312, -.05, 11, WATER], [112, 276, 0, 11, WATER], [126, 240, 0, 11, WATER], [108, 204, 0, 11, WATER], [94, 170, 0, 11, WATER], [92, 132, 0, 11, WATER], [108, 96, 0, 11, WATER], [146, 78, 0, 11, WATER], [192, 82, 0, 11.5, WATER], [238, 92, 0, 11.5, WATER], [284, 86, 0, 11, WATER], [324, 76, 0, 10, RAMP], [352, 74, 3.2, 9.5, RAMP], [368, 74, 6.4, 9.5, AIR],
  [416, 78, 15, 18, AIR], [472, 96, 25, 20, AIR], [526, 134, 33, 20, AIR], [552, 190, 38, 20, AIR], [538, 248, 42, 20, AIR], [488, 284, 44, 20, AIR], [424, 290, 45, 20, AIR], [358, 268, 42, 19, AIR], [296, 240, 37, 17, AIR], [232, 226, 31, 17, AIR], [162, 236, 25, 18, AIR], [92, 240, 19.5, 18, AIR], [32, 238, 15.5, 18, AIR], [-14, 212, 11.5, 17, AIR], [-20, 172, 8.6, 15, AIR], [8, 146, 6.4, 14, AIR], [56, 142, 4.4, 12, AIR], [104, 145, 2.6, 11, AIR], [132, 147, 2, 10, ROAD], [180, 149, 2, 9, ROAD], [215, 150, 2, 8.5, ROAD],
];
const RUN = [3.2, 3.4, .4, 9, .6];   // room between the edge of the lane and the barrier
const STEP_ = 2;

export class Track {
  constructor() {
    this.gates = 16; const N = P.length, M = 24, X = [], Y = [], Z = [], W = [], U = [];
    for (let i = 0; i < N; i++) { // closed centripetal Catmull-Rom
      const p = [-1, 0, 1, 2].map(k => P[(i + k + N) % N]), d = (a, b) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) || 1e-3, t0 = 0, t1 = d(p[0], p[1]), t2 = t1 + d(p[1], p[2]), t3 = t2 + d(p[2], p[3]);
      for (let j = 0; j < M; j++) { const t = t1 + (t2 - t1) * j / M, r = [0, 1, 2].map(c => { const L = (a, b, ta, tb) => (a * (tb - t) + b * (t - ta)) / (tb - ta), a1 = L(p[0][c], p[1][c], t0, t1), a2 = L(p[1][c], p[2][c], t1, t2), a3 = L(p[2][c], p[3][c], t2, t3), b1 = L(a1, a2, t0, t2), b2 = L(a2, a3, t1, t3); return L(b1, b2, t1, t2); }); X.push(r[0]); Y.push(r[1]); Z.push(r[2]); W.push(p[1][3] + (p[2][3] - p[1][3]) * j / M); U.push(i + j / M); }
    }
    const n0 = X.length, soft = (A, k) => { for (let r = 0; r < k; r++) { const B = A.slice(); for (let i = 0; i < n0; i++) A[i] = B[i] * .5 + (B[(i + 1) % n0] + B[(i + n0 - 1) % n0]) * .25; } }; soft(X, 60); soft(Y, 60); soft(Z, 24); soft(W, 60);
    const D = [0]; for (let i = 0; i < n0; i++) { const j = (i + 1) % n0; D.push(D[i] + Math.hypot(X[j] - X[i], Y[j] - Y[i])); } this.L = D[n0]; const n = this.n = Math.round(this.L / STEP_); this.ds = this.L / n;
    const F = () => new Float32Array(n); Object.assign(this, { cx: F(), cy: F(), cz: F(), tx: F(), ty: F(), half: F(), wallA: F(), k: F(), slope: F(), line: F(), type: new Uint8Array(n) });
    for (let i = 0, j = 0; i < n; i++) { const s = i * this.ds; while (D[j + 1] < s) j++; const f = (s - D[j]) / (D[j + 1] - D[j]), q = (j + 1) % n0, g = A => A[j] + (A[q] - A[j]) * f; this.cx[i] = g(X); this.cy[i] = g(Y); this.cz[i] = g(Z); this.half[i] = g(W); this.type[i] = P[Math.floor(U[j]) % N][4]; }
    // water is flat, and the slip and the ramp meet it exactly
    for (let i = 0; i < n; i++) if (this.type[i] === WATER) this.cz[i] = 0; else if (this.cz[i] < 0) this.cz[i] = 0;
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, x = this.cx[b] - this.cx[a], y = this.cy[b] - this.cy[a], m = Math.hypot(x, y); this.tx[i] = x / m; this.ty[i] = y / m; this.slope[i] = (this.cz[b] - this.cz[a]) / (2 * this.ds); }
    for (let i = 0; i < n; i++) { let w = 0; for (let j = -6; j <= 6; j++) w += RUN[this.type[(i + j + n) % n]]; this.wallA[i] = this.half[i] + w / 13; }
    this.airS = this.airEnd = 0; for (let i = 1; i < n; i++) { if (this.type[i] === AIR && this.type[i - 1] !== AIR) this.airS = i * this.ds; if (this.type[i] !== AIR && this.type[i - 1] === AIR) this.airEnd = i * this.ds; } this.airLen = this.airEnd - this.airS;
    this.racing(); this.features(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, this.cx[i]); x1 = Math.max(x1, this.cx[i]); y0 = Math.min(y0, this.cy[i]); y1 = Math.max(y1, this.cy[i]); } this.box = [x0, y0, x1, y1];
  }
  racing() { // relax a line towards the shortest smooth path inside the lane, on every third sample
    const n = this.n, m = Math.floor(n / 3), o = new Float32Array(m), px = new Float32Array(m), py = new Float32Array(m), I = i => Math.floor(i * n / m);
    for (let r = 0; r < 700; r++) { for (let i = 0; i < m; i++) { const k = I(i); px[i] = this.cx[k] - this.ty[k] * o[i]; py[i] = this.cy[k] + this.tx[k] * o[i]; } for (let i = 0; i < m; i++) { const k = I(i), a = (i + m - 1) % m, b = (i + 1) % m, c = (i + m - 4) % m, d = (i + 4) % m, lx = (px[a] + px[b]) / 2 - px[i] + .3 * ((px[c] + px[d]) / 2 - px[i]), ly = (py[a] + py[b]) / 2 - py[i] + .3 * ((py[c] + py[d]) / 2 - py[i]), lim = Math.min(this.half[k] - 3, 7); o[i] = clamp(o[i] + .45 * (-lx * this.ty[k] + ly * this.tx[k]), -lim, lim); } }
    const L = this.line; for (let i = 0; i < n; i++) { const f = i * m / n, a = Math.floor(f) % m, b = (a + 1) % m; L[i] = o[a] + (o[b] - o[a]) * (f - Math.floor(f)); } for (let r = 0; r < 6; r++) { const B = L.slice(); for (let i = 0; i < n; i++) L[i] = B[i] * .5 + (B[(i + 1) % n] + B[(i + n - 1) % n]) * .25; }
    const lx = i => this.cx[i] - this.ty[i] * L[i], ly = i => this.cy[i] + this.tx[i] * L[i], raw = new Float32Array(n); for (let i = 0; i < n; i++) { const p = (i + n - 3) % n, q = (i + 3) % n, ax = lx(i) - lx(p), ay = ly(i) - ly(p), bx = lx(q) - lx(i), by = ly(q) - ly(i); raw[i] = wrapA(Math.atan2(by, bx) - Math.atan2(ay, ax)) / ((Math.hypot(ax, ay) + Math.hypot(bx, by)) / 2); } for (let i = 0; i < n; i++) { let s = 0; for (let j = -3; j <= 3; j++) s += raw[(i + j + n) % n]; this.k[i] = s / 7; }
  }
  /** distance along the lap of the point nearest to x,y (optionally of one kind) */
  sAt(x, y, type) { let b = 0, d = 1e18; for (let i = 0; i < this.n; i++) { if (type !== undefined && this.type[i] !== type) continue; const q = (this.cx[i] - x) ** 2 + (this.cy[i] - y) ** 2; if (q < d) { d = q; b = i; } } return b * this.ds; }
  features() {
    const at = (x, y, off, t) => { const s = this.sAt(x, y, t), p = this.at(s, off); return { x: p.x, y: p.y, a: p.a, s, off }; };
    // jumps: wedges on the ground or floating on the canal {s from, s to, height, lateral centre, half width}
    const J = (x, y, t, len, h, off = 0, w = 99) => { const s = this.sAt(x, y, t); return { s0: s - len, s1: s, h, off, w }; };
    this.jumps = [J(446, 274, DIRT, 11, 1.7), J(372, 288, DIRT, 10, 1.5), J(262, 349, DIRT, 13, 2.1), J(186, 364, DIRT, 11, 1.8), J(118, 256, WATER, 8, 1.9, -3.4, 3.2), J(92, 150, WATER, 8, 1.9, 3.6, 3.2), J(214, 87, WATER, 8, 1.9, -3.2, 3.2), J(214, 87, WATER, 8, 1.9, 4.4, 3.2)];
    this.pads = [at(330, 150, -3.4, ROAD), at(452, 190, 3, ROAD), at(412, 286, -2.6, DIRT), at(306, 346, 3, DIRT), at(222, 346, 0, DIRT), at(124, 236, 4, WATER), at(98, 112, -4, WATER), at(262, 90, 0, WATER), at(338, 75, 0, RAMP), at(166, 148.5, 3, ROAD)];
    this.rings = [[430, 82], [500, 112, 5], [545, 168, -4], [546, 226, 4], [506, 274], [440, 291, -5], [376, 275, 4], [312, 246], [246, 227, -4], [176, 233, 4], [104, 240], [20, 236, 3], [-16, 176], [30, 142]].map(([x, y, dz = 0], i) => { const s = this.sAt(x, y, AIR), off = [0, 5, -4, 3, 0, -5, 4, 0, -4, 4, 0, 2, 0, 0][i], p = this.at(s, off); return { x: p.x, y: p.y, z: this.zAt(s) + dz, a: p.a, s, off, dz, r: 8.2 }; }); this.towers = [[154, 214, 0], [186, 214, 1], [205, 256, 2], [262, 212, 3], [262, 262, 4], [322, 214, 2], [330, 238, 1], [376, 232, 0], [172, 262, 3], [160, 288, 1], [400, 246, 4], [292, 212, 0]].filter(([x, y]) => this.near(x, y, -1, {}).d > 16); this.stops = [{ s: this.airS, off: 0, dz: 0 }, ...this.rings, { s: this.airEnd, off: 0, dz: 0 }];
    const row = (x, y, t, kinds, sp = 4) => { const s = this.sAt(x, y, t); return kinds.map((kind, i) => { const off = (i - (kinds.length - 1) / 2) * sp, p = this.at(s, off); return { x: p.x, y: p.y, z: this.ground(s, off) + (t === AIR ? 0 : 1.05), kind, s, off }; }); };
    this.caps = [...row(384, 151, ROAD, ['turbo', 'confetti', 'bubble']), ...row(464, 232, DIRT, ['grip', 'turbo', 'bubble']), ...row(344, 306, DIRT, ['confetti', 'grip', 'turbo']), ...row(156, 381, DIRT, ['bubble', 'turbo', 'grip']), ...row(120, 224, WATER, ['turbo', 'confetti', 'bubble'], 5), ...row(160, 78, WATER, ['confetti', 'turbo', 'grip'], 5), ...row(300, 82, WATER, ['bubble', 'turbo', 'confetti'], 5), ...row(464, 93, AIR, ['turbo', 'bubble', 'confetti'], 7), ...row(330, 254, AIR, ['confetti', 'turbo', 'bubble'], 7), ...row(200, 149, ROAD, ['grip', 'confetti', 'turbo'])];
  }
  near(x, y, hint, o) {
    const n = this.n; let bi = 0, bd = 1e18;
    if (hint >= 0) for (let j = -9; j <= 9; j++) { const i = (hint + j + n) % n, d = (this.cx[i] - x) ** 2 + (this.cy[i] - y) ** 2; if (d < bd) { bd = d; bi = i; } } else for (let i = 0; i < n; i++) { const d = (this.cx[i] - x) ** 2 + (this.cy[i] - y) ** 2; if (d < bd) { bd = d; bi = i; } }
    const dx = x - this.cx[bi], dy = y - this.cy[bi], u = dx * this.tx[bi] + dy * this.ty[bi], v = -dx * this.ty[bi] + dy * this.tx[bi]; o.i = bi; o.off = v; o.d = Math.abs(v); let s = bi * this.ds + clamp(u, -this.ds, this.ds); if (s < 0) s += this.L; if (s >= this.L) s -= this.L; o.s = s; return o;
  }
  lerp(A, s) { const f = ((s % this.L) + this.L) % this.L / this.ds, i = Math.floor(f) % this.n, j = (i + 1) % this.n, t = f - Math.floor(f); return A[i] + (A[j] - A[i]) * t; }
  zAt(s) { return this.lerp(this.cz, s); }
  typeAt(s) { return this.type[Math.floor((((s % this.L) + this.L) % this.L) / this.ds) % this.n]; }
  /** height of whatever holds the car up */
  ground(s, off) { let z = this.lerp(this.cz, s); const t = this.typeAt(s); if (t === DIRT) z += .10 * Math.sin(s * .55 + off * .3) + .07 * Math.sin(s * .23 - off * .5); for (const j of this.jumps) if (s > j.s0 && s < j.s1 && Math.abs(off - j.off) < j.w) { const u = (s - j.s0) / (j.s1 - j.s0); z += j.h * u * (.45 + .55 * u); } return z; }
  sd(x, y, hint) { const o = this.near(x, y, hint, this._o ||= {}); return this.lerp(this.wallA, o.s) - o.d; }
  /** the friendliest way through the sky at s: a smooth line that threads every ring */
  sky(s) { const S = this.stops; let i = 0; while (i < S.length - 2 && S[i + 1].s < s) i++; const A = S[i], B = S[i + 1]; let k = clamp((s - A.s) / (B.s - A.s || 1), 0, 1); k = k * k * (3 - 2 * k); const off = A.off + (B.off - A.off) * k, p = this.at(s, off); return { x: p.x, y: p.y, a: p.a, off, z: this.zAt(s) + A.dz + (B.dz - A.dz) * k - .8 }; }
  /** index of the ring ahead, -1 when there is none */
  nextRing(s) { for (let i = 0; i < this.rings.length; i++) if (this.rings[i].s > s - 1 && this.rings[i].s - s < 260) return i; return -1; }
  surface(i, d) { const t = this.type[i]; return t === WATER ? 'water' : t === AIR ? 'air' : d > this.half[i] + .5 ? 'grass' : t === DIRT ? 'dirt' : 'road'; }
  at(s, off = 0) { const f = ((s % this.L) + this.L) % this.L / this.ds, i = Math.floor(f) % this.n, j = (i + 1) % this.n, t = f - Math.floor(f), tx = this.tx[i] + (this.tx[j] - this.tx[i]) * t, ty = this.ty[i] + (this.ty[j] - this.ty[i]) * t; return { x: this.cx[i] + (this.cx[j] - this.cx[i]) * t - ty * off, y: this.cy[i] + (this.cy[j] - this.cy[i]) * t + tx * off, z: this.cz[i] + (this.cz[j] - this.cz[i]) * t, a: Math.atan2(ty, tx) }; }
}
