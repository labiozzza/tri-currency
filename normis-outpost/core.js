import {newPvp,botCandidates,raidMatch,attackOffer,allocateRaid,tickRaidClock,applyRaidResult,commitFate,validPvp,validRaid} from './pvp.js';
export {botCandidates,attackOffer};
import {E,profile,ensureCombat,validCombat,slotStatus,canDeploy,newQuest,startActualBattle,commitBattle,validExpedition} from './expedition.js';
/* Normis Outpost M1: data-only simulation, independent of the campaign. */
export const RADIUS=7;
export const BASE_RADIUS=5,MAX_RADIUS=7,TRAINING_LIMIT=3;
export const hexDistance=(q,r)=>Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
export const territoryRadius=s=>s.radius??BASE_RADIUS;
export const inTerritory=(s,q,r)=>inBounds(q,r)&&hexDistance(q,r)<=territoryRadius(s);
export const DIRECTIONS=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export const TYPES={
  hall:{title:'Ратуша',cells:[[0,0],[1,0],[0,1]],cost:{},seconds:0,cap:0},
  depot:{title:'Склад',cells:[[0,0]],cost:{wood:10,metal:3},seconds:5,cap:45},
  farm:{title:'Ферма',cells:[[0,0],[1,0]],cost:{wood:12,metal:2},seconds:7,cap:0,resource:'food'},
  metalmine:{title:'Железная шахта',cells:[[0,0],[1,0]],cost:{wood:16,food:5},seconds:8,cap:0,resource:'metal'},
  oremine:{title:'Магическая шахта',cells:[[0,0],[1,0],[0,1]],cost:{wood:18,metal:6},seconds:10,cap:0,resource:'ore'},
  'light-school':{title:'Светлая школа',cells:[[0,0],[1,0]],cost:{wood:10,metal:2},seconds:8,school:'support',cap:0},
  'altar-sviat':{title:'Алтарь Святослава',cells:[[0,0],[1,0]],cost:{wood:7,metal:4,ore:1},seconds:8,hero:'sviat',cap:0},
  'altar-kisa':{title:'Алтарь Кисы',cells:[[0,0],[1,0]],cost:{wood:7,metal:2,ore:2},seconds:8,hero:'kisa',cap:0},
  'dark-school':{title:'Тёмная школа',cells:[[0,0],[1,0],[0,1]],cost:{wood:14,metal:4,ore:2},seconds:10,school:'arcane',cap:0},
  'rogue-school':{title:'Школа тени',cells:[[0,0],[1,0]],cost:{wood:12,metal:3},seconds:8,school:'assassin',cap:0},
  camp:{title:'Лагерь отдыха',cells:[[0,0],[1,0]],cost:{wood:10,metal:2},seconds:6,cap:0},
  ristalishche:{title:"Ристалище",cells:[[0,0],[1,0]],cost:{wood:14,metal:4},seconds:8,school:"melee",cap:0},
  archeryrange:{title:"Стрельбище",cells:[[0,0],[1,0]],cost:{wood:12,metal:3},seconds:8,school:"ranged",cap:0},
  sawmill:{resource:'wood',title:'Лесопилка',cells:[[0,0],[1,0]],cost:{wood:20,metal:6},seconds:8,cap:0}
};
export const HERO_RECRUIT={sviat:{food:8,metal:4,ore:1},kisa:{food:8,metal:2,ore:2}};
export const heroDef=w=>E.HERO_DEFS.find(d=>d.heroId===w?.heroId&&w?.id==='hero-'+d.heroId);
export function personName(w){return heroDef(w)?.name||w.capturedName||(w.id==='healer'?'Лад':w.id.startsWith('resident-')?'Житель '+w.id.slice(9):'#'+w.id.slice(1))}
export const RESOURCE_KEYS=['wood','food','metal','ore'];
export const key=(q,r)=>q+','+r;
export const coords=(k)=>k.split(',').map(Number);
export const inBounds=(q,r)=>Number.isInteger(q)&&Number.isInteger(r)&&Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))<=RADIUS;
const hash=(q,r)=>Math.abs(Math.imul(q+123,73856093)^Math.imul(r+773,19349663));
const FORESTS=[[-4,-1],[-3,-2],[-4,0],[-3,-1],[-4,1],[-3,1],[-2,-2],[-2,-3],[-1,-4],[0,-4],[1,-4],[2,-4],[3,-4],[4,-4],[5,-4],[4,-3],[4,-2],[4,-1],[4,0],[3,1],[2,3],[1,4],[-1,5]];
const ROCKS=[[-5,2],[-5,3],[-4,3],[-3,4],[2,-5],[3,-5],[4,-5],[5,-5],[5,-3],[5,-2]];
const WATER=[[-5,5],[-4,5],[-3,5],[-2,5],[-5,4],[-4,4]];
const METALS=[[-5,2],[-5,3]], ORES=[[-4,3],[-3,4],[5,-2]];
export const RESOURCE_NODES={wood:FORESTS,metal:METALS,ore:ORES};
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
export function clearedTerrain(s,q,r){const t=tile(q,r);return inTerritory(s,q,r)&&!!t&&(t.terrain==='grass'||t.terrain==='forest'&&s.trees?.[t.k]===0)}
export function passable(s,q,r,extra=[]){const t=tile(q,r);return clearedTerrain(s,q,r)&&!occupied(s,q,r,extra)}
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
export const STORAGE={wood:75,food:45,metal:35,ore:12};
export const RESOURCE_NAMES={wood:'дерево',food:'еда',metal:'металл',ore:'магическая руда'};
export const AMOUNTS={wood:5,food:4,metal:3,ore:2};
export const JOB_TYPES={wood:'sawmill',food:'farm',metal:'metalmine',ore:'oremine'};
export const storageCapacity=(s,k='wood')=>STORAGE[k]+s.buildings.filter(b=>b.type==='depot'&&b.finished).reduce((n,b)=>n+(k==='wood'?45:k==='food'?30:k==='metal'?25:10),0);
export const capacities=s=>Object.fromEntries(RESOURCE_KEYS.map(k=>[k,storageCapacity(s,k)]));
export const SKILL_NAMES={melee:'Ближний бой',ranged:'Дальний бой',arcane:'Тёмная магия',defense:'Защита',assassin:'Воровские приёмы',support:'Светлая магия'};
export const SCHOOL_SKILLS=Object.fromEntries(E.TREES.filter(t=>['melee','ranged','support','assassin','arcane','defense'].includes(t.id)).map(t=>[t.id,t.skills.map(x=>x[0])]));
export const LIGHT_SPELLS=Object.fromEntries(Object.entries(E.GUILD_SPELLS).filter(([,v])=>v.affinity==='light'));
export const DARK_SPELLS=Object.fromEntries(Object.entries(E.GUILD_SPELLS).filter(([,v])=>v.affinity==='dark'));
export const GUILD_SPELLS={...LIGHT_SPELLS,...DARK_SPELLS};
export const TRAINING_DURATIONS=[0,300000,3600000,18000000,86400000,259200000,604800000];
export const SCHOOL_BY_TYPE={ristalishche:'melee',archeryrange:'ranged','light-school':'support','rogue-school':'assassin','dark-school':'arcane'};
export const emptySkills=()=>Object.fromEntries(Object.keys(SKILL_NAMES).map(k=>[k,0]));
export const totalLevel=w=>Object.values(w.skills||{}).reduce((a,b)=>a+b,0);
export function classFor(w){return {name:E.classTitle(w),family:E.family(w),level:totalLevel(w),alignment:E.alignment(w)}}
export function trainingCost(school,level){
 if(school==='support'||school==='arcane')return{wood:[0,2,4,6,9,12,16][level],food:[0,4,8,14,20,32,46][level],ore:[0,1,1,2,3,4,6][level]};
 if(school==='defense')return{wood:[0,3,5,8,12,16,22][level],food:[0,5,9,15,22,35,50][level],metal:[0,2,3,5,8,12,18][level]};
 if(school==='assassin')return{wood:[0,4,6,9,12,16,22][level],food:[0,5,9,15,22,35,50][level],metal:[0,1,2,4,6,10,14][level]};
 return {wood:(school==='melee'?[0,3,5,8,12,16,22]:[0,5,7,10,14,18,24])[level],food:[0,5,9,15,22,35,50][level],metal:(school==='melee'?[0,2,3,5,8,12,18]:[0,1,3,4,6,10,14])[level]};
}
const spellCost=id=>{const l=GUILD_SPELLS[id].level;return {wood:l,food:l+2,ore:Math.ceil(l/2)}};
export function schoolUnlocked(s,type){return type==='light-school'?s.quest.healerRescued:type==='rogue-school'?s.quest.banditsDefeated:type==='dark-school'?s.quest.necroDefeated:true}
const worker=(id,q,r,assignment='auto')=>ensureCombat({skills:emptySkills(),guildSpells:[],training:null,rest:null,id,q,r,phase:'idle',path:[],step:0,elapsed:0,jobId:null,treeKey:null,nodeKey:null,cargo:0,cargoType:null,dir:1,assignment});
const newNodes=()=>Object.fromEntries(['metal','ore'].map(k=>[k,Object.fromEntries(RESOURCE_NODES[k].map(c=>[key(...c),k==='metal'?12:8]))]));
export const RESIDENT_COST={wood:8,food:12};
export const RESIDENT_LIMIT=12;
export function residentOffer(s){const hall=s.buildings.find(b=>b.type==='hall'&&b.finished),count=s.workers.filter(w=>!heroDef(w)&&!w.capturedFrom&&w.id!=='healer').length;
 if(count>=RESIDENT_LIMIT)return{ok:false,reason:'Достигнут предел жителей: '+RESIDENT_LIMIT,count};
 if(Object.entries(RESIDENT_COST).some(([k,v])=>s.resources[k]<v))return{ok:false,reason:'Не хватает 8 дерева и 12 еды',count};
 const at=hall&&adjacent(s,cellsOf(hall)).find(p=>!s.workers.some(w=>equal(p,pos(w))||equal(p,w.guardAt)||w.path.some(q=>equal(p,q))));
 if(!at)return{ok:false,reason:'Освободите место у ратуши',count};return{ok:true,reason:'Пригласить жителя за 8 дерева и 12 еды',at,count};}
