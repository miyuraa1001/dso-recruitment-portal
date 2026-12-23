/**
 * Service Worker Khusus Portal Admin HRD (/hrd-portal)
 * E-PKB Digital Recruitment Portal v2.1
 *
 * Strategi Keamanan & Cache:
 * - Scope terisolasi hanya pada /hrd-portal (tidak menyentuh halaman kandidat '/').
 * - Seluruh endpoint /api/* bersifat Network-Only (tidak pernah di-cache demi keamanan data).
 * - Shell UI (/hrd-portal & aset statis) menggunakan Network-First dengan fallback cache.
 */

const CACHE_NAME = 'epkb-hrd-shell-v2.28';
const APP_SHELL_ASSETS = [
  '/hrd-portal',
  '/hrd-manifest.webmanifest',
  '/src/styles/tokens.css',
  '/src/styles/hrd-portal.css',
  '/src/styles/custom-controls.css',
  '/src/shared/api-client.js',
  '/src/shared/utils.js',
  '/src/shared/custom-controls.js',
  '/src/shared/app-dialog.js',
  '/src/hrd/auth.js',
  '/src/hrd/zip-exporter.js',
  '/src/hrd/pwa.js',
  '/src/hrd/wa-sender.js',
  '/src/hrd/main.js',
  '/assets/icons/hrd-icon-192.png',
  '/assets/icons/hrd-icon-512.png',
  '/assets/icons/apple-touch-icon.png',
  '/assets/icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('epkb-hrd-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Jangan pernah cache API atau data sensitif kandidat
  if (url.pathname.startsWith('/api/')) return;

  // Network-first untuk memastikan Admin HRD selalu mendapatkan versi terbaru
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return networkResponse;
      })
      .catch(() => caches.match(request))
  );
});
