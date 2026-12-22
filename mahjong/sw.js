const scope=new URL(self.registration.scope);
const prefix='animal-mahjong:' + scope.pathname + ':';
const name=prefix+'231e924f45362952';
const files=["./assets/cat/idle-0.png","./assets/cat/idle-1.png","./assets/cat/idle-2.png","./assets/cat/jump-0.png","./assets/cat/jump-1.png","./assets/cat/jump-2.png","./assets/cat/jump-3.png","./assets/cat/play-0.png","./assets/cat/play-1.png","./assets/cat/play-2.png","./assets/cat/play-3.png","./assets/cat/run-0.png","./assets/cat/run-1.png","./assets/cat/run-2.png","./assets/cat/run-3.png","./assets/cat/run-4.png","./assets/icon-192.png","./assets/icon-512.png","./assets/icon.svg","./index.html","./manifest.webmanifest","./src/animals.js","./src/audio.js","./src/cat.js","./src/catalog.js","./src/game.js","./src/heroes.js","./src/main.js","./styles.css"];
const urls=new Set(files.map(f=>new URL(f,scope).href));
const index=new URL('./index.html',scope).href;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(name);
    await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
    const shell=await cache.match(index);
    if(!shell || !shell.ok || !(await shell.clone().text()).includes('<title>Маджонг · Зверята</title>'))
      throw new Error('Invalid Mahjong shell');
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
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
