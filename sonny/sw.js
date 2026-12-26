// App files: newest from the network, saved copy when offline. Pictures: saved copy first.
const APP = 'sonny-app-v2', PICS = 'sonny-pics-v1', MAX = 900;
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(['./', 'app.css', 'app.js', 'config.js', 'catalog.json', '../Eternalo.ttf'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sonny-') && k !== APP && k !== PICS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'www.sonnyangel.com') {
    e.respondWith(caches.open(PICS).then(async c => {
      const hit = await c.match(e.request); if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') e.waitUntil(c.put(e.request, r.clone()).then(async () => { const k = await c.keys(); if (k.length > MAX) await c.delete(k[0]); }).catch(() => {}));
      return r;
    }));
  } else if (u.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(APP).then(c => c.put(e.request, copy))); } return r; })
      .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
  }
});
