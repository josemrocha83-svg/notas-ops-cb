/* Meekats offline v1: conserva dados locais e suporta navegacao sem rede. */
const VERSION = 'meekats-offline-20261220-v4';
const CORE = new URL('./', self.registration.scope).pathname;
const CACHE = VERSION;
const APP = new URL('index.html', self.registration.scope).href;
const OPTIONAL = ['manifest.webmanifest', 'icon-192.png', 'icon-ops.png', 'icon-cb.png', 'WARTHOGS-transparent.png', 'LISTA%20DE%20FAULT%20RADS.pdf'];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.add(new Request(APP, {cache: 'reload'}));
    await Promise.allSettled(OPTIONAL.map(async file => {
      const url = new URL(file, self.registration.scope).href;
      const response = await fetch(url, {cache: 'reload'});
      if (response.ok) await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('meekats-offline-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await Promise.race([
          fetch(request),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3500))
        ]);
        if (response.ok) await cache.put(APP, response.clone());
        return response;
      } catch (_) {
        return (await cache.match(APP)) || Response.error();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request, {ignoreSearch: true});
    if (saved) return saved;
    try {
      const response = await fetch(request);
      if (response.ok && ['style', 'script', 'image', 'document'].includes(request.destination)) {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (_) { return Response.error(); }
  })());
});
