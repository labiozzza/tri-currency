const {chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');
const assert=require('node:assert/strict'), fs=require('node:fs/promises');
const url=process.env.BUS_URL||'http://127.0.0.1:42924/bus-loop/',out=process.env.EVIDENCE;
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 for(const [width,height,reduced] of [[390,844,false],[320,568,true],[844,390,false],[1280,800,false]]){
  const ctx=await b.newContext({viewport:{width,height},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   window.traces=[];window.knocks=0;
   const freq=AudioParam.prototype.setValueAtTime;
   AudioParam.prototype.setValueAtTime=function(v,...args){if(v===119)window.knocks++;return freq.call(this,v,...args)};
   function monitor(){const c=document.querySelector('canvas');if(c?.dataset.motion)window.traces.push({tick:+c.dataset.tick,positions:JSON.parse(c.dataset.motion),probe:+c.dataset.probe,impact:c.dataset.impact==='true',shake:+c.dataset.shake,yielding:+c.dataset.yielding});requestAnimationFrame(monitor)}
   requestAnimationFrame(monitor);
  });
  assert((await p.goto(url)).ok());
  await p.getByRole('button',{name:'Начать',exact:true}).click();
  await p.waitForFunction(()=>navigator.serviceWorker.controller);
  const c=p.locator('canvas'), rect=await c.boundingBox();
  const screen=(l,j)=>[rect.x+rect.width*(49+l*67)/432,rect.y+rect.height*(447+j*47)/690];
  const tap=(l,j)=>p.touchscreen.tap(...screen(l,j));
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('bus-loop-stadium-v3-run-v5')).run);
  const traces=()=>p.evaluate(()=>window.traces);
  const maybe=(tag)=>out?p.screenshot({path:out+'/'+width+'-'+tag+'.png'}):undefined;
  assert(rect.height+rect.y<=height+1);
  if(width===390&&out)await p.evaluate(()=>{
   const stream=document.querySelector('canvas').captureStream(30),r=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
   const chunks=[];r.ondataavailable=e=>chunks.push(e.data);
   window.recording=new Promise(resolve=>r.onstop=()=>{const f=new FileReader();f.onloadend=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}));});
   window.rec=r;r.start();
  });
  await p.getByRole('button',{name:'Звук',exact:true}).click();
  await maybe('start');
  const blocked=await p.locator('#keys button').evaluateAll(bs=>bs.findIndex(x=>x.ariaLabel?.includes('Путь перекрыт')));
  assert(blocked>=0);
  await tap(Math.floor(blocked/5),blocked%5);
  const probe=await saved().then(g=>g.probes?.[0]);assert(probe,'tap actually created static probe');
  const [[x,y],[tx,ty]]=probe.route.points;
  await p.waitForFunction(()=>window.traces.some(q=>q.impact));
  await maybe('impact');
  await p.waitForFunction(()=>+document.querySelector('canvas').dataset.probe===0);
  await maybe('returned');
  const staticRows=(await traces()).filter(r=>r.probe===1);
  const distances=staticRows.map(r=>r.positions.find(v=>v.id===probe.id)).filter(Boolean).map(v=>Math.hypot(v.x-x,v.y-y));
  assert(distances.length>10&&Math.max(...distances)>5&&distances.at(-1)<1);
  assert(Math.abs(Math.max(...distances)-Math.hypot(tx-x,ty-y))<1);
  assert.equal(await p.evaluate(()=>knocks),1,'impact sound scheduled once');
  assert.equal((await traces()).some(q=>Math.abs(q.shake)>.1),!reduced);
  await p.getByRole('button',{name:'Звук',exact:true}).click();
  await tap(Math.floor(blocked/5),blocked%5);
  await p.waitForFunction(()=>window.traces.filter(x=>x.impact).length>9);
  await p.waitForFunction(()=>+document.querySelector('canvas').dataset.probe===0);
  assert.equal(await p.evaluate(()=>knocks),1,'mute suppresses impact sound');
  for(const [i,j] of [[0,0],[4,0],[5,0],[5,2]])await tap(i,j);
  const moving=await saved();const vehicle=moving.bays.find(x=>x?.route?.hold);
  assert(vehicle,'real tap sequence needs a yield fixture '+JSON.stringify(moving.bays));
  assert.equal(moving.bays.filter(Boolean).length+(moving.pending||[]).length,4);
  await p.waitForFunction(()=>window.traces.some(q=>q.yielding>0));
  await maybe('yield');
  const control=await ctx.newCDPSession(p);
  await control.send('Page.setWebLifecycleState',{state:'frozen'});await new Promise(r=>setTimeout(r,420));
  await control.send('Page.setWebLifecycleState',{state:'active'});
  await p.waitForFunction(()=>window.traces.some((q,i,a)=>i>0&&a[i-1].yielding>0&&q.yielding===0));
  await maybe('continue');
  await p.waitForFunction(()=>+document.querySelector('canvas').dataset.moving===0);
  const rows=(await traces()).filter(q=>q.positions.some(v=>v.id===vehicle.id));
  const stop=rows.filter(q=>q.yielding>0).map(q=>q.positions.find(v=>v.id===vehicle.id));
  assert(stop.length>=3&&stop.every(q=>q.x===stop[0].x&&q.y===stop[0].y),'one fixed real stop');
  const before=rows[0].positions.find(v=>v.id===vehicle.id),after=rows.at(-1).positions.find(v=>v.id===vehicle.id);
  assert(Math.hypot(before.x-stop[0].x,before.y-stop[0].y)>10&&Math.hypot(after.x-stop[0].x,after.y-stop[0].y)>10);
  await maybe('parked');
  if(width===390&&out){const video=await p.evaluate(async()=>{rec.stop();return recording});await fs.writeFile(out+'/bus-actual-browser-traffic.webm',Buffer.from(video,'base64'));}
  await ctx.setOffline(true);
  await p.getByRole('button',{name:'Пауза',exact:true}).click();
  const holdSave=await saved();await p.reload();
  await p.waitForFunction(()=>+document.querySelector('canvas').dataset.tick>0);
  assert.deepEqual((await saved()).q,holdSave.q);
  assert.equal(await p.getByRole('button',{name:'Звук',exact:true}).getAttribute('aria-pressed'),'false');
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,{reduced,staticTicks:staticRows.length,maxDelta:Math.max(...distances),heldFrames:stop.length,vehicle:vehicle.id,hold:vehicle.route.hold,touchSlot:blocked});
  await ctx.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
