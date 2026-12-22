import {frames} from './cat-frames';
const el=document.createElement('div');el.id='bus-cat';el.ariaHidden='true';const img=new Image();img.alt='';img.draggable=false;el.append(img);document.body.append(el);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const urls=Object.keys(frames).map(k=>Object.assign(new Image(),{src:'./cat/'+k+'.png'}));void urls;
let idx=0,pos=.33,dir=1,prev=0,phase='rest',since=0,playUntil=0,napUntil=0;
let hop:{start:number,from:number,to:number}|null=null;
const rects=()=>[...document.querySelectorAll('.stage .card')].map(e=>e.getBoundingClientRect());
const x=(r:DOMRect,u:number)=>r.left+22+Math.max(1,r.width-44)*u;
function render(t:number){
 const rs=rects(),r=rs[idx]||rs[0];
 if(!r){requestAnimationFrame(render);return}
 let px=x(r,pos),py=r.top,dt=Math.min(34,Math.max(0,t-(prev||t)));prev=t;
 if(!since)since=t;
 const other=rs[1-idx];
 if(hop&&(!other||motion.matches||Math.abs(other.top-r.top)>80)){hop=null;phase='rest';}
 if(hop){
  const f=Math.min(1,(t-hop.start)/420),to=rs[hop.to];
  px=x(r,hop.from)*(1-f)+x(to,dir>0?0:1)*f;
  py=r.top*(1-f)+to.top*f-38*4*f*(1-f);
  phase='jump';if(f>=1){idx=hop.to;pos=dir>0?0:1;hop=null;phase='run';}
 }else if(motion.matches){phase='rest'}
 else if(t<playUntil){phase='play'}
 else if(t<napUntil){phase='rest'}
 else{
  phase='run';
  const dis=dir*dt*.072/Math.max(1,r.width-44);
  pos+=dis;if(pos>=1||pos<=0){
   pos=pos>=1?1:0;
   if(other&&Math.abs(other.top-r.top)<=80&&Math.sign(other.left-r.left)===dir&&Math.abs(x(other,dir>0?0:1)-x(r,pos))<135){hop={start:t,from:pos,to:1-idx}}
   else{dir=-dir;phase='rest';napUntil=t+1300}
  }
  px=x(r,pos);
 }
 const sheet=phase==='rest'?'idle':phase;
 const count=sheet==='run'?5:sheet==='idle'?3:4;
 const frame=motion.matches?0:Math.floor(t/(sheet==='idle'?380:105))%count,key=sheet+'-'+frame;
 const [w,h,b,m]=frames[key],scale=43/w;
 if(img.dataset.frame!==key){img.dataset.frame=key;img.src='./cat/'+key+'.png'}
 img.style.cssText='width:'+w*scale+'px;height:'+h*scale+'px;top:'+(-b*scale)+'px;left:'+(-(dir<0?w-m:m)*scale)+'px;transform:scaleX('+dir+');';
 el.style.transform='translate('+px+'px,'+py+'px)';
 el.dataset.motion=phase;el.dataset.surface=String(idx);el.dataset.footY=String(py);el.dataset.footX=String(px);
 el.hidden=py<24||py>innerHeight+42;
 requestAnimationFrame(render);
}
export function catPlay(){if(!motion.matches&&!hop)playUntil=performance.now()+1250}
requestAnimationFrame(render);
