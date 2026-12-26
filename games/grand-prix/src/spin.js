// A car on a turntable: turns by itself, whirls when it is picked, follows the finger and rolls on when let go.
export class Spin {
  constructor(a = -2.45) { this.a = a; this.v = 0; this.still = matchMedia('(prefers-reduced-motion: reduce)').matches; this.drag = null; this.hop = 1; this.rev = 0; }
  /** just picked: whirl, bounce and shake with the engine */
  kick(k = 1) { this.rev = 1; if (this.still) return; this.v = 8.5 * k; this.hop = 0; }
  attach(el, tap) {
    el.onpointerdown = e => { this.drag = { x: e.clientX, x0: e.clientX, t: e.timeStamp, v: 0 }; try { el.setPointerCapture(e.pointerId); } catch { /* finger already gone */ } };
    el.onpointermove = e => { const d = this.drag; if (!d) return; const dx = (e.clientX - d.x) / 85, dt = Math.max(4, e.timeStamp - d.t) / 1000; this.a += dx; d.v += (dx / dt - d.v) * .4; d.x = e.clientX; d.t = e.timeStamp; };
    el.onpointerup = el.onpointercancel = e => { const d = this.drag; if (!d) return; this.drag = null; if (e.type === 'pointerup' && Math.abs(e.clientX - d.x0) < 7) tap?.(); else if (e.timeStamp - d.t < 90) this.v = Math.max(-12, Math.min(12, d.v)); };
  }
  step(dt) { if (!this.drag) { this.v += ((this.still ? 0 : .62) - this.v) * (1 - Math.exp(-2.1 * dt)); this.a += this.v * dt; } this.hop = Math.min(1, this.hop + dt * 1.7); this.rev = Math.max(0, this.rev - dt * .62); this.t = (this.t || 0) + dt; }
  get lift() { const h = this.hop; return h >= 1 ? 0 : Math.abs(Math.cos(h * 9.42 * .83 + .0)) * .34 * (1 - h) ** 2; }
  get shake() { return this.still ? 0 : Math.sin(this.t * 61) * .011 * this.rev; }
}
