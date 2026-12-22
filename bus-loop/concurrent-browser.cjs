const assert=require('node:assert/strict');
const {mkdir}=require('node:fs/promises');
const {chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');
const base=process.env.BUS_URL||'http://127.0.0.1:42907/bus-loop/',out=process.env.EVIDENCE||'/tmp/bus-loop-concurrent-evidence';
const key='bus-loop-stadium-v3-run-v5';
(async()=>{
 await mkdir(out,{recursive:true});const b=await chromium.launch({channel:'chrome'});
 try{
  for(const [width,height,mobile] of [[390,844,true],[320,568,true],[844,390,true],[1280,800,false]]){
   const c=await b.newContext({viewport:{width,height},hasTouch:mobile}),p=await c.newPage(),errors=[],requests=[];
   p.on('pageerror',e=>errors.push(String(e)));p.on('request',r=>{if(!r.url().startsWith(base))requests.push(r.url())});
   await p.addInitScript(()=>{window.motorStarts=0;const o=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.motorStarts++;return o.apply(this,a)}});
   await p.goto(base);await p.getByRole('button',{name:'Начать',exact:true}).click();
   await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))});
   const surf=await p.locator('canvas').boundingBox();assert(surf.y>=0&&surf.y+surf.height<=height+1);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1));
   const pos=(l,j)=>({x:surf.x+surf.width*(49+l*67)/432,y:surf.y+surf.height*(447+j*47)/690});
   const tap=async(l,j)=>{const {x,y}=pos(l,j);if(mobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)};
   const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).run,key);
   const poses=()=>p.locator('canvas').evaluate(n=>JSON.parse(n.dataset.motion||'[]'));
   await p.getByRole('button',{name:'Звук',exact:true}).click();
   // Three actual eligible screen selections, at real human-like fast timing.
   await tap(0,0);await tap(4,0);await tap(5,2);await p.waitForFunction(()=>+document.querySelector('canvas').dataset.moving>=3,null,{timeout:2000});
   const start=await poses();assert(start.length>=3);const ids=start.map(x=>x.id);await p.screenshot({path:out+'/'+width+'x'+height+'-t0.png'});
   await p.waitForTimeout(115);const later=await poses();assert(ids.every(id=>later.some(q=>q.id===id&&Math.hypot(q.x-start.find(x=>x.id===id).x,q.y-start.find(x=>x.id===id).y)>2)),JSON.stringify({start,later}));await p.screenshot({path:out+'/'+width+'x'+height+'-t1.png'});
   await tap(5,0);let save=await read();assert.equal(save.bays.filter(Boolean).length+(save.pending||[]).length,4);assert.equal(new Set([...save.bays.filter(Boolean).map(v=>v.id),...(save.pending||[]).map(v=>v.id)]).size,4);await p.screenshot({path:out+'/'+width+'x'+height+'-t2.png'});
   assert(await p.evaluate(()=>motorStarts)>0,'sound unlocked by real touch');await p.getByRole('button',{name:'Пауза',exact:true}).click();const paused=await read();const tick=await p.locator('canvas').getAttribute('data-tick');await p.waitForTimeout(200);assert.equal(await p.locator('canvas').getAttribute('data-tick'),tick);
   await p.addInitScript(k=>{window.__initialRun=JSON.parse(localStorage.getItem(k))?.run},key);await c.setOffline(true);await p.reload();await p.locator('canvas').waitFor();await p.waitForFunction(()=>+document.querySelector('canvas').dataset.moving>=1);const restored=await p.evaluate(()=>window.__initialRun);assert.deepEqual(restored,paused,'exact saved run loaded before first animation tick');
   await p.waitForFunction(()=>+document.querySelector('canvas').dataset.pending===0,null,{timeout:12000});await p.waitForFunction(()=>Number(document.querySelector('#score').textContent)>0,null,{timeout:25000});
   await p.screenshot({path:out+'/'+width+'x'+height+'-parked.png'});
   const cat=await p.evaluate(()=>{const el=document.querySelector('#bus-cat img'),r=el.getBoundingClientRect(),q=document.querySelector('#bus-cat'),b=document.querySelector('#board').getBoundingClientRect();const paw=el.dataset.frame.startsWith('play')?236:290;return {error:Math.abs(r.top+r.height*paw/300-(b.y+Number(q.dataset.y)/690*b.height)),loaded:el.naturalWidth>0}});assert(cat.loaded&&cat.error<1,JSON.stringify(cat));
   assert.equal(await p.getByRole('button',{name:'Звук',exact:true}).getAttribute('aria-pressed'),'true');await p.getByRole('button',{name:'Звук',exact:true}).click();const muted=await p.evaluate(()=>motorStarts);await p.waitForTimeout(250);assert.equal(await p.evaluate(()=>motorStarts),muted);
   await p.getByRole('button',{name:'Пауза',exact:true}).click();const final=await read();await p.close();const reopened=await c.newPage();await reopened.goto(base);await reopened.locator('canvas').waitFor();const resumed=await reopened.evaluate(k=>JSON.parse(localStorage.getItem(k)).run,key);assert(resumed.t>=final.t&&resumed.t<=final.t+4,'cold reopen advanced only live ticks');assert.deepEqual(resumed.q,final.q);assert.deepEqual(resumed.pending,final.pending);assert.deepEqual(resumed.bays.map(v=>v?.id),final.bays.map(v=>v?.id));assert(resumed.score>=final.score);
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await c.close();console.log('PASS real screen three simultaneous moving IDs, 4 reservations, pause/reload/close offline, scoring, cat and mute',width,height,ids);
  }
  // Actual multi-touch: both distinct finger contacts before either lifts.
  const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true}),p=await c.newPage();await p.goto(base);await p.getByRole('button',{name:'Начать',exact:true}).click();
  const r=await p.locator('canvas').boundingBox(),xy=(l,j,id)=>({x:r.x+r.width*(49+l*67)/432,y:r.y+r.height*(447+j*47)/690,id});
  const cdp=await c.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy(0,0,1),xy(4,0,2)]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>+document.querySelector('canvas').dataset.moving>=2);await p.screenshot({path:out+'/two-finger-real.png'});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy(5,0,3),xy(5,2,4)]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForFunction(()=>+document.querySelector('canvas').dataset.pending>=1);await p.screenshot({path:out+'/actual-pending-intersection.png'});await p.waitForFunction(()=>+document.querySelector('canvas').dataset.pending===0,null,{timeout:12000});await c.close();console.log('PASS actual two-finger dispatch and conflicting route queued then safely released');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
