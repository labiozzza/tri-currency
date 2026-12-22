export const feederPoints:[[number,number],[number,number],[number,number],[number,number],[number,number],[number,number]]=[[398,29],[89,29],[55,55],[55,122],[64,140],[95,147]];
const lengths=feederPoints.slice(1).map(([x,y],i)=>Math.hypot(x-feederPoints[i][0],y-feederPoints[i][1]));
export const feederLength=lengths.reduce((a,b)=>a+b,0);
export function feederAt(p:number){
 let d=Math.max(0,Math.min(feederLength,p)),i=0;
 while(i<lengths.length-1&&d>lengths[i])d-=lengths[i++];
 const [x,y]=feederPoints[i], [xx,yy]=feederPoints[i+1],s=d/lengths[i];
 return [x+(xx-x)*s,y+(yy-y)*s,xx>=x?1:-1];
}
