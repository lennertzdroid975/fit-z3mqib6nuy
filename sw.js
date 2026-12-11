// FIT app service worker. Versie wordt bij elke build vervangen, zodat de app de nieuwe pagina's ophaalt.
const V = 'fit-20261211075215';
caches.open('fit-log').then(c => c.put('sw-versie', new Response(V))).catch(() => {});
const KERN = ['./', 'index.html', 'trainingsplan.html', 'loopdagboek.html', 'gewicht.html', 'invoer.html', 'league.html', 'league.json', 'secties.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(KERN.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  caches.open('fit-log').then(c => c.put('sw-versie', new Response(V))).catch(() => {});
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'fit-log').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const eigen = new URL(r.url).origin === location.origin;
  if (eigen) {
    // Eerst netwerk (altijd de nieuwste stand), offline terugvallen op cache
    e.respondWith(fetch(r, {cache: 'no-cache'}).then(res => {
      if (res.ok) { const k = res.clone(); caches.open(V).then(c => c.put(r, k)); }
      return res;
    }).catch(() => caches.match(r, {ignoreSearch: true}).then(m => m || caches.match('index.html'))));
  } else {
    // Lettertypes e.d.: cache eerst
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      const k = res.clone(); caches.open(V).then(c => c.put(r, k)); return res;
    })));
  }
});

// Ochtendmelding
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = {body: e.data && e.data.text()}; }
  caches.open('fit-log').then(c => c.put('laatste-push', new Response(new Date().toISOString()))).catch(() => {});
  e.waitUntil(self.registration.showNotification(d.title || 'Goedemorgen Len', {
    body: d.body || 'Ochtendcheck: gewicht, achilles en je werkdag. Tik om in te vullen.',
    icon: 'icon-192.png', badge: 'icon-192.png', tag: 'fit-ochtend', renotify: true, data: {url: d.url || 'invoer.html'}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || 'invoer.html', self.registration.scope).href;
  e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => {
    for (const c of cs) { if ('navigate' in c) return c.focus().then(() => c.navigate(url)); }
    return clients.openWindow(url);
  }));
});
self.addEventListener('message', e => { if (e.data === 'versie' && e.source) e.source.postMessage({versie: V}); });
