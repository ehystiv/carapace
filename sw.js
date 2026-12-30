// Lets the game open without a network. tools/build.mjs fills in the version and the list of files.
const VERSION = 'dev', FILES = [], CACHE = 'carapace-' + VERSION;
addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(CACHE); await Promise.all(FILES.map(async f => { const r = await fetch(f, f.endsWith('./') || f.endsWith('.html') ? { cache: 'reload' } : {}); if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(f, r); })); await skipWaiting(); })()));
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('carapace-') && k !== CACHE) await caches.delete(k); await clients.claim(); })()));
/** Pages: the network first, so a new version arrives at once; the kept copy when it is missing or slow. */
async function page(q) {
  const kept = async () => { const c = await caches.open(CACHE); return (await c.match(q, { ignoreSearch: true })) ?? c.match('./'); }, slow = new Promise(r => setTimeout(r, 4000));
  const net = fetch(q); net.catch(() => {}); const first = await Promise.race([net.catch(() => null), slow]); if (first?.ok) return first;
  return (await kept()) ?? net;
}
addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  e.respondWith(q.mode === 'navigate' ? page(q) : caches.open(CACHE).then(c => c.match(q)).then(r => r ?? fetch(q)));
});
