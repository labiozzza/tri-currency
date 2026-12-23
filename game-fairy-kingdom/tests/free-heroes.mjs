import A from 'node:assert/strict';
import * as E from '../engine.mjs';
const baseline=process.env.TD_BASELINE;if(!baseline)throw Error('Set TD_BASELINE to preceding release engine.mjs');const O=await import(baseline);
const spot=(g,id,from=[-1000,-1000])=>{
 for(let y=32;y<=608;y+=27)for(let x=31;x<=569;x+=27)
  if(Math.hypot(x-from[0],y-from[1])>175&&E.canHeroAt(g,id,x,y)&&!E.levelInfo(g).pads.some(p=>p.x===x&&p.y===y))return [x,y];
};
function park(g){g.status='wave';g.wave=1;g.queue=[{at:30000,type:'goblin'}];return g;}
function until(g,f,n=1100){for(let i=0;i<n&&!f();i++)E.step(g);A(f());}
for(const version of ['old','new','survival']){
 const r=E.newRoster(),g=version==='old'?E.restore(JSON.stringify(O.newGame(49,r))):version==='new'?E.newGame(49,r):E.newSurvival(0,'normal',r);
 const id=r.heroes[0].id;
 let build;for(let y=40;y<590&&!build;y+=31)for(let x=40;x<565&&!build;x+=31)if(E.canBuildAt(g,x,y,'archer'))build=E.buildAt(g,x,y,'archer');
 A(build,version+' must permit a free tower build');const tower=g.towers[0];A(!E.canHeroAt(g,id,tower.x,tower.y));
 const [x,y]=spot(g,id),home=E.deployWarriorAt(g,r,id,x,y);A.match(home,/^plot-/);
 A.equal(E.levelInfo(g).pads.find(p=>p.id===home).heroOnly,true);
 A.equal(g.heroDeploys[0].x,x);A.equal(g.heroDeploys[0].ax,x);A.equal(g.heroDeploys[0].ay,y);
 A(!E.canBuildAt(g,x,y,'archer'));A(!E.buy(g,home,'archer'));
 const before=JSON.stringify(g);A(!E.deployWarriorAt(g,r,id,0,0));A.equal(JSON.stringify(g),before);
 const [xx,yy]=spot(g,id,[x,y]);const u=g.units[0],prior={x:u.x,y:u.y};
 const next=E.moveWarriorAt(g,id,xx,yy);A.match(next,/^plot-/);A.notEqual(next,home);A(!E.levelInfo(g).pads.some(p=>p.id===home));A.equal(u.x,prior.x);A.equal(u.y,prior.y);
 E.step(g,90);A.equal(u.x,prior.x);A.equal(u.y,prior.y);A.equal(g.heroDeploys[0].order,'move');park(g);
 const copy=E.restore(JSON.stringify(g));A.deepEqual(copy,g);
 E.step(g,60);E.step(copy,60);A.deepEqual(copy,g);A(Math.hypot(u.x-prior.x,u.y-prior.y)>10);
 until(g,()=>!g.heroDeploys[0].order);
 A(Math.hypot(u.x-xx,u.y-yy)<.2);
 A(E.withdrawWarrior(g,id));until(g,()=>!g.heroDeploys.length);A(!E.levelInfo(g).pads.some(p=>p.id===next));
}
{
 const r=E.newRoster(),g=E.newGame(49,r),id=r.heroes[0].id,n=E.pathLength(g)*.5;
 const [x,y]=E.pointOnPath(g,n);
 if(E.canHeroAt(g,id,x,y)){A(!E.canBuildAt(g,x,y,'archer'));A(E.deployWarriorAt(g,r,id,x,y));A.deepEqual(E.restore(JSON.stringify(g)),g);}
}
console.log('PASS free towers on V1/V2/survival, free hero fixed area/route deployment, walk and save, no orphan sites');
