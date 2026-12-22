import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

function serviceWorkerPlugin(): Plugin {
  return {
    name: 'tri-currency-service-worker',
    generateBundle(_, bundle) {
      const builtAssets = Object.keys(bundle).filter((name) => /\.(?:js|css|html|svg|webmanifest|woff2?)$/i.test(name));
      const catFrames = [
        ...[0, 1, 2, 3, 4].map((frame) => `./cat/run-${frame}.png`),
        ...[0, 1, 2, 3].map((frame) => `./cat/jump-${frame}.png`),
        ...[0, 1, 2].map((frame) => `./cat/idle-${frame}.png`),
        ...[0, 1, 2, 3].map((frame) => `./cat/play-${frame}.png`),
        ...[0, 1, 2, 3].map((frame) => `./cat/angry-${frame}.png`),
      ];
      const appIcons = ['./icons/moneyflip-icon-1024.png', './icons/moneyflip-icon-512.png', './icons/moneyflip-icon-192.png', './icons/moneyflip-icon-180.png'];
      const publicFiles = ['./manifest.webmanifest', ...catFrames, ...appIcons, './icons/icon.svg', './icons/icon-192.svg', './icons/icon-512.svg'];
      const precache = [...new Set(['./', './index.html', ...publicFiles, ...builtAssets.map((name) => `./${name}`)])];
      const template = readFileSync(new URL('./scripts/converter-service-worker.js', import.meta.url), 'utf8');
      const hash = createHash('sha256').update(template).update(JSON.stringify(precache));
      for (const file of publicFiles) hash.update(readFileSync(new URL('./public/' + file.slice(2), import.meta.url)));
      for (const key of Object.keys(bundle).sort()) {
        const item = bundle[key];
        hash.update(key).update(item.type === 'chunk' ? item.code : item.source);
      }
      const source = template.replace('__CACHE_VERSION__', hash.digest('hex').slice(0, 16))
        .replace('__PRECACHE__', JSON.stringify(precache));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({ base: './', plugins: [serviceWorkerPlugin()], build: { target: 'es2020', sourcemap: false } });
