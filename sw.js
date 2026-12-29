/* Offline support. Online you always get the newest book; without a network you get the copy from your last visit. */
const CACHE = 'system-commands-v4', OURS = /^(system-commands|navigating-linux)-/; // other sites on the same address keep their own caches
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => OURS.test(k) && k !== CACHE); await Promise.all(old.map(k => caches.delete(k))); await self.clients.claim();
    // a reader who still sees the first edition of the book is moved to this one at once
    if (old.some(k => k.startsWith('navigating-linux'))) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
  })());
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => hit || (e.request.mode === 'navigate' ? c.match('./') : undefined)));
  // GitHub Pages lets a browser keep a page for ten minutes; no-cache asks if there is a newer one, and is a tiny request if not
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); } return r; }).catch(() => saved().then(hit => hit || Response.error())));
});
