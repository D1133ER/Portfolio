/* ─────────────────────────────────────────────────────────────────────────────
 * Nischal Portfolio — Service Worker
 * Strategy:
 *   • API routes            → network-only (always fresh)
 *   • Navigations / HTML    → network-first, fallback to cached shell / offline
 *   • Hashed build assets   → cache-first (safe: filenames change per build)
 *   • Other same-origin GET → network-first with cache fallback
 * ────────────────────────────────────────────────────────────────────────────*/

const CACHE_NAME    = 'nischal-portfolio-v3';
const OFFLINE_URL   = '/';
const PRECACHE      = [
  '/',
  '/desktop?enter=1', // React app entry reached from the static shell's Log In
  '/nischal-bhandari-cv.pdf',
  '/avatar.jpg',
  '/wallpapers/gurucool-logic-imagination.webp',
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function isCacheable(response) {
  return response && response.ok && response.type === 'basic';
}

function cacheResponse(request, response) {
  if (!isCacheable(response)) return;
  const clone = response.clone();
  caches.open(CACHE_NAME)
    .then((cache) => cache.put(request, clone))
    .catch(() => { /* quota exceeded or storage disabled — ignore */ });
}

async function fetchAndCache(request) {
  const response = await fetch(request);
  cacheResponse(request, response);
  return response;
}

async function networkFirst(request, offlineFallback) {
  try {
    return await fetchAndCache(request);
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (offlineFallback) {
      const shell = await caches.match(OFFLINE_URL);
      if (shell) return shell;
      return new Response('Offline — open the portfolio online to continue.', {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    return new Response(JSON.stringify({ error: 'Offline' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  return fetchAndCache(request);
}

// ── Install ───────────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        PRECACHE.map(async (url) => {
          try {
            const response = await fetch(new Request(url, { cache: 'reload' }));
            if (isCacheable(response)) await cache.put(url, response);
          } catch {
            // Precache is best-effort — a missing asset should not block install.
          }
        }),
      ))
      .then(() => self.skipWaiting()),
  );
});

// ── Activate ──────────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldCaches = keys.filter((k) => k !== CACHE_NAME);

    await Promise.all(oldCaches.map((k) => caches.delete(k)));
    await self.clients.claim();

    // If this activation replaced an older cache (i.e. a new deployment just
    // shipped), reload open tabs once so they stop running stale HTML/JS that
    // may reference chunks which no longer exist on the server.
    //
    // NOTE: do NOT await these navigations inside waitUntil — the navigation
    // request is handled by this very worker's fetch handler, which cannot run
    // until activation has completed. Awaiting here would deadlock the update.
    if (oldCaches.length > 0) {
      const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: false });
      clientList.forEach((client) => {
        client.navigate(client.url).catch(() => {});
      });
    }
  })());
});

// ── Fetch ─────────────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET and cross-origin requests
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  // API routes — always hit the network (never serve stale API data)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirst(request, false));
    return;
  }

  // Hashed Next.js build assets — safe to serve cache-first
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Navigations / HTML — prefer fresh network response, fall back to cached shell
  const isNavigation =
    request.mode === 'navigate' ||
    (request.headers.get('accept') || '').includes('text/html');

  if (isNavigation) {
    event.respondWith(networkFirst(request, true));
    return;
  }

  // Everything else (images, fonts, PDF, manifest) — network-first, cache fallback
  event.respondWith(networkFirst(request, false));
});
