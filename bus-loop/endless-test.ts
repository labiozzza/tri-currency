import {create,tick,launch,colors,checkLoss,cap,PERIOD,MAX,N,M} from './endless';
function assert(v:unknown,m:string){if(!v)throw Error(m)}
const g=create(1);
assert(g.crowd.length===84,'initial live crowd');
assert(new Set(g.crowd.map(p=>p.id)).size===84,'unique owners');
assert(g.q.length===N&&g.q.every(l=>l.length===M),'full queue');
assert(!launch(g,0,1)&&g.bays.every(v=>!v),'no blocked lower row');
const old=g.q[0][0].id;
assert(launch(g,0,0)&&g.bays[0]?.id===old&&g.q[0].length===M,'dispatch and refill');
assert(launch(g,1,0)&&launch(g,2,0)&&launch(g,3,0)&&!launch(g,4,0),'four reserved bays');
const bus=g.bays[0]!,p=g.crowd[0];
p.c=(bus.c+1)%3;p.p=259;
tick(g);assert(p.state==='walk','wrong color continues');
p.c=bus.c;p.p=259;tick(g);assert(p.state==='walk'&&bus.load===0,'moving bus cannot board');
for(let i=0;i<45;i++)tick(g);
assert(bus.state==='park','specific bay parked');
p.c=bus.c;p.p=259;
tick(g);assert(p.state==='board'&&p.bay===0&&bus.load>0,'correct color boards when walking past');
const target=cap[bus.k];bus.load=target;
for(let i=0;i<19;i++)tick(g);assert(bus.state==='park','wait until people enter');
for(let i=0;i<8;i++)tick(g);assert(bus.state==='reverse'&&g.bays[0]?.id===old,'space retained backing out');
for(let i=0;i<60;i++)tick(g);assert(g.bays[0]===null&&g.departed>0&&g.score>0,'slot released only after leaving');
const dead=create(42);
for(let i=0;i<4;i++){launch(dead,i,0);const b=dead.bays[i]!;b.state='park';b.c=1}
dead.crowd.forEach(p=>p.c=0);
dead.deck=[1];checkLoss(dead);assert(dead.stale===0,'matching upcoming wave prevents false loss');
dead.deck=[0];for(let i=0;i<PERIOD-1;i++)checkLoss(dead);
assert(!dead.lost,'not before complete loop');checkLoss(dead);assert(dead.lost,'true deadlock');
const settled=dead.t;tick(dead);assert(dead.t===settled,'loss does not evolve');
const prog=create();assert(colors(prog)===3,'start at three');
for(let i=0;i<=7;i++){prog.departed=i*5;assert(colors(prog)===3+i,'unlock all colors')}
prog.departed=1000;assert(colors(prog)===10,'ten-color maximum');
for(let i=0;i<6000;i++)tick(prog);
assert(prog.crowd.length<=MAX&&prog.crowd.length>84,'real replenishment/backpressure');
console.log('PASS: true endless stadium, safe exiting/refill, 4 bays, matching pass and entry animation ownership, backing/departure, delayed game over, 3→10 colors, bounded replenishment.');
const full=create(793);
for(let i=0;i<18000&&!full.lost;i++){
 if(i%17===0&&full.bays.includes(null)){
  const counts=Array(10).fill(0);for(const p of full.crowd)if(p.state==='walk'||p.state==='entry')counts[p.c]++;
  const best=full.q.map((q,j)=>[j,counts[q[0].c]]).sort((a,b)=>b[1]-a[1])[0][0];launch(full,best,0);
 }
 tick(full);
}
assert(full.lost&&full.score===254&&full.departed===47&&colors(full)===10,'full real run progressed to 10 and lost correctly');
console.log('PASS: 254 served, 47 departures, ten colors and true game-over in one deterministic complete session.');
