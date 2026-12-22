import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {plan,start,launch,step} from './engine.js';
let trapped=0;
for(let i=0;i<10;i++){
 const f=new URL(`./levels/${i+1}.json`,import.meta.url),data=JSON.parse(readFileSync(f)),{art}=data,cups=plan(art,i),g=start(i,art,cups);
 data.cups=cups;writeFileSync(f,JSON.stringify(data));
 let score=0;
 for(const next of cups){
  assert(launch(g,next.lane));assert.equal(g.track[0].id,next.id);
  let frames=0;
  while(g.track.length&&frames++<5000)step(g,art,(_,__,b)=>{score++;assert.equal(b.color,next.color)});
  assert(frames<5000,`${i+1}: bucket ${next.id} stalled`);
 }
 assert.equal(score,1600);assert.equal(g.status,'win');assert.equal(g.left,0);
 const wrong=start(i,art,cups);
 for(let moves=0;moves<100&&!['win','blocked'].includes(wrong.status);moves++){
  const choices=wrong.lanes.map((a,x)=>[x,a[0]?.id]).filter(([,id])=>id!==undefined).sort((a,b)=>b[1]-a[1]);
  for(const [x] of choices)if(wrong.track.length<wrong.max)launch(wrong,x);
  for(let t=0;t<500&&wrong.status==='play';t++)step(wrong,art);
 }
 if(wrong.status==='blocked')trapped++;
 console.log(`${i+1} ${data.name}: ${new Set(art.flat()).size} colors, ${cups.length} movable buckets, ${g.ticks} solved ticks, ${wrong.status} under bad inputs`);
}
assert(trapped>0,'wrong orders should be able to fill the conveyor and lose');
