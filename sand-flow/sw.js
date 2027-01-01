// Install an atomic, version-specific offline shell. A CDN still serving an
// old HTML or JS body cannot promote a mixed cache over the working release.
const prefix='sand-flow-pwa-', key=prefix+'v12', base=new URL('./',self.location.href);
const revision='sand-detail-12';
const hashes={"app.js":"b45ee117848c8f7f2b48a9a9b5d2359bf4d38f725bfdb5f5cc0395d1f5ff67ea","assets/audio/blocked.wav":"a799a5d0c30239f4f67a073bc4ae60749bc342fabdc2353f3cbb7c5c43d12683","assets/audio/launch.wav":"6c033f4e5104446025a1108fd0d433e2c4f4db4b9aaa45a344e907c2f96757b7","assets/audio/sand.wav":"aa89057e0fd573dcd8e0347fbc4cbd4199cceb1cdd2156daffaeff7e9edd9704","assets/audio/timeout.wav":"87a675c67016356b11fe98e9c5f74f7bc19cfb9dfe7e602e73c21bed1238420d","assets/audio/win.wav":"71ca3026506ec3bed6c5cfb241c720b18cfd809ead253fdd046088e1cee7b94c","cat/idle-0.png":"a07d2b4b84335b4df9dc7f99b8f7a74dbf5b4f33d1d557b83ee41e57c8097be3","cat/run-0.png":"f7056828224abcdfda019ddb21c710104aa79a4874200b5df5c8bd13c3e37f0b","cat/run-1.png":"e5b3961f263d03efe0be8869adf2417dc68cf34c88ebaa778589260ba755653d","cat/run-2.png":"231876f7cbaa069dd80dd5f8e7ea0d2cb3d35d486a4a8a5528455d3e440acddb","cat/run-3.png":"6fb5405a1b5192e5a2d96dec2fa6c17cf729609d4fb637eba434d7a122d82de6","cat/run-4.png":"c62446354f0427b11f91ba9c9d3a43c68611610eaa406f73e09a4cbd8fab4121","engine.js":"19ee697c03078ee72d4a96ce607ca1b24d9b11d34c6e3499cc789d61889b2cbe","icon-192.png":"c83bbf0ff7047ebca709fcffb24d3957e96c23f955efcdf667bd29e03cfc98e8","icon-512.png":"2d85fe3dc9cd8f9506f2920054c1d6d085c4c53366bbab289a1e64d957c33ebc","icon.svg":"a339527f00e4898397bbdc2576bd18f00f68b338e8f2e6f0cf327ce5abb7d057","index.html":"11923414e18563edf8d34a08c73d1fd7b1058771d675ba0476e45cdfc1951237","levels/1.json":"5ee798686378a453ab5d027571de901ee44fa79c6e56c5edf59beeffd01c8bfe","levels/1.png":"7790e7199f3869f1e099efcf9811de7467bd6fd603d07acd6e847cbccf8d09aa","levels/10.json":"ba9a02f9f7ff2ca4675438669c3247df7e4966d0d3fe4dea54962dd338e290bf","levels/10.png":"7ac17bebfba901463691f4ff50d2f65275867c96278e153b8832a8b07e2b1ae9","levels/2.json":"534f12493eca4890fcceea532942e68ecad669328316039e6fb5afc69cda8c93","levels/2.png":"fe30a9929b8656635fc7eec5e6ee62917493051912f499373e106e869adf6a05","levels/3.json":"db22c400ff9cecfdd03e7d9627ff056b3ce8811687bf16e36423b00ef1958217","levels/3.png":"d2729435ab50d515f394689d4545e5bc09520266eec144de2f3ff6206d8a094e","levels/4.json":"e16d3bbaf7f5b1ce46f402e1a3bb975f889fa20a0f9a9ddc0c70b7f982782100","levels/4.png":"acce99ab024ccd47f987387faf92888fdc50c9020dfd1d6251613ee95d47d273","levels/5.json":"410c8893f4f3b50fd9b57f970ceb0b364514df6c5d8bb3c5f2aa14e08fc22689","levels/5.png":"72f27230ba243634de8c7fd5d7309ad053c976b84a13c97296ce82affc3945ab","levels/6.json":"cefd1ab75e05ad086b58fb3acebd216ba7ef8138bdb3d2a0e676155cbf8948aa","levels/6.png":"41cd93478f21e18b8071b06df946757d74ee3a421f32334cd41942f118fa9945","levels/7.json":"56209301b033f44d2bab9a9dee0f1a816d4aca94549c57fce75d5ff95ba44242","levels/7.png":"90b45b159aa8bf2901cf3e2d140930bd3ddc846d1e3f52ec0f7590afab87428a","levels/8.json":"3f84b69d9711e907d66b33cba7f072e9097605300b493b03b09380a8dd598013","levels/8.png":"e6644c34a7c41bed5326cc5c165ae10a55ee7796fb6d4836c0c5514e6233449c","levels/9.json":"4ab527e0734bd39a4bf528834e995d783de77505c11ea3f7caa42d4d17074995","levels/9.png":"e827a3ef489fb3a3eb97df78408076ec3ce70a1f7b57fb7aa893119f4bea907c","manifest.webmanifest":"d1bfcc3657989076352c64b11f2dedacca8134d4ddda11c2e6cb726726605861","motion.js":"10ca6e7047bfeec0839137664c4305a7a661e66ad851e4075c43bb36efded8c5","offline-ready.js":"211ee18cb323cfda8ee2ae2e39036499cf9a461bce6fc77e9b37657641b4ac7f","photo.js":"6220974d25c81a74ee1ae57399d295858208b43250e2791bb9657fca993891a7","sfx.js":"e3c64c1257c30ea725909a16d0d17b45cbdb2b120f11f118fbfa24aaedd9fdc2","style.css":"e463de7b476114ba2d79119695925dbc8be2569812c89ca84f8a7253f81c36fd","update.html":"ff1ab0c501aaa6ed1bcf3fa0a70ce90461b14f491f8bb531cc4c2aab98cca182","update.mjs":"49f4931fd3eac6a16bf6d894fbe3b493c2af255a606576d33397140c28b0ccb3"};
const versioned = new Set(['app.js','style.css','motion.js','photo.js']);
function local(path){const url=new URL(path,base);if(versioned.has(path))url.searchParams.set('v',revision);return url}
function hex(bytes){return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')}
async function installChecked(){
 const checked=await Promise.all(Object.entries(hashes).map(async([path,checksum])=>{
  const url=local(path),request=new URL(url.href);
  request.searchParams.set('_offline',revision);
  const response=await fetch(request,{cache:'reload'});
  if(!response.ok||response.redirected||hex(await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer()))!==checksum)
   throw new Error('Sand Flow asset revision is not consistent: '+path);
  return [url.href,response];
 }));
 const bucket=await caches.open(key);
 try{
  await Promise.all(checked.map(([path,asset])=>bucket.put(path,asset)));
  await bucket.put(new URL('_verified-offline',base),new Response(JSON.stringify({id:revision,hashes}),{headers:{'content-type':'application/json'}}));
 }catch(error){await caches.delete(key);throw error;}
 await self.skipWaiting();
}
self.addEventListener('install',event=>event.waitUntil(installChecked()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const cache of await caches.keys())if(cache.startsWith(prefix)&&cache!==key)await caches.delete(cache);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(event.data?.type==='OFFLINE_READY'&&event.ports?.[0]){const port=event.ports[0];event.waitUntil((async()=>{const existing=(await caches.keys()).includes(key),c=existing?await caches.open(key):null,total=Object.keys(hashes).length,urls=c?new Set((await c.keys()).map(x=>x.url)):new Set(),count=Object.keys(hashes).filter(path=>urls.has(local(path).href)).length;const ready=count===total&&!!(await c?.match(new URL('_verified-offline',base)));port.postMessage({ready,count,total,id:revision});})());return;}
 if(event.data?.type==='SAND_VERSION'&&event.ports?.[0])event.ports[0].postMessage({id:revision,cache:key});
});
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(event.request.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
 if(['update-release.json','_verified-offline'].some(name=>u.pathname===new URL(name,base).pathname))return;
 const main=u.pathname===base.pathname||u.pathname===base.pathname+'index.html';
 if(event.request.mode==='navigate'&&!main&&u.pathname!==new URL('update.html',base).pathname)return;
 event.respondWith((async()=>{
  const bucket=await caches.open(key);
  if(event.request.mode==='navigate')return (await bucket.match(local(main?'index.html':'update.html')))??fetch(event.request);
  return (await bucket.match(event.request))??(await bucket.match(event.request,{ignoreSearch:true}))??fetch(event.request);
 })());
});

// Recover evicted entries without unregistering the worker or touching saves.
let repairJob=null;
self.addEventListener('message',event=>{if(event.data?.type!=='OFFLINE_REPAIR')return;
 event.waitUntil(repairJob ||= (async()=>{const c=await caches.open(key),urls=new Set((await c.keys()).map(x=>x.url));for(const [path,expected] of Object.entries(hashes)){const url=local(path);if(urls.has(url.href))continue;const request=new URL(url.href);request.searchParams.set('_offline',revision);const r=await fetch(request,{cache:'reload'});if(!r.ok||r.redirected||hex(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer()))!==expected)throw Error('Incomplete release');await c.put(url,r)}await c.put(new URL('_verified-offline',base),new Response(JSON.stringify({id:revision,hashes}),{headers:{'content-type':'application/json'}}))})().catch(()=>{}).finally(()=>{repairJob=null}));});
