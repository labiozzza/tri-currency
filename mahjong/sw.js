const scope=new URL(self.registration.scope);
const prefix='animal-mahjong:' + scope.pathname + ':';
const name=prefix+'e9e3977c552df557';
const files=["./assets/audio/ambient-forest.wav","./assets/audio/ambient-rain.wav","./assets/audio/ambient-river.wav","./assets/audio/ambient-waterfall.wav","./assets/audio/combo.wav","./assets/audio/mahjong_01_tile_tap.wav","./assets/audio/mahjong_02_match.wav","./assets/audio/mahjong_03_blocked.wav","./assets/audio/mahjong_04_shuffle.wav","./assets/audio/mahjong_05_win.wav","./assets/audio/mahjong_06_stream.wav","./assets/audio/manifest.json","./assets/cat/idle-0.png","./assets/cat/idle-1.png","./assets/cat/idle-2.png","./assets/cat/jump-0.png","./assets/cat/jump-1.png","./assets/cat/jump-2.png","./assets/cat/jump-3.png","./assets/cat/play-0.png","./assets/cat/play-1.png","./assets/cat/play-2.png","./assets/cat/play-3.png","./assets/cat/run-0.png","./assets/cat/run-1.png","./assets/cat/run-2.png","./assets/cat/run-3.png","./assets/cat/run-4.png","./assets/icon-192.png","./assets/icon-512.png","./assets/icon.svg","./index.html","./manifest.webmanifest","./src/animals.js","./src/audio.js","./src/cat.js","./src/catalog.js","./src/friends.js","./src/game.js","./src/heroes.js","./src/main.js","./styles.css"];
const hashes={"./assets/audio/ambient-forest.wav":"63da3308e93bfdaf59c5da99c9505caaa18cf07594d1ffe50a31817298ede14b","./assets/audio/ambient-rain.wav":"77956df4e1d359f9c8635cf1d188d1f55fd99e2cb01d45a6ab93403e8d58da75","./assets/audio/ambient-river.wav":"20bdc39f92297dd6b1894ccca9b5d3b75aa9bac45d3a1c69598ec7f95c722a82","./assets/audio/ambient-waterfall.wav":"4a1ed6435ad5490cd6fb0cb2150af99096f7697141101a49d1e4373d27859ff4","./assets/audio/combo.wav":"8aded1c3fdc0be8b93852d63893a5898cb9b0759c2c9473ecb8d6b2e319954ee","./assets/audio/mahjong_01_tile_tap.wav":"8b5c66ac6268ec721e297d930076e4a9140e7c98ed414d91bc06e61194bac2d0","./assets/audio/mahjong_02_match.wav":"8c22f533cc9165ad7dae148d9fff458c184d45929850f18bab2c3ea3a0039aca","./assets/audio/mahjong_03_blocked.wav":"880e497f7967bc519907b2ffbb29a687a0a4f3fdd0d495c8041d7c55086001c4","./assets/audio/mahjong_04_shuffle.wav":"65089279ac0819f550c006753b4eabef4474987f86fca9e433f74f9675a93612","./assets/audio/mahjong_05_win.wav":"82c4d19a2c7d69c4760b7cc6ea563d1ce09b0ebc8f99aa3aefb5a34927e10f90","./assets/audio/mahjong_06_stream.wav":"6689a038bf6cde9e9a563a9b82bfc11d7f5e6faa2b2ade41b003084004d0a993","./assets/audio/manifest.json":"ee0fec24704084a7f5dcc551bf67e88f1669c470957ef5786ba2d2ce6beeae1d","./assets/cat/idle-0.png":"a07d2b4b84335b4df9dc7f99b8f7a74dbf5b4f33d1d557b83ee41e57c8097be3","./assets/cat/idle-1.png":"a6fd33f9212edaa1f307fae9d63132b7b4bc965d7eb22f1fbfe502f186bd4f01","./assets/cat/idle-2.png":"133ca6d73dfeb6f36648ffa2380f5d2a1457eb531cb32189fbc57a722115f27b","./assets/cat/jump-0.png":"48cce12203ff1aefff537103a17e5cf7bcaeff7321e6c015051614edb66ae1e2","./assets/cat/jump-1.png":"bcfbca1c0036e81316977dc67677e85c57681e8b5bf7aea49c28089eee2af8b1","./assets/cat/jump-2.png":"f10104d19c1eb5a6cd02e3bb17d17e756dcf9eb6dde959f371eb31ee962ae919","./assets/cat/jump-3.png":"2bf4b4b340cc6d044c8bd4979b4857bb96d40112c04b61d4efa69c0cbc4ff683","./assets/cat/play-0.png":"0a102e7426b22e937d687bb544bae2affbf402f69a354aee3f20d3ba069a7bc5","./assets/cat/play-1.png":"54fa6306bafdb6a01ad21f25ee38f2a1a4a4c1e98fff042e98aa12946ef30dab","./assets/cat/play-2.png":"d9bda14a61f979ba2c929d0e0a50010f265039c3312e6a88b6ee87f7dbddedb8","./assets/cat/play-3.png":"81ac0ce84ed004a3875ddcd7dd3ec66d43a441d84fb66f9161a57b998ec4e8e7","./assets/cat/run-0.png":"f7056828224abcdfda019ddb21c710104aa79a4874200b5df5c8bd13c3e37f0b","./assets/cat/run-1.png":"e5b3961f263d03efe0be8869adf2417dc68cf34c88ebaa778589260ba755653d","./assets/cat/run-2.png":"231876f7cbaa069dd80dd5f8e7ea0d2cb3d35d486a4a8a5528455d3e440acddb","./assets/cat/run-3.png":"6fb5405a1b5192e5a2d96dec2fa6c17cf729609d4fb637eba434d7a122d82de6","./assets/cat/run-4.png":"c62446354f0427b11f91ba9c9d3a43c68611610eaa406f73e09a4cbd8fab4121","./assets/icon-192.png":"ba0cb70d9302be1b8c5257884b0ec2bc5353bfa7fec5aa6021130563865a76b8","./assets/icon-512.png":"fc0ee0b2733feb0b2ad48bb34b8437b34f3eeb03d3f141023c020a8ed678f98f","./assets/icon.svg":"30f47e253e4e6e967950693c7a5556b784b9f157c6991a7e4f6b2c503a926067","./index.html":"25cb7e9845d07509d5332f4f58838ff5468d11126843f76b7f66a33401f8fce6","./manifest.webmanifest":"ab46d9ce2829d09908f483fb3c9c86546b32ec15036d79c66ee71eae3f3102c7","./src/animals.js":"a93bec6981806945a521d47779062460a7aeb6154c11af2cec20456cf7a2fb63","./src/audio.js":"7395f47981e3b2d7eec6d5cefedb31b32a6ebf1e96c7177ca537f501c1adea6b","./src/cat.js":"9937dc6effd1544b4d9f22c94c5bd4b7360fa8b14fdcc66f9efb191b437027b4","./src/catalog.js":"d8e1f59c73eded3a304aa7b500dcd3d04ff08c05dbaac71a11ecb07d9d38197a","./src/friends.js":"ddf09e9b2e30ffd0fe60941420f32af1d0f5ea1abd0d631ed1d1e67f12b4957d","./src/game.js":"4c66542f3c980e73a35296d816201fbc56ac46dbd6ce33e53d21d239f15e7e63","./src/heroes.js":"09717b15fbf36a08debedb1e282c153e5248e17a4064973f0f2374b4c024d8df","./src/main.js":"4c989a34da1073bf59bae3e0681feafa4b28c8cc51b1a61664566894d93b2cb8","./styles.css":"628645b492980520606dcdab3ed87de9755b05d22e697b5e5f78c3131e060477"};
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
