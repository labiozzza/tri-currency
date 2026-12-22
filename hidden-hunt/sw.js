const PREFIX = 'hidden-hunt-' + new URL(self.registration.scope).pathname + '-';
const CACHE = PREFIX + '6b0fefdc84e602a7';
const FILES = ["./assets/icon-192.png","./assets/icon-512.png","./assets/idle-0.png","./assets/idle-1.png","./assets/idle-2.png","./assets/jump-0.png","./assets/jump-1.png","./assets/jump-2.png","./assets/jump-3.png","./assets/play-0.png","./assets/play-1.png","./assets/play-2.png","./assets/play-3.png","./assets/prop-0.webp","./assets/prop-1.webp","./assets/prop-10.webp","./assets/prop-11.webp","./assets/prop-12.webp","./assets/prop-13.webp","./assets/prop-14.webp","./assets/prop-15.webp","./assets/prop-16.webp","./assets/prop-17.webp","./assets/prop-18.webp","./assets/prop-19.webp","./assets/prop-2.webp","./assets/prop-20.webp","./assets/prop-21.webp","./assets/prop-22.webp","./assets/prop-23.webp","./assets/prop-24.webp","./assets/prop-25.webp","./assets/prop-26.webp","./assets/prop-27.webp","./assets/prop-28.webp","./assets/prop-29.webp","./assets/prop-3.webp","./assets/prop-30.webp","./assets/prop-31.webp","./assets/prop-32.webp","./assets/prop-33.webp","./assets/prop-34.webp","./assets/prop-35.webp","./assets/prop-4.webp","./assets/prop-5.webp","./assets/prop-6.webp","./assets/prop-7.webp","./assets/prop-8.webp","./assets/prop-9.webp","./assets/run-0.png","./assets/run-1.png","./assets/run-2.png","./assets/run-3.png","./assets/run-4.png","./assets/scene-1.webp","./assets/scene-10.webp","./assets/scene-11.webp","./assets/scene-12.webp","./assets/scene-13.webp","./assets/scene-14.webp","./assets/scene-15.webp","./assets/scene-16.webp","./assets/scene-17.webp","./assets/scene-18.webp","./assets/scene-19.webp","./assets/scene-2.webp","./assets/scene-20.webp","./assets/scene-3.webp","./assets/scene-4.webp","./assets/scene-5.webp","./assets/scene-6.webp","./assets/scene-7.webp","./assets/scene-8.webp","./assets/scene-9.webp","./index.html","./manifest.webmanifest","./src/main.js?v=6b0fefdc84e602a7","./src/model.js?v=6b0fefdc84e602a7","./styles.css?v=6b0fefdc84e602a7"];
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
