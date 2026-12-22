import A from 'node:assert/strict';
import * as E from '../engine.mjs';
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const prefer={archer:'longshot',crystal:'frost',sun:'beam',barracks:'shield',kennel:'swift',grove:'control',archerBarracks:'marksman',monkBarracks:'healer'};
const weights={archer:1.15,crystal:1.15,sun:1.19,barracks:.99,kennel:.81,grove:.97,archerBarracks:.91,monkBarracks:.71};
const key=(x,y)=>x+','+y;
function setup(i,version){
 const g=E.newGame(i);if(version!==2)delete g.layoutVersion;const info=E.levelInfo(g),rc=E.routeCount(g);
 const points=range(rc,r=>range(32,j=>{const [x,y]=E.pointOnPath(g,(j+.5)/32*E.pathLength(g,r),r);return {x,y,w:.78+.37*j/31};}));
 const candidates=new Map();
 for(const x of range(18,j=>28+j*32))for(const y of range(19,j=>28+j*32))if(E.canBuildAt(g,x,y))candidates.set(key(x,y),{x,y});
 for(const p of info.pads)if(E.canBuildAt(g,p.x,p.y))candidates.set(key(p.x,p.y),{x:p.x,y:p.y});
 for(const p of candidates.values())p.base=Object.fromEntries(Object.entries(E.TOWERS).map(([k,m])=>[k,cover(p,m.range,points)]));
 return {g,points,candidates:[...candidates.values()]};
}
const use=(profile,type)=>profile===1?Object.keys(E.TOWER_BRANCHES[type]).find(x=>x!==prefer[type]):profile===2?({archer:'longshot',crystal:'burst',sun:'nova',barracks:'shield',grove:'strike',archerBarracks:'skirmisher',monkBarracks:'caster',kennel:'guard'})[type]:prefer[type];
function cover(p,rad,points){return points.map(l=>l.reduce((n,q)=>n+(((p.x-q.x)**2+(p.y-q.y)**2)<rad**2?q.w:0),0));}
function policy(s,g,profile=0){
 const decisions=[];
 const {points,candidates}=s,types=E.unlocks(g).towers,base={...weights};
 if(profile===1){base.archer=1.36;base.crystal=1.05;base.sun=1.03}
 if(profile===2){base.crystal=1.35;base.sun=1.38;base.archer=1.02}
 if(profile===3){base.archer=1.44;base.crystal=1.13;base.sun=.98;}
 if(profile===4){base.archer=1.05;base.crystal=1.64;base.sun=1.28;}
 const list=key=>g.towers.filter(x=>x.type===key);
 for(let repeats=0;repeats<29;repeats++){
  let best=null;
  const service=points.map((_,i)=>g.towers.reduce((s,t)=>{
   const stats=E.towerStats(t.type,t.rank,t.branch??'legacy');
   const cov=cover(t,stats.range,points)[i];
   return s+cov*(t.rank===1?1:t.rank===2?1.66:2.52)*base[t.type];
  },0))
  const pressure=service.map((x,i)=> (24/(24+x))**(profile===3?.78:profile===4?.29:.55));
  const merit=(cv)=>cv.reduce((x,n,i)=>x+n*pressure[i],0);
  for(const p of candidates){
   if(g.towers.some(t=>dist(t,p)<43)||g.units.some(u=>u.hp>0&&dist(u,p)<29)||g.enemies.some(e=>e.hp>0&&dist(e,p)<29))continue;
   for(const type of types){
    const m=E.TOWERS[type];if(m.cost>g.gold)continue;
    const coverage=p.base[type],mean=merit(coverage);
    const n=list(type).length,div=n?(type==='archer'&&types.length===1?.96:.88)**n:1;
    let score=mean*base[type]*div*(120/m.cost)**.38;
    if(type==='archer'&&!n)score*=1.16;
    if(type==='crystal'&&!n&&g.towers.length>=2)score*=1.17;
    if(type==='sun'&&!n&&g.wave>=4)score*=1.17;
    if(!best||score>best.score)best={p,type,score};
   }
  }
  for(const t of g.towers)if(t.rank<3){
   const offer=E.previewUpgrade(g,t.pad);if(!offer.affordable)continue;
   const branch=t.branch??use(profile,t.type),next=E.towerStats(t.type,t.rank+1,branch),now=offer.current;
   const current=merit(cover(t,now.range,points)),follow=merit(cover(t,next.range,points)),delta=Math.max(0,follow-current);
   const upgradeFactor=profile===1?1.20:profile===2?.90:profile===3?1.26:profile===4?.75:1.04;
   const score=(current*(t.rank===1?.65:.78)+delta*.85)*base[t.type]*(120/offer.cost)**.38*upgradeFactor;
   if(!best||score>best.score)best={t,branch,score};
  }
  if(!best||best.score<.35)break;
  if(best.t){
   A(E.upgrade(g,best.t.pad,best.branch));decisions.push({action:'upgrade',pad:best.t.pad,branch:best.branch,targetRank:best.t.rank});
   if(best.t.type==='sun'&&best.t.target!=='strong'){E.target(g,best.t.pad,'strong');decisions.push({action:'target',pad:best.t.pad,strategy:'strong'});}
  }
  else{
   const id=E.buildAt(g,best.p.x,best.p.y,best.type);A(id,'planned legal free build');
   decisions.push({action:'buy',pad:id,x:best.p.x,y:best.p.y,type:best.type});
   if(best.type==='sun'||(profile===4&&best.type==='crystal')){
    E.target(g,id,'strong');decisions.push({action:'target',pad:id,strategy:'strong'});
   }
  }
 }
 return decisions;
}

const cache=new Map();
export function buildPolicy(g,profile=0){
 const k=g.level+':'+(g.layoutVersion??1);
 if(!cache.has(k))cache.set(k,setup(g.level,g.layoutVersion));
 return policy(cache.get(k),g,profile);
}
