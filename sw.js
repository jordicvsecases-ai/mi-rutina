// Guarda la app en el dispositivo para que funcione sin conexión y enseña los avisos.
const V = 'rutina-bfac6e2b56', FILES = ["./", "anim.js", "app.css", "app.js", "banca.jpg", "banco.jpg", "barraz.jpg", "coach.js", "cuadriceps.jpg", "data.js", "dominada.jpg", "g-asa.jpg", "g-cuerda.jpg", "g-dominada.jpg", "g-hombro.jpg", "g-olimpica.jpg", "g-recta.jpg", "g-v.jpg", "g-zigzag.jpg", "hombro.jpg", "ia.js", "icon-180.png", "icon-192.png", "icon-512.png", "jalon.jpg", "mancuernas.jpg", "manifest.webmanifest", "nube.js", "pecdeck.jpg", "plan.js", "polea.jpg", "prensa.jpg", "remo.jpg", "scott.jpg", "smith.jpg", "sync.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('rutina-') && k !== V && k !== 'rutina-letra').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(caches.open('rutina-letra').then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; })));
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(V).then(async c => await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
self.addEventListener('push', e => { let m = {}; try { m = e.data.json(); } catch {} e.waitUntil(self.registration.showNotification(m.title || 'DeepGYM', { body: m.body || 'Tienes un aviso.', tag: m.tag || 'aviso', ...(m.tag === 'descanso' ? { renotify: true, vibrate: [400, 150, 400, 150, 700] } : {}), icon: 'icon-192.png', lang: 'es' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(w => w.length ? w[0].focus() : self.clients.openWindow('./'))); });
