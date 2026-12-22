import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { MODES, MODE_KEY, modeKey, newGame, moveGame } from '../src/game.js';

const base = process.env.TEST_URL || 'http://127.0.0.1:42876/2048/';
const evidence = process.env.EVIDENCE_DIR || path.resolve('test-results');
await mkdir(evidence, { recursive:true });
const browser = await chromium.launch({ channel:'chrome', headless:true });
const errors = [];
async function start(viewport, touch=false, seeds={}, randomValues=[]) {
  const c=await browser.newContext({viewport,isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  await c.addInitScript(({seeds,randomValues})=>{
    for(const [key,game] of Object.entries(seeds)) if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(game));
    let index=0; Math.random=()=>randomValues[index++] ?? 0;
  },{seeds,randomValues});
  const p=await c.newPage();
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto(base+'?debug');await p.waitForFunction(()=>window.__catDebug);
  return {c,p};
}
async function state(p,mode) {return p.evaluate(key=>JSON.parse(localStorage.getItem(key)),modeKey(mode))}
async function select(p,mode) {
  await p.locator('.mode-picker button[data-mode="'+mode+'"]').click();
  assert.equal(await p.locator('#goal').textContent(),String(MODES[mode].goal));
  assert.equal(await p.locator('.mode-picker button[data-mode="'+mode+'"]').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('.tile').count(),MODES[mode].size**2);
}
async function layout(p,mode) {
  const m=await p.evaluate(()=>{
    const rect=e=>e.getBoundingClientRect().toJSON();
    const b=document.querySelector('#board'), shell=document.querySelector('#game-shell'), sc=document.scrollingElement;
    return {v:[innerWidth,innerHeight],scale:visualViewport.scale,scroll:[sc.scrollWidth,sc.scrollHeight,scrollX,scrollY],board:rect(b),shell:rect(shell),
      controls:[...document.querySelectorAll('.hud,.scores,.stat,.controls,.tools,.mode-picker,.mode-picker button,button:not(dialog button),.tile')].map(e=>({r:rect(e),tag:e.tagName,text:e.textContent.trim()})),tiles:b.querySelectorAll('.tile').length};
  });
  assert.equal(m.scale,1);assert.equal(m.tiles,MODES[mode].size**2);
  const [w,h]=m.v;
  assert.ok(Math.abs(m.board.width-m.board.height)<1 && m.board.width>175);
  assert.ok(m.scroll[0]<=w+1&&m.scroll[1]<=h+1&&m.scroll[2]===0&&m.scroll[3]===0);
  for(const {r,tag,text} of m.controls) {
    assert.ok(r.left>=-1&&r.top>=-1&&r.right<=w+1&&r.bottom<=h+1,JSON.stringify({mode,v:m.v,tag,text,r}));
    if(tag==='BUTTON') assert.ok(r.height>=43,JSON.stringify({mode,v:m.v,text,r}));
  }
  return Math.round(m.board.width);
}
async function swipe(p,direction) {
  const b=await p.locator('#board').boundingBox(), cdp=await p.context().newCDPSession(p);
  const x=b.x+b.width*.5,y=b.y+b.height*.5, dx=direction==='left'?-b.width*.26:direction==='right'?b.width*.26:0, dy=direction==='down'?b.height*.26:direction==='up'?-b.height*.26:0;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=4;i++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/4,y:y+dy*i/4}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
}
try {
  for(const [w,h,touch] of [[320,568,true],[390,844,true],[568,320,true],[1280,800,false],[375,500,true],[800,360,true]]) {
    const {c,p}=await start({width:w,height:h},touch);
    for(const mode of Object.keys(MODES)) {
      await select(p,mode);
      const width=await layout(p,mode);
      await p.screenshot({path:path.join(evidence,`modes-${mode}-${w}x${h}.png`),style:'.perch-debug { display:none !important }'});
      console.log(mode,w,h,'board',width);
    }
    await c.close();
  }
  const spawnCheck=await start({width:390,height:844},true,{},[0,.05,.99,.95,0,.95]);
  const first=await state(spawnCheck.p,'classic');
  assert.deepEqual(first.board.filter(Boolean).sort(),[2,4],'initial board spawns both values');
  await swipe(spawnCheck.p,'left');
  assert.equal((await state(spawnCheck.p,'classic')).board.filter(v=>v===4).length,2,'later spawn can be a 4');
  await spawnCheck.c.close();
  const classic={version:1,board:[2,2,4,...Array(13).fill(0)],score:4,best:25,won:false,continuing:false,over:false};
  const superGame={...newGame(55,()=>0,'super'),board:[4,4,...Array(23).fill(0)]};
  const hyperGame={...newGame(80,()=>0,'hyper'),board:[2,2,...Array(34).fill(0)],turns:4};
  const seeds={ [modeKey('classic')]:classic,[modeKey('super')]:superGame,[modeKey('hyper')]:hyperGame };
  const {c,p}=await start({width:390,height:844},true,seeds);
  let savedClassic=await state(p,'classic');assert.equal(savedClassic.version,2);
  assert.equal(savedClassic.score,4);assert.deepEqual(savedClassic.board,classic.board);
  await swipe(p,'left');savedClassic=await state(p,'classic');assert.equal(savedClassic.score,8);
  await select(p,'super');await swipe(p,'left');const savedSuper=await state(p,'super');assert.equal(savedSuper.score,8);assert.equal(savedSuper.best,55);
  await select(p,'hyper');await swipe(p,'left');let savedHyper=await state(p,'hyper');
  assert.equal(savedHyper.turns,5);assert.equal(savedHyper.frozen.filter(Boolean).length,1);assert.equal(Math.max(...savedHyper.frozen),3);
  const frozen=await p.locator('.tile.frozen').count();assert.equal(frozen,1);assert.equal(await p.locator('.ice-badge').textContent(),'❄ 3');
  await p.waitForTimeout(400);
  await p.screenshot({path:path.join(evidence,'hyper-live-ice-390x844.png'),style:'.perch-debug { display:none !important }'});
  await select(p,'classic');assert.deepEqual(await state(p,'classic'),savedClassic);
  await select(p,'super');assert.deepEqual(await state(p,'super'),savedSuper);
  await select(p,'hyper');assert.deepEqual(await state(p,'hyper'),savedHyper);
  // Reload with active worker while offline: both mode choice and frozen countdown persist.
  await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))});
  await c.setOffline(true);await p.reload();await p.waitForSelector('.tile.frozen');
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),MODE_KEY),'hyper');
  assert.deepEqual(await state(p,'hyper'),savedHyper);
  assert.equal(await p.locator('.ice-badge').textContent(),'❄ 3');
  await select(p,'classic');assert.deepEqual(await state(p,'classic'),savedClassic);
  await select(p,'hyper');assert.deepEqual(await state(p,'hyper'),savedHyper);
  let successful=0;
  for(const d of ['down','right','up','left','down','right','up','left']) {
    const result=moveGame(savedHyper,d,()=>0);savedHyper=result.game;
    if(result.changed&&!result.waited)successful++;
    await swipe(p,d);
    assert.deepEqual(await state(p,'hyper'),savedHyper);
    if(successful===3)assert.equal(savedHyper.frozen.filter(Boolean).length,0,'ice thawed after three successful moves');
  }
  await p.waitForTimeout(400);assert.equal(await p.locator('.motion-layer').count(),0);
  // New dimensions must remeasure the existing cat's actual perch coordinates.
  for(const mode of ['classic','super','hyper']) {
    await select(p,mode);
    const sample=await p.evaluate(async()=>{
      let count=0,maxError=0;const start=performance.now();
      await new Promise(resolve=>{function frame(){
        const cat=document.querySelector('#cat'),img=cat.querySelector('img'),s=window.__catDebug.snapshot();
        if(!cat.hidden&&s.phase!=='jump') {
          const el=[...document.querySelectorAll('[data-perch]')].find(e=>e.dataset.perch===s.surface);
          if(el){const r=img.getBoundingClientRect(),edge=el.getBoundingClientRect();
            const f=img.getAttribute('src')?.match(/play-([0-3])/),bottom=f?[291,292,292,292][+f[1]]:290;
            maxError=Math.max(maxError,Math.abs(r.top+r.height*bottom/300-edge.top-1));count++}
        }
        if(performance.now()-start>=800)resolve();else requestAnimationFrame(frame)
      }requestAnimationFrame(frame)});
      return {count,maxError};
    });
    assert.ok(sample.count>0 && sample.maxError<1.2,JSON.stringify({mode,sample}));
    console.log('cat perches',mode,sample);
  }
  assert.ok((await p.evaluate(async()=>caches.keys())).every(k=>k.startsWith('moneyflip-2048-')));
  await layout(p,'hyper');await c.close();
  assert.deepEqual(errors,[]);
  console.log('PASS Chrome 18 mode+viewport combinations; migration, separate records, switching, freeze, offline reload, rapid real swipes');
} finally { await browser.close() }
