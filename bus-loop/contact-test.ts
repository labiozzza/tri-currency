import {create,launch,tick,type Vehicle} from './endless';
import {at,duration,dirs} from './roads';
import {contactVisual} from './contact';
import {liveBodies,intersects} from './traffic';
const ok=(v:unknown,m:string)=>{if(!v)throw Error(m)};
let scenarios=0,min=Infinity,maximum=0;
for(let d=0;d<3;d++)for(let other=0;other<3;other++)for(let k=0;k<4;k++)for(let h=0;h<4;h++){
 const g=create(793);g.q=g.q.map(q=>q.map(()=>null));
 const a:Vehicle={id:1,k,c:0,dir:d,load:0,lane:2,age:0,state:'drive'},b={...a,id:2,k:h,dir:other,lane:2+dirs[d][0]};
 g.q[2][2]=a;g.q[b.lane][2+dirs[d][1]]=b;
 ok(launch(g,2,2),'blocked case attempts');
 const probe=g.probes![0];ok(probe.blocker?.id===b.id,'nearest actual slot');
 const r=probe.route,p=at(r,r.ticks),origin=at(r,0),returned=at(r,duration(r));
 ok(Math.hypot(p.x-origin.x,p.y-origin.y)>2,'starts forward');
 ok(origin.x===returned.x&&origin.y===returned.y&&origin.a===returned.a,'back to same exact origin');
 probe.age=r.ticks;const [hit]=contactVisual(g,0,true);ok(hit.gap<1e-10&&hit.physicalGap>0,'render touches, physics retains safe gap');
 min=Math.min(min,hit.physicalGap);maximum=Math.max(maximum,hit.physicalGap);
 let maxJolt=0,anyRecoil=false;
 for(let t=r.ticks-4;t<duration(r);t++){
  probe.age=t;
  for(const u of [0,.125,.25,.375,.5,.625,.75,.875]){
   const bodies=liveBodies(g,u),pa=bodies.find(v=>v.id===a.id)!,pb=bodies.find(v=>v.id===b.id)!;
   ok(!intersects(pa,k,pb,h,0),'no collision overlap while touching visually');
   for(const fx of contactVisual(g,u,true)){
    ok(fx.gap>=0,'negative gap forbidden');
    maxJolt=Math.max(maxJolt,fx.obstacle);anyRecoil||=fx.driver<-.2;
   }
  }
 }
 ok(maxJolt>1&&anyRecoil,'both obstacle jolt and attacker recoil visibly separate');scenarios++;
}
console.log('PASS',scenarios,'contact cases (3 board directions × 3 blockers orientations × 4 × 4 sizes), exact drawn contact and zero overlap, OBB-derived safe gap measured:',min,maximum);
