const CACHE = 'noel-pwa-v4';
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
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isNav = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');
  // Only the app page itself ('/noel/' or '/noel/index.html') goes through the
  // page cache. Other files must never be stored as the page (a navigation to
  // sw.js once poisoned the cache and showed the script as the home page).
  const isAppPage = isNav &&
    (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html'));
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isAppPage) {
      // Stale-while-revalidate: serve the cached page instantly (fast launch),
      // and refresh it in the background so a re-uploaded index.html shows up
      // on the next launch.
      const cached = await cache.match('./index.html');
      if (cached) {
        fetch(req).then((res) => {
          if (res && res.ok && (res.headers.get('content-type') || '').includes('text/html')) {
            cache.put('./index.html', res.clone()).catch(() => {});
          }
        }).catch(() => {});
        return cached;
      }
      const res = await fetch(req);
      if (res && res.ok && (res.headers.get('content-type') || '').includes('text/html')) {
        cache.put('./index.html', res.clone()).catch(() => {});
      }
      return res;
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  })());
});
