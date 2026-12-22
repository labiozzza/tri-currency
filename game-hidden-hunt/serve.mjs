import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const port = Number(process.env.PORT || 42877);
http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    if (pathname === '/' || pathname === '/hidden-hunt') { res.writeHead(302, { location: '/hidden-hunt/' }); res.end(); return; }
    if (!pathname.startsWith('/hidden-hunt/')) throw new Error('not found');
    const file = path.resolve(root, pathname.slice('/hidden-hunt/'.length) || 'index.html');
    if (!file.startsWith(root + path.sep) || !(await stat(file)).isFile()) throw new Error('not found');
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-cache' });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/hidden-hunt/'));
