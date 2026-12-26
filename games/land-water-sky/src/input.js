// Keyboard, touch, mouse and gamepad, merged into one steering intent per simulation step.
import { clamp } from './map.js';
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'g', KeyW: 'g', ArrowDown: 'b', KeyS: 'b', Space: 'd', ShiftLeft: 'd', ShiftRight: 'd', KeyX: 'n', KeyE: 'n', Enter: 'n', KeyN: 'n' };
export class Input {
  constructor(root, opts) {
    this.o = opts; this.k = {}; this.btn = {}; this.on = false; this.touch = matchMedia('(pointer: coarse)').matches; this.stick = null; this.mouse = null; this.onPress = () => {}; this.onKey = () => {}; this.kLast = 0;
    addEventListener('keydown', e => { const m = KEYS[e.code]; if (this.on && m) { e.preventDefault(); if (!e.repeat) { this.k[m] = true; this.kLast = performance.now(); if (m !== 'l' && m !== 'r') this.onPress(m); } } if (!e.repeat) this.onKey(e); });
    addEventListener('keyup', e => { const m = KEYS[e.code]; if (m) this.k[m] = false; }); addEventListener('blur', () => this.release());
    const pad = this.pad = root.querySelector('#pad'), knob = root.querySelector('#knob'), basin = root.querySelector('#stick');
    const st = (e, first) => { const r = pad.getBoundingClientRect(); if (first) { const m = 62; this.stick = { id: e.pointerId, x0: clamp(e.clientX, r.left + m, r.right - 20), y0: clamp(e.clientY, r.top + 40, r.bottom - m), dx: 0, dy: 0 }; basin.style.transform = `translate(${this.stick.x0 - r.left}px,${this.stick.y0 - r.top}px)`; basin.classList.add('on'); } const s = this.stick; s.dx = e.clientX - s.x0; s.dy = e.clientY - s.y0; const m = Math.hypot(s.dx, s.dy), q = Math.min(1, 46 / (m || 1)); if (m > 74) { s.x0 += s.dx * (1 - 74 / m); s.y0 += s.dy * (1 - 74 / m); basin.style.transform = `translate(${s.x0 - r.left}px,${s.y0 - r.top}px)`; } knob.style.transform = `translate(${s.dx * q}px,${s.dy * q}px)`; };
    const end = e => { if (this.stick && e.pointerId === this.stick.id) { this.stick = null; basin.classList.remove('on'); knob.style.transform = ''; } };
    pad.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); this.touch = true; pad.setPointerCapture(e.pointerId); if (this.o.steer() === 'stick') st(e, true); });
    pad.addEventListener('pointermove', e => { if (this.stick && e.pointerId === this.stick.id) st(e, false); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => pad.addEventListener(n, end));
    // buttons (arrows, gas, brake, drift, boost) track every finger, and thumbs may slide between arrows
    root.querySelectorAll('[data-in]').forEach(b => { const n = b.dataset.in, ids = new Set(), set = v => { if (v && !this.btn[n]) this.onPress(n); this.btn[n] = v; b.classList.toggle('down', v); }; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ids.add(e.pointerId); set(true); if (navigator.vibrate && e.pointerType === 'touch') try { navigator.vibrate(8); } catch { /* not allowed here */ } }); const up = e => { if (ids.delete(e.pointerId) || e.type === 'lostpointercapture') set(ids.size > 0); }; ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, up)); b.addEventListener('contextmenu', e => e.preventDefault()); this[`clr_${n}`] = () => { ids.clear(); set(false); }; });
    const cv = root.querySelector('#view'); cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && this.on) { this.mouse = { x: e.clientX, y: e.clientY, b: e.button }; if (e.button === 2) this.k.d = true; this.onPress('g'); } }); addEventListener('pointermove', e => { if (this.mouse && e.pointerType === 'mouse') { this.mouse.x = e.clientX; this.mouse.y = e.clientY; } }); addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { if (e.button === 2) this.k.d = false; if (!e.buttons) this.mouse = null; } }); cv.addEventListener('contextmenu', e => e.preventDefault());
    root.addEventListener('touchmove', e => { if (this.on) e.preventDefault(); }, { passive: false });
  }
  release() { this.k = {}; this.stick = null; this.mouse = null; for (const n of Object.keys(this)) if (n.startsWith('clr_')) this[n](); }
  /** fill car.in: steer left +1 / right -1, pitch up +1 / down -1 */
  apply(c) {
    const k = this.k, b = this.btn, I = c.in, plane = c.mode === 'plane'; let steer = (k.l || b.left ? 1 : 0) - (k.r || b.right ? 1 : 0), pitch = 0, gas = k.g || b.gas, brake = k.b || b.brake, drift = k.d || b.drift, boost = k.n || b.boost; const curve = v => Math.sign(v) * Math.min(1, Math.abs(v)) ** 1.25;
    if (this.stick) { const { dx, dy } = this.stick; if (Math.abs(dx) > 5) steer = -curve(dx / 50); if (Math.abs(dy) > 12) pitch = -curve(dy / 50); } else if (this.mouse) { steer = -curve((this.mouse.x - innerWidth / 2) / (innerWidth * .28)); pitch = -curve((this.mouse.y - innerHeight * .45) / (innerHeight * .34)); if (Math.abs(pitch) < .2) pitch = 0; gas = true; }
    if (plane) { if (k.g) pitch = 1; if (k.b) { pitch = -1; brake = b.brake; } }   // the same keys fly the nose up and down
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (gp) { const x = gp.axes[0] || 0, y = gp.axes[1] || 0; if (Math.abs(x) > .15) steer = -curve(x); if (Math.abs(y) > .2) pitch = -curve(y); const B = i => gp.buttons[i]?.pressed; if (B(14)) steer = 1; if (B(15)) steer = -1; gas ||= B(0) || B(7); brake ||= B(1) || B(6); drift ||= B(5) || B(2); boost ||= B(3) || B(4); }
    if (this.o.auto(this) && !brake) gas = true; I.steer = steer; I.pitch = pitch; I.gas = gas ? 1 : 0; I.brake = brake ? 1 : 0; I.drift = !!drift; I.boost = !!boost;
  }
}
