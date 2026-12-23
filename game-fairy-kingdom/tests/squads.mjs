import A from 'node:assert/strict';
import * as E from '../engine.mjs';
const baseline=process.env.TD_BASELINE;if(!baseline)throw Error('Set TD_BASELINE to preceding release engine.mjs');const O=await import(baseline);
const fixture=(M=E)=>{const g=M.newGame(49);g.gold=2500;return g};
const pad=g=>E.levelInfo(g).pads.find(p=>E.canBuildAt(g,p.x,p.y));
const pause=g=>{g.status='wave';g.wave=1;g.queue=[{at:35000,type:'goblin'}];return g};
const owned=(g,id)=>g.units.filter(u=>u.owner===id&&u.hp>0);
function wait(g,f,max=1000){for(let i=0;i<max&&!f();i++)E.step(g);A(f());}
const snap=g=>E.restore(JSON.stringify(g));
for(const [type,def] of Object.entries(E.TOWERS).filter(([k,v])=>v.unit))for(const branch of [null,...Object.keys(E.TOWER_BRANCHES[type])]){
 const g=fixture(),p=pad(g),id=E.buildAt(g,p.x,p.y,type),t=g.towers[0];
 A(id);if(branch)A(E.upgrade(g,id,branch));
 const stats=E.towerStats(type,t.rank,branch??'legacy');
 A.equal(stats.squadSize,3);A.equal(stats.spawnStagger,E.SQUAD_STAGGER);pause(g);
 E.step(g);A.equal(owned(g,t.id).length,1);
 E.step(g,11);A.equal(owned(g,t.id).length,1);
 E.step(g);A.equal(owned(g,t.id).length,2);
 E.step(g,12);A.equal(owned(g,t.id).length,3);
 A.deepEqual(owned(g,t.id).map(u=>u.slot),[0,1,2]);
 A.equal(new Set(owned(g,t.id).map(u=>u.id)).size,3);
 A(owned(g,t.id).every(u=>u.type===stats.troop&&u.maxHp===stats.hp));
 wait(g,()=>!owned(g,t.id).some(u=>u.rallyMoving));
 const post=E.squadPosts(g,id);A.equal(new Set(post.map(a=>a.x+':'+a.y)).size,3);
 for(const u of owned(g,t.id))A(Math.hypot(post[u.slot].x-u.x,post[u.slot].y-u.y)<.04);
 const dest=E.levelInfo(g).pads.find(q=>E.canRally(g,id,q.x+20,q.y));
 if(dest){A(E.setRally(g,id,dest.x+20,dest.y));A(owned(g,t.id).every(u=>u.rallyMoving));wait(g,()=>!owned(g,t.id).some(u=>u.rallyMoving));}
 if(branch){const ids=owned(g,t.id).map(u=>u.id);A(E.upgrade(g,id));A.deepEqual(owned(g,t.id).map(u=>u.id),ids);}
 const u=owned(g,t.id)[1],old=u.id;u.hp=0;E.step(g);
 const due=t.squad[1];A.equal(due-g.ticks,E.towerStats(type,t.rank,branch??'legacy').respawn);
 const copy=snap(g);A.deepEqual(copy,g);
 E.step(g,due-g.ticks-1);E.step(copy,due-copy.ticks-1);
 A.deepEqual(copy,g);A.equal(owned(g,t.id).length,2);
 E.step(g);A.equal(owned(g,t.id).length,3);
 A(owned(g,t.id).some(u=>u.slot===1&&u.id!==old));A(!owned(g,t.id).some(u=>u.id===old));A(E.sell(g,id));A(!owned(g,t.id).length);
}
{
 const g=fixture(O),p=pad(g),id=O.buildAt(g,p.x,p.y,'barracks');pause(g);O.step(g,10);const legacy=g.units[0];
 const m=snap(g),r=m.units[0];A.equal(r.slot,0);A.equal(r.id,legacy.id);A.equal(r.hp,legacy.hp);A.equal(r.maxHp,legacy.maxHp);
 wait(m,()=>m.units.length===3);A.equal(m.units[0].id,legacy.id);
}
{
 const r=E.newRoster(),g=E.newGame(49,r),h=r.heroes[0].id;
 A(E.deployWarrior(g,r,h,E.levelInfo(g).pads[0].id));pause(g);E.step(g,25);
 A.equal(g.units.filter(u=>u.heroId===h).length,1);
 A.equal(g.units[0].slot,undefined);A.equal(g.units[0].maxHp,E.warriorStats(r.heroes[0]).hp);
}
console.log('PASS every base and branch squad: stagger/formation/rally, exact slot respawn/save, upgrade and sell, legacy living fighter and solo hero');
