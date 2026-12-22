// Diagnostic for a nested deployment under the existing converter service worker.
// First build the parent converter and this game. Exits 2 if nesting corrupts its cache.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const root = path.dirname(fileURLToPath(new URL('../../package.json', import.meta.url)));
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.png':'image/png', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json' };
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    const parent = '/tri-currency/', child = parent + '2048/';
    if (!url.pathname.startsWith(parent)) throw new Error('outside');
    const game = url.pathname.startsWith(child);
    const dir = path.join(root,game ? 'game-2048/dist' : 'dist');
    const rel = url.pathname.slice((game ? child : parent).length) || 'index.html';
    const file = path.resolve(dir,rel);
    if (!file.startsWith(dir + path.sep)) throw new Error('outside');
    const data = await readFile(file);
    res.writeHead(200,{ 'content-type':types[path.extname(file)] || 'application/octet-stream', 'cache-control':'no-cache' });
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/tri-currency/';
let browser;
try {
  browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(base);
  await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'));
  const titleInParentCache = () => page.evaluate(async () => {
    const key = (await caches.keys()).find(k => k.startsWith('tri-currency-'));
    const response = await (await caches.open(key)).match('/tri-currency/index.html');
    return response ? (await response.text()).match(/<title>.*?<\/title>/)?.[0] : null;
  });
  const before = await titleInParentCache();
  await page.goto(base + '2048/');
  await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/2048/sw.js'));
  await page.waitForTimeout(500);
  const after = await titleInParentCache();
  await context.setOffline(true);
  await page.goto(base);
  const offlineTitle = await page.title();
  console.log({ before, after, offlineTitle });
  if (before !== after || !offlineTitle.includes('конвертер')) {
    console.error('Unsafe nested deployment. The parent worker cached the game as the converter shell.');
    process.exitCode = 2;
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
