const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const ORIGIN=process.env.GAME_URL||'http://127.0.0.1:4371/game-fairy-kingdom/';
const out=process.env.ARTIFACTS||'/tmp/fairy-kingdom-proof';
require('node:fs').mkdirSync(out,{recursive:true});
const old=process.env.PROTOTYPE==='1';
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const failures=[];
 async function setup(config={}){const ctx=await b.newContext(config);const p=await ctx.newPage();p.on('pageerror',e=>{failures.push(e.message);console.error(e)});ctx.on('request',r=>assert(r.url().startsWith(ORIGIN)||r.url().startsWith('blob:')));await p.goto(ORIGIN,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.fairyKingdom);if(!old)await p.locator('#campaign-open').click();if(!old)assert(Object.values(await p.evaluate(()=>window.fairyKingdom.art())).every(Boolean),'All core art loaded');return {ctx,p};}
 async function within(p,s){const b=await p.locator(s).boundingBox();const screen=await p.evaluate(()=>[innerWidth,innerHeight]);assert(b&&b.x>=-.5&&b.y>=-.5&&b.x+b.width<=screen[0]+.9&&b.y+b.height<=screen[1]+.9,JSON.stringify({s,b,screen}));return b;}
 async function choose(p,level){await p.locator('#levels button[data-level="'+level+'"]').click();const skip=p.getByRole('button',{name:'Пропустить диалог'});if(await skip.isVisible())await skip.click();await p.getByRole('button',{name:'К обороне'}).click();const replace=p.getByRole('button',{name:'Начать',exact:true});if(await replace.isVisible())await replace.click();await p.waitForFunction(i=>document.querySelector('#board').dataset.level===String(i+1),level);return p.evaluate(()=>window.fairyKingdom.layout());}
 async function choosePad(p,pad){if(await p.locator('#clear-selection').isVisible())await p.locator('#clear-selection').click();const box=await within(p,'#board');await p.mouse.click(box.x+box.width*pad.x/600,box.y+box.height*pad.y/640);await p.waitForFunction(()=>document.querySelector('#selected').textContent.toLowerCase().includes('площадка')||/\b(?:I|II|III)$/.test(document.querySelector('#selected').textContent),null,{timeout:4000}).catch(async e=>{throw new Error('Could not tap '+JSON.stringify({pad,box,stage:await p.evaluate(()=>({level:window.fairyKingdom.state()?.level,input:document.querySelector('#selected').textContent,drawn:document.querySelector('#board').dataset.level}))}));});}
 async function build(p,pad,id){await choosePad(p,pad);await p.locator('[data-tower="'+id+'"]').click();assert((await p.evaluate(()=>window.fairyKingdom.state())).towers.some(t=>t.pad===pad.id&&t.type===id),'Tower '+id+' not placed');}
 const mobile=await setup({viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 let p=mobile.p;await within(p,'#map');await within(p,'#levels');assert.equal(await p.locator('#levels button').count(),10);assert.equal(await p.locator('#levels button:not(:disabled)').count(),1);
 await p.screenshot({path:out+'/mobile-map.png'});const level=await choose(p,0);await within(p,'#board');assert(await p.locator('#command-menu').isHidden());
 const pads=level.pads.slice().sort((a,b)=>Math.hypot(a.x-level.path[1][0],a.y-level.path[1][1])-Math.hypot(b.x-level.path[1][0],b.y-level.path[1][1]));
 await build(p,pads[0],'archer');await build(p,pads[1],'archer');
 await p.locator('#speed').click();await p.locator('#wave').click();await p.waitForFunction(()=>window.fairyKingdom.state().enemies.length>0);await p.waitForFunction(()=>{const d=JSON.parse(document.querySelector('#board').dataset.sprites);return d.tower===2&&d.enemy>0;});await p.waitForFunction(()=>window.fairyKingdom.audio().running&&!!window.fairyKingdom.audio().track);
 await p.screenshot({path:out+'/mobile-battle.png'});await p.locator('#pause').click();const tick=(await p.evaluate(()=>window.fairyKingdom.state())).ticks;await p.waitForTimeout(350);assert.equal((await p.evaluate(()=>window.fairyKingdom.state())).ticks,tick);
 if(!old){await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller);await mobile.ctx.setOffline(true);await p.close();p=await mobile.ctx.newPage();await p.goto(ORIGIN);await p.waitForFunction(()=>!!window.fairyKingdom);await p.locator('#resume-home').click();assert.equal((await p.evaluate(()=>window.fairyKingdom.state())).ticks,tick);await p.locator('#pause').click();await p.waitForFunction(t=>window.fairyKingdom.state().ticks>t,tick);await p.locator('#pause').click();await p.locator('#map-toggle').click();await p.close();p=await mobile.ctx.newPage();await p.goto(ORIGIN);await p.waitForFunction(()=>!!window.fairyKingdom);await p.locator('#resume-home').click();assert((await p.evaluate(()=>window.fairyKingdom.state())).ticks>tick);await p.locator('#music').click();await p.locator('#music').click();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);
 const session=await mobile.ctx.newCDPSession(p);const v=await p.evaluate(()=>visualViewport.scale);
 await session.send('Input.synthesizePinchGesture',{x:140,y:250,scaleFactor:1.42,relativeSpeed:500,gestureSourceType:'touch'});
 assert.equal(await p.evaluate(()=>visualViewport.scale),v,'touch pinch must not zoom the game layout');}
 for(const config of [{viewport:{width:390,height:844},isMobile:true,hasTouch:true},{viewport:{width:844,height:390},isMobile:true,hasTouch:true},{viewport:{width:1280,height:800}}]){
 const probe=await setup(config);const pp=probe.p;await within(pp,'#levels');await choose(pp,0);await within(pp,'#board');assert(await pp.locator('#command-menu').isHidden());const bb=await within(pp,'#hud'.replace('#hud','.hud'));assert(bb.width>200);await pp.screenshot({path:out+'/layout-'+config.viewport.width+'.png'});await probe.ctx.close();}
 if(!old){
 const game=await setup({viewport:{width:1100,height:740}});const scenario=game.p;await scenario.evaluate(()=>{const key=window.fairyKingdom.saveKey;const state=JSON.parse(localStorage.getItem(key)||'{}');state.version=1;state.medals=Object.fromEntries(Array.from({length:49},(_,i)=>[i+1,1]));localStorage.setItem(key,JSON.stringify(state));});
 await scenario.reload();await scenario.waitForFunction(()=>!!window.fairyKingdom);await scenario.locator('#campaign-open').click();
 for(let i=0;i<5;i++){
 const chButtons=scenario.locator('#chapters button[data-chapter]');await chButtons.nth(i).click();
 assert.equal(await scenario.locator('#levels button:not(:disabled)').count(),10);
 const l=await choose(scenario,10*i+(i===4?9:0));const b=l.pads.filter(x=>!x.allowed);
 const picks=[['archer','archer'],['archerBarracks','barracks'],['monkBarracks','barracks'],['kennel','crystal'],['sun','grove']][i];
 await build(scenario,b[0],picks[0]);await build(scenario,b[1],picks[1]);
 await scenario.locator('#speed').click();await scenario.locator('#wave').click();
 await scenario.waitForFunction(()=>window.fairyKingdom.state().enemies.length>0&&JSON.parse(document.querySelector('#board').dataset.sprites).tower===2);
 if(i===1){await choosePad(scenario,b[1]);await scenario.getByRole('button',{name:/Киса/}).click();await scenario.waitForFunction(()=>window.fairyKingdom.state().kisa.life>0);await scenario.screenshot({path:out+'/kisa-in-action.png'});}
 await scenario.screenshot({path:out+'/chapter-'+i+'.png'});await scenario.locator('#map-toggle').click();await scenario.locator('#levels').waitFor();
 }
 await game.ctx.close();
 }
 assert.deepEqual(failures,[]);
 console.log('Chrome map, 2 towers, live spawner, real sound, freeze, '+(old?'':'two offline closures, ')+'responsive 320/390/844/1280; screenshot '+out);await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
