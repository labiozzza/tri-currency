const prefix='bus-loop-pwa-',name=prefix+'v16',base=new URL('./',self.location.href);
const files=['./','./index.html','./style.css','./app.js?v=16','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png',"./cat/idle-0.png","./cat/idle-1.png","./cat/idle-2.png","./cat/jump-0.png","./cat/jump-1.png","./cat/jump-2.png","./cat/jump-3.png","./cat/play-0.png","./cat/play-1.png","./cat/play-2.png","./cat/play-3.png","./cat/run-0.png","./cat/run-1.png","./cat/run-2.png","./cat/run-3.png","./cat/run-4.png"];
const indexHash='2c5527499c72f3f7c4aa9927bca425368902ba16e7dce8104442166cddca192e',appHash='5aa3573a380c07eb4167e5c39dd17b6be04b31e94600fef5c8a77fd8ffe8ff31';
const styleHash='e3b655ed7ef7afa1e92a9cfbad71054dc82af09a57f8109f67973fa5aac6c677';
async function matches(response,expected){
 if(!response?.ok)return false;
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===expected;
}
async function coherent(cache){
 return await matches(await cache.match('./'),indexHash)&&
   await matches(await cache.match('./index.html'),indexHash)&&
   await matches(await cache.match('./app.js?v=16'),appHash)&&
   await matches(await cache.match('./style.css'),styleHash);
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
