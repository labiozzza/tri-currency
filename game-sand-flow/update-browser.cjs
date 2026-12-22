const A=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),PW=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');
const current=__dirname,fixture=process.env.SAND_PORTRAIT,old5=process.env.SAND_V5,old6=process.env.SAND_V6;
if(!fixture||!old5||!old6)throw Error('Set local SAND_PORTRAIT, SAND_V5, SAND_V6 fixtures.');
const scope='/tri-currency/sand-flow/',album='sand-flow-photos-v1',save='sand-flow-v1',tools=['update.html','update.mjs','update-release.json'];
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
const timeout=90000;
async function run(name,engine,old,version,port){
 const flags=name==='WebKit'?PW.devices['iPhone 13 Pro']:{viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true};
 const base='http://127.0.0.1:'+port+scope,requests=[];let phase='old';
 const server=http.createServer((req,r)=>{
  const u=new URL(req.url,base);
  if(!u.pathname.startsWith(scope))return r.writeHead(404).end();
  const file=u.pathname.slice(scope.length)||'index.html';
  const root=tools.includes(file)?current:phase==='old'||(phase==='stale'&&file==='app.js')?old:current;
  const target=path.resolve(root,file);
  if(!target.startsWith(path.resolve(root)+'/'))return r.writeHead(404).end();
  try{
   const data=fs.readFileSync(target);requests.push({file,phase,offline:u.searchParams.has('_offline'),fresh:u.searchParams.has('check')});
   r.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':tools.includes(file)||file==='sw.js'?'no-store':'public,max-age=600'}).end(data);
  }catch{return r.writeHead(404).end()}
 });
 await new Promise(r=>server.listen(port,'127.0.0.1',r));
 const b=await engine.launch(name==='Chrome'?{channel:'chrome'}:{headless:true});
 try{
  const c=await b.newContext(flags),p=await c.newPage();
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const read=pg=>pg.evaluate(([a,s])=>({album:localStorage.getItem(a),run:JSON.parse(localStorage.getItem(s)).g}),[album,save]);
  await p.goto(base);await p.getByRole('button',{name:'Играть',exact:true}).tap();
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',undefined,{timeout});
  const oldKey='sand-flow-pwa-v'+version;
  A.deepEqual(await p.evaluate(()=>caches.keys()),[oldKey]);
  const select=async pg=>{await pg.locator('#level').tap();await pg.getByRole('button',{name:'Своя картина',exact:true}).tap();await pg.locator('#photo-file').setInputFiles(fixture);await pg.getByRole('button',{name:'Создать и играть',exact:true}).waitFor();};
  await select(p);
  await p.getByRole('button',{name:'Создать и играть',exact:true}).tap();
  await p.locator('#buttons button').first().tap();
  await p.waitForFunction(()=>+document.querySelector('#stage canvas').dataset.falling>0,undefined,{timeout});
  await p.locator('#pause').tap();
  const frozen=await read(p);A.equal(frozen.run.moves,1);A(frozen.run.left<1600);
  phase='stale';const updater=await c.newPage();updater.on('pageerror',e=>errors.push(e.message));
  await updater.goto(base+'update.html');A.equal(await updater.title(),'Обновление · Песочный поток');
  await updater.getByText('Ждём подтверждение новой версии…').waitFor();
  await updater.waitForTimeout(3500);A(await updater.locator('#open').isHidden());
  A((await updater.evaluate(()=>caches.keys())).includes(oldKey));
  A.deepEqual(await read(p),frozen);A(requests.some(r=>r.phase==='stale'&&r.file==='app.js'&&r.offline));
  phase='new';
  await updater.getByText('✓ Версия 7 проверена').waitFor({timeout});
  A((await updater.locator('#details').textContent()).includes('36 игровых файлов'));
  A(await updater.locator('#open').isVisible());A.deepEqual(await read(p),frozen);
  A.deepEqual(await updater.evaluate(()=>caches.keys()),['sand-flow-pwa-v7']);
  if(process.env.SAND_QA_OUT)await updater.screenshot({path:path.join(process.env.SAND_QA_OUT,'sand-updater-'+name+'.png')});
  await c.setOffline(true);await updater.locator('#open').tap();
  await updater.locator('#pause').waitFor();await updater.waitForFunction(()=>document.querySelector('#stage canvas').dataset.appearance==='natural',undefined,{timeout});
  A((await read(updater)).album===frozen.album);
  A.equal((await read(updater)).run.moves,1);A((await read(updater)).run.left<=frozen.run.left);
  const oldResolution=await updater.locator('#stage canvas').getAttribute('data-photo-resolution');A.equal(oldResolution,version===5?'240':'960');
  await updater.locator('#buttons button:not(:disabled)').first().tap();
  await updater.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).g.moves===2,save,{timeout});
  {
   await updater.locator('#pause').tap();A(await updater.getByText('Версия 7 · HD',{exact:true}).isVisible());A(await updater.getByRole('link',{name:'Проверить обновление'}).isVisible());await updater.getByRole('button',{name:'Продолжить'}).tap();
   await select(updater);await updater.getByText(/960 × 960 · цветов вёдер/).waitFor({timeout});A.equal(await updater.locator('#photo-preview').evaluate(c=>c.width),960);
   await updater.getByRole('button',{name:'Создать и играть',exact:true}).tap();
   await updater.waitForFunction(()=>document.querySelector('#stage canvas').dataset.photoResolution==='960',undefined,{timeout});
   A.equal(await updater.locator('#colors').getAttribute('aria-pressed'),'false');
   await updater.locator('#colors').tap();await updater.waitForFunction(()=>document.querySelector('#stage canvas').dataset.photoResolution==='40');
   await updater.locator('#colors').tap();await updater.waitForFunction(()=>document.querySelector('#stage canvas').dataset.photoResolution==='960');
   if(process.env.SAND_QA_OUT)await updater.screenshot({path:path.join(process.env.SAND_QA_OUT,'sand-hd-v7-'+name+'.png')});
  }
  A.deepEqual(errors,[]);A(requests.some(r=>tools.includes(r.file)&&r.phase==='stale'));A(requests.some(r=>r.file==='update-release.json'&&r.fresh));
  console.log(name,'PASS: actual V'+version+' '+oldResolution+'px album and in-flight progress unchanged; stale bundle refused; verified all 36 hashes; manual offline reopen and next move; new 960px photo and default natural mode; toggled exact 40px guide');
 }finally{await b.close();server.close()}
}
Promise.all([run('WebKit',PW.webkit,old5,5,4206),run('Chrome',PW.chromium,old6,6,4207)]).catch(e=>{console.error(e);process.exit(1)});
