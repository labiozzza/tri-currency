const prefix='bus-loop-pwa-',name=prefix+'v14',base=new URL('./',self.location.href);
const files=['./','./index.html','./style.css','./app.js?v=14','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png',"./cat/idle-0.png","./cat/idle-1.png","./cat/idle-2.png","./cat/jump-0.png","./cat/jump-1.png","./cat/jump-2.png","./cat/jump-3.png","./cat/play-0.png","./cat/play-1.png","./cat/play-2.png","./cat/play-3.png","./cat/run-0.png","./cat/run-1.png","./cat/run-2.png","./cat/run-3.png","./cat/run-4.png"];
const indexHash='25c43e72445aa9097005033248fbfbeee6b6829d616054607c5d3340fd20b8e2',appHash='a0e4405676f9a40bb5d3d58031105e0d2f1c140fc683a105bd1c6a8ec467788b';
async function matches(response,expected){
 if(!response?.ok)return false;
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===expected;
}
async function coherent(cache){
 return await matches(await cache.match('./'),indexHash)&&
   await matches(await cache.match('./index.html'),indexHash)&&
   await matches(await cache.match('./app.js?v=14'),appHash);
}
// Cache.addAll's default fetch mode may reuse the prior HTTP-cached HTML.
// Explicit reload + exact shell/runtime fingerprints prevent a mixed release
// (including a CDN edge that serves the new worker before the new index).
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name);
 try{
  await c.addAll(files.map(f=>new Request(new URL(f,base),{cache:'reload'})));
  if(!await coherent(c))throw new Error('Bus Loop release not coherent yet');
 }catch(error){await caches.delete(name);throw error}
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const c=await caches.open(name);
 if(!await coherent(c))throw new Error('Bus Loop cache incomplete');
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==name)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
 e.respondWith(caches.open(name).then(async c=>{
  if(e.request.mode==='navigate'){
   // Never let a stale network shell reference runtime files of another build.
   try{const r=await fetch(e.request);if(await matches(r,indexHash))return r}catch{}
   return await c.match('./index.html')||Response.error();
  }
  return await c.match(e.request)||fetch(e.request);
 }));
});
