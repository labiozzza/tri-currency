const {chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');const assert=require('node:assert/strict');const http=require('node:http');const {readFile,mkdtemp,rm}=require('node:fs/promises');const {execFileSync}=require('node:child_process');const path=require('node:path'),os=require('node:os');
const now=__dirname,key='bus-loop-stadium-v3-run-v5',refs={8:'174589d108e8960554a4a831af12ff7fda4dd09f',10:'ade71c0118a0085ccb50289652a17c7f633009c5',11:'7ceed424c910ed3cbd5bdd825578bd368d691f73',12:'5c39508ce6583dab8a53d9220f205dee3eeafd5a',13:'95d8c6e9188fe4d48b9dd96202e63faaa89ba26e'};
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
(async()=>{const dir=await mkdtemp(path.join(os.tmpdir(),'bus-cache-migrate-'));const b=await chromium.launch({channel:'chrome'});try{
for(const oldVersion of [13]){
 const tmp=path.join(dir,String(oldVersion));await require('node:fs/promises').mkdir(tmp);const archive=execFileSync('git',['archive',refs[oldVersion],'bus-loop'],{cwd:path.dirname(now),maxBuffer:20e6});execFileSync('tar',['-x','-C',tmp],{input:archive});const old=path.join(tmp,'bus-loop');let stage='old',staleHits=0;
 const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),rel=u.pathname.replace('/bus-loop/','')||'index.html';let root=stage==='old'?old:now;
  // New worker script becomes visible while CDN serves old cached shell:
  if((stage==='stale-install'||stage==='stale-nav')&&rel==='index.html'){root=old;staleHits++}
  const f=path.resolve(root,rel);if(!f.startsWith(root+path.sep))throw Error('scope');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.setHeader('Cache-Control',rel==='sw.js'?'no-cache':'public, max-age=600');res.end(await readFile(f))
 }catch{res.writeHead(404);res.end('missing')}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/bus-loop/';const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true});try{
 const p=await c.newPage();console.log('starting old v'+oldVersion,base);await p.goto(base);await p.getByRole('button',{name:'Начать',exact:true}).click();await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))});
 console.log('old worker active');const box=await p.locator('canvas').boundingBox(),tap=(l,j)=>p.touchscreen.tap(box.x+box.width*(49+l*67)/432,box.y+box.height*(447+j*47)/690);
 await p.getByRole('button',{name:'Звук',exact:true}).click();
 const moves=oldVersion===8?[[0,0]]:[[0,0],[4,0],[5,0],[5,2]];for(const [l,j] of moves)await tap(l,j);await p.getByRole('button',{name:'Пауза',exact:true}).click();await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).run,key),saved=await read(),times=await p.evaluate(()=>performance.timeOrigin);
 const cachesNow=()=>p.evaluate(async()=> (await caches.keys()).filter(k=>k.startsWith('bus-loop-pwa-')).sort()),oldCache='bus-loop-pwa-v'+oldVersion;
 assert.deepEqual(await cachesNow(),[oldCache]);assert.equal(saved.bays.filter(Boolean).length+(saved.pending||[]).length,moves.length);
 await p.evaluate(async()=>{await caches.open('unrelated-app-migration-qa')});
 console.log('old save seeded');stage='stale-install';await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update().catch(()=>{});});
 for(let n=0;n<100&&staleHits===0;n++)await new Promise(r=>setTimeout(r,50));assert(staleHits>0,'new worker actually requested stale HTML');console.log('stale CDN hits',staleHits);await p.waitForTimeout(350);await p.waitForFunction(async expected=>{const r=await navigator.serviceWorker.getRegistration(),keys=await caches.keys();return !r.installing&&!r.waiting&&keys.includes(expected)&&!keys.includes('bus-loop-pwa-v14')},oldCache);assert(staleHits>0,'worker actually requested stale CDN shell');assert.deepEqual(await cachesNow(),[oldCache]);assert.equal(await p.evaluate(()=>performance.timeOrigin),times);assert.deepEqual(await read(),saved);
 console.log('PASS v'+oldVersion+' rejected deliberately stale CDN shell; kept old active cache and saved run');
 // Retry once coherent bytes are available. Failed install can be retried by
 // the same worker URL once its prior installing worker becomes redundant.
 stage='new';for(let i=0;i<12;i++){await p.evaluate(async()=>await (await navigator.serviceWorker.ready).update().catch(()=>{}));if(JSON.stringify(await cachesNow())===JSON.stringify(['bus-loop-pwa-v14']))break;await new Promise(r=>setTimeout(r,350))}
 await p.waitForFunction(async()=>{const keys=await caches.keys(),r=await navigator.serviceWorker.getRegistration();return keys.includes('bus-loop-pwa-v14')&&!keys.some(k=>k.startsWith('bus-loop-pwa-')&&k!=='bus-loop-pwa-v14')&&!r.installing&&!r.waiting});
 assert.deepEqual(await cachesNow(),['bus-loop-pwa-v14']);assert.equal(await p.evaluate(()=>performance.timeOrigin),times);assert.deepEqual(await read(),saved);assert((await p.evaluate(()=>caches.keys())).includes('unrelated-app-migration-qa'));
 const markers=await p.evaluate(async()=>{const cc=await caches.open('bus-loop-pwa-v14');return Promise.all(['./','./index.html'].map(async u=>(await (await cc.match(u)).text()).includes('./app.js?v=14')))});assert.deepEqual(markers,[true,true]);
 await p.addInitScript(k=>{window.__initialRun=JSON.parse(localStorage.getItem(k))?.run},key);
 // A stale CDN navigation after activation must also use validated shell.
 stage='stale-nav';await p.reload();await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.moving!==undefined);assert.deepEqual(await p.evaluate(()=>window.__initialRun),saved);assert.equal(await p.getByRole('button',{name:'Звук',exact:true}).getAttribute('aria-pressed'),'true');
 await p.getByRole('button',{name:'Пауза',exact:true}).click();const paused=await read();await c.setOffline(true);await p.reload();await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.moving!==undefined);assert.deepEqual(await p.evaluate(()=>window.__initialRun),paused);assert.equal(await p.getByRole('button',{name:'Звук',exact:true}).getAttribute('aria-pressed'),'true');
 console.log('PASS v'+oldVersion+'→v14 atomic coherent upgrade, stale navigation fallback, exact initial saved run, no forced refresh, unrelated cache, offline restart');
 }finally{await c.close();await new Promise(r=>server.close(r))}
}
}finally{await b.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}})().catch(e=>{console.error(e);process.exit(1)});
