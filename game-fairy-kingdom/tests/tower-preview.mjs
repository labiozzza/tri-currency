import assert from 'node:assert/strict';
import * as E from './legacy-fixture.mjs';
const legacy=process.env.TD_BASELINE?await import(process.env.TD_BASELINE):null;
const same=(old,next)=>assert.deepEqual(next,old);
assert.equal(E.towerStats('bad',2),null);
assert.equal(E.towerStats('archer',4),null);
assert.equal(E.previewUpgrade(E.newGame(0),'nil'),null);
const rows=[];
function setup(M,type,rank){
 const g=M.newGame(49);delete g.branchRules;delete g.layoutVersion;const pads=M.levelInfo(g).pads.filter(p=>!p.allowed||p.allowed.includes(type));
 const sample=Array.from({length:96},(_,i)=>M.pointOnPath(g.level,M.pathLength(g.level)*i/95));
 const best=p=>sample.filter(q=>Math.hypot(q[0]-p.x,q[1]-p.y)<120).length;
 const pad=pads.sort((a,b)=>best(b)-best(a))[0].id;
 g.gold=4000;
 assert(M.buy(g,pad,type));
 for(let r=1;r<rank;r++)assert(M.upgrade(g,pad));
 return [g,pad];
}
for(const [type,m] of Object.entries(E.TOWERS))for(const rank of [1,2,3]){
 const [g,pad]=setup(E,type,rank),before=JSON.stringify(g),info=E.previewUpgrade(g,pad),st=E.towerStats(type,rank);
 assert.equal(JSON.stringify(g),before);same(st,info.current);assert.equal(info.rank,rank);
 if(rank<3){assert(info.affordable);const next=info.next||info.choices.find(x=>x.id==='legacy')?.next||info.choices[0].next;assert(next.damage>st.damage);assert(next.range>=st.range);assert.equal(info.cost,E.upgradeCost(type,rank));assert.equal(info.nextRank,rank+1)}
 else{assert(info.next===null&&info.nextRank===null&&!info.affordable&&info.cost===0)}
 const copy=JSON.parse(before),funds=copy.gold;assert(E.sell(copy,pad));assert.equal(copy.gold-funds,info.sellValue);
 if(m.unit){
  assert(st.kind==='summon');assert.equal(st.squadSize,3);assert.equal(st.spawnStagger,12);assert.equal(st.hp,E.UNITS[m.unit].hp*[1,1.54,2.25][rank-1]*.43);
  assert.equal(st.reach,E.UNITS[m.unit].reach);
 }else{
  assert(st.kind==='shot'&&st.targetAir);
  assert.equal(st.interval,Math.round(m.interval*[1,.92,.81][rank-1]));
 }
 if(type==='monkBarracks')assert.equal(st.heal,Math.round([17,25,36][rank-1]*.43));
 if(type==='crystal')assert.equal(st.area,[47,55,63][rank-1]);
 if(legacy){
  const [old]=setup(legacy,type,rank);same(old,g);assert(E.startWave(g));assert(legacy.startWave(old));
  if(m.unit){E.step(g,25);const u=g.units.filter(u=>u.owner===g.towers[0].id);assert.equal(u.length,3);assert(u.every(u=>u.maxHp===st.hp));}
  else while(g.status==='wave'){E.step(g,41);legacy.step(old,41);same(old,g);}
 }
 rows.push(type+' '+rank);
}
console.log('PASS 24 exact tower stat, UI preview and sale cases'+(legacy?', legacy unchanged shooting waves and exact new summoned member stats':''));
