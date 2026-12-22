import assert from 'node:assert/strict';
import {tryAlternative} from './search-td100.mjs';
import {CAMPAIGN,CHAPTERS,W,H} from '../campaign.mjs';
import {ENEMIES,KISA,TOWERS,UNITS,buy,newGame,pathLength,pointOnPath,restore,sell,startWave,step,summonKisa,target,upgrade,upgradeCost,unlocks,previewUpgrade} from './legacy-fixture.mjs';
const padSamples=CAMPAIGN.map((l,i)=>{
 const samples=Array.from({length:96},(_,k)=>pointOnPath(i,k*pathLength(i)/95));
 return Object.fromEntries(l.pads.map(p=>[p.id,Object.fromEntries(Object.entries(TOWERS).map(([id,t])=>[id,samples.filter(([x,y])=>Math.hypot(x-p.x,y-p.y)<t.range).length]))]));
});
const rating={archer:1.08,crystal:1.20,sun:1.08,barracks:1.13,kennel:.90,grove:1.01,archerBarracks:1.05,monkBarracks:.89};
function buildPolicy(g){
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
  if(first.rank){
   const q=previewUpgrade(g,first.p),preferences={archer:'longshot',crystal:'burst',sun:'beam',barracks:'shield',kennel:'swift',grove:'control',archerBarracks:'marksman',monkBarracks:'healer'};
   const path=q.choices.find(b=>b.id!=='legacy'&&(process.env.TD_ALTERNATE_BRANCH==='1'?b.id!==preferences[q.type]:b.id===preferences[q.type]));
   assert(upgrade(g,first.p,path?.id));
  }
  else {assert(buy(g,first.p,first.id));if(first.id==='sun')assert(target(g,first.p,'strong'))}
 }
}
assert.equal(CAMPAIGN.length,100);assert.equal(CHAPTERS.length,10);
assert.equal(new Set(CAMPAIGN.map(x=>JSON.stringify(x.path))).size,CAMPAIGN.length);
assert.equal(new Set(CAMPAIGN.map(x=>x.name)).size,CAMPAIGN.length);
const won=[],lost=[],built=new Set();
let minLives=Infinity,maxTicks=0;
for(const [index,l] of CAMPAIGN.entries()){
 assert(l.pads.length>=10&&l.pads.length<=14&&l.path.length>=5&&l.briefing&&l.goal);
 assert(l.path.every(([x,y])=>x>=0&&x<=W&&y>=0&&y<=H));
 assert(l.pads.every(({id,x,y})=>typeof id==='string'&&x>=0&&y>=0&&x<=W&&y<=H));
 for(const w of l.waves)for(const {type,count,every} of w)assert(ENEMIES[type]&&count>0&&every>0);
 let g=newGame(index);
 while(g.status==='ready'){
  buildPolicy(g);for(const t of g.towers)built.add(t.type);
  startWave(g);
  let ticks=0;while(g.status==='wave'&&ticks++<12000)step(g);
  assert(ticks<12000,`stalled level ${l.id} wave ${g.wave}`);
 }
 if(g.status!=='won'){const other=tryAlternative(index);if(other){g=other.state;console.log('Alternate strategy',l.id,other.p,other.uf,other.reach)}}
 if(g.status==='won')won.push(l.id);else lost.push({id:l.id,w:g.wave});
 minLives=Math.min(minLives,g.lives);maxTicks=Math.max(maxTicks,g.ticks);
 console.log(`${String(l.id).padStart(2,'0')} ${l.chapter} · ${l.name}: ${g.status}, ${g.lives} HP, ${g.towers.length} towers, ${g.wave} waves`);
}
console.log({won:won.length,lost,minLives,maxTicks,types:[...built]});
assert.equal(won.length,CAMPAIGN.length);
assert(built.size>=7); // other troop types get dedicated deterministic battle tests

// One fixture proves meaningful distinct mechanics, save identity, and threat.
const f=newGame(19),def=CAMPAIGN[19],pad=def.pads.find(p=>!p.allowed).id;
assert(buy(f,pad,'barracks'));assert(upgrade(f,pad,'shield'));assert(target(f,pad,'last'));
assert(startWave(f));assert(summonKisa(f,pad));assert(!summonKisa(f,pad));assert.equal(f.kisa.cd,KISA.cooldown);
step(f,90);assert(f.units.some(u=>u.type==='shieldguard'&&u.hp>0));assert(f.enemies.length>0);
const saved=restore(JSON.stringify(f));assert.deepEqual(saved,f);
step(saved,300);step(f,300);assert.deepEqual(saved,f);
const prev=f.gold;assert(sell(f,pad));assert(f.gold>prev&&!f.towers.length&&!f.units.length);
const attacker=newGame(0);
for(let tries=0;attacker.status==='ready'&&tries<5;tries++){
 assert(startWave(attacker));for(let rest=0;rest<4&&attacker.status==='wave';rest++)step(attacker,3600)
}
assert.equal(attacker.status,'lost');
assert.equal(summonKisa(newGame(0),CAMPAIGN[0].pads[0].id),false);
assert(UNITS.hound.speed>UNITS.guard.speed&&UNITS.wisp.flying&&UNITS.guard.block&&!UNITS.hound.block);
assert.equal(restore({version:1,level:500}),null);
console.log('Campaign beats without Kisa; summoning and Kisa, deterministic round-trip, sell and no-defense defeat verified.');
