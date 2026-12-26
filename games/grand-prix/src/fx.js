// Particles, skid marks and other short-lived delights. Positions in world metres (x, y, z).
const MAXP = 520, MAXS = 900; const R = Math.random;
export class FX {
  constructor() { this.p = []; this.sk = new Array(MAXS); this.si = 0; this.scale = 1; }
  clear() { this.p.length = 0; this.sk = new Array(MAXS); this.si = 0; }
  add(o) { if (this.p.length >= MAXP * this.scale) this.p.shift(); o.t = 0; this.p.push(o); }
  smoke(x, y, vx, vy, big = 1, tint = 0, z = .25) { this.add({ k: 0, f: (R() * 4) | 0, x, y, z, vx: vx * .22 + (R() - .5) * 1.4, vy: vy * .22 + (R() - .5) * 1.4, vz: .9 + R() * .9, r: R() * 6.28, vr: (R() - .5) * 2.4, s0: .75 * big, s1: (2.3 + R() * 1.1) * big, l: .62 + R() * .4, a: .62, tint }); }
  dust(x, y, vx, vy, sand) { this.add({ k: 0, f: (R() * 4) | 0, x, y, z: .2, vx: vx * .3 + (R() - .5), vy: vy * .3 + (R() - .5), vz: 1.2, r: R() * 6, vr: 1, s0: .5, s1: 1.9, l: .5, a: .5, tint: sand ? 3 : 4 }); }
  spark(x, y, vx, vy, lvl) { const a = R() * 6.28, v = 2 + R() * 4; this.add({ k: 1, x, y, z: .25, vx: vx * .45 + Math.cos(a) * v, vy: vy * .45 + Math.sin(a) * v, vz: 2 + R() * 4, g: 14, r: R() * 6, vr: 6, s0: .85, s1: .15, l: .28 + R() * .2, a: 1, tint: lvl }); }
  star(x, y, tint = 2) { const a = R() * 6.28, v = 3 + R() * 5; this.add({ k: 2, x, y, z: 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 4 + R() * 4, g: 12, r: R() * 6, vr: 5, s0: 1.1, s1: .3, l: .7, a: 1, tint }); }
  confetti(x, y, z, n, pow = 1) { for (let i = 0; i < n * this.scale; i++) { const a = R() * 6.28, v = (2 + R() * 7) * pow; this.add({ k: 3, f: (R() * 4) | 0, x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: (4 + R() * 7) * pow, g: 9, drag: 1.6, r: R() * 6, vr: (R() - .5) * 14, s0: .75, s1: .75, l: 1.3 + R() * 1.1, a: 1, tint: 0, flat: R() * 6 }); } }
  ring(x, y, tint, s = 5) { this.add({ k: 4, x, y, z: 0, vx: 0, vy: 0, vz: 0, r: 0, vr: 0, s0: 1, s1: s, l: .45, a: .9, tint }); }
  skid(x0, y0, x1, y1, w, a) { this.sk[this.si] = [x0, y0, x1, y1, w, a, 0]; this.si = (this.si + 1) % MAXS; }
  step(dt) {
    const p = this.p; for (let i = p.length - 1; i >= 0; i--) { const o = p[i]; o.t += dt; if (o.t >= o.l) { p[i] = p[p.length - 1]; p.pop(); continue; } if (o.g) o.vz -= o.g * dt; const d = Math.exp(-(o.drag || 2.2) * dt); o.vx *= d; o.vy *= d; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.z < .05) { o.z = .05; o.vz *= -.3; } o.r += o.vr * dt; }
    for (const s of this.sk) if (s) s[6] += dt;
  }
}
export const TINT = [[1, 1, 1], [.45, .8, 1], [1, .72, .2], [.98, .86, .62], [.80, .74, .5], [1, .45, .3], [.5, 1, .85]];
