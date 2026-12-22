import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { moveGame } from '../src/game.js';

const base = process.env.TEST_URL || 'http://127.0.0.1:42866/2048/';
const evidence = process.env.EVIDENCE_DIR || path.resolve('test-results');
await mkdir(evidence, { recursive:true });
const browser = await chromium.launch({ channel:'chrome', headless:true });
const errors = [];
const key = 'moneyflip-2048-game-v1';
const seed = board => ({ version:1, board, score:0, best:0, won:false, continuing:false, over:false });
async function context(viewport, { touch=false, game, reducedMotion='no-preference' } = {}) {
  const c = await browser.newContext({ viewport, isMobile:touch, hasTouch:touch, deviceScaleFactor:1, reducedMotion });
  await c.addInitScript(({ key, game }) => {
    if (game && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(game));
    if (game) Math.random = () => 0;
    window.__audioEvents = []; window.__audioContexts = [];
    const Native = window.AudioContext;
    if (Native) window.AudioContext = class extends Native {
      constructor(...args) { super(...args); window.__audioContexts.push(this); }
      createOscillator() {
        const osc = super.createOscillator(), set = osc.frequency.setValueAtTime.bind(osc.frequency), start = osc.start.bind(osc);
        let hz;
        osc.frequency.setValueAtTime = (v,t) => { hz=v; return set(v,t); };
        osc.start = (...args) => { window.__audioEvents.push({ hz, state:this.state }); return start(...args); };
        return osc;
      }
    };
  }, { key, game });
  const p = await c.newPage();
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  await p.goto(base + '?debug');
  await p.waitForFunction(() => !!window.__catDebug);
  return { c, p };
}
const state = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
async function layout(p) {
  const m = await p.evaluate(() => {
    const shell=document.querySelector('#game-shell').getBoundingClientRect();
    const board=document.querySelector('#board').getBoundingClientRect();
    const boxes=[...document.querySelectorAll('.hud,.scores,.stat,.controls,.tools,button:not(dialog button),.tile')].map(e=>{
      const r=e.getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom];
    });
    const sc=document.scrollingElement;
    return { width:innerWidth,height:innerHeight, scroll:[sc.scrollWidth,sc.scrollHeight,scrollX,scrollY],
      shell:[shell.left,shell.top,shell.right,shell.bottom], board:[board.width,board.height], boxes,
      scale:visualViewport?.scale || 1, tiles:document.querySelectorAll('.tile').length };
  });
  assert.equal(m.tiles,16); assert.equal(m.scale,1);
  assert.ok(Math.abs(m.board[0]-m.board[1])<1,JSON.stringify(m.board));
  assert.ok(m.board[0]>=180 && m.board[0]<=511,JSON.stringify(m.board));
  assert.ok(m.scroll[0]<=m.width+1 && m.scroll[1]<=m.height+1 && m.scroll[2]===0 && m.scroll[3]===0,JSON.stringify(m.scroll));
  for (const [l,t,r,b] of [...m.boxes,m.shell]) assert.ok(l>=-1&&t>=-1&&r<=m.width+1&&b<=m.height+1,JSON.stringify({m:[m.width,m.height],box:[l,t,r,b]}));
  return m;
}
async function contacts(p, ms) {
  return p.evaluate(async duration => {
    let contacts=0,jumps=0,maxError=0; const modes=new Set(), start=performance.now();
    await new Promise(resolve=>{function frame(){
      const s=window.__catDebug.snapshot(), cat=document.querySelector('#cat'), img=cat.querySelector('img');
      if (!cat.hidden && !cat.classList.contains('is-paused')) {
        modes.add(s.mode);
        if(s.phase==='jump')jumps++;
        else {
          const el=[...document.querySelectorAll('[data-perch]')].find(e=>e.dataset.perch===s.surface);
          if(el){
            const r=img.getBoundingClientRect(), edge=el.getBoundingClientRect();
            const f=img.getAttribute('src')?.match(/play-([0-3])/), bottom=f?[291,292,292,292][+f[1]]:290;
            maxError=Math.max(maxError,Math.abs(r.top+r.height*bottom/300-edge.top-1)); contacts++;
          }
        }
      }
      if(performance.now()-start>=duration)resolve();else requestAnimationFrame(frame);
    }requestAnimationFrame(frame)});
    return { contacts,jumps,maxError,modes:[...modes] };
  },ms);
}
async function swipe(p, direction) {
  const b=await p.locator('#board').boundingBox(), cdp=await p.context().newCDPSession(p);
  const x=b.x+b.width*.5,y=b.y+b.height*.5, dx=direction==='left'?-b.width*.3:0, dy=direction==='down'?b.height*.3:0;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=6;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/6,y:y+dy*i/6}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
}
try {
  for(const [width,height,touch] of [[320,568,true],[390,844,true],[568,320,true],[800,360,true],[1280,800,false],[1920,1080,false],[375,500,true]]) {
    const {c,p}=await context({width,height},{touch});
    const m=await layout(p);
    await p.screenshot({path:path.join(evidence,'screen-'+width+'x'+height+'.png'),style:'.perch-debug { display:none !important }'});
    await p.evaluate(()=>{window.scrollTo(0,500);document.querySelector('#game-shell').scrollTop=500});
    if(touch) {
      const cdp=await c.newCDPSession(p), box=await p.locator('#board').boundingBox();
      const x=box.x+box.width*.5,y=box.y+box.height*.5;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-15,y},{x:x+15,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-35,y},{x:x+35,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
    }
    await layout(p); await c.close(); console.log('viewport',width,height,'board',m.board[0]);
  }
  const initial=seed([2,2,4,0,0,0,0,0,0,0,0,0,0,0,0,0]);
  const {c,p}=await context({width:390,height:844},{touch:true,game:initial});
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');
  assert.equal(await p.evaluate(()=>window.__audioContexts.length),0);
  await p.locator('#sound').click();
  await p.waitForFunction(()=>window.__audioContexts.some(c=>c.state==='running'));
  await p.locator('#theme').click(); await p.locator('#theme').click();
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
  await swipe(p,'left');
  assert.equal((await state(p)).score,4);
  assert.ok(await p.locator('.tile-ghost').count()>0,'moving tiles should be visible');
  await p.waitForFunction(()=>window.__audioEvents.some(e=>e.hz===440)&&window.__audioEvents.some(e=>e.hz===580));
  const dirs=['right','down','left','up','left','down','right','up'];
  let expected=await state(p);
  for(const d of dirs) expected=moveGame(expected,d,()=>0).game;
  for(const d of dirs) await p.keyboard.press({left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'}[d]);
  assert.deepEqual(await state(p),expected,'rapid moves remain deterministic');
  await p.locator('#help').click();
  assert.equal(await p.locator('#rules').evaluate(e=>e.open),true);
  assert.equal(await p.locator('#cat').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  const count=await p.evaluate(()=>window.__audioEvents.length);
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(()=>window.__audioEvents.length),count);
  await p.locator('#close-rules').click();
  await p.locator('#sound').click();
  const muted=await p.evaluate(()=>window.__audioEvents.length);
  await p.keyboard.press('ArrowDown');await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>window.__audioEvents.length),muted);
  await p.locator('#sound').click();
  const saved=await state(p);
  await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)
    await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
  await c.setOffline(true);await p.reload();
  assert.deepEqual(await state(p),saved);
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true');
  assert.equal(await p.evaluate(()=>window.__audioContexts.length),0,'no autoplay on reload');
  await p.keyboard.press('ArrowLeft');
  const cache=await p.evaluate(async()=>({keys:await caches.keys(),scope:(await navigator.serviceWorker.ready).scope}));
  assert.equal(cache.scope,base);assert.ok(cache.keys.every(k=>k.startsWith('moneyflip-2048-')));
  await c.close();

  const cat=await context({width:1280,height:800});
  const observed=await contacts(cat.p,16000);
  assert.ok(observed.contacts>0&&observed.jumps>0&&observed.maxError<1.2,JSON.stringify(observed));
  assert.ok(observed.modes.includes('walk')&&observed.modes.includes('sleep'),JSON.stringify(observed));
  for(const mode of ['idle','walk','jump']) {
    await cat.p.waitForFunction(m=>document.querySelector('#cat').dataset.mode===m,mode,{timeout:25000});
    await cat.p.setViewportSize(mode==='idle'?{width:390,height:844}:mode==='walk'?{width:568,height:320}:{width:800,height:600});
    await cat.p.waitForTimeout(150);await layout(cat.p);
    const check=await contacts(cat.p,500);assert.ok(check.contacts+check.jumps>0&&check.maxError<1.2,JSON.stringify(check));
  }
  await cat.c.close();console.log('cat',observed);
  const reduced=await context({width:390,height:844},{reducedMotion:'reduce',game:initial});
  await reduced.p.keyboard.press('ArrowLeft');
  assert.equal(await reduced.p.locator('.tile-ghost').count(),0);
  const rc=await contacts(reduced.p,900);assert.equal(rc.jumps,0);assert.ok(rc.maxError<1.2);
  await reduced.c.close();

  for(const [board,hz,title] of [
    [[1024,1024,0,0,...Array(12).fill(0)],523,'Победа!'],
    [[2,4,2,4,4,2,0,4,2,4,2,4,4,2,4,2],247,'Игра окончена']
  ]) {
    const {c,p}=await context({width:390,height:844},{game:seed(board)});
    await p.locator('#sound').click();await p.waitForFunction(()=>window.__audioContexts.some(c=>c.state==='running'));
    await p.keyboard.press('ArrowLeft');
    await p.waitForFunction(f=>window.__audioEvents.some(e=>e.hz===f),hz);
    await p.locator('#result').waitFor();assert.equal(await p.locator('#result-title').textContent(),title);
    if(hz===523){await p.locator('#continue').click();assert.equal((await state(p)).continuing,true);}
    else {await p.locator('#result-restart').click();assert.equal((await state(p)).over,false);}
    await c.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS Chrome: viewport, gestures, animations, audio, state, offline, cat and reduced motion');
} finally { await browser.close(); }
