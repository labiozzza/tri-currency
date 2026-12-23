import assert from 'node:assert/strict';
import * as E from './legacy-fixture.mjs';
const O=process.env.TD_BASELINE?await import(process.env.TD_BASELINE):null;
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const p=(g,type)=>E.levelInfo(g).pads.filter(p=>!p.allowed||p.allowed.includes(type)).sort((a,b)=>Math.hypot(a.x-270,a.y-300)-Math.hypot(b.x-270,b.y-300))[0];
function exact(g,point,type='goblin',hp=2000){
 let best=[Infinity,0,0,0];for(let d=50;d<E.pathLength(g.level)-80;d+=2){const [x,y]=E.pointOnPath(g.level,d),q=near(point,{x,y});if(q<best[0])best=[q,d,x,y];}
 return {id:++g.serial,type,d:best[1],x:best[2],y:best[3],hp,maxHp:hp,slow:0,held:false,pose:'run',hitUntil:0};
}
const work=()=>{const g=E.newGame(49);g.gold=2000;return g};
const until=(g,condition,limit=430)=>{let i=0;while(!condition()&&i++<limit)E.step(g);return condition()};
const stage=g=>{g.status='wave';g.wave=1;g.queue=[{at:30000,type:'goblin'}];return g};
const specs=[];
for(const [kind,paths] of Object.entries(E.TOWER_BRANCHES)){
 assert.equal(Object.values(paths).length,2);
 for(const b of Object.values(paths)){
  const g=work(),pad=p(g,kind);assert(E.buy(g,pad.id,kind));
  const before=JSON.stringify(g),offer=E.previewUpgrade(g,pad.id);
  assert.equal(JSON.stringify(g),before);assert.equal(offer.choices.length,2);assert.equal(offer.next,null);
  const match=offer.choices.find(x=>x.id===b.id);assert(match&&match.affordable&&match.cost===E.upgradeCost(kind,1));
  assert(!E.upgrade(g,pad.id));assert(!E.upgrade(g,pad.id,'legacy'));assert(!E.upgrade(g,pad.id,'unknown'));
  assert(E.upgrade(g,pad.id,b.id));assert.equal(g.towers[0].branch,b.id);
  assert.deepEqual(E.towerStats(kind,2,b.id),match.next);
  assert.equal(E.previewUpgrade(g,pad.id).choices.length,0);
  assert(!E.upgrade(g,pad.id,Object.keys(paths).find(x=>x!==b.id)));
  assert(E.upgrade(g,pad.id));
  assert.deepEqual(E.restore(JSON.stringify(g)),g);
  assert.equal(E.previewUpgrade(g,pad.id).next,null);
  stage(g);const e=exact(g,pad),q=exact(g,pad);
  q.d=e.d-1;g.enemies=[e,q];
  const tank={id:++g.serial,owner:0,type:'guard',temp:true,x:pad.x+36,y:pad.y+30,ax:pad.x+36,ay:pad.y+30,hp:52,maxHp:52,expires:1000};
  g.units.push(tank);
  const expected=b.unit||b.towerSprite;
  assert(until(g,()=>g.combat.some(x=>x.kind==='impact'&&x.type===expected)),`Does real ${kind}/${b.id} hit?`);
  const impacts=g.combat.filter(x=>x.kind==='impact'&&x.type===expected);
  assert(impacts.every(x=>x.damage>0));assert.equal(g.combat.find(x=>x.type===expected).kind,'windup');
  if(b.unit){const u=g.units.find(v=>v.type===b.unit);assert(u,`${b.unit} actually spawned`);assert.equal(u.maxHp,E.towerStats(kind,3,b.id).hp);}
  specs.push([kind,b.id,impacts.length,Math.round(impacts[0].damage*100)/100]);
 }
}
for(const [kind,ids] of Object.entries(E.TOWER_BRANCHES)){
 const [left,right]=Object.keys(ids).map(id=>E.towerStats(kind,3,id));
 assert(['damage','interval','range','area','slow','hp','reach','respawn','heal','healRange','block','penetration'].filter(k=>left[k]!==right[k]).length>=2);
}
assert(E.towerStats('archer',3,'rapid').interval<E.towerStats('archer',3,'longshot').interval);
assert(E.towerStats('archer',3,'longshot').range>E.towerStats('archer',3,'rapid').range);
assert(E.towerStats('crystal',3,'frost').slow>E.towerStats('crystal',3,'burst').slow);
assert(E.towerStats('sun',3,'nova').area>0&&E.towerStats('sun',3,'beam').penetration>.82);
assert(E.towerStats('monkBarracks',3,'healer').heal>E.towerStats('monkBarracks',3,'caster').heal);
for(const id of ['healer','caster']){
 const g=work(),pad=p(g,'monkBarracks');
 assert(E.buy(g,pad.id,'monkBarracks'));assert(E.upgrade(g,pad.id,id));stage(g);E.step(g);
 const guard=E.levelInfo(g).pads.filter(p=>p.id!==pad.id&&(!p.allowed||p.allowed.includes('barracks'))).sort((a,b)=>near(a,pad)-near(b,pad))[0];
 assert(E.buy(g,guard.id,'barracks'));E.step(g);
 const wounded=g.units.find(u=>u.type==='guard'),monk=g.units.find(u=>u.type===id+'-monk');
 wounded.x=monk.x+18;wounded.y=monk.y;wounded.hp=12;
 assert(until(g,()=>g.shots.some(s=>s.healing&&s.targetId===wounded.id)));
 const shot=g.shots.find(s=>s.healing&&s.targetId===wounded.id),original=E.restore(JSON.stringify(g));
 assert.deepEqual(original,g);assert(!g.combat.some(e=>e.kind==='heal'));
 const before=wounded.hp;
 E.step(original,shot.hit-g.ticks);E.step(g,shot.hit-g.ticks);
 assert.deepEqual(original,g);assert(wounded.hp>before);
 assert(g.combat.some(e=>e.kind==='heal'&&e.type===id+'-monk-heal'&&e.healing===E.towerStats('monkBarracks',2,id).heal));
}
if(O)for(const type of Object.keys(E.TOWERS))for(const rank of [1,2,3]){
 const old=O.newGame(49),pad=p(old,type);delete old.branchRules;old.gold=2000;
 assert(O.buy(old,pad.id,type));for(let i=1;i<rank;i++)assert(O.upgrade(old,pad.id));
 O.startWave(old);O.step(old,115);
 const migrated=E.restore(JSON.stringify(old));
 if(E.TOWERS[type].unit){
  const first=old.units.find(u=>u.owner===old.towers[0].id);
  if(first){const actual=migrated.units.find(u=>u.id===first.id);assert(actual);assert.deepEqual(actual,{...first,slot:0});}
  E.step(migrated,32);assert.equal(migrated.units.filter(u=>u.owner===migrated.towers[0].id).length,3);
 }else{
  assert.deepEqual(migrated,old,'no saved legacy stats/units/IDs changed');
  for(let t=0;t<18;t++){E.step(migrated,35);O.step(old,35);assert.deepEqual(migrated,old,'exact legacy wave state and timing');}
 }
 if(rank===2&&migrated.status==='wave'){
  const preview=E.previewUpgrade(migrated,pad.id);assert.equal(preview.choices.length,3);assert(preview.choices.some(c=>c.id==='legacy'));
  assert(E.upgrade(migrated,pad.id,'legacy'));
 }
}
console.table(specs);
console.log('PASS 16 branches with real actions, animation events, preserved choices, exact legacy tests, 2 distinct priority healers and 3-rank save compatibility');
