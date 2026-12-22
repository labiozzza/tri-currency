
import {create,tick,launch,open,requests,freeBays,cap,tryRefill,type Game} from './endless';
import {certificate,N,M,at,row} from './roads';
import {liveBodies,intersects} from './traffic';
function ok(v:unknown,m:string){if(!v)throw Error(m)}
const counts=(g:Game)=>g.q.flat().filter(Boolean).length;
function choose(g:Game){
 const available=g.crowd.filter(p=>p.state==='walk').reduce((a,p)=>(a[p.c]=(a[p.c]||0)+1,a),[] as number[]);
 return g.q.flatMap((line,l)=>line.flatMap((v,j)=>v&&open(g.q,l,j)&&!requests(g).some(p=>p.id===v.id)&&(available[v.c]||0)>=cap[v.k]?[{l,j,v}]:[])).sort((a,b)=>cap[a.v.k]-cap[b.v.k]||(available[b.v.c]||0)-(available[a.v.c]||0)||a.j-b.j||a.l-b.l);
}
let sums=0,samples=0,min=30,above=0,departures=0,arrivals=0,inner=0,overlaps=0,maxGap=0;
for(let seed of [1,9,22,31,79,128,793,982]){
 const g=create(seed);let sum=0,n=0,fills=0,prior:number|undefined;let lastStart=0;
 for(let t=0;t<3600&&!g.lost;t++){
  if(t%12===0&&freeBays(g).length){for(const {l,j} of choose(g)){if(launch(g,l,j))break;}}
  tick(g);
  if(g.refill&&g.refill.v.id!==prior){
   prior=g.refill.v.id;fills++;arrivals++;if((g.refill.row??M-1)!==M-1)inner++;
   const start=at(g.refill.v.route!,0);ok(start.y>=690,'every arrival begins off bottom');
   if(lastStart)maxGap=Math.max(maxGap,g.t-lastStart);lastStart=g.t;
  }
  if(!g.refill)prior=undefined;
  const k=counts(g);sum+=k;n++;sums+=k;samples++;min=Math.min(min,k);if(k>=24)above++;
  if(t%15===0){ok(certificate(g.q),'board stays certified');const b=liveBodies(g,.5);ok(new Set(b.map(x=>x.id)).size===b.length,'unique moving IDs');
   for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){
    const a=b[i],c=b[j];if(a.moving||c.moving){ok(!intersects(a,a.k,c,c.k,0),'overlap '+JSON.stringify({seed,t,a,c}));overlaps++}
   }
  }
 }
 departures+=g.departed;console.log('seed',seed,'departures',g.departed,'arrivals',fills,'mean',+(sum/n/30*100).toFixed(1),'final',counts(g),'lost',g.lost);
}
console.log('TOTAL',JSON.stringify({average:sums/samples/30*100,minimum:min/30*100,percentAtLeast80:above/samples*100,departures,arrivals,inner,overlaps,maxGap}));
if(process.env.NEW==='1'){ok(sums/samples>=24,'mean occupancy >=80%');ok(above/samples>=.85,'>=80% occupancy on at least 85% active ticks');ok(inner>0,'interior arrivals exercised');ok(departures>20,'many departures');}

