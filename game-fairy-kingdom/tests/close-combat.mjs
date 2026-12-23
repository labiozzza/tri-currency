import A from 'node:assert/strict';
import * as E from './legacy-fixture.mjs';
const pos=g=>E.levelInfo(g).pads.find(p=>!p.allowed);
function begin(g){g.status='wave';g.wave=1;g.queue=[{at:30000,type:'goblin'}];return g}
function makeEnemy(g,d,kind='goblin',hp=2000){const [x,y]=E.pointOnPath(g.level,d);return {id:++g.serial,type:kind,x,y,d,hp,maxHp:hp,slow:0,held:false,pose:'run',hitUntil:0}}
function stand(u,g,d){[u.x,u.y]=E.pointOnPath(g.level,d);delete u.rallyMoving;}
function point(g,pad){
 let best=Infinity,result=0;
 for(let d=80;d<E.pathLength(g.level)-90;d+=2){const [x,y]=E.pointOnPath(g.level,d),q=Math.hypot(pad.x-x,pad.y-y);if(q<best){best=q;result=d}}
 return result;
}
const stamp=g=>JSON.stringify(g);
for(const [tower,path,troop] of [['barracks','shield','shieldguard'],['archerBarracks','marksman','marksman'],['archerBarracks','skirmisher','skirmisher'],['monkBarracks','healer','healer-monk'],['monkBarracks','caster','caster-monk']]){
 const g=E.newGame(49),p=pos(g);g.gold=4000;
 A(E.buy(g,p.id,tower));A(E.upgrade(g,p.id,path));begin(g);E.step(g);
 const u=g.units.find(u=>u.type===troop);A(u);
 const d=point(g,p),e=makeEnemy(g,d),second=makeEnemy(g,d+.1);stand(u,g,d);g.enemies=[e,second];const pre=u.hp;
 E.step(g);
 const held=g.enemies.find(v=>v.engagedWith===u.id),pass=g.enemies.find(v=>v!==held);
 A(held&&pass, 'one physical contact '+troop);A.equal(held.d,held===e?d:d+.1);A(pass.d>(pass===e?d:d+.1));
 A.equal(held.engageX,u.x);A.equal(held.engageY,u.y);
 A.equal(held.pose,'windup');A.equal(u.hp,pre);
 const restored=E.restore(stamp(g));A.deepEqual(restored,g);
 const actualHit=held.anim.hit,frozen=held.d;
 while(g.ticks<actualHit-1){E.step(g);E.step(restored);A.equal(u.hp,pre);A.equal(held.d,frozen);}
 E.step(g);E.step(restored);A.deepEqual(restored,g);
 const damage=g.combat.findLast(v=>v.kind==='impact'&&v.actor==='enemy'&&v.targetId===u.id);
 A(damage&&damage.damage>0);A.equal(damage.hit,actualHit);A.equal(u.hp,pre-damage.damage);
 A.equal(held.pose,'attack');
 if(troop==='shieldguard')A.equal(held.heldBy,u.id);
 else A.equal(held.heldBy,undefined);
 if(troop==='marksman'||troop.endsWith('-monk')){
  let wait=110;
  while(wait-->0&&g.enemies.some(e=>e.id===held.id)&&!g.combat.some(v=>v.kind==='release'&&v.type===troop))E.step(g);
  A(g.combat.some(v=>v.kind==='release'&&v.type===troop));
 }
 g.enemies=[held];for(const w of g.units)if(w.id!==u.id)w.rallyMoving=true;u.hp=0;
 const before=held.d;E.step(g);A(held.d>before,'corpse may not pin');A.equal(held.engagedWith,undefined);
}
for(const role of ['ranger','mystic','warden','kisa']){
 const r=E.newRoster(),g=E.newGame(49,r),h=r.heroes.find(h=>h.type===role),p=pos(g),target=E.levelInfo(g).pads.find(v=>dist(v,p)>90);
 A(E.setSquad(r,[h.id]));A(E.deployWarrior(g,r,h.id,p.id));const u=g.units[0];
 let d=point(g,p);stand(u,g,d);const e=makeEnemy(g,d);begin(g);g.enemies=[e];E.step(g);
 A.equal(e.d,d);A.equal(e.engagedWith,u.id);A(E.moveWarrior(g,h.id,target.id));E.step(g);A(e.d>d);A.equal(e.engagedWith,undefined);
}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
for(const [kind,offset] of [['boss',0],['bat',0],['goblin',55]]){
 const g=E.newGame(49),p=pos(g);g.gold=4000;A(E.buy(g,p.id,'archerBarracks'));A(E.upgrade(g,p.id,'marksman'));
 begin(g);E.step(g);const u=g.units[0],d=point(g,p);stand(u,g,d);
 const e=makeEnemy(g,d+offset,kind);g.enemies=[e];E.step(g);
 A(e.d>d+offset,kind+' / '+offset+' must not be held');A.equal(e.heldBy,undefined);
 if(offset)A.equal(e.engagedWith,undefined,'an arrow at range does not engage melee');
}
console.log('PASS ranged and melee bodily contact: zero advance, one per defender, deterministic windup/impact, hero retreat/death release, appropriate non-contact / boss / flight immunity.');
