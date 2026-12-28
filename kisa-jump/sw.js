const CACHE='kisa-jump-v1.0.2';const FILES=['./','./index.html','./style.css','./game.js','./manifest.webmanifest','./assets/kisa.png','./assets/icon-192.png','./assets/icon-512.png'];
const SHELL_SHA = 'b8d61dab79d32bf100d8b52988928f3693b65a379072edc9407ef29c3cfa6b0e';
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
