const CACHE_NAME = 'island-pet-pwa-__APP_VERSION__';
const ART_CACHE_NAME = 'island-pet-art-__ART_VERSION__';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];
const ART_ASSETS = [
  './assets/sprites-data.js',
  './assets/cgs-data.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then((c) =>
        Promise.all(ASSETS.map((u) => fetch(new Request(u, { cache: 'no-cache' })).then((r) => {
          if (r && r.status === 200) return c.put(u, r);
        })))
      ),
      caches.open(ART_CACHE_NAME).then((c) => c.addAll(ART_ASSETS))
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(
        ks
          .filter((k) => k !== CACHE_NAME && k !== ART_CACHE_NAME)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const req = e.request;
  const url = new URL(req.url);
  const isArt = url.pathname.endsWith('/assets/sprites-data.js') || url.pathname.endsWith('/assets/cgs-data.js');
  const isDoc = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');

  if (isArt) {
    e.respondWith(
      caches.open(ART_CACHE_NAME).then((cache) =>
        cache.match(req).then((hit) => hit || fetch(req).then((r) => {
          if (r && r.status === 200 && r.type === 'basic') {
            cache.put(req, r.clone());
          }
          return r;
        }))
      )
    );
    return;
  }

  if (isDoc) {
    e.respondWith(
      fetch(new Request(req, { cache: 'no-cache' })).then((r) => {
        if (r && r.status === 200 && r.type === 'basic') {
          const cp = r.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, cp));
        }
        return r;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      if (!r || r.status !== 200 || r.type !== 'basic') return r;
      const cp = r.clone();
      caches.open(CACHE_NAME).then((c) => c.put(req, cp));
      return r;
    }).catch(() => caches.match('./index.html')))
  );
});
