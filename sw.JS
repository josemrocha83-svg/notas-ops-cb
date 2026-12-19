// MEEKATS v15: arranque rapido com copia local e atualizacao em segundo plano.
// Nao altera localStorage (RADS, checklists e outros registos).
const CACHE_NAME = 'meekats-v15';
const APP_SHELL = './index.html';
const OPTIONAL = [
  './LISTA%20DE%20FAULT%20RADS.pdf',
  './icon-192.png', './icon-ops.png', './icon-cb.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Sem a pagina principal, nao ativar uma versao nova incompleta.
    await cache.add(new Request(APP_SHELL, {cache: 'reload'}));
    await Promise.allSettled(OPTIONAL.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key =>
      (key.startsWith('ops-cb-') || key.startsWith('meekats-')) && key !== CACHE_NAME
    ).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isPage = request.mode === 'navigate' ||
    url.pathname.endsWith('/index.html') || url.pathname.endsWith('/');

  if (isPage) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const saved = await cache.match(APP_SHELL);
      const refresh = fetch(new Request(APP_SHELL, {cache: 'no-store'}))
        .then(async response => {
          if (response.ok) await cache.put(APP_SHELL, response.clone());
          return response;
        });
      if (saved) {
        // Nunca deixar o arranque dependente da velocidade da rede.
        event.waitUntil(refresh.catch(() => {}));
        return saved;
      }
      try { return await refresh; }
      catch (_) { return Response.error(); }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const saved = await cache.match(request);
    if (saved) return saved;
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (_) {
      return Response.error();
    }
  })());
});
