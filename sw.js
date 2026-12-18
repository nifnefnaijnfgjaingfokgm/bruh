// Each navigation chooses a complete, verified study release. A tab that
// started on an older release keeps reading it until the next navigation.
// Keep this worker independent of a particular app bundle or manifest.
const scope = self.registration.scope;
const prefix = 'isomentor-study:' + scope;
const metaName = prefix + ':metadata';
const current = new URL('.study-release',scope).href;
const clientKey = id => current + '?client=' + encodeURIComponent(id);

self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function releaseFor(event) {
  const meta = await caches.open(metaName);
  const nav = event.request.mode === 'navigate';
  const id = nav ? event.resultingClientId : event.clientId;
  if (!nav && id) {
    const pin = await meta.match(clientKey(id));
    if (pin) return pin.json();
  }
  const active = await meta.match(current);
  if (!active) return null;
  if (id) await meta.put(clientKey(id),active.clone());
  return active.json();
}

async function handle(event,url) {
  const request = event.request;
  const release = await releaseFor(event).catch(()=>null);
  if (release && release.paths.includes(url.pathname)) {
    const cached = await caches.match(request,{ cacheName:release.cache, ignoreSearch:true });
    // Do not mix a newer module or answer key into a saved release.
    return cached || Response.error();
  }
  try { return await fetch(request); }
  catch {
    // Keep downloads from the previous service worker usable during migration.
    if (!release) {
      const previous = await caches.match(request,{ cacheName:'hydride-seek', ignoreSearch:true });
      if (previous) return previous;
    }
    return Response.error();
  }
}

self.addEventListener('fetch',event=>{
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(scope) ||
      url.searchParams.has('study-download') || url.href === scope + 'offline-v2.json') return;
  event.respondWith(handle(event,url));
});

// Requested after a successful switch. Keep every open document's pack,
// and discard abandoned staging areas and obsolete document pins.
self.addEventListener('message', event=>{
  if (event.data?.type !== 'study-cleanup' || !event.ports[0]) return;
  event.waitUntil((async()=>{
    const meta = await caches.open(metaName);
    const clients = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const pins = new Set([current,...clients.map(c=>clientKey(c.id))]);
    const keep = new Set();
    for (const key of await meta.keys()) {
      if (!pins.has(key.url)) await meta.delete(key);
      else {
        const res = await meta.match(key);
        if (res) keep.add((await res.json()).cache);
      }
    }
    if (keep.size) for (const key of await caches.keys()) {
      if (key.startsWith(prefix + ':pack:') && !keep.has(key)) await caches.delete(key);
    }
  })().finally(()=>event.ports[0].postMessage('done')));
});
