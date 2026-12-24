const CACHE = 'noel-pwa-v2';
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const isNav = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isNav) {
      // Always try the network first for the page so re-uploading index.html is
      // picked up immediately; fall back to the cached copy when offline.
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch (err) {
        const fallback = await cache.match(req, { ignoreSearch: true }) ||
          await cache.match('./index.html');
        if (fallback) return fallback;
        throw err;
      }
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok && new URL(req.url).origin === self.location.origin) {
        cache.put(req, res.clone()).catch(() => {});
      }
      return res;
    } catch (err) {
      throw err;
    }
  })());
});
