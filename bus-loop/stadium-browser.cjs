const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');
const base=process.env.BUS_URL||'http://127.0.0.1:4193/tri-currency/bus-loop/';
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  for(const [label,width,height] of [['phone',390,844],['compact',360,640],['landscape',844,390],['desktop',1270,860]]){
   const c=await b.newContext({viewport:{width,height},hasTouch:label!=='desktop'}),p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));
   await p.addInitScript(()=>{window.motorStarts=0;const o=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.motorStarts++;return o.apply(this,a)}});
   await p.goto(base);await p.getByRole('button',{name:'Начать',exact:true}).click();
   const surf=await p.locator('canvas').boundingBox();
   assert(surf.y>=0&&surf.height+surf.y<=height+.25);
   const bounds=await p.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,links:document.querySelectorAll('a').length,cat:document.querySelector('#bus-cat').dataset.y}));
   assert.equal(bounds.links,0);assert(bounds.h<=height+1&&bounds.w<=width+1);assert.equal(+bounds.cat,386);
   await p.waitForFunction(()=>document.querySelector('#bus-cat img').naturalWidth>0);
   const catImage=await p.locator('#bus-cat img').boundingBox();
   assert(catImage.y>surf.y+surf.height*.45&&catImage.y<surf.y+surf.height*.59,'cat must be visible and stand on a physical rail');
   await p.getByRole('button',{name:'Звук',exact:true}).click();
   const tap=async(l,j)=>{const x=surf.x+surf.width*(34+l*73)/432,y=surf.y+surf.height*(443+j*49)/690;
     if(label==='desktop')await p.mouse.click(x,y);else await p.touchscreen.tap(x,y)};
   await tap(0,1);await p.getByText('Выезд только из верхнего ряда').waitFor();
   await tap(0,0);await p.waitForTimeout(500);
   if(label==='phone')await p.screenshot({path:'/tmp/bus-stadium-phone-drive.png'});
   await p.waitForFunction(()=>Number(document.querySelector('#score').textContent)>0,null,{timeout:21000});
   assert(Number(await p.locator('#best').textContent())>0);assert(await p.evaluate(()=>motorStarts)>0,'audio gestures unlocked motor');
   if(label==='phone')await p.screenshot({path:'/tmp/bus-stadium-phone-board.png'});
   await p.getByRole('button',{name:'Пауза',exact:true}).click();await p.getByRole('heading',{name:'Пауза'}).waitFor();
   const score=await p.locator('#score').textContent(),sound=await p.evaluate(()=>motorStarts);
   await p.waitForTimeout(280);assert.equal(score,await p.locator('#score').textContent());assert.equal(sound,await p.evaluate(()=>motorStarts));
   await p.getByRole('button',{name:'Продолжить',exact:true}).click();
   await p.getByRole('button',{name:'Звук',exact:true}).click();await tap(1,0);await p.waitForTimeout(190);assert.equal(sound,await p.evaluate(()=>motorStarts));
   await p.screenshot({path:'/tmp/bus-stadium-'+label+'.png'});
   await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
   await c.setOffline(true);await p.reload();await p.locator('canvas').waitFor();assert(Number(await p.locator('#best').textContent())>0);
   await p.waitForFunction(()=>document.querySelector('#bus-cat img').naturalWidth>0);
   assert.deepEqual(errors,[]);console.log(label,'one screen, match+score, audio/mute, pause, offline/persist PASS');await c.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
