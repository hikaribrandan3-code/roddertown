// Every language has every word, in the same shape. Run: node tools/check-words.mjs
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), bad = [];
globalThis.document = { documentElement: {} };
const same = (a, b, at) => { if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return bad.push(at + ' has another shape'); if (typeof a === 'string') { if (!b.trim()) bad.push(at + ' is empty'); const h = s => (s.match(/\{\w+\}|\(X\)|WASD/g) || []).sort().join(); if (h(a) !== h(b)) bad.push(`${at}: ${h(a)} / ${h(b)}`); } else if (typeof a === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!(k in a) || !(k in b)) bad.push(`${at}.${k} is missing`); else same(a[k], b[k], `${at}.${k}`); } };
for (const g of ['grand-prix', 'land-water-sky']) { const { dict } = await import(join(root, `games/${g}/src/i18n.js`)); for (const l of ['pt', 'es']) same(dict.en, dict[l], `${g}.${l}`); }
let n = 0; for (const f of ['town.js', 'club.js', 'visit.js', 'details.js', 'catalog.js', 'stops.js']) for (const m of readFileSync(join(root, f), 'utf8').matchAll(/(['"])((?:(?!\1)[^|\n`<>\\])+(?:\|(?:(?!\1)[^|\n`<>\\])+)+)\1/g)) { n++; if (m[2].split('|').length !== 3) bad.push(`${f}: ${m[2]}`); }
console.log(bad.length ? bad.join('\n') : `All words are there: ${n} texts on the site, both games, three languages`); process.exitCode = bad.length ? 1 : 0;
