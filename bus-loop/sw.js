const prefix='bus-loop-pwa-',name=prefix+'v18-campaign100',base=new URL('./',self.location.href);
const files=['./','./index.html','./style.css','./app.js?v=100','./levels.js?v=100','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png',"./cat/idle-0.png","./cat/idle-1.png","./cat/idle-2.png","./cat/jump-0.png","./cat/jump-1.png","./cat/jump-2.png","./cat/jump-3.png","./cat/play-0.png","./cat/play-1.png","./cat/play-2.png","./cat/play-3.png","./cat/run-0.png","./cat/run-1.png","./cat/run-2.png","./cat/run-3.png","./cat/run-4.png","./sfx.js?v=17-sfx","./assets/audio/start.wav","./assets/audio/steps.wav","./assets/audio/door.wav","./assets/audio/brake.wav","./assets/audio/impact.wav","./assets/audio/blocked.wav","./assets/audio/engine.wav","./assets/audio/departed.wav"];
const indexHash='084fda56ec98f5f642bb506c4515ee8e58363ad3d20d9c5fa27781cddbe50b98',appHash='1771c24db34333ea0b0f54370d0cb8f6db9af17f76cb3b9de4ae0139ad824278';
const styleHash='d7473118aa1c3f0e66368f3423c9c27f8d59e737d1912edefb2acb8eaefbe6c7',levelsHash='dbe31ae0f16b664e5a119f813ac28a77400cc81f8ee38872657576676ca53c11';
async function matches(response,expected){
 if(!response?.ok)return false;
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===expected;
}
const audioHashes={"./sfx.js?v=17-sfx":"e3c64c1257c30ea725909a16d0d17b45cbdb2b120f11f118fbfa24aaedd9fdc2","./assets/audio/start.wav":"8832c6cbcc523fea513f0315209b823ce3926b47cba064c26320babebaf73974","./assets/audio/steps.wav":"a430b8da026304f5e89301e956efe8768a5d2ed13967c879ab0627838dc8cd66","./assets/audio/door.wav":"029f980e13d7a9110f0fc7b9077899582027ef4a4cc34e10baa9b8fe6cc6b3fc","./assets/audio/brake.wav":"c3e0ebf5d986dbbf0844f256e75e343a9764a3d66570dd2738dd66fa27bb8bea","./assets/audio/impact.wav":"151233a2b05dd89c85f4c2d0efb12e1fdfdd60c409c0902a84af9387cfcaa2a2","./assets/audio/blocked.wav":"b0955fa6e94158e9ba2c3855b6ff9a9c55f68867245a2c8cd7e6feba6f4095f3","./assets/audio/engine.wav":"e427c5ea171f951e198839da6e6eb0025e8acf4c94bd53b6030ee482b795fee7","./assets/audio/departed.wav":"4acb43724e8e0daa174d46d3edf6918a4c435c48127d47cbf6f60f8cf49100da"};
async function coherent(cache){
 for(const [path,expected] of Object.entries(audioHashes))if(!await matches(await cache.match(path),expected))return false;
 return await matches(await cache.match('./'),indexHash)&&
   await matches(await cache.match('./index.html'),indexHash)&&
   await matches(await cache.match('./app.js?v=100'),appHash)&&
   await matches(await cache.match('./style.css'),styleHash)&&
   await matches(await cache.match('./levels.js?v=100'),levelsHash);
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
