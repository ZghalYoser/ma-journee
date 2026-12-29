// Coquille de l'app disponible hors connexion, réception des rappels. Les données et photos privées ne passent jamais par ce cache.
const V = 'dearme-202612291216', BASE = new URL('./', self.location).href;
self.addEventListener('install', (e) => e.waitUntil((async () => { const c = await caches.open(V), r = await fetch(BASE, { cache: 'reload' }), html = await r.clone().text(); await c.put(BASE, r); const a = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => new URL(m[1], BASE).href); await c.addAll(a); self.skipWaiting(); })()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if ((k.startsWith('dearme-') && k !== V) || k.startsWith('ma-journee-')) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(BASE)) return;
  if (e.request.mode === 'navigate') { e.respondWith((async () => { const c = await caches.open(V); try { const r = await fetch(e.request); if (r.ok) void c.put(BASE, r.clone()); return r; } catch { return (await c.match(BASE)) ?? Response.error(); } })()); return; }
  if (/\/(assets|img|icons|ocr)\//.test(u.pathname)) e.respondWith((async () => { const c = await caches.open(V), h = await c.match(e.request, { ignoreSearch: true }); if (h) return h; const r = await fetch(e.request); if (r.ok) void c.put(e.request, r.clone()); return r; })());
});
self.addEventListener('push', (e) => { let d = {}; try { d = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(d.title || 'Dear Me', { body: d.body || '', icon: BASE + 'icons/icon-192.png', badge: BASE + 'icons/icon-192.png', tag: d.tag, data: { url: d.url || '#/' }, lang: 'fr' })); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); const t = BASE + e.notification.data.url; e.waitUntil((async () => { const w = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); for (const c of w) if (c.url.startsWith(BASE)) { await c.navigate(t).catch(() => {}); return c.focus(); } return self.clients.openWindow(t); })()); });
