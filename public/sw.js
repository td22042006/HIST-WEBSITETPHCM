/**
 * LECO-LINK TP.HCM Service Worker (PWA v1)
 * - Precaches core app shell & offline page
 * - Network-First for HTML navigations (fresh CMS data when online, cached/offline fallback when offline)
 * - Stale-While-Revalidate for CSS, JS, and images
 */
const CACHE_VERSION = 'lecolink-pwa-v2';
const APP_SHELL = [
  '/offline.html',
  '/site.webmanifest',
  '/images/leco-link-logo.png',
  '/images/leco-link-favicon-192.png',
  '/images/leco-link-icon-512.png',
  '/images/leco-link-icon.svg',
  '/css/tokens.css?v=4',
  '/css/main.css?v=15',
  '/css/editorial-home.css?v=22',
  '/css/responsive-desktop-mirror.css?v=11'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin') || url.pathname.startsWith('/videos/')) {
    return;
  }

  // HTML page navigations -> Network-First with cache + offline.html fallback
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('/offline.html')))
    );
    return;
  }

  // Static CSS / JS / Images -> Stale-While-Revalidate
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
