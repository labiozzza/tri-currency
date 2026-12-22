import {mod,type Bus,type Game} from './engine';
export const colors=['#FA817F','#78A6FE','#66CBA4','#F2C260'];
const skin=['#f0b58f','#c7845c','#f8cea1','#8c503b','#db9d74'];
const dark=['#8a3447','#315c9b','#2d735e','#9a6332'];
const sym=['●','■','▲','◆'];
const TAU=2*Math.PI;
export const point=(p:number,lane=0)=>[220+(157+lane)*Math.cos(p*TAU),144+(98+lane)*Math.sin(p*TAU)];
function shape(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string){
 ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function ellipse(ctx:CanvasRenderingContext2D,x:number,y:number,a:number,b:number,fill:string){
 ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,TAU);ctx.fill();
}
function line(ctx:CanvasRenderingContext2D,x:number,y:number,a:number,b:number,fill:string,width:number){
 ctx.strokeStyle=fill;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
}
export function garageBus(b:Bus){
 const col=colors[b.c], shade=dark[b.c];
 return '<svg class="garage-bus" viewBox="0 0 96 52" aria-hidden="true"><ellipse cx="46" cy="44" rx="37" ry="4" fill="#15192c" opacity=".25"/><path fill="'+shade+'" d="M9 16Q9 8 21 7h51q9 0 14 10l3 12v10H8z"/><path fill="'+col+'" d="M10 17Q12 9 23 9h48q9 0 13 8l4 14H9z"/><path fill="#dfeaff" d="M17 16h12v13H14zm16 0h13v13H33zm17 0h13v13H50zm17 0h10q4 1 7 13H67z"/><path fill="#fff" opacity=".44" d="M19 16h9l-7 11h-6zm16 0h8l-8 11h-2zm17 0h8l-8 11h-2z"/><path stroke="'+shade+'" opacity=".7" d="M66 14v24m11-7v8M9 32h79"/><path fill="#fff0af" d="M83 32h6v4h-7z"/><path fill="#ffb1ad" d="M8 32h4v4H8z"/><circle cx="24" cy="39" r="8" fill="#222a3b"/><circle cx="73" cy="39" r="8" fill="#222a3b"/><circle cx="24" cy="39" r="3.5" fill="#aab5ce"/><circle cx="73" cy="39" r="3.5" fill="#aab5ce"/></svg>';
}
function passenger(ctx:CanvasRenderingContext2D,x:number,y:number,phase:number,id:number,c:number,facing:number,run:boolean,idle:boolean,mark:boolean){
 const gait=idle?0:Math.sin(phase)* (run?3.5:2.9);
 const lift=idle?Math.sin(phase*.3)*.25:-Math.abs(Math.cos(phase))*(run?2.5:1.5);
 ctx.save();ctx.translate(x,y);
 ellipse(ctx,0,2.8,4.1,1.55,'#19213b55');ctx.scale(facing,1);ctx.translate(0,lift);
 // Feet, trousers, alternating arms, rounded jacket, head, hair and eye.
 line(ctx,-1,0,-1+gait,2.4-(gait>0?1:0),'#21314b',1.75);
 line(ctx,1.25,0,1.25-gait,2.4-(gait<0?1:0),'#344766',1.75);
 line(ctx,-2.5,-4,-3.05-gait*.43,-.9,dark[c],1.65);
 line(ctx,1.9,-4,2.4+gait*.6,-.8,skin[id%skin.length],1.55);
 shape(ctx,-2.65,-6.15,5.3,6,1.7,dark[c]);shape(ctx,-2.5,-6,4.9,4.85,1.6,colors[c]);
 line(ctx,-1.9,-4.8,-.8,-4.8,'#ffffffe0',.7);
 ellipse(ctx,.2,-7.9,2.75,2.55,skin[id%skin.length]);
 ellipse(ctx,-.28,-9.05,2.5,1.85,['#473329','#26334e','#724637'][id%3]);
 ellipse(ctx,1.7,-7.7,.35,.35,'#2a2635');
 if(mark){ctx.fillStyle='#212c40';ctx.font='bold 4px system-ui';ctx.textAlign='center';ctx.fillText(sym[c],.2,-2.5)}
 ctx.restore();
}
function busPose(b:Bus){
 if(b.state==='out'){const t=1-b.left/24;return {x:220,y:308+(253-308)*t,a:-Math.PI/2}}
 if(b.state==='return'||b.state==='departing'){
  const t=1-b.left/(b.state==='return'?24:25);
  const [x,y]=point(b.pos,9);return {x:x+(220-x)*t*t,y:y+(308-y)*t*t,a:Math.atan2(308-y,220-x)}
 }
 const [x,y]=point(b.pos,9),a=Math.atan2(108*Math.cos(b.pos*TAU),-166*Math.sin(b.pos*TAU));return{x,y,a};
}
function transit(ctx:CanvasRenderingContext2D,b:Bus,door:boolean){
 const {x,y,a}=busPose(b),c=b.c;
 ctx.save();ctx.translate(x,y);ctx.rotate(a);
 shape(ctx,-26,-8,53,21,6,'#17263c55');
 for(const p of [-16,16]){shape(ctx,p-4,-11,8,4,2,'#232d41');shape(ctx,p-4,7,8,4,2,'#232d41')}
 shape(ctx,-25,-9,50,18,5,dark[c]);shape(ctx,-24,-8.5,47,15.5,4,colors[c]);
 shape(ctx,-19,-8,32,11,3,'#e5edf5');shape(ctx,-17,-7.5,26,8,2,'#fdf9f4');
 shape(ctx,14,-7,8.5,12,2,'#253b58');shape(ctx,15,-6,6.4,2,1,'#93bccb');
 for(const wx of [-19,-11,-3,5])shape(ctx,wx,4,6,3.5,.7,'#385775');
 const open=door?9:6;shape(ctx,9-open/2,4,open,door?7:3.5,1,door?'#18243a':'#385775');
 if(door)line(ctx,5,10,13,10,'#fff19d',1);
 shape(ctx,22,-6,3,3,1,'#ffe9a0');shape(ctx,22,3,3,3,1,'#ffe9a0');
 shape(ctx,-25,-7,2.8,3,1,'#ffad9b');shape(ctx,-25,3,2.8,3,1,'#ffad9b');
 ctx.fillStyle=dark[c];ctx.font='900 8px system-ui';ctx.textAlign='center';ctx.fillText(sym[c],-2,-.4);
 ctx.restore();
 shape(ctx,x-16,y-20,32,4,2,'#1c2942');shape(ctx,x-15,y-19,30*b.load.length/b.cap,2,1,colors[c]);
 ctx.fillStyle='#17223a';ctx.font='bold 8px system-ui';ctx.textAlign='center';ctx.fillText(b.load.length+'/'+b.cap,x,y-23);
}
let cvBg:HTMLCanvasElement|undefined;
function street(c:CanvasRenderingContext2D){
 if(!cvBg){
 cvBg=document.createElement('canvas');cvBg.width=440;cvBg.height=330;const ctx=cvBg.getContext('2d')!;
 const bg=ctx.createLinearGradient(0,0,0,330);bg.addColorStop(0,'#e9f0df');bg.addColorStop(1,'#cfdecb');shape(ctx,0,0,440,330,18,bg as unknown as string);
 for(const [x,y] of [[24,22],[412,36],[411,250],[33,272],[60,302],[379,302]]){
  ellipse(ctx,x+3,y+5,13,8,'#77957655');shape(ctx,x-1,y,4,12,2,'#8c755f');ellipse(ctx,x,y-3,10,9,'#6c9878');ellipse(ctx,x-2,y-5,7,6,'#90b497');
 }
 shape(ctx,192,235,56,93,5,'#faf0d1');shape(ctx,199,235,42,95,4,'#56677c');
 for(let j=0;j<5;j++)shape(ctx,203+j*7,284,4,14,1,'#eae7db');
 ellipse(ctx,220,147,188,130,'#68788835');ellipse(ctx,220,144,186,127,'#f3edd6');
 ellipse(ctx,220,144,177,118,'#697b91');ellipse(ctx,220,144,136,76,'#f2efd9');ellipse(ctx,220,144,128,69,'#d2e2bc');
 ctx.beginPath();ctx.ellipse(220,144,162,102,0,0,TAU);ctx.setLineDash([8,10]);ctx.strokeStyle='#ced7de';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([]);
 shape(ctx,166,120,108,43,9,'#a9c8ab');shape(ctx,174,117,92,42,7,'#29465f');shape(ctx,174,117,92,6,3,'#567d89');
 ctx.textAlign='center';ctx.fillStyle='#edf5df';ctx.font='900 14px system-ui';ctx.fillText('BUS LOOP',220,139);
 ctx.fillStyle='#c5e1cb';ctx.font='700 8px system-ui';ctx.fillText('КОЛЬЦЕВАЯ ЛИНИЯ',220,151);
 for(let i=0;i<4;i++){ellipse(ctx,150+i*47,178,5,3,'#91ad88');ellipse(ctx,150+i*47,175,5,5,'#7aa27c')}
 }
 c.clearRect(0,0,440,330);c.drawImage(cvBg,0,0);
}
export function draw(c:CanvasRenderingContext2D,g:Game,t:number,patterns:boolean,idle:boolean){
 street(c);
 const busy=new Set(g.people.filter(p=>p.state==='boarding').map(p=>p.bus));
 const items=g.people.flatMap((p,i)=>{
   if(p.state!=='walking'&&p.state!=='boarding')return [];
   const lane=[-13,-5,3,11][i%4];const a=p.pos;
   let [x,y]=point(a,lane),run=p.state==='boarding';
   let face=Math.sin(a*TAU)<0?1:-1;
   if(run){const pose=busPose(g.buses[p.bus]);const u=1-p.wait/24;
    const dx=-Math.sin(pose.a)*10,dy=Math.cos(pose.a)*10;
    const v=Math.min(1,u);
    const tx=pose.x+dx*(1-v),ty=pose.y+dy*(1-v);face=tx>x?1:-1;
    x+=(tx-x)*v;y+=(ty-y)*v;
   }
   return [{p,i,x,y,face,run}];
 }).sort((a,b)=>a.y-b.y);
 for(const a of items)passenger(c,a.x,a.y,t*(a.run?.026:.012)+a.i*1.8,a.i,a.p.c,a.face,a.run,idle,patterns||a.i%4===0);
 for(const [i,b] of g.buses.entries())if(!['parked','departed'].includes(b.state))transit(c,b,busy.has(i));
}
