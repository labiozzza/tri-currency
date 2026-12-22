import {create,tick,launch,open,requests,freeBays,tryRefill,cap,PERIOD,type Game} from './endless';
import {at,certificate,inward,arrival,outward} from './roads';
import {liveBodies,intersects,safeRoute} from './traffic';
function ok(v:unknown,m:string){if(!v)throw Error(m)}
let max=0,checks=0,refills=0,departures=0,queuedCount=0,mixed=0,refillMixed=0;
function sweepCheck(g:Game){
 // Validate the actual displayed interpolated positions using unpadded body
 // geometry. The planner reserves a conservative extra clearance.
 for(const u of [0,.125,.25,.375,.5,.625,.75,.875]){
  const bodies=liveBodies(g,u),ids=bodies.map(b=>b.id);ok(new Set(ids).size===ids.length,'duplicate rendered vehicle ID');
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){const a=bodies[i],b=bodies[j];if(a.moving||b.moving){ok(!intersects(a,a.k,b,b.k,0),'intersecting swept bodies '+JSON.stringify({t:g.t,u,a,b}));checks++}}
 }
 const rs=requests(g);ok(new Set(rs.map(p=>p.bay)).size===rs.length,'duplicate bay reservation');
 ok(new Set(rs.map(p=>p.id)).size===rs.length,'duplicate pending car');ok(rs.every(p=>!g.bays[p.bay]&&g.q[p.lane][p.row]?.id===p.id),'pending car and its reserved bay must exist');
 ok(g.bays.filter(Boolean).length+rs.length<=4,'parking capacity');
 max=Math.max(max,g.bays.filter(v=>v&&v.state!=='park').length);
 if(g.bays.some(v=>v?.state==='drive')&&g.bays.some(v=>v?.state==='reverse'))mixed++;
 if(g.refill&&g.bays.some(v=>v&&v.state!=='park'))refillMixed++;
}
const g=create(793);
for(const [i,j] of [[0,0],[4,0],[5,0],[5,2]])ok(launch(g,i,j),'four eligible launch requests accepted');
ok(g.bays.filter(v=>v?.state==='drive').length===3,'default seed three true starts');ok(requests(g).length===1,'conflicting car pending');
ok(!launch(g,5,0),'duplicate pending press ignored');ok(!freeBays(g).length,'four reservations held');
for(let t=0;t<480;t++){sweepCheck(g);tick(g);if(t===25){const saved=JSON.parse(JSON.stringify(g));ok(JSON.stringify(saved.pending)===JSON.stringify(g.pending),'pending serialized');}}
ok(requests(g).length===0,'queued route eventually started');ok(g.bays.every(v=>!v||v.state==='park'||v.state==='reverse'),'all pending eventually parks or leaves');
for(let seed=0;seed<24;seed++){
 const s=create(seed);const types=new Set<number>();let lastDeparted=0,wasRefill=false;
 for(let t=0;t<650;t++){
  if(t%17===0&&!s.lost){
   for(let i=0;i<6&&freeBays(s).length;i++)for(let j=0;j<5&&freeBays(s).length;j++){
    if(open(s.q,i,j)&&!requests(s).some(p=>p.lane===i&&p.row===j)){
     const v=s.q[i][j]!;types.add(v.k);if(launch(s,i,j)&&requests(s).some(p=>p.id===v.id))queuedCount++;
    }
   }
  }
  sweepCheck(s);tick(s);
  if(!wasRefill&&s.refill)refills++;wasRefill=!!s.refill;
  if(s.departed>lastDeparted){departures+=s.departed-lastDeparted;lastDeparted=s.departed;}
 }
 ok(certificate(s.q),'refill/queue remains solvable');
}
ok(max>=3&&queuedCount>0&&departures>0&&refills>0&&mixed>0&&refillMixed>0,'observed real concurrent starts, conflict queue, departures, refill');
console.log('PASS swept collision-free samples',checks,'max simultaneous bay routes',max,'queued requests',queuedCount,'departures',departures,'refills',refills,'mixed drive/reverse ticks',mixed,'mixed refill/traffic ticks',refillMixed);
let exact=0;const kinds=new Set<number>(),orientations=new Set<number>();
for(let seed=0;seed<72;seed++){
 const s=create(seed),cert=certificate(s.q)!;
 for(const [i,j] of cert){
  const v=s.q[i][j]!;kinds.add(v.k);orientations.add(v.dir);
  ok(launch(s,i,j)&&s.bays.some(b=>b?.id===v.id),'single certified route must dispatch immediately with empty road '+seed+' '+i+' '+j);
  ok(requests(s).length===0,'empty road cannot queue a certified route');
  // Remove only the resulting reserved bay for the geometric certificate:
  // the previous route has finished and left before the next certificate step.
  s.bays[s.bays.findIndex(b=>b?.id===v.id)]=null;exact++;
 }
}
ok(kinds.size===4&&orientations.size===3&&exact===2160,'all vehicle types and orientations certified');
console.log('PASS '+exact+' certified dispatches through actual reservation planner (4 vehicle sizes, 3 directions)');
