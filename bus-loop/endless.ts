import {feederLength} from './feeder';
import {N,M,open,certificate,inward,outward,arrival,type Route} from './roads';
export {N,M,open,certificate} from './roads';
export const palette=['#ee6469','#5798f5','#54c495','#ffd16c','#b58df4','#ff995e','#4bc0cf','#ee90be','#8f9ba7','#a5c95b'];
export const marks=['●','■','▲','◆','✚','⬟','✦','♥','☰','◎'];
export const MAX=180,PERIOD=780,BEAT=12;
export const cap=[2,4,6,10];
export type Vehicle={id:number,c:number,k:number,load:number,state:'drive'|'park'|'reverse',age:number,lane:number,dir:number,route?:Route};
export type Person={id:number,c:number,p:number,state:'walk'|'board',age:number,bay:number,merge?:number};
export type Queued={id:number,c:number,p:number,group:number};
export const GROUP=6,QUEUE_GAP=8,GROUP_GAP=16;
export type Game={t:number,score:number,departed:number,seed:number,index:number,stale:number,lost:boolean,spawnColor:number,deck:number[],line:Queued[],entryCount:number,queueHeld:boolean,q:(Vehicle|null)[][],refill:{lane:number,v:Vehicle,age:number}|null,bays:(Vehicle|null)[],crowd:Person[],events:string[]};
export const colors=(g:Game)=>Math.min(10,3+Math.floor(g.departed/5));
function rng(g:Game){g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return g.seed/4294967296}
const rand=(g:Game,n:number)=>Math.floor(rng(g)*n);
function vehicle(g:Game,lane:number):Vehicle{
 const r=rng(g),k=r<.12?0:r<.45?1:r<.75?2:3;
 return {id:++g.index,c:rand(g,colors(g)),k,load:0,state:'drive',age:0,lane,dir:1};
}
function person(g:Game,c:number,p:number):Person{return {id:++g.index,c,p,state:'walk',age:0,bay:-1}}
export function create(seed=793):Game{
 const g:Game={t:0,score:0,departed:0,seed:seed>>>0,index:0,stale:0,lost:false,spawnColor:0,deck:[],line:[],entryCount:0,queueHeld:false,q:[],refill:null,bays:[null,null,null,null],crowd:[],events:[]};
 g.q=Array.from({length:N},(_,l)=>Array.from({length:M},()=>vehicle(g,l)));
 // All-up is a certificate baseline. Mutations are kept only if total evacuation still exists.
 g.q.forEach((line,l)=>{line[0]!.c=l%3;line.forEach((v,j)=>{const before=v!.dir;v!.dir=rand(g,3);if(!certificate(g.q))v!.dir=before;});});
 g.crowd=Array.from({length:108},(_,i)=>person(g,Math.floor(i/6)%3,(i*PERIOD/108)|0));
 for(let front=feederLength-11;front>GROUP*QUEUE_GAP;front-=(GROUP-1)*QUEUE_GAP+GROUP_GAP)wave(g,front);
 return g;
}
export const busy=(g:Game)=>!!g.refill||g.bays.some(v=>v&&v.state!=='park');
export function launch(g:Game,lane:number,row:number){
 if(g.lost||busy(g)||!open(g.q,lane,row)){g.events.push('blocked');return false}
 const k=g.bays.indexOf(null);
 if(k<0){g.events.push('blocked');return false}
 const v=g.q[lane][row]!;
 g.q[lane][row]=null;
 g.bays[k]=v;v.state='drive';v.age=0;v.route=inward(lane,row,v.dir,k);
 g.events.push('start');g.stale=0;return true;
}
export function tryRefill(g:Game){
 if(busy(g))return false;
 for(let lane=0;lane<N;lane++)if(!g.q[lane][M-1]){
  const v=vehicle(g,lane);
  for(const dir of [rand(g,3),0,1,2]){
   v.dir=dir;g.q[lane][M-1]=v;
   const safe=certificate(g.q);g.q[lane][M-1]=null;
   if(safe){v.route=arrival(lane);g.refill={lane,v,age:0};return true}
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
 if(g.refill&&++g.refill.age>=(g.refill.v.route?.ticks||1)){const r=g.refill;g.q[r.lane][M-1]=r.v;g.refill=null;}
 if(g.t%180===0)tryRefill(g);
 for(const [i,b] of g.bays.entries())if(b){
  b.age++;
  if(b.state==='drive'&&b.age>=(b.route?.ticks||1)){b.state='park';b.age=0;g.events.push('brake')}
  if(b.state==='park'&&!busy(g)&&b.load>=cap[b.k]&&!g.crowd.some(p=>p.state==='board'&&p.bay===i)){b.state='reverse';b.age=0;b.route=outward(i);g.events.push('door')}
  if(b.state==='reverse'&&b.age>=(b.route?.ticks||1)){g.bays[i]=null;g.departed++;g.events.push('departed')}
 }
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
