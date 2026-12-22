import {at,bay,gateY,col,row,type Route} from './roads';
import type {Game,Vehicle} from './endless';

export type Pose={x:number,y:number,a:number};
type Motion={v:Vehicle,route:Route,age:number,end:'park'|'exit'|'refill',lane?:number};
type Standing={v:Vehicle,p:Pose};
const half=[[17,31],[27,35],[31,44],[34,52]].map(([w,l])=>[w*.77/2,l*.77/2]);
const sample=.125,padding=.8;
export function gridPose(i:number,j:number,v:Vehicle):Pose{return {x:col(i),y:row(j),a:[-Math.PI/2,0,Math.PI/2][v.dir]}}
export function bayPose(i:number):Pose{return {x:bay(i),y:gateY,a:0}}
export function refillPose(v:Vehicle,age:number):Pose{
 const r=v.route!,p=at(r,age),turn=Math.max(0,1-(r.ticks-age)/12)*[-Math.PI/2,0,Math.PI/2][v.dir];
 return {...p,a:p.a+turn};
}
function pose(m:Motion,t:number):Pose|null{
 const age=m.age+t;
 if(age>m.route.ticks&&m.end==='exit')return null;
 return m.end==='refill'?refillPose(m.v,Math.min(age,m.route.ticks)):at(m.route,Math.min(age,m.route.ticks));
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
 return out;
}
function stationary(g:Game,ignore:number):Standing[]{
 const out:Standing[]=[];
 for(const [i,v] of g.bays.entries())if(v&&v.id!==ignore&&v.state==='park')out.push({v,p:bayPose(i)});
 for(const [i,line] of g.q.entries())for(const [j,v] of line.entries())if(v&&v.id!==ignore)out.push({v,p:gridPose(i,j,v)});
 return out;
}
// A route reserves its complete swept timeline, including a destination where
// it remains parked. It may safely overlap in *space* with a different route
// only when their physical body footprints clear each other in *time*.
export function safeRoute(g:Game,v:Vehicle,r:Route,end:Motion['end']){
 const candidate:Motion={v:{...v,route:r},route:r,age:0,end};
 const active=moving(g,v.id),fixed=stationary(g,v.id);
 const horizon=Math.max(r.ticks,...active.map(m=>m.route.ticks-m.age));
 for(let t=0;t<=horizon+sample/2;t+=sample){
  const p=pose(candidate,t);if(!p)break;
  if(t<=r.ticks)for(const o of fixed)if(intersects(p,v.k,o.p,o.v.k))return false;
  for(const m of active){const q=pose(m,t);if(q&&intersects(p,v.k,q,m.v.k))return false;}
 }
 return true;
}
export function liveBodies(g:Game,u=0){
 const out=stationary(g,-1).map(({v,p})=>({id:v.id,k:v.k,...p,moving:false}));
 for(const m of moving(g,-1)){const p=pose(m,u);if(p)out.push({id:m.v.id,k:m.v.k,...p,moving:true})}
 return out;
}
