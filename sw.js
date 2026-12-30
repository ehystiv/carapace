// Lets the game open without a network. tools/build.mjs fills in the version and the list of files.
const VERSION = 'dev', FILES = [], CACHE = 'carapace-' + VERSION;
/** One file for the copy. The host can still send the old one just after a release, so its content must name this version. */
async function take(c, f) {
  const own = f === './' || f.includes('?v=');
  for (const cache of own && f !== './' ? ['default', 'reload'] : ['reload']) {
    const r = await fetch(f, { cache }); if (!r.ok) throw new Error(f + ' ' + r.status);
    if (!own || (await r.clone().text()).includes(VERSION)) return c.put(f, r);
  }
  throw new Error(f + ' is not ' + VERSION); // the browser tries again at the next visit
}
addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(CACHE); await Promise.all(FILES.map(f => take(c, f))); await skipWaiting(); })()));
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('carapace-') && k !== CACHE) await caches.delete(k); await clients.claim(); })()));
/** Pages: the network first, so a new version arrives at once; the kept copy when it is missing or slow. */
async function page(q) {
  const kept = async () => { const c = await caches.open(CACHE); return (await c.match(q, { ignoreSearch: true })) ?? c.match('./'); }, slow = new Promise(r => setTimeout(r, 4000));
  const net = fetch(q.url, { cache: 'no-cache' }); // never an old page from the browser's own store
  net.catch(() => {}); const first = await Promise.race([net.catch(() => null), slow]); if (first?.ok) return first;
  return (await kept()) ?? net;
}
addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  e.respondWith(q.mode === 'navigate' ? page(q) : caches.open(CACHE).then(c => c.match(q)).then(r => r ?? fetch(q)));
});
