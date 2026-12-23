import A from 'node:assert/strict';
import * as E from '../engine.mjs';
function setup(type,branch){
 const g=E.newGame(49);const p=E.levelInfo(g).pads.find(p=>E.canBuildAt(g,p.x,p.y));
 const id=E.buildAt(g,p.x,p.y,type);A(id);if(branch)A(E.upgrade(g,id,branch));
 g.status='wave';g.wave=1;g.queue=[{at:30000,type:'goblin'}];E.step(g,180);return {g,t:g.towers[0]};
}
function near(g,origin,hp=1000){
 let best=Infinity,e;
 for(let d=120;d<E.pathLength(g)-110;d+=2){
  const [x,y]=E.pointOnPath(g,d),dd=Math.hypot(x-origin.x,y-origin.y);
  if(dd<best){best=dd;e={type:'goblin',route:0,routeDistance:E.pathLength(g),x,y,d,hp,maxHp:hp,slow:0,held:false,pose:'run',hitUntil:0};}
 }
 return {...e,id:++g.serial};
}
{
 const {g,t}=setup('archerBarracks','marksman'),ids=g.units.filter(u=>u.owner===t.id).map(u=>u.id);
 const target=near(g,g.units[0]),first=target.hp;g.enemies=[target];
 const releases=new Set(),hits=new Set();let last=g.combatSeq;
 for(let i=0;i<210&&hits.size<3;i++){
  E.step(g);
  for(const e of g.combat.filter(e=>e.seq>last)){
   if(e.actor==='unit'&&e.type==='marksman'&&e.kind==='release')releases.add(e.sourceId);
   if(e.actor==='unit'&&e.type==='marksman'&&e.kind==='impact'){
    hits.add(e.sourceId);A.equal(e.damage,E.towerStats(t.type,t.rank,t.branch).damage);
   }
  }
  last=g.combatSeq;
 }
 A.deepEqual([...releases].sort(),[...ids].sort());A.deepEqual([...hits].sort(),[...ids].sort());A(target.hp<first);
}
{
 const {g,t}=setup('monkBarracks','healer'),monk=g.units[0],p=E.levelInfo(g).pads.find(p=>E.canBuildAt(g,p.x,p.y));
 A(E.buildAt(g,p.x,p.y,'barracks'));E.step(g,30);
 const guard=g.units.find(u=>u.type==='guard');
 guard.x=monk.x+15;guard.y=monk.y;guard.hp=2;
 for(let i=0;i<100&&!g.combat.some(e=>e.kind==='heal');i++)E.step(g);
 const hit=g.combat.find(e=>e.kind==='heal');
 A(hit&&hit.targetId===guard.id);A.equal(hit.healing,E.towerStats(t.type,t.rank,t.branch).heal);
 A.equal(g.combat.filter(e=>e.kind==='heal'&&e.targetId===guard.id).length,1);
}
for(const stage of [5,12,17,20,35,55,80,100]){
 const g=E.newGame(stage-1),samples=Array.from({length:E.routeCount(g)},(_,r)=>Array.from({length:60},(_,i)=>E.pointOnPath(g,i*E.pathLength(g,r)/59,r))).flat();
 const score=p=>samples.filter(([x,y])=>Math.hypot(p.x-x,p.y-y)<E.TOWERS.archer.range).length;
 let n=0;for(const p of E.levelInfo(g).pads.slice().sort((a,b)=>score(b)-score(a)))if(E.buildAt(g,p.x,p.y,'archer')&&++n===3)break;
 A.equal(n,3);while(g.status==='ready'){E.startWave(g);while(g.status==='wave')E.step(g,240);}
 A.equal(g.status,'lost');
}
console.log('PASS actual three marksmen impacts (separate source IDs), monk heal priority and no simultaneous stacks, eight passive 3-tower early/mid/final defeats');
