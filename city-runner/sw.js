const CACHE='city-runner-20261228-v10-perf-coins';
const HASHES={"./":"4cdfe386da36f76318453d11010d42650e519a5bd8fe5c350504da253c75cb68","./art.js":"43fa1f7899dd932eddcd7f6dea4f85f2666fa52655ad20a5ae4160baaf6bbf15","./assets/audio/coin.wav":"a65f6c22d908cc515e977a82b94527be2cf703d3b77351aac6944bd9f6313296","./assets/audio/fail.wav":"a8321e915010118b82d10a4910f0d4c7dad0e1a230c420b2674d8ee81c015252","./assets/audio/jump.wav":"be1cf399ced662981bff6e414df64104312470183744de89198ed0f5785e24f3","./assets/audio/magnet.wav":"d0fad2df40155c63bba4ab659b7a92d49e549cf1bcf95fdcff3a80737ec43b96","./assets/audio/rush_chase.mp3":"dc5417c99d1abb9210422c3adcef01d19eef88645f971f6ddf5fd6f4deb596c3","./assets/audio/slide.wav":"45617d46a873430c1286c7ea140eba49750d54de2d3858f3bfc47d1727a2490d","./assets/audio/step.wav":"26d2c631e25b8cd550af446a4ec8a2495d1e924678ac456e7ca2caeea129a1b3","./assets/icon-512.png":"b70f48e21c804828eeea8dfd0687afd1f0fbafb2d51e1bb7da7a5a9fa23b570b","./assets/icon.png":"f53e89ff5d84ab57e6f4f0505b0dea3f1e94d5a1ae40baa9a275d089ea917b92","./assets/obstacle-textures.webp":"d360932a7ea681bea56e1a00081329ca7edf0f032b07394b2ee701f4dfa46b63","./assets/props.svg":"bce852cac688a361f1f3f7b6e3d24ffa03ca0e46b5ab7087e0ef751635e95505","./assets/runner-atlas.webp":"73120f8f5234639c769471d7dde80a845dea2d2c6001fce7a63b5852fa3b2718","./assets/runner-symmetric-run.webp":"acbe6ca8c896c7fa8e84e3c364cd813628364b722f06f94a44c78b64930044a0","./assets/runner.svg":"33628cb6dd0277e3b6362cd90585bb496fb0d32ddf6edc8dfff7ff4a30f0d9bd","./game.js":"8d5b315d5bea230d06dac144c538c40f654a46674a3dbd8fc61d7d236b4e4879","./index.html":"4cdfe386da36f76318453d11010d42650e519a5bd8fe5c350504da253c75cb68","./manifest.json":"6232b775cff67227e50fa86942824d882b53708265c71018ff21dc5d61dae59d","./obstacles.js":"f70016c7c5a8b85d9b4315f8b3fd97cd767b69d9f611285a031c98569e98b002","./physics.js":"f87b54e1d1bdd9bd1305c8a620b235d26719ad7a216afbd13c9c9108fa78a59a","./sfx.js":"af12601cfab317c6760d4073ff01d6f3720b7069c834446cea9e5f99cfce3be3","./style.css":"3a2d2f1bc4f39c930a92c1674e2aff41ef339f4f6d42429ed193d1b84d517805"};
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
