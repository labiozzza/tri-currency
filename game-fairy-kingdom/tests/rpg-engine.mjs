import assert from 'node:assert/strict';
import {CAMPAIGN} from '../campaign.mjs';
import * as E from './legacy-fixture.mjs';
const {TOWERS,ENEMIES,WARRIORS,newGame,newSurvival,newRoster,restore,restoreRoster,buy,startWave,step,pointOnPath,pathLength,deployWarrior,awardProgress,recruitWarrior,setSquad,skillPoints,spendSkill,warriorStats,attachRosterRun}=E;
function closest(g,x,y){
 let best=[Infinity,0,[0,0]];
 for(let i=0;i<=1000;i++){const d=pathLength(g.level)*i/1000,p=pointOnPath(g.level,d),dist=(p[0]-x)**2+(p[1]-y)**2;if(dist<best[0])best=[dist,d,p]}
 return {d:best[1],x:best[2][0],y:best[2][1]};
}
function enemy(g,p,type='goblin',hp=280){
 const c=closest(g,p.x,p.y);return {id:++g.serial,type,...c,hp,maxHp:hp,slow:0,held:false,pose:'run',hitUntil:0};
}
const test=g=>{g.queue=[];g.cursor=0;g.waveTick=0;g.status='wave';g.wave=1;return g;};
{
 const g=newGame(0),p=CAMPAIGN[0].pads[4];assert(buy(g,p.id,'archer'));
 const e=enemy(g,p);g.enemies=[e];test(g);const hp=e.hp;
 step(g);assert.equal(g.towers[0].pose,'windup');assert.equal(g.shots.length,0);assert.equal(e.hp,hp);
 const ready=g.combat.at(-1);assert.equal(ready.kind,'windup');assert.equal(ready.targetId,e.id);
 while(!g.shots.length){step(g);assert.equal(e.hp,hp);assert(g.ticks<18)}
 const projectile=g.shots[0],release=g.combat.at(-1);assert.equal(release.kind,'release');assert.equal(e.hp,hp);
 assert(projectile.hit>g.ticks);assert.equal(projectile.progress,0);assert.equal(projectile.targetId,e.id);
 const restarted=restore(JSON.stringify(g));assert.deepEqual(restarted,g);
 for(let t=g.ticks+1;t<projectile.hit;t++){step(g);step(restarted);assert.equal(e.hp,hp);assert(g.shots[0].progress>0);}
 step(g);step(restarted);assert.deepEqual(restarted,g);assert(e.hp<hp);
 const impact=g.combat.at(-1);assert.equal(impact.kind,'impact');assert.equal(impact.actor,'tower');assert.equal(impact.hit,g.ticks);assert(Math.abs(impact.damage-(hp-e.hp))<1e-10);
}
{
 const g=newGame(2),p=CAMPAIGN[2].pads[4];assert(buy(g,p.id,'barracks'));
 const e=enemy(g,p);g.enemies=[e];test(g);
 let strike,retaliation,attackFrame,guard;
 for(let t=0;t<180;t++){
  const oldHp=e.hp,oldGuard=g.units[0]?.hp;
  step(g);
  guard=g.units[0];
  if(guard?.pose==='windup')attackFrame=true;
  const events=g.combat.filter(v=>v.hit===g.ticks&&v.kind==='impact');
  if(e.hp<oldHp){strike=events.find(v=>v.actor==='unit');assert(strike);assert.equal(strike.targetId,e.id)}
  if(oldGuard!=null&&guard?.hp<oldGuard){retaliation=events.find(v=>v.actor==='enemy');assert(retaliation);assert.equal(retaliation.targetId,guard.id)}
  if(strike&&retaliation)break;
 }
 assert(attackFrame&&strike&&retaliation);
 assert(!g.combat.some(v=>v.kind==='release'&&v.actor==='unit'));
}
{
 const r=newRoster(),g=newGame(29,r),p=CAMPAIGN[g.level].pads;
 assert.equal(r.heroes.length,4);assert.equal(new Set(r.heroes.map(h=>h.type)).size,4);assert.equal(g.mode,'campaign');
 assert(deployWarrior(g,r,r.squad[0],p[4].id));
 assert(!deployWarrior(g,r,r.squad[0],p[5].id));assert(!deployWarrior(g,r,r.squad[1],p[4].id));
 assert(deployWarrior(g,r,r.squad[1],p[5].id));assert(deployWarrior(g,r,r.squad[2],p[6].id));
 assert.equal(g.units.length,3);
 g.enemies=[enemy(g,p[4]),enemy(g,p[5],'bat'),enemy(g,p[6],'golem')];test(g);
 const src=new Set();
 for(let i=0;i<380&&g.status==='wave';i++){
  step(g);for(const event of g.combat)if(event.actor==='unit'&&event.kind==='impact')src.add(event.type);
  if(src.size===3)break;
 }
 assert.deepEqual([...src].sort(),['mystic','ranger','warden']);
 // Claim three clears and a victory exactly once, then restore both copies
 // and replay old outcomes to prove a duplicate never results.
 g.wave=g.cleared=3;g.status='won';const reward=awardProgress(r,g);
 assert(reward.xp>0&&reward.levels.length===3&&reward.renown>0);
 assert.equal(awardProgress(r,g).xp,0);
 const restored=restoreRoster(JSON.stringify(r)),battle=restore(JSON.stringify(g));
 assert.deepEqual(restored,r);assert.deepEqual(battle,g);assert.equal(awardProgress(restored,battle).xp,0);
 const h=restored.heroes[0],before=warriorStats(h);assert(skillPoints(h)>0);assert(spendSkill(restored,h.id,'vitality'));assert(warriorStats(h).hp>before.hp);
 assert(!spendSkill(restored,h.id,'nope'));assert(!setSquad(restored,[h.id,h.id]));assert(setSquad(restored,[h.id]));
 restored.renown=80;assert(recruitWarrior(restored,'ranger'));assert.equal(restored.heroes.length,5);assert.equal(restored.renown,44);assert(!recruitWarrior(restored,'nope'));
 const live=newGame(29,restored);assert.equal(awardProgress(restored,battle).xp,0);
 assert(deployWarrior(live,restored,h.id,p[4].id));assert.equal(live.units[0].maxHp,warriorStats(h).hp);
 live.status='lost';live.wave=1;live.ticks=300;
 const loss=awardProgress(restored,live);assert(loss.xp>0);assert.equal(awardProgress(restored,live).xp,0);
 const surv=newSurvival(1,'hard',restored);assert.notEqual(surv.runId,live.runId);assert.equal(restored.rewards.campaign.runId,live.runId);
 assert(deployWarrior(surv,restored,h.id,E.levelInfo(surv).pads[2].id));
 surv.status='lost';surv.wave=7;surv.cleared=6;surv.ticks=760;surv.kills=75;
 assert(awardProgress(restored,surv).xp>0);
 assert.deepEqual(restored.records['forest:hard'],{wave:6,kills:75,ticks:760});
 assert.equal(awardProgress(restoreRoster(JSON.stringify(restored)),restore(JSON.stringify(surv))).renown,0);
 const legacy=newGame(0);delete legacy.runId;delete legacy.combatSeq;delete legacy.combat;delete legacy.mode;delete legacy.heroDeploys;delete legacy.cleared;
 legacy.wave=2;legacy.status='ready';const migrated=restore(legacy);assert.equal(migrated.cleared,2);assert.deepEqual(migrated.heroDeploys,[]);
 assert(attachRosterRun(migrated,restored));assert.equal(awardProgress(restored,migrated).renown,0);
}
function invest(g){
 const s=E.levelInfo(g), pts=Array.from({length:75},(_,i)=>pointOnPath(g.level,i*pathLength(g.level)/74));
 const weights={archer:1.04,crystal:1.12,sun:1.20,barracks:1.07,kennel:.89,grove:.97,archerBarracks:.45,monkBarracks:.4};
 function merit(p,k,rank){return weights[k]*pts.filter(([x,y])=>Math.hypot(x-p.x,y-p.y)<TOWERS[k].range+(rank-1)*9).length;}
 for(let i=0;i<19;i++){
  const choices=[];
  for(const p of s.pads){
   const t=g.towers.find(x=>x.pad===p.id);
   if(t){
    const c=E.upgradeCost(t.type,t.rank);
    if(c&&g.gold>=c)choices.push({p:p.id,k:t.type,u:true,score:merit(p,t.type,t.rank+1)*(t.rank===1?.66:.74)*(136/c)**.34});
   } else for(const [k,d] of Object.entries(TOWERS))if(g.gold>=d.cost&&(!p.allowed||p.allowed.includes(k))){
    const n=g.towers.filter(t=>t.type===k).length,neighbor=g.towers.filter(t=>Math.hypot(t.x-p.x,t.y-p.y)<130).length;
    choices.push({p:p.id,k,score:merit(p,k,1)*.83**n*(136/d.cost)**.34/(1+neighbor*.047)});
   }
  }
  choices.sort((a,b)=>b.score-a.score);const c=choices[0];if(!c)break;
  const opts=E.previewUpgrade(g,c.p)?.choices;
  const prefer={archer:'longshot',crystal:'burst',sun:'beam',barracks:'shield',kennel:'swift',grove:'control',archerBarracks:'marksman',monkBarracks:'healer'};
  assert(c.u?E.upgrade(g,c.p,opts?.find(x=>x.id===prefer[c.k])?.id):buy(g,c.p,c.k));if(c.k==='sun')E.target(g,c.p,'strong');
 }
}
assert.equal(E.SURVIVAL_MAPS.length,5);
assert.equal(new Set(E.SURVIVAL_MAPS.map(m=>JSON.stringify(m.path))).size,5);
for(let i=0;i<5;i++)for(const d of ['normal','hard']){
 const r=newRoster(),g=newSurvival(i,d,r),req=d==='hard'?4:7;
 assert.equal(E.levelInfo(g),E.SURVIVAL_MAPS[i]);
 if(d==='hard'){
  const offered=[...E.levelInfo(g).pads].sort((a,b)=>{
   const merit=p=>Array.from({length:90},(_,j)=>pointOnPath(g.level,j*pathLength(g.level)/89)).filter(([x,y])=>Math.hypot(x-p.x,y-p.y)<119).length;
   return merit(b)-merit(a);
  });
  [0].forEach(j=>assert(deployWarrior(g,r,r.squad[j],offered[j].id)));
 }
 while(g.status==='ready'&&g.cleared<req){
  invest(g);assert(startWave(g));let t=0;
  while(g.status==='wave'&&t<15000){step(g);t++;}
  assert(t<15000);const resumed=restore(JSON.stringify(g));assert.deepEqual(resumed,g);
  awardProgress(r,g);assert.equal(awardProgress(r,g).changed,false);
 }
 assert(g.cleared>=req,`${E.levelInfo(g).id}/${d}: cleared only ${g.cleared}`);
 assert.equal(g.status,'ready');assert(startWave(g),'endless run keeps offering the next wave');
 const normal=E.survivalWave(i,2,'normal'),later=E.survivalWave(i,10,'normal'),t=rows=>rows.reduce((n,x)=>n+x.count,0);
 assert(t(later)>t(normal));assert(later.some(x=>x.type==='boss'));
 console.log(E.levelInfo(g).id,d,`survived ${g.cleared}, starts ${g.wave}; ${g.lives} lives`);
}
console.log('PASS: exact release/flight/impact HP, melee retaliation, replay/save no duplicate XP, skills, recruitment, old saves, and escalating five-map survival.');
