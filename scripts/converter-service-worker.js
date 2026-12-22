// MoneyFlip converter offline shell. Child apps own their own workers and caches.
const scope = new URL(self.registration.scope);
const prefix = 'moneyflip-converter-v2:' + scope.pathname + ':';
const name = prefix + '__CACHE_VERSION__';
const precache = __PRECACHE__;
const index = new URL('index.html', scope);
const canonical = url => url.origin === scope.origin &&
  (url.pathname === scope.pathname || url.pathname === index.pathname);
const assets = new Set(precache.map(file => new URL(file, scope).href)
  .filter(href => !canonical(new URL(href))));

function converterResponse(response) {
  if (!response.ok || !response.url || !canonical(new URL(response.url))) return false;
  return (response.headers.get('content-type') || '').toLowerCase().includes('text/html');
}

async function oldConverterCache(key) {
  if (key.startsWith(prefix)) return key !== name;
  // Older MoneyFlip releases used a timestamp without a scope in the name.
  if (!/^tri-currency-\d+$/.test(key)) return false;
  const cache = await caches.open(key);
  const requests = await cache.keys();
  return requests.some(request => {
    const url = new URL(request.url);
    return url.origin === scope.origin && url.pathname.startsWith(scope.pathname + 'assets/') &&
      /^index-[A-Za-z0-9_-]+\.js$/.test(url.pathname.slice((scope.pathname + 'assets/').length));
  });
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(name);
    await cache.addAll(precache);
    const shell = await cache.match(index.href);
    if (!shell || !converterResponse(shell) ||
      !(await shell.clone().text()).includes('<title>MoneyFlip — конвертер валют</title>')) {
      await caches.delete(name);
      throw new Error('Invalid MoneyFlip offline shell');
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (await oldConverterCache(key)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;

  if (request.mode === 'navigate') {
    if (!canonical(url)) return;
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        // Navigations never update the shell cache, including redirected responses.
        if (response.redirected || !response.ok) return response;
        if (!converterResponse(response)) throw new Error('Unexpected converter response');
        return response;
      } catch {
        const cache = await caches.open(name);
        return (await cache.match(index.href)) || Response.error();
      }
    })());
    return;
  }
  if (!assets.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(name);
    return (await cache.match(request)) || fetch(request);
  })());
});
