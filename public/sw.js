const PREFIX = 'kaonary-shell-v';
const CACHE = PREFIX + '__BUILD_ID__';
const FILES = /*__PRECACHE__*/ {};
const SHELL = '/index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
});

async function precache() {
  // addAll commits atomically. Integrity also rejects a stale shell or an HTML
  // fallback served with status 200 in place of a missing chunk.
  const requests = Object.entries(FILES).map(
    ([path, integrity]) =>
      new Request(path, { integrity, cache: 'no-cache', mode: 'same-origin', redirect: 'error' }),
  );
  if (!FILES[SHELL]) throw new Error('Missing offline inventory');
  const existing = await caches.has(CACHE);
  const cache = await caches.open(CACHE);
  try {
    await cache.addAll(requests);
  } catch (error) {
    if (!existing) await caches.delete(CACHE);
    throw error;
  }
}

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  }
});

const previousBuild = (name) => name.startsWith(PREFIX) && name !== CACHE;

// A tab that chose Later can still request its original hashed files after
// another tab updates. Record its client ID once, then prune on a later activation.
async function retireOldBuilds() {
  const marker = '/__kaonary_previous_clients__';
  const current = await caches.open(CACHE);
  await current.delete(marker); // A rollback can reactivate a retained build.
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const ids = windows.map((client) => client.id);
  for (const name of (await caches.keys()).filter(previousBuild)) {
    const cache = await caches.open(name);
    const saved = await cache.match(marker);
    if (!ids.length || (saved && !(await saved.json()).some((id) => ids.includes(id)))) {
      await caches.delete(name);
    } else if (!saved) {
      await cache.put(marker, new Response(JSON.stringify(ids)));
    }
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      // Cache cleanup is optional if storage is under pressure.
      await retireOldBuilds().catch((error) => console.warn('Deferred old cache cleanup', error));
    })(),
  );
});

async function serve(request, path) {
  const response = await caches.match(path, { cacheName: CACHE });
  if (response) return response;
  if (path.startsWith('/assets/')) {
    for (const name of (await caches.keys()).filter(previousBuild)) {
      const retained = await caches.match(path, { cacheName: name });
      if (retained) return retained;
    }
  }
  return fetch(request);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Keep navigation on the active build until its replacement is fully installed.
  if (request.mode === 'navigate') {
    event.respondWith(serve(request, SHELL));
  } else if (Object.hasOwn(FILES, url.pathname) || url.pathname.startsWith('/assets/')) {
    event.respondWith(serve(request, url.pathname));
  }
});
