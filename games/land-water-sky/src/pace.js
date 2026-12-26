// Keeps the game smooth. Watches real frame times and walks a ladder of picture settings: down when frames are late, back up when there is room.
const WIN = 36;
export class Pacer {
  /** n: rungs on the ladder, 0 = prettiest. set(i) applies one. start: where to begin */
  constructor(n, set, start = 0) { this.n = n; this.set = set; this.reset(start); }
  reset(i = 0) { this.i = i; this.goal = 1000 / 60; this.f = []; this.skip = 12; this.good = 0; this.wait = 10; this.fresh = 0; this.look = null; this.capped = false; this.tried = 0; this.win = 0; }
  go(i) { this.i = Math.max(0, Math.min(this.n - 1, i)); this.skip = 10; this.f.length = 0; this.set(this.i); }
  /** one drawn frame took ms */
  add(ms) {
    if (ms > 250) { this.skip = 6; return; } if (this.skip > 0) { this.skip--; return; } this.f.push(ms); if (this.f.length < WIN) return;
    const s = this.f.sort((a, b) => a - b), mid = s[WIN >> 1], lo = s[WIN >> 3], hi = s[WIN - 1 - (WIN >> 3)], late = s.filter(x => x > this.goal * 1.35).length / WIN; this.f = []; this.win++;
    // a phone in battery saver only shows 30 pictures a second, however easy they are. A blurrier game would not help, so check once and then leave the picture alone
    if (this.look) { const L = this.look; this.look = null; if (Math.abs(mid - L.mid) < 2.5) { this.goal = mid; this.capped = true; this.go(L.i); } else this.go(Math.min(this.n - 1, L.i + 2)); return; }
    if (this.capped && lo < this.goal * .75) { this.goal = 1000 / 60; this.capped = false; return; }
    if (late > .25) {
      this.good = 0; if (this.fresh > 0) { this.wait = Math.min(240, this.wait * 2); this.fresh = 0; }
      if (this.i >= this.n - 1) return; if (!this.capped && mid > 30 && mid < 36.5 && hi - lo < 4 && (!this.tried || this.win - this.tried > 90)) { this.tried = this.win; this.look = { i: this.i, mid }; this.go(this.n - 1); return; }
      this.go(this.i + (mid > this.goal * 1.9 ? 2 : 1)); return;
    }
    if (this.fresh > 0) this.fresh--; if (late < .06) { if (++this.good >= this.wait && this.i > 0) { this.good = 0; this.fresh = 6; this.go(this.i - 1); } } else this.good = 0;
  }
}
/** 120 Hz screens get every second picture: same smoothness everywhere, half the heat. True when this one can be skipped */
export const early = (now, last) => last > 0 && now - last < 10;
