// Everything the game remembers lives on this device only.
const KEY = 'rgp3d.v1'; let mem = {};
try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { mem = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* private mode: play on, just don't remember */ } };
export const store = {
  get: (k, d) => mem[k] ?? d, set(k, v) { mem[k] = v; save(); },
  bestLap: car => (car ? mem.best?.[car] : mem.bestLap?.t) ?? null,
  /** returns true when it is a new overall record for this device */
  lap(car, t) { (mem.best ||= {}); if (!mem.best[car] || t < mem.best[car]) mem.best[car] = +t.toFixed(3); const rec = !mem.bestLap || t < mem.bestLap.t; if (rec) mem.bestLap = { t: +t.toFixed(3), car }; save(); return rec; },
  race(total) { const rec = !mem.bestRace || total < mem.bestRace; if (rec) { mem.bestRace = +total.toFixed(3); } mem.races = (mem.races || 0) + 1; save(); return rec; },
  wipe() { mem = {}; save(); },
};
