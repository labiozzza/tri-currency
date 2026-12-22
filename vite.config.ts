import { defineConfig, type Plugin } from 'vite';

function serviceWorkerPlugin(): Plugin {
  return {
    name: 'tri-currency-service-worker',
    generateBundle(_, bundle) {
      const builtAssets = Object.keys(bundle).filter((name) => /\.(?:js|css|html|svg|webmanifest|woff2?)$/i.test(name));
      const catFrames = [
        ...[0, 1, 2, 3, 4].map((frame) => `./cat/run-${frame}.png`),
        ...[0, 1, 2, 3].map((frame) => `./cat/jump-${frame}.png`),
        ...[0, 1, 2].map((frame) => `./cat/idle-${frame}.png`),
        ...[0, 1, 2, 3].map((frame) => `./cat/play-${frame}.png`),
        ...[0, 1, 2, 3].map((frame) => `./cat/angry-${frame}.png`),
      ];
      const appIcons = ['./icons/moneyflip-icon-1024.png', './icons/moneyflip-icon-512.png', './icons/moneyflip-icon-192.png', './icons/moneyflip-icon-180.png'];
      const precache = ['./', './index.html', './manifest.webmanifest', ...catFrames, ...appIcons, './icons/icon.svg', './icons/icon-192.svg', './icons/icon-512.svg', ...builtAssets.map((name) => `./${name}`)];
      const source = `/* TriCurrency offline shell */
const CACHE = 'tri-currency-${Date.now()}';
const PRECACHE = ${JSON.stringify([...new Set(precache)])};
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
});`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({ base: './', plugins: [serviceWorkerPlugin()], build: { target: 'es2020', sourcemap: false } });
