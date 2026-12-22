import {vehicleDimensions,vehicleScale} from './roads';
// Locally rasterized original artwork. Geometry stays in logical scene units;
 // each frame is cached at 3×, so 180 animated figures do not rebuild gradients.
type C=CanvasRenderingContext2D;
const tau=Math.PI*2;
const cache=new Map<string,HTMLCanvasElement>();
export function oval(c:C,x:number,y:number,rx:number,ry:number,fill:string|CanvasGradient){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill()}
export function round(c:C,x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function line(c:C,pts:[number,number][],w:number,fill:string){c.strokeStyle=fill;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
function blend(hex:string,toward:number,t:number){return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-t)+toward*t).toString(16).padStart(2,'0')).join('')}
function ramp(c:C,x:number,y:number,xx:number,yy:number,stops:[number,string][]){const g=c.createLinearGradient(x,y,xx,yy);stops.forEach(([v,k])=>g.addColorStop(v,k));return g}
function sprite(key:string,w:number,h:number,ox:number,oy:number,paint:(c:C)=>void){
 let image=cache.get(key);
 if(!image){image=document.createElement('canvas');image.width=w*3;image.height=h*3;const c=image.getContext('2d')!;c.scale(3,3);c.translate(ox,oy);paint(c);cache.set(key,image)}
 return image;
}
export function pedestrian(c:C,x:number,y:number,color:string,step:number,face:number,fast:boolean,moving:boolean){
 const frame=moving?(Math.floor(step/tau*8)%8+8)%8:0;
 const img=sprite('person'+color+':'+frame+':'+(fast?1:moving?2:0),22,25,11,18,q=>{
  const s=Math.sin(frame*tau/8),k=fast?3:1.8,z=moving?s*k:0,h=moving?-Math.abs(s)*.95:0;
  const edge=blend(color,5,.55),dark=blend(color,7,.33),light=blend(color,255,.48);
  oval(q,0,2.25,4.2,1.24,'#24354c44');
  q.translate(fast?.9:0,h);
  line(q,[[-.9,-2],[-1.35-z*.45,.2],[-1.55-z,2.1]],2.05,edge);
  line(q,[[.88,-2],[1.15+z*.42,.1],[1.4+z,2.15]],2.2,dark);
  line(q,[[.88,-2],[1.15+z*.42,.08],[1.4+z,1.75]],.78,color);
  line(q,[[-1.05,-6.7],[-2.15+z*.18,-5.14],[-2.25+z*.47,-3.37]],1.73,dark);
  line(q,[[1.15,-6.5],[1.94-z*.16,-4.75],[2.03-z*.49,-3]],1.82,color);
  round(q,-1.88,-7,3.95,5.75,1.8,ramp(q,-2,-7,2,-1,[[0,light],[.42,color],[1,dark]]));
  line(q,[[1.2,-6.32],[1.94-z*.16,-4.7],[2.04-z*.49,-3.22]],.62,light);
  const sphere=q.createRadialGradient(-.82,-10.23,.22,.31,-9.18,3.1);
  sphere.addColorStop(0,light);sphere.addColorStop(.62,color);sphere.addColorStop(1,dark);
  oval(q,.29,-9.13,2.95,2.86,sphere);
 });
 c.save();c.translate(x,y);c.scale(face,1);c.drawImage(img,-11,-18,22,25);c.restore();
}
export function transport(c:C,k:number,color:string,mark:string,x:number,y:number,angle:number,opened:boolean,dim:boolean){
 const image=sprite('vehicle'+k+color+opened,58,74,29,37,q=>{
  const [w,h]=vehicleDimensions[k],a=w/2,b=h/2,rad=k===1?6.8:k===0?4:4.6;
  const dark=blend(color,5,.40),light=blend(color,255,.45),edge=blend(color,4,.62);
  oval(q,1.8,4,a+2.9,b+1.3,'#101e304a');oval(q,1.2,2,a+.7,b+1,'#101e3027');
  for(const side of [-1,1])for(const yy of [-h*.27,h*.265]){
   const xx=side*(a-1.1);round(q,xx-2.35,yy-4,4.7,8,1.9,'#1a242e');round(q,xx-1.25,yy-3.1,1.2,6.1,.6,'#6d7a806a');
  }
  round(q,-a,-b,w,h,rad,edge);
  round(q,-a+.7,-b+.65,w-1.4,h-1.8,rad,ramp(q,-a,0,a,0,[[0,dark],[.16,color],[.43,light],[.77,color],[1,dark]]));
  if(k===0){
   round(q,-2.6,-b-1.3,5.2,7.1,2.1,'#28343f');round(q,-2.9,b-5.2,5.8,6.5,2.5,'#28343f');
   round(q,-4.8,-b+4.4,9.6,9,2.8,light);round(q,-3.4,-1.6,6.8,9.5,2.1,'#2b414e');
   line(q,[[-a-.5,-5.4],[a+.5,-5.4]],1.6,'#526676');line(q,[[-a-.1,-5.4],[-a-1,-4.3]],1.1,'#c5d8e2');
   oval(q,0,-b+6,2.1,1.12,'#fff3b0');oval(q,0,b-2.5,1.65,.72,'#ffb099');
  }else{
   const glass=ramp(q,-a,-b,a,b,[[0,'#8bc1d5'],[.35,'#3c718b'],[.63,'#324b64'],[1,'#547487']]);
   round(q,-a*.74,-b+(k===1?8.2:4),a*1.48,k===1?6:7.8,2.1,glass);
   line(q,[[-a*.59,-b+(k===1?9.15:5.15)],[a*.41,-b+(k===1?9.15:5.15)]],.85,'#c8e9efab');
   round(q,-a*.65,b-(k===1?8.3:5.1),a*1.30,k===1?4.35:2.7,1.35,glass);
   for(const side of [-1,1])for(let i=0;i<(k===3?4:k===2?3:2);i++){
    round(q,side===1?a-4.4:-a+.9,-b+14+i*6.7,3.5,4.6,1.05,glass);
   }
   const ry=k===1?-2:-b+13.6, rh=k===1?12:h-19;
   round(q,-a*.48,ry,a*.96,rh,2.4,ramp(q,-a*.6,ry,a*.6,ry+rh,[[0,light],[.49,blend(color,255,.25)],[1,color]]));
   line(q,[[-a*.34,ry+1.15],[a*.29,ry+1.15]],.68,'#fff9e59b');
   if(k>=2){round(q,-a*.28,ry+2.7,a*.56,3.8,1,'#e3ede2d0');line(q,[[-a*.18,ry+4.15],[a*.18,ry+4.15]],.7,'#6e828a');}
   for(const side of [-1,1]){
    oval(q,side*(a-3.35),-b+2.9,2.03,.97,'#fff3b0');
    oval(q,side*(a-3.1),b-2.15,1.68,.79,'#ff9d91');
    if(k>1)oval(q,side*(a+.62),-b+10,1.7,.99,'#475c6a');
   }
   line(q,[[-a*.54,b-.72],[a*.54,b-.72]],1.3,'#c4d0cf');
  }
  if(opened){round(q,a-4,-3,7,9,1.3,'#203a4a');line(q,[[a-.5,-1.2],[a-.5,4.3]],.8,'#ffd58b');line(q,[[a+2,-1.2],[a+2,4.3]],.8,'#ffd58b');}
  q.font='900 '+(k===0?5.8:7.4)+'px system-ui';q.textAlign='center';q.fillStyle=k===0?'#eff9e8':edge;q.fillText(mark,0,k===0?4.3:k===1?5.8:6.4);
 });
 c.save();c.translate(x,y);c.rotate(angle);c.scale(vehicleScale,vehicleScale);if(dim)c.globalAlpha=.87;c.drawImage(image,-29,-37,58,74);c.restore();
}
const surface=new Map<string,CanvasPattern>();
export function asphalt(c:C,base:string){
 let pattern=surface.get(base); if(pattern)return pattern;
 const t=document.createElement('canvas');t.width=t.height=48;const q=t.getContext('2d')!;round(q,0,0,48,48,0,base);
 let seed=67;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 for(let i=0;i<135;i++){const x=rand()*48,y=rand()*48;oval(q,x,y,rand()*.93+.23,rand()*.48+.22,i%3===0?'#daeee31b':'#0e202921')}
 pattern=c.createPattern(t,'repeat')!;surface.set(base,pattern);return pattern;
}
