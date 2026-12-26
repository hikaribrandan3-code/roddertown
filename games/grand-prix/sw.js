// Offline after the first visit: files are served from the cache first and refreshed in the background.
const C = 'rgp-e48afe63'; const CORE = ['./', 'index.html', 'css/game.css', 'assets/track.json', 'assets/world/low.webp', 'assets/world/occ.json', 'assets/world/occ.webp', 'assets/fx.webp', 'assets/files.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim()).then(rest)));
// the rest of the game trickles in once the first race is ready to go
async function rest() { const c = await caches.open(C); try { const list = await (await c.match('assets/files.json')).json(); for (const f of list) if (!await c.match(f)) await c.add(f).catch(() => {}); } catch { /* next visit will try again */ } }
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; e.respondWith(caches.open(C).then(async c => { const hit = await c.match(e.request, { ignoreSearch: true }); const net = fetch(e.request).then(r => { if (r.ok && r.status === 200) c.put(u.origin + u.pathname, r.clone()); return r; }); if (hit) { net.catch(() => {}); return hit; } return net; })); });
