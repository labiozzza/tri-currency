import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { modeKey } from '../src/game.js';

const base=process.env.TEST_URL||'http://127.0.0.1:4196/2048/';
const browser=await chromium.launch({channel:'chrome'});
try {
  for(const [width,height,side] of [[320,568,296],[390,844,366],[844,390,370],[568,320,310],[1280,900,510]]){
    const c=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const p=await c.newPage(),errors=[],foreign=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(!r.url().startsWith(base))foreign.push(r.url())});
    await p.goto(base);await p.locator('#board .tile').first().waitFor();
    const box=await p.locator('#board').boundingBox();
    assert(Math.abs((box.y+box.height/2)-height/2)<.75);
    if(width!==568)assert(Math.abs((box.x+box.width/2)-width/2)<.75);
    assert(Math.abs(box.width-side)<.75&&Math.abs(box.height-side)<.75);
    for(const el of await p.locator('.controls button,.mode-picker button').all()){
      const b=await el.boundingBox();assert(b.x>=0&&b.y>=0&&b.x+b.width<=width+.1&&b.y+b.height<=height+.1&&b.height>=44);
    }
    assert.deepEqual(await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[width,height]);
    if(width===390){
      // Emulate an asymmetric safe area without claiming physical iPhone coverage.
      await p.locator('.shell').evaluate(e=>{e.style.setProperty('--top-safe','42px');e.style.setProperty('--bottom-safe','18px');});
      const safe=await p.locator('#board').boundingBox();
      assert(Math.abs((safe.y+safe.height/2)-(height+42-18)/2)<.75);
      await p.locator('.mode-picker [data-mode=hyper]').click();
      assert.equal(await p.locator('.tile').count(),36);
      await p.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/2048/sw.js'));
      const state=()=>p.evaluate(k=>localStorage.getItem(k),modeKey('hyper'));
      const original=await state();
      const cdp=await c.newCDPSession(p);
      await cdp.send('Page.setWebLifecycleState',{state:'frozen'});
      await cdp.send('Page.setWebLifecycleState',{state:'active'});
      assert.equal(await state(),original);
      await c.setOffline(true);
      for(const k of ['ArrowLeft','ArrowUp','ArrowRight','ArrowDown']){await p.keyboard.press(k);if(await state()!==original)break}
      const moved=await state();assert.notEqual(moved,original);
      await p.reload();await p.locator('#board .tile').first().waitFor();
      assert.equal(await state(),moved);
      assert.equal(await p.locator('.mode-picker [data-mode=hyper]').getAttribute('aria-pressed'),'true');
    }
    assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);
    console.log(`${width}×${height}: ${side}px board, visible 44px controls and no overflow`);
    await c.close();
  }
  console.log('Centered board, asymmetric safe area, mobile lifecycle resume and offline saved mode OK');
} finally {await browser.close()}
