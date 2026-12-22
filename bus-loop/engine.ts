export type Bus = {x:number,y:number,dir:number,c:number,cap:number,state:string,left:number,load:number[],pos:number};
export type Person = {c:number,pos:number,state:string,bus:number,wait:number};
export type Level = {w:number,h:number,buses:Bus[],people:Person[]};
export type Game = Level & {moves:number,t:number,status:string};
const directions=[[0,-1],[1,0],[0,1],[-1,0]];
export const mod=(n:number)=>((n%1)+1)%1;
const bus=(x:number,y:number,c:number,cap:number,dir=0):Bus=>({x,y,dir,c,cap,state:'parked',left:0,load:[],pos:0});
export function level(i:number):Level{
 const tier=Math.floor(i/5), w=3+(tier>2?1:0), h=3+(tier>3?1:0);
 const count=Math.min(w*h-2,4+tier+(i%3)), colors=Math.min(4,2+Math.floor(tier/2));
 const rot=i%4; const coords=Array.from({length:w*h},(_,j)=>j);
 let seed=(i+1)*907;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let j=coords.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[coords[j],coords[k]]=[coords[k],coords[j]]}
 const flat=coords.slice(0,count), rank=(s:number)=>{const x=s%w,y=Math.floor(s/w);return rot===0?y:rot===1?w-x:rot===2?h-y:x};
 flat.sort((a,b)=>rank(a)-rank(b));
 const buses=flat.map((k,j)=>bus(k%w,Math.floor(k/w),(j+i)%colors,tier>=4&&j%5===0?40:tier>=2&&j%3===0?20:10,rot));
 // Directions can change only toward space not occupied by a later bus; removal in sorted order is a witness.
 for(let j=0;j<buses.length;j++){
  const b=buses[j], choices=directions.map((_,d)=>d).filter(d=>{
   const [dx,dy]=directions[d]; return !buses.slice(j+1).some(o=>dx===0?o.x===b.x&&(o.y-b.y)*dy>0:o.y===b.y&&(o.x-b.x)*dx>0);
  });
  if(i>=5&&random()<.55&&choices.length)b.dir=choices[Math.floor(random()*choices.length)];
 }
 const people:Person[]=buses.flatMap(b=>Array.from({length:b.cap},()=>({c:b.c,pos:0,state:'walking',bus:-1,wait:0})));
 for(let j=people.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[people[j],people[k]]=[people[k],people[j]]}
 people.forEach((p,j)=>{p.pos=j/people.length});
 return {w,h,buses,people};
}
export function start(l:Level):Game{return {...structuredClone(l),moves:0,t:0,status:'play'}}
export function cleared(g:Game,id:number){
 const b=g.buses[id]; if(!b||b.state!=='parked')return false;
 const [dx,dy]=directions[b.dir];
 return !g.buses.some(o=>o.state!=='departed'&&(dx===0?o.x===b.x&&(o.y-b.y)*dy>0:o.y===b.y&&(o.x-b.x)*dx>0));
}
export function active(g:Game){return g.buses.filter(b=>b.state!=='parked'&&b.state!=='departed').length}
export function launch(g:Game,id:number){if(g.status!=='play'||active(g)>=3||!cleared(g,id))return false;const b=g.buses[id];b.state='out';b.left=24;b.pos=.75;g.moves++;return true}
export function endCheck(g:Game){
 if(g.people.every(p=>p.state==='departed')) g.status='won';
 else if(!active(g)&&!g.buses.some((b,i)=>cleared(g,i)&&g.people.filter(p=>p.c===b.c&&p.state==='walking').length>=b.cap-b.load.length))g.status='lost';
}
export const passengerStep=.00115,busStep=.0072;
export function tick(g:Game){
 if(g.status!=='play')return;
 g.t++;
 for(const p of g.people) if(p.state==='boarding'&& --p.wait<=0)p.state='aboard';
 const hits:{time:number,pi:number,bi:number}[]=[];
 for(const [bi,b] of g.buses.entries())if(b.state==='ring'){
  const relative=Math.min(b.left,busStep)-passengerStep;
  for(const [pi,p] of g.people.entries()) if(p.state==='walking'&&p.c===b.c){
   const d=mod(p.pos-b.pos);if(relative>=d-1e-10)hits.push({time:d/relative,bi,pi});
  }
 }
 hits.sort((a,b)=>a.time-b.time||a.bi-b.bi||a.pi-b.pi);
 for(const {bi,pi} of hits){
  const b=g.buses[bi],p=g.people[pi];if(p.state!=='walking'||b.load.length>=b.cap)continue;
  p.bus=bi;p.state='boarding';p.wait=13;b.load.push(pi);
 }
 for(const p of g.people)if(p.state==='walking')p.pos=mod(p.pos+passengerStep);
 for(const b of g.buses){
  if(b.state==='out'){if(--b.left<=0){b.state='ring';b.left=1}}
  else if(b.state==='ring'){
   const d=Math.min(b.left,busStep);b.pos=mod(b.pos+d);b.left-=d;
   if(b.load.length>=b.cap){b.state='departing';b.left=20}
   else if(b.left<=1e-9){b.state='return';b.left=24}
  }else if(b.state==='return'||b.state==='departing'){
   if(--b.left<=0){if(b.state==='return')b.state='parked';else{b.state='departed';for(const i of b.load)g.people[i].state='departed'}}
  }
 }
 endCheck(g);
}
