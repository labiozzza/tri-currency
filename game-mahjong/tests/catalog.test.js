import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FRIEND_NAMES,FRIEND_PORTRAITS} from '../src/friends.js';
import {HERO_NAMES,HERO_PORTRAITS} from '../src/heroes.js';
import {NAMES,animalSprite} from '../src/animals.js';
import {ORIGINAL_COUNT,HERO_COUNT,FRIEND_COUNT,FACE_COUNT} from '../src/catalog.js';
import {LEVELS,newGame,validGame,removePair,reshuffle} from '../src/game.js';
import {createHash} from 'node:crypto';
const original=JSON.parse(await readFile(new URL('./fixtures/original-catalog.json',import.meta.url),'utf8'));

test('original IDs and artwork stay unchanged; new portraits are distinct SVGs',()=>{
 assert.equal(HERO_NAMES.length,HERO_COUNT);assert.equal(HERO_PORTRAITS.length,HERO_COUNT);
 assert.equal(NAMES.length,FACE_COUNT);assert.equal(new Set(NAMES).size,FACE_COUNT);
 assert.deepEqual(NAMES.slice(0,ORIGINAL_COUNT),original.names);
 for(let i=0;i<ORIGINAL_COUNT;i++){
   const symbol=new RegExp('<symbol id="animal-'+i+'"[^>]*>.*?</symbol>').exec(animalSprite())[0];
   assert.equal(createHash('sha256').update(symbol).digest('hex'),original.hashes[i],'original SVG '+i+' changed');
 }
 assert.equal(FRIEND_NAMES.length,FRIEND_COUNT);assert.equal(FRIEND_PORTRAITS.length,FRIEND_COUNT);
 assert.equal(new Set([...HERO_PORTRAITS,...FRIEND_PORTRAITS]).size,HERO_COUNT+FRIEND_COUNT);
 assert.ok([...HERO_PORTRAITS,...FRIEND_PORTRAITS].every(p=>p.includes('<path')&&!p.includes('<image')&&!p.includes('href=')));
});
test('new games mix original and new silhouettes, each child face appears as one pair',()=>{
 const seen=new Set();
 for(const level of Object.keys(LEVELS))for(let seed=0;seed<100;seed++){
  const g=newGame(level,seed),faces=new Set(g.tiles.map(t=>t.face));
  assert.ok(validGame(g));assert.equal(faces.size,LEVELS[level].faces);
  assert.ok([...faces].some(f=>f<ORIGINAL_COUNT));
  assert.ok([...faces].some(f=>f>=ORIGINAL_COUNT));
  for(const f of faces)if(f>=ORIGINAL_COUNT)seen.add(f);
  if(level==='easy')assert.ok([...faces].every(f=>g.tiles.filter(t=>t.face===f).length===2));
  let state=g;
  for(const [a,b] of g.witness){const next=removePair(state,a,b);assert.equal(next.tiles.length,state.tiles.length-2);state=next;}
  assert.equal(state.tiles.length,0);
 }
 assert.equal(seen.size,HERO_COUNT+FRIEND_COUNT);
});
test('legacy saves on all levels retain IDs, progress and witnesses',async()=>{
 const data=JSON.parse(await readFile(new URL('./fixtures/legacy-games.json',import.meta.url),'utf8'));
 for(const level of Object.keys(LEVELS)){
  const g=data.games[level],copy=structuredClone(g);
  assert.ok(validGame(g));assert.ok(g.tiles.every(t=>t.face<ORIGINAL_COUNT));
  const shuffled=reshuffle(g);
  assert.equal(shuffled.tiles.length,g.tiles.length);
  assert.deepEqual(shuffled.tiles.map(t=>t.face).sort((a,b)=>a-b),g.tiles.map(t=>t.face).sort((a,b)=>a-b));
  assert.deepEqual(g,copy);
 }
});
