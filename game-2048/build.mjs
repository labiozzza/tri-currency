import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(root, 'dist');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const name of ['index.html', 'styles.css', 'manifest.webmanifest', 'src', 'assets']) {
  await cp(path.join(root, name), path.join(out, name), { recursive: true });
}
async function files(dir, prefix = '') {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = prefix + entry.name;
    if (entry.isDirectory()) result.push(...await files(path.join(dir, entry.name), rel + '/'));
    else result.push(rel);
  }
  return result.sort();
}
const list = await files(out);
const hash = createHash('sha256');
for (const name of [...list, 'sw.js']) {
  hash.update(name).update(await readFile(path.join(root, name)));
}
const sw = (await readFile(path.join(root, 'sw.js'), 'utf8'))
  .replace('__CACHE_VERSION__', hash.digest('hex').slice(0, 16))
  .replace('__PRECACHE__', JSON.stringify(list.map(name => './' + name)));
await writeFile(path.join(out, 'sw.js'), sw);
console.log('Built ' + list.length + ' files in dist/');
