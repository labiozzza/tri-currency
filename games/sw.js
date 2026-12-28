const CACHE='tri-currency-games-hub-v1';
const files=['./','./index.html','../city-runner/assets/icon.png','../kisa-jump/assets/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tri-currency-games-hub-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const url=new URL(e.request.url),scope=new URL(self.registration.scope);const allowed=new Set(files.map(f=>new URL(f,scope).href));if(!allowed.has(url.href))return;e.respondWith(caches.open(CACHE).then(async c=>{try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r;}catch(err){return (await c.match(e.request))||Response.error()}}))});
