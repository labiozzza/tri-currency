export const N=6,M=5;
export const col=(i:number)=>49+i*67;
export const row=(i:number)=>447+i*47;
export const bay=(i:number)=>72+i*96;
export const exitY=363,gateY=319;
export const dirs=[[-1,0],[0,-1],[1,0]] as const;
export const arrows=['←','↑','→'];
export const vehicleDimensions=[[17,31],[27,35],[31,44],[34,52]] as const;
export const vehicleScale=.77;
export type Way=[number,number];
export type Route={points:Way[],ticks:number,back?:boolean,hold?:[number,number],bump?:true};
export type Cell={dir:number};
export type Grid=(Cell|null)[][];
export function open(q:Grid,i:number,j:number){
 const v=q[i]?.[j];if(!v)return false;
 const [dx,dy]=dirs[v.dir];for(let x=i+dx,y=j+dy;x>=0&&x<N&&y>=0&&y<M;x+=dx,y+=dy)if(q[x][y])return false;
 return true;
}
export function certificate(q:Grid):Way[]|null{
 const a=q.map(line=>line.slice()),out:Way[]=[];
 let left=a.flat().filter(Boolean).length;
 while(left){
  let next:Way|undefined;
  for(let i=0;i<N&&!next;i++)for(let j=0;j<M&&!next;j++)if(open(a,i,j))next=[i,j];
  if(!next)return null;
  a[next[0]][next[1]]=null;out.push(next);left--;
 }
 return out;
}
function route(points:Way[],back=false,speed=3.25):Route{
 const clean=points.filter((p,i)=>!i||p[0]!==points[i-1][0]||p[1]!==points[i-1][1]);
 let dd=0;for(let i=1;i<clean.length;i++)dd+=Math.hypot(clean[i][0]-clean[i-1][0],clean[i][1]-clean[i-1][1]);
 return {points:clean,ticks:Math.ceil(dd/speed),back};
}
export function inward(i:number,j:number,dir:number,k:number){
 const x=col(i),y=row(j),lane=dir===0?14:dir===2?418:x,b=bay(k);
 return route([[x,y],[lane,y],[lane,exitY],[b,exitY],[b,gateY]]);
}
export function outward(k:number){const b=bay(k);return route([[b,gateY],[b,exitY],[416,exitY],[416,181]],true)}
// All vehicles appear below the canvas. A parking arrival may drive straight
// up an empty column or use either marked side aisle to an accessible gap.
// No vehicle is ever placed directly into a blocked internal empty cell.
export function arrival(i:number,j=M-1){return route([[col(i),720],[col(i),row(j)]],false,6.4)}
export function arrivalSide(i:number,j:number,side:-1|1){
 const x=side<0?14:418;return route([[x,720],[x,row(j)],[col(i),row(j)]],false,6.4);
}
export function arrivalTop(i:number,j:number,side:-1|1){
 const x=side<0?14:418;return route([[x,720],[x,exitY],[col(i),exitY],[col(i),row(j)]],false,6.4);
}
export const duration=(r:Route)=>r.bump?2*r.ticks+5:r.ticks+(r.hold?.[1]||0);
export const holding=(r:Route,t:number)=>!!r.hold&&t>=r.hold[0]&&t<r.hold[0]+r.hold[1];
export function probeRoute(i:number,j:number,dir:number,dist:number):Route{
 const x=col(i),y=row(j),[dx,dy]=dirs[dir];
 return {points:[[x,y],[x+dx*dist,y+dy*dist]],ticks:Math.max(8,Math.ceil(dist/2)),bump:true};
}
export function at(r:Route,t:number){
 if(r.bump){
  const u=Math.max(0,Math.min(1,t<=r.ticks?t/r.ticks:t<=r.ticks+5?1:1-(t-r.ticks-5)/r.ticks));
  t=u*u*(3-2*u)*r.ticks;
 }else if(r.hold){
  const [p,d]=r.hold,e=4;
  if(t>=p&&t<=p+d)t=p;
  else if(t>p-e&&t<p){const x=(t-p+e)/e;t=p-e+e*x*(1+x-x*x)}
  else if(t>p+d&&t<p+d+e){const x=(t-p-d)/e;t=p+e*x*x*(2-x)}
  else if(t>p+d)t-=d;
 }
 const lens:number[]=[];let total=0;
 for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i];let d=Math.hypot(b[0]-a[0],b[1]-a[1]);lens.push(d);total+=d}
 let remaining=Math.max(0,Math.min(1,t/r.ticks))*total;
 let j=0;while(j<lens.length-1&&remaining>=lens[j]){remaining-=lens[j];j++}
 const a=r.points[j],b=r.points[j+1],w=lens[j]||1,u=remaining/w;
 // Round right-angle corners within a narrow 8-unit envelope along marked roads.
 const rad=8;
 if(j<lens.length-1&&w>rad*2&&lens[j+1]>rad*2&&remaining>w-rad){
  const d=r.points[j+2],k=(remaining-(w-rad))/(2*rad),p=[b[0]-(b[0]-a[0])*rad/w,b[1]-(b[1]-a[1])*rad/w],q=[b[0]+(d[0]-b[0])*rad/lens[j+1],b[1]+(d[1]-b[1])*rad/lens[j+1]];
  const [x,y]=[0,1].map(i=>(1-k)**2*p[i]+2*(1-k)*k*b[i]+k*k*q[i]);const [vx,vy]=[0,1].map(i=>2*(1-k)*(b[i]-p[i])+2*k*(q[i]-b[i]));
  return {x,y,a:r.back&&j===0?Math.PI*.5*k:Math.atan2(vx,-vy)};
 }
 if(j>0&&w>rad*2&&lens[j-1]>rad*2&&remaining<rad){
  const z=r.points[j-1],k=(remaining+rad)/(2*rad),p=[a[0]-(a[0]-z[0])*rad/lens[j-1],a[1]-(a[1]-z[1])*rad/lens[j-1]],q=[a[0]+(b[0]-a[0])*rad/w,a[1]+(b[1]-a[1])*rad/w];
  const [x,y]=[0,1].map(i=>(1-k)**2*p[i]+2*(1-k)*k*a[i]+k*k*q[i]);const [vx,vy]=[0,1].map(i=>2*(1-k)*(a[i]-p[i])+2*k*(q[i]-a[i]));
  return {x,y,a:r.back&&j===1?Math.PI*.5*k:Math.atan2(vx,-vy)};
 }
 return{x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,a:Math.atan2(b[0]-a[0],a[1]-b[1])+(r.back&&j===0?Math.PI:0)};
}
