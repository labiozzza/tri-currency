const CACHE='city-runner-20261228-v5';
const ASSETS=['./','./index.html','./style.css','./game.js','./manifest.json','./assets/runner.svg','./assets/props.svg','./assets/icon.png','./assets/icon-512.png'];

const SHELL_SHA = '05af5ea9c85e1ce08904b79c4409b6a5d0ca619482b3b6b42c67772481c8d5d8';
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
self.addEventListener('install',e=>e.waitUntil(installVerified(CACHE,ASSETS)));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('city-runner-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;try{const response=await fetch(e.request);if(response.ok&&new URL(e.request.url).origin===location.origin)c.put(e.request,response.clone());return response;}catch(err){if(e.request.mode==='navigate')return c.match('./index.html');throw err;}}));});
