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
   const tap=async(l,j)=>{const x=surf.x+surf.width*(49+l*67)/432,y=surf.y+surf.height*(447+j*47)/690;
     if(label==='desktop')await p.mouse.click(x,y);else await p.touchscreen.tap(x,y)};
   assert(!/пеший круг|очередь транспорта|парковка стадиона/.test((await p.locator('body').innerText()).toLowerCase()));
   const cells=await p.locator('#keys button').evaluateAll(xs=>xs.map(x=>x.getAttribute('aria-label')));
   const bad=cells.findIndex(x=>x?.includes('Путь перекрыт'));assert(bad>=0);
   await tap(Math.floor(bad/5),bad%5);await p.getByText('Путь по стрелке перекрыт').waitFor();
   const good=cells.findIndex(x=>x?.includes('Свободный выезд')&&/[←→]/.test(x));assert(good>=0);
   await tap(Math.floor(good/5),good%5);await p.getByText('Транспорт едет на малую парковку').waitFor();
   if(label==='phone')for(const i of [0,1,2,3]){await p.waitForTimeout(210);await p.screenshot({path:'/tmp/bus-v4-route-'+i+'.png'})}
   else await p.waitForTimeout(500);
   await p.waitForFunction(()=>Number(document.querySelector('#score').textContent)>0,null,{timeout:21000});
   assert(Number(await p.locator('#best').textContent())>0);assert(await p.evaluate(()=>motorStarts)>0,'audio gestures unlocked motor');
   if(label==='phone'){
     await p.screenshot({path:'/tmp/bus-stadium-phone-board.png'});
     await p.waitForFunction(()=>document.querySelector('canvas').dataset.traffic==='reverse',null,{timeout:20000});
     await p.waitForTimeout(220);await p.screenshot({path:'/tmp/bus-v4-route-4-backing.png'});
     await p.waitForTimeout(360);await p.screenshot({path:'/tmp/bus-v4-route-5-exit.png'});
     await p.getByText('Полный салон уехал').waitFor();
   }
   await p.getByRole('button',{name:'Пауза',exact:true}).click();await p.getByRole('heading',{name:'Пауза'}).waitFor();
   const score=await p.locator('#score').textContent(),sound=await p.evaluate(()=>motorStarts);
   await p.waitForTimeout(280);assert.equal(score,await p.locator('#score').textContent());assert.equal(sound,await p.evaluate(()=>motorStarts));
   await p.getByRole('button',{name:'Продолжить',exact:true}).click();
   await p.getByRole('button',{name:'Звук',exact:true}).click();
   const muted=await p.evaluate(()=>motorStarts); // Resume can legitimately play audio before mute.
   await tap(Math.floor(good/5),good%5);await p.waitForTimeout(190);assert.equal(muted,await p.evaluate(()=>motorStarts));
   await p.screenshot({path:'/tmp/bus-stadium-'+label+'.png'});
   await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
   await c.setOffline(true);await p.reload();await p.locator('canvas').waitFor();assert(Number(await p.locator('#best').textContent())>0);
   await p.waitForFunction(()=>document.querySelector('#bus-cat img').naturalWidth>0);
   assert.deepEqual(errors,[]);console.log(label,'one screen, match+score, audio/mute, pause, offline/persist PASS');await c.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
