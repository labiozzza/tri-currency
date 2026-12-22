const {chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});try{
 const url=process.env.BUS_URL||'http://127.0.0.1:4192/tri-currency/bus-loop/';
 for(const [mode,w,h] of [['desktop',1280,850],['phone',390,844],['landscape',844,390]]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:mode!=='desktop'}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));await p.goto(url);
  await p.getByRole('button',{name:'Закрыть',exact:true}).click();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);
  const catform=()=>p.evaluate(()=>{const c=document.querySelector('#bus-cat'),rs=[...document.querySelectorAll('.stage .card')],r=rs[Number(c.dataset.surface)].getBoundingClientRect(),y=+c.dataset.footY,x=+c.dataset.footX;return {state:c.dataset.motion,error:Math.abs(r.top-y),x,inside:x>=r.left&&x<=r.right,pass:getComputedStyle(c).pointerEvents,frame:c.querySelector('img').naturalWidth}});
  let a=await catform();assert.equal(a.pass,'none');assert(a.error<1&&a.inside);
  await p.waitForTimeout(200);const current=await catform();assert(current.frame>0);
  if(mode==='desktop'){
   assert(current.x>a.x);
   await p.waitForFunction(()=>document.querySelector('#bus-cat').dataset.motion==='jump',null,{timeout:9500});
   await p.waitForFunction(()=>{const c=document.querySelector('#bus-cat');return c.dataset.motion!=='jump'&&c.dataset.surface==='1'});
   a=await catform();assert(a.error<1&&a.inside);
   await p.setViewportSize({width:1000,height:730});await p.waitForTimeout(70);a=await catform();assert(a.error<1&&a.inside);
   for(let i=0;i<14;i++){if(await p.getByText('Маршрут завершён!',{exact:true}).isVisible())break;
    await p.locator('[data-bus]:not(.blocked):not([disabled])').first().click();
    if(i===0)await p.waitForFunction(()=>document.querySelector('#bus-cat').dataset.motion==='play');
    await p.waitForFunction(()=>!document.querySelector('[data-bus].active:not(.empty)'));
   }
   await p.getByText('Маршрут завершён!',{exact:true}).waitFor();
   await p.getByRole('button',{name:'Следующий уровень'}).click();
  }
  await p.screenshot({path:'/tmp/bus-cat-'+mode+'.png'});
  await p.evaluate(()=>navigator.serviceWorker.ready);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await c.setOffline(true);await p.reload();
  await p.getByRole('heading',{name:/Bus Loop/}).waitFor();
  if(mode==='desktop')assert.equal(await p.locator('#levels').inputValue(),'1');
  await p.waitForFunction(()=>document.querySelector('#bus-cat img').naturalWidth>0);
  assert.deepEqual(errors,[]);console.log(mode,'PASS, cat/surface and offline');
  await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
