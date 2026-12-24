const CACHE = 'noel-pwa-v3';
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
      // Stale-while-revalidate: serve the cached page instantly (fast launch),
      // and refresh it in the background so a re-uploaded index.html shows up
      // on the next launch.
      const cached = await cache.match('./index.html');
      if (cached) {
        fetch(req).then((res) => {
          if (res && res.ok) cache.put('./index.html', res.clone()).catch(() => {});
        }).catch(() => {});
        return cached;
      }
      const res = await fetch(req);
      if (res && res.ok) cache.put('./index.html', res.clone()).catch(() => {});
      return res;
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res && res.ok && new URL(req.url).origin === self.location.origin) {
      cache.put(req, res.clone()).catch(() => {});
    }
    return res;
  })());
});
