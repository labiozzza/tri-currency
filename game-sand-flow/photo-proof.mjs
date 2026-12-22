import assert from 'node:assert/strict';
import {reducePhoto} from './photo.js';
import {plan,launch,start,step} from './engine.js';
for(const [id,amount,pattern] of [[10,3,'mono'],[11,4,'stripes'],[12,6,'portrait'],[13,9,'busy']]){
 const px=new Uint8ClampedArray(6400);
 for(let y=0;y<40;y++)for(let x=0;x<40;x++){
  const i=(y*40+x)*4;let colors=pattern==='mono'?[138,138,138]:pattern==='stripes'?[40+x*4,80+(y<20?100:0),160+(x%10)*5]:pattern==='portrait'?[x*6,y*6,x*y%256]:[(73*x+23*y)%256,(11*x+91*y)%256,(63*x+7*y)%256];px.set([...colors,255],i);
 }
 const photo=reducePhoto(px,amount),cups=plan(photo.art,id),g=start(id,photo.art,cups);
 assert(photo.pal.length<=amount&&photo.pal.length>=1);
 assert.equal(cups.reduce((n,b)=>n+b.cap,0),1600);
 for(const next of cups){
  for(let i=0;i<(next.id*31)%180;i++)step(g,photo.art);
  assert(launch(g,next.lane));let t=0;
  while(g.track.length){step(g,photo.art);assert(++t<5000);}
 }
 assert.equal(g.status,'win');assert.equal(g.left,0);
 console.log(pattern, 'actual colors:',photo.pal.length,'buckets:',cups.length,'solvable at varied launch phase');
}