export function recruitResident(s){const o=residentOffer(s);if(!o.ok)return o;let n=1;while(s.workers.some(w=>w.id==='resident-'+n))n++;const w=worker('resident-'+n,...o.at,'idle');for(const [k,v] of Object.entries(RESIDENT_COST))s.resources[k]-=v;s.workers.push(w);notice(s,'В поселение пришёл новый житель.');return{ok:true,id:w.id};}
export function newState(){
 return{version:8,radius:BASE_RADIUS,clearedStumps:[],pvp:newPvp(),quest:newQuest(),undeadReserve:[],undeadSerial:0,expedition:null,wallMs:0,resources:{wood:45,food:30,metal:18,ore:2},trees:Object.fromEntries(FORESTS.map(p=>[key(...p),4])),nodes:newNodes(),
  buildings:[{id:'hall-0',type:'hall',q:-1,r:0,rotation:0,finished:true,progress:1},{id:'depot-0',type:'depot',q:1,r:1,rotation:0,finished:true,progress:1}],
  workers:[worker('w1',-2,1),worker('w2',0,-1,'food'),worker('w3',2,0,'metal'),worker('w4',1,-1,'ore')],
  serial:1,deliveries:0,delivered:{wood:0,food:0,metal:0,ore:0},clock:0,events:['Поселение основано. Постройте лесопилку и назначьте работников.']};
}
const notice=(s,msg)=>{s.events.unshift(msg);s.events=s.events.slice(0,10)};
const pos=w=>[w.q,w.r];
const isResource=k=>RESOURCE_KEYS.includes(k);
const amountAt=(s,r,c)=>r==='wood'?s.trees[key(...c)]:s.nodes[r]?.[key(...c)];
function candidates(s,r){return RESOURCE_NODES[r]?.filter(c=>amountAt(s,r,c)>0)||[];}
// Shared projected artwork geometry: exact zoom-independent dimensions of each footprint.
const ART_ASPECT={hall:.83,depot:.91,farm:.84,sawmill:.97,metalmine:.85,oremine:.89,camp:.71,ristalishche:1.06,archeryrange:1.07,'light-school':1.15,'rogue-school':.92,'dark-school':1.03,'altar-sviat':1.17,'altar-kisa':1.22};
export function buildingProjection(b){const cells=footprint(b.type,b.q,b.r,b.rotation),points=cells.map(([q,r])=>[81*q,54*Math.sqrt(3)*.54*(r+q/2)]),xs=points.map(p=>p[0]),x=xs.reduce((a,b)=>a+b,0)/xs.length,y=points.reduce((a,b)=>a+b[1],0)/points.length,w=Math.min(b.type==='hall'?150:cells.length===1?78:132,(Math.max(...xs)-Math.min(...xs)+54*1.45)*.94);return{x,y,w,h:w*(ART_ASPECT[b.type]||1)};}
export function visualClearance(a,b){const x=buildingProjection(a),y=buildingProjection(b);if(a===b||a.id&&a.id===b.id)return 1;const hd=Math.abs(x.x-y.x)/((x.w+y.w)/2+4),vd=Math.abs(x.y-y.y)/((x.y>y.y?x.h:y.h)+4);return Math.min(1,Math.max(hd,vd));}
export function buildingArtScale(b,others){return Math.min(1,...others.filter(o=>o!==b&&o.id!==b.id).map(o=>visualClearance(b,o)));}
export function isStump(s,q,r){const k=key(q,r);return inTerritory(s,q,r)&&forestKeys.has(k)&&s.trees[k]===0&&!(s.clearedStumps||[]).includes(k)}
export function clearStump(s,q,r){if(!isStump(s,q,r))return false;(s.clearedStumps??=[]).push(key(q,r));notice(s,'Пень убран. Участок свободен.');return true}
export function expandOffer(s){const radius=territoryRadius(s);if(radius>=MAX_RADIUS)return{ok:false,reason:'Лагерь полностью расширен'};const cost=radius===5?{wood:20,food:12,metal:5}:{wood:35,food:20,metal:10,ore:2};if(Object.entries(cost).some(([k,v])=>s.resources[k]<v))return{ok:false,cost,reason:'Не хватает ресурсов'};return{ok:true,cost,reason:'Расширить лагерь на один пояс'}}
export function expandTerritory(s){const o=expandOffer(s);if(!o.ok)return false;for(const [k,v] of Object.entries(o.cost))s.resources[k]-=v;s.radius=territoryRadius(s)+1;notice(s,'Граница лагеря расширена до пояса '+s.radius+'.');return true}
export function validatePlacement(s,type,q,r,rotation){
 if(!['sawmill','depot','farm','metalmine','oremine','ristalishche','archeryrange','camp','light-school','rogue-school','dark-school','altar-sviat','altar-kisa'].includes(type)||!Number.isInteger(rotation)||rotation<0||rotation>5)return {ok:false,reason:'Неизвестная постройка'};
 if(!schoolUnlocked(s,type))return {ok:false,reason:'Сначала пройди нужный квест'};
 const spec=TYPES[type],cells=footprint(type,q,r,rotation);
 if(cells.some(c=>!inTerritory(s,...c)))return {ok:false,reason:'За границей лагеря. Расширьте территорию через ратушу.'};
 if(cells.some(c=>!clearedTerrain(s,...c))){const t=cells.map(c=>tile(...c)).find(t=>!clearedTerrain(s,t.q,t.r));return {ok:false,reason:t.terrain==='forest'?'Сначала вырубите дерево':'Нельзя строить: '+(t.terrain==='water'?'вода':'скалы')};}
 if(cells.some(c=>occupied(s,...c)))return {ok:false,reason:'Участок занят зданием'};
 if(s.buildings.some(b=>visualClearance({type,q,r,rotation},b)<.75))return {ok:false,reason:'Оставьте проход между зданиями'};
 if(cells.some(c=>s.workers.some(w=>equal(c,pos(w))||w.path.some(p=>equal(c,p)))))return {ok:false,reason:'Путь рабочего'};
 if(type!=='depot'&&s.buildings.some(b=>b.type===type))return {ok:false,reason:'Здание уже есть'};
 if(Object.entries(spec.cost).some(([k,v])=>s.resources[k]<v))return {ok:false,reason:'Не хватает ресурсов'};
 const reachable=(cellsTarget)=>s.workers.every(w=>pathTo(s,pos(w),adjacent(s,cellsTarget,cells),cells)!==null);
 if(!reachable(cells))return {ok:false,reason:'К зданию нужен проход'};
 for(const b of s.buildings)if(!reachable(cellsOf(b)))return {ok:false,reason:'Не перекрывай проход к постройкам'};
 for(const w of s.workers)if(w.nodeKey&&!reachable([coords(w.nodeKey)]))return {ok:false,reason:'Не перекрывай проход к месторождению'};
 for(const r of ['wood','metal','ore'])if((spec.resource===r||s.buildings.some(b=>TYPES[b.type].resource===r))&&candidates(s,r).length&&!candidates(s,r).some(c=>reachable([c])))return {ok:false,reason:'Нет прохода к ресурсу'};
 return {ok:true,reason:'Можно строить',cells};
}
export function place(s,type,q,r,rotation){
 const v=validatePlacement(s,type,q,r,rotation);if(!v.ok)return v;
 const spec=TYPES[type];for(const [k,v] of Object.entries(spec.cost))s.resources[k]-=v;
 for(const c of v.cells)if(tile(...c)?.terrain==='forest'&&s.trees[key(...c)]===0)clearStump(s,...c);
 const b={id:'b'+s.serial++,type,q,r,rotation,finished:false,progress:0};s.buildings.push(b);
 notice(s,spec.title+' заложена. Рабочий отправится на стройку.');return {ok:true,id:b.id};
}
function settle(w){w.phase='idle';w.path=[];w.elapsed=0;w.step=0;w.jobId=null;w.nodeKey=null;w.treeKey=null;}
function move(s,w,phase,goals){const p=pathTo(s,pos(w),goals);if(p===null){settle(w);return false}w.phase=phase;w.path=p;w.elapsed=0;w.step=0;return true}
function go(s,w,phase,b){return move(s,w,phase,adjacent(s,cellsOf(b)))}
function nearest(s,w,list,goals){let best=null,min=Infinity;for(const item of list){const p=pathTo(s,pos(w),goals(item));if(p!==null&&p.length<min){best=item;min=p.length}}return best}
const depot=(s,w)=>nearest(s,w,s.buildings.filter(b=>b.type==='depot'&&b.finished),b=>adjacent(s,cellsOf(b)));
const activeJob=(s,b,w)=>s.workers.some(o=>o.id!==w.id&&o.jobId===b.id&&['toBuild','build'].includes(o.phase));
const occupiedNode=(s,w,k)=>s.workers.some(o=>o.id!==w.id&&o.nodeKey===k&&['toNode','gather','toTree','chop'].includes(o.phase));
export function setAssignment(s,id,a){
 if(!['auto','build','idle',...RESOURCE_KEYS].includes(a))return false;
 const w=s.workers.find(w=>w.id===id);if(!w||heroDef(w)||w.guard||w.id==='healer'||w.training||w.rest||w.combat.hp<=0||['toExpedition','expeditionWait','deployed','toReturn'].includes(w.phase))return false;
 w.assignment=a;if(a==='wood')w.tool='axe';else if(a==='metal'||a==='ore')w.tool='pickaxe';else if(a==='food')w.tool='sickle';else if(a==='build')w.tool='hammer';
 // Do not discard cargo; pending assignment takes effect after delivery.
 if(!w.cargo)settle(w);
 notice(s,'Рабочий #'+id.slice(1)+' — '+({auto:'авто',build:'строительство',idle:'без работы',...RESOURCE_NAMES}[a])+'.');return true;
}
const isHerbalist=w=>E.vectorKey(w)==='000011';
function herbalismRoute(s,w,b,school){return !!w&&!!b&&s.quest.healerRescued&&s.quest.banditsDefeated&&w.id!=='healer'&&!w.guildSpells?.length&&((school==='assassin'&&b.type==='rogue-school'&&E.vectorKey(w)==='000001')||(school==='support'&&b.type==='light-school'&&E.vectorKey(w)==='000010'))}
export function trainingOffer(s,id,bid,spellId=null){
 const w=s.workers.find(w=>w.id===id),b=s.buildings.find(b=>b.id===bid),defense=spellId==='defense'&&b?.type==='ristalishche',herbalism=spellId==='herbalism',school=defense?'defense':b&&SCHOOL_BY_TYPE[b.type];
 if(defense||herbalism)spellId=null;
 if(!w||!b||!school||!b.finished||!schoolUnlocked(s,b.type))return {ok:false,reason:'Школа ещё не построена или закрыта'};
 const level=totalLevel(w)+1,rank=(w.skills[school]||0)+1;
 if(heroDef(w))return {ok:false,reason:'Герой имеет собственный путь и навыки'};if(w.guard)return {ok:false,reason:'Боец назначен в охрану'};if(w.id==='healer'&&school!=='support')return {ok:false,reason:'Целитель — наставник света'};if(w.training)return {ok:false,reason:'Уже учится'};if(w.rest||w.combat.hp<=0||['toExpedition','expeditionWait','deployed','toReturn'].includes(w.phase))return {ok:false,reason:'Сейчас недоступен'};
 let offer;
 if(herbalism){
  if(!herbalismRoute(s,w,b,school))return{ok:false,reason:'Серый путь доступен только ученику I ранга Света или Тени без гильдейских заклинаний, после спасения целителя и победы над шайкой'};
  offer={kind:'skill',school,rank:1,level:2,herbalism:true,cost:trainingCost('support',2),duration:TRAINING_DURATIONS[2],skill:'Травничество · серый путь',nextClass:'Травник'};
 }else if(isHerbalist(w))return{ok:false,reason:'Травник — завершённый нейтральный путь. Гильдейские заклинания ему недоступны.'};
 else if(spellId){
  const spec=GUILD_SPELLS[spellId];if(!spec||spec.school!==school)return{ok:false,reason:'Эта школа не учит такому заклинанию'};
  const eligible=E.guildEligibility({...w,dead:false},spellId);if(!eligible.ok)return eligible;if(E.guildLearned(w,spellId))return{ok:false,reason:'Заклинание уже известно'};
  offer={kind:'spell',school,spellId,cost:spellCost(spellId),duration:TRAINING_DURATIONS[spec.level],skill:spec.name,nextClass:classFor(w).name,circle:spec.level};
 }else{
  if(rank>3||level>6)return {ok:false,reason:'Достигнут предел школы или уровня'};
  if(school==='support'&&(w.skills.assassin||w.skills.arcane))return {ok:false,reason:'Свет несовместим с Тенью и тёмной школой'};
  if(school==='arcane'&&w.skills.support)return {ok:false,reason:'Служитель Света не изучает тёмную магию'};
   if(school==='assassin'&&w.skills.support)return {ok:false,reason:'Служитель Света не изучает Путь тени'};
  const cost=trainingCost(school,level),duration=TRAINING_DURATIONS[level],skill=SCHOOL_SKILLS[school][rank-1],next=classFor({...w,skills:{...w.skills,[school]:rank}});
  offer={kind:'skill',school,rank,level,cost,duration,skill,nextClass:next.name};
 }
 if(s.workers.filter(o=>o.training).length>=TRAINING_LIMIT)return {...offer,ok:false,reason:'Все 3 места обучения заняты'};
 if(w.cargo)return {...offer,ok:false,reason:'Сначала доставит груз'};
 if(Object.entries(offer.cost).some(([k,v])=>s.resources[k]<v))return {...offer,ok:false,reason:'Не хватает ресурсов'};
 if(pathTo(s,pos(w),adjacent(s,cellsOf(b)))===null)return {...offer,ok:false,reason:'Нет пути до школы'};
 return {...offer,ok:true,reason:'Готов к обучению'};
}
export function startTraining(s,id,bid,spellId=null){
 const o=trainingOffer(s,id,bid,spellId);if(!o.ok)return o;
 const w=s.workers.find(w=>w.id===id),b=s.buildings.find(b=>b.id===bid);
 if(!go(s,w,'toTraining',b))return {ok:false,reason:'Нет пути'};
 for(const [k,v] of Object.entries(o.cost))s.resources[k]-=v;
 w.jobId=bid;w.nodeKey=null;w.treeKey=null;
 w.training={kind:o.kind,school:o.school,...(o.kind==='spell'?{spellId:o.spellId,circle:o.circle}:{rank:o.rank,level:o.level,...(o.herbalism?{herbalism:true}:{})}),buildingId:bid,cost:o.cost,duration:o.duration,startMs:null,finishMs:null};
 notice(s,'Рабочий #'+id.slice(1)+' записан: '+o.skill+'.');return {ok:true};
}
export function cancelTraining(s,id){const w=s.workers.find(w=>w.id===id);if(!w?.training)return false;w.training=null;settle(w);notice(s,'Обучение #'+id.slice(1)+' отменено. Ресурсы не возвращаются.');return true}
export function effectiveWall(s,now=Date.now()){const n=Number.isFinite(now)?Math.floor(now):Date.now();s.wallMs=Math.max(s.wallMs||0,n);return s.wallMs}
function finishTraining(s,w,now){const t=w.training;if(!t||t.startMs===null||now<t.finishMs)return false;
 w.training=null;if(t.kind==='spell'){if(E.learnGuildSpell(w,t.spellId))notice(s,'Изучено: '+GUILD_SPELLS[t.spellId].name);settle(w);return true}w.skills[t.school]=t.rank;ensureCombat(w);settle(w);notice(s,'#'+w.id.slice(1)+' обучен: '+classFor(w).name+' · уровень '+totalLevel(w)+'.');return true;
}
export function reconcileTraining(s,now=Date.now()){const wall=effectiveWall(s,now);for(const w of s.workers)finishTraining(s,w,wall);return s}
export const REST_RULES={short:{food:4,seconds:4,fraction:.35},long:{food:7,seconds:8,fraction:1}};
const unavailable=w=>w.guard||w.training||w.rest||['toExpedition','expeditionWait','deployed','toReturn'].includes(w.phase);
export function restOffer(s,id,bid,kind){
 const w=s.workers.find(w=>w.id===id),b=s.buildings.find(b=>b.id===bid),rule=REST_RULES[kind];
 if(!w||!b?.finished||b.type!=='camp'||!rule)return {ok:false,reason:'Нужен готовый лагерь'};
 if(unavailable(w)||w.cargo)return {ok:false,reason:'Сейчас занят'};
 if(w.combat.hp===0&&kind==='short')return {ok:false,reason:'Без сознания — нужен долгий отдых'};
 if(w.combat.hp===w.combat.maxHp&&!w.combat.spellSpent.some(n=>n>0))return {ok:false,reason:'Уже полностью восстановлен'};
 if(s.resources.food<rule.food)return {ok:false,reason:'Не хватает еды',...rule};
 const heal=kind==='long'?w.combat.maxHp-w.combat.hp:Math.min(w.combat.maxHp-w.combat.hp,Math.ceil(w.combat.maxHp*rule.fraction));
 const slots=kind==='long'?w.combat.spellSpent.reduce((a,b)=>a+b,0):Number(w.combat.spellSpent.some(n=>n>0));
 return {ok:true,reason:'Готов к отдыху',heal,slots,...rule};
}
export function startRest(s,id,bid,kind){const o=restOffer(s,id,bid,kind);if(!o.ok)return o;const w=s.workers.find(w=>w.id===id),b=s.buildings.find(b=>b.id===bid);
 if(!go(s,w,'toRest',b))return {ok:false,reason:'Нет прохода'};
 s.resources.food-=o.food;w.jobId=bid;w.rest={kind,buildingId:bid,paid:o.food,seconds:o.seconds};notice(s,'Отдых '+(w.id==='healer'?'целителя':'#'+w.id.slice(1))+' оплачен.');return {ok:true}}
