/* TriCurrency offline shell */
const CACHE = 'tri-currency-1797899789376';
const PRECACHE = ["./","./index.html","./manifest.webmanifest","./cat/run-0.png","./cat/run-1.png","./cat/run-2.png","./cat/run-3.png","./cat/run-4.png","./cat/jump-0.png","./cat/jump-1.png","./cat/jump-2.png","./cat/jump-3.png","./cat/idle-0.png","./cat/idle-1.png","./cat/idle-2.png","./cat/play-0.png","./cat/play-1.png","./cat/play-2.png","./cat/play-3.png","./cat/angry-0.png","./cat/angry-1.png","./cat/angry-2.png","./cat/angry-3.png","./icons/moneyflip-icon-1024.png","./icons/moneyflip-icon-512.png","./icons/moneyflip-icon-192.png","./icons/moneyflip-icon-180.png","./icons/icon.svg","./icons/icon-192.svg","./icons/icon-512.svg","./assets/index-L6Loy07V.css","./assets/index-Be-k-J1F.js"];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('tri-currency-') && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put('./index.html', copy));
      return response;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  const sameOrigin = new URL(request.url).origin === self.location.origin;
  event.respondWith(caches.match(request, { ignoreVary: sameOrigin }).then((cached) => {
    const fresh = fetch(request).then((response) => {
      if (response.ok && new URL(request.url).origin === self.location.origin) caches.open(CACHE).then((cache) => cache.put(request, response.clone()));
      return response;
    }).catch(() => cached);
    return cached || fresh;
  }));
});