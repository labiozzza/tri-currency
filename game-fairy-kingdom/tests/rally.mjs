import assert from 'node:assert/strict';
import * as E from './legacy-fixture.mjs';
const original=process.env.TD_BASELINE?await import(process.env.TD_BASELINE):null;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const positions=(g,radial=0)=>E.levelInfo(g).pads.filter(p=>!p.allowed).sort((a,b)=>dist(a,{x:300+radial,y:320})-dist(b,{x:300+radial,y:320}));
function create(M=E){const g=M.newGame(49);g.gold=5000;return g}
function stage(g){g.status='wave';g.wave=1;g.queue=[{at:30000,type:'goblin'}];return g}
function point(g,p,skip=0){const a=E.rallyInfo(g,p);
 for(let offset=0;offset<24;offset++){
  const t=(offset+skip)*Math.PI/12,x=Math.round(a.originX+Math.cos(t)*a.range*.84),y=Math.round(a.originY+Math.sin(t)*a.range*.84);
  if(E.canRally(g,p,x,y)&&dist({x,y},{x:a.defaultX,y:a.defaultY})>25)return {x,y};
 }
 throw Error('fixture could not find rally point');
}
function until(g,p,limit=400){for(let i=0;i<limit&&!p();i++)E.step(g);assert(p(),'rally never arrived');}
const spawners=Object.keys(E.TOWERS).filter(type=>E.TOWERS[type].unit);
for(const type of spawners)for(const branch of [null,...Object.keys(E.TOWER_BRANCHES[type])]){
 const g=create(),p=positions(g)[0],q=positions(g)[3],r=E.newRoster();
 assert(E.buy(g,p.id,type));assert(E.buy(g,q.id,'barracks'));
 if(branch)assert(E.upgrade(g,p.id,branch));
 // A placed hero and other tower cannot be reset by an order to an unrelated unit.
 const h=r.heroes[0].id;assert(E.deployWarrior(g,r,h,positions(g)[7].id));
 const a=E.rallyInfo(g,p.id),dest=point(g,p.id);
 assert(!a.custom&&a.x===a.defaultX&&a.y===a.defaultY);
 assert(!E.setRally(g,p.id,0,0));assert(!E.setRally(g,p.id,NaN,80));assert(!E.setRally(g,p.id,q.x,q.y));
 assert(!E.canRally(g,p.id,a.originX+a.range+1,a.originY));
 stage(g);E.step(g,180);
 const unit=g.units.find(u=>u.owner===g.towers[0].id),sib=g.units.find(u=>u.owner===g.towers[1].id),x=unit.x,y=unit.y;
 assert(E.setRally(g,p.id,dest.x,dest.y));assert.equal(unit.x,x);assert.equal(unit.y,y);
 assert.equal(unit.pose,'run');assert(!sib.rallyMoving);
 assert(!g.units.find(u=>u.heroId===h).rallyMoving);
 assert(E.rallyInfo(g,p.id).custom);assert(!E.resetRally(g,q.id));
 E.step(g);assert(dist(unit,{x,y})>0&&dist(unit,{x,y})<6);
 let migrated=E.restore(JSON.stringify(g));assert.deepEqual(migrated,g);E.step(migrated,8);E.step(g,8);assert.deepEqual(migrated,g);
 until(g,()=>!unit.rallyMoving);assert(dist(unit,dest)<.035);
 // Rank increases keep the position. Neither disengagement nor cooldown
 // placing/resetting can manufacture a second unit.
 if(branch){assert(E.upgrade(g,p.id));assert.equal(E.rallyInfo(g,p.id).x,dest.x);}
 const cooldown=[...g.towers[0].squad],id=unit.id,owner=g.towers[0].id;
 assert(E.resetRally(g,p.id));assert.deepEqual(g.towers[0].squad,cooldown);assert.equal(unit.id,id);
 assert(unit.rallyMoving);assert(!E.rallyInfo(g,p.id).custom);assert(!E.resetRally(g,p.id));
 until(g,()=>!unit.rallyMoving);
 assert(dist(unit,{x:a.defaultX,y:a.defaultY})<.035);
 assert(E.setRally(g,p.id,dest.x,dest.y));unit.hp=0;E.step(g);
 assert(g.units.every(u=>u.id!==id));const before=g.towers[0].squad[0]-g.ticks;
 if(before>1){E.step(g,before-1);assert(!g.units.some(u=>u.owner===owner&&u.slot===0),'rally skips normal respawn delay')}
 until(g,()=>g.units.some(u=>u.owner===owner&&u.slot===0),before+2);
 const born=g.units.find(u=>u.owner===owner&&u.slot===0);assert.notEqual(born.id,id);assert(born.rallyMoving);assert(dist(born,{x:p.x,y:p.y})<6);
 until(g,()=>!born.rallyMoving);assert(dist(born,dest)<.035);
 assert.equal(g.units.filter(u=>u.owner===owner).length,3);
}
{
 const g=create(),p=positions(g)[0];assert(E.buy(g,p.id,'archer'));
 assert.equal(E.rallyInfo(g,p.id),null);assert.equal(E.setRally(g,p.id,p.x,p.y),false);
}
{
 const g=create(),p=positions(g)[0];assert(E.buy(g,p.id,'barracks'));assert(E.upgrade(g,p.id,'shield'));
 const t=g.towers[0],r=E.rallyInfo(g,p.id),samples=Array.from({length:240},(_,i)=>{const d=i*E.pathLength(g.level)/240,[x,y]=E.pointOnPath(g.level,d);return {d,x,y};});
 const both=samples.map(a=>[a,samples.find(b=>dist(b,{x:r.defaultX,y:r.defaultY})>122&&dist(a,b)<63)])
  .find(([a,b])=>b&&E.canRally(g,p.id,a.x,a.y));
 assert(both,'expected a choke area outside the original patrol');const [spot,foe]=both;
 assert(E.setRally(g,p.id,spot.x,spot.y));stage(g);E.step(g);
 const u=g.units[0];until(g,()=>!u.rallyMoving);
 g.enemies.push({id:++g.serial,type:'goblin',x:foe.x,y:foe.y,d:foe.d,hp:490,maxHp:490,slow:0,held:false,pose:'run',hitUntil:0});
 until(g,()=>g.combat.some(e=>e.kind==='impact'&&e.type==='shieldguard'),400);
 g.enemies=[];until(g,()=>dist(u,E.rallyInfo(g,p.id))<.035,300);
}
if(original)for(const type of [...spawners,'archer','sun','crystal']){
 for(const branch of [null,...Object.keys(E.TOWER_BRANCHES[type])]){
  const old=create(original),p=positions(old)[0];
  assert(original.buy(old,p.id,type));if(branch)assert(original.upgrade(old,p.id,branch));assert(original.startWave(old));
  const migrated=E.restore(JSON.stringify(old));assert.deepEqual(migrated,old);
  if(E.TOWERS[type].unit){E.step(migrated,45);const m=migrated.units.filter(u=>u.owner===migrated.towers[0].id);assert(!migrated.towers[0].rally);assert.equal(m.length,3);assert.equal(new Set(m.map(u=>u.slot)).size,3);}
  else for(let i=0;i<25;i++){E.step(migrated,43);original.step(old,43);assert.deepEqual(migrated,old,'untouched shooting fixture must behave exactly as original');}
 }
}
console.log('PASS all 15 summon archetypes, live/new/reset/independent/custom engagement, exact cooldown/rank and save/restore; untouched shooting battles identical; original summoning saves expand on the schedule');
