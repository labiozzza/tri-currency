import assert from 'node:assert/strict';
import * as E from './legacy-fixture.mjs';
const p=(g,i=0)=>E.levelInfo(g).pads[i];
const snapshot=g=>JSON.stringify(g);
function staged(g){g.status='wave';g.wave=1;g.waveTick=0;g.queue=[{at:10000,type:'goblin'}];g.cursor=0;return g}
function foe(g,pad,type='goblin',hp=206){
 let distance=Infinity,best;
 for(let j=0;j<=500;j++){
  const d=E.pathLength(g.level)*j/500,[x,y]=E.pointOnPath(g.level,d),ds=Math.hypot(pad.x-x,pad.y-y);
  if(ds<distance){distance=ds;best={d,x,y}}
 }
 return {id:++g.serial,type,...best,hp,maxHp:hp,slow:0,held:false,pose:'run',hitUntil:0};
}
const live=(g,id)=>g.units.find(u=>u.heroId===id);
const event=(g,kind,type)=>g.combat.findLast(e=>e.kind===kind&&e.type===type);
const until=(g,f,limit=1280)=>{for(let i=0;i<limit&&!f();i++)E.step(g);assert(f(),'timed condition did not occur')};
assert.deepEqual(E.unlocks(0),{towers:['archer'],heroes:[],heroSlots:0});
for(const [k,l] of Object.entries(E.TOWER_UNLOCKS)){
 assert(E.unlocks(l-1).towers.includes(k));if(l>1)assert(!E.unlocks(l-2).towers.includes(k));
}
for(const [k,l] of Object.entries(E.HERO_UNLOCKS)){assert(!E.unlocks(l-2).heroes.includes(k));assert(E.unlocks(l-1).heroes.includes(k))}
assert.equal(E.unlocks(7).heroSlots,1);assert.equal(E.unlocks(15).heroSlots,2);assert.equal(E.unlocks(29).heroSlots,3);
{
 const r=E.newRoster(),g=E.newGame(0,r);
 assert(!E.buy(g,p(g).id,'sun'));assert(!E.deployWarrior(g,r,r.heroes[0].id,p(g).id));
 const old=JSON.parse(snapshot(g));delete old.ruleset;delete old.heroPaid;delete old.heroCooldowns;
 const save=E.restore(old);assert.equal(E.unlocks(save).heroSlots,3);assert(E.buy(save,p(save).id,'sun'));
 const h=r.heroes[0];assert(E.deployWarrior(save,r,h.id,p(save,1).id));
 const serialized=JSON.parse(snapshot(save));serialized.heroDeploys[0].name='Руна';serialized.units[0].heroName='Руна';
 const fixed=E.restore(serialized);assert.equal(fixed.heroDeploys[0].name,'Свят');assert.equal(fixed.units[0].heroName,'Свят');
}
{
 const r=E.newRoster();r.heroes=r.heroes.filter(h=>h.type!=='kisa');
 const starter=r.heroes[0];starter.name='Руна';starter.xp=145;starter.level=3;starter.skills.power=1;
 r.heroes[1].name='Личный позывной';r.renown=900;
 while(r.heroes.length<12)assert(E.recruitWarrior(r,'ranger'));
 const after=E.restoreRoster(JSON.stringify(r));assert.equal(after.heroes.length,13);
 assert.equal(after.heroes[0].name,'Свят');assert.equal(after.heroes[0].xp,145);assert.equal(after.heroes[0].skills.power,1);
 assert.equal(after.heroes[1].name,'Личный позывной');assert.equal(after.heroes.at(-1).type,'kisa');
 assert.deepEqual(E.restoreRoster(JSON.stringify(after)),after);
}
{
 const g=E.newGame(29),r=E.newRoster(),[id,_,kisa]=[r.heroes[0].id,r.heroes[1].id,r.heroes[3].id];
 assert(E.setSquad(r,[id,kisa]));assert(E.deployWarrior(g,r,id,p(g,0).id));assert(E.deployWarrior(g,r,kisa,p(g,1).id));
 assert(!E.canSummonKisa(g));staged(g);
 const u=live(g,id),ox=u.x,oy=u.y,goal=p(g,6);
 assert(!E.moveWarrior(g,id,p(g,1).id));assert(E.moveWarrior(g,id,goal.id));assert(!E.moveWarrior(g,kisa,goal.id));
 assert.equal(live(g,id).x,ox);assert.equal(live(g,id).y,oy);
 E.step(g);assert(Math.hypot(u.x-ox,u.y-oy)>0&&Math.hypot(u.x-ox,u.y-oy)<7);
 const saved=E.restore(snapshot(g));E.step(g,9);E.step(saved,9);assert.deepEqual(saved,g);
 until(g,()=>!g.heroDeploys[0].order);assert.equal(u.x,goal.x);assert.equal(u.y,goal.y);
 assert(!E.moveWarrior(g,id,p(g,3).id));
 assert(E.moveWarrior(g,kisa,p(g,7).id));E.step(g,10);
 assert(E.withdrawWarrior(g,kisa));assert(live(g,kisa));assert.equal(g.heroDeploys[1].order,'withdraw');
 until(g,()=>!live(g,kisa));assert(g.heroCooldowns[kisa]>g.ticks);assert(!E.deployWarrior(g,r,kisa,p(g,2).id));
 E.step(g,362);assert(E.deployWarrior(g,r,kisa,p(g,2).id));assert.equal(g.units.filter(u=>u.heroId===kisa).length,1);
}
{
 const g=E.newGame(29);
 const monkPad=E.levelInfo(g).pads.find(v=>!v.allowed),near=E.levelInfo(g).pads.find(v=>!v.allowed&&v.id!==monkPad.id&&Math.hypot(monkPad.x-v.x,monkPad.y-v.y)<145);
 const second=E.levelInfo(g).pads.find(v=>!v.allowed&&v.id!==monkPad.id&&v.id!==near.id);
 assert(second);assert(E.buy(g,monkPad.id,'monkBarracks'));assert(E.buy(g,near.id,'barracks'));assert(E.buy(g,second.id,'monkBarracks'));
 staged(g);E.step(g,180);
 const monk=g.units.find(u=>u.type==='monk'),ally=g.units.find(u=>u.type==='guard');const other=g.units.find(u=>u.type==="monk"&&u.id!==monk.id);other.x=monk.x-8;other.y=monk.y+10;ally.x=monk.x+24;ally.y=monk.y;ally.hp=ally.maxHp*.20;
 g.enemies.push(foe(g,monkPad));
 until(g,()=>g.shots.some(s=>s.type==='monk-heal'));
 const shot=g.shots.find(s=>s.type==='monk-heal');assert.equal(g.shots.filter(s=>s.type==='monk-heal'&&s.targetId===ally.id).length,1);assert.equal(shot.targetId,ally.id);assert(!event(g,'heal','monk-heal'));
 const saved=E.restore(snapshot(g));assert.deepEqual(saved,g);
 const n=shot.hit-g.ticks;E.step(g,n);E.step(saved,n);assert.deepEqual(saved,g);
 const healed=event(g,'heal','monk-heal');assert(healed&&healed.healing>0&&healed.healing<=E.towerStats('monkBarracks',1).heal);assert.equal(healed.hit,g.ticks);assert(g.events.includes('heal'));assert(ally.hp<=ally.maxHp);assert.equal(ally.healedUntil,g.ticks+84);
 ally.hp=ally.maxHp;until(g,()=>!!event(g,'release','monk'),700);
}
{
 const g=E.newGame(29),p1=E.levelInfo(g).pads.find(v=>!v.allowed);assert(E.buy(g,p1.id,'archerBarracks'));staged(g);E.step(g,180);
 g.enemies=[foe(g,p1,'bat')];
 until(g,()=>!!event(g,'impact','archer-recruit'));assert(event(g,'release','archer-recruit'));
}
for(const [i,h] of E.newRoster().heroes.entries()){
 const r=E.newRoster(),g=E.newGame(29,r);assert(E.setSquad(r,[h.id]));assert(E.deployWarrior(g,r,h.id,p(g).id));
 assert(!E.castUltimate(g,h.id));staged(g);const u=live(g,h.id);
 for(let j=0;j<3;j++)g.enemies.push(foe(g,u,j===1?'bat':'goblin',600));
 assert(E.ultimateInfo(g,h.id).available);assert(E.castUltimate(g,h.id));assert(!E.castUltimate(g,h.id));
 const meta=E.ULTIMATES[h.type],cast=event(g,'ultimate','ultimate-'+h.type);
 assert.equal(E.ultimateInfo(g,h.id).remaining,meta.cooldown);assert(cast&&cast.hit>g.ticks);
 const restored=E.restore(snapshot(g));assert.deepEqual(restored,g);
 const dt=cast.hit-g.ticks;E.step(g,dt);E.step(restored,dt);assert.deepEqual(restored,g);
 assert(event(g,'ultimate-impact','ultimate-'+h.type));
 if(i===0){assert.equal(g.units.filter(x=>x.temp).length,2);assert(g.units.filter(x=>x.temp).every(x=>Math.hypot(x.x-u.x,x.y-u.y)<35));E.step(g,440);assert(!g.units.some(x=>x.temp));}
 if(i===1)assert(g.shots.some(s=>s.type==='ranger-volley'));
 if(i===2)assert(g.enemies.some(e=>e.slow>20));
 if(i===3)assert(g.ward?.until>g.ticks);
 assert(!E.ultimateInfo(g,h.id).available);
}
// A free win on the first stage is a regression: poor single-tower defense
// cannot carry three waves even though the normal staged solution can.
for(const id of [1,2,3]){
 const g=E.newGame(id-1),p1=E.levelInfo(g).pads[0];assert(E.buy(g,p1.id,'archer'));
 while(g.status==='ready'){assert(E.startWave(g));let guard=0;while(g.status==='wave'&&guard++<220)E.step(g,60);}
 assert.equal(g.status,'lost','one unupgraded archer must not auto-win early stage '+id);
}
for(const id of [8,14,26,50,100]){
 const r=E.newRoster(),g=E.newGame(id-1,r),gate=E.unlocks(g),selected=r.heroes.filter(h=>gate.heroes.includes(h.type)).slice(0,gate.heroSlots);
 assert(E.setSquad(r,selected.map(h=>h.id)));selected.forEach((h,i)=>assert(E.deployWarrior(g,r,h.id,p(g,i+3).id)));
 while(g.status==='ready'){
  assert(E.startWave(g));let guard=0;
  while(g.status==='wave'&&guard++<220){if(g.enemies.length)for(const h of selected)E.castUltimate(g,h.id);E.step(g,60);}
 }
 assert.equal(g.status,'lost','heroes alone must not beat representative level '+id);console.log('Hero-only correctly lost on stage',id,'at wave',g.wave);
}
console.log('PASS TD100 unlocks and migration, commanded movement/reservation/withdraw/redeploy, monks heal on impact or fire, archer ranged vs bats, 4 cooldown ultimates and representative hero-only failures');
