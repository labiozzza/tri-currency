// MoneyFlip converter offline shell. Child apps own their own workers and caches.
const scope = new URL(self.registration.scope);
const prefix = 'moneyflip-converter-v2:' + scope.pathname + ':';
const name = prefix + 'arcade-hub-20261228-v1';
const precache = ["./","./index.html","./manifest.webmanifest","./cat/run-0.png","./cat/run-1.png","./cat/run-2.png","./cat/run-3.png","./cat/run-4.png","./cat/jump-0.png","./cat/jump-1.png","./cat/jump-2.png","./cat/jump-3.png","./cat/idle-0.png","./cat/idle-1.png","./cat/idle-2.png","./cat/play-0.png","./cat/play-1.png","./cat/play-2.png","./cat/play-3.png","./cat/angry-0.png","./cat/angry-1.png","./cat/angry-2.png","./cat/angry-3.png","./icons/moneyflip-icon-1024.png","./icons/moneyflip-icon-512.png","./icons/moneyflip-icon-192.png","./icons/moneyflip-icon-180.png","./icons/icon.svg","./icons/icon-192.svg","./icons/icon-512.svg","./assets/index-L6Loy07V.css","./assets/index-Be-k-J1F.js"];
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
