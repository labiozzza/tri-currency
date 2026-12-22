import { chromium } from 'playwright';
import { mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
const dir=process.env.EVIDENCE_DIR || path.resolve('test-results');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try {
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    recordVideo:{dir,size:{width:390,height:844}}});
  await context.addInitScript(()=>{
    if(!localStorage.getItem('moneyflip-2048-game-v1')) localStorage.setItem('moneyflip-2048-game-v1',
      JSON.stringify({version:1,board:[2,2,4,0,4,8,0,0,2,0,0,0,0,0,0,0],
        score:0,best:0,won:false,continuing:false,over:false}));
  });
  const page=await context.newPage(), video=page.video();
  await page.goto(process.env.TEST_URL || 'http://127.0.0.1:42866/2048/');
  await page.screenshot({path:path.join(dir,'phone-game.png')});
  for(const key of ['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','ArrowLeft','ArrowDown']) {
    await page.keyboard.press(key);await page.waitForTimeout(900);
  }
  await page.waitForTimeout(5500);
  await context.close();
  await rename(await video.path(),path.join(dir,'2048-animation.webm'));
} finally {await browser.close();}
