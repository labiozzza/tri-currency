// Run against npm run preview. Playwright is supplied by the parent project.
import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const base = process.env.TEST_URL || 'http://127.0.0.1:42862/2048/';
const evidence = process.env.EVIDENCE_DIR || path.resolve('test-results');
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ headless: true });
const key = 'moneyflip-2048-game-v1';
const seed = (board, extra = {}) => ({ version:1, board, score:0, best:0, won:false, continuing:false, over:false, ...extra });
const errors = [];
function observe(page) {
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (new URL(r.url()).origin !== new URL(base).origin) errors.push('External request ' + r.url()); });
}
async function init(page, game) {
  if (game) await page.addInitScript(({ key, game }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(game));
    Math.random = () => 0;
  }, { key, game });
  await page.goto(base + '?debug');
  await page.waitForFunction(() => !!window.__catDebug);
}
async function state(page) { return page.evaluate(k => JSON.parse(localStorage.getItem(k)), key); }
async function collect(page, ms) {
  return page.evaluate(async duration => {
    const samples = [], start = performance.now();
    await new Promise(resolve => {
      function frame() {
        const s = window.__catDebug.snapshot();
        const el = [...document.querySelectorAll('[data-perch]')].find(e => e.dataset.perch === s.surface);
        const rect = el?.getBoundingClientRect();
        const img = document.querySelector('#cat img');
        const sprite = img.getBoundingClientRect();
        const spriteFrame = img.getAttribute('src')?.match(/play-([0-3])/);
        const alphaBottom = spriteFrame ? [291,292,292,292][Number(spriteFrame[1])] : 290;
        const spriteFoot = sprite.top + sprite.height * alphaBottom / 300;
        samples.push({ mode:s.mode, phase:s.phase, surface:s.surface, x:s.x, y:s.y,
          actualTop:rect?.top, left:rect?.left, right:rect?.right, spriteFoot, visible:!document.querySelector('#cat').hidden });
        if (performance.now() - start >= duration) resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    return samples;
  }, ms);
}
function verifyContacts(samples) {
  let contacts = 0, airborne = 0;
  for (const s of samples) {
    assert.ok(s.visible && Number.isFinite(s.actualTop), 'visible cat must have a measured surface');
    if (s.phase === 'jump') { airborne++; continue; }
    contacts++;
    assert.ok(Math.abs(s.y - s.actualTop - 1) < 1.1, 'foot must touch measured edge: ' + JSON.stringify(s));
    assert.ok(Math.abs(s.spriteFoot - s.actualTop - 1) < 1.1, 'rendered pixels must touch support: ' + JSON.stringify(s));
    assert.ok(s.x >= s.left && s.x <= s.right, 'foot must remain on its support');
  }
  return { contacts, airborne };
}
try {
  for (const mobile of [false, true]) {
    const label = mobile ? 'mobile' : 'desktop';
    const context = await browser.newContext(mobile ? { ...devices['iPhone 13'], defaultBrowserType: undefined } :
      { viewport:{ width:1280, height:900 }, deviceScaleFactor:1 });
    const page = await context.newPage(); observe(page);
    await init(page, seed([2,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0]));
    assert.equal(await page.locator('.tile').count(),16);
    const rects = await page.locator('.tile').evaluateAll(els => els.map(e => {
      const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height};
    }));
    assert.ok(rects[0].w > 30 && Math.abs(rects[0].y-rects[1].y)<1 && rects[4].y>rects[0].y);
    await page.screenshot({ path:path.join(evidence, label + '-initial.png') });
    await page.locator('#board').focus();
    if (mobile) {
      const b = await page.locator('#board').boundingBox();
      const cdp = await context.newCDPSession(page);
      const y = b.y + b.height * .4, x = b.x + b.width * .75;
      await cdp.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{x,y}] });
      for (let i=1;i<=6;i++) await cdp.send('Input.dispatchTouchEvent', {
        type:'touchMove', touchPoints:[{ x:x-i*b.width*.075, y }]
      });
      await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
    } else await page.keyboard.press('ArrowLeft');
    assert.equal((await state(page)).score,4);
    await page.waitForFunction(() => document.querySelector('#cat').dataset.mode === 'play', { timeout:5000 });
    await page.screenshot({ path:path.join(evidence, label + '-reaction.png') });
    const samples = await collect(page, mobile ? 17000 : 17000);
    const modes = [...new Set(samples.map(s => s.mode))];
    const counts = verifyContacts(samples);
    for (const m of ['walk','jump','sleep']) assert.ok(modes.includes(m), label + ' missing ' + m + ' ' + modes);
    assert.ok(counts.airborne > 0 && counts.contacts > 0);
    assert.ok(samples.some((s,i) => i > 0 && samples[i-1].phase === 'jump' && s.phase === 'pause' &&
      s.surface !== samples[i-1].surface), 'jump must land on a different support');
    console.log(label, { modes, ...counts });
    await page.screenshot({ path:path.join(evidence, label + '-debug.png') });
    await page.setViewportSize(mobile ? { width:600, height:800 } : { width:900, height:700 });
    await page.waitForTimeout(200);
    verifyContacts(await collect(page, 1800));
    assert.equal(await page.locator('#cat').evaluate(e => getComputedStyle(e).pointerEvents),'none');
    await page.locator('#restart').click();
    assert.equal((await state(page)).score,0);
    assert.equal((await state(page)).best,4);
    await page.locator('#theme').selectOption('dark');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise(resolve =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once:true }));
    });
    const sw = await page.evaluate(async () => ({
      scope:(await navigator.serviceWorker.ready).scope, keys:await caches.keys()
    }));
    assert.equal(sw.scope,base);
    assert.ok(sw.keys.every(k => k.startsWith('moneyflip-2048-')));
    const before = await state(page);
    await context.setOffline(true);
    await page.reload();
    assert.deepEqual(await state(page),before);
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    await page.locator('#board').focus();
    await page.keyboard.press('ArrowDown');
    assert.notDeepEqual((await state(page)).board,before.board);
    await context.close();
    console.log(label + ' offline reload, persistence, controls and resize passed');
  }
  const context = await browser.newContext({ viewport:{ width:1000,height:800 }, reducedMotion:'reduce' });
  const page = await context.newPage(); observe(page);
  await init(page, seed([1024,1024,0,0,0,0,0,0,0,0,0,0,0,0,0,0]));
  await page.locator('#board').focus(); await page.keyboard.press('a');
  assert.equal(await page.locator('#result-title').textContent(),'Победа!');
  await page.locator('#continue').click();
  assert.equal((await state(page)).continuing,true);
  assert.equal(await page.locator('#result').isHidden(),true);
  const reduced = await collect(page, 900);
  assert.ok(reduced.every(s => s.mode === 'sleep' && s.phase === 'pause'));
  const clickPoint = await page.evaluate(() => {
    const r = document.querySelector('#cat img').getBoundingClientRect();
    const b = document.querySelector('#restart');
    Object.assign(b.style, { position:'fixed', left:r.left + 'px', top:r.top + 'px', zIndex:'4', width:'50px', height:'36px' });
    const x = r.left + 25, y = r.top + 18;
    return { x, y, target:document.elementFromPoint(x,y)?.id };
  });
  assert.equal(clickPoint.target,'restart');
  await page.mouse.click(clickPoint.x,clickPoint.y);
  assert.equal((await state(page)).score,0);
  await context.close();
  const over = await browser.newContext();
  const p = await over.newPage(); observe(p);
  await init(p, seed([2,4,2,4,4,2,0,4,2,4,2,4,4,2,4,2]));
  await p.locator('#board').focus(); await p.keyboard.press('ArrowLeft');
  assert.equal(await p.locator('#result-title').textContent(),'Игра окончена');
  await p.locator('#result-restart').click();
  assert.equal((await state(p)).over,false);
  await over.close();
  assert.deepEqual(errors,[]);
  console.log('Win, continue, game over, reduced motion and network isolation passed.');
} finally { await browser.close(); }
