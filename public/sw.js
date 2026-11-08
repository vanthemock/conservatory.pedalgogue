/**
 * Safe Service Worker Pre-Cacher & Fetch Handler (sw.js)
 * Prevents opaque Google Fonts responses from crashing FetchEvent or aborting app-shell caching!
 */
const CACHE_NAME = 'pedalgogue-studio-v3.2.0';
const CORE_SAME_ORIGIN_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // 1. Always cache same-origin HTML/JS/CSS shell first (never mix external CDNs into addAll!)
      await Promise.all(
        CORE_SAME_ORIGIN_ASSETS.map((assetUrl) => cache.add(assetUrl).catch(() => {}))
      );

      // 2. Discover and cache built Vite/bundled JS & CSS assets from index.html
      try {
        const res = await fetch('/index.html', { cache: 'no-cache' });
        const html = await res.text();
        const assetMatches = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
        for (const assetUrl of assetMatches) {
          await cache.add(assetUrl).catch(() => {});
        }
      } catch (_) {}
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('pedalgogue-studio-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Guard against Google Fonts opaque-response crashes when offline!
  if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(req);
        // NEVER return an opaque response to a non-no-cors request!
        if (cached && !(cached.type === 'opaque' && req.mode !== 'no-cors')) {
          return cached;
        }
        try {
          // Always fetch Google Fonts with explicit CORS mode so responses are non-opaque (status 200)
          const netRes = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
          if (netRes && netRes.ok && netRes.type !== 'opaque') {
            cache.put(req, netRes.clone()).catch(() => {});
          }
          return netRes;
        } catch (_) {
          // Offline fallback: return valid empty CSS so system fonts take over silently without net::ERR_FAILED
          return new Response('/* Offline system-font fallback */', {
            status: 200,
            headers: { 'Content-Type': 'text/css; charset=utf-8' }
          });
        }
      })()
    );
    return;
  }

  // Same-Origin App Shell & Bundles: Cache-First with Network Fallback, and "/index.html" SPA Navigation Fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(req, { ignoreSearch: true });
        if (cached) return cached;
        try {
          const netRes = await fetch(req);
          if (netRes && netRes.ok) {
            cache.put(req, netRes.clone()).catch(() => {});
          }
          return netRes;
        } catch (_) {
          if (req.mode === 'navigate') {
            const shell = (await cache.match('/index.html')) || (await cache.match('/'));
            if (shell) return shell;
          }
          return new Response('Offline', { status: 503 });
        }
      })()
    );
  }
});
