import {readdir,readFile,writeFile,mkdir,rm,cp} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url)),dist=path.join(root,'dist');
const files=['index.html','styles.css','manifest.webmanifest'];
async function walk(dir){
  for(const entry of await readdir(path.join(root,dir),{withFileTypes:true})){
    const p=dir+'/'+entry.name;
    if(entry.isDirectory())await walk(p);else files.push(p);
  }
}
await walk('src');await walk('assets');files.sort();
const template=await readFile(path.join(root,'sw.template.js'),'utf8');
const hash=createHash('sha256').update(template),fingerprints={};
for(const f of files){const bytes=await readFile(path.join(root,f));hash.update(f).update(bytes);fingerprints['./'+f]=createHash('sha256').update(bytes).digest('hex');}
const version=hash.digest('hex').slice(0,16);
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
for(const f of files){
  await mkdir(path.dirname(path.join(dist,f)),{recursive:true});
  await cp(path.join(root,f),path.join(dist,f));
}
await writeFile(path.join(dist,'sw.js'),template.replace('__VERSION__',version).replace('__FILES__',JSON.stringify(files.map(f=>'./'+f))).replace('__HASHES__',JSON.stringify(fingerprints)));
console.log('Mahjong build '+version+' · '+(files.length+1)+' files');
