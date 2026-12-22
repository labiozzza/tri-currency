import test from 'node:test';
import assert from 'node:assert/strict';
import { slideLine, slide, spawn, canMove, newGame, moveGame, validGame } from '../src/game.js';
import { jumpPlan } from '../src/cat.js';

const board = (...rows) => rows.flat();
const empty = [0,0,0,0];

test('each tile merges once and score includes each new value', () => {
  assert.deepEqual(slideLine([2,2,2,2]), { line:[4,4,0,0], score:8, merges:2 });
  assert.deepEqual(slideLine([2,2,4,0]), { line:[4,4,0,0], score:4, merges:1 });
  assert.deepEqual(slideLine([4,0,4,8]), { line:[8,8,0,0], score:8, merges:1 });
});
test('all directions preserve orientation and do not mutate input', () => {
  const original = board([2,0,2,0], [0,4,0,0], empty, empty);
  assert.deepEqual(slide(original,'left').board.slice(0,4), [4,0,0,0]);
  assert.deepEqual(slide(original,'right').board.slice(0,4), [0,0,0,4]);
  assert.deepEqual(slide(original,'up').board.slice(0,8), [2,4,2,0,0,0,0,0]);
  assert.deepEqual(slide(original,'down').board.slice(8), [0,0,0,0,2,4,2,0]);
  assert.deepEqual(original.slice(0,4), [2,0,2,0]);
  assert.throws(() => slide(original,'diagonal'));
});
test('spawning, unchanged moves, score and best', () => {
  const game = { ...newGame(80, () => 0), board: board([2,2,0,0],empty,empty,empty) };
  let calls = 0;
  const noMove = moveGame(game,'up', () => { calls++; return 0; });
  assert.equal(noMove.changed,false);
  assert.equal(calls,0);
  const moved = moveGame(game,'left', () => { calls++; return 0; });
  assert.equal(calls,2);
  assert.equal(moved.game.score,4);
  assert.equal(moved.game.best,80);
  assert.equal(moved.game.board.filter(Boolean).length,2);
  assert.deepEqual(spawn(Array(16).fill(2)),Array(16).fill(2));
});
test('win, continue and game over', () => {
  const game = { ...newGame(0, () => 0), board: board([1024,1024,0,0],empty,empty,empty) };
  const won = moveGame(game,'left', () => 0).game;
  assert.equal(won.won,true);
  assert.equal(won.score,2048);
  assert.equal(moveGame(won,'down').changed,false);
  assert.equal(moveGame({ ...won, continuing:true },'down', () => 0).changed,true);
  const stuck = board([2,4,2,4],[4,2,4,2],[2,4,2,4],[4,2,4,2]);
  assert.equal(canMove(stuck),false);
  const almost = board([2,4,2,4],[4,2,0,4],[2,4,2,4],[4,2,4,2]);
  const over = moveGame({ ...newGame(), board:almost }, 'left', () => 0).game;
  assert.equal(over.over,true);
  assert.equal(moveGame(over,'left').changed,false);
});
test('saved games are validated', () => {
  const g = newGame();
  assert.equal(validGame(g),true);
  for (const bad of [null, {}, { ...g, board:[3] }, { ...g, score:-1 }, { ...g, best:-1 },
    { ...g, board:[3,...Array(15).fill(0)] }]) assert.equal(validGame(bad),false);
});
test('jump arcs connect reachable edges and reject gaps and intervening landings', () => {
  const a = { id:'a', left:0, right:20, y:100 };
  const b = { id:'b', left:80, right:100, y:120 };
  const p = jumpPlan(a,b,[a,b]);
  assert.ok(p);
  assert.deepEqual(p.point(0),{ x:20, y:100 });
  assert.deepEqual(p.point(1),{ x:80, y:120 });
  assert.ok(p.point(.5).y < 100);
  assert.equal(jumpPlan(a,{ ...b, left:200, right:220 },[a,b]),null);
  const obstruction = { id:'c', left:50, right:75, y:99 };
  assert.equal(jumpPlan(a,b,[a,b,obstruction]),null);
});

test('long vertical jumps take off and land on the measured edges', () => {
  const upper = { id:'upper', left:20, right:60, y:100 };
  const lower = { id:'lower', left:20, right:60, y:240 };
  for (const [from,to] of [[upper,lower],[lower,upper]]) {
    const p = jumpPlan(from,to,[from,to]);
    assert.ok(p);
    assert.ok(p.point(.05).y < from.y);
    assert.ok(p.point(.95).y < to.y);
    assert.equal(p.point(1).y,to.y);
  }
});

test('animation traces each source once and identifies merges and spawn', () => {
  const original = board([2,2,4,4],empty,empty,empty);
  const moved = slide(original,'left');
  assert.deepEqual(moved.tiles, [
    {from:0,to:0,value:2}, {from:1,to:0,value:2},
    {from:2,to:1,value:4}, {from:3,to:1,value:4}
  ]);
  assert.deepEqual(moved.merged,[0,1]);
  const result = moveGame({...newGame(),board:original},'left',()=>0);
  assert.equal(result.animation.spawned,2);
  assert.equal(result.game.board[result.animation.spawned],2);
});
