const a=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');
const url=process.env.SAND_URL||'http://127.0.0.1:4195/tri-currency/sand-flow/';
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 const context=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const p=await context.newPage();let errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.clock.install();await p.goto(url);await p.getByRole('button',{name:'Играть'}).click();
 const ready=await p.evaluate(async()=> (await navigator.serviceWorker.ready).scope);
 a(ready.endsWith('/sand-flow/'));
 await context.setOffline(true);
 await p.getByRole('button',{name:'Уровни'}).click();const thumbnails=p.locator('#choices img');
 await p.waitForFunction(()=>[...document.querySelectorAll('#choices img')].every(im=>im.complete&&im.naturalWidth===40));
 a.equal(await thumbnails.count(),10);
 await p.screenshot({path:'/tmp/sand-gallery.png'});await p.getByRole('button',{name:'Закрыть'}).click();
 const cups=await p.evaluate(async()=>(await (await fetch('./levels/1.json')).json()).cups);
 await p.clock.pauseAt(new Date(Date.now()+1000));
 for(const v of cups){
  await p.locator('#buttons button').nth(v.lane).dispatchEvent('click');
  await p.clock.runFor(4500);
 }
 await p.getByRole('heading',{name:'Картина очищена!'}).waitFor();
 await p.screenshot({path:'/tmp/sand-win.png'});await p.getByRole('button',{name:'Дальше'}).dispatchEvent('click');
 a.equal(await p.locator('#level').textContent(),'02');
 const g=await p.evaluate(()=>JSON.parse(localStorage.getItem('sand-flow-v1')));
 a.equal(g.unlocked,1);a.equal(g.g.level,1);a.deepEqual(errors,[]);
 console.log('Chrome full level 1 solve using actual interface wholly offline; all 10 images loaded offline; level 2 unlocked and opened');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
