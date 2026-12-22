import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,layout,isFree,freeIds,matchingPairs,newGame,removePair,reshuffle,hintPair,validGame,randomSource} from '../src/game.js';

function solve(game) {
  assert.ok(validGame(game));
  const witness=game.witness;
  assert.ok(Array.isArray(witness));
  for(const [a,b] of witness){
    const next=removePair(game,a,b);
    assert.equal(next.tiles.length,game.tiles.length-2,`illegal witness ${a},${b}`);
    game=next;
  }
  assert.equal(game.tiles.length,0);
}
test('three distinct layouts and free-tile rules',()=>{
  assert.deepEqual(Object.keys(LEVELS).map(k=>layout(k).slots.length),[20,48,88]);
  const slots=[{id:0,x:2,y:2,z:0},{id:1,x:0,y:2,z:0},{id:2,x:4,y:2,z:0},{id:3,x:3,y:3,z:1}];
  const all=new Set([0,1,2,3]);
  assert.equal(isFree(slots[0],slots,all),false,'covered by overlapping upper tile');
  all.delete(3);assert.equal(isFree(slots[0],slots,all),false,'both sides occupied');
  all.delete(1);assert.equal(isFree(slots[0],slots,all),true,'one side open');
  assert.equal(isFree(slots[1],slots,all),false,'removed tile');
});
test('every generated board has a complete legal solution',()=>{
  for(const level of Object.keys(LEVELS))for(let seed=0;seed<24;seed++){
    const g=newGame(level,seed);assert.equal(g.tiles.length,layout(level).slots.length);
    solve(g);
  }
});
test('arbitrary play, hints and reshuffle preserve pairs and progress',()=>{
  for(const level of Object.keys(LEVELS))for(let seed=0;seed<8;seed++){
    const random=randomSource(seed+100),slots=layout(level).slots;
    let g=newGame(level,seed);
    for(let i=0;i<12;i++){
      const pairs=matchingPairs(slots,g.tiles);if(!pairs.length)break;
      const [a,b]=pairs[Math.floor(random()*pairs.length)];
      g=removePair(g,a,b);assert.ok(validGame(g));
    }
    const count=g.tiles.length,faces=g.tiles.map(t=>t.face).sort((a,b)=>a-b);
    if(!count)continue;
    const next=reshuffle(g);
    assert.equal(next.tiles.length,count);
    assert.deepEqual(next.tiles.map(t=>t.face).sort((a,b)=>a-b),faces);
    assert.equal(next.round,g.round+1);
    assert.ok(hintPair(next));solve(next);
  }
});
test('invalid moves and corrupt saves are rejected',()=>{
  const g=newGame('easy',42);
  assert.equal(removePair(g,0,0),g);
  assert.equal(removePair(g,-1,999),g);
  assert.equal(validGame({...g,tiles:[...g.tiles,g.tiles[0]]}),false);
  assert.equal(validGame({...g,witness:[[0,0]]}),false);
  assert.equal(validGame({...g,level:'other'}),false);
  assert.ok(freeIds(layout('easy').slots,new Set(g.tiles.map(t=>t.id))).length);
});
