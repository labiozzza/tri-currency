import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';

const base=process.env.MAHJONG_URL||'http://127.0.0.1:42910/tri-currency/mahjong/';
const baseline=process.env.MAHJONG_BASELINE;
const output=process.env.MAHJONG_FEEDBACK_OUTPUT;
const key='animal-mahjong-save-v1';
const browser=await chromium.launch({channel:'chrome'});
if(output)await mkdir(output,{recursive:true});
async function init(p){
 await p.goto(base);await p.locator('#board .tile').first().waitFor();
 await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)
   await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
}
const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const clickTile=(p,id)=>p.locator('#board .tile[data-id="'+id+'"]').click();
async function screenshot(p,name){if(output)await p.screenshot({path:path.join(output,name+'.png')});}
try{
 if(baseline&&output){
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const p=await c.newPage();await p.goto(baseline);await p.locator('#board .tile').first().waitFor();
  for(const level of ['easy','medium','hard']){await p.locator('[data-level='+level+']').click();await screenshot(p,'before-'+level);}
  await c.close();
 }
 const desktop=await browser.newContext({viewport:{width:1280,height:820}});
 await desktop.addInitScript(()=>{
  const stats=window.__effectsProbe={contexts:0,starts:0,peak:0,winPeak:0,frames:0,keys:[],wheels:[],audioStates:[]};
  const AC=window.AudioContext,originalConnect=AudioNode.prototype.connect,originalStart=OscillatorNode.prototype.start;
  window.AudioContext=class extends AC{constructor(...args){super(...args);stats.contexts++;}};
  const taps=[];
  AudioNode.prototype.connect=function(destination,...rest){
   const result=originalConnect.call(this,destination,...rest);
   if(destination===this.context.destination&&window.__effectsProbe){
    const analyser=this.context.createAnalyser();analyser.fftSize=1024;originalConnect.call(this,analyser);
    taps.push({analyser,data:new Float32Array(1024)});
   }
   return result;
  };
  OscillatorNode.prototype.start=function(...args){stats.starts++;return originalStart.apply(this,args);};
  addEventListener('wheel',e=>stats.wheels.push({x:e.clientX,ctrl:e.ctrlKey,meta:e.metaKey,cancel:e.defaultPrevented,trusted:e.isTrusted}));
  addEventListener('keydown',e=>stats.keys.push({key:e.key,cancel:e.defaultPrevented,trusted:e.isTrusted}));
  function sample(){
    const won=!!document.querySelector('dialog.win[open]');
    stats.audioStates=taps.map(x=>x.analyser.context.state);
    for(const {analyser,data} of taps){if(analyser.context.state!=='running')continue;analyser.getFloatTimeDomainData(data);
      for(const x of data){stats.peak=Math.max(stats.peak,Math.abs(x));if(won)stats.winPeak=Math.max(stats.winPeak,Math.abs(x));}}

    stats.frames++;requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
 });
 const page=await desktop.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await init(page);assert.equal(await page.evaluate(()=>__effectsProbe.contexts),0,'audio eager before gesture');
 const [a,b]=(await read(page)).games.easy.witness[0];
 await clickTile(page,a);await page.waitForFunction(()=>__effectsProbe.peak>.015);
 const selection=await page.evaluate(()=>({...__effectsProbe}));
 await page.waitForTimeout(250);
 let last=await page.evaluate(()=>{__effectsProbe.peak=0;return __effectsProbe.starts;});
 await clickTile(page,b);
 await page.locator('.tile-ghost').first().waitFor({state:'visible'});
 assert.equal(await page.locator('.match-spark').count(),12);
 assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.match-spark,.tile-ghost')].every(n=>getComputedStyle(n).pointerEvents==='none')),true);
 await screenshot(page,'pair-disappears');
 await page.waitForFunction(()=>__effectsProbe.peak>.02);
 const match=await page.evaluate(()=>({...__effectsProbe}));assert(match.starts-last>=3);
 await page.locator('.tile-ghost').first().waitFor({state:'detached'});
 const savedEasy=(await read(page)).games.easy;
 for(const [level,count,faces] of [['medium',48,20],['hard',88,40],['easy',18,10]]){
   await page.locator('[data-level='+level+']').click();
   const data=await read(page);
   assert.equal(data.games[level].tiles.length,count);
   if(level!=='easy')assert.equal(new Set(data.games[level].tiles.map(t=>t.face)).size,faces);
   assert.match(await page.locator('#session').textContent(),level==='easy'?/продолжена/:/Новая/);
 }
 assert.deepEqual((await read(page)).games.easy,savedEasy);
 // Different free faces used to play the same feedback as selecting.
 const differing=await page.evaluate(()=>{
  const free=[...document.querySelectorAll('#board .tile.free')];
  const a=free[0],b=free.find(x=>x.dataset.face!==a.dataset.face);
  return [Number(a.dataset.id),Number(b.dataset.id)];
 });
 await page.waitForTimeout(300); await clickTile(page,differing[0]); await page.waitForTimeout(300);
 last=await page.evaluate(()=>{__effectsProbe.peak=0;return __effectsProbe.starts;});
 await clickTile(page,differing[1]);
 await page.waitForFunction(n=>__effectsProbe.starts>=n+2&&__effectsProbe.peak>.012,last);
 await page.locator('#hint').click();assert.equal(await page.locator('.tile.hint').count(),2);
 await page.locator('#sound').click();assert.equal((await read(page)).sound,false);
 await page.waitForTimeout(450);last=await page.evaluate(()=>{__effectsProbe.peak=0;return __effectsProbe.starts;});
 await page.locator('#hint').click();await page.waitForTimeout(150);
 const mute=await page.evaluate(()=>[__effectsProbe.starts,__effectsProbe.peak]);assert.equal(mute[0],last);assert(mute[1]<.002);
 await page.locator('#music').click();assert.equal((await read(page)).music,true);
 await page.waitForFunction(()=>__effectsProbe.peak>.005);await page.locator('#music').click();
 await page.reload();await page.locator('#board .tile').first().waitFor();
 assert.deepEqual((await read(page)).games.easy,savedEasy);assert.equal((await read(page)).sound,false);
 for(const k of ['Control+=','Control+-','Control+0','Meta+=','Meta+-','Meta+0','ArrowRight'])await page.keyboard.press(k);
 const keys=await page.evaluate(()=>__effectsProbe.keys);
 assert(keys.filter(x=>['=','-','0'].includes(x.key)).length===6);
 assert(keys.filter(x=>['=','-','0'].includes(x.key)).every(x=>x.cancel&&x.trusted));
 assert(keys.some(x=>x.key==='ArrowRight'&&!x.cancel&&x.trusted));
 const wheelCDP=await desktop.newCDPSession(page);
 for(const x of [5,640])for(const modifiers of [2,4])await wheelCDP.send('Input.dispatchMouseEvent',{type:'mouseWheel',x,y:400,deltaX:0,deltaY:-100,modifiers});
 await wheelCDP.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:5,y:400,deltaX:0,deltaY:-100,modifiers:0});
 const wheels=await page.evaluate(()=>__effectsProbe.wheels);
 assert.equal(wheels.filter(e=>e.ctrl||e.meta).length,4);assert(wheels.filter(e=>e.ctrl||e.meta).every(e=>e.cancel&&e.trusted),JSON.stringify(wheels));assert(wheels.some(e=>!e.ctrl&&!e.meta&&!e.cancel&&e.trusted));
 assert.equal(await page.evaluate(()=>visualViewport.scale),1);

 await page.locator('#sound').click();
 let victoryPeak=0;
 const endGame=(await read(page)).games.easy;
 for(const [i,[x,y]] of endGame.witness.entries()){
   if(i===endGame.witness.length-1){
    await clickTile(page,x);await page.waitForTimeout(250);
    last=await page.evaluate(()=>{__effectsProbe.peak=0;return __effectsProbe.starts;});
    await clickTile(page,y);
    await page.locator('dialog.win[open]').waitFor();
    await page.waitForTimeout(480);
    const win=await page.evaluate(()=>({...__effectsProbe,focused:document.hasFocus(),away:document.querySelector('#app').dataset.away}));
    assert(win.starts>=last+5&&win.winPeak>.012,JSON.stringify({last,win}));victoryPeak=win.winPeak;
   }else{await clickTile(page,x);await clickTile(page,y);}
 }
 assert.deepEqual(errors,[]);
 console.log('Actual Chrome audio waveform'+JSON.stringify({selectionPeak:selection.peak,matchPeak:match.peak,victoryPeak,mutedPeak:mute[1],keys:keys.filter(x=>['=','-','0'].includes(x.key))}));
 await desktop.close();

 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
  ...(output?{recordVideo:{dir:output,size:{width:390,height:844}}}:{})});
 const m=await mobile.newPage();await init(m);const clip=m.video();
 for(const level of ['easy','medium','hard']){
  await m.locator('[data-level='+level+']').tap();
  await m.waitForTimeout(290);
  await screenshot(m,'after-'+level);
 }
 const cdp=await mobile.newCDPSession(m);
 await cdp.send('Input.synthesizePinchGesture',{x:195,y:370,scaleFactor:1.8,relativeSpeed:800,gestureSourceType:'touch'});
 assert.equal(await m.evaluate(()=>visualViewport.scale),1);
 await m.locator('[data-level=easy]').tap();
 await mobile.setOffline(true);
 const initial=(await read(m)).games.easy;
 for(const [i,[x,y]] of initial.witness.entries()){
  await m.locator('#board [data-id="'+x+'"]').tap();await m.locator('#board [data-id="'+y+'"]').tap();
  assert.equal((await read(m)).games.easy.tiles.length,18-2*i);
  if(i===0){await screenshot(m,'mobile-pair-disappears');}
 }
 await m.locator('dialog.win[open]').waitFor();assert.equal(await m.locator('.celebration i').count(),22);
 await m.waitForTimeout(250);await screenshot(m,'win');
 await m.waitForTimeout(650);
 await m.locator('#dialog-buttons button').first().tap();assert.equal((await read(m)).level,'medium');
 assert.equal((await read(m)).games.easy.tiles.length,0);
 assert.equal((await read(m)).games.medium.tiles.length,48);
 if(output){await m.close();await clip.saveAs(path.join(output,'mahjong-feedback-review.webm'));}
 await mobile.close();
 console.log('PASS mode identity, pair FX, victory action offline, no-zoom pinch at scale 1, real audio/mute');
}finally{await browser.close();}
