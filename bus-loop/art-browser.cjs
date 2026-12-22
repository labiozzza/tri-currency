const assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_REQUIRE||'playwright');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:1250,height:820}});
await p.addInitScript(()=>{window.ac={ops:0,osc:0,starts:0,stops:0,resumes:0};
for(const [proto,method,field] of [[AudioContext.prototype,'createOscillator','osc'],[AudioContext.prototype,'createBufferSource','ops'],[AudioScheduledSourceNode.prototype,'start','starts'],[AudioScheduledSourceNode.prototype,'stop','stops'],[AudioContext.prototype,'resume','resumes']]){
 const original=proto[method];proto[method]=function(...args){window.ac[field]++;return original.apply(this,args)}
}});
await p.goto(process.env.BUS_URL||'http://127.0.0.1:4192/tri-currency/bus-loop/');await p.getByRole('button',{name:'Закрыть',exact:true}).click();
await p.screenshot({path:'/tmp/bus-v2-00-idle.png'});
assert.equal(await p.locator('.garage-bus').count(),4);
assert.match(await p.locator('#route').innerText(),/0 \/ 80/);
await p.locator('[data-bus]:not(.blocked):not([disabled])').first().click();
await p.waitForTimeout(750);assert.equal(await p.evaluate(()=>ac.starts),0);
await p.getByRole('button',{name:'Заново'}).click();
await p.getByRole('button',{name:'Настройки'}).click();
await p.getByLabel('Звук',{exact:true}).check();await p.getByRole('button',{name:'Закрыть',exact:true}).click();
await p.locator('[data-bus]:not(.blocked):not([disabled])').first().click();
for(const [i,n] of ['launch','board-early','board-crowd','board-late','arrival'].entries()){
 await p.waitForTimeout(i===0?190:i===1?280:i===4?680:300);
 await p.screenshot({path:'/tmp/bus-v2-0'+(i+1)+'-'+n+'.png'});
}
const sound=await p.evaluate(()=>ac);
assert(sound.osc>4&&sound.ops>=2&&sound.stops>2&&sound.starts>5);
await p.getByRole('button',{name:'Пауза'}).click();await p.waitForTimeout(200);
const before=await p.evaluate(()=>ac.starts);await p.waitForTimeout(360);assert.equal(await p.evaluate(()=>ac.starts),before);
await p.getByRole('button',{name:'Настройки'}).click();await p.getByLabel('Звук',{exact:true}).uncheck();await p.getByRole('button',{name:'Закрыть',exact:true}).click();
await p.getByRole('button',{name:'Заново'}).click();
await p.locator('[data-bus]:not(.blocked):not([disabled])').first().click();await p.waitForTimeout(550);assert.equal(await p.evaluate(()=>ac.starts),before);
console.log('Art, 80 passengers, sprite markup, sound enabled/muted, paused:',sound);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
