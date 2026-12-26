// Packs the games' models_*.json (and Grand Prix models/*.json) into small .bin files, without losing a bit.
// Run after exporting models:  node tools/pack-models.mjs
// Layout of the unzipped file: u32 length of the meta JSON, meta JSON, then the original buffer with its columns
// sorted into byte planes of differences. src/decode.js puts it back. The .json files stay for older browsers.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { gzipSync, gunzipSync } from 'node:zlib'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { restore } from '../games/land-water-sky/src/decode.js';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'games');
export const planes = m => [[m.o, 8, m.n, 2], [m.o + m.n * 8, 4, m.n, 1], [m.o + m.n * 12, 4, m.n, 1], [m.o + m.n * 16, m.w ? 4 : 2, m.i, m.w ? 4 : 2]];
function pack(raw, meta) {
  const out = Buffer.from(raw); // start, bytes per row, rows, bytes per number
  for (const m of Object.values(meta)) for (const [at, row, rows, size] of planes(m)) { let w = at; for (let c = 0; c < row; c += size) { const d = new Uint32Array(rows); let last = 0; for (let i = 0; i < rows; i++) { const v = raw.readUIntLE(at + i * row + c, size); d[i] = v - last; last = v; } for (let b = 0; b < size; b++) for (let i = 0; i < rows; i++) out[w++] = d[i] >>> b * 8 & 255; } }
  return out;
}
const files = [...readdirSync(join(root, 'land-water-sky/assets')).filter(f => /^models_.*\.json$/.test(f)).map(f => 'land-water-sky/assets/' + f), ...readdirSync(join(root, 'grand-prix/assets/models')).filter(f => f.endsWith('.json')).map(f => 'grand-prix/assets/models/' + f)];
for (const f of files) {
  const { b64, ...meta } = JSON.parse(readFileSync(join(root, f))), raw = Buffer.from(b64, 'base64'), head = Buffer.from(JSON.stringify(meta)), len = Buffer.alloc(4); len.writeUInt32LE(head.length);
  const bin = gzipSync(Buffer.concat([len, head, pack(raw, meta)]), { level: 9 }), back = gunzipSync(bin), r = restore(back.buffer.slice(back.byteOffset, back.byteOffset + back.length));
  if (!raw.equals(Buffer.from(r.buf)) || JSON.stringify(r.meta) !== JSON.stringify(meta)) throw new Error('not the same: ' + f);
  writeFileSync(join(root, f.replace(/\.json$/, '.bin')), bin); console.log(f, raw.length >> 10, 'KB ->', bin.length >> 10, 'KB');
}
