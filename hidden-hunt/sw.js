const PREFIX = 'hidden-hunt-' + new URL(self.registration.scope).pathname + '-';
const CACHE = PREFIX + '7d3826bd26d192d3';
const FILES = ["./assets/icon-192.png","./assets/icon-512.png","./assets/idle-0.png","./assets/idle-1.png","./assets/idle-2.png","./assets/jump-0.png","./assets/jump-1.png","./assets/jump-2.png","./assets/jump-3.png","./assets/play-0.png","./assets/play-1.png","./assets/play-2.png","./assets/play-3.png","./assets/prop-0.webp","./assets/prop-1.webp","./assets/prop-10.webp","./assets/prop-11.webp","./assets/prop-12.webp","./assets/prop-13.webp","./assets/prop-14.webp","./assets/prop-15.webp","./assets/prop-16.webp","./assets/prop-17.webp","./assets/prop-2.webp","./assets/prop-3.webp","./assets/prop-4.webp","./assets/prop-5.webp","./assets/prop-6.webp","./assets/prop-7.webp","./assets/prop-8.webp","./assets/prop-9.webp","./assets/run-0.png","./assets/run-1.png","./assets/run-2.png","./assets/run-3.png","./assets/run-4.png","./assets/scene-1.webp","./assets/scene-10.webp","./assets/scene-2.webp","./assets/scene-3.webp","./assets/scene-4.webp","./assets/scene-5.webp","./assets/scene-6.webp","./assets/scene-7.webp","./assets/scene-8.webp","./assets/scene-9.webp","./index.html","./manifest.webmanifest","./src/main.js?v=7d3826bd26d192d3","./src/model.js?v=7d3826bd26d192d3","./styles.css?v=7d3826bd26d192d3"];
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
