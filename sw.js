// Meekats: recuperacao temporaria do arranque.
// O navegador pede os ficheiros diretamente ao servidor.
// Nao apaga localStorage, RADS ou checklists.
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
// Sem handler de fetch: evita servir HTML antigo da cache.
// Nota: o modo offline fica temporariamente indisponivel.
