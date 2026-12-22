import {bodyEdge} from './contact';
import {at,bay,gateY,col,row,duration,dirs,probeRoute,vehicleDimensions,vehicleScale,type Route} from './roads';
import type {Game,Vehicle} from './endless';

export type Pose={x:number,y:number,a:number};
type Motion={v:Vehicle,route:Route,age:number,end:'park'|'exit'|'refill'|'probe',lane?:number};
type Standing={v:Vehicle,p:Pose,slot?:{lane:number,row:number}};
const half=vehicleDimensions.map(([w,l])=>[w*vehicleScale/2,l*vehicleScale/2]);
const sample=.125,padding=.8;
export function gridPose(i:number,j:number,v:Vehicle):Pose{return {x:col(i),y:row(j),a:[-Math.PI/2,0,Math.PI/2][v.dir]}}
export function bayPose(i:number):Pose{return {x:bay(i),y:gateY,a:0}}
export function refillPose(v:Vehicle,age:number):Pose{
 const r=v.route!,p=at(r,age),target=[-Math.PI/2,0,Math.PI/2][v.dir];
 const delta=Math.atan2(Math.sin(target-p.a),Math.cos(target-p.a));
 const turn=Math.max(0,Math.min(1,1-(r.ticks-age)/12));
 return {...p,a:age>=r.ticks?target:p.a+delta*turn};
}
function pose(m:Motion,t:number):Pose|null{
 const age=m.age+t;
 if(age>duration(m.route)&&m.end==='exit')return null;
 return m.end==='refill'?refillPose(m.v,Math.min(age,m.route.ticks)):at(m.route,Math.min(age,duration(m.route)));
}
// Oriented rectangular body overlap, same geometry and rotations as canvas.
// Sub-tick swept samples include conservative clearance for interpolation.
export function intersects(a:Pose,k:number,b:Pose,h:number,clearance=padding){
 const dx=b.x-a.x,dy=b.y-a.y,[aw,al]=half[k],[bw,bl]=half[h];
 const radius=Math.hypot(aw,al)+Math.hypot(bw,bl)+clearance*2;
 if(dx*dx+dy*dy>radius*radius)return false;
 const ca=Math.cos(a.a),sa=Math.sin(a.a),cb=Math.cos(b.a),sb=Math.sin(b.a);
 const u=[[ca,sa],[-sa,ca]],v=[[cb,sb],[-sb,cb]],axes=[...u,...v];
 for(const [x,y] of axes){
  const d=Math.abs(dx*x+dy*y),ar=(aw+clearance)*Math.abs(x*u[0][0]+y*u[0][1])+(al+clearance)*Math.abs(x*u[1][0]+y*u[1][1]),br=(bw+clearance)*Math.abs(x*v[0][0]+y*v[0][1])+(bl+clearance)*Math.abs(x*v[1][0]+y*v[1][1]);
  if(d>=ar+br)return false;
 }
 return true;
}
function moving(g:Game,ignore:number):Motion[]{
 const out:Motion[]=[];
 for(const v of g.bays)if(v&&v.id!==ignore&&v.state!=='park'&&v.route)out.push({v,route:v.route,age:v.age,end:v.state==='reverse'?'exit':'park'});
 if(g.refill&&g.refill.v.id!==ignore&&g.refill.v.route)out.push({v:g.refill.v,route:g.refill.v.route,age:g.refill.age,end:'refill',lane:g.refill.lane});
 for(const p of g.probes||[]){const v=g.q[p.lane]?.[p.row];if(v?.id===p.id&&v.id!==ignore)out.push({v,route:p.route,age:p.age,end:'probe'});}
 return out;
}
function stationary(g:Game,ignore:number):Standing[]{
 const out:Standing[]=[];
 for(const [i,v] of g.bays.entries())if(v&&v.id!==ignore&&v.state==='park')out.push({v,p:bayPose(i)});
 for(const [i,line] of g.q.entries())for(const [j,v] of line.entries())if(v&&v.id!==ignore)out.push({v,p:gridPose(i,j,v),slot:{lane:i,row:j}});
 return out;
}
// A route reserves its complete swept timeline, including a destination where
// it remains parked. It may safely overlap in *space* with a different route
// only when their physical body footprints clear each other in *time*.
function firstConflict(g:Game,v:Vehicle,r:Route,end:Motion['end']){
 const candidate:Motion={v:{...v,route:r},route:r,age:0,end};
 const active=moving(g,v.id),fixed=stationary(g,v.id);
 const horizon=Math.max(duration(r),...active.map(m=>duration(m.route)-m.age));
 for(let t=0;t<=horizon+sample/2;t+=sample){
  const p=pose(candidate,t);if(!p)break;
  if(t<=duration(r))for(const o of fixed)if(intersects(p,v.k,o.p,o.v.k))return {t,kind:'fixed'} as const;
  for(const m of active){const q=pose(m,t);if(q&&intersects(p,v.k,q,m.v.k))return {t,kind:'motion'} as const;}
 }
 return null;
}
export function safeRoute(g:Game,v:Vehicle,r:Route,end:Motion['end']){return !firstConflict(g,v,r,end)}
export function yieldingRoute(g:Game,v:Vehicle,r:Route):Route|null{
 const conflict=firstConflict(g,v,r,'park');if(!conflict)return r;
 if(conflict.kind!=='motion'||conflict.t<7)return null;
 const remaining=Math.max(0,...moving(g,v.id).map(m=>duration(m.route)-m.age));
 // Reserve both the swept advance and the full stopped interval. Future
 // routes see precisely where the yielding vehicle will stand and move.
 for(let split=Math.min(Math.floor(conflict.t)-1,r.ticks-5),n=0;split>=6&&n<7;split-=3,n++){
  for(let wait=7;wait<=remaining+10;wait+=4){
   const planned:Route={...r,hold:[split,wait]};
   if(safeRoute(g,v,planned,'park'))return planned;
  }
 }
 return null;
}
export function blockedProbe(g:Game,v:Vehicle,i:number,j:number){
 const p=gridPose(i,j,v),[dx,dy]=dirs[v.dir],fixed=stationary(g,v.id);
 const blocker=fixed.filter(o=>o.slot&&(dx?(Math.sign(o.p.x-p.x)===dx&&o.p.y===p.y):
  (Math.sign(o.p.y-p.y)===dy&&o.p.x===p.x))).sort((a,b)=>Math.hypot(a.p.x-p.x,a.p.y-p.y)-Math.hypot(b.p.x-p.x,b.p.y-p.y))[0];
 if(!blocker?.slot||g.probes?.some(z=>z.id===blocker.v.id||z.blocker?.id===blocker.v.id))return null;
 const span=Math.hypot(blocker.p.x-p.x,blocker.p.y-p.y);
 let dist=0;
 for(let d=.25;d<span;d+=.25){
  if(fixed.some(o=>intersects({...p,x:p.x+d*dx,y:p.y+d*dy},v.k,o.p,o.v.k)))break;
  dist=d;
 }
 // Feedback only if approaching fixed traffic is itself unsafe right now.
 dist=Math.min(dist,span-bodyEdge(v,dx,dy)-bodyEdge(blocker.v,-dx,-dy)-.35);
 const r=probeRoute(i,j,v.dir,dist);
 return dist>=2&&safeRoute(g,v,r,'probe')?{route:r,blocker:{...blocker.slot,id:blocker.v.id}}:null;
}
export function liveBodies(g:Game,u=0){
 const out=stationary(g,-1).filter(({v})=>!(g.probes||[]).some(p=>p.id===v.id)).map(({v,p})=>({id:v.id,k:v.k,...p,moving:false}));
 for(const m of moving(g,-1)){const p=pose(m,u);if(p)out.push({id:m.v.id,k:m.v.k,...p,moving:true})}
 return out;
}
