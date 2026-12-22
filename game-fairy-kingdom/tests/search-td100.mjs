import * as E from './legacy-fixture.mjs';
import {pathToFileURL} from 'node:url';
const frames=g=>Array.from({length:120},(_,i)=>E.pointOnPath(g.level,i*E.pathLength(g.level)/119));
const profiles=[
 [1.08,1.2,1.08,1.13,1.05,.9,.89,1.01],
 [1.09,1.57,1.9,1,.8,.8,.6,.8],
 [1.7,1.26,1.06,.85,.78,.6,.55,.6],
 [.87,1.43,1.05,.92,.89,1,.8,.91],
 [1.04,1.15,1.37,.99,.90,.65,.7,.7],
 [1.25,1.38,1.66,.62,.55,.55,.7,.65],
 [1.63,1.01,1.45,.64,.55,.55,.7,.65],
 [1.11,1.48,.92,.81,.83,.7,.9,.8]];
const ids=['archer','crystal','sun','barracks','archerBarracks','kennel','monkBarracks','grove'];
function policy(g,pf,uf,reach,hero){
 const level=E.levelInfo(g),pts=frames(g),dmg=Object.fromEntries(ids.map((x,i)=>[x,pf[i]]));
 const score=(p,k,rank)=>pts.reduce((n,[x,y],i)=>n+(Math.hypot(x-p.x,y-p.y)<E.TOWERS[k].range+9*(rank-1)?1+reach*(Math.abs(i-63)/60):0),0)*dmg[k];
 while(true){
  const options=[], legal=E.unlocks(g).towers;
  for(const p of level.pads){
   const t=g.towers.find(a=>a.pad===p.id);
   if(t){const n=E.upgradeCost(t.type,t.rank);if(n>0&&n<=g.gold)options.push([score(p,t.type,t.rank+1)*uf*(135/n)**.35,p.id,t.type,true]);}
   else for(const k of legal)if(E.TOWERS[k].cost<=g.gold&&(!p.allowed||p.allowed.includes(k))){
    const count=g.towers.filter(t=>t.type===k).length;
    options.push([score(p,k,1)*.82**count*(135/E.TOWERS[k].cost)**.35,p.id,k,false]);
   }
  }
  options.sort((a,b)=>b[0]-a[0]);if(!options.length)break;
  const [,p,k,u]=options[0];const c=E.previewUpgrade(g,p)?.choices;const selection=c?.length?c[k==='sun'?(hero?0:1):k==='archer'?(hero?0:1):k==='crystal'?(hero?1:0):0]?.id:undefined;
  if(!(u?E.upgrade(g,p,selection):E.buy(g,p,k)))throw Error('policy purchase');
  if(k==='sun'||k==='crystal'&&hero)E.target(g,p,'strong');
 }
}
export function tryAlternative(index, search=false){
 const winners=[];
 // Distinct real approaches: tower concentration, air coverage, or slow and
 // anti-armor. All use normal placements, real costs and actual engine ticks.
 for(const [p,pf] of profiles.entries())for(const uf of [.78,.55,1.02])for(const reach of [0,.5]) {
  const g=E.newGame(index);
  while(g.status==='ready'){policy(g,pf,uf,reach,p%2);E.startWave(g);while(g.status==='wave')E.step(g,150);}
  if(g.status==='won'){winners.push({p,uf,reach,hp:g.lives,state:g});if(!search)return winners[0];}
 }
 return search?winners.sort((a,b)=>b.hp-a.hp):null;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const id of process.argv.slice(2).map(Number)){
  const winners=tryAlternative(id-1,true).slice(0,9).map(({state,...w})=>w);
  console.log(id,winners);
 }
}
