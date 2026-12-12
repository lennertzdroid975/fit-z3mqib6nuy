// FIT app service worker. Versie wordt bij elke build vervangen, zodat de app de nieuwe pagina's ophaalt.
const V = 'fit-20261212060642';
caches.open('fit-log').then(c => c.put('sw-versie', new Response(V))).catch(() => {});
const KERN = ['./', 'index.html', 'trainingsplan.html', 'loopdagboek.html', 'gewicht.html', 'invoer.html', 'eten.html', 'gym.html', 'league.html', 'league.json', 'secties.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(KERN.map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {})))).then(() => self.skipWaiting()));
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

// Meldingen (ochtend 7:00, avond 20:00). Slim: leest de status die de app in cache 'fit-log' zet.
const isoD = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
async function leesStatus() { try { const c = await caches.open('fit-log'), m = await c.match('status'); return m ? await m.json() : {}; } catch (x) { return {}; } }
async function stil(titel, tekst) { // gebruiker hoeft niets: korte stille melding die meteen weer verdwijnt
  await self.registration.showNotification(titel, {body: tekst, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'fit-stil', silent: true});
  await new Promise(r => setTimeout(r, 2500));
  (await self.registration.getNotifications({tag: 'fit-stil'})).forEach(n => n.close());
}
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = {body: e.data && e.data.text()}; }
  caches.open('fit-log').then(c => c.put('laatste-push', new Response(new Date().toISOString()))).catch(() => {});
  e.waitUntil((async () => {
    const st = await leesStatus(), nu = new Date(), T = isoD(nu), ing = (st.ingevuld || {})[T] || {};
    const plan = ((st.plan || {})[T] || []).map(x => x === 'Pees' ? 'Peesblok' : x).filter(x => x !== 'Rust');
    const opts = {icon: 'icon-192.png', badge: 'icon-192.png', renotify: true};
    if (d.soort === 'avond') {
      const gedaan = ing.training || [], open = plan.filter(x => !gedaan.includes(x));
      if (!open.length || gedaan.includes('Niets')) return stil('FIT', 'Niets meer in te vullen vandaag');
      const kracht = open.some(x => /^Kracht|Peesblok/.test(x));
      return self.registration.showNotification('Hoe ging ' + open.join(' + ') + '?', Object.assign(opts, {tag: 'fit-avond',
        body: kracht ? 'Tik om je training per oefening in te vullen.' : 'Tik om in te vullen. Strava-runs haal ik zelf op.', data: {url: kracht ? 'gym.html' : 'invoer.html'}}));
    }
    if (d.soort === 'ochtend' && (ing.gewicht || (st.gewogen || []).includes(T))) return stil('FIT', 'Vandaag al ingevuld ✓');
    let body = d.body || 'Gewicht, achilles en je werkdag invullen? Tik hier.';
    if (d.soort === 'ochtend') {
      body = 'Gewicht, achilles en werkdag invullen? Tik hier.' + (plan.length ? ' Vandaag: ' + plan.join(' + ') + '.' : '');
      if (nu.getDay() === 1 && st.week) body = st.week + ' ' + body;
    }
    return self.registration.showNotification(d.title || (nu.getDay() === 1 && d.soort === 'ochtend' ? 'Goedemorgen Len · weekrapport' : 'Goedemorgen Len'),
      Object.assign(opts, {body, tag: 'fit-ochtend', data: {url: d.url || 'invoer.html'}}));
  })());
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

// Abonnement vernieuwd door de browser: meteen opnieuw aanmelden en doorgeven
self.addEventListener('pushsubscriptionchange', e => {
  e.waitUntil((async () => {
    const oud = e.oldSubscription, opts = oud && oud.options ? oud.options : null;
    const sub = e.newSubscription || (opts ? await self.registration.pushManager.subscribe(opts) : null);
    if (!sub) return;
    const bd = new URLSearchParams(); bd.set('entry.960229494', JSON.stringify({v: 1, type: 'push', sub: sub.toJSON(), verstuurd: new Date().toISOString(), auto: 'sw'}));
    await fetch('https://docs.google.com/forms/d/e/1FAIpQLSf5IUe_Y_k7nB95U2T-3P_sJ3Vv0IWPMmpliKsLRFUIr4mWEA/formResponse', {method: 'POST', mode: 'no-cors', body: bd});
  })().catch(() => {}));
});
