export const palette=['#ee6469','#5798f5','#54c495','#ffd16c','#b58df4','#ff995e','#4bc0cf','#ee90be','#8f9ba7','#a5c95b'];
export const marks=['●','■','▲','◆','✚','⬟','✦','♥','☰','◎'];
export const N=6,M=5,MAX=156,PERIOD=780,BEAT=12;
export const cap=[2,4,6,10];
export type Vehicle={id:number,c:number,k:number,load:number,state:'drive'|'park'|'reverse',age:number,lane:number};
export type Person={id:number,c:number,p:number,state:'entry'|'walk'|'board',age:number,bay:number};
export type Game={t:number,score:number,departed:number,seed:number,index:number,stale:number,lost:boolean,spawnColor:number,deck:number[],q:Vehicle[][],bays:(Vehicle|null)[],crowd:Person[],events:string[]};
export const colors=(g:Game)=>Math.min(10,3+Math.floor(g.departed/5));
function rng(g:Game){g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return g.seed/4294967296}
const rand=(g:Game,n:number)=>Math.floor(rng(g)*n);
function vehicle(g:Game,lane:number):Vehicle{
 const r=rng(g),k=r<.12?0:r<.45?1:r<.75?2:3;
 return {id:++g.index,c:rand(g,colors(g)),k,load:0,state:'drive',age:0,lane};
}
function person(g:Game,c:number,p:number,entry=false):Person{return {id:++g.index,c,p,state:entry?'entry':'walk',age:0,bay:-1}}
export function create(seed=793):Game{
 const g:Game={t:0,score:0,departed:0,seed:seed>>>0,index:0,stale:0,lost:false,spawnColor:0,deck:[],q:[],bays:[null,null,null,null],crowd:[],events:[]};
 g.q=Array.from({length:N},(_,l)=>Array.from({length:M},()=>vehicle(g,l)));
 g.q.forEach((col,l)=>col[0].c=l%3);
 g.crowd=Array.from({length:84},(_,i)=>person(g,i%3,(i*PERIOD/84)|0));
 return g;
}
export function launch(g:Game,lane:number,row:number){
 if(g.lost||row!==0||!g.q[lane]?.length){g.events.push('blocked');return false}
 const bay=g.bays.indexOf(null);
 if(bay<0){g.events.push('blocked');return false}
 const v=g.q[lane].shift()!;
 g.bays[bay]=v;v.state='drive';v.age=0;g.q[lane].push(vehicle(g,lane));
 g.events.push('start');g.stale=0;return true;
}
const gate=(bay:number)=>[260,350,434,520][bay];
export function wave(g:Game){
 // Materialize a four-person group as a unit. No unbounded deferred backlog.
 if(g.crowd.length>MAX-4)return;
 if(!g.deck.length){const round=Array.from({length:colors(g)},(_,i)=>i);for(let i=round.length-1;i>0;i--){const a=rand(g,i+1);[round[i],round[a]]=[round[a],round[i]]}
 // During gridlock use a biased subgroup of colors actually walking; this makes a real stalemate possible but does not discard booked incoming groups.
 g.deck=round.filter(c=>g.bays.some(b=>!b)||g.crowd.some(p=>p.c===c));
 if(!g.deck.length)g.deck=[round[0]];
 }
 const c=g.deck.shift()!;g.spawnColor=c;
 for(let j=0;j<4;j++)g.crowd.push(person(g,c,j*9,true));
}
export function checkLoss(g:Game){
 const pinned=g.bays.every(b=>b?.state==='park');
 const possible=g.bays.some(b=>b&&(g.crowd.some(p=>p.c===b.c&&(p.state==='walk'||p.state==='entry'||p.state==='board'))||(g.crowd.length<=MAX-4&&g.deck.includes(b.c))));
 if(pinned&&!possible)g.stale++;else g.stale=0;
 if(g.stale>=PERIOD){g.lost=true;g.events.push('lost')}
}
export function tick(g:Game){
 if(g.lost)return;
 g.events.length=0;g.t++;
 for(const [i,b] of g.bays.entries())if(b){
  b.age++;
  if(b.state==='drive'&&b.age>=45){b.state='park';b.age=0;g.events.push('brake')}
  if(b.state==='park'&&b.load>=cap[b.k]&&!g.crowd.some(p=>p.state==='board'&&p.bay===i)){b.state='reverse';b.age=0;g.events.push('door')}
  if(b.state==='reverse'&&b.age>=54){g.bays[i]=null;g.departed++;g.events.push('departed')}
 }
 for(const p of g.crowd){
  if(p.state==='entry'){p.age++;if(p.age>=60+p.p){p.state='walk';p.age=0;p.p=190;}continue}
  if(p.state==='board'){p.age++;continue}
  p.p=(p.p+1)%PERIOD;
  for(const [i,b] of g.bays.entries())if(p.p===gate(i)&&b?.state==='park'&&b.c===p.c&&b.load<cap[b.k]){
   p.state='board';p.age=0;p.bay=i;b.load++;g.events.push('steps');g.stale=0;break;
  }
 }
 const before=g.crowd.length;g.crowd=g.crowd.filter(p=>p.state!=='board'||p.age<23);g.score+=before-g.crowd.length;
 if(g.t%(BEAT*5)===0)wave(g);checkLoss(g);
}
