import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(root, 'dist');
await rm(out, { recursive:true, force:true });
await mkdir(out, { recursive:true });
for (const name of ['index.html','styles.css','manifest.webmanifest','src','assets']) {
  await cp(path.join(root,name),path.join(out,name),{recursive:true});
}
async function files(dir, prefix='') {
  const result=[];
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const rel=prefix+entry.name;
    if(entry.isDirectory()) result.push(...await files(path.join(dir,entry.name),rel+'/'));
    else result.push(rel);
  }
  return result.sort();
}
const list=await files(out), hash=createHash('sha256');
for (const name of [...list,'sw.js','build.mjs']) {
  hash.update(name).update(await readFile(path.join(root,name)));
}
const version=hash.digest('hex').slice(0,16);
const revision='?v='+version;
// Old workers may still control the first navigation after an update. Version
// module imports and styles so that the old cache cannot mix two releases.
const htmlPath=path.join(out,'index.html');
let html=await readFile(htmlPath,'utf8');
html=html.replace('./styles.css','./styles.css'+revision)
  .replace('./src/main.js','./src/main.js'+revision);
await writeFile(htmlPath,html);
for (const name of list.filter(n=>n.startsWith('src/')&&n.endsWith('.js'))) {
  const file=path.join(out,name);
  const source=await readFile(file,'utf8');
  await writeFile(file,source.replace(/(from ['"])(\.\/[^'"]+\.js)(['"])/g,
    (_,a,url,b)=>a+url+revision+b));
}
const precache=await Promise.all(list.map(async name=>({
  url:'./'+name+(/\.(js|css)$/.test(name)?revision:''),
  sha256:createHash('sha256').update(await readFile(path.join(out,name))).digest('hex')
})));
const sw=(await readFile(path.join(root,'sw.js'),'utf8'))
  .replace('__CACHE_VERSION__',version).replace('__PRECACHE__',JSON.stringify(precache));
await writeFile(path.join(out,'sw.js'),sw);
console.log('Built '+list.length+' files in dist/');
