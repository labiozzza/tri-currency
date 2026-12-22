import {level,start,launch,tick,active,cleared,endCheck,type Game,type Level} from './engine';
function ok(x:unknown,message='assertion failed'){if(!x)throw Error(message)}
function settle(g:Game){for(let t=0;t<250&&active(g);t++){tick(g);unique(g)}ok(!active(g),'trip timed out')}
function unique(g:Game){const all=g.buses.flatMap(b=>b.load);ok(new Set(all).size===all.length);for(const [i,b] of g.buses.entries())for(const j of b.load){ok(g.people[j].bus===i);ok(g.people[j].c===b.c)}}
let trips=0,returns=0;
for(let i=0;i<30;i++){
 const l=level(i),g=start(l);
 for(const c of [0,1,2,3])ok(l.buses.filter(b=>b.c===c).reduce((s,b)=>s+b.cap,0)===l.people.filter(p=>p.c===c).length);
 for(const [id,b] of g.buses.entries())for(let attempts=0;b.state!=='departed';attempts++){
  ok(attempts<12,'solver budget');ok(launch(g,id),'launch '+i+'/'+id);trips++;settle(g);if(b.state==='parked'){ok(b.load.length>0);returns++}
 }
 ok(g.status==='won','not won '+i);ok(g.people.every(p=>p.state==='departed'));
}
const f=level(0);const b=(x:number,dir:number)=>({...f.buses[0],x,y:0,dir,cap:10,load:[]});
const cycle=start({w:3,h:3,buses:[b(0,1),b(1,3)],people:f.people});ok(!cleared(cycle,0)&&!cleared(cycle,1));ok(!launch(cycle,1)&&cycle.moves===0);endCheck(cycle);ok(cycle.status==='lost');
const l:Level={w:4,h:3,buses:[b(0,0),b(1,0),b(2,0),b(3,0)],people:[]};l.people=l.buses.flatMap(()=>f.people.slice(0,10).map((x,j)=>({...x,c:l.buses[0].c,pos:(.75+j*.0001)%1})));
const g=start(l);ok(launch(g,0)&&launch(g,1)&&launch(g,2));ok(!launch(g,3)&&g.moves===3);
let aboard=false;for(let i=0;i<70;i++){tick(g);unique(g);aboard ||=g.people.some(p=>p.state==="aboard");ok(g.status!=="won")}ok(aboard)
ok(g.buses.every(b=>b.load.length<=b.cap));ok(launch(g,3));settle(g);
const wrap=start({w:3,h:3,buses:[{...b(0,0),pos:.998,state:'ring',left:.85,cap:1}],people:[{c:b(0,0).c,pos:.001,state:'walking',bus:-1,wait:0}]});
tick(wrap);ok(wrap.people[0].state==='boarding');ok(wrap.status==='play');while(active(wrap))tick(wrap);ok(wrap.status==='won');
console.log('PASS: 30/30 levels, '+trips+' trips incl. '+returns+' partial returns; nonfull deadlock, blocked taps, concurrent ownership/capacity and swept wrap, departure-only win');
