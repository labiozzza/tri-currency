/* Normis Outpost M1: data-only simulation, independent of the campaign. */
export const RADIUS=5;
export const DIRECTIONS=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export const TYPES={
  hall:{title:'Ратуша',cells:[[0,0],[1,0],[0,1]],cost:{},seconds:0,cap:0},
  depot:{title:'Склад',cells:[[0,0]],cost:{wood:10,metal:3},seconds:5,cap:45},
  sawmill:{title:'Лесопилка',cells:[[0,0],[1,0]],cost:{wood:20,metal:6},seconds:8,cap:0}
};
export const RESOURCE_KEYS=['wood','food','metal','ore'];
export const key=(q,r)=>q+','+r;
export const coords=(k)=>k.split(',').map(Number);
export const inBounds=(q,r)=>Number.isInteger(q)&&Number.isInteger(r)&&Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))<=RADIUS;
const hash=(q,r)=>Math.abs(Math.imul(q+123,73856093)^Math.imul(r+773,19349663));
const FORESTS=[[-4,-1],[-3,-2],[-4,0],[-3,-1],[-4,1],[-3,1],[-2,-2],[-2,-3],[-1,-4],[0,-4],[1,-4],[2,-4],[3,-4],[4,-4],[5,-4],[4,-3],[4,-2],[4,-1],[4,0],[3,1],[2,3],[1,4],[-1,5]];
const ROCKS=[[-5,2],[-5,3],[-4,3],[-3,4],[2,-5],[3,-5],[4,-5],[5,-5],[5,-3],[5,-2]];
const WATER=[[-5,5],[-4,5],[-3,5],[-2,5],[-5,4],[-4,4]];
const forestKeys=new Set(FORESTS.map(p=>key(...p))),rockKeys=new Set(ROCKS.map(p=>key(...p))),waterKeys=new Set(WATER.map(p=>key(...p)));
export const MAP=[];
for(let r=-RADIUS;r<=RADIUS;r++)for(let q=-RADIUS;q<=RADIUS;q++)if(inBounds(q,r)){
 const k=key(q,r),terrain=forestKeys.has(k)?'forest':rockKeys.has(k)?'stone':waterKeys.has(k)?'water':'grass';
 MAP.push({q,r,k,terrain,variant:hash(q,r)%10});
}
const tileByKey=new Map(MAP.map(t=>[t.k,t]));
export const tile=(q,r)=>tileByKey.get(key(q,r));
function rotate([q,r],n){for(let i=0;i<n;i++) [q,r]=[-r,q+r];return[q,r]}
export const footprint=(type,q,r,rotation=0)=>TYPES[type].cells.map(c=>rotate(c,rotation)).map(([a,b])=>[q+a,r+b]);
const cellsOf=b=>footprint(b.type,b.q,b.r,b.rotation);
export function occupied(s,q,r,extra=[]){return s.buildings.some(b=>cellsOf(b).some(c=>c[0]===q&&c[1]===r))||extra.some(c=>c[0]===q&&c[1]===r)}
export function passable(s,q,r,extra=[]){const t=tile(q,r);return !!t&&t.terrain==='grass'&&!occupied(s,q,r,extra)}
function neighbors(q,r){return DIRECTIONS.map(([a,b])=>[q+a,r+b])}
function equal(a,b){return a&&b&&a[0]===b[0]&&a[1]===b[1]}
export function pathTo(s,start,goals,extra=[]){
 const target=new Set(goals.map(c=>key(...c)));
 if(target.has(key(...start)))return [];
 const queue=[start],seen=new Map([[key(...start),null]]);let hit=null;
 for(let i=0;i<queue.length&&!hit;i++){
  for(const c of neighbors(...queue[i])){
   const k=key(...c);if(seen.has(k)||!passable(s,...c,extra))continue;
   seen.set(k,key(...queue[i]));queue.push(c);if(target.has(k)){hit=k;break}
  }
 }
 if(!hit)return null;
 const path=[];while(seen.get(hit)!==null){path.unshift(coords(hit));hit=seen.get(hit)}
 return path;
}
const adjacent=(s,cells,extra=[])=>{
 const m=new Map();
 for(const c of cells)for(const n of neighbors(...c))if(passable(s,...n,extra))m.set(key(...n),n);
 return [...m.values()];
};
export const storageCapacity=s=>75+s.buildings.filter(b=>b.type==='depot'&&b.finished).reduce((n,b)=>n+TYPES[b.type].cap,0);
export function newState(){
 return{version:1,resources:{wood:45,food:30,metal:18,ore:2},trees:Object.fromEntries(FORESTS.map(p=>[key(...p),4])),
  buildings:[{id:'hall-0',type:'hall',q:-1,r:0,rotation:0,finished:true,progress:1},{id:'depot-0',type:'depot',q:1,r:1,rotation:0,finished:true,progress:1}],
  worker:{q:-2,r:1,phase:'idle',path:[],step:0,elapsed:0,jobId:null,treeKey:null,cargo:0,dir:1},
  serial:1,deliveries:0,clock:0,events:['Поселение основано. Построй лесопилку.']};
}
const notice=(s,msg)=>{s.events.unshift(msg);s.events=s.events.slice(0,7)}
const workerPos=s=>[s.worker.q,s.worker.r];
export function validatePlacement(s,type,q,r,rotation){
 if(!['sawmill','depot'].includes(type)||!Number.isInteger(rotation)||rotation<0||rotation>5)return {ok:false,reason:'Неизвестная постройка'};
 const spec=TYPES[type],cells=footprint(type,q,r,rotation);
 if(cells.some(c=>!inBounds(...c)))return {ok:false,reason:'Граница поселения'};
 if(cells.some(c=>tile(...c).terrain!=='grass'))return {ok:false,reason:'Лес, камни или вода'};
 if(cells.some(c=>occupied(s,...c)))return {ok:false,reason:'Участок занят зданием'};
 if(cells.some(c=>equal(c,workerPos(s))||s.worker.path.some(p=>equal(c,p))))return {ok:false,reason:'Путь рабочего'};
 if(type==='sawmill'&&s.buildings.some(b=>b.type==='sawmill'))return {ok:false,reason:'Лесопилка уже есть'};
 if(Object.entries(spec.cost).some(([k,v])=>s.resources[k]<v))return {ok:false,reason:'Не хватает ресурсов'};
 const from=workerPos(s);
 if(pathTo(s,from,adjacent(s,cells,cells),cells)===null)return {ok:false,reason:'К стройке нужен проход'};
 for(const b of s.buildings)if(pathTo(s,from,adjacent(s,cellsOf(b),cells),cells)===null)return {ok:false,reason:'Не перекрывай проход к постройкам'};
 if(s.worker.treeKey&&pathTo(s,from,adjacent(s,[coords(s.worker.treeKey)],cells),cells)===null)return {ok:false,reason:'Не перекрывай проход к дереву'};
 if((type==='sawmill'||s.buildings.some(b=>b.type==='sawmill'))&&!FORESTS.some(c=>s.trees[key(...c)]>0&&pathTo(s,from,adjacent(s,[c],cells),cells)!==null))return {ok:false,reason:'Нет прохода к лесу'};
 return {ok:true,reason:'Можно строить',cells};
}
export function place(s,type,q,r,rotation){
 const v=validatePlacement(s,type,q,r,rotation);
 if(!v.ok)return v;
 const spec=TYPES[type];
 for(const [k,v] of Object.entries(spec.cost))s.resources[k]-=v;
 const b={id:'b'+s.serial++,type,q,r,rotation,finished:false,progress:0};s.buildings.push(b);
 notice(s,spec.title+' заложена. Рабочий отправится на стройку.');
 return{ok:true,id:b.id};
}
function assign(s,phase,goals){const w=s.worker,p=pathTo(s,workerPos(s),goals);if(p===null){w.phase='idle';w.path=[];w.step=0;return false}w.phase=phase;w.path=p;w.elapsed=0;w.step=0;return true}
function moveToBuilding(s,phase,b){return assign(s,phase,adjacent(s,cellsOf(b)))}
function chooseDepot(s){let best=null,min=Infinity;for(const b of s.buildings.filter(b=>b.type==='depot'&&b.finished)){const p=pathTo(s,workerPos(s),adjacent(s,cellsOf(b)));if(p!==null&&p.length<min){best=b;min=p.length}}return best}
function chooseTree(s){let best=null,min=Infinity;for(const c of FORESTS){if(s.trees[key(...c)]<=0)continue;const p=pathTo(s,workerPos(s),adjacent(s,[c]));if(p!==null&&p.length<min){best=c;min=p.length}}return best}
function settleIdle(s){const w=s.worker;w.phase='idle';w.path=[];w.elapsed=0;w.step=0;w.jobId=null;w.treeKey=null}
function dispatch(s){
 const w=s.worker;
 if(w.cargo>0){const depot=chooseDepot(s);if(depot)moveToBuilding(s,'toStock',depot);return}
 const build=s.buildings.find(b=>!b.finished);if(build){w.jobId=build.id;if(moveToBuilding(s,'toBuild',build))return;}
 const mill=s.buildings.find(b=>b.type==='sawmill'&&b.finished);if(!mill||s.resources.wood+5>storageCapacity(s))return;
 const tree=chooseTree(s);if(tree){w.treeKey=key(...tree);w.jobId=mill.id;assign(s,'toTree',adjacent(s,[tree]))}
}
const arrivals={toBuild:'build',toTree:'chop',toMill:'saw',toStock:'deposit'};
export const MOVEMENT_PHASES=new Set(Object.keys(arrivals));
export const STEP_SECONDS=.43;
const PHASE_SECONDS={chop:2.6,saw:2.2,deposit:.42};
export function advance(s,dt){
 dt=Math.max(0,Math.min(dt,.1));s.clock+=dt;
 const w=s.worker;
 if(w.phase==='idle'){dispatch(s);return}
 if(MOVEMENT_PHASES.has(w.phase)){
  if(!w.path.length){w.phase=arrivals[w.phase];w.elapsed=0;w.step=0;return}
  const next=w.path[0];w.dir=next[0]===w.q? (next[1]>w.r?-1:1):(next[0]>w.q?1:-1);
  w.step+=dt/STEP_SECONDS;if(w.step>=1){[w.q,w.r]=w.path.shift();w.step=0}return;
 }
 w.elapsed+=dt;
 if(w.phase==='build'){
  const b=s.buildings.find(b=>b.id===w.jobId&&!b.finished);
  if(!b){settleIdle(s);return}
  b.progress=Math.min(1,b.progress+dt/TYPES[b.type].seconds);
  if(b.progress>=1){b.finished=true;notice(s,TYPES[b.type].title+' готова!');settleIdle(s);}return;
 }
 if(w.phase==='chop'&&w.elapsed>=PHASE_SECONDS.chop){
  if(!w.treeKey||s.trees[w.treeKey]<=0){settleIdle(s);return}
  s.trees[w.treeKey]--;w.cargo=5;
  const mill=s.buildings.find(b=>b.type==='sawmill'&&b.finished);
  if(mill)moveToBuilding(s,'toMill',mill);else {const d=chooseDepot(s);if(d)moveToBuilding(s,'toStock',d);}
  return;
 }
 if(w.phase==='saw'&&w.elapsed>=PHASE_SECONDS.saw){
  const depot=chooseDepot(s);if(depot)moveToBuilding(s,'toStock',depot);else settleIdle(s);return;
 }
 if(w.phase==='deposit'&&w.elapsed>=PHASE_SECONDS.deposit){
  const accepted=Math.min(w.cargo,Math.max(0,storageCapacity(s)-s.resources.wood));s.resources.wood+=accepted;w.cargo-=accepted;
  if(accepted){s.deliveries++;notice(s,'Склад принял +'+accepted+' дерева.');}
  settleIdle(s);return;
 }
}
export const phaseLabel={idle:'Свободен',toBuild:'Идёт на стройку',build:'Строит',toTree:'Идёт к дереву',chop:'Рубит дерево',toMill:'Несёт брёвна в лесопилку',saw:'Обрабатывает древесину',toStock:'Несёт доски на склад',deposit:'Сдаёт древесину'};
export function loadState(raw){
 if(!raw)return null;
 try{
 const s=JSON.parse(raw);
 if(s.version!==1||!s.resources||!RESOURCE_KEYS.every(k=>Number.isInteger(s.resources[k])&&s.resources[k]>=0&&s.resources[k]<1000000)||!Array.isArray(s.buildings)||s.buildings.length>60)return null;
 const all=new Set(),ids=new Set();
 for(const b of s.buildings){if(!TYPES[b.type]||!Number.isInteger(b.rotation)||b.rotation<0||b.rotation>5||typeof b.id!=='string'||ids.has(b.id)||typeof b.finished!=='boolean'||!Number.isFinite(b.progress)||b.progress<0||b.progress>1)return null;ids.add(b.id);
  for(const c of cellsOf(b)){const k=key(...c);if(!inBounds(...c)||tile(...c).terrain!=='grass'||all.has(k))return null;all.add(k)}
 }
 if(s.buildings.filter(b=>b.type==='hall'&&b.finished).length!==1||!s.buildings.some(b=>b.type==='depot'&&b.finished))return null;
 const w=s.worker;if(!w||!passable(s,w.q,w.r)||!Object.hasOwn(phaseLabel,w.phase)||!Array.isArray(w.path)||w.path.length>MAP.length||w.path.some(c=>!Array.isArray(c)||c.length!==2||!passable(s,...c))||!Number.isFinite(w.step)||w.step<0||w.step>1||!Number.isFinite(w.elapsed)||!Number.isInteger(w.cargo)||w.cargo<0||w.cargo>5)return null;
 if(!s.trees||!FORESTS.every(c=>Number.isInteger(s.trees[key(...c)])&&s.trees[key(...c)]>=0&&s.trees[key(...c)]<=4))return null;
 if(!Number.isInteger(s.serial)||s.serial<1||!Number.isInteger(s.deliveries)||s.deliveries<0||!Number.isFinite(s.clock)||!Array.isArray(s.events))return null;
 return s;
 }catch{return null}
}
