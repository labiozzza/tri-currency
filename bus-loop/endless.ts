import {safeRoute,blockedProbe,yieldingRoute} from './traffic';
import {feederLength} from './feeder';
import {N,M,open,certificate,inward,outward,arrival,arrivalSide,arrivalTop,duration,type Route} from './roads';
export {N,M,open,certificate} from './roads';
export const palette=['#ee6469','#5798f5','#54c495','#ffd16c','#b58df4','#ff995e','#4bc0cf','#ee90be','#8f9ba7','#a5c95b'];
export const marks=['●','■','▲','◆','✚','⬟','✦','♥','☰','◎'];
export const MAX=180,PERIOD=780,BEAT=12;
// Short proactive reservation cadence (old v13 waited 180 ticks).
export const REFILL_INTERVAL=12;
export const cap=[2,4,6,10];
export type Vehicle={id:number,c:number,k:number,load:number,state:'drive'|'park'|'reverse',age:number,lane:number,dir:number,route?:Route};
export type Person={id:number,c:number,p:number,state:'walk'|'board',age:number,bay:number,merge?:number};
export type Queued={id:number,c:number,p:number,group:number};
export const GROUP=6,QUEUE_GAP=8,GROUP_GAP=16;
export type Pending={id:number,lane:number,row:number,bay:number};
export type Probe={id:number,lane:number,row:number,route:Route,age:number,blocker?:{id:number,lane:number,row:number}};
export type Game={t:number,score:number,departed:number,seed:number,index:number,stale:number,lost:boolean,spawnColor:number,deck:number[],line:Queued[],entryCount:number,queueHeld:boolean,q:(Vehicle|null)[][],pending?:Pending[],probes?:Probe[],refill:{lane:number,row?:number,v:Vehicle,age:number}|null,bays:(Vehicle|null)[],crowd:Person[],events:string[]};
export const colors=(g:Game)=>Math.min(10,3+Math.floor(g.departed/5));
function rng(g:Game){g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return g.seed/4294967296}
const rand=(g:Game,n:number)=>Math.floor(rng(g)*n);
function vehicle(g:Game,lane:number):Vehicle{
 const r=rng(g),k=r<.12?0:r<.45?1:r<.75?2:3;
 return {id:++g.index,c:rand(g,colors(g)),k,load:0,state:'drive',age:0,lane,dir:1};
}
function person(g:Game,c:number,p:number):Person{return {id:++g.index,c,p,state:'walk',age:0,bay:-1}}
export function create(seed=793):Game{
 const g:Game={t:0,score:0,departed:0,seed:seed>>>0,index:0,stale:0,lost:false,spawnColor:0,deck:[],line:[],entryCount:0,queueHeld:false,q:[],pending:[],refill:null,bays:[null,null,null,null],crowd:[],events:[]};
 g.q=Array.from({length:N},(_,l)=>Array.from({length:M},()=>vehicle(g,l)));
 // All-up is a certificate baseline. Mutations are kept only if total evacuation still exists.
 g.q.forEach((line,l)=>{line[0]!.c=l%3;line.forEach((v,j)=>{const before=v!.dir;v!.dir=rand(g,3);if(!certificate(g.q))v!.dir=before;});});
 g.crowd=Array.from({length:108},(_,i)=>person(g,Math.floor(i/6)%3,(i*PERIOD/108)|0));
 for(let front=feederLength-11;front>GROUP*QUEUE_GAP;front-=(GROUP-1)*QUEUE_GAP+GROUP_GAP)wave(g,front);
 return g;
}
export const busy=(g:Game)=>!!g.refill||g.bays.some(v=>v&&v.state!=='park');
export const requests=(g:Game)=>g.pending??(g.pending=[]);
export const reserved=(g:Game,k:number)=>!!g.bays[k]||requests(g).some(p=>p.bay===k);
export const waitingFor=(g:Game,lane:number,row:number)=>requests(g).some(p=>p.lane===lane&&p.row===row);
export const freeBays=(g:Game)=>g.bays.map((_,i)=>i).filter(i=>!reserved(g,i));
function dispatch(g:Game,p:Pending,allowYield=true){
 const v=g.q[p.lane]?.[p.row];if(!v||v.id!==p.id||g.probes?.some(a=>a.id===p.id||(a.blocker?.id===p.id&&a.age<=a.route.ticks+12))||g.bays[p.bay]||!open(g.q,p.lane,p.row))return false;
 const direct=inward(p.lane,p.row,v.dir,p.bay);
 const r=allowYield?yieldingRoute(g,v,direct):safeRoute(g,v,direct,'park')?direct:null;if(!r)return false;
 g.q[p.lane][p.row]=null;g.bays[p.bay]=v;v.state='drive';v.age=0;v.route=r;
 g.events.push('start');g.stale=0;return true;
}
export function launch(g:Game,lane:number,row:number){
 const v=g.q[lane]?.[row];
 if(g.lost||!v||waitingFor(g,lane,row)||g.probes?.some(p=>p.id===v.id)){g.events.push('blocked');return false}
 if(!open(g.q,lane,row)){
  if(g.probes?.some(p=>p.blocker?.id===v.id&&p.age<=p.route.ticks+12)){g.events.push('blocked');return false}
  const contact=blockedProbe(g,v,lane,row);
  if(!contact){g.events.push('impact');return false}
  (g.probes??=[]).push({id:v.id,lane,row,...contact,age:0});
  g.events.push('probe');return true;
 }
 const slots=freeBays(g).sort((a,b)=>inward(lane,row,v.dir,a).ticks-inward(lane,row,v.dir,b).ticks||a-b);
 if(!slots.length){g.events.push('blocked');return false}
 for(const allowYield of [false,true])for(const k of slots)if(dispatch(g,{id:v.id,lane,row,bay:k},allowYield))return true;
 // If an inbound car is already reserved at a destination, a newly queued
 // move must also remain open when that car reaches the cell.
 const r=g.refill;
 if(r){const rr=r.row??M-1;g.q[r.lane][rr]=r.v;const staysOpen=open(g.q,lane,row);g.q[r.lane][rr]=null;if(!staysOpen){g.events.push('blocked');return false}}
 requests(g).push({id:v.id,lane,row,bay:slots[0]});g.events.push('queued');g.stale=0;return true;
}
export function tryPending(g:Game){
 // Preserve the selected car on the board while awaiting a safe corridor;
 // keep its parking reservation unique. Unrelated requests needn't wait.
 for(const p of [...requests(g)])if(dispatch(g,p))g.pending=g.pending!.filter(x=>x!==p);
}
type RefillCandidate={lane:number,row:number,route:Route,preferred:number};
function refillCandidates(g:Game):RefillCandidate[]{
 const out:RefillCandidate[]=[];
 // Fill the deepest available slot first from every open approach. Filling
 // the mouth of an aisle first would seal the empty slots behind it.
 for(let lane=0;lane<N;lane++){
  let j=M-1;while(j>=0&&!g.q[lane][j])j--;
  if(j<M-1)out.push({lane,row:j+1,route:arrival(lane,j+1),preferred:1});
  j=0;while(j<M&&!g.q[lane][j])j++;
  if(j>0)for(const side of [-1,1] as const)out.push({lane,row:j-1,route:arrivalTop(lane,j-1,side),preferred:side<0?2:0});
 }
 for(let j=0;j<M;j++){
  let lane=0;while(lane<N&&!g.q[lane][j])lane++;
  if(lane>0)out.push({lane:lane-1,row:j,route:arrivalSide(lane-1,j,-1),preferred:2});
  lane=N-1;while(lane>=0&&!g.q[lane][j])lane--;
  if(lane<N-1)out.push({lane:lane+1,row:j,route:arrivalSide(lane+1,j,1),preferred:0});
 }
 return out.sort((a,b)=>a.route.ticks-b.route.ticks||a.row-b.row||a.lane-b.lane);
}
export function tryRefill(g:Game){
 if(g.refill)return false;
 for(const c of refillCandidates(g)){
  const {lane,row,route,preferred}=c;
  if(g.q[lane][row])continue;
  const v=vehicle(g,lane);
  for(const dir of new Set([preferred,rand(g,3),0,1,2])){
   v.dir=dir;g.q[lane][row]=v;
   const safe=certificate(g.q)&&requests(g).every(p=>open(g.q,p.lane,p.row));g.q[lane][row]=null;
   if(safe){v.route=route;if(safeRoute(g,v,route,'refill')){g.refill={lane,row,v,age:0};return true}}
  }
 }
 return false;
}
const gate=(bay:number)=>[260,350,434,520][bay];
export function wave(g:Game,front=(GROUP-1)*QUEUE_GAP+5){
 if(g.line.at(-1)&&g.line.at(-1)!.p<front+GROUP_GAP)return false;
 if(!g.deck.length){const round=Array.from({length:colors(g)},(_,i)=>i);
  for(let i=round.length-1;i>0;i--){const a=rand(g,i+1);[round[i],round[a]]=[round[a],round[i]]}
  // In gridlock provide groups that are already represented on the ring.
  // Previously emitted groups are immutable, never selected again or rearranged.
  g.deck=round.filter(c=>g.bays.some(b=>!b)||g.crowd.some(p=>p.c===c));
  if(!g.deck.length)g.deck=[round[0]];
 }
 const c=g.deck.shift()!;g.spawnColor=c; const group=g.index+1;
 for(let j=0;j<GROUP;j++)g.line.push({id:++g.index,c,p:front-j*QUEUE_GAP,group});
 return true;
}
export function moveQueue(g:Game){
 let front=feederLength,group=-1;
 for(const q of g.line){
  const gap=group===-1?0:q.group===group?QUEUE_GAP:GROUP_GAP;
  q.p=Math.max(q.p,Math.min(q.p+1.27,front-gap));front=q.p;group=q.group;
 }
 const next=g.line[0];
 if(next&&next.p>=feederLength-.001&&g.crowd.length<MAX){
  const q=g.line.shift()!;
  g.crowd.push({id:q.id,c:q.c,p:190,state:'walk',age:0,bay:-1,merge:13});g.entryCount++;
 }
 g.queueHeld=g.crowd.length>=MAX;
 wave(g);
}
export function checkLoss(g:Game){
 const pinned=g.bays.every(b=>b?.state==='park');
 const canReach=g.line.slice(0,Math.max(0,MAX-g.crowd.length));
 const possible=g.bays.some(b=>b&&(g.crowd.some(p=>p.c===b.c)||canReach.some(p=>p.c===b.c)));
 if(pinned&&!possible)g.stale++;else g.stale=0;
 if(g.stale>=PERIOD){g.lost=true;g.events.push('lost')}
}
export function tick(g:Game){
 if(g.lost)return;
 g.events.length=0;g.t++;
 for(const p of g.probes||[])if(++p.age===p.route.ticks)g.events.push('impact');
 if(g.probes?.length)g.probes=g.probes.filter(p=>p.age<duration(p.route));
 if(g.refill&&++g.refill.age>=(g.refill.v.route?.ticks||1)){
  const r=g.refill,j=r.row??M-1;
  // The target was empty when reserved and cannot be occupied by another
  // arrival or a player dispatch. Never overwrite a parked vehicle.
  if(!g.q[r.lane][j])g.q[r.lane][j]=r.v;
  g.refill=null;
 }
 
 for(const [i,b] of g.bays.entries())if(b){
  b.age++;
  if(b.state==='drive'&&b.route?.hold){const [at,wait]=b.route.hold;if(b.age===at)g.events.push('yield');else if(b.age===at+wait)g.events.push('resume-drive')}
  if(b.state==='drive'&&b.age>=(b.route?duration(b.route):1)){b.state='park';b.age=0;g.events.push('brake')}
  if(b.state==='reverse'&&b.age>=(b.route?.ticks||1)){g.bays[i]=null;g.departed++;g.events.push('departed')}
 }
 // Advance all existing motions to the same simulation instant before making
 // reservations. Full vehicles have departure priority; they can reverse while
 // another car advances if their time-indexed swept corridors are safe.
 for(const [i,b] of g.bays.entries())if(b?.state==='park'&&b.load>=cap[b.k]&&!g.crowd.some(p=>p.state==='board'&&p.bay===i)){
  const r=outward(i);if(safeRoute(g,b,r,'exit')){b.state='reverse';b.age=0;b.route=r;g.events.push('door')}
 }
 tryPending(g);
 if(g.t%REFILL_INTERVAL===0)tryRefill(g);
 for(const p of g.crowd){
  if(p.state==='board'){p.age++;continue}
  p.p=(p.p+1)%PERIOD;if(p.merge)p.merge--;
  for(const [i,b] of g.bays.entries())if(p.p===gate(i)&&b?.state==='park'&&b.c===p.c&&b.load<cap[b.k]){
   p.state='board';p.age=0;p.bay=i;b.load++;g.events.push('steps');g.stale=0;break;
  }
 }
 const before=g.crowd.length;g.crowd=g.crowd.filter(p=>p.state!=='board'||p.age<23);g.score+=before-g.crowd.length;
 moveQueue(g);checkLoss(g);
}
