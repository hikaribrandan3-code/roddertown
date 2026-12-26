// Asset loading. In the single-file build every path is looked up in window.__RGP_ASSETS instead of the network.
const inl = typeof window !== 'undefined' && window.__RGP_ASSETS || null;
export const url = p => inl ? inl[p] || '' : 'assets/' + p;
const cache = new Map();
export function img(p) {
  // patchy café Wi-Fi: try three times before giving up
  if (!cache.has(p)) cache.set(p, new Promise((ok, no) => { let n = 0; const go = () => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => { if (!inl && ++n < 3) setTimeout(go, n * 700); else { cache.delete(p); no(new Error('image ' + p)); } }; i.src = url(p); }; go(); }));
  return cache.get(p);
}
export const drop = p => cache.delete(p);
export async function json(p) { if (inl) return JSON.parse(atobUtf(inl[p])); const r = await fetch(url(p)); if (!r.ok) throw new Error(p); return r.json(); }
export async function bytes(p) { if (inl) { const b = atob(inl[p].split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; } const r = await fetch(url(p)); if (!r.ok) throw new Error(p); return r.arrayBuffer(); }
const atobUtf = d => new TextDecoder().decode(Uint8Array.from(atob(d.split(',')[1]), c => c.charCodeAt(0)));
