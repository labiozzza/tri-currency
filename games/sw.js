const CACHE='tri-currency-games-hub-v3';
const files=['./','./index.html','../city-runner/assets/icon.png','../kisa-jump/assets/icon-192.png'];

const SHELL_SHA = '4a66b92d74720b66a6319ed7058bfe3107b7d0fb585a585a8e165f2867058e1f';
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
self.addEventListener('install',e=>e.waitUntil(installVerified(CACHE,files)));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tri-currency-games-hub-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const url=new URL(e.request.url),scope=new URL(self.registration.scope);const allowed=new Set(files.map(f=>new URL(f,scope).href));if(!allowed.has(url.href))return;e.respondWith(caches.open(CACHE).then(async c=>{try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r;}catch(err){return (await c.match(e.request))||Response.error()}}))});
