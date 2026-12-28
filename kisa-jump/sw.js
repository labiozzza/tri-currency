const CACHE='kisa-jump-v3.2.0-spaced-platforms-native-17-sfx';const FILES=['./','./index.html','./style.css','./game.js','./sfx.js','./assets/audio/jump.wav','./assets/audio/land.wav','./assets/audio/boost.wav','./assets/audio/star.wav','./assets/audio/fail.wav','./assets/audio/fragile.wav','./assets/audio/monster-hit.wav','./assets/audio/monster-pop.wav','./assets/audio/zone.wav','./assets/audio/rocket.wav','./assets/audio/propeller.wav','./assets/audio/trampoline.wav','./assets/audio/shield.wav','./assets/audio/magnet.wav','./assets/platform-normal.png','./assets/platform-moving.png','./assets/platform-fragile.png','./assets/platform-spring.png','./assets/monster-puff.png','./assets/monster-bat.png','./assets/monster-comet.png','./assets/bg-garden.webp','./assets/bg-cloud.webp','./assets/bg-night.webp','./assets/bg-space.webp','./assets/booster-rocket.png','./assets/booster-propeller.png','./assets/booster-trampoline.png','./assets/booster-shield.png','./assets/booster-magnet.png','./manifest.webmanifest','./assets/kisa.png','./assets/icon-192.png','./assets/icon-512.png','./assets/boss-blossom.png','./assets/boss-storm.png','./assets/boss-owl.png','./assets/boss-golem.png','./assets/audio/boss-arrive.wav','./assets/audio/boss-hit.wav','./assets/audio/boss-clear.wav'];
const SHELL_SHA = '176127b0a9af28597dad51c964c51ef72bf55f2f9a3bd631d0492279277a9ebb';
async function verifyShell(cache) {
  for (const file of ['./','./index.html']) {
    const response = await cache.match(new URL(file, self.registration.scope).href);
    if (!response || !response.ok) return false;
    const bytes = await response.arrayBuffer();
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
    if (digest !== SHELL_SHA) return false;
  }
  return true;
}
async function installVerified(cacheName, files) {
  const cache = await caches.open(cacheName);
  try {
    await cache.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})));
    if (!await verifyShell(cache)) throw new Error('Unverified standalone shell');
    await self.skipWaiting();
  } catch (error) {
    await caches.delete(cacheName);
    throw error;
  }
}
self.addEventListener('install',e=>e.waitUntil(installVerified(CACHE,FILES)));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kisa-jump-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin||!new URL(e.request.url).pathname.startsWith(new URL(self.registration.scope).pathname))return;e.respondWith(caches.open(CACHE).then(c=>c.match(e.request).then(v=>v||fetch(e.request).catch(()=>e.request.mode==='navigate'?c.match('./index.html'):Response.error()))))});