function finishRest(s,w){const t=w.rest,rule=REST_RULES[t.kind];w.combat.hp=t.kind==='long'?w.combat.maxHp:Math.min(w.combat.maxHp,w.combat.hp+Math.ceil(w.combat.maxHp*rule.fraction));if(t.kind==='long')w.combat.spellSpent=[0,0,0,0,0];else{const i=w.combat.spellSpent.findIndex(n=>n>0);if(i>=0)w.combat.spellSpent[i]--}w.rest=null;settle(w);notice(s,'Отдых завершён: '+(w.id==='healer'?'целитель':'#'+w.id.slice(1))+' · '+w.combat.hp+'/'+w.combat.maxHp+' HP.')}
export function recruitOffer(s,bid){const b=s.buildings.find(b=>b.id===bid),hero=b&&TYPES[b.type]?.hero,d=E.HERO_DEFS.find(d=>d.heroId===hero);if(!d||!b.finished)return{ok:false,reason:'Нужен готовый алтарь'};const cost=HERO_RECRUIT[hero];if(s.workers.some(w=>w.heroId===hero))return{ok:false,reason:'Герой уже призван',cost,def:d};if(Object.entries(cost).some(([k,v])=>s.resources[k]<v))return{ok:false,reason:'Не хватает ресурсов',cost,def:d};const at=adjacent(s,cellsOf(b)).find(p=>!s.workers.some(w=>equal(p,pos(w))||equal(p,w.guardAt)||w.path.some(q=>equal(p,q))));if(!at)return{ok:false,reason:'Нет выхода от алтаря',cost,def:d};return{ok:true,reason:'Готов к призыву',cost,def:d,at}}
export function recruitHero(s,bid){const o=recruitOffer(s,bid);if(!o.ok)return o;for(const [k,v] of Object.entries(o.cost))s.resources[k]-=v;const w=worker('hero-'+o.def.heroId,...o.at,'idle');Object.assign(w,{heroId:o.def.heroId,immortal:true,skills:E.vectorSkills(o.def.key),combat:null});ensureCombat(w);s.workers.push(w);notice(s,o.def.name+' призван с алтаря.');return{ok:true,id:w.id};}
export function guardRoster(s){return s.workers.filter(w=>w.guard).map(w=>({id:w.id,name:personName(w),role:w.skills.support?'Поддержка':w.skills.ranged?'Дальний бой':w.skills.arcane?'Магический контроль':'Перехват',hp:w.combat.hp,maxHp:w.combat.maxHp,ready:w.phase==='guarding'}))}
export function defensePreparation(s){const ready=s.workers.filter(w=>w.guard&&w.phase==='guarding'&&w.combat.hp>0);const ordered=ready.sort((a,b)=>Number(b.skills.melee>0)-Number(a.skills.melee>0)||Number(a.skills.support>0)-Number(b.skills.support>0)||a.id.localeCompare(b.id));return{controller:'ai',role:'settlement-defense',units:ordered.map(w=>({...profile(w),hp:w.combat.hp,maxHp:w.combat.maxHp,post:[...w.guardAt]})),positions:ordered.map((_,i)=>[{q:7,r:5},{q:7,r:6},{q:8,r:5},{q:8,r:6},{q:9,r:5}][i])}}
export function guardOffer(s,id){const w=s.workers.find(w=>w.id===id);if(!w)return{ok:false,reason:'Нет такого бойца'};if(w.guard)return w.phase==='guardBattle'?{ok:false,reason:'Идёт оборона'}:{ok:true,reason:'Снять с охраны'};if(!canDeploy(w))return{ok:false,reason:'Нужен свободный здоровый обученный боец'};if(guardRoster(s).length>=5)return{ok:false,reason:'До пяти защитников'};const hall=s.buildings.find(b=>b.type==='hall'),taken=s.workers.filter(w=>w.guard).map(w=>w.guardAt).filter(Boolean),goals=adjacent(s,cellsOf(hall)).filter(p=>!taken.some(t=>equal(t,p)));const goal=goals.find(p=>!s.workers.some(o=>o.id!==id&&equal(p,pos(o)))&&pathTo(s,pos(w),[p])!==null);if(!goal)return{ok:false,reason:'Нет свободного поста'};return{ok:true,reason:'Назначить в охрану',goal}}
export function setGuard(s,id,on){const w=s.workers.find(w=>w.id===id);if(!w)return false;if(!on){if(!w.guard||w.phase==='guardBattle')return false;w.guard=false;delete w.guardAt;settle(w);notice(s,personName(w)+' снят с охраны.');return true}if(w.guard)return false;const o=guardOffer(s,id);if(!o.ok||!move(s,w,'toGuard',[o.goal]))return false;w.guard=true;w.guardAt=o.goal;w.jobId=null;w.nodeKey=null;w.treeKey=null;notice(s,personName(w)+' идёт на пост.');return true}
export function launchRaid(s,ids,botId){const o=attackOffer(s,botId);if(!o.ok)return o;const res=launchExpedition(s,ids,'raid',o.bot);return res}
export function chooseFate(s,choice){return commitFate(s,choice,f=>{if(s.workers.filter(w=>w.capturedFrom).length>=8)return false;const hall=s.buildings.find(b=>b.type==='hall'),at=MAP.filter(t=>passable(s,t.q,t.r)).sort((a,b)=>Math.hypot(a.q-hall.q,a.r-hall.r)-Math.hypot(b.q-hall.q,b.r-hall.r)).map(t=>[t.q,t.r]).find(p=>!s.workers.some(w=>equal(p,pos(w))||equal(p,w.guardAt)||w.path.some(q=>equal(p,q))));if(!at)return false;const w=worker('captive-'+f.eventId.slice(5),...at,'idle');w.capturedFrom=f.eventId;w.capturedName='Пленный '+f.worker;s.workers.push(w);notice(s,w.capturedName+' прибыл в поселение.');return true})}
export function incomingDefense(s){const p=s.pvp,raid=p?.incoming;if(!raid||s.expedition||s.wallMs<raid.dueMs)return false;const prepared=defensePreparation(s);const ready=prepared.units.map(u=>s.workers.find(w=>w.id===u.id));if(!ready.length){applyRaidResult(s,raid,'defeat',storageCapacity,0);notice(s,'Набег бота: защитников на постах нет. Потеряны ресурсы и рейтинг.');return true;}s.expedition={kind:'defense',control:'player',status:'departing',selected:ready.map(w=>w.id),raid:structuredClone(raid),battle:null,events:[],seq:0};if(!startActualBattle(s)){s.expedition=null;raid.dueMs=s.wallMs+30000;notice(s,'Ошибка запуска обороны. Ресурсы и рейтинг не изменены.');return false}notice(s,'Бот атаковал поселение. Можно вести оборону самому или передать ИИ.');return true}
const exitCells=s=>MAP.filter(t=>t.terrain==='grass'&&hexDistance(t.q,t.r)===territoryRadius(s)&&passable(s,t.q,t.r)).map(t=>[t.q,t.r]);
export function dialogueChoice(s,choice){if(choice==='ask-bandits'&&s.quest.healerRescued){s.quest.banditDisclosed=true;notice(s,'Лад указал путь к лагерю разбойников.');return true}if(choice==='ask-necromancer'&&s.quest.banditsDefeated){s.quest.necroDisclosed=true;notice(s,'Пленник рассказал о некроманте. Тёмная школа пока закрыта.');return true}return false}
export function launchExpedition(s,ids,kind=null,bot=null){
 kind=kind||(s.quest.healerRescued?'patrol':'rescue');if(kind==='raid'&&(!bot||!attackOffer(s,bot.id).ok))return{ok:false,reason:'Недоступный соперник'};if(!['rescue','patrol','bandits','necromancer','raid'].includes(kind)||(kind==='rescue'&&s.quest.healerRescued)||(kind==='patrol'&&!s.quest.healerRescued)||(kind==='bandits'&&(!s.quest.banditDisclosed||s.quest.banditsDefeated))||(kind==='necromancer'&&(!s.quest.necroDisclosed||s.quest.necroDefeated)))return{ok:false,reason:'Поход пока закрыт'};
 if(s.expedition||!Array.isArray(ids)||ids.length<1||ids.length>3||new Set(ids).size!==ids.length)return {ok:false,reason:'Выбери 1–3 свободных жителей'};
 const selected=ids.map(id=>s.workers.find(w=>w.id===id));if(selected.some(w=>!canDeploy(w)))return {ok:false,reason:'Все бойцы должны быть обучены, свободны и иметь HP'};
 const goals=exitCells(s),paths=selected.map(w=>pathTo(s,pos(w),goals));if(paths.some(p=>p===null))return {ok:false,reason:'Нет выхода из поселения'};
 s.expedition={kind,status:'departing',selected:[...ids],...(kind==='raid'?{raid:allocateRaid(s,raidMatch(s,bot.id),'raid')}:{ }),battle:null,events:[],seq:0};s.quest.attempts++;
 selected.forEach((w,i)=>{settle(w);w.phase='toExpedition';w.path=paths[i];});notice(s,'Отряд отправился в лес.');return {ok:true};
}
export function returnFromBattle(s){
 const result=commitBattle(s);if(!result)return null;const ids=s.expedition.selected,e=s.expedition;if(['raid','defense'].includes(e.kind)){const report=applyRaidResult(s,e.raid,result.result,storageCapacity,e.seq);if(report)result.raidReport=report;if(e.kind==='defense'){for(const id of ids){const w=s.workers.find(w=>w.id===id);if(w.combat.hp>0){w.phase='guarding';w.path=[];w.elapsed=0;w.step=0}else{w.guard=false;delete w.guardAt;settle(w)}}s.expedition=null;notice(s,'Оборона завершена: '+result.result+'. Раны и ячейки сохранены.');return result}}
 const hall=s.buildings.find(b=>b.type==='hall');
 if(result.healerRescued&&!s.workers.some(w=>w.id==='healer')){const p=adjacent(s,cellsOf(hall)).find(p=>!s.workers.some(w=>equal(p,pos(w))))||adjacent(s,cellsOf(hall))[0];const w=worker('healer',...p,'idle');w.skills.support=1;w.combat=null;ensureCombat(w);w.combat.hp=Math.max(1,Math.min(w.combat.maxHp,result.healerHP));w.combat.spellSpent=result.healerSlots||[0,0,0,0,0];s.workers.push(w);notice(s,'Целитель спасён. Светлая школа доступна для строительства.');}
 const assigned=s.workers.filter(w=>!ids.includes(w.id)).flatMap(w=>[pos(w),...(w.guardAt?[w.guardAt]:[])]);const d=(q,r)=>Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));const around=MAP.filter(t=>passable(s,t.q,t.r)).sort((a,b)=>d(a.q-hall.q,a.r-hall.r)-d(b.q-hall.q,b.r-hall.r)).map(t=>[t.q,t.r]);for(const id of ids){const w=s.workers.find(w=>w.id===id);settle(w);const goal=around.find(p=>!assigned.some(q=>equal(q,p))&&pathTo(s,pos(w),[p])!==null);if(goal&&move(s,w,'toReturn',[goal]))assigned.push(goal);else go(s,w,'toReturn',hall)}
 s.expedition=null;notice(s,(result.result==='victory'?'Победа':'Отряд вернулся')+'. Раны и потраченные ячейки сохранены.');return result;
}
const room=(s,w,k)=>storageCapacity(s,k)-s.resources[k]-s.workers.filter(o=>o.id!==w.id&&o.cargoType===k).reduce((n,o)=>n+o.cargo,0);
function production(s,w,k){
 const b=s.buildings.find(b=>b.type===JOB_TYPES[k]&&b.finished);
 const emergency=k==='wood'&&!b&&!s.buildings.some(b=>b.type==='sawmill')&&s.resources.wood<TYPES.sawmill.cost.wood;if((!b&&!emergency)||room(s,w,k)<(emergency?2:AMOUNTS[k]))return false;
 w.jobId=b?.id||null;w.tool=k==='wood'?'axe':k==='food'?'sickle':'pickaxe';
 if(k==='food'){return go(s,w,'toFarm',b)}
 const n=nearest(s,w,candidates(s,k).filter(c=>!occupiedNode(s,w,key(...c))),c=>adjacent(s,[c]));
 if(!n){w.jobId=null;return false;}
 w.nodeKey=key(...n);w.treeKey=k==='wood'?w.nodeKey:null;return move(s,w,k==='wood'?'toTree':'toNode',adjacent(s,[n]));
}
function dispatch(s,w){
 if(heroDef(w)||w.guard||w.training||w.rest||w.combat.hp<=0||w.id==='healer')return;
 if(w.cargo>0){const d=depot(s,w);if(d&&storageCapacity(s,w.cargoType)>s.resources[w.cargoType])go(s,w,'toStock',d);return}
 if(w.assignment==='idle')return;
 if(w.assignment==='auto'||w.assignment==='build'){
  const b=s.buildings.find(b=>!b.finished&&!activeJob(s,b,w));
  if(b){w.jobId=b.id;if(go(s,w,'toBuild',b))return;}
  if(w.assignment==='build')return;
 }
 if(isResource(w.assignment)){production(s,w,w.assignment);return}
 for(const k of RESOURCE_KEYS)if(production(s,w,k))return;
}
const arrivals={toBuild:'build',toTree:'chop',toNode:'gather',toFarm:'harvest',toMill:'saw',toMine:'sortOre',toStock:'deposit',toTraining:'training',toRest:'resting',toExpedition:'expeditionWait',toReturn:'idle',toGuard:'guarding'};
export const MOVEMENT_PHASES=new Set(Object.keys(arrivals));
export const STEP_SECONDS=.43;
export const PHASE_SECONDS={chop:2.6,gather:3.1,saw:2.2,sortOre:2.0,harvest:4,deposit:.42};
const resourceOf=(s,w)=>TYPES[s.buildings.find(b=>b.id===w.jobId)?.type]?.resource;
function toStock(s,w){const d=depot(s,w);if(d)go(s,w,'toStock',d);else settle(w)}
function tickWorker(s,w,dt,now){
 if(['deployed','expeditionWait','guarding','guardBattle'].includes(w.phase))return;
 if(w.phase==='resting'){w.elapsed+=dt;if(w.elapsed>=w.rest.seconds)finishRest(s,w);return;}
 if(w.phase==='training'){finishTraining(s,w,now);return}
 if(w.phase==='idle'){dispatch(s,w);return}
 if(MOVEMENT_PHASES.has(w.phase)){
  if(!w.path.length){w.phase=arrivals[w.phase];w.elapsed=0;w.step=0;if(w.phase==='training'&&w.training){w.training.startMs=now;w.training.finishMs=now+w.training.duration;notice(s,'#'+w.id.slice(1)+' начал тренировку.')}return}
  const next=w.path[0];w.dir=next[0]===w.q?(next[1]>w.r?-1:1):(next[0]>w.q?1:-1);
  w.step+=dt/STEP_SECONDS;if(w.step>=1){[w.q,w.r]=w.path.shift();w.step=0}return;
 }
 w.elapsed+=dt;
 if(w.phase==='build'){
  const b=s.buildings.find(b=>b.id===w.jobId&&!b.finished);if(!b){settle(w);return}
  b.progress=Math.min(1,b.progress+dt/TYPES[b.type].seconds);
  if(b.progress>=1){b.finished=true;notice(s,TYPES[b.type].title+' готово!');settle(w);}return;
 }
 if(['chop','gather','harvest'].includes(w.phase)&&w.elapsed>=PHASE_SECONDS[w.phase]){
  const k=w.phase==='chop'?'wood':w.phase==='harvest'?'food':resourceOf(s,w);
  const amount=k==='wood'&&!w.jobId?2:AMOUNTS[k];if(!isResource(k)||room(s,w,k)<amount){settle(w);return}
  if(k!=='food'){const store=k==='wood'?s.trees:s.nodes[k];if(!w.nodeKey||!store[w.nodeKey]){settle(w);return}store[w.nodeKey]--}
  w.cargo=amount;w.cargoType=k;w.nodeKey=null;w.treeKey=null;
  if(k!=='food'){const b=s.buildings.find(b=>b.id===w.jobId);if(b&&go(s,w,k==='wood'?'toMill':'toMine',b))return;}
  toStock(s,w);return;
 }
 if(['saw','sortOre'].includes(w.phase)&&w.elapsed>=PHASE_SECONDS[w.phase]){toStock(s,w);return;}
 if(w.phase==='deposit'&&w.elapsed>=PHASE_SECONDS.deposit){
  const k=w.cargoType;if(!isResource(k)){settle(w);return}
  const accepted=Math.min(w.cargo,Math.max(0,storageCapacity(s,k)-s.resources[k]));s.resources[k]+=accepted;w.cargo-=accepted;
  if(accepted){s.deliveries++;s.delivered[k]+=accepted;notice(s,'Склад принял +'+accepted+' '+RESOURCE_NAMES[k]+'.');}
  if(!w.cargo)w.cargoType=null;settle(w);return;
 }
}
export function advance(s,dt,now=Date.now(),raidEnabled=true){const wall=effectiveWall(s,now);dt=Math.max(0,Math.min(dt,.1));s.clock+=dt;for(const w of s.workers)tickWorker(s,w,dt,wall);if(s.expedition?.status==='departing'&&s.expedition.selected.every(id=>s.workers.find(w=>w.id===id)?.phase==='expeditionWait'))startActualBattle(s);if(raidEnabled){if(tickRaidClock(s,wall))notice(s,'Локальный бот готовит набег. До атаки 30 секунд.');incomingDefense(s)}}
export function advanceOffline(s,now=Date.now()){
 const end=Math.max(s.wallMs||0,Math.floor(now));let wall=s.wallMs||end;
 if(end-wall<100){reconcileTraining(s,end);return 0}
 const start=wall;let iterations=0,quiet=0,previous='';
 while(wall+100<=end&&iterations++<72000){
  wall+=100;advance(s,.1,wall,false);
  if(iterations%10===0){const signature=JSON.stringify([s.resources,s.deliveries,s.buildings.map(b=>b.progress),s.workers.map(w=>[w.id,w.phase,w.q,w.r,w.step,w.cargo,w.elapsed,w.training?.finishMs,w.rest?.seconds])]);
   quiet=signature===previous?quiet+1:0;previous=signature;
   if(quiet>=2){const next=Math.min(end,...s.workers.filter(w=>w.phase==='training'&&w.training?.finishMs>wall).map(w=>w.training.finishMs));if(next>wall){s.clock+=(next-wall)/1000;wall=next;reconcileTraining(s,wall);quiet=0}}
  }
 }
 reconcileTraining(s,end);return Math.max(0,Math.floor((end-start)/1000));
}
export const phaseLabel={idle:'Ожидает',toBuild:'Идёт строить',build:'Строит',toTree:'Идёт к дереву',chop:'Рубит дерево',toNode:'Идёт к жиле',gather:'Добывает руду',toFarm:'Идёт к полю',harvest:'Собирает урожай',toMill:'Несёт брёвна',saw:'Обрабатывает дерево',toMine:'Несёт добычу в шахту',sortOre:'Сортирует руду',toStock:'Несёт на склад',deposit:'Сдаёт груз',toTraining:'Идёт к наставнику',training:'Тренируется',toRest:'Идёт в лагерь',resting:'Отдыхает',toExpedition:'Уходит в лес',expeditionWait:'Ждёт отряд',deployed:'В походе',toReturn:'Возвращается',toGuard:'Идёт на пост',guarding:'На страже',guardBattle:'В бою за поселение'};
function migrateM1(s){
 if(s.version!==1)return s;
 const w=s.worker;if(!w)return null;const result={...s,version:2,nodes:newNodes(),delivered:{wood:s.deliveries*5,food:0,metal:0,ore:0},workers:[{...worker('w1',w.q,w.r),...w,id:'w1',assignment:'auto',nodeKey:w.treeKey,cargoType:w.cargo?'wood':null}]};delete result.worker;
 for(const [id,a,preferred] of [['w2','food',[0,-1]],['w3','metal',[2,0]],['w4','ore',[1,-1]]]){const positions=[preferred,...MAP.map(t=>[t.q,t.r])];const p=positions.find(c=>passable(result,...c)&&pathTo(result,[w.q,w.r],[c])!==null&&!result.workers.some(w=>equal(c,pos(w))||w.path.some(p=>equal(c,p))));if(!p)return null;result.workers.push(worker(id,...p,a))}
 return result;
}
function migrate(s){s=migrateM1(s);if(s?.version===2)s={...s,version:3,wallMs:0,workers:s.workers.map(w=>({...w,skills:emptySkills(),training:null}))};if(s?.version===3)s={...s,version:4,quest:newQuest(),expedition:null,workers:s.workers.map(w=>ensureCombat({...w,rest:null,combat:null}))};if(s?.version===4)s={...s,version:5,quest:{banditDisclosed:false,banditsDefeated:false,necroDisclosed:false,...s.quest},workers:s.workers.map(w=>({...w,guildSpells:[],training:w.training?{kind:'skill',...w.training}:null}))};if(s?.version===5)s={...s,version:6,undeadReserve:[],undeadSerial:0,quest:{necroDefeated:false,...s.quest}};if(s?.version===6)s={...s,version:7};if(s?.version===7)s={...s,version:8,pvp:newPvp()};if(s){s.radius??=BASE_RADIUS;s.clearedStumps??=[];}return s}
function validTraining(s,w){
 const def=heroDef(w);if(w.heroId||w.immortal)return !!def&&w.immortal===true&&w.assignment==='idle'&&!w.training&&w.guildSpells?.length===0&&Object.keys(E.emptySkills()).every(k=>w.skills[k]===E.vectorSkills(def.key)[k])&&s.buildings.some(b=>b.finished&&TYPES[b.type]?.hero===def.heroId);
 if(!w.skills||Object.keys(w.skills).length!==Object.keys(SKILL_NAMES).length||Object.keys(SKILL_NAMES).some(k=>!Number.isInteger(w.skills[k])||w.skills[k]<0||w.skills[k]>3)||w.skills.support&&(w.skills.assassin||w.skills.arcane)&&!isHerbalist(w)||w.skills.arcane&&!s.quest.necroDefeated||totalLevel(w)>6||w.skills.support&&!s.quest.healerRescued||w.skills.assassin&&!s.quest.banditsDefeated)return false;
 if(!Array.isArray(w.guildSpells)||isHerbalist(w)&&w.guildSpells.length||new Set(w.guildSpells).size!==w.guildSpells.length||w.guildSpells.some(id=>!GUILD_SPELLS[id]||!E.guildEligibility({...w,training:null},id).ok))return false;
 const t=w.training;if(!t)return !['training','toTraining'].includes(w.phase);
 const b=s.buildings.find(b=>b.id===t.buildingId);
 if(!b?.finished||!schoolUnlocked(s,b.type)||(SCHOOL_BY_TYPE[b.type]!==t.school&&!(b.type==='ristalishche'&&t.school==='defense'))||w.cargo||w.jobId!==b.id||!t.cost)return false;
 let expected,duration;
 if(t.kind==='spell'){const spec=GUILD_SPELLS[t.spellId];if(!spec||t.school!==spec.school||E.guildLearned(w,t.spellId)||!E.guildEligibility({...w,training:null},t.spellId).ok||t.circle!==spec.level)return false;expected=spellCost(t.spellId);duration=TRAINING_DURATIONS[spec.level]}
 else if(t.kind==='skill'){if(t.herbalism===true){if(!herbalismRoute(s,w,b,t.school)||t.level!==2||t.rank!==1)return false;expected=trainingCost('support',2);duration=TRAINING_DURATIONS[2]}else{if(t.herbalism!==undefined||isHerbalist(w)||t.level!==totalLevel(w)+1||t.rank!==w.skills[t.school]+1||t.rank>3||t.level>6||t.school==='support'&&(w.skills.assassin||w.skills.arcane)||['assassin','arcane'].includes(t.school)&&w.skills.support)return false;expected=trainingCost(t.school,t.level);duration=TRAINING_DURATIONS[t.level]}}
 else return false;
 if(t.duration!==duration||Object.keys(t.cost).length!==Object.keys(expected).length||Object.entries(expected).some(([k,v])=>t.cost[k]!==v))return false;
 if(w.phase==='toTraining')return t.startMs===null&&t.finishMs===null;
 return w.phase==='training'&&Number.isFinite(t.startMs)&&t.startMs>=0&&t.startMs<=s.wallMs&&w.path.length===0&&t.finishMs===t.startMs+t.duration;
}
function validRest(s,w){const r=w.rest;if(!r)return !['toRest','resting'].includes(w.phase);const rule=REST_RULES[r.kind],b=s.buildings.find(b=>b.id===r.buildingId);return !!rule&&r.paid===rule.food&&r.seconds===rule.seconds&&b?.type==='camp'&&b.finished&&w.jobId===b.id&&['toRest','resting'].includes(w.phase)&&!w.training&&!w.cargo}
export function loadState(raw,now=Date.now()){
 if(!raw)return null;
 try{
 const s=migrate(JSON.parse(raw));if(!s||s.version!==8||!Number.isFinite(s.wallMs)||s.wallMs<0||!s.resources||!RESOURCE_KEYS.every(k=>Number.isInteger(s.resources[k])&&s.resources[k]>=0&&s.resources[k]<1000000)||!Array.isArray(s.buildings)||s.buildings.length>60)return null;
 if(![5,6,7].includes(s.radius)||!Array.isArray(s.clearedStumps)||new Set(s.clearedStumps).size!==s.clearedStumps.length||s.clearedStumps.some(k=>!forestKeys.has(k)||s.trees?.[k]!==0))return null;
  const all=new Set(),ids=new Set();
 for(const b of s.buildings){if(!TYPES[b.type]||!Number.isInteger(b.rotation)||b.rotation<0||b.rotation>5||typeof b.id!=='string'||ids.has(b.id)||typeof b.finished!=='boolean'||!Number.isFinite(b.progress)||b.progress<0||b.progress>1)return null;ids.add(b.id);
  for(const c of cellsOf(b)){const k=key(...c);if(!inBounds(...c)||!clearedTerrain(s,...c)||all.has(k))return null;all.add(k)}
 }
 if(s.buildings.filter(b=>b.type==='hall'&&b.finished).length!==1||!s.buildings.some(b=>b.type==='depot'&&b.finished))return null;
 if(!Array.isArray(s.workers)||!s.quest||typeof s.quest.healerRescued!=='boolean'||typeof s.quest.banditDisclosed!=='boolean'||typeof s.quest.banditsDefeated!=='boolean'||typeof s.quest.necroDisclosed!=='boolean'||typeof s.quest.necroDefeated!=='boolean'||s.quest.necroDefeated&&!s.quest.necroDisclosed||s.quest.banditDisclosed&&!s.quest.healerRescued||s.quest.banditsDefeated&&!s.quest.banditDisclosed||s.quest.necroDisclosed&&!s.quest.banditsDefeated||!Number.isInteger(s.quest.attempts)||!Array.isArray(s.quest.history)||s.workers.filter(w=>!heroDef(w)&&!w.capturedFrom&&!/^resident-[1-8]$/.test(w.id)).length!==(s.quest.healerRescued?5:4)||s.workers.filter(w=>/^resident-[1-8]$/.test(w.id)).length>8||s.workers.filter(w=>w.capturedFrom).length>8||s.workers.some(w=>w.capturedFrom&&(!/^raid-\d+$/.test(w.capturedFrom)||w.id!=='captive-'+w.capturedFrom.slice(5)||typeof w.capturedName!=='string'))||s.workers.filter(heroDef).length>2||s.workers.some(w=>heroDef(w)&&!HERO_RECRUIT[w.heroId])||new Set(s.workers.map(w=>w.id)).size!==s.workers.length)return null;
 for(const w of s.workers)if(!passable(s,w.q,w.r)||!Object.hasOwn(phaseLabel,w.phase)||!Array.isArray(w.path)||w.path.length>MAP.length||w.path.some(c=>!Array.isArray(c)||c.length!==2||!passable(s,...c))||!Number.isFinite(w.step)||w.step<0||w.step>1||!Number.isFinite(w.elapsed)||!Number.isInteger(w.cargo)||w.cargo<0||w.cargo>5||w.cargo&&!isResource(w.cargoType)||!['auto','build','idle',...RESOURCE_KEYS].includes(w.assignment))return null;
 if(s.workers.filter(w=>w.guard).length>5||s.workers.some(w=>w.guard?(!Array.isArray(w.guardAt)||!passable(s,...w.guardAt)||!['toGuard','guarding','guardBattle'].includes(w.phase)||w.training||w.rest||w.cargo||w.combat.hp<=0||w.phase==='guarding'&&!equal(pos(w),w.guardAt)):['toGuard','guarding','guardBattle'].includes(w.phase))||new Set(s.workers.filter(w=>w.guard).map(w=>key(...w.guardAt))).size!==s.workers.filter(w=>w.guard).length)return null;
 if(!validPvp(s.pvp))return null;
 if(!Array.isArray(s.undeadReserve)||!Number.isInteger(s.undeadSerial)||s.undeadSerial<0||new Set(s.undeadReserve.map(u=>u.id)).size!==s.undeadReserve.length||s.undeadReserve.some(u=>!u.permanentUndead||!['skeleton','warrior'].includes(u.undead)||!s.workers.some(w=>w.id===u.necroOwnerId&&E.necroRank(w)===3)||!Number.isFinite(u.hp)||u.hp<=0||u.hp>u.maxHp||!u.stats||!u.skills)||!validExpedition(s)||s.workers.some(w=>!validCombat(w)||!validRest(s,w)||!validTraining(s,w))||s.workers.filter(w=>w.training).length>TRAINING_LIMIT)return null;
 if(!s.trees||!FORESTS.every(c=>Number.isInteger(s.trees[key(...c)])&&s.trees[key(...c)]>=0&&s.trees[key(...c)]<=4))return null;
 for(const r of ['metal','ore'])if(!s.nodes?.[r]||!RESOURCE_NODES[r].every(c=>Number.isInteger(s.nodes[r][key(...c)])&&s.nodes[r][key(...c)]>=0&&s.nodes[r][key(...c)]<=(r==='metal'?12:8)))return null;
 if(!s.delivered||!RESOURCE_KEYS.every(k=>Number.isInteger(s.delivered[k])&&s.delivered[k]>=0)||!Number.isInteger(s.serial)||s.serial<1||!Number.isInteger(s.deliveries)||s.deliveries<0||!Number.isFinite(s.clock)||!Array.isArray(s.events))return null;
 return reconcileTraining(s,now);
 }catch{return null}
}

