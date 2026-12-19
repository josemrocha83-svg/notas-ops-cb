// MEEKATS - Service Worker
// Atualização automática e funcionamento offline
// Não altera os dados guardados em localStorage.

const CACHE_NAME = 'meekats-v14';

const CORE = [
  './',
  './index.html'
];

const OPTIONAL = [
  './LISTA%20DE%20FAULT%20RADS.pdf',
  './icon-192.png',
  './icon-ops.png',
  './icon-cb.png'
];

// INSTALAÇÃO
self.addEventListener('install', event => {
  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await Promise.allSettled(
        [...CORE, ...OPTIONAL].map(url => cache.add(url))
      );
    })
  );
});

// ATIVAÇÃO
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          (key.startsWith('ops-cb-') ||
           key.startsWith('meekats-')) &&
          key !== CACHE_NAME
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

// PEDIDOS
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  const isPage =
    request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/');

  if (isPage) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request, {
          cache: 'no-store'
        });

        if (response.ok) {
          await cache.put(
            './index.html',
            response.clone()
          );
        }

        return response;

      } catch (error) {
        return (
          await cache.match('./index.html')
        ) || Response.error();
      }
    })());

    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    try {
      const response = await fetch(request);

      if (response.ok) {
        await cache.put(
          request,
          response.clone()
        );
      }

      return response;

    } catch (error) {
      return (
        await cache.match(request)
      ) || Response.error();
    }
  })());
});
