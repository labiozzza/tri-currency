import test from 'node:test';
import assert from 'node:assert/strict';
import { slideLine, slide, spawn, canMove, newGame, moveGame, validGame, restoreGame, MODES, modeKey, isOver, FREEZE_TURNS } from '../src/game.js';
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


test('2 and 4 spawn with 90/10 distribution, including both initial seeds', () => {
  const values = Array.from({length:100},(_,i) => {
    const aa = [0,i/100];
    return spawn(Array(16).fill(0),()=>aa.shift())[0];
  });
  assert.equal(values.filter(v=>v===2).length,90);
  assert.equal(values.filter(v=>v===4).length,10);
  const r=[0,.05,.9,.95];
  const g=newGame(0,()=>r.shift());
  assert.deepEqual(g.board.filter(Boolean).sort(),[2,4]);
  const m=moveGame({...g,board:[2,2,...Array(14).fill(0)]},'left',(()=>{const v=[0,.95];return()=>v.shift()})());
  assert.equal(m.game.board[m.animation.spawned],4);
});
test('difficulty board sizes, targets, and records are independent', () => {
  for (const [mode,{size,goal}] of Object.entries(MODES)) {
    const g=newGame(13,()=>0,mode);
    assert.equal(g.board.length,size*size); assert.equal(g.board.filter(Boolean).length,2);
    assert.equal(g.frozen.length,size*size); assert.ok(!g.frozen.some(Boolean));
    assert.equal(validGame(g,mode),true);
    assert.equal(validGame(g,mode==='classic'?'super':'classic'),false);
    const win=moveGame({...g,board:[goal/2,goal/2,...Array(size*size-2).fill(0)]},'left',()=>0);
    assert.equal(win.game.score,goal); assert.equal(win.game.best,goal);
    assert.equal(win.game.won,true); assert.equal(moveGame(win.game,'down').changed,false);
    const reset=newGame(win.game.best,()=>0,mode); assert.equal(reset.best,goal); assert.equal(reset.score,0);
  }
  assert.equal(new Set(Object.keys(MODES).map(modeKey)).size,3);
});
test('legacy classic migrates exactly without rerolling board, score or win status', () => {
  const saved={version:1,board:[8,4,2,0,...Array(12).fill(0)],score:24,best:99,won:true,continuing:true,over:false};
  const v2=restoreGame(saved,'classic',()=>{throw Error('must not reroll')});
  assert.equal(v2.version,2); assert.equal(v2.mode,'classic');assert.equal(v2.turns,0);
  assert.deepEqual(v2.frozen,Array(16).fill(0));
  for(const key of Object.keys(saved).filter(k=>k!=='version')) assert.deepEqual(v2[key],saved[key]);
  assert.equal(restoreGame(v2,'classic'),v2);
});
test('ice blocks sliding and merging in both axes and all directions', () => {
  const b=[2,0,2,2,0,2,...Array(30).fill(0)], f=Array(36).fill(0);f[2]=3;
  assert.deepEqual(slide(b,'left',f).board.slice(0,6),[2,0,2,4,0,0]);
  assert.deepEqual(slide(b,'right',f).board.slice(0,6),[0,2,2,0,0,4]);
  for (const direction of ['left','right','up','down']) {
    const m=slide(b,direction,f);assert.equal(m.board[2],2);assert.ok(!m.merged.includes(2));
    assert.equal(m.tiles.find(t=>t.from===2).to,2);
  }
  const vertical=Array(36).fill(0);vertical[0]=2;vertical[6]=2;vertical[12]=2;vertical[18]=2;
  const vf=Array(36).fill(0);vf[6]=3;
  assert.deepEqual([0,6,12,18,24,30].map(i=>slide(vertical,'up',vf).board[i]),[2,2,4,0,0,0]);
});
test('one frozen tile spawns after five successful moves, then thaws in three; no move no tick', () => {
  let g={...newGame(0,()=>0,'hyper'),turns:4,board:[2,2,...Array(34).fill(0)]};
  const move=moveGame(g,'left',()=>0);g=move.game;
  assert.equal(g.turns,5);assert.equal(g.frozen[move.animation.spawned],FREEZE_TURNS);
  assert.equal(g.frozen.filter(Boolean).length,1);
  const no=moveGame(g,'up',()=>{throw Error('unchanged must not spawn')});
  assert.equal(no.changed,false);assert.deepEqual(no.game.frozen,g.frozen);
  const frozenIndex=move.animation.spawned;
  for (let n=2;n>=0;n--) {
    const candidate=['down','right','up','left'].map(d=>moveGame(g,d,()=>0)).find(m=>m.changed);
    assert.ok(candidate);g=candidate.game;assert.equal(g.frozen[frozenIndex],n);
  }
  assert.equal(g.turns,8);
});
test('ice-only deadlock permits wait swipes until thaw, truly stuck board loses', () => {
  const b=Array.from({length:36},(_,i)=>(Math.floor(i/6)+i%6)%2===0?2:4);
  b[1]=2; const f=Array(36).fill(0);f[1]=3;
  assert.equal(canMove(b,f),false);assert.equal(canMove(b),true);assert.equal(isOver(b,f),false);
  let g={...newGame(0,()=>0,'hyper'),board:b,frozen:f,turns:5};
  for(let n=2;n>=0;n--) {
    const m=moveGame(g,'left',()=>{throw Error('waiting must not spawn')});
    assert.equal(m.waited,true);assert.equal(m.changed,true);g=m.game;
    assert.equal(g.frozen[1],n);assert.deepEqual(g.board,b);assert.equal(g.turns,5);
    assert.equal(g.over,false);
  }
  assert.equal(moveGame(g,'left',()=>0).game.score,4);
  const stuck=Array.from({length:36},(_,i)=>(Math.floor(i/6)+i%6)%2===0?2:4);
  assert.equal(isOver(stuck,f),true);
});
