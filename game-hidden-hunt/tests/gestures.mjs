import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});const page=await ctx.newPage();await page.goto(process.env.URL||'http://127.0.0.1:42877/hidden-hunt/');
await page.waitForFunction(()=>document.querySelector('.background').complete);
const r=await page.locator('#scene').boundingBox(), cx=r.x+r.width/2,cy=r.y+r.height/2;
const cdp=await ctx.newCDPSession(page);
const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))});
await touch('touchStart',[[cx-30,cy,1],[cx+30,cy,2]]);await touch('touchMove',[[cx-65,cy,1],[cx+65,cy,2]]);await touch('touchEnd',[]);
assert.ok(parseFloat(await page.locator('#reset-view').textContent())>1.5);
let before=await page.locator('#art').evaluate(n=>n.style.transform);
await touch('touchStart',[[cx,cy,1]]);await touch('touchMove',[[cx-60,cy+45,1]]);await touch('touchEnd',[]);
assert.notEqual(await page.locator('#art').evaluate(n=>n.style.transform),before);assert.equal(await page.locator('.target.found').count(),0);
await page.locator('#hint').tap();await page.locator('.object.hinted').tap();assert.equal(await page.locator('.target.found').count(),1);
await page.locator('#reset-view').tap();while(await page.locator('.object:not(.found)').count())await page.locator('.object:not(.found)').first().tap();
await page.locator('#complete').waitFor();await page.locator('#replay').tap();assert.equal(await page.locator('.target.found').count(),0);await page.locator('#forward').tap();await page.locator('.object').first().tap();await page.locator('#prev').tap();assert.equal(await page.locator('.target.found').count(),0);await page.locator('#forward').tap();assert.equal(await page.locator('.target.found').count(),1);
await browser.close();console.log('real CDP pinch, drag, zoom-safe hint hit and level-only replay PASS')
