const {chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright'),assert=require('node:assert/strict');
const url=process.env.SAND_URL||'http://127.0.0.1:4195/tri-currency/sand-flow/';
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 for(const [width,height] of [[320,568],[390,844],[844,390]]){
  const ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await ctx.newPage(),errors=[],external=[];
  p.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url())});p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.__starts=0;const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.__starts++;return start.apply(this,args)}});
  await p.goto(url);await p.getByRole('button',{name:'Играть',exact:true}).tap();await p.locator('#sound').tap();
  await p.locator('#buttons button').first().tap();
  await p.waitForFunction(()=>+document.querySelector('canvas').dataset.falling>15);
  const cdp=await ctx.newCDPSession(p), pbox=await p.locator('#stage').boundingBox();
  const x=Math.round(pbox.x+pbox.width/2),y=Math.round(pbox.y+pbox.height/2);
  const perf=await p.evaluate(()=>new Promise(resolve=>{const samples=[];let last=0;function f(t){if(last)samples.push(t-last);last=t;if(samples.length<104)requestAnimationFrame(f);else resolve(samples.sort((a,b)=>a-b))}requestAnimationFrame(f)}));
  assert(perf[52]<22&&perf[98]<40,'frame pacing '+perf[52]+','+perf[98]);
  assert(await p.evaluate(()=>window.__starts)>0,'audio after explicit enabling');
  const touch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x-d,y,id:1},{x:x+d,y,id:2}]});
  await touch('touchStart',11);
  for(let i=1;i<=8;i++)await touch('touchMove',11+i*6);
  await touch('touchEnd',0);
  await cdp.send('Input.synthesizePinchGesture',{x,y,scaleFactor:1.8,relativeSpeed:600,gestureSourceType:'touch'});
  assert.deepEqual(await p.evaluate(()=>[visualViewport.scale,scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[1,0,0,width,height]);
  assert.equal(await p.evaluate(()=>document.dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,deltaY:-120,cancelable:true}))),false);
  assert.equal(await p.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,key:'+',cancelable:true,bubbles:true}))),false);
  await p.locator('#sound').tap();const sounds=await p.evaluate(()=>window.__starts);await p.waitForTimeout(220);assert.equal(await p.evaluate(()=>window.__starts),sounds);
  await p.getByRole('button',{name:'Уровни'}).tap();await p.getByRole('button',{name:'Своя картина'}).tap();await p.locator('#photo-file').setInputFiles(require('node:path').join(__dirname,'fixtures','local-photo.png'));
  await p.locator('#photo-preview').waitFor();await p.locator('#photo-colors').press('ArrowRight');assert.equal(await p.locator('#photo-colors').inputValue(),'6');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(`${width}×${height}: normal-speed Chrome frame median ${perf[52].toFixed(1)} ms, p95 ${perf[98].toFixed(1)} ms; trusted pinch scale 1; mute/controls/chooser work`);
  await ctx.close()
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
