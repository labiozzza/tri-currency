import assert from 'node:assert/strict';import {readFileSync,existsSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),read=(p)=>readFileSync(resolve(root,p)),json=p=>JSON.parse(read(p));
const art=json('assets/art.json'),audio=json('assets/audio.json'),manifest=json('precache.json');const paths=new Set();
function scan(value){if(Array.isArray(value)){for(const item of value)scan(item);return;}if(value&&typeof value==='object'){for(const [k,v] of Object.entries(value))if(!['anchor','generatedSource','provenance'].includes(k))scan(v);return;}if(typeof value==='string'&&/\.(png|jpe?g|webp|mp3|ogg)$/i.test(value)){const path=value.startsWith('assets/')?value:'assets/'+value;assert(!path.includes('..'),path);assert(existsSync(resolve(root,path)),path);paths.add(path);}}
for(const group of ['terrain','backgrounds','towers','units','enemies','effects','sprites'])scan(art[group]);scan(audio);
const gen=new Set();
for(const key of ['warden','ranger','mystic','kisa']){const entry=art.units[key];assert(entry);for(const state of ['idle','walk','windup','strike','recover','hit','defeat'])assert(entry.states[state]?.length>0,key+' '+state);}
for(const path of paths){assert(manifest.files.includes(path),path+' not precached');if(path.startsWith('assets/animations/'))gen.add(path);}
assert.equal(gen.size,134);
for(const key of ['archer-recruit','monk','kisa','kisa-cameo'])assert(art.units[key],key);for(const key of ['archerBarracks','monkBarracks'])assert(art.towers[key],key);for(const key of ['heal-ring','heal-beam','monk-orb','kisa-bolt','warden-summon','ranger-volley','mystic-frost','kisa-ward'])assert(art.effects[key],key);assert(art.units.monk.states.heal.length);assert(art.units.kisa.states.ultimate.length);assert.notEqual(art.units.kisa.path,art.units['kisa-cameo'].path);
for(const path of manifest.files){const bytes=read(path==='./'?'index.html':path);assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.sha256[path],path+' hash mismatch');}
const version=String(read('sw.js')).match(/const VERSION='([^']+)'/)?.[1];assert.equal(manifest.id,version);
console.log('All '+paths.size+' referenced original art/audio assets local/cached; '+gen.size+' newly generated frames; '+manifest.files.length+' coherent SHA256 assets; '+version);

const update=json('update-release.json');assert.equal(update.id,manifest.id);assert.equal(update.files,manifest.files.length);assert(!manifest.files.includes('update-release.json'));assert(manifest.files.includes('update.html')&&manifest.files.includes('update.mjs'));console.log('Network-only release marker and cached updater match release.');
