const scope=new URL(self.registration.scope);
const prefix='animal-mahjong:' + scope.pathname + ':';
const name=prefix+'6c1b17dc5a6b2b22';
const files=["./assets/cat/idle-0.png","./assets/cat/idle-1.png","./assets/cat/idle-2.png","./assets/cat/jump-0.png","./assets/cat/jump-1.png","./assets/cat/jump-2.png","./assets/cat/jump-3.png","./assets/cat/play-0.png","./assets/cat/play-1.png","./assets/cat/play-2.png","./assets/cat/play-3.png","./assets/cat/run-0.png","./assets/cat/run-1.png","./assets/cat/run-2.png","./assets/cat/run-3.png","./assets/cat/run-4.png","./assets/icon-192.png","./assets/icon-512.png","./assets/icon.svg","./index.html","./manifest.webmanifest","./src/animals.js","./src/audio.js","./src/cat.js","./src/catalog.js","./src/friends.js","./src/game.js","./src/heroes.js","./src/main.js","./styles.css"];
const hashes={"./assets/cat/idle-0.png":"a07d2b4b84335b4df9dc7f99b8f7a74dbf5b4f33d1d557b83ee41e57c8097be3","./assets/cat/idle-1.png":"a6fd33f9212edaa1f307fae9d63132b7b4bc965d7eb22f1fbfe502f186bd4f01","./assets/cat/idle-2.png":"133ca6d73dfeb6f36648ffa2380f5d2a1457eb531cb32189fbc57a722115f27b","./assets/cat/jump-0.png":"48cce12203ff1aefff537103a17e5cf7bcaeff7321e6c015051614edb66ae1e2","./assets/cat/jump-1.png":"bcfbca1c0036e81316977dc67677e85c57681e8b5bf7aea49c28089eee2af8b1","./assets/cat/jump-2.png":"f10104d19c1eb5a6cd02e3bb17d17e756dcf9eb6dde959f371eb31ee962ae919","./assets/cat/jump-3.png":"2bf4b4b340cc6d044c8bd4979b4857bb96d40112c04b61d4efa69c0cbc4ff683","./assets/cat/play-0.png":"0a102e7426b22e937d687bb544bae2affbf402f69a354aee3f20d3ba069a7bc5","./assets/cat/play-1.png":"54fa6306bafdb6a01ad21f25ee38f2a1a4a4c1e98fff042e98aa12946ef30dab","./assets/cat/play-2.png":"d9bda14a61f979ba2c929d0e0a50010f265039c3312e6a88b6ee87f7dbddedb8","./assets/cat/play-3.png":"81ac0ce84ed004a3875ddcd7dd3ec66d43a441d84fb66f9161a57b998ec4e8e7","./assets/cat/run-0.png":"f7056828224abcdfda019ddb21c710104aa79a4874200b5df5c8bd13c3e37f0b","./assets/cat/run-1.png":"e5b3961f263d03efe0be8869adf2417dc68cf34c88ebaa778589260ba755653d","./assets/cat/run-2.png":"231876f7cbaa069dd80dd5f8e7ea0d2cb3d35d486a4a8a5528455d3e440acddb","./assets/cat/run-3.png":"6fb5405a1b5192e5a2d96dec2fa6c17cf729609d4fb637eba434d7a122d82de6","./assets/cat/run-4.png":"c62446354f0427b11f91ba9c9d3a43c68611610eaa406f73e09a4cbd8fab4121","./assets/icon-192.png":"ba0cb70d9302be1b8c5257884b0ec2bc5353bfa7fec5aa6021130563865a76b8","./assets/icon-512.png":"fc0ee0b2733feb0b2ad48bb34b8437b34f3eeb03d3f141023c020a8ed678f98f","./assets/icon.svg":"30f47e253e4e6e967950693c7a5556b784b9f157c6991a7e4f6b2c503a926067","./index.html":"dd6a3247496a214b3c7e54dc121fc82e36bb092914a2849318dff348721c3c11","./manifest.webmanifest":"fa0be951241d69bdfa336fddd1527200c67bacd23d0b73e481b9ca9f07d06cbc","./src/animals.js":"a93bec6981806945a521d47779062460a7aeb6154c11af2cec20456cf7a2fb63","./src/audio.js":"e68e8993bd2188db3c5e26a2f94ea56cdb83ebc8ef3182696f277738ca431f94","./src/cat.js":"9937dc6effd1544b4d9f22c94c5bd4b7360fa8b14fdcc66f9efb191b437027b4","./src/catalog.js":"d8e1f59c73eded3a304aa7b500dcd3d04ff08c05dbaac71a11ecb07d9d38197a","./src/friends.js":"ddf09e9b2e30ffd0fe60941420f32af1d0f5ea1abd0d631ed1d1e67f12b4957d","./src/game.js":"b48589c7f877491010eed7934450544980bba7a18648f0521d79c6fe0e02fff0","./src/heroes.js":"09717b15fbf36a08debedb1e282c153e5248e17a4064973f0f2374b4c024d8df","./src/main.js":"811214b79ad5ee6b03bf60b46de6c78dc5148f1e6d069968987f11c98a441dce","./styles.css":"2df734180697e6e5be5069112a41431b957afd41a347d1a449ecaa4c90c93f16"};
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
