// FIT app service worker. Versie wordt bij elke build vervangen, zodat de app de nieuwe pagina's ophaalt.
const V = 'fit-20261211070556';
const KERN = ['./', 'index.html', 'trainingsplan.html', 'loopdagboek.html', 'gewicht.html', 'invoer.html', 'league.html', 'league.json', 'secties.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(KERN.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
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
