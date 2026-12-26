// Unpacks a kit of models. Runs in a worker where possible, so nothing on screen has to wait for it.
/** x forward/right, y left/back, z up in the kit  ->  three's x, y up, -z */
export function unpack({ b64, ...meta }) {
  let raw; if (Uint8Array.fromBase64) raw = Uint8Array.fromBase64(b64); else { const s = atob(b64); raw = new Uint8Array(s.length); for (let i = 0; i < raw.length; i++) raw[i] = s.charCodeAt(i); } return build(raw.buffer, meta);
}
/** the small file made by tools/pack-models.mjs, unzipped -> the buffer and meta the .json holds */
export function restore(ab) {
  const len = new DataView(ab).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, len))), src = new Uint8Array(ab, 4 + len), buf = src.slice().buffer, dst = new Uint8Array(buf);
  for (const m of Object.values(meta)) for (const [at, row, rows, size] of [[m.o, 8, m.n, 2], [m.o + m.n * 8, 4, m.n, 1], [m.o + m.n * 12, 4, m.n, 1], [m.o + m.n * 16, m.w ? 4 : 2, m.i, m.w ? 4 : 2]]) { let r = at; for (let c = 0; c < row; c += size) { let v = 0; for (let i = 0; i < rows; i++) { let d = 0; for (let b = 0; b < size; b++) d |= src[r + b * rows + i] << b * 8; v = v + d | 0; for (let b = 0; b < size; b++) dst[at + i * row + c + b] = v >>> b * 8; } r += rows * size; } }
  return { buf, meta };
}
/** the small file where the browser can unzip it, else the .json */
async function load(url) {
  if (typeof DecompressionStream !== 'undefined') try { const r = await fetch(url.replace(/\.json$/, '.bin')); if (r.ok) { const { buf, meta } = restore(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); return build(buf, meta); } } catch { /* the .json still works */ }
  const r = await fetch(url); if (!r.ok) throw new Error(url); return unpack(await r.json());
}
function build(buf, meta) {
  const out = {};
  for (const [k, m] of Object.entries(meta)) {
    const q = new Int16Array(buf, m.o, m.n * 4), nk = new Int8Array(buf, m.o + m.n * 8, m.n * 4), col = new Uint8Array(buf.slice(m.o + m.n * 12, m.o + m.n * 16)), pos = new Float32Array(m.n * 3), nor = new Int8Array(m.n * 4), kd = new Uint8Array(m.n * 4), at = m.o + m.n * 16, ix = m.w ? new Uint32Array(buf.slice(at, at + m.i * 4)) : new Uint16Array(buf.slice(at, at + m.i * 2));
    for (let i = 0; i < m.n; i++) { pos[i * 3] = q[i * 4] * m.s; pos[i * 3 + 1] = q[i * 4 + 2] * m.s; pos[i * 3 + 2] = -q[i * 4 + 1] * m.s; nor[i * 4] = nk[i * 4]; nor[i * 4 + 1] = nk[i * 4 + 2]; nor[i * 4 + 2] = -nk[i * 4 + 1]; kd[i * 4] = nk[i * 4 + 3]; }
    out[k] = { m, pos, nor, col, kd, ix };
  } return out;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({ data: { id, url } }) => { try { const o = await load(url), T = []; for (const g of Object.values(o)) T.push(g.pos.buffer, g.nor.buffer, g.col.buffer, g.kd.buffer, g.ix.buffer); self.postMessage({ id, o }, T); } catch (e) { self.postMessage({ id, e: String(e) }); } };
let W = null, n = 0; const wait = new Map();
/** path: what the page would fetch. here: the slow way, on the page itself */
export function kit(path, here, inline) {
  if (inline || W === false || typeof Worker === 'undefined') return here().then(unpack);
  if (!W) try { W = new Worker(new URL('./decode.js', import.meta.url), { type: 'module' }); const quit = () => { W = false; for (const w of wait.values()) w.no(new Error('worker')); wait.clear(); }; W.onerror = quit; W.onmessage = ({ data }) => { const w = wait.get(data.id); if (!w) return; wait.delete(data.id); clearTimeout(w.t); data.e ? w.no(new Error(data.e)) : w.ok(data.o); }; } catch { W = false; return here().then(unpack); }
  return new Promise((ok, no) => { const id = ++n; wait.set(id, { ok, no }); W.postMessage({ id, url: new URL(path, location.href).href }); }).catch(() => here().then(unpack));
}
