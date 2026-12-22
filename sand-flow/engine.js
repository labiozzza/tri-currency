export const COLUMNS=40, ROWS=40, LANES=4, TRACK=180;
export function plan(art,level){
 const lens=art.map(v=>v.length);
 const score=art.map(a=>a.reduce((acc,_,i)=>{acc.push((acc[i]||0)+(i===0||a[i]!==a[i-1]?1:0));return acc},[0]));
 const drops=art.map(a=>a.map((c,i)=>{while(i>0&&a[i-1]===c)i--;return i}));
 let beam=[{h:lens,path:[],score:0}];
 const widths=64;
 while(beam.length){
  const next=new Map();
  for(const s of beam){
   if(s.h.every(h=>h===0))return s.path.map(([color,cap],id)=>({color,cap,id,lane:id%LANES}));
   const exposed=new Set(s.h.map((h,x)=>art[x][h-1]).filter(c=>c!==undefined));
   for(const c of exposed){
    const h=s.h.map((v,i)=>v&&art[i][v-1]===c?drops[i][v-1]:v),cap=s.h.reduce((n,v,i)=>n+v-h[i],0),key=String.fromCharCode(...h);
    if(next.has(key))continue;
    let longest=0,sum=0,left=0;
    for(let x=0;x<h.length;x++){ const k=score[x][h[x]];sum+=k;longest=Math.max(k,longest);left+=h[x];}
    next.set(key,{h,path:[...s.path,[c,cap]],score:longest*3+sum*.16+left*.004});
   }
  }
  beam=[...next.values()].sort((a,b)=>a.score-b.score).slice(0,widths);
 }
 throw new Error('empty proof search');
}
export function start(level,art,cups){
 return {level, h:art.map(v=>v.length),left:art.reduce((n,v)=>n+v.length,0),status:'play',phase:0,ticks:0,max:Math.min(5,3+Math.floor((level+1)/3)),lanes:Array.from({length:LANES},(_,l)=>cups.filter(v=>v.lane===l)),track:[],moves:0};
}
export function launch(g,lane){
 if(g.status!=='play'||g.track.length>=g.max||!g.lanes[lane]?.length)return false;
 const fingers=Array.from({length:g.max},(_,i)=>i),s=fingers.find(i=>!g.track.some(v=>v.slot===i));
 g.track.push({...g.lanes[lane].shift(),slot:s,fill:0,in:24,out:0});g.moves++;return true;
}
export function pos(g,v){return ((g.phase+Math.floor(v.slot*TRACK/g.max))%TRACK);}
export function step(g,art,grain){
 if(g.status!=='play')return;
 g.ticks++;g.phase=(g.phase+1)%TRACK;
 for(const b of g.track){
  if(b.in){b.in--;continue} if(b.out){b.out--;continue}
  const p=pos(g,b);if(p>=132)continue;
  const x=Math.floor(p/132*COLUMNS);
  // A finite scanner width represents the open bucket mouth. A captured grain
  // is removed atomically once; both sides use the same color and capacity.
  for(let i=x-2;i<=x+2&&b.fill<b.cap;i++){
   if(i<0||i>=COLUMNS)continue;
   for(let speed=0;speed<2&&b.fill<b.cap;speed++){
    const y=g.h[i]-1;if(y<0||art[i][y]!==b.color)break;
    g.h[i]--;g.left--;b.fill++;grain?.(i,y,b);
   }
  }
  if(b.fill===b.cap)b.out=24;
 }
 g.track=g.track.filter(v=>v.fill<v.cap||v.out);
 if(!g.left&&!g.track.length){g.status='win';return}
 if(g.track.length===g.max&&g.track.every(v=>!v.in&&!v.out)&&!g.track.some(v=>g.h.some((h,x)=>art[x][h-1]===v.color)))g.status='blocked';
}
export function hint(g,art){
 const open=g.lanes.map((l,i)=>({i,n:l[0]?g.h.reduce((n,h,x)=>n+(art[x][h-1]===l[0].color),0):0}));
 return open.sort((a,b)=>b.n-a.n)[0]?.n?open[0].i:-1;
}
