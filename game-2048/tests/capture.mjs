import { chromium } from 'playwright';
import { mkdir, rename } from 'node:fs/promises';
import path from 'node:path';
const dir = process.env.EVIDENCE_DIR || path.resolve('test-results');
await mkdir(dir, { recursive:true });
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport:{ width:1280,height:900 },
    recordVideo:{ dir, size:{ width:1024,height:720 } } });
  const page = await context.newPage();
  await page.goto(process.env.TEST_URL || 'http://127.0.0.1:42862/2048/');
  await page.locator('#board').focus();
  await page.screenshot({ path:path.join(dir,'desktop-game.png') });
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(10000);
  const video = page.video();
  await context.close();
  await rename(await video.path(), path.join(dir,'cat-desktop.webm'));
} finally { await browser.close(); }
