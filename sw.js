// Offline support: this site's own files are fetched fresh when online and kept;
// the kept copy is used when offline. "Save the site for offline use" (About) keeps them all at once.
// Lookups on other sites (PubChem, OPSIN, NCI) always go to the network.
const CACHE = 'hydride-seek';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(req).then(async res => {
    if (res.ok && res.type === 'basic') (await caches.open(CACHE)).put(req, res.clone());
    return res;
  }).catch(async () => (await caches.match(req, { ignoreSearch: true }))
    || (req.mode === 'navigate' && await caches.match(new URL('./', self.registration.scope).href))
    || Response.error()));
});
