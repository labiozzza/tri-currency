import {previewUpgrade} from '../engine.mjs';
import assert from 'node:assert/strict';
import {CAMPAIGN,CHAPTERS,W,H} from '../campaign.mjs';
import {ENEMIES,KISA,TOWERS,UNITS,buy,newGame,pathLength,pointOnPath,restore,sell,startWave,step,summonKisa,target,upgrade,upgradeCost,unlocks} from '../engine.mjs';
const padSamples=CAMPAIGN.map((l,i)=>{
 const samples=Array.from({length:96},(_,k)=>pointOnPath(i,k*pathLength(i)/95));
 return Object.fromEntries(l.pads.map(p=>[p.id,Object.fromEntries(Object.entries(TOWERS).map(([id,t])=>[id,samples.filter(([x,y])=>Math.hypot(x-p.x,y-p.y)<t.range).length]))]));
});
const rating={archer:1.08,crystal:1.20,sun:1.08,barracks:1.13,kennel:.90,grove:1.01,archerBarracks:1.05,monkBarracks:.89};
export function buildPolicy(g){
 const l=CAMPAIGN[g.level],cover=padSamples[g.level];
 for(let attempt=0;attempt<18;attempt++){
  const occ=new Set(g.towers.map(x=>x.pad)),counts=Object.fromEntries(Object.keys(TOWERS).map(id=>[id,g.towers.filter(t=>t.type===id).length])),options=[];
  for(const p of l.pads)if(!occ.has(p.id))for(const [id,t] of Object.entries(TOWERS))if(unlocks(g).towers.includes(id)&&g.gold>=t.cost&&(!p.allowed||p.allowed.includes(id))){
   const neighbors=g.towers.filter(a=>Math.hypot(a.x-p.x,a.y-p.y)<130).length;
   const wantAir=g.towers.length>=2&&!counts.archer&&id==='archer'?1.36:1;
   const wantSlow=g.towers.length>=1&&!counts.crystal&&id==='crystal'?1.31:1;
   const wantHeavy=g.wave>2&&!counts.sun&&id==='sun'?1.28:1;
   options.push({p:p.id,id,eff:cover[p.id][id]*rating[id]*wantAir*wantSlow*wantHeavy*Math.pow(.83,counts[id])/(1+neighbors*.062)*(135/t.cost)**.37});
  }
  for(const t of g.towers){
   const cost=upgradeCost(t.type,t.rank);
   if(cost&&g.gold>=cost)options.push({p:t.pad,eff:cover[t.pad][t.type]*rating[t.type]*(t.rank===1?.70:.76)*((135/cost)**.37),rank:true});
  }
  options.sort((a,b)=>b.eff-a.eff);
  const first=options[0];if(!first||first.eff<.5)break;
  if(first.rank){{const q=previewUpgrade(g,first.p),preferred={archer:'longshot',crystal:'burst',sun:'beam',barracks:'shield',kennel:'swift',grove:'control',archerBarracks:'marksman',monkBarracks:'healer'};assert(upgrade(g,first.p,q.choices.find(x=>x.id===preferred[q.type])?.id))}}
  else {assert(buy(g,first.p,first.id));if(first.id==='sun')assert(target(g,first.p,'strong'))}
 }
}
