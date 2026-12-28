const PREFIX = 'moneyflip-2048-' + new URL(self.registration.scope).pathname + '-';
const VERSION = '20261228-merge-wow-2048';
const CACHE = PREFIX + VERSION;
const FILES = [{"url":"./assets/icon-192.png","sha256":"04ffd4585f3a3e3ac401d1dfe43c8d75243578585fd739f247fe5571c1e57b99"},{"url":"./assets/icon-512.png","sha256":"c7b5305d14b2edf735e135870bf14a791e8cce0c9258a244daf14195a7d0b770"},{"url":"./assets/icon.svg","sha256":"b7ab6c8b721cb236b0dc1051a4829d4cf3062e7579dc3e332597c0a33d43ad75"},{"url":"./assets/idle-0.png","sha256":"a07d2b4b84335b4df9dc7f99b8f7a74dbf5b4f33d1d557b83ee41e57c8097be3"},{"url":"./assets/idle-1.png","sha256":"a6fd33f9212edaa1f307fae9d63132b7b4bc965d7eb22f1fbfe502f186bd4f01"},{"url":"./assets/idle-2.png","sha256":"133ca6d73dfeb6f36648ffa2380f5d2a1457eb531cb32189fbc57a722115f27b"},{"url":"./assets/jump-0.png","sha256":"48cce12203ff1aefff537103a17e5cf7bcaeff7321e6c015051614edb66ae1e2"},{"url":"./assets/jump-1.png","sha256":"bcfbca1c0036e81316977dc67677e85c57681e8b5bf7aea49c28089eee2af8b1"},{"url":"./assets/jump-2.png","sha256":"f10104d19c1eb5a6cd02e3bb17d17e756dcf9eb6dde959f371eb31ee962ae919"},{"url":"./assets/jump-3.png","sha256":"2bf4b4b340cc6d044c8bd4979b4857bb96d40112c04b61d4efa69c0cbc4ff683"},{"url":"./assets/play-0.png","sha256":"0a102e7426b22e937d687bb544bae2affbf402f69a354aee3f20d3ba069a7bc5"},{"url":"./assets/play-1.png","sha256":"54fa6306bafdb6a01ad21f25ee38f2a1a4a4c1e98fff042e98aa12946ef30dab"},{"url":"./assets/play-2.png","sha256":"d9bda14a61f979ba2c929d0e0a50010f265039c3312e6a88b6ee87f7dbddedb8"},{"url":"./assets/play-3.png","sha256":"81ac0ce84ed004a3875ddcd7dd3ec66d43a441d84fb66f9161a57b998ec4e8e7"},{"url":"./assets/run-0.png","sha256":"f7056828224abcdfda019ddb21c710104aa79a4874200b5df5c8bd13c3e37f0b"},{"url":"./assets/run-1.png","sha256":"e5b3961f263d03efe0be8869adf2417dc68cf34c88ebaa778589260ba755653d"},{"url":"./assets/run-2.png","sha256":"231876f7cbaa069dd80dd5f8e7ea0d2cb3d35d486a4a8a5528455d3e440acddb"},{"url":"./assets/run-3.png","sha256":"6fb5405a1b5192e5a2d96dec2fa6c17cf729609d4fb637eba434d7a122d82de6"},{"url":"./assets/run-4.png","sha256":"c62446354f0427b11f91ba9c9d3a43c68611610eaa406f73e09a4cbd8fab4121"},{"url":"./index.html","sha256":"735c667cc77bc73a089ff48fbe08f5bc335bf6ab84502424258c00ffe6aa85dc"},{"url":"./manifest.webmanifest","sha256":"0119608c868b0011dc3f4e4eb8d891524ed9efc94779089c9cf766379d0e7bb7"},{"url":"./src/animation.js?v=20261228-merge-wow-2048","sha256":"00600a8adb141a5a3d68e45cf38863871723f3dd4ad637206b4e109668de2e08"},{"url":"./src/audio.js?v=20261228-merge-wow-2048","sha256":"a5b982edce8ac0b9f5321d0d43b192df2e930f56dfa879607562c5ffd744bcc6"},{"url":"./src/cat.js?v=20261228-merge-wow-2048","sha256":"2c58ac6b47f23a89d5136da998ff093fb9240a2eb12a6452634282c05f021f4c"},{"url":"./src/game.js?v=20261228-merge-wow-2048","sha256":"0836e982aa423a6f8a617e50e6a71fdcd4c22adcbe5ce453994f1019a399e1c6"},{"url":"./src/main.js?v=20261228-merge-wow-2048","sha256":"4cc9a665a5d69ecdaa90931eb9a42907cb491cb3adbb9d6aec591ce51ca24b35"},{"url":"./styles.css?v=20261228-merge-wow-2048","sha256":"8a8757b5c0b6c26b706039f9269fd76f8843823097a93beef4e125e8a00596be"},{"url":"./src/sfx.js?v=20261228-merge-wow-2048","sha256":"e3c64c1257c30ea725909a16d0d17b45cbdb2b120f11f118fbfa24aaedd9fdc2"},{"url":"./assets/audio/move.wav","sha256":"d318082fb6d2ac63deec81d2ceb935581b17b9989bcde34da41d7b480ca86aab"},{"url":"./assets/audio/merge.wav","sha256":"92a1f77f4923cc0236556a292dc0e3d8dceb8cd8637519fd7cc670bbabcbdced"},{"url":"./assets/audio/spawn.wav","sha256":"49b73f2513c1acde91f991eb8fb864ac087d52a22aa7e57b1d58157954d733c2"},{"url":"./assets/audio/win.wav","sha256":"25f99cf04b3f5fce1e763f7b674db1b504f11bbbe5d735990f035c6b1425bbf9"},{"url":"./assets/audio/over.wav","sha256":"152e8960716d91dc3990b5ecd3b8ed2287aff413d4f82f9fe77e82c8d3c9b1b3"},{"url":"./assets/audio/merge_high.wav","sha256":"16e17e4d8f7c0c6827df7f3516024afdca09d29bba885a73c5e7608c3d159db4"},{"url":"./assets/audio/merge_combo.wav","sha256":"882df7acd61ff6334c1b6c0abbd480019ddc1d8dabb422c3f0590a5d4a356921"},{"url":"./assets/audio/merge_milestone.wav","sha256":"88b27a2334cac6b19f5c1fe8f8f0a3f91c8ce83998f9924f40ffab789ad8830d"}];
async function installCoherentRelease() {
  const cache = await caches.open(CACHE);
  try {
    // CDN propagation may temporarily mix releases even for revisioned URLs.
    // Verify every asset before activation; a failed candidate never displaces
    // the previous working offline release.
    for (let i=0; i<FILES.length; i+=6) {
      await Promise.all(FILES.slice(i,i+6).map(async entry => {
        const canonical = new URL(entry.url, self.registration.scope);
        const network = new URL(canonical);
        network.searchParams.set('v', VERSION);
        const response = await fetch(network, {cache:'reload'});
        if (!response.ok || response.type === 'opaque') throw new Error('Incomplete release: '+entry.url);
        const bytes = await response.clone().arrayBuffer();
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
          .map(byte=>byte.toString(16).padStart(2,'0')).join('');
        if (hash !== entry.sha256) throw new Error('Mixed release: '+entry.url);
        await cache.put(canonical, response);
      }));
    }
    await self.skipWaiting();
  } catch(error) {
    await caches.delete(CACHE);
    throw error;
  }
}
self.addEventListener('install', event => event.waitUntil(installCoherentRelease()));
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (req.mode === 'navigate') {
    event.respondWith(caches.open(CACHE).then(async cache =>
      (await cache.match('./index.html', {ignoreVary:true})) || fetch(req)));
    return;
  }
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(req, {ignoreVary:true});
    return cached || fetch(req);
  }));
});
