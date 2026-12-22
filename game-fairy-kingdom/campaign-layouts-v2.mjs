// New-battle maps only. Legacy campaign path/pads/waves stay untouched.
// Digits are shared junctions on a 7 by 7 design lattice, not runtime tiles.
const plans=[
 ['gate','Два входа, одни ворота','01 21 23 43 45 65','04 24 23 43 45 65'],
 ['island','Две тропы вокруг острова','03 13 11 51 53 63','03 13 15 55 53 63'],
 ['roads','Два независимых рубежа','01 11 12 52 51 61','05 15 14 54 55 65'],
 ['elbow','Угловые дозоры','01 21 23 43 45 65','40 42 32 34 54 64'],
 ['crescent','Дуги навстречу друг другу','02 12 11 41 43 63','04 24 25 55 53 63'],
 ['harbor','Три входа в гавань','01 31 33 53 55 65','03 33 53 55 65','05 35 33 53 55 65'],
 ['market','Короткий и длинный обход','03 13 23 21 51 61','03 13 15 45 43 63'],
 ['dike','Два русла у плотины','02 22 24 64','04 14 13 33 35 65'],
 ['stairs','Лестница застав','01 11 12 22 23 43 44 54 55 65','02 22 23 43 44 54 55 65'],
 ['gorge','Внешние тропы и теснина','01 21 23 43 45 65','05 15 13 43 45 65','30 32 52 53 63'],
 ['delta','Расхождение у выхода','03 13 11 31 33 43 41 61','03 13 15 35 33 43 45 65'],
 ['stairsTwin','Два эшелона уступов','01 21 22 42 41 61','05 15 14 34 35 55 54 64','03 23 43 63'],
 ['clover','Четыре подхода к одному мосту','01 21 23 43 63','05 25 23 43 63','30 33 43 63','36 34 44 43 63'],
 ['crossroads','Перекрёсток и встречные дозоры','03 23 33 53 55 65','30 32 33 35 36','01 21 23 33 53 55 65'],
 ['ferry','Два берега, три причала','01 21 23 43 41 61','05 25 23 43 45 65','03 13 14 54 53 63'],
 ['keys','Ключевые ворота в разных углах','10 12 42 43 63','01 31 34 54 55 65','05 15 13 33 36'],
 ['crown','Внешняя корона и центр','01 11 12 42 41 61','05 15 14 44 45 65','03 23 43 63','30 31 51 53 63'],
 ['forge','Раздельные кузни, единый выезд','02 22 21 51 53 63','04 24 25 55 53 63','03 23 43 53 63'],
 ['wards','Четыре рубежа открытого замка','01 21 22 42 43 63','05 25 24 44 43 63','20 21 41 42 43 63','36 35 15 13 03'],
 ['bastion','Два кольца вокруг бастиона','02 12 11 51 52 62','04 14 15 55 54 64','03 23 22 42 43 63','03 23 24 44 43 63']
];
const ID=Object.fromEntries(plans.map(p=>[p[0],p]));
// Explicit chapter-by-chapter progression: repeat motifs in a different tactical
// setting, never repeat the same orientation, topography, obstacles or route mix.
const sequence=[
 ['gate','island','stairs','roads','crescent','market','elbow','dike','island','gate'],
 ['crescent','roads','island','stairs','harbor','market','elbow','dike','forge','gorge'],
 ['stairs','stairsTwin','island','gorge','delta','harbor','keys','dike','ferry','forge'],
 ['dike','crossroads','gorge','elbow','market','ferry','stairsTwin','delta','forge','crown'],
 ['forge','market','crossroads','gorge','delta','keys','clover','harbor','ferry','bastion'],
 ['island','dike','ferry','stairsTwin','forge','crescent','harbor','elbow','delta','crown'],
 ['harbor','crossroads','gorge','keys','clover','ferry','forge','stairsTwin','wards','bastion'],
 ['stairsTwin','gorge','delta','ferry','crown','crossroads','keys','harbor','clover','wards'],
 ['forge','crossroads','stairsTwin','keys','clover','ferry','gorge','crown','wards','bastion'],
 ['delta','clover','ferry','crown','wards','bastion','gorge','keys','crown','bastion']
];
const lerp=(a,b,t)=>a+(b-a)*t;
const d2=(x,y,a,b)=>(x-a)**2+(y-b)**2;
const distance=(x,y,a,b)=>{
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
 return Math.sqrt(d2(x,y,a[0]+dx*t,a[1]+dy*t));
};
const roadSpacing=(pt,roads)=>Math.min(...roads.flatMap(r=>r.slice(1).map((b,j)=>distance(...pt,r[j],b))));
const obstacleSpacing=([x,y],o)=>o.shape==='circle'?Math.sqrt(d2(x,y,o.x,o.y))-o.r:
 Math.hypot(Math.max(o.x-x,0,x-o.x-o.w),Math.max(o.y-y,0,y-o.y-o.h));
