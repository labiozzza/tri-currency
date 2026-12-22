const PREFIX = 'moneyflip-2048-' + new URL(self.registration.scope).pathname + '-';
const VERSION = '__CACHE_VERSION__';
const CACHE = PREFIX + VERSION;
const FILES = __PRECACHE__;
async function installCoherentRelease() {
  const cache = await caches.open(CACHE);
  try {
    // CDN propagation may temporarily mix releases even for revisioned URLs.
    // Verify every asset before activation; a failed candidate never displaces
    // the previous working offline release.
    for (let i=0; i<FILES.length; i+=6) {
      await Promise.all(FILES.slice(i,i+6).map(async entry => {
        const canonical = new URL(entry.url, self.registration.scope);
        const network = new URL(canonical);
        network.searchParams.set('v', VERSION);
        const response = await fetch(network, {cache:'reload'});
        if (!response.ok || response.type === 'opaque') throw new Error('Incomplete release: '+entry.url);
        const bytes = await response.clone().arrayBuffer();
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
          .map(byte=>byte.toString(16).padStart(2,'0')).join('');
        if (hash !== entry.sha256) throw new Error('Mixed release: '+entry.url);
        await cache.put(canonical, response);
      }));
    }
    await self.skipWaiting();
  } catch(error) {
    await caches.delete(CACHE);
    throw error;
  }
}
self.addEventListener('install', event => event.waitUntil(installCoherentRelease()));
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate') {
    event.respondWith(caches.open(CACHE).then(async cache =>
      (await cache.match('./index.html', {ignoreVary:true})) || fetch(req)));
    return;
  }
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, {ignoreVary:true});
    return cached || fetch(req);
  }));
});
