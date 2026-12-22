import type {Game,Vehicle} from './endless';
import {at,col,row,dirs,vehicleDimensions,vehicleScale} from './roads';

const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t)};

export function bodyEdge(v:Vehicle,dx:number,dy:number){
 const [fx,fy]=dirs[v.dir],along=fx*dx+fy*dy,[w,l]=vehicleDimensions[v.k];
 return (Math.abs(along)>.5?l/2+(v.k===0?1.3:0):w/2)*vehicleScale;
}
export function contactVisual(g:Game,u:number,animate:boolean){
 return (g.probes||[]).flatMap(p=>{
  const t=p.age+u-p.route.ticks;
  if(!p.blocker||t< -4||t>16)return [];
  const a=g.q[p.lane]?.[p.row],b=g.q[p.blocker.lane]?.[p.blocker.row];
  if(!a||b?.id!==p.blocker.id)return [];
  const [dx,dy]=dirs[a.dir],stop=at(p.route,p.route.ticks),pos=at(p.route,p.age+u);
  const x=col(p.blocker.lane),y=row(p.blocker.row),front=bodyEdge(a,dx,dy),near=bodyEdge(b,-dx,-dy);
  const impactGap=(x-stop.x)*dx+(y-stop.y)*dy-front-near;
  const bodyGap=(x-pos.x)*dx+(y-pos.y)*dy-front-near;
  const phase=Math.max(0,t),jolt=animate&&t>=0&&t<=12?3.35*Math.sin(Math.PI*Math.min(1,phase/12))*Math.exp(-phase/9):0;
  const recoil=t>1.6?4.2*ease((t-1.6)/4)*(1-ease((t-5.5)/9)):0;
  // Render-only bumper closure at first contact. The world still uses the
  // original conservative OBB, and no visible geometry can cross the victim.
  const offset=t<0?impactGap*ease((t+4)/4):Math.min(bodyGap+jolt,impactGap*(1-ease((t-3)/7))+jolt-recoil);
  return [{id:a.id,blockedId:b.id,x:x-near*dx+jolt*dx,y:y-near*dy+jolt*dy,dx,dy,t,
   driver:offset,obstacle:jolt,gap:Math.max(0,bodyGap+jolt-offset),physicalGap:bodyGap}];
 });
}
