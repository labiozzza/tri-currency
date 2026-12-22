const scope=new URL(self.registration.scope);
const prefix='animal-mahjong:' + scope.pathname + ':';
const name=prefix+'__VERSION__';
const files=__FILES__;
const hashes=__HASHES__;
const urls=new Set(files.map(f=>new URL(f,scope).href));
const index=new URL('./index.html',scope).href;
async function coherent(cache){
  // All modules, markup, styles and art must belong to this exact release.
  // A CDN rollout can return old JS under an unchanged URL; a title check
  // alone cannot detect that mixed asset graph.
  for(const file of files){
    const response=await cache.match(new URL(file,scope).href);
    if(!response?.ok)return false;
    const bytes=await response.arrayBuffer();
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const hex=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
    if(hex!==hashes[file])return false;
  }
  return true;
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(name);
    try{
      await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
      if(!await coherent(cache))throw new Error('Mahjong release is not coherent yet');
    }catch(error){await caches.delete(name);throw error;}
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    if(!await coherent(await caches.open(name)))throw new Error('Mahjong cache incomplete');
    for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==scope.origin)return;
  if(req.mode==='navigate'){
    if(url.pathname!==scope.pathname && url.pathname!==new URL(index).pathname)return;
    event.respondWith(caches.open(name).then(async cache=>(await cache.match(index))||fetch(req)));
    return;
  }
  if(!urls.has(url.href))return;
  event.respondWith(caches.open(name).then(async cache=>(await cache.match(req))||fetch(req)));
});
