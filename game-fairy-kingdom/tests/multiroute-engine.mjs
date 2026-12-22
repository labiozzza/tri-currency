import A from 'node:assert/strict';
import * as E from '../engine.mjs';
const old=process.env.TD_LEGACY?await import(process.env.TD_LEGACY):null;
const dist=(p,x,y)=>Math.hypot(p.x-x,p.y-y);
function pad(g,type){return E.levelInfo(g).pads.find(p=>E.canBuildAt(g,p.x,p.y,type))}
const frozen=g=>JSON.stringify(g);
for(const [id,routes] of [[1,2],[55,3],[100,4]]){
 const g=E.newGame(id-1),info=E.levelInfo(g);A.equal(g.layoutVersion,2);
 A.equal(info.routes.length+1,E.routeCount(g));A(E.routeCount(g)>=routes);
 const legal=E.unlocks(g).towers[0],pad0=pad(g,legal);A(pad0);
 const c={x:pad0.x+.1,y:pad0.y};A(E.canBuildAt(g,c.x,c.y,legal));
 const price=E.TOWERS[legal].cost,before=g.gold;
 const idBuild=E.buildAt(g,c.x,c.y,legal);A.match(idBuild,/^plot-/);A.equal(g.gold,before-price);
 A.equal(E.levelInfo(g).pads.find(p=>p.id===idBuild).x,c.x);
 A.equal(E.buildReason(g,c.x,c.y,legal),'tower');A.equal(E.buildReason(g,0,0),'edge');
 const [rx,ry]=E.pointOnPath(g,E.pathLength(g,1)*.45,1);A.equal(E.buildReason(g,rx,ry),'road');
 const obj=info.obstacles.find(p=>!E.canBuildAt(g,p.x,p.y));
 if(obj){const x=obj.shape==='rect'?obj.x+obj.w/2:obj.x,y=obj.shape==='rect'?obj.y+obj.h/2:obj.y;A.equal(E.buildReason(g,x,y),'obstacle');}
 const site2=info.pads.find(p=>dist(p,c.x,c.y)>50&&E.canBuildAt(g,p.x,p.y,legal));A(site2);
 g.units.push({id:++g.serial,heroId:'fixture',type:'guard',x:site2.x,y:site2.y,hp:200,maxHp:200});
 A.equal(E.buildReason(g,site2.x,site2.y,legal),'unit');g.units.pop();
 const beforeBad=frozen(g);A(!E.buildAt(g,rx,ry,legal));A(!E.buildAt(g,site2.x,site2.y,'bad'));A.equal(frozen(g),beforeBad);
 A(E.startWave(g));A.equal(new Set(g.queue.map(e=>e.route)).size,E.routeCount(g));
 E.step(g,334);
 A(g.enemies.length>0);
 for(const e of g.enemies){
  A.deepEqual([e.x,e.y],E.pointOnPath(g,e.d,e.route));
  A.equal(e.routeDistance,E.pathLength(g,e.route));
 }
 const clone=E.restore(frozen(g));A.deepEqual(clone,g);
 E.step(g,600);E.step(clone,600);A.deepEqual(clone,g);
 const saved=JSON.parse(frozen(g));if(saved.enemies.length){saved.enemies[0].route=9;A.equal(E.restore(saved),null);}
 A(E.sell(g,idBuild));A(!E.levelInfo(g).pads.some(x=>x.id===idBuild));
}
{
 const r=E.newRoster(),g=E.newGame(49,r),p=pad(g,'barracks'),id=E.buildAt(g,p.x,p.y,'barracks');
 A(id);A(E.deployWarrior(g,r,r.heroes[0].id,id));A(E.sell(g,id));
 A(E.levelInfo(g).pads.some(p=>p.id===id),'sold plot retained only for deployed hero');
 A(E.withdrawWarrior(g,r.heroes[0].id));A(!E.levelInfo(g).pads.some(p=>p.id===id));A.deepEqual(E.restore(frozen(g)),g);
}
if(old)for(const i of [0,14,59,99]){
 const a=old.newGame(i),p=old.levelInfo(a).pads.find(p=>!p.allowed);A(old.buy(a,p.id,'archer'));A(old.startWave(a));old.step(a,180);
 const b=E.restore(frozen(a));A(b);A.deepEqual(E.levelInfo(b).path,old.levelInfo(a).path);A.equal(E.routeCount(b),1);A.deepEqual(b,a);
 for(let j=0;j<12;j++){old.step(a,60);E.step(b,60);A.deepEqual(b,a,'old active game plays original identical single route');}
}
for(const i of [34,44,54,69,79,89,94,99]){
 const g=E.newGame(i),points=E.levelInfo(g).pads.slice(0,3);
 points.forEach(p=>E.buildAt(g,p.x,p.y,'archer'));
 while(g.status==='ready'){A(E.startWave(g));let n=0;while(g.status==='wave'&&n++<100)E.step(g,240);A(n<100);}
 A.equal(g.status,'lost','three homogeneous towers must not clear late level '+(i+1));
}
// Select the best three non-upgraded archers by combined road coverage
// (not by deliberately putting them in a corner). Beginner tutorial wins
// are acceptable, but route/elbow pressure is meaningful soon after.
for(const [level,expected] of [[5,0],[6,2],[8,2],[10,8],[12,0],[15,2],[17,0],[20,0]]){
 const g=E.newGame(level-1),info=E.levelInfo(g),samples=Array.from({length:E.routeCount(g)},(_,r)=>
  Array.from({length:70},(_,j)=>E.pointOnPath(g,E.pathLength(g,r)*j/69,r))).flat();
 const coverage=p=>samples.filter(([x,y])=>Math.hypot(p.x-x,p.y-y)<E.TOWERS.archer.range).length;
 const choices=info.pads.slice().sort((a,b)=>coverage(b)-coverage(a));
 let placed=0;for(const p of choices)if(E.buildAt(g,p.x,p.y,'archer')&&++placed===3)break;
 A.equal(placed,3);
 while(g.status==='ready'){A(E.startWave(g));let n=0;while(g.status==='wave'&&n++<100)E.step(g,240);A(n<100);}
 A.equal(g.lives,expected,level+': three fixed archers take real damage');
 A.equal(g.status,expected?'won':'lost');
}
console.log('PASS actual route indexes/motion/exits and exact migration, dynamic atomic placement and sale/hero cleanup, deterministic restore, live obstacle/road/units rejection, three identical towers lose late.');
