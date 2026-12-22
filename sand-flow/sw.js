// Install an atomic, version-specific offline shell. A CDN still serving an
// old HTML or JS body cannot promote a mixed cache over the working release.
const prefix='sand-flow-pwa-', key=prefix+'v5', base=new URL('./',self.location.href);
const revision='sand-detail-5';
const hashes={"index.html":"568df2ceb10d270fc5c487634056d94f5b5c45ec407a1a51b6346a3baf5cbd4f","app.js":"5f39ff893cdcbe11ea431b570e2c6242ed6fff4692b4a52890ecf3ab07a8e2da","engine.js":"19ee697c03078ee72d4a96ce607ca1b24d9b11d34c6e3499cc789d61889b2cbe","photo.js":"4286281403bc68a500910cdd8a8b87274fb6a957b46960cb1944b4d558f8d561","motion.js":"10ca6e7047bfeec0839137664c4305a7a661e66ad851e4075c43bb36efded8c5","style.css":"39f4e526820a421130db17c3e7f06fd00b995d53243a2dde8a9736946d707326","manifest.webmanifest":"d1bfcc3657989076352c64b11f2dedacca8134d4ddda11c2e6cb726726605861","icon.svg":"a339527f00e4898397bbdc2576bd18f00f68b338e8f2e6f0cf327ce5abb7d057","icon-192.png":"c83bbf0ff7047ebca709fcffb24d3957e96c23f955efcdf667bd29e03cfc98e8","icon-512.png":"2d85fe3dc9cd8f9506f2920054c1d6d085c4c53366bbab289a1e64d957c33ebc","cat/idle-0.png":"a07d2b4b84335b4df9dc7f99b8f7a74dbf5b4f33d1d557b83ee41e57c8097be3","cat/run-0.png":"f7056828224abcdfda019ddb21c710104aa79a4874200b5df5c8bd13c3e37f0b","cat/run-1.png":"e5b3961f263d03efe0be8869adf2417dc68cf34c88ebaa778589260ba755653d","cat/run-2.png":"231876f7cbaa069dd80dd5f8e7ea0d2cb3d35d486a4a8a5528455d3e440acddb","cat/run-3.png":"6fb5405a1b5192e5a2d96dec2fa6c17cf729609d4fb637eba434d7a122d82de6","cat/run-4.png":"c62446354f0427b11f91ba9c9d3a43c68611610eaa406f73e09a4cbd8fab4121","levels/1.json":"5ee798686378a453ab5d027571de901ee44fa79c6e56c5edf59beeffd01c8bfe","levels/1.png":"7790e7199f3869f1e099efcf9811de7467bd6fd603d07acd6e847cbccf8d09aa","levels/10.json":"ba9a02f9f7ff2ca4675438669c3247df7e4966d0d3fe4dea54962dd338e290bf","levels/10.png":"7ac17bebfba901463691f4ff50d2f65275867c96278e153b8832a8b07e2b1ae9","levels/2.json":"534f12493eca4890fcceea532942e68ecad669328316039e6fb5afc69cda8c93","levels/2.png":"fe30a9929b8656635fc7eec5e6ee62917493051912f499373e106e869adf6a05","levels/3.json":"db22c400ff9cecfdd03e7d9627ff056b3ce8811687bf16e36423b00ef1958217","levels/3.png":"d2729435ab50d515f394689d4545e5bc09520266eec144de2f3ff6206d8a094e","levels/4.json":"e16d3bbaf7f5b1ce46f402e1a3bb975f889fa20a0f9a9ddc0c70b7f982782100","levels/4.png":"acce99ab024ccd47f987387faf92888fdc50c9020dfd1d6251613ee95d47d273","levels/5.json":"410c8893f4f3b50fd9b57f970ceb0b364514df6c5d8bb3c5f2aa14e08fc22689","levels/5.png":"72f27230ba243634de8c7fd5d7309ad053c976b84a13c97296ce82affc3945ab","levels/6.json":"cefd1ab75e05ad086b58fb3acebd216ba7ef8138bdb3d2a0e676155cbf8948aa","levels/6.png":"41cd93478f21e18b8071b06df946757d74ee3a421f32334cd41942f118fa9945","levels/7.json":"56209301b033f44d2bab9a9dee0f1a816d4aca94549c57fce75d5ff95ba44242","levels/7.png":"90b45b159aa8bf2901cf3e2d140930bd3ddc846d1e3f52ec0f7590afab87428a","levels/8.json":"3f84b69d9711e907d66b33cba7f072e9097605300b493b03b09380a8dd598013","levels/8.png":"e6644c34a7c41bed5326cc5c165ae10a55ee7796fb6d4836c0c5514e6233449c","levels/9.json":"4ab527e0734bd39a4bf528834e995d783de77505c11ea3f7caa42d4d17074995","levels/9.png":"e827a3ef489fb3a3eb97df78408076ec3ce70a1f7b57fb7aa893119f4bea907c"};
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
 await Promise.all(checked.map(([path,asset])=>bucket.put(path,asset)));
 await self.skipWaiting();
}
self.addEventListener('install',event=>event.waitUntil(installChecked()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const cache of await caches.keys())if(cache.startsWith(prefix)&&cache!==key)await caches.delete(cache);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(event.request.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
 const main=u.pathname===base.pathname||u.pathname===base.pathname+'index.html';
 if(event.request.mode==='navigate'&&!main)return;
 event.respondWith((async()=>{
  const bucket=await caches.open(key);
  if(event.request.mode==='navigate')return (await bucket.match(local('index.html')))??fetch(event.request);
  return (await bucket.match(event.request))??fetch(event.request);
 })());
});
