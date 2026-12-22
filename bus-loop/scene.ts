import {PERIOD,palette,marks,cap,type Game,type Vehicle} from './endless';
import {N,M,col,row,bay,at,open,arrows,gateY,exitY} from './roads';
export {col,row,bay} from './roads';
export const W=432,H=690;
import {feederPoints,feederAt} from './feeder';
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
 // Aisles, shoulders and all driveable routes lie outside parked footprints.
 box(q,2,421,428,259,10,'#516578');box(q,5,424,422,252,8,'#374b60');
 for(let j=0;j<N;j++){const x=col(j);
 for(let r=0;r<M;r++){box(q,x-24,row(r)-20,48,42,4,'#7891a84c');path(q,[[x-24,row(r)+18],[x-24,row(r)-18],[x+24,row(r)-18],[x+24,row(r)+18]],'#a4b6cb67',1.2);}
 }
 path(q,[[14,661],[14,exitY],[416,exitY],[416,181]],'#e7e3c7',30);
 path(q,[[14,661],[14,exitY],[416,exitY],[416,181]],'#657b90',25);
 path(q,[[418,661],[418,430],[416,exitY]],'#e7e3c7',30);
 path(q,[[418,661],[418,430],[416,exitY]],'#657b90',25);
 path(q,[[16,410],[415,410]],'#8da2b3',24);
 for(let x=26;x<408;x+=19)box(q,x,exitY,8,1,1,'#c6d0c6');
 box(q,19,278,391,65,9,'#f5e5b8');box(q,24,282,381,57,7,'#4e6275');
 for(let i=0;i<4;i++){const x=bay(i);box(q,x-34,288,68,48,4,'#859bac60');path(q,[[x-34,337],[x-34,286],[x+34,286],[x+34,337]],'#d6d9c7',1.5);path(q,[[x,338],[x,exitY]],'#8198ac',20);word(q,'↑',x,351,9,'#c7ddcf');}
 for(let j=0;j<N;j++)word(q,'↑',col(j),413,11,'#e3efee');
 word(q,'↑',416,209,11,'#e3efee');word(q,'↑',416,233,11,'#e3efee');
 // Pedestrian ring and its service crossing.
 dot(q,234,166,165,105,'#7d9a7c66');dot(q,234,163,160,102,'#f4e7c4');dot(q,234,163,120,69,'#92ad7d');dot(q,234,163,116,64,'#a5bf8b');
 for(let j=0;j<7;j++)box(q,168+j*12,260,7,9,1,'#ede6c9');
 // The long approach is a physical pedestrian feeder, visually distinct from the ring.
 dot(q,228,161,26,26,'#d5e1a888');dot(q,228,161,19,19,'#82a880');word(q,'★',228,169,21,'#f2e7b9');
 path(q,feederPoints,'#678c7b66',23);path(q,feederPoints,'#f6e8bd',20);path(q,feederPoints,'#dedab3',12);
 for(let i=0;i<5;i++){ const x=120+i*55;word(q,'‹',x,41,9,'#567973');}
 box(q,404,18,14,23,3,'#536b7c');box(q,408,22,7,15,2,'#22384e');
 for(let j=0;j<2;j++)box(q,411,24+j*9,7,2,1,'#b8d5c8');
 box(q,47,114,3,15,1,'#5f7989'); box(q,65,114,3,15,1,'#5f7989');box(q,47,115,21,3,1,'#adcbb2');
 for(const [x,y] of [[73,130],[82,144],[90,154]])dot(q,x,y,1.2,2,'#87967c');
 for(const [x,y] of [[31,172],[27,218],[395,48],[390,177],[396,228],[15,257]]){
  dot(q,x+4,y+4,10,6,'#66876d60');box(q,x-1.4,y-1,3,10,1,'#816c57');dot(q,x,y-3,9,7,'#5b9175');dot(q,x-2,y-5,6,4.6,'#7aad79');
 }
 // Rail over the upper queue mouth: a visible landing edge for the mascot.
 box(q,163,386,189,5,2,'#bdc8b3');box(q,163,391,189,5,2,'#79868c');box(q,21,376,101,4,2,'#c9d4ba');box(q,21,380,101,3,1,'#829c8f');
 }
 c.clearRect(0,0,W,H);c.drawImage(floor,0,0);
}
function human(c:CanvasRenderingContext2D,x:number,y:number,id:number,color:number,step:number,face:number,fast:boolean,moving:boolean){
 const z=moving?Math.sin(step)*(fast?3.5:2):0,h=moving?-Math.abs(Math.cos(step))*(fast?2.2:1.1):Math.sin(step)*.36;
 c.save();c.translate(x,y);dot(c,0,2.7,4.7,1.55,'#10252f44');c.scale(face,1);c.translate(0,h);
 path(c,[[-1.3,-1],[-1.1+z,2.8]],'#23334b',1.75);path(c,[[1.15,-1],[1.2-z,2.7]],'#394c63',1.75);
 const skin=['#f0b788','#d38c65','#926049','#ecc294'][id%4];
 path(c,[[-2.3,-5],[-2.8-z*.4,-1.4]],'#314055',1.55);path(c,[[2,-5],[2.8+z*.4,-1.1]],skin,1.55);
 box(c,-2.5,-6.6,5.4,5.7,1.5,palette[color]);dot(c,.35,-8.7,3.3,3.05,skin);dot(c,-.12,-10.22,3,1.7,['#463231','#31354b','#75523a'][id%3]);dot(c,1.80,-8.45,.48,.48,'#23253a');path(c,[[1.3,-7.4],[2,-7.1]],'#78463d',.55);word(c,marks[color],.1,-2.7,3.6,'#172947');
 c.restore();
}
function bus(c:CanvasRenderingContext2D,v:Vehicle,x:number,y:number,angle:number,open=false, dim=false,waiting=false){
 const [w,h]=[[17,31],[27,35],[31,44],[34,52]][v.k],color=palette[v.c];
 c.save();c.translate(x,y);c.rotate(angle);c.scale(.77,.77);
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
 if(open||waiting){
 box(c,x-14,y-27,28,5,2,'#213c50');box(c,x-13,y-26,Math.max(1,26*v.load/cap[v.k]),3,1,color);word(c,v.load+'/'+cap[v.k],x,y+22,8);}
}
export function draw(c:CanvasRenderingContext2D,g:Game,visual:number,motion:boolean,u=0){
 scenery(c);
 // Queue tracks by exact engine IDs and order. Only movement phase is visual.
 for(const p of g.line){
  const [x,y,face]=feederAt(p.p);
  const phase=(motion?visual*.016:0)+p.id*1.06;
  human(c,x,y+1.4, p.id,p.c,phase,face,false,motion&&!g.queueHeld);
 }
 if(g.queueHeld){box(c,38,106,30,14,4,'#8b5f4c');word(c,'Ⅱ',53,117,10,'#fff0c0')}

 const walkers=g.crowd.map(p=>{
  let [x,y]=foot(p.p,[-8,-2,4,10][p.id%4]),face=Math.cos(T(p.p))>0?1:-1;
  if(p.merge){const [ex,ey]=feederAt(1e4),f=p.merge/13;x+=(ex-x)*f;y+=(ey-y)*f;}
  if(p.state==='board'){const v=g.bays[p.bay];if(v){const q=p.age/23;const aim=[bay(p.bay)+12,gateY];face=aim[0]>x?1:-1;x+=(aim[0]-x)*q;y+=(aim[1]-y)*q;}}
  return {p,x,y,face};
 }).sort((a,b)=>a.y-b.y);
 for(const a of walkers){const s=(motion?(a.p.state==='board'?visual*.037:visual*.017):0)+a.p.id*1.06;human(c,a.x,a.y,a.p.id,a.p.c,s,a.face,a.p.state==='board',motion);}
 for(const [i,v] of g.bays.entries())if(v){
  const p=v.state==='park'||!v.route?{x:bay(i),y:gateY,a:0}:at(v.route,v.age+u);
  const open=g.crowd.some(t=>t.state==='board'&&t.bay===i);
  bus(c,v,p.x,p.y,p.a,open,false,v.state==='park');
 }
 for(const [i,lane] of g.q.entries())for(const [j,v] of lane.entries())if(v){
  const x=col(i),y=row(j),free=open(g.q,i,j);
  bus(c,v,x,y,[-Math.PI/2,0,Math.PI/2][v.dir],false,!free);
  dot(c,x+17,y-16,6.8,6.8,free?'#e0edd6':'#35475d');word(c,arrows[v.dir],x+17,y-13,8,free?'#22475a':'#edf3ff');
 }
 if(g.refill&&g.refill.v.route){
  const {x,y,a}=at(g.refill.v.route,g.refill.age+u);const turn=Math.max(0,1-(g.refill.v.route.ticks-g.refill.age)/12)*[-Math.PI/2,0,Math.PI/2][g.refill.v.dir];bus(c,g.refill.v,x,y,a+turn);
 }
 if(g.bays.every(b=>b?.state==='park')&&g.stale>0){
  const u=g.stale/PERIOD;box(c,132,379,164,5,2,'#57485e');box(c,132,379,164*u,5,2,'#f99387');
 }
}
