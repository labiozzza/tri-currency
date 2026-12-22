import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import http from 'node:http';import os from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';
import {adaptLayout} from '../src/game.js';
const adapted=data=>({...data,games:Object.fromEntries(Object.entries(data.games).map(([k,g])=>[k,adaptLayout(g)]))});
const repo=path.resolve(fileURLToPath(new URL('../../',import.meta.url))),current=path.resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const dir=await mkdtemp(path.join(os.tmpdir(),'mahjong-coherent-'));const old=path.join(dir,'game-mahjong','dist');const key='animal-mahjong-save-v1';
const expected=(await readFile(path.join(current,'sw.js'),'utf8')).match(/const name=prefix\+'([a-f0-9]+)'/)[1];
const previous='f250d58d49e949da076694f94a00a555146b9752';
let server,browser,stage='old',staleHits=0;
try{
 const archive=execFileSync('git',['archive',previous,'game-mahjong'],{cwd:repo,maxBuffer:10*1024*1024});
 execFileSync('tar',['-x','-C',dir],{input:archive});execFileSync(process.execPath,['build.mjs'],{cwd:path.join(dir,'game-mahjong')});
 const oldVersion=(await readFile(path.join(old,'sw.js'),'utf8')).match(/const name=prefix\+'([a-f0-9]+)'/)[1];
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
 server=http.createServer(async(req,res)=>{try{
  const u=new URL(req.url,'http://localhost'),prefix='/tri-currency/mahjong/';if(!u.pathname.startsWith(prefix))throw Error();
  const rel=decodeURIComponent(u.pathname.slice(prefix.length))||'index.html';let root=stage==='old'?old:current;
  if(stage==='stale'&&['index.html','src/main.js','src/animals.js'].includes(rel)){root=old;staleHits++}
  const file=path.resolve(root,rel);if(!file.startsWith(root+path.sep)||!(await stat(file)).isFile())throw Error();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':rel==='sw.js'?'no-cache':'public, max-age=600'});res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found')}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/tri-currency/mahjong/';
 browser=await chromium.launch({channel:'chrome'});
 for(const mobile of [false,true]){
  stage='old';staleHits=0;const c=await browser.newContext({viewport:mobile?{width:320,height:568}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});try{
   const p=await c.newPage();await p.goto(base);await p.locator('.tile').first().waitFor();
   await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))});
   const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   const click=async sel=>mobile?p.locator(sel).tap():p.locator(sel).click();
   const tile=async id=>click('.tile[data-id="'+id+'"]');
   for(const level of ['easy','medium','hard']){await click('[data-level='+level+']');const [a,b]=(await read()).games[level].witness[0];await tile(a);await tile(b)}
   if(await p.locator('#sound').getAttribute('aria-pressed')==='false')await click('#sound');if(await p.locator('#music').getAttribute('aria-pressed')==='false')await click('#music');await click('[data-level=easy]');const before=await read(),time=await p.evaluate(()=>performance.timeOrigin);
   const cache=()=>p.evaluate(async()=> (await caches.keys()).filter(k=>k.startsWith('animal-mahjong:')).sort()),prefix='animal-mahjong:/tri-currency/mahjong/:';
   assert.deepEqual(await cache(),[prefix+oldVersion]);await p.evaluate(()=>caches.open('unrelated-qa'));
   stage='stale';await p.evaluate(async()=>await (await navigator.serviceWorker.ready).update().catch(()=>{}));for(let i=0;i<100&&staleHits===0;i++)await new Promise(r=>setTimeout(r,50));assert(staleHits>0);
   let stable=0;for(let i=0;i<100&&stable<4;i++){const done=await p.evaluate(async v=>{const r=await navigator.serviceWorker.getRegistration(),ks=await caches.keys();return !r.installing&&!r.waiting&&!ks.some(k=>k.endsWith(v))},expected);stable=done?stable+1:0;await new Promise(r=>setTimeout(r,120))}assert.equal(stable,4,'stale install fully retired and cache removed');
   assert.deepEqual(await cache(),[prefix+oldVersion]);assert.deepEqual(await read(),before);assert.equal(await p.evaluate(()=>performance.timeOrigin),time);
   const [a,b]=before.games.easy.witness[0],box=await p.locator('.tile[data-id="'+a+'"]').boundingBox(),cdp=await c.newCDPSession(p);
   if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});else{await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down()}
   stage='new';for(let i=0;i<15;i++){await p.evaluate(async()=>await (await navigator.serviceWorker.ready).update().catch(()=>{}));if(JSON.stringify(await cache())===JSON.stringify([prefix+expected]))break;await new Promise(r=>setTimeout(r,350))}
   assert.deepEqual(await cache(),[prefix+expected]);assert.deepEqual(await read(),before);assert.equal(await p.evaluate(()=>performance.timeOrigin),time);assert((await p.evaluate(()=>caches.keys())).includes('unrelated-qa'));
   if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.mouse.up();await p.locator('.tile.selected').waitFor();await tile(b);const after=await read();assert.equal(after.games.easy.tiles.length,before.games.easy.tiles.length-2);assert.deepEqual(after.games.medium,before.games.medium);assert.deepEqual(after.games.hard,before.games.hard);
   await c.setOffline(true);await p.reload();await p.locator('.tile').first().waitFor();assert.deepEqual(await read(),adapted(after));
   await click('#new');await click('#dialog-buttons button:first-child');const fresh=await read();assert.ok(fresh.games.easy.tiles.some(t=>t.face>=26));assert.equal(new Set(fresh.games.easy.tiles.map(t=>t.face)).size,10);assert.deepEqual(fresh.games.medium,adaptLayout(before.games.medium));assert.deepEqual(fresh.games.hard,adaptLayout(before.games.hard));assert.equal(fresh.sound,true);assert.equal(fresh.music,true);
   await p.close();const q=await c.newPage();await q.goto(base);await q.locator('.tile').first().waitFor();assert.deepEqual(await readFrom(q),fresh);
   console.log('PASS',mobile?'mobile':'desktop','stale CDN rejected, previous active cache+save retained, coherent SHA upgrade, held pointer, 3 old boards, new faces, cold offline');
  }finally{await c.close()}
 }
 function readFrom(p){return p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)}
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
