/* Original deterministic 8-neighbor adventure movement. No external game code. */
import {COLS,ROWS,CELL,TERRAIN} from './terrain.js';
export {COLS,ROWS,CELL,TERRAIN};
export const key=p=>p.x+','+p.y;
export const eq=(a,b)=>!!a&&!!b&&a.x===b.x&&a.y===b.y;
export const valid=p=>!!p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<COLS&&p.y<ROWS;
export const grid=(x,y)=>({x:Math.floor(x/CELL),y:Math.floor(y/CELL)});
export const center=p=>({x:(p.x+.5)*CELL,y:(p.y+.5)*CELL});
export const terrain=p=>valid(p)?TERRAIN[p.y]?.[p.x]:'x';
export const NAMES={g:'Равнина',r:'Дорога',b:'Мост',w:'Вода',m:'Скалы',f:'Густой лес',x:'Вне карты'};
export const COST={g:10,r:7,b:7};
export const DIR=[{x:0,y:-1},{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:1,y:-1},{x:1,y:1},{x:-1,y:1},{x:-1,y:-1}];
export const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y});
export const adjacent=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))===1;
export function passable(p,blocked=new Set()){return valid(p)&&COST[terrain(p)]!==undefined&&!blocked.has(key(p))}
export function stepCost(from,to,blocked=new Set()){
 if(!adjacent(from,to)||!passable(to,blocked))return Infinity;
 const dx=to.x-from.x,dy=to.y-from.y;
 // Diagonal only if neither orthogonal side is obstructed: no corner-cut over
 // forests, rock, river, occupied buildings or rival pieces.
 if(dx&&dy&&(!passable({x:from.x+dx,y:from.y},blocked)||!passable({x:from.x,y:from.y+dy},blocked)))return Infinity;
 return Math.ceil(COST[terrain(to)]*(dx&&dy?1.4:1));
}
export function approaches(tile,blocked=new Set()){
 return DIR.map(d=>add(tile,d)).filter(p=>{if(!passable(p,blocked))return false;const dx=tile.x-p.x,dy=tile.y-p.y;return !(dx&&dy)||passable({x:p.x+dx,y:p.y},blocked)&&passable({x:p.x,y:p.y+dy},blocked)});
}
export function nearestOpen(tile,blocked=new Set()){if(passable(tile,blocked))return tile;let all=[];for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){let p={x,y};if(passable(p,blocked))all.push(p)}return all.sort((a,b)=>Math.max(Math.abs(a.x-tile.x),Math.abs(a.y-tile.y))-Math.max(Math.abs(b.x-tile.x),Math.abs(b.y-tile.y))||a.y-b.y||a.x-b.x)[0]||null}
const h=(a,b)=>{let dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y),di=Math.min(dx,dy);return di*10+(Math.max(dx,dy)-di)*7};
export function pathfind(from,goals,blocked=new Set()){
 if(!valid(from)||!Array.isArray(goals)||!goals.length)return null;
 const dest=goals.filter(p=>eq(p,from)||passable(p,blocked));if(!dest.length)return null;const goalSet=new Set(dest.map(key)),start=key(from);
 const heur=p=>Math.min(...dest.map(t=>h(p,t)));let frontier=[{p:from,g:0,h:heur(from),seq:0}],gScore=new Map([[start,0]]),parent=new Map(),seq=0;
 while(frontier.length){frontier.sort((a,b)=>a.g+a.h-b.g-b.h||a.h-b.h||a.seq-b.seq);const v=frontier.shift(),k=key(v.p);if(v.g!==gScore.get(k))continue;
  if(goalSet.has(k)){let steps=[],cur=k;while(cur!==start){const el=parent.get(cur);if(!el)return null;steps.unshift({cell:el.cell,cost:el.cost});cur=el.prev}return {steps,cost:v.g,goal:v.p};}
  for(const d of DIR){const z=add(v.p,d),cost=stepCost(v.p,z,blocked);if(!Number.isFinite(cost))continue;const zk=key(z),gn=v.g+cost;if(gn>=(gScore.get(zk)??Infinity))continue;gScore.set(zk,gn);parent.set(zk,{prev:k,cell:z,cost});frontier.push({p:z,g:gn,h:heur(z),seq:++seq});}
 }
 return null;
}
