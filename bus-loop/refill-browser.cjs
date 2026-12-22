
const assert=require('node:assert/strict');const fs=require('node:fs/promises');const {chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');
const base=process.env.BUS_URL||'http://127.0.0.1:42990/bus-loop/',out=process.env.EVIDENCE||'/tmp/bus-refill-browser-proof',key='bus-loop-stadium-v3-run-v5';
(async()=>{await fs.mkdir(out,{recursive:true});const B=await chromium.launch({channel:'chrome',headless:true});try{
 const C=await B.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}),P=await C.newPage(),errors=[],requests=[];
 P.on('pageerror',e=>errors.push(String(e)));P.on('request',r=>requests.push(r.url()));
 await P.addInitScript(()=>{window.motorStarts=0;const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.motorStarts++;return start.apply(this,a)}});
 await P.goto(base);await P.getByRole('button',{name:'Начать',exact:true}).tap();await P.getByRole('button',{name:'Звук',exact:true}).tap();
 await P.evaluate(()=>navigator.serviceWorker.ready);await P.waitForFunction(()=>navigator.serviceWorker.controller);
 const c=P.locator('canvas'),surf=await c.boundingBox(),tap=(l,j)=>P.touchscreen.tap(surf.x+surf.width*(49+l*67)/432,surf.y+surf.height*(447+j*47)/690);
 const read=()=>P.evaluate(k=>JSON.parse(localStorage.getItem(k)).run,key);
 await P.evaluate(()=>{const c=document.querySelector('canvas');window.samples=[];window.arrivals={};window.arrivalFrames={};let previous=null;
 function sample(){const d=c.dataset;if(d.occupied){const r=JSON.parse(d.refill||'null'),m=JSON.parse(d.motion||'[]');window.samples.push({t:+d.tick,n:+d.occupied,departed:+d.departed,refill:r?.id??null});
 if(r){const pos=m.find(x=>x.id===r.id);if(!arrivals[r.id])arrivals[r.id]={row:r.row,lane:r.lane,firstTick:+d.tick,firstY:pos?.y,firstAge:r.age,samples:[]};
 if(pos){const a=arrivals[r.id];if(a.samples.length<100)a.samples.push({t:+d.tick,age:r.age,x:pos.x,y:pos.y});
 if(pos.y>=615&&pos.y<=690&&!arrivalFrames.incoming){arrivalFrames.incoming=c.toDataURL('image/png');arrivalFrames.info={id:r.id,row:r.row,y:pos.y,age:r.age};}
 if(arrivalFrames.info?.id===r.id&&r.age>r.ticks*.65&&!arrivalFrames.approach)arrivalFrames.approach=c.toDataURL('image/png')}
 }else if(previous&&arrivalFrames.info?.id===previous&&!arrivalFrames.parked)arrivalFrames.parked=c.toDataURL('image/png');
 previous=r?.id??null;}requestAnimationFrame(sample)}requestAnimationFrame(sample);
 });
 await P.screenshot({path:out+'/initial-full.png'});
 // Four physical finger presses from known certificate; real bus motion only.
 for(const [l,j] of [[0,0],[4,0],[5,0],[5,2]])await tap(l,j);
 await P.waitForFunction(()=>window.arrivalFrames?.incoming,{},{timeout:10000});await P.screenshot({path:out+'/live-arrivals.png'});
 const started=Date.now();let selected=4;
 while(Date.now()-started<85000){
  const stats=await c.evaluate(n=>({dep:+n.dataset.departed,n:+n.dataset.occupied,refill:JSON.parse(n.dataset.refill||'null')}));
  if(stats.dep>=10)break;if(await P.locator('#modal').evaluate(n=>n.open)){throw Error('unexpected deadlock during refill QA '+JSON.stringify(stats))}
  const s=await read();
  if(s.bays.filter(Boolean).length+(s.pending||[]).length<4){
   const candidates=await P.evaluate(()=>[...document.querySelectorAll('#keys button')].flatMap((n,i)=>n.tabIndex===0&&n.getAttribute('aria-label')?.includes('Свободный выезд')?[{l:Math.floor(i/5),j:i%5,label:n.getAttribute('aria-label')}]:[]));
   const counts=s.crowd.filter(p=>p.state==='walk').reduce((a,p)=>(a[p.c]=(a[p.c]||0)+1,a),[]);const marks=['●','■','▲','◆','✚','⬟','✦','♥','☰','◎'];
   const cs=candidates.map(a=>({...a,kind:marks.indexOf(a.label[0]),cap:+(a.label.match(/(\d+) мест/)?.[1]||10)})).filter(a=>(counts[a.kind]||0)>=a.cap).sort((a,b)=>a.cap-b.cap||a.j-b.j);
   if(cs.length){await tap(cs[0].l,cs[0].j);selected++}
  }
  await P.waitForTimeout(245);
 }
 const samples=await P.evaluate(()=>({samples,arrivals,frames:arrivalFrames}));const a=samples.samples,mean=a.reduce((v,p)=>v+p.n,0)/a.length/30*100,min=Math.min(...a.map(x=>x.n))/30*100,dep=a.at(-1).departed,arr=Object.values(samples.arrivals);
 assert.ok(dep>=7,'many real departures '+dep);assert.ok(mean>=85&&min>=70,'near full parking '+mean+' '+min);assert.ok(arr.some(r=>r.row<4),'interior arrival seen');assert.ok(arr.some(r=>r.samples.some(x=>x.y>=680)),'real motion seen from bottom');
 for(const [name,data] of Object.entries(samples.frames)){if(typeof data==='string')await fs.writeFile(out+'/arrival-'+name+'.png',Buffer.from(data.split(',')[1],'base64'));}delete samples.frames;await fs.writeFile(out+'/metrics.json',JSON.stringify({mean,min,dep,selected,arrivals:arr.length,...samples},null,2));await P.screenshot({path:out+'/parking-after-departures.png'});
 assert.ok(await P.evaluate(()=>motorStarts)>0);console.log('ACTUAL BROWSER occupancy',mean.toFixed(2),'min',min.toFixed(2),'departures',dep,'selected',selected,'arrivals',arr.length,'interior',arr.filter(r=>r.row<4).length);
 // Verify in-flight arrival exact resume: start another legal tap or wait for reserved inbound.
 if(!(await c.evaluate(n=>JSON.parse(n.dataset.refill||'null')))){
  // Existing saved occupancy can be full; take an available legal car once a bay frees.
  for(let i=0;i<30&&!(await c.evaluate(n=>JSON.parse(n.dataset.refill||'null')));i++){
   const s=await read();if(s.bays.filter(Boolean).length+(s.pending||[]).length<4){const p=await P.evaluate(()=>[...document.querySelectorAll('#keys button')].map((n,i)=>({i,a:n.getAttribute('aria-label'),tab:n.tabIndex})).find(v=>v.tab===0&&v.a?.includes('Свободный выезд')));if(p)await tap(Math.floor(p.i/5),p.i%5)}
   await P.waitForTimeout(120);
  }
 }
 await P.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.refill||'null'),{},{timeout:10000});await P.getByRole('button',{name:'Пауза',exact:true}).tap();
 const paused=await read(),t=paused.t,r=paused.refill;assert.ok(r,'paused while inbound visible');await P.waitForTimeout(250);assert.equal(+await c.getAttribute('data-tick'),t);
 await P.addInitScript(k=>{window.__beforeLoad=JSON.parse(localStorage.getItem(k))?.run},key);await C.setOffline(true);await P.reload();await P.waitForFunction(()=>document.querySelector('canvas').dataset.tick);
 assert.deepEqual(await P.evaluate(()=>window.__beforeLoad),paused);await P.waitForFunction(id=>{const n=document.querySelector('canvas'),r=JSON.parse(n.dataset.refill||'null');return !r||r.id!==id},r.v.id,{timeout:15000});
 const current=await read();assert.ok(current.q.flat().some(v=>v?.id===r.v.id)||current.refill?.v.id===r.v.id,'arrival did not disappear across offline reload');assert.equal(await P.getByRole('button',{name:'Звук',exact:true}).getAttribute('aria-pressed'),'true');await P.getByRole('button',{name:'Звук',exact:true}).tap();const muted=await P.evaluate(()=>motorStarts);await P.waitForTimeout(300);assert.equal(await P.evaluate(()=>motorStarts),muted);
 assert.equal(await P.evaluate(()=>visualViewport.scale),1);assert.deepEqual(errors,[]);assert.ok(requests.every(u=>u.startsWith(base)));console.log('PASS exact in-flight refill/age after offline reload, resumed arrival, sound mute; no external or page errors');
}finally{await B.close()}})().catch(e=>{console.error(e);process.exit(1)});

