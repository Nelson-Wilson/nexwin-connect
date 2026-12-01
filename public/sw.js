/* ═══════════════════════════════════════════════════════════
   NexWin Connect — Service Worker
   Strategy: network-first for navigation, cache-first for static
   assets only. Supabase, API routes and private pages are never
   cached so data and sessions always come from the network.
   ═══════════════════════════════════════════════════════════ */

const CACHE_NAME = 'nexwin-connect-v2';
const OFFLINE_URL = '/';
const PRECACHE_ASSETS = ['/', '/icons/icon-192.png', '/icons/icon-512.png', '/favicon.ico'];

const PRIVATE_PREFIXES = [
  '/painel',
  '/login',
  '/registar',
  '/onboarding',
  '/recuperar-senha',
  '/redefinir-senha',
  '/api/',
];

function isCacheableAsset(url) {
  if (url.origin !== self.location.origin) return false;
  if (PRIVATE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return false;
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/favicon.ico' ||
    /\.(?:css|js|png|jpg|jpeg|webp|avif|svg|gif|ico|woff2?)$/i.test(url.pathname)
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Never intercept Supabase, analytics or any cross-origin request.
  if (url.origin !== self.location.origin) return;

  // Navigation: always try the network first, fall back to the shell.
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (!isCacheableAsset(url)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) return cached;

      const response = await fetch(event.request);
      if (response.ok) cache.put(event.request, response.clone());
      return response;
    })
  );
});
