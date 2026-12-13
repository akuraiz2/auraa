const CACHE_NAME = 'aura-app-20261213-v540';
const ASSETS = ['./', './index.html', './manifest.json'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => Promise.all(ASSETS.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => null))))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : null)))).then(() => self.clients.claim())
  );
});

// Only the app files are handled here. Firebase/Firestore, Google, fonts, uploads,
// videos (Range requests) and every non-GET request go straight to the network.
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  const p = u.pathname;
  const shell = r.mode === 'navigate' || p === '/' || /\/(index\.html|sw\.js|manifest\.json)$/.test(p);
  if (!shell) return;
  e.respondWith(
    fetch(new Request(r, { cache: 'no-store' })).catch(() => caches.match(r).then((m) => m || caches.match('./index.html')))
  );
});