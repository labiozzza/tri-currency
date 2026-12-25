import {ORIGINAL_COUNT,HERO_COUNT,FRIEND_COUNT,FACE_COUNT} from './catalog.js';
export {FACE_COUNT};
export const LEVELS = Object.freeze({
  easy: { name:'Детский', layers:[[4,4],[2,2]], faces:10 },
  medium: { name:'Средний', layers:[[6,4],[4,4],[4,2]], faces:20 },
  hard: { name:'Сложный', layers:[[8,6],[6,4],[4,3],[2,2]], faces:40 }
});
export function randomSource(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function shuffle(items, random = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i],a[j]] = [a[j],a[i]]; }
  return a;
}
export const LAYOUT_VERSION=2;
// v1 is the exact original geometry, retained for any legacy board whose
// remaining matching witness cannot be certified on the staggered layout.
// v2 gives each layer a different half-grid phase in both axes. Adjacent
// levels are shifted by 1/4–1/2 tile; resulting overlap is real geometry.
const phaseX=[0,1,.5,1.5],phaseY=[0,.5,1.5,1];
function stagger(center,phase){
 let delta=(phase-center%2+2)%2;
 if(delta>1)delta-=2;
 return center+delta;
}
export const CAMPAIGN_COUNT=50;
export function campaignLevel(chapter){return chapter<=16?'easy':chapter<=34?'medium':'hard';}
export const campaignSpecs=Array.from({length:CAMPAIGN_COUNT},(_,i)=>{
 const chapter=i+1, level=campaignLevel(chapter), n=level==='easy'?i:level==='medium'?i-16:i-34;
 const variants=level==='easy'?[
 [[4,4],[2,2]],[[4,4],[2,3]],[[4,5],[2,2]],[[4,5],[2,4]],[[6,4],[2,2]],[[6,4],[4,2]],[[6,4],[4,3]],[[6,4],[4,4]],[[4,6],[2,4]],[[4,6],[2,3],[2,2]],[[6,4],[4,2],[2,2]],[[6,5],[4,2],[2,2]],[[6,5],[4,3],[2,2]],[[6,5],[4,4],[2,2]],[[6,6],[4,2],[2,2]],[[6,6],[4,3],[2,2]]
 ]:level==='medium'?[
 [[6,4],[4,4],[4,2]],[[6,5],[4,3],[2,2]],[[6,5],[4,4],[2,2]],[[6,6],[4,3],[2,2]],[[6,6],[4,4],[2,2]],[[6,6],[4,4],[2,3]],[[6,6],[4,4],[2,4]],[[6,6],[4,4],[4,2]],[[6,6],[4,4],[4,3]],[[8,5],[4,4],[2,2]],[[8,5],[4,4],[4,2]],[[6,7],[4,4],[2,2]],[[6,7],[4,4],[4,2]],[[6,7],[4,5],[2,2]],[[6,7],[4,5],[2,3]],[[6,7],[4,5],[4,2]],[[8,6],[4,3],[2,2]],[[8,6],[4,4],[2,2]]
 ]:[
 [[8,6],[6,4],[4,3],[2,2]],[[8,6],[6,4],[4,4],[2,2]],[[8,6],[6,4],[4,4],[2,3]],[[8,6],[6,4],[4,4],[2,4]],[[8,7],[6,4],[4,3],[2,2]],[[8,7],[6,4],[4,4],[2,2]],[[8,7],[6,4],[4,4],[2,3]],[[8,7],[6,5],[4,3],[2,2]],[[8,7],[6,5],[4,4],[2,2]],[[8,7],[6,5],[4,4],[2,3]],[[8,7],[6,5],[4,4],[2,4]],[[8,8],[6,4],[4,3],[2,2]],[[8,8],[6,4],[4,4],[2,2]],[[8,8],[6,5],[4,3],[2,2]],[[8,8],[6,5],[4,4],[2,3]],[[8,8],[6,6],[4,4],[2,4]]
 ];
 return {chapter,level,layers:variants[n],name:LEVELS[level].name};
});
export function layout(level,layoutVersion=LAYOUT_VERSION,chapter=0) {
  const spec = chapter?campaignSpecs[chapter-1]:LEVELS[level];
  if (!spec) throw new Error('Unknown level');
  if(layoutVersion!==1&&layoutVersion!==2)throw new Error('Unknown layout version');
  const [w,h] = spec.layers[0], slots = [];
  spec.layers.forEach(([cols,rows],z) => {
    const ox=layoutVersion===1?w-cols+(z&&w>cols?1:0):stagger(w-cols,phaseX[z]);
    const oy=layoutVersion===1?h-rows+(z&&h>rows&&(h-rows)%2===0?1:0):stagger(h-rows,phaseY[z]);
    for (let y=0;y<rows;y++) for (let x=0;x<cols;x++) {
      slots.push({id:slots.length,x:ox+2*x,y:oy+2*y,z});
    }
  });
  if(layoutVersion===1)return {width:w,height:h,slots,layoutVersion};
  // A same-height layer in medium can overhang one edge by a quarter tile.
  // Include its real full footprint in fit(), never clip the stack.
  const minX=Math.min(0,...slots.map(s=>s.x)),minY=Math.min(0,...slots.map(s=>s.y));
  const maxX=Math.max(2*w,...slots.map(s=>s.x+2)),maxY=Math.max(2*h,...slots.map(s=>s.y+2));
  return {width:(maxX-minX)/2,height:(maxY-minY)/2,minX,minY,slots,layoutVersion};
}
export function layoutFor(game){return layout(game.level,game.layoutVersion??1,game.chapter||0)}
// Preserve exact tile IDs/faces/progress. Adapt a legacy board only when an
// existing complete matching witness is still legal on v2; otherwise continue
// the old geometry unchanged until the player explicitly starts a new game.
export function adaptLayout(game){
 if(game.layoutVersion!==undefined||!Array.isArray(game.witness))return game;
 const candidate={...game,layoutVersion:LAYOUT_VERSION};
 return validGame(candidate)?candidate:game;
}
const overlaps = (a,b) => Math.abs(a.x-b.x)<2 && Math.abs(a.y-b.y)<2;
export function isFree(slot, slots, remaining) {
  if (!remaining.has(slot.id)) return false;
  let left=false, right=false;
  for (const other of slots) {
    if (!remaining.has(other.id) || other.id===slot.id) continue;
    if (other.z>slot.z && overlaps(slot,other)) return false;
    if (other.z===slot.z && Math.abs(other.y-slot.y)<2) {
      if (other.x===slot.x-2) left=true;
      if (other.x===slot.x+2) right=true;
    }
  }
  return !(left && right);
}
export function freeIds(slots, remaining) {
  return slots.filter(s => isFree(s,slots,remaining)).map(s => s.id);
}
export function matchingPairs(slots, tiles) {
  const remaining = new Set(tiles.map(t=>t.id)), faces = new Map(tiles.map(t=>[t.id,t.face]));
  const free = freeIds(slots,remaining), pairs=[];
  for (let i=0;i<free.length;i++) for (let j=i+1;j<free.length;j++)
    if (faces.get(free[i])===faces.get(free[j])) pairs.push([free[i],free[j]]);
  return pairs;
}
// Removing two free tiles on the highest occupied layer always leaves an even
// number on that layer. Every nonempty row has at least one free end.
export function layerWitness(slots, ids, random = Math.random) {
  const remaining = new Set(ids), result=[];
  while (remaining.size) {
    let z=-1;
    for (const s of slots) if (remaining.has(s.id)) z=Math.max(z,s.z);
    const free=freeIds(slots,remaining).filter(id=>slots[id].z===z);
    if (free.length<2) return null;
    const pair=shuffle(free,random).slice(0,2);
    pair.forEach(id=>remaining.delete(id)); result.push(pair);
  }
  return result;
}
function assign(witness, faces, random) {
  const shuffled=shuffle(faces,random), tiles=[];
  witness.forEach(([a,b],i) => { tiles.push({id:a,face:shuffled[i]}, {id:b,face:shuffled[i]}); });
  return tiles.sort((a,b)=>a.id-b.id);
}
export function newGame(level='easy', seed=Date.now(), chapter=0) {
  const random=randomSource(seed), {slots}=layout(level,LAYOUT_VERSION,chapter);
  const witness=layerWitness(slots,slots.map(s=>s.id),random);
  if (!witness) throw new Error('Unsolvable layout');
  // Prefer recognizably different silhouettes. Each child-board design
  // occurs exactly twice, rather than making four copies of a character.
  const groups={easy:[4,2,4],medium:[6,6,8],hard:[11,14,15]}[level];
  const take=(start,count,amount)=>shuffle(Array.from({length:count},(_,i)=>i+start),random).slice(0,amount);
  const pool=[...take(0,ORIGINAL_COUNT,groups[0]),...take(ORIGINAL_COUNT,HERO_COUNT,groups[1]),
    ...take(ORIGINAL_COUNT+HERO_COUNT,FRIEND_COUNT,groups[2])];
  const faces=Array.from({length:witness.length},(_,i)=>pool[i%pool.length]);
  return { version:1, layoutVersion:LAYOUT_VERSION, level, chapter, seed:seed>>>0, round:0, tiles:assign(witness,faces,random), witness };
}
export function removePair(game, a, b) {
  if (a===b || !matchingPairs(layoutFor(game).slots,game.tiles).some(p=>p.includes(a)&&p.includes(b))) return game;
  const witness=game.witness?.find(p=>p.includes(a)&&p.includes(b));
  return { ...game, tiles:game.tiles.filter(t=>t.id!==a&&t.id!==b),
    witness:witness ? game.witness.filter(p=>p!==witness) : null };
}
export function reshuffle(game) {
  if (!game.tiles.length) return game;
  const {slots}=layoutFor(game), round=game.round+1, random=randomSource(game.seed+Math.imul(round,2654435761));
  const faces=[];
  const counts=new Map();
  for (const t of game.tiles) counts.set(t.face,(counts.get(t.face)||0)+1);
  for (const [face,n] of counts) {
    if (n%2) throw new Error('Unpaired face');
    for (let i=0;i<n;i+=2) faces.push(face);
  }
  let ids=game.tiles.map(t=>t.id), witness=layerWitness(slots,ids,random);
  // An arbitrary remaining shape can be geometrically blocked. Repack the
  // remaining pairs into a solvable suffix of the original board in that case.
  if (!witness) {
    const full=layerWitness(slots,slots.map(s=>s.id),random);
    const prefix=new Set(full.slice(0,full.length-faces.length).flat());
    witness=full.filter(p=>!prefix.has(p[0]));
  }
  return { ...game, round, witness, tiles:assign(witness,faces,random) };
}
export function hintPair(game) {
  const pairs=matchingPairs(layoutFor(game).slots,game.tiles);
  return pairs.find(p=>game.witness?.some(w=>w.includes(p[0])&&w.includes(p[1]))) || pairs[0] || null;
}
export function validGame(g) {
  if (!g || g.version!==1 || (g.layoutVersion!==undefined&&g.layoutVersion!==1&&g.layoutVersion!==2) || !Object.prototype.hasOwnProperty.call(LEVELS,g.level) || !Number.isInteger(g.seed) ||
      (g.chapter!==undefined&&(!Number.isInteger(g.chapter)||g.chapter<0||g.chapter>CAMPAIGN_COUNT||(g.chapter>0&&campaignLevel(g.chapter)!==g.level))) || !Number.isInteger(g.round) || g.round<0 || !Array.isArray(g.tiles) || g.tiles.length%2) return false;
  const {slots}=layoutFor(g), ids=new Set(), counts=new Map();
  for (const t of g.tiles) {
    if (!t || !Number.isInteger(t.id) || !slots[t.id] || ids.has(t.id) ||
        !Number.isInteger(t.face) || t.face<0 || t.face>=FACE_COUNT) return false;
    ids.add(t.id); counts.set(t.face,(counts.get(t.face)||0)+1);
  }
  if ([...counts.values()].some(n=>n%2)) return false;
  if (g.witness!==null && !Array.isArray(g.witness)) return false;
  if (g.witness) {
    if (g.witness.length*2!==ids.size) return false;
    const faces=new Map(g.tiles.map(t=>[t.id,t.face]));
    for (const p of g.witness) {
      if (!Array.isArray(p)||p.length!==2||p[0]===p[1]||!ids.has(p[0])||!ids.has(p[1])||
          faces.get(p[0])!==faces.get(p[1])||!p.every(id=>isFree(slots[id],slots,ids))) return false;
      p.forEach(id=>ids.delete(id));
    }
  }
  return true;
}
