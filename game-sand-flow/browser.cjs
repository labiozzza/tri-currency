const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');
const url=process.env.SAND_URL||'http://127.0.0.1:4195/tri-currency/sand-flow/';
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 for (const [id,width,height,mobile] of [['phone',390,844,true],['compact',320,568,true],['landscape',844,390,true],['desktop',1280,900,false]]){
  const ctx=await b.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1});
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(url);await p.getByRole('button',{name:'Играть'}).click();
  assert.deepEqual(await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[width,height]);
  await p.screenshot({path:`/tmp/sand-${id}.png`});
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const cup=p.locator('#buttons button').first();
  await cup.click();
  await p.waitForFunction(()=>!document.querySelector('#stats').textContent.includes('Песок 0%'));
  await p.waitForFunction(()=>+document.querySelector('canvas').dataset.falling>15);
  await p.screenshot({path:`/tmp/sand-${id}-pour.png`});
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  const old=await p.evaluate(()=>JSON.parse(localStorage.getItem('sand-flow-v1')));
  assert(old.g.ticks>0);
  if(id==='phone'){
   await p.clock.install();
   await p.clock.fastForward(2*60*60*1000);
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sand-flow-v1')).g.ticks),old.g.ticks);
   const cd=await ctx.newCDPSession(p);await cd.send('Page.setWebLifecycleState',{state:'frozen'});await cd.send('Page.setWebLifecycleState',{state:'active'});
  }
  await ctx.setOffline(true);
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('sand-flow-v1')).g.moves);
  await p.locator('#buttons button').nth(1).click();
  await p.waitForFunction(i=>JSON.parse(localStorage.getItem('sand-flow-v1')).g.moves>i,before);
  await p.getByRole('button',{name:'Пауза'}).click();const frozen=await p.evaluate(()=>JSON.parse(localStorage.getItem('sand-flow-v1')).g);
  await p.close();
  const again=await ctx.newPage();await again.goto(url);await again.waitForSelector('#buttons button');
  const recovered=await again.evaluate(()=>JSON.parse(localStorage.getItem('sand-flow-v1')).g);
  assert.equal(recovered.moves,frozen.moves);assert.equal(recovered.left,frozen.left);
  assert.deepEqual(errors,[]);
  console.log(id, 'one-screen, real sand capture, lifecycle/continued offline bucket and reload restore OK');await ctx.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
