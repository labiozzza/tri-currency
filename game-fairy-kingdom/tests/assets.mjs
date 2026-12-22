import assert from 'node:assert/strict';import {TOWER_BRANCHES} from '../engine.mjs';import {readFileSync,existsSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),read=(p)=>readFileSync(resolve(root,p)),json=p=>JSON.parse(read(p));
const art=json('assets/art.json'),audio=json('assets/audio.json'),manifest=json('precache.json');const paths=new Set();
function scan(value){if(Array.isArray(value)){for(const item of value)scan(item);return;}if(value&&typeof value==='object'){for(const [k,v] of Object.entries(value))if(!['anchor','generatedSource','provenance'].includes(k))scan(v);return;}if(typeof value==='string'&&/\.(png|jpe?g|webp|mp3|ogg)$/i.test(value)){const path=value.startsWith('assets/')?value:'assets/'+value;assert(!path.includes('..'),path);assert(existsSync(resolve(root,path)),path);paths.add(path);}}
for(const group of ['terrain','backgrounds','towers','units','enemies','effects','sprites'])scan(art[group]);scan(audio);
const gen=new Set();
for(const key of ['warden','ranger','mystic','kisa']){const entry=art.units[key];assert(entry);for(const state of ['idle','walk','windup','strike','recover','hit','defeat'])assert(entry.states[state]?.length>0,key+' '+state);}
for(const path of paths){assert(manifest.files.includes(path),path+' not precached');if(path.startsWith('assets/animations/'))gen.add(path);}
assert.equal(gen.size,214);
let towers=0,units=0;const unique=new Set();for(const group of Object.values(TOWER_BRANCHES))for(const b of Object.values(group)){assert(art.towers[b.towerSprite]);towers++;const t=art.towers[b.towerSprite];unique.add(t.path);if(b.unitSprite){units++;const u=art.units[b.unitSprite];assert(u,b.unitSprite);for(const state of ['idle','walk','windup','strike','recover','hit','defeat'])assert(u.states[state]?.length,b.unitSprite+' '+state);for(const state of ['idle','walk','windup','strike','recover','hit','defeat'])for(const f of u.states[state])unique.add(typeof f==='string'?f:f.path);}}
assert.equal(towers,16);assert.equal(units,10);assert.equal(unique.size,96);
for(const id of ['rapid-arrow','piercing-arrow','frost-crystal','arcane-burst','sunbeam-ray','sun-nova-ring','vine-bind','spirit-spark','monk-heal-field','monk-arc-orb','duelist-slash','hound-pounce'])assert(art.effects[id],id);
assert(art.units['healer-monk'].states.heal?.length);assert(art.units['caster-monk'].states.heal?.length);
for(const key of ['archer-recruit','monk','kisa','kisa-cameo'])assert(art.units[key],key);for(const key of ['archerBarracks','monkBarracks'])assert(art.towers[key],key);for(const key of ['heal-ring','heal-beam','monk-orb','kisa-bolt','warden-summon','ranger-volley','mystic-frost','kisa-ward'])assert(art.effects[key],key);assert(art.units.monk.states.heal.length);assert(art.units.kisa.states.ultimate.length);assert.notEqual(art.units.kisa.path,art.units['kisa-cameo'].path);
for(const path of manifest.files){const bytes=read(path==='./'?'index.html':path);assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.sha256[path],path+' hash mismatch');}
const version=String(read('sw.js')).match(/const VERSION='([^']+)'/)?.[1];assert.equal(manifest.id,version);
console.log('All '+paths.size+' referenced original art/audio assets local/cached; '+gen.size+' newly generated frames; '+manifest.files.length+' coherent SHA256 assets; '+version);

const update=json('update-release.json');assert.equal(update.id,manifest.id);assert.equal(update.files,manifest.files.length);assert(!manifest.files.includes('update-release.json'));assert(manifest.files.includes('update.html')&&manifest.files.includes('update.mjs'));console.log('Network-only release marker and cached updater match release.');
