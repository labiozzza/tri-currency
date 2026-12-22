const PREFIX = 'moneyflip-2048-' + new URL(self.registration.scope).pathname + '-';
const CACHE = PREFIX + '5c268fe515fbc990';
const FILES = ["./assets/icon-192.png","./assets/icon-512.png","./assets/icon.svg","./assets/idle-0.png","./assets/idle-1.png","./assets/idle-2.png","./assets/jump-0.png","./assets/jump-1.png","./assets/jump-2.png","./assets/jump-3.png","./assets/play-0.png","./assets/play-1.png","./assets/play-2.png","./assets/play-3.png","./assets/run-0.png","./assets/run-1.png","./assets/run-2.png","./assets/run-3.png","./assets/run-4.png","./index.html","./manifest.webmanifest","./src/animation.js?v=5c268fe515fbc990","./src/audio.js?v=5c268fe515fbc990","./src/cat.js?v=5c268fe515fbc990","./src/game.js?v=5c268fe515fbc990","./src/main.js?v=5c268fe515fbc990","./styles.css?v=5c268fe515fbc990"];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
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
    event.respondWith(fetch(req).catch(() => caches.open(CACHE).then(cache => cache.match('./index.html', { ignoreVary: true }))));
    return;
  }
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, { ignoreVary: true });
    return cached || fetch(req);
  }));
});
