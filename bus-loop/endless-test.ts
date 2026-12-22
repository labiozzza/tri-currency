import {create,tick,launch,colors,checkLoss,cap,PERIOD,MAX,tryRefill,busy,moveQueue} from './endless';
import {N,M,col,row,at,open,certificate,inward,outward,type Route} from './roads';
function ok(v:unknown,m:string){if(!v)throw Error(m)}
const size=[[17,31],[27,35],[31,44],[34,52]].map(x=>x.map(y=>y*.77/2));
function overlap(x:number,y:number,a:number,k:number,xx:number,yy:number,b:number,h:number){
 const pos=[x-xx,y-yy],axes=(r:number)=>[[Math.cos(r),Math.sin(r)],[-Math.sin(r),Math.cos(r)]],u=axes(a),v=axes(b),dot=(m:number[],n:number[])=>m[0]*n[0]+m[1]*n[1],limit=(ax:number[],pairs:number[][],id:number)=>size[id][0]*Math.abs(dot(ax,pairs[0]))+size[id][1]*Math.abs(dot(ax,pairs[1]));
 return [...u,...v].every(ax=>Math.abs(dot(ax,pos))+.8<limit(ax,u,k)+limit(ax,v,h));
}
let certificates=0,routes=0;
for(let seed=0;seed<72;seed++){
 const g=create(seed),cert=certificate(g.q);
 ok(cert?.length===30,'full clearance certificate');
 const grid=g.q.map(q=>q.slice());
 for(const [i,j] of cert!){
  ok(open(grid,i,j),'certificate uses the gameplay obstruction rule');
  const v=grid[i][j]!,r=inward(i,j,v.dir,3);grid[i][j]=null;
  let last=at(r,0);
  for(let t=.75;t<=r.ticks;t+=.75){
   const p=at(r,t);ok(Math.hypot(p.x-last.x,p.y-last.y)<3,'continuous road without jumps');last=p;
   for(let x=0;x<N;x++)for(let y=0;y<M;y++){
    const z=grid[x][y];if(z)ok(!overlap(p.x,p.y,p.a,v.k,col(x),row(y),[-Math.PI/2,0,Math.PI/2][z.dir],z.k),'collision on route '+seed+' '+i+' '+j+' '+x+' '+y);
   }
  }
  routes++;
 }certificates++;
}
const g=create(793);const [i,j]=certificate(g.q)![0];const old=g.q[i][j]!.id;
ok(launch(g,i,j)&&g.bays[0]?.id===old&&g.q[i][j]===null,'dispatch with reserve');
ok(!launch(g,i,j)&&busy(g),'duplicate launch rejected');
const b=g.bays[0]!,p=g.crowd[0];while(b.state==='drive')tick(g);ok(b.state==='park','parked');
p.c=(b.c+1)%3;p.p=259;tick(g);ok(p.state==='walk','wrong color continues');
p.c=b.c;p.p=259;tick(g);ok(p.state==='board'&&p.bay===0,'matching walker boards only at pass');b.load=cap[b.k];
for(let i=0;i<19;i++)tick(g);ok(b.state==='park','wait until passenger finishes');
for(let i=0;i<10;i++)tick(g);ok(b.state==='reverse'&&g.bays[0]?.id===old,'bay held during reverse');
while(g.bays[0])tick(g);ok(g.departed===1&&g.score>0,'reserve released at exit');
for(let l=0;l<N;l++)g.q[l][M-1]=null;
ok(tryRefill(g),'refill enters from bottom');const slot=g.refill!.lane;while(g.refill)tick(g);
ok(g.q[slot][M-1]&&certificate(g.q),'completed refill still admits full egress');
const d=create();for(let i=0;i<4;i++)d.bays[i]={...d.q[0][0]!,c:1,state:'park'};
d.crowd.forEach(p=>p.c=0);d.line[0].c=1;checkLoss(d);ok(d.stale===0,'matching wave not false loss');
d.line.forEach(p=>p.c=0);for(let i=0;i<PERIOD-1;i++)checkLoss(d);ok(!d.lost,'must wait full lap');checkLoss(d);ok(d.lost,'true deadlock');
for(let i=0;i<=7;i++){g.departed=i*5;ok(colors(g)===i+3,'unlock all colors')}
for(let i=0;i<6000;i++)tick(g);ok(g.crowd.length<=MAX,'bounded replenishment');
console.log('PASS '+certificates+' full certificates, '+routes+' collision-checked road paths, directed blocking, safe route reservations, matching boarding, departure, certified refill, delayed true loss and 3-10 colors');

const queue=create(793);
const original=queue.line.map(p=>({id:p.id,c:p.c,group:p.group}));
let pos=0;
for(let t=0;t<360&&pos<original.length;t++){
 const before=queue.entryCount;const head=queue.line[0];moveQueue(queue);
 if(queue.entryCount>before){const expected=original[pos++],actual=queue.crowd.at(-1)!;
  ok(expected.id===head.id&&expected.id===actual.id&&expected.c===actual.c,'visible FIFO identity and color exact');
 }
}
ok(pos>=24,'at least four visible groups replayed');
const frozen=create(22);while(frozen.crowd.length<MAX){const p={...frozen.crowd[0],id:++frozen.index};frozen.crowd.push(p)}
const startHead=frozen.line[0].id;
for(let t=0;t<40;t++)moveQueue(frozen);
ok(frozen.queueHeld&&frozen.line[0].id===startHead&&frozen.entryCount===0,'ring full: immutable front waits');
frozen.crowd.pop();moveQueue(frozen);
ok(frozen.entryCount===1&&frozen.crowd.at(-1)!.id===startHead&&frozen.crowd.length===MAX,'slot opens and same waiting person walks in');
console.log('FIFO real-person identity/order/color, full-ring hold and same-front resumption PASS');
