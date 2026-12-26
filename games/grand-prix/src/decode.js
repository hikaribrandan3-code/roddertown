// Unpacks a kit of models. Runs in a worker where possible, so nothing on screen has to wait for it.
/** x forward/right, y left/back, z up in the kit  ->  three's x, y up, -z */
export function unpack({ b64, ...meta }) {
  let raw; if (Uint8Array.fromBase64) raw = Uint8Array.fromBase64(b64); else { const s = atob(b64); raw = new Uint8Array(s.length); for (let i = 0; i < raw.length; i++) raw[i] = s.charCodeAt(i); } const buf = raw.buffer, out = {};
  for (const [k, m] of Object.entries(meta)) {
    const q = new Int16Array(buf, m.o, m.n * 4), nk = new Int8Array(buf, m.o + m.n * 8, m.n * 4), col = new Uint8Array(buf.slice(m.o + m.n * 12, m.o + m.n * 16)), pos = new Float32Array(m.n * 3), nor = new Int8Array(m.n * 4), kd = new Uint8Array(m.n * 4), at = m.o + m.n * 16, ix = m.w ? new Uint32Array(buf.slice(at, at + m.i * 4)) : new Uint16Array(buf.slice(at, at + m.i * 2));
    for (let i = 0; i < m.n; i++) { pos[i * 3] = q[i * 4] * m.s; pos[i * 3 + 1] = q[i * 4 + 2] * m.s; pos[i * 3 + 2] = -q[i * 4 + 1] * m.s; nor[i * 4] = nk[i * 4]; nor[i * 4 + 1] = nk[i * 4 + 2]; nor[i * 4 + 2] = -nk[i * 4 + 1]; kd[i * 4] = nk[i * 4 + 3]; }
    out[k] = { m, pos, nor, col, kd, ix };
  } return out;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({ data: { id, url } }) => { try { const r = await fetch(url); if (!r.ok) throw new Error(url); const o = unpack(await r.json()), T = []; for (const g of Object.values(o)) T.push(g.pos.buffer, g.nor.buffer, g.col.buffer, g.kd.buffer, g.ix.buffer); self.postMessage({ id, o }, T); } catch (e) { self.postMessage({ id, e: String(e) }); } };
let W = null, n = 0; const wait = new Map();
/** path: what the page would fetch. here: the slow way, on the page itself */
export function kit(path, here, inline) {
  if (inline || W === false || typeof Worker === 'undefined') return here().then(unpack);
  if (!W) try { W = new Worker(new URL('./decode.js', import.meta.url), { type: 'module' }); const quit = () => { W = false; for (const w of wait.values()) w.no(new Error('worker')); wait.clear(); }; W.onerror = quit; W.onmessage = ({ data }) => { const w = wait.get(data.id); if (!w) return; wait.delete(data.id); clearTimeout(w.t); data.e ? w.no(new Error(data.e)) : w.ok(data.o); }; } catch { W = false; return here().then(unpack); }
  return new Promise((ok, no) => { const id = ++n; wait.set(id, { ok, no }); W.postMessage({ id, url: new URL(path, location.href).href }); }).catch(() => here().then(unpack));
}
