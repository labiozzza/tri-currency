const DEFAULT_URL='http://127.0.0.1:42984/2048/';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const base = process.env.TEST_URL || DEFAULT_URL;
const sleep = (p, ms = 180) => p.waitForTimeout(ms);
const metrics = (p) => p.evaluate(() => ({
  scale: visualViewport.scale, width: document.documentElement.scrollWidth,
  height: document.documentElement.scrollHeight, x: scrollX, y: scrollY, dpr: devicePixelRatio
}));
async function pinch(page, cdp, x, y, gap = 24) {
  const points = (d) => [{ x: x - d, y, id: 1 }, { x: x + d, y, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(gap) });
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(gap * (1 + i / 8)) });
    await sleep(page, 25);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(page);
}
async function swipe(page, cdp, x, y, dx, dy) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  for (let i = 1; i <= 7; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 7, y: y + dy * i / 7, id: 1 }] });
    await sleep(page, 25);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(page);
}
async function synth(page, cdp, x, y) {
  await cdp.send('Input.synthesizePinchGesture', { x, y, scaleFactor: 1.65, relativeSpeed: 700, gestureSourceType: 'touch' });
  await sleep(page);
}
async function eventProbe(ctx) {
  await ctx.addInitScript(() => {
    window.__zoomTestEvents = [];
    for (const type of ['wheel', 'keydown']) window.addEventListener(type, e => {
      setTimeout(() => window.__zoomTestEvents.push({
        type, key: e.key, ctrl: e.ctrlKey, meta: e.metaKey, canceled: e.defaultPrevented, trusted: e.isTrusted
      }), 0);
    }, { capture: true, passive: false });
  });
}
const collect = p => p.evaluate(() => window.__zoomTestEvents.slice());
const boxCenter = b => [b.x + b.width / 2, b.y + b.height / 2];
function fit(before, after) { assert.deepEqual(after, before); assert.equal(after.scale, 1); }
async function control() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><div style="height:800px">Pinch allowed</div>');
  await synth(p, await ctx.newCDPSession(p), 195, 422);
  assert.ok((await metrics(p)).scale > 1.5, 'positive native pinch control must magnify');
  await ctx.close();
}
async function desktopKeys(p) {
  const before = await metrics(p);
  for (const modifier of ['Control', 'Meta']) {
    for (const key of ['Equal','Shift+Equal','Minus','Digit0']) await p.keyboard.press(modifier + '+' + key);
  }
  await sleep(p);
  const received = (await collect(p)).filter(e => e.type === 'keydown' && (e.ctrl || e.meta) && ['+','=','-','0'].includes(e.key));
  assert.equal(received.length, 8, 'all zoom keys reached document');
  assert.ok(received.every(e => e.trusted && e.canceled), 'all received zoom keys canceled');
  fit(before, await metrics(p));
  // A text field is not part of either game; inject a test-only field to
  // verify normal text editing/shortcut behavior is not inadvertently blocked.
  await p.evaluate(() => {
    const input = document.createElement('input'); input.id = 'zoom-test-editable'; document.body.append(input); input.focus();
  });
  await p.keyboard.press('Control+Minus');
  await sleep(p);
  assert.equal((await collect(p)).filter(e=>e.type==='keydown'&&e.key==='-').at(-1).canceled, false);
  await p.evaluate(() => document.querySelector('#zoom-test-editable').remove());
}
async function modifierWheel(p, x, y, delta = -350, modifier = 'Control') {
  await p.mouse.move(x, y); await p.keyboard.down(modifier);
  try { await p.mouse.wheel(0, delta); } finally { await p.keyboard.up(modifier); }
  await sleep(p);
  const event = (await collect(p)).filter(e=>e.type==='wheel').at(-1);
  assert.ok(event?.trusted && event.canceled, 'trusted modifier-wheel canceled');
}

try {
  await control();
  for (const [width,height] of [[320,568],[390,844],[844,390]]) {
    const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    const page=await ctx.newPage(); await page.goto(base);
    const cdp=await ctx.newCDPSession(page); const before=await metrics(page);
    assert.deepEqual([before.width,before.height],[width,height]);
    const board=await page.locator('#board').boundingBox(), [cx,cy]=boxCenter(board);
    await pinch(page,cdp,width/2,Math.max(20,height*.05)); fit(before,await metrics(page));
    await synth(page,cdp,cx,cy); fit(before,await metrics(page));
    await pinch(page,cdp,cx,cy); fit(before,await metrics(page));
    await page.touchscreen.tap(width/2,15); await page.touchscreen.tap(width/2,15); await sleep(page); fit(before,await metrics(page));
    let boardState=await page.locator('#board').innerText();
    await swipe(page,cdp,board.x+board.width*.25,cy,board.width*.5,0);
    if(await page.locator('#board').innerText()===boardState)await swipe(page,cdp,board.x+board.width*.75,cy,-board.width*.5,0);
    assert.notEqual(await page.locator('#board').innerText(),boardState,'ordinary swipe still moves tiles');
    if(width===390){
      await page.evaluate(async()=>{await navigator.serviceWorker.ready});
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
      const saved=await page.locator('#board').innerText();
      await ctx.setOffline(true);await page.reload();assert.equal(await page.locator('#board').innerText(),saved,'offline state restored');
      fit(before,await metrics(page));
    }
    await ctx.close();
    console.log('PASS mobile',width,height);
  }
  const ctx=await browser.newContext({viewport:{width:1100,height:800}});await eventProbe(ctx);
  const p=await ctx.newPage();await p.goto(base);await desktopKeys(p);await modifierWheel(p,100,100);
  const before=await p.locator('#board').innerText();await p.keyboard.press('ArrowRight');await sleep(p);
  if(await p.locator('#board').innerText()===before)await p.keyboard.press('ArrowLeft');
  assert.notEqual(await p.locator('#board').innerText(),before,'normal movement key works');
  await ctx.close(); console.log('PASS trusted modifier keys, wheel, editable field, ordinary movement');
}finally{await browser.close()}
