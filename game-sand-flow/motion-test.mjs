import assert from 'node:assert/strict';
import {belt,entering,exiting,exitDuration,queueAdvance,queuePose,settle} from './motion.js';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
for (const edge of [132,140,172,180]) {
 const p=belt(edge-.001),q=belt(edge+.001);
 assert(distance(p,q)<.01,`jump across turn at ${edge}`);
}
let max=0;
for(let n=1;n<1800;n++)max=Math.max(max,distance(belt((n-1)/10),belt(n/10)));
assert(max<1.38);
for(let lane=0;lane<4;lane++)for(let phase=0;phase<180;phase+=15){
 const pose=belt(phase);
 assert(distance(entering(lane,pose,0),queuePose(lane,0))<1e-11);
 assert(distance(entering(lane,pose,24),pose)<1e-11);
 assert(distance(exiting(pose,0),pose)<1e-11);
 assert(exiting(pose,exitDuration).x>440);
 const a=queuePose(lane,1),b=queuePose(lane,0);
 assert(distance(queueAdvance(a,b,0),a)<1e-11&&distance(queueAdvance(a,b,20),b)<1e-11);
}
for(const target of [0,1,39]){
 let y=40;
 for(let i=0;i<60;i++){const next=settle(y,target);assert(next<=y&&next>=target);y=next}
 assert.equal(y,target);
}
console.log('No route seam at any corner or lap, exact stage/exit endpoints, four queue eases, monotonic sand settling');
