import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {adaptLayout} from '../src/game.js';
const adapted=data=>({...data,games:Object.fromEntries(Object.entries(data.games).map(([k,g])=>[k,adaptLayout(g)]))});
const repo=fileURLToPath(new URL('../../',import.meta.url));
const current=path.resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const dir=await mkdtemp(path.join(os.tmpdir(),'mahjong-migration-'));
const old=path.join(dir,'game-mahjong','dist');
let version='old',server,browser;const expectedVersion=(await readFile(path.join(current,'sw.js'),'utf8')).match(/const name=prefix\+'([a-f0-9]+)'/)[1];
const key='animal-mahjong-save-v1';
try{
 const archive=execFileSync('git',['archive','8e0047287facaa1aa20c8695ba1824728bc3fa6f','game-mahjong'],{cwd:repo,maxBuffer:10*1024*1024});
 execFileSync('tar',['-x','-C',dir],{input:archive});
 execFileSync(process.execPath,['build.mjs'],{cwd:path.join(dir,'game-mahjong')});
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
 server=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://localhost');
   if(u.pathname==='/__qa/version'&&req.method==='POST'){version='new';res.end('new');return;}
   const prefix='/tri-currency/mahjong/';if(!u.pathname.startsWith(prefix))throw Error();
   const root=version==='old'?old:current,rel=decodeURIComponent(u.pathname.slice(prefix.length))||'index.html';
   const file=path.resolve(root,rel);
   if(!file.startsWith(root+path.sep)||!(await stat(file)).isFile())throw Error();
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
   res.end(await readFile(file));
  }catch{res.writeHead(404);res.end('Not found');}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,base=origin+'/tri-currency/mahjong/';
 browser=await chromium.launch({channel:'chrome'});
 for(const mobile of [false,true]){
  version='old';
  const c=await browser.newContext({viewport:mobile?{width:320,height:568}:{width:1280,height:800},
    isMobile:mobile,hasTouch:mobile});
  const p=await c.newPage();
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const click=async sel=>mobile?p.locator(sel).tap():p.locator(sel).click();
  const tile=async id=>click('.tile[data-id="'+id+'"]');
  await p.goto(base);await p.locator('.tile').first().waitFor();
  await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)
   await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
  for(const level of ['easy','medium','hard']){
   await click('[data-level='+level+']');const [a,b]=(await read()).games[level].witness[0];
   await tile(a);await tile(b);
  }
  if(await p.locator('#sound').getAttribute('aria-pressed')==='false')await click('#sound');if(await p.locator('#music').getAttribute('aria-pressed')==='false')await click('#music');await click('[data-level=easy]');
  const before=await read(),[a,b]=before.games.easy.witness[0],time=await p.evaluate(()=>performance.timeOrigin);
  const r=await p.locator('.tile[data-id="'+a+'"]').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
  const cdp=await c.newCDPSession(p);
  if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  else {await p.mouse.move(x,y);await p.mouse.down();}
  await fetch(origin+'/__qa/version',{method:'POST'});
  await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).update();});
  await p.waitForFunction(async expectedVersion=>{
   const keys=await caches.keys(),r=await navigator.serviceWorker.getRegistration();
   return keys.length===1&&keys[0].startsWith('animal-mahjong:')&&keys[0].endsWith(expectedVersion)&&r?.active?.state==='activated'&&!r.installing&&!r.waiting;
  },expectedVersion);
  assert.equal(await p.evaluate(()=>performance.timeOrigin),time,'worker reloaded active game');
  assert.deepEqual(await read(),before,'worker changed saved games');
  if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.mouse.up();
  await p.locator('.tile.selected').waitFor();await tile(b);
  const after=await read();assert.equal(after.games.easy.tiles.length,before.games.easy.tiles.length-2);
  assert.deepEqual(after.games.medium,before.games.medium);assert.deepEqual(after.games.hard,before.games.hard);
  await c.setOffline(true);await p.reload();await p.locator('.tile').first().waitFor();
  assert.deepEqual(await read(),adapted(after));
  const [n,m]=after.games.easy.witness[0];await tile(n);await tile(m);
  await click('#new');await click('#dialog-buttons button:first-child');
  const fresh=await read();assert.ok(fresh.games.easy.tiles.some(t=>t.face>=12));
  assert.deepEqual(fresh.games.medium,adaptLayout(before.games.medium));assert.deepEqual(fresh.games.hard,adaptLayout(before.games.hard));
  assert.equal(fresh.sound,true);assert.equal(fresh.music,true);
  await cdp.detach();await c.close();
  console.log('PASS',mobile?'mobile':'desktop','old worker → new, held pointer, all legacy levels, offline resume and new heroes');
 }
}finally{
 await browser?.close();if(server)await new Promise(r=>server.close(r));
 await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