const jitter=(id,n)=>{let k=Math.imul(id*257+n*619,0x9e3779b1);k^=k>>>16;return (k>>>0)/4294967295;};
const lerp2=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
function lattice(t,id){
 const [x,y]=t.split('').map(Number);
 const X=[0,.155,.330,.500,.670,.845,1],Y=[0,.153,.318,.500,.682,.847,1];
 let u=X[x],v=Y[y];
 if(x>0&&x<6)u+=(jitter(id,11+x)-.5)*.061;
 if(y>0&&y<6)v+=(jitter(id,24+y)-.5)*.054;
 if(x>0&&x<6&&y>0&&y<6){u+=(jitter(id,38+x*7+y)-.5)*.027;v+=(jitter(id,89+x*7+y)-.5)*.026;}
 const transform=[0,4,1,2,5,3,4,0,7,6,3,5,7,4,1,0,6,2,5,3][id%20];
 if(transform&4)[u,v]=[v,u];
 if(transform&1)u=1-u;
 if(transform&2)v=1-v;
 return [Math.round(u*600),Math.round(v*640)];
}
// Expand shared segments identically, then bevel only exclusive turns.
// Mutually used nodes remain exact intersections and splits.
function decode(code,id){
 const parts=code.split(' '),nodes=[parts[0]];
 for(let i=1;i<parts.length;i++){
  const [a,b]=parts[i-1].split('').map(Number),[x,y]=parts[i].split('').map(Number);
  if(a!==x&&b!==y)throw Error('Diagonal authored segment: '+code);
  const n=Math.abs(x-a)+Math.abs(y-b);
  for(let j=1;j<=n;j++)nodes.push(''+(a+Math.sign(x-a)*j)+(b+Math.sign(y-b)*j));
 }
 return nodes;
}
function routesFor(plan,id){
 const raw=plan.slice(2).map(s=>decode(s,id)), degree=new Map(), count=new Map();
 for(const row of raw)for(let i=0;i<row.length;i++){
  const node=row[i],list=degree.get(node)||new Set();
  if(i)list.add(row[i-1]);
  if(i+1<row.length)list.add(row[i+1]);
  degree.set(node,list);count.set(node,1+(count.get(node)||0));
 }
 return raw.map(row=>{
  const p=row.map(t=>lattice(t,id));
  return p.flatMap((b,i)=>{
   if(!i||i===p.length-1||degree.get(row[i]).size>2||count.get(row[i])>1)return [b];
   const a=p[i-1],c=p[i+1],v=[b[0]-a[0],b[1]-a[1]],w=[c[0]-b[0],c[1]-b[1]];
   if(Math.abs(v[0]*w[1]-v[1]*w[0])/(Math.hypot(...v)*Math.hypot(...w))<.42)return [b];
   return [lerp2(b,a,.23).map(Math.round),lerp2(b,c,.23).map(Math.round)];
  });
 });
}
function freeGeometry(id,routes){
 const points=[];
 for(let y=55;y<=584;y+=32)for(let x=48;x<=554;x+=32){
  const pt=[x,y],d=roadSpacing(pt,routes);if(d>=40)points.push({pt,d});
 }
 const blank=(pt,obs)=>obs.every(o=>obstacleSpacing(pt,o)>=21);
 const obstacleCandidates=points.filter(p=>p.d>=72&&p.d<136&&p.pt[0]>67&&p.pt[0]<533&&p.pt[1]>68&&p.pt[1]<574);
 const obstacles=[];
 for(const {pt:[x,y],d} of obstacleCandidates
   .sort((a,b)=>jitter(id,a.pt[0]*41+a.pt[1])-jitter(id,b.pt[0]*41+b.pt[1]))){
  if(!blank([x,y],obstacles)||obstacles.some(o=>Math.hypot(o.x-x,o.y-y)<106))continue;
  const rect=(id+obstacles.length)%3===0, i=obstacles.length, n=17+(id+i*3)%11;
  obstacles.push(rect?{shape:'rect',x:x-n,y:y-13,w:n*2,h:26+(id%9),label:id<41?'Уступ':'Каменная кладка'}:
   {shape:'circle',x,y,r:n,label:id%3===0?'Камни':'Непроходимая почва'});
  if(obstacles.length>=Math.min(5,1+Math.floor(id/24))||points.filter(p=>blank(p.pt,obstacles)).length<70)break;
 }
 const selected=[];
 const candidates=points.filter(p=>p.d<148&&blank(p.pt,obstacles))
  .sort((a,b)=>Math.abs(a.d-61)-Math.abs(b.d-61)+13*(jitter(id,a.pt[0]+a.pt[1]*23)-jitter(id,b.pt[0]+b.pt[1]*23)));
 for(const {pt:[x,y]} of candidates){
  if(selected.some(q=>Math.hypot(q.x-x,q.y-y)<43))continue;
  selected.push({id:'r'+selected.length,x,y});
  if(selected.length===26)break;
 }
 return {obstacles,pads:selected};
}
export const LAYOUTS_V2=Object.freeze(Object.fromEntries(sequence.flat().map((name,index)=>{
 const id=index+1,plan=ID[name],routes=routesFor(plan,id);
 const {obstacles,pads}=freeGeometry(id,routes);
 const f=(id-1)/99, seed=(id%10===0?1:.65), late=Math.max(0,(f-.64)/.36);
 return [id,{
  version:2, topology:name, title:plan[1],routes,obstacles,pads,
  spawnMix:routes.map((_,i)=>1+((id*3+i*7)%4===0?.26:0)),
  difficulty:{hp:.94+f*.08+late*.09*seed,speed:.93+f*.10+late*.035*seed,pace:1.09-f*.10-late*.04,extra:0,gold:id===100?70:0}
 }];
})));
