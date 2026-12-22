import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CAMPAIGN,CHAPTERS,CAMPAIGN_UNLOCKS,W,H} from '../campaign.mjs';

const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const old=( {story,objective,...level} )=>level;
assert.equal(sha(CAMPAIGN.slice(0,50).map(old)),'ce8b117a0c3db5b0fc0877ad2c3ec81828bc1b786540c8fb8a70c213e1d5c1e6','original levels byte-for-byte in object form');
assert.equal(sha(CHAPTERS.slice(0,5)),'41f095e58e6509e2f980cec3d89c6831b706f773c4b6e732b97d0c2d02ecaeb2','original chapter order/identity');
assert.equal(CAMPAIGN.length,100);assert.equal(CHAPTERS.length,10);
assert.equal(new Set(CAMPAIGN.map(l=>l.name)).size,100);
assert.equal(new Set(CAMPAIGN.map(l=>JSON.stringify(l.path))).size,100);
assert.equal(new Set(CAMPAIGN.map(l=>JSON.stringify(l.waves))).size,100);
assert.equal(new Set(CHAPTERS.map(c=>c.id)).size,10);
const edge=([x,y])=>x===0||x===W||y===0||y===H;
const valid=([x,y])=>[x,y].every(Number.isInteger)&&x>=0&&x<=W&&y>=0&&y<=H;
const part=(p,a,b)=>{
 const x=b[0]-a[0],y=b[1]-a[1],u=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));
 return Math.hypot(p[0]-a[0]-u*x,p[1]-a[1]-u*y);
};
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const enemy=new Set(['goblin','bat','slime','golem','witch','boss']);
const tower=new Set(['archer','crystal','sun','barracks','kennel','grove','archerBarracks','monkBarracks']);
const intents=new Set(['hold','air','armor','healers','boss','stamina','stagger']);
const counts={};
let minPads=100,maxOpening=0,spawns=0,totalWaves=0,kisa=0,svyat=0;
for(const [i,l] of CAMPAIGN.entries()){
 assert.equal(l.id,i+1);assert.equal(l.chapter,CHAPTERS[Math.floor(i/10)].id);
 assert.ok(CHAPTERS.slice(0,5).some(c=>c.id===(l.biome??l.chapter)));
 assert(l.path.length>=5&&l.path.every(valid));assert(edge(l.path[0])&&edge(l.path.at(-1)));
 const spans=l.path.slice(1).map((p,j)=>[l.path[j],p]);
 assert(spans.every(([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1])>38));
 for(const [j,[a,b]] of spans.entries())for(const [c,d] of spans.slice(j+2)){
  assert(!(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0),'nonadjacent paths do not cross #'+l.id);
 }
 assert(l.pads.length>=10&&l.pads.length<=14);
 minPads=Math.min(minPads,l.pads.length);
 assert.equal(new Set(l.pads.map(p=>p.id)).size,l.pads.length);
 const open=l.pads.filter(p=>!p.allowed||p.allowed.includes('archer'));assert(open.length>=8);
 for(const [j,p] of l.pads.entries()){
  assert(valid([p.x,p.y]));assert(spans.every(([a,b])=>part([p.x,p.y],a,b)>41));
  assert(l.pads.slice(j+1).every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=59));
  assert(!p.allowed||p.allowed.every(t=>tower.has(t)));
 }
 assert(l.gold>=3*105&&l.gold<=1400&&l.health>=1&&l.health<=4&&l.lives===15);
 assert(l.waves.length>=3&&l.waves.length<=10);
 maxOpening=Math.max(maxOpening,l.waves[0].reduce((a,b)=>a+b.count,0));totalWaves+=l.waves.length;
 for(const wave of l.waves){
  assert(wave.length<=5&&wave.length>0);
  for(const g of wave){
   assert(enemy.has(g.type)&&Number.isInteger(g.count)&&g.count>0&&g.count<=30&&g.every>=.30&&g.every<=1.85&&g.delay>=.1&&g.delay<=1.8);
   spawns+=g.count;
  }
 }
 assert(intents.has(l.objective.kind)&&l.objective.text.length>10);
 if(l.id>50){
  counts[l.objective.kind]=(counts[l.objective.kind]??0)+1;
  const contains=(id)=>l.waves.flat().some(g=>g.type===id);
  if(l.objective.kind==='air')assert(contains('bat'));
  if(l.objective.kind==='armor')assert(contains('golem'));
  if(l.objective.kind==='healers')assert(contains('witch'));
  if(l.objective.kind==='boss')assert(l.waves.at(-1).some(g=>g.type==='boss')&&l.story.boss.name.length>8);
  if(l.objective.kind==='stamina')assert(l.waves.length>=8);
  if(l.objective.kind==='stagger')assert(l.waves.some(w=>w.some(g=>g.delay>1)));
 }
 assert.deepEqual(l.story.unlockKeys,CAMPAIGN_UNLOCKS[l.id]??[]);
 for(const phase of [l.story.before,l.story.after]){
  assert(phase.length>=1&&phase.length<=3);
  for(const q of phase){
   assert(q.speaker.length&&q.text.length>12&&q.text.length<=215,JSON.stringify(q));
   if(q.speaker==='Киса')kisa++;
   if(q.speaker==='Свят')svyat++;
  }
 }
}
assert.equal(Object.keys(counts).length,7);
for(const [type,id] of [['hero:warden',8],['ability:kisaWard',11],['tower:monkBarracks',20],['hero:kisa',26],['ultimate:warden',10],['ultimate:ranger',17],['ultimate:mystic',24],['ultimate:kisa',27],['slots:3',30]]){
 assert(CAMPAIGN[id-1].story.unlockKeys.includes(type));
}
const full=CAMPAIGN[25].story.before.map(v=>v.text).join(' ');
assert.match(full,/щит/);assert.match(CAMPAIGN[19].story.before[0].text,/лечат/);
assert(CAMPAIGN[99].story.after.some(line=>line.speaker==='Свят')&&CAMPAIGN[99].story.after.some(line=>line.speaker==='Киса'));
assert(kisa>=30&&svyat>=20);
console.log('100 levels / 10 chapters, stable 50 originals, deterministic geometry, waves, gates and story', {minPads,maxOpening,spawns,totalWaves,kisa,svyat,newStageTactics:counts});
