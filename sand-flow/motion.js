// Drawing coordinates only. The engine's phase, admissions, grain ownership,
 // capacities, and persisted state do not depend on this choreography.
export const mix=(a,b,t)=>a+(b-a)*t;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const ease=x=>{const t=clamp(x);return t*t*(3-2*t)};
export const returnEase=t=>mix(ease(t),t,.25);
export const wrap=t=>((t%180)+180)%180;
export function belt(phase){
 const p=wrap(phase), top=391,returnY=421;
 if(p<=132)return {x:64+p*312/132,y:top,scale:.84};
 if(p<140){const t=(p-132)/8;return{x:376+6.1*Math.sin(t*Math.PI),y:mix(top,returnY,ease(t)),scale:.84}}
 if(p<=172)return{x:mix(376,64,returnEase((p-140)/32)),y:returnY,scale:.84};
 const t=(p-172)/8;return{x:64-6.1*Math.sin(t*Math.PI),y:mix(returnY,top,ease(t)),scale:.84};
}
export function queuePose(lane,row){
 const x=54+lane*111;
 return row===0?{x,y:504,scale:1.05}:{x:x-13,y:532+row*23,scale:.45};
}
export function entering(lane,target,age){
 const from=queuePose(lane,0),t=clamp(age/24),u=ease(t);
 return{x:mix(from.x,target.x,u),y:mix(from.y,target.y,u)-Math.sin(t*Math.PI)*10,scale:mix(from.scale,target.scale,u)};
}
export const exitDuration=37;
export function exiting(from,elapsed){
 const age=clamp(elapsed,0,exitDuration),t=age/exitDuration;
 const startSpeed=2.28,end=468;
 return{x:from.x+startSpeed*age+Math.max(0,end-from.x-startSpeed*exitDuration)*t**3,y:from.y-8*ease(t),scale:.84};
}
export function queueAdvance(from,to,age){
 const t=ease((age-4)/16);
 return{x:mix(from.x,to.x,t),y:mix(from.y,to.y,t),scale:mix(from.scale,to.scale,t),t};
}
export function settle(current,target,factor=.24){
 const out=mix(current,target,factor);return Math.abs(out-target)<.018?target:out;
}
