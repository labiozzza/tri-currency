import {N,M,PERIOD,palette,marks,cap,type Game,type Vehicle} from './endless';
export const W=432,H=690;
export const col=(i:number)=>34+i*73;
export const row=(i:number)=>443+i*49;
export const bay=(i:number)=>72+i*96;
const tau=2*Math.PI;
const T=(p:number)=>tau*(p-410)/PERIOD;
export function foot(p:number,lane=0){const a=T(p);return[234+(141+lane)*Math.sin(a),163+(88+lane)*Math.cos(a)]}
const box=(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const dot=(c:CanvasRenderingContext2D,x:number,y:number,a:number,b:number,fill:string)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,a,b,0,0,tau);c.fill()};
const path=(c:CanvasRenderingContext2D,pts:number[][],fill:string,width:number)=>{
 c.strokeStyle=fill;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(...pts[0] as [number,number]);for(const p of pts.slice(1))c.lineTo(...p as [number,number]);c.stroke();
};
function word(c:CanvasRenderingContext2D,s:string,x:number,y:number,px=11,fill='#edf6ff',align:CanvasTextAlign='center'){c.font='900 '+px+'px system-ui';c.fillStyle=fill;c.textAlign=align;c.fillText(s,x,y)}
let floor:HTMLCanvasElement;
function scenery(c:CanvasRenderingContext2D){
 if(!floor){floor=document.createElement('canvas');floor.width=W;floor.height=H;const q=floor.getContext('2d')!;
 const field=q.createLinearGradient(0,0,0,H);field.addColorStop(0,'#bbd7b1');field.addColorStop(.59,'#a3bd9d');field.addColorStop(1,'#778d85');box(q,0,0,W,H,0,field);
 for(let x=3;x<W;x+=9)for(let y=7;y<389;y+=10)if((x*7+y*3)%89<13)dot(q,x,y,1.7,.65,'#6e967180');
 // Wide bottom vehicle reservoir and connected service road.
 box(q,7,395,418,284,12,'#546678');box(q,11,399,410,276,8,'#36495d');
 for(let j=0;j<N;j++){const x=col(j);path(q,[[x-24,422],[x-24,665]],'#aebabb87',1);path(q,[[x+24,422],[x+24,665]],'#aebabb87',1);
 for(let r=0;r<M;r++)box(q,x-23,row(r)-17,46,35,3,'#7f95ad36');
 word(q,'↑',x,419,15,'#95a9b9');}
 box(q,190,318,52,111,4,'#55687a');path(q,[[216,323],[216,417]],'#d0dbcc',2);
 box(q,20,269,393,77,12,'#f5e5b8');box(q,26,277,380,63,7,'#4e6275');
 for(let i=0;i<4;i++){const x=bay(i);box(q,x-37,285,74,44,5,'#8396a960');path(q,[[x-37,329],[x-37,283],[x+37,283],[x+37,329]],'#d6d9c7',1.4);word(q,String(i+1),x,326,10,'#b6c6cc');}
 // Upper exit rail and apron, separated from the pedestrian ring.
 path(q,[[373,309],[395,309],[412,293],[412,194]],'#f2e5be',32);
 path(q,[[373,309],[395,309],[412,293],[412,194]],'#64788a',25);
 path(q,[[395,283],[411,267],[411,214]],'#bdd4cc',1.5);
 box(q,382,180,49,16,4,'#36575f');word(q,'ВЫЕЗД ↑',406,191,7.5,'#e9f8de');
 box(q,21,353,128,21,4,'#2d4c55');word(q,'ПАРКОВКА СТАДИОНА',85,367,8);
 box(q,13,376,110,20,4,'#263750');word(q,'ОЧЕРЕДЬ ТРАНСПОРТА',68,389,7.8);
 // Pedestrian ring and its service crossing.
 dot(q,234,166,165,105,'#7d9a7c66');dot(q,234,163,160,102,'#f4e7c4');dot(q,234,163,120,69,'#92ad7d');dot(q,234,163,116,64,'#a5bf8b');
 for(let j=0;j<7;j++)box(q,168+j*12,260,7,9,1,'#ede6c9');
 box(q,180,144,114,38,6,'#44666b');word(q,'ПЕШИЙ КРУГ',237,168,13,'#fff1cf');
 // Stadium grandstand and lit passage on the left.
 box(q,4,19,122,104,12,'#547f83');box(q,7,15,118,106,10,'#667e96');
 box(q,10,22,111,91,10,'#8c9ca8');box(q,16,26,98,71,16,'#374a61');
 for(let i=0;i<5;i++)for(let j=0;j<8;j++)box(q,22+j*11,34+i*10,8,6,1.5,['#8ec3c9','#6da5af','#d1cab0'][((i*2+j)%3)]);
 box(q,18,83,99,13,3,'#252c45');word(q,'СТАДИОН',67,93,8);
 box(q,72,98,48,35,4,'#243b50');box(q,79,103,33,23,4,'#0e213f');box(q,81,112,28,8,1,'#ffdc8e40');
 box(q,81,126,84,17,7,'#f1deab');path(q,[[88,135],[136,135],[155,112]],'#d6c699',2.6);
 for(const [x,y] of [[31,172],[27,218],[395,48],[390,177],[396,228],[15,257]]){
  dot(q,x+4,y+4,10,6,'#66876d60');box(q,x-1.4,y-1,3,10,1,'#816c57');dot(q,x,y-3,9,7,'#5b9175');dot(q,x-2,y-5,6,4.6,'#7aad79');
 }
 // Rail over the upper queue mouth: a visible landing edge for the mascot.
 box(q,163,386,189,5,2,'#bdc8b3');box(q,163,391,189,5,2,'#79868c');
 }
 c.clearRect(0,0,W,H);c.drawImage(floor,0,0);
}
function human(c:CanvasRenderingContext2D,x:number,y:number,id:number,color:number,step:number,face:number,fast:boolean,moving:boolean){
 const z=moving?Math.sin(step)*(fast?3.5:2):0,h=moving?-Math.abs(Math.cos(step))*(fast?2.2:1.1):Math.sin(step)*.36;
 c.save();c.translate(x,y);dot(c,0,2.7,4.7,1.55,'#10252f44');c.scale(face,1);c.translate(0,h);
 path(c,[[-1.3,-1],[-1.1+z,2.8]],'#23334b',1.75);path(c,[[1.15,-1],[1.2-z,2.7]],'#394c63',1.75);
 const skin=['#f0b788','#d38c65','#926049','#ecc294'][id%4];
 path(c,[[-2.3,-5],[-2.8-z*.4,-1.4]],'#314055',1.55);path(c,[[2,-5],[2.8+z*.4,-1.1]],skin,1.55);
 box(c,-2.5,-6.6,5.4,5.7,1.5,palette[color]);dot(c,.35,-8.4,2.65,2.45,skin);dot(c,-.12,-9.8,2.35,1.47,['#463231','#31354b','#75523a'][id%3]);dot(c,1.85,-8.2,.3,.3,'#23253a');word(c,marks[color],.1,-2.7,3.6,'#172947');
 c.restore();
}
function bus(c:CanvasRenderingContext2D,v:Vehicle,x:number,y:number,angle:number,open=false, dim=false,waiting=false){
 const [w,h]=[[17,31],[27,35],[31,44],[34,52]][v.k],color=palette[v.c];
 c.save();c.translate(x,y);c.rotate(angle);
 if(dim)c.globalAlpha=.74;
 dot(c,2.2,4,w*.61,h*.52,'#172d4355');
 for(const yi of [-h*.29,h*.29]){box(c,-w*.55,yi-4,5,9,1.9,'#1c2533');box(c,w*.55-5,yi-4,5,9,1.9,'#1c2533')}
 box(c,-w/2,-h/2,w,h,5,'#283e56');box(c,-w/2+1.5,-h/2+1,w-3,h-4,5,color);
 box(c,-w*.34,-h*.39,w*.68,h*.20,2,'#395975');box(c,-w*.27,-h*.37,w*.45,2,1,'#a4d6e5');
 box(c,-w*.33,-h*.12,w*.61,h*.45,3,'#f2f3e9');box(c,-w*.30,h*.34,w*.60,h*.11,2,'#456886');
 for(let j=0;j<(v.k+1);j++)box(c,-w*.47,-h*.13+j*5,3,4,1,'#3b6076');
 box(c,w*.34,-h*.1,open?8:3,11,1,open?'#16283f':'#3b6076');
 box(c,-w*.35,-h*.47,w*.17,3,1,'#fff1a9');box(c,w*.18,-h*.47,w*.17,3,1,'#fff1a9');
 box(c,-w*.35,h*.4,4,2,1,'#f89c9c');box(c,w*.18,h*.4,4,2,1,'#f89c9c');
 if(v.k===0){box(c,-5,-h*.05,10,9,4,color);dot(c,0,-h*.36,2.3,2.3,'#29314b');}
 word(c,marks[v.c],0,6,9,'#263749');c.restore();
 if(open||v.state==='park'&&waiting){
 box(c,x-14,y-27,28,5,2,'#213c50');box(c,x-13,y-26,Math.max(1,26*v.load/cap[v.k]),3,1,color);word(c,v.load+'/'+cap[v.k],x,y+22,8);}
}
const pos=(v:Vehicle,i:number)=>{
 const x=bay(i);
 if(v.state==='drive'){const u=Math.min(1,v.age/45),s=u*u*(3-2*u);return [col(v.lane)+(x-col(v.lane))*s,435-128*s,Math.PI*.5*s];}
 if(v.state==='reverse'){const u=v.age/54;if(u<.26)return [x-35*u/.26,307+9*u/.26,Math.PI*.5];const z=(u-.26)/.74;return [x-35+(411-x+35)*Math.min(1,z*1.35),316-108*z*z,Math.PI*.5*(1-z*z)];}
 return [x,307,Math.PI*.5];
};
export function draw(c:CanvasRenderingContext2D,g:Game,visual:number,advance:number[],motion:boolean){
 scenery(c);
 const walkers=g.crowd.map(p=>{
  let [x,y]=foot(p.p,.8+[-10,-3,4,10][p.id%4]),face=Math.cos(T(p.p))>0?1:-1;
  if(p.state==='entry'){const q=Math.min(1,p.age/(60+p.p)),f=q*q*(3-2*q),b=foot(190,-4+(p.id%5)*2);x=94+(b[0]-94)*f;y=123+(b[1]-123)*f+(p.id%5-2)*2;face=1;}
  if(p.state==='board'){const v=g.bays[p.bay];if(v){const q=p.age/23;const aim=[bay(p.bay)+4,299];face=aim[0]>x?1:-1;x+=(aim[0]-x)*q;y+=(aim[1]-y)*q;}}
  return {p,x,y,face};
 }).sort((a,b)=>a.y-b.y);
 for(const a of walkers){const step=(motion?(a.p.state==='board'?visual*.035:visual*.017):0)+a.p.id*1.3;human(c,a.x,a.y,a.p.id,a.p.c,step,a.face,a.p.state==='board',motion);}
 for(const [i,v] of g.bays.entries()) if(v){
  const [x,y,a]=pos(v,i);bus(c,v,x,y,a,g.crowd.some(p=>p.state==='board'&&p.bay===i),false,true);
 }
 for(const [i,lane] of g.q.entries())for(const [j,v] of lane.entries()){
  const d=motion?Math.max(0,advance[i]):0;
  bus(c,v,col(i),row(j)+d,0,false,j!==0);
 }
 if(g.bays.every(b=>b?.state==='park')&&g.stale>0){
 const u=g.stale/PERIOD;box(c,12,350,408,20,6,'#573951');box(c,12,350,408*u,20,6,'#b76764');word(c,'ЖДЁМ СОВПАДЕНИЙ',216,364,9);
 }
}
