import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {LEVELS,LAYOUT_VERSION,layout,layoutFor,adaptLayout,validGame,newGame,removePair,reshuffle,freeIds,isFree,layerWitness,randomSource} from '../src/game.js';
const old=JSON.parse(await readFile(new URL('./fixtures/legacy-games.json',import.meta.url),'utf8'));
const overlap=(a,b)=>Math.abs(a.x-b.x)<2&&Math.abs(a.y-b.y)<2;
const mod=x=>((x%2)+2)%2;
test('each successive visible layer is staggered 1/4–1/2 cell on both axes and physically covers neighbors',()=>{
 for(const level of Object.keys(LEVELS)){
  const l=layout(level);assert.equal(l.layoutVersion,2);
  const layers=LEVELS[level].layers.length;
  for(let z=1;z<layers;z++){
   const upper=l.slots.filter(s=>s.z===z),lower=l.slots.filter(s=>s.z===z-1);
   for(const u of upper){const dx=mod(u.x-lower[0].x),dy=mod(u.y-lower[0].y);assert([.5,1,1.5].includes(dx));assert([.5,1,1.5].includes(dy));assert.ok(lower.some(v=>overlap(v,u)));}
   assert.ok(upper.some(u=>lower.filter(v=>overlap(v,u)).length>=2),'upper layer overlaps neighboring cells');
  }
  for(const s of l.slots){assert(s.x>=l.minX&&s.y>=l.minY&&s.x+2<=l.minX+l.width*2+1e-8&&s.y+2<=l.minY+l.height*2+1e-8)}
 }
});
test('legacy geometry exact, migration only adds layout marker when witness remains legal',()=>{
 for(const level of Object.keys(LEVELS)){
  const [w,h]=LEVELS[level].layers[0],expected=[];LEVELS[level].layers.forEach(([cols,rows],z)=>{for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)expected.push({id:expected.length,x:w-cols+(z&&w>cols?1:0)+2*x,y:h-rows+(z&&h>rows&&(h-rows)%2===0?1:0)+2*y,z})});
  assert.deepEqual(layoutFor(old.games[level]).slots,expected);
  const before=structuredClone(old.games[level]),after=adaptLayout(before);assert.ok(validGame(after));if(after!==before){assert.equal(after.layoutVersion,LAYOUT_VERSION);const {layoutVersion,...same}=after;assert.deepEqual(same,before)}
  let s=after;for(const [a,b] of after.witness){s=removePair(s,a,b)}assert.equal(s.tiles.length,0);
  const uncertain={...before,witness:null};assert.equal(adaptLayout(uncertain),uncertain);assert.equal(layoutFor(uncertain).layoutVersion,1);const shuffled=reshuffle(uncertain);assert.equal(shuffled.tiles.length,before.tiles.length);assert.ok(validGame(shuffled));
 }
});
test('incompatible legacy matching witness remains on exact old layout without progress loss',()=>{
 let example=null;
 for(const level of Object.keys(LEVELS)){
  const v1=layout(level,1).slots,v2=layout(level,2).slots,ids=new Set(v1.map(s=>s.id));const free1=freeIds(v1,ids);
  const changed=free1.filter(id=>!isFree(v2[id],v2,ids));
  for(const a of changed){for(const b of free1.filter(id=>id!==a&&v1[id].z===v1[a].z)){
   const left=new Set(ids);left.delete(a);left.delete(b);const tail=layerWitness(v1,[...left],randomSource(41));if(!tail)continue;
   const witness=[[a,b],...tail],tiles=witness.flatMap(([x,y],i)=>[{id:x,face:i%42},{id:y,face:i%42}]).sort((a,b)=>a.id-b.id);
   const g={version:1,level,seed:41,round:0,tiles,witness};if(validGame(g)&&!validGame({...g,layoutVersion:2})){example=g;break}
  }if(example)break}if(example)break
 }
 assert(example,'there must be a real legacy-only blocker arrangement');const copy=structuredClone(example);assert.equal(adaptLayout(example),example);assert.deepEqual(example,copy);assert.equal(layoutFor(example).layoutVersion,1);
 let s=example;for(const [a,b] of example.witness)s=removePair(s,a,b);assert.equal(s.tiles.length,0);
});
test('all new games versioned and certified; corrupt layout version rejected',()=>{
 for(const level of Object.keys(LEVELS)){const g=newGame(level,793);assert.equal(g.layoutVersion,2);assert.ok(validGame(g));assert.equal(validGame({...g,layoutVersion:3}),false);}
});
