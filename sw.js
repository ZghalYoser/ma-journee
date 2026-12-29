// Garde une copie des fichiers pour que l'appli s'ouvre sans Internet.
const CACHE = 'ma-journee-v2';
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

// Ne supprime que les anciens caches de Ma journée : les autres sites du même domaine ont les leurs.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('ma-journee-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Internet d'abord (pour avoir la dernière version), sinon la copie.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copie = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copie))); }
      return r;
    }).catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || Response.error()))
  );
});
