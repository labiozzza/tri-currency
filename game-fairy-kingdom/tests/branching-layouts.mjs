import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {LAYOUTS_V2 as L} from '../campaign-layouts-v2.mjs';
import {CAMPAIGN} from '../campaign.mjs';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const edge=([x,y])=>x===0||y===0||x===600||y===640;
const distance=(p,a,b)=>{
 const v=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/(v[0]**2+v[1]**2)));
 return dist(p,[a[0]+v[0]*t,a[1]+v[1]*t]);
};
const segment=(r,p)=>Math.min(...r.slice(1).map((b,i)=>distance(p,r[i],b)));
const perimeter=(p,o)=>o.shape==='circle'?dist(p,[o.x,o.y])-o.r:
 Math.hypot(Math.max(o.x-p[0],0,p[0]-o.x-o.w),Math.max(o.y-p[1],0,p[1]-o.y-o.h));
const shapes=new Set(),lengths=[],key=new Set(),tactical=new Set();
let widest=0,minGuide=Infinity,minGrid=Infinity,minAim=Infinity,minObstacles=Infinity,maxObstacles=0;
assert.equal(CAMPAIGN.length,100);
assert.equal(Object.keys(L).length,100);
for(const level of CAMPAIGN){
 const x=L[level.id],title=' L'+level.id;
 assert(x?.version===2&&x.routes.length>=2&&x.routes.length<=4,title);
 assert.equal(x.routes.length,x.spawnMix.length,title);
 assert(x.spawnMix.every(v=>v>0&&Number.isFinite(v)),title);
 assert.equal(new Set(x.routes.map(JSON.stringify)).size,x.routes.length,title);
 const starts=new Set(), exits=new Set();
 for(const r of x.routes){
  assert(r.every(p=>p.length===2&&p.every(Number.isInteger)&&p[0]>=0&&p[0]<=600&&p[1]>=0&&p[1]<=640),title);
  assert(edge(r[0])&&edge(r.at(-1)),title);
  assert(r.slice(1,-1).every(p=>!edge(p)),title);
  assert.equal(new Set(r.map(JSON.stringify)).size,r.length,title);
  const lengthsThis=r.slice(1).map((p,i)=>dist(p,r[i]));
  assert(Math.min(...lengthsThis)>=12,title);
  const total=lengthsThis.reduce((a,b)=>a+b,0);
  assert(total>=505&&total<=1390,title+': '+total);
  lengths.push(total);
  starts.add(r[0].join(','));exits.add(r.at(-1).join(','));
 }
 const obstacleSet=new Set();
 for(const o of x.obstacles){
  assert(['circle','rect'].includes(o.shape)&&o.x>=27&&o.x<=573&&o.y>=27&&o.y<=613,title);
  assert(!obstacleSet.has(JSON.stringify(o)),title);obstacleSet.add(JSON.stringify(o));
  const pt=o.shape==='circle'?[o.x,o.y]:[o.x+o.w*.5,o.y+o.h*.5];
  assert(Math.min(...x.routes.map(r=>segment(r,pt)))>=(o.shape==='circle'?o.r:Math.hypot(o.w*.5,o.h*.5))+36,title);
 }
 const legal=p=>p[0]>=27&&p[0]<=573&&p[1]>=27&&p[1]<=613&&x.routes.every(r=>segment(r,p)>=36)&&x.obstacles.every(o=>perimeter(p,o)>=21);
 const gp=x.pads.map(p=>[p.x,p.y]);
 assert(gp.length>=20,title);
 assert(gp.every(legal)&&gp.every((p,i)=>gp.slice(i+1).every(q=>dist(p,q)>=43)),title);
 const aim=x.routes.map(r=>gp.filter(p=>segment(r,p)<=117).length);
 assert(Math.min(...aim)>=5,title+': '+aim);
 let broad=0;
 for(let y=37;y<=603;y+=16)for(let x=37;x<=566;x+=16)if(legal([x,y]))broad++;
 assert(broad>=260,title+': '+broad);
 minGuide=Math.min(minGuide,gp.length);minGrid=Math.min(minGrid,broad);minAim=Math.min(minAim,...aim);minObstacles=Math.min(minObstacles,x.obstacles.length);maxObstacles=Math.max(maxObstacles,x.obstacles.length);
 const s=JSON.stringify(x.routes);assert(!shapes.has(s),title);shapes.add(s);key.add(x.topology);widest=Math.max(widest,x.routes.length);tactical.add(starts.size+' entrance / '+exits.size+' exits');
}
const old=JSON.stringify(CAMPAIGN.map(({id,path,pads,waves})=>({id,path,pads,waves})));
console.log(JSON.stringify({maps:shapes.size,baseTopologies:key.size,tactical:[...tactical],routes:lengths.length,widest,
 roadLength:[Math.floor(Math.min(...lengths)),Math.ceil(Math.max(...lengths))],minGuide,minGrid,minAim,obstacles:[minObstacles,maxObstacles],legacyHash:createHash('sha256').update(old).digest('hex')},null,2));
