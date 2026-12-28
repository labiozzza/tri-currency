const CACHE='city-runner-20261228-v9-world-horizon-native-sfx';
const HASHES={"./":"dbdd5d8cc37ec178d69a342e0fb94f94ddb526a31c61880fe556a99182754e52","./index.html":"dbdd5d8cc37ec178d69a342e0fb94f94ddb526a31c61880fe556a99182754e52","./style.css":"ad354e469ffe8975bb842fb22c92955eb8a9b889378d0c32150d63a6c90a6def","./game.js":"9f5d18a0053a67f5f8cec1d54dd33753b85da24e4af417ced04bc19ff1035bdc","./art.js":"65b50ea1576f0b762e136e14dd6536209f52f7be731cf3cdf7f4bf2b6bf65963","./sfx.js":"af12601cfab317c6760d4073ff01d6f3720b7069c834446cea9e5f99cfce3be3","./assets/audio/step.wav":"26d2c631e25b8cd550af446a4ec8a2495d1e924678ac456e7ca2caeea129a1b3","./assets/audio/fail.wav":"a8321e915010118b82d10a4910f0d4c7dad0e1a230c420b2674d8ee81c015252","./assets/audio/jump.wav":"be1cf399ced662981bff6e414df64104312470183744de89198ed0f5785e24f3","./assets/audio/slide.wav":"45617d46a873430c1286c7ea140eba49750d54de2d3858f3bfc47d1727a2490d","./assets/audio/coin.wav":"a65f6c22d908cc515e977a82b94527be2cf703d3b77351aac6944bd9f6313296","./assets/audio/magnet.wav":"d0fad2df40155c63bba4ab659b7a92d49e549cf1bcf95fdcff3a80737ec43b96","./manifest.json":"6232b775cff67227e50fa86942824d882b53708265c71018ff21dc5d61dae59d","./assets/runner.svg":"33628cb6dd0277e3b6362cd90585bb496fb0d32ddf6edc8dfff7ff4a30f0d9bd","./assets/props.svg":"bce852cac688a361f1f3f7b6e3d24ffa03ca0e46b5ab7087e0ef751635e95505","./assets/icon.png":"f53e89ff5d84ab57e6f4f0505b0dea3f1e94d5a1ae40baa9a275d089ea917b92","./assets/icon-512.png":"b70f48e21c804828eeea8dfd0687afd1f0fbafb2d51e1bb7da7a5a9fa23b570b"};
const scope=self.registration.scope,asset=file=>new URL(file,scope).href;
const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
async function installVerified(){
 const bundle=await Promise.all(Object.entries(HASHES).map(async ([file,expected])=>{
  const url=asset(file),r=await fetch(url,{cache:'reload'});
  if(!r.ok||r.redirected||await sha(await r.clone().arrayBuffer())!==expected)throw new Error('Unverified runner resource '+file);
  return [url,r];
 }));
 const cache=await caches.open(CACHE);
 try{await Promise.all(bundle.map(([url,r])=>cache.put(url,r)));await self.skipWaiting();}
 catch(problem){await caches.delete(CACHE);throw problem;}
}
self.addEventListener('install',e=>e.waitUntil(installVerified()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('city-runner-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(scope))return;
 const u=new URL(e.request.url),navigation=e.request.mode==='navigate';
 if(navigation&&u.pathname!==new URL('./',scope).pathname&&u.pathname!==new URL('index.html',scope).pathname)return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const exact=await cache.match(e.request);
  return exact??(navigation?await cache.match(asset('./index.html')):null)??fetch(e.request);
 })());
});
