import {CAMPAIGN,W,H} from './campaign.mjs';
import {LAYOUTS_V2} from './campaign-layouts-v2.mjs';
import {SURVIVAL_MAPS,DIFFICULTIES,WARRIORS,attachRosterRun,survivalWave,warriorStats} from './rpg.mjs';
export {SURVIVAL_MAPS,DIFFICULTIES,WARRIORS,SKILLS,newRoster,restoreRoster,recruitWarrior,setSquad,spendSkill,skillPoints,warriorStats,attachRosterRun,awardProgress,survivalWave} from './rpg.mjs';
export const TICK=1/60, VERSION=1;
export const TOWERS={
 archer:{name:'Стрелковая башня',short:'Лучники',color:'#54a467',cost:105,range:142,damage:25,interval:30,form:'shot',describe:'Быстрые физические стрелы. Хорошо против летучих мышей.'},
 crystal:{name:'Кристальный шпиль',short:'Кристалл',color:'#6bc5ed',cost:150,range:123,damage:32,interval:54,form:'splash',describe:'Ледяной взрыв замедляет группу и пробивает броню.'},
 sun:{name:'Солнечная башня',short:'Солнце',color:'#ed9e43',cost:180,range:169,damage:77,interval:68,form:'heavy',describe:'Медленный тяжёлый луч с частичным пробитием брони.'},
 barracks:{name:'Казарма мечников',short:'Стражи',color:'#ca7659',cost:135,range:100,form:'summon',unit:'guard',describe:'Страж встаёт поперёк тропы и держит одного наземного врага.'},
 archerBarracks:{name:'Казарма лучников',short:'Лучники отряд',color:'#8bb55b',cost:139,range:141,form:'summon',unit:'archer-recruit',describe:'Лучник выбирает позицию у тропы и стреляет по наземным и летающим целям.'},
 monkBarracks:{name:'Казарма монахов',short:'Монахи',color:'#b499df',cost:158,range:123,form:'summon',unit:'monk',describe:'Лечит раненого бойца рядом; если лечить некого, запускает энергетический шар.'},
 kennel:{name:'Питомник',short:'Гончие',color:'#8d6ac3',cost:120,range:123,form:'summon',unit:'hound',describe:'Быстрая гончая догоняет врага, кусает и возвращается на пост.'},
 grove:{name:'Роща огоньков',short:'Огоньки',color:'#43bb9e',cost:155,range:121,form:'summon',unit:'wisp',describe:'Летающий дух замедляет врагов рядом и может перехватывать мышей.'}
};
export const ENEMIES={
 goblin:{name:'Гоблин',color:'#70a768',hp:73,speed:56,armor:0,reward:12,impact:1,attack:11},
 bat:{name:'Летучая мышь',color:'#9577d8',hp:73,speed:91,armor:0,reward:14,impact:1,attack:8,flying:true},
 slime:{name:'Слизень',color:'#6cc8ad',hp:141,speed:36,armor:.06,reward:19,impact:1,attack:10,regen:2},
 golem:{name:'Каменный голем',color:'#aaa29c',hp:244,speed:29,armor:.43,reward:29,impact:2,attack:34},
 witch:{name:'Заблудшая ведьма',color:'#d980ad',hp:138,speed:44,armor:.1,reward:24,impact:2,attack:18,heal:true},
 boss:{name:'Страж договора',color:'#ed765e',hp:1000,speed:24,armor:.30,reward:120,impact:4,attack:49,boss:true}
};
export const UNITS={
 guard:{name:'Страж',color:'#ca7659',hp:113,speed:119,reach:16,damage:35,respawn:220,block:true},
 hound:{name:'Гончая',color:'#8d6ac3',hp:73,speed:215,reach:13,damage:46,respawn:168,block:false},
 wisp:{name:'Огонёк',color:'#43bb9e',hp:72,speed:164,reach:21,damage:35,respawn:188,block:false,flying:true},
 'archer-recruit':{name:'Лучник',color:'#8bb55b',hp:67,speed:119,reach:106,damage:13,respawn:250,ranged:true,flying:true,cycle:47,wind:10},
 monk:{name:'Монах',color:'#b499df',hp:74,speed:110,reach:93,damage:12,respawn:266,ranged:true,flying:true,healer:true,cycle:54,wind:13},
 shieldguard:{name:'Щитоносец',color:'#8c9fc1',hp:158,speed:99,reach:18,damage:26,respawn:238,block:true,cycle:34,wind:15},
 duelist:{name:'Дуэлянт',color:'#ed8469',hp:91,speed:173,reach:17,damage:50,respawn:196,cycle:22,wind:8},
 'swift-hound':{name:'Гончая-гонец',color:'#b580df',hp:59,speed:272,reach:15,damage:52,respawn:149,cycle:20,wind:7,slow:27},
 'guard-hound':{name:'Сторожевая гончая',color:'#9c7a66',hp:118,speed:169,reach:18,damage:36,respawn:209,cycle:30,wind:13,block:true,slow:13},
 'binding-wisp':{name:'Дух пут',color:'#75c4e6',hp:80,speed:145,reach:22,damage:26,respawn:191,flying:true,cycle:32,wind:14,slow:66,area:44,pen:.82},
 'spark-wisp':{name:'Искровой дух',color:'#f38172',hp:65,speed:187,reach:22,damage:55,respawn:183,flying:true,cycle:28,wind:9,slow:0,area:25,pen:.82},
 marksman:{name:'Меткий стрелок',color:'#b1ad6a',hp:72,speed:104,reach:136,damage:22,respawn:255,ranged:true,flying:true,cycle:58,wind:17,pen:.40},
 skirmisher:{name:'Стрелок-разведчик',color:'#6aa76e',hp:64,speed:179,reach:91,damage:13,respawn:211,ranged:true,flying:true,cycle:33,wind:8},
 'healer-monk':{name:'Монах-целитель',color:'#85ceb2',hp:91,speed:116,reach:81,damage:10,respawn:228,ranged:true,flying:true,healer:true,cycle:51,wind:12,pen:.82,heal:[0,33,47],healRange:156,healInterval:82,healWind:11,healTravel:9},
 'caster-monk':{name:'Монах-заклинатель',color:'#a57ae0',hp:65,speed:104,reach:108,damage:20,respawn:246,ranged:true,flying:true,healer:true,cycle:58,wind:17,pen:.82,area:29,heal:[0,18,26],healRange:120,healInterval:110,healWind:17,healTravel:12},
 kisa:{name:'Киса — лунная хранительница',color:'#ab8ae6',hp:1,speed:0,range:145}
};
const path=(type,id,name,description,stats={})=>Object.freeze({id,name,description,towerSprite:type+'-'+id,unitSprite:stats.unit||null,...stats});
export const TOWER_BRANCHES=Object.freeze({
 archer:Object.freeze({
  rapid:path('archer','rapid','Скорострельная','Быстрый огонь по плотным стаям и бегунам: меньше урона со стрелы.',{damage:.76,interval:.70,range:-5,wind:5,recover:5,flight:24}),
  longshot:path('archer','longshot','Дальнобойная','Дальний и сильный выстрел, но более редкая стрельба.',{damage:1.30,interval:1.22,range:28,wind:11,recover:11,flight:19})
 }),
 crystal:Object.freeze({
  frost:path('crystal','frost','Морозная','Накрывает широкую область и дольше замедляет группы.',{damage:.79,interval:1.0,range:5,area:10,slow:147,wind:13,flight:15}),
  burst:path('crystal','burst','Осколочная','Сильный удар по броне и группе в узком проходе, короткое замедление.',{damage:1.32,interval:1.03,range:0,area:-6,slow:59,wind:11,flight:20})
 }),
 sun:Object.freeze({
  beam:path('sun','beam','Солнечный луч','Дальнобойный луч с высоким пробитием для одиночных тяжёлых целей.',{damage:1.13,interval:1.04,range:15,pen:.85,wind:14,travel:4}),
  nova:path('sun','nova','Солнечная вспышка','Редкий взрыв наносит урон соседям; лучше против плотной группы.',{damage:.82,interval:1.10,range:-4,area:46,pen:.50,wind:19,travel:8})
 }),
 barracks:Object.freeze({
  shield:path('barracks','shield','Щитовая стража','Прочный щитоносец надолго держит проход, но бьёт реже и слабее.',{unit:'shieldguard',range:4}),
  duelist:path('barracks','duelist','Школа дуэлянтов','Подвижный мечник атакует быстрее и сильнее, но не останавливает цель.',{unit:'duelist',range:12})
 }),
 kennel:Object.freeze({
  swift:path('kennel','swift','Ловчие гончие','Быстрая гончая преследует бегунов и замедляет укусом.',{unit:'swift-hound',range:10}),
  guard:path('kennel','guard','Караульные гончие','Крепкая гончая перегораживает тропу, но уступает в скорости.',{unit:'guard-hound',range:-2})
 }),
 grove:Object.freeze({
  control:path('grove','control','Роща пут','Дух замедляет группу дольше и покрывает большую область.',{unit:'binding-wisp',range:9}),
  strike:path('grove','strike','Искровая роща','Ударный дух сильнее повреждает цель и соседей, но не замедляет.',{unit:'spark-wisp',range:0})
 }),
 archerBarracks:Object.freeze({
  marksman:path('archerBarracks','marksman','Школа метких стрелков','Стреляет дальше, сильнее и частично пробивает броню; долго готовит выстрел.',{unit:'marksman',range:10}),
  skirmisher:path('archerBarracks','skirmisher','Лёгкие стрелки','Мобильный разведчик быстро занимает позиции и чаще стреляет с близкой дистанции.',{unit:'skirmisher',range:8})
 }),
 monkBarracks:Object.freeze({
  healer:path('monkBarracks','healer','Орден целителей','Сильнее и дальше лечит раненых бойцов; атака слабее.',{unit:'healer-monk',range:4}),
  caster:path('monkBarracks','caster','Орден заклинателей','Лечит раненых, а при свободной руке запускает мощный шар с уроном по области.',{unit:'caster-monk',range:7})
 })
});
const spec=(type,branch)=>Object.hasOwn(TOWER_BRANCHES,type)&&typeof branch==='string'&&Object.hasOwn(TOWER_BRANCHES[type],branch)?TOWER_BRANCHES[type][branch]:null;
export const KISA={unlock:10,lastCampaign:25,range:145,duration:210,cooldown:1560,name:'Лунная печать'};
export const TOWER_UNLOCKS=Object.freeze({archer:1,barracks:3,crystal:6,archerBarracks:11,kennel:17,monkBarracks:20,grove:25,sun:28});
export const HERO_UNLOCKS=Object.freeze({warden:8,ranger:14,mystic:22,kisa:26});
export const ULTIMATES=Object.freeze({
 warden:{name:'Мечники за мной!',level:10,cooldown:2100,range:70,describe:'Два временных мечника сражаются рядом со Святом 7 секунд.'},
 ranger:{name:'Небесный залп',level:17,cooldown:1980,range:122,describe:'Выпускает залп по нескольким врагам в зоне.'},
 mystic:{name:'Морозная печать',level:24,cooldown:2160,range:105,describe:'Волна магии ранит и ненадолго замедляет группу.'},
 kisa:{name:'Лунный круг',level:27,cooldown:2340,range:118,describe:'Ненадолго защищает ближайших союзников в круге.'}
});
const currentLevel=g=>typeof g==='number'?g+1:(g?.level??0)+1;
export function unlocks(g){
 if(g?.mode==='campaign'&&g.ruleset===1)return {towers:['archer','crystal','sun','barracks','kennel','grove'],heroes:['warden','ranger','mystic'],heroSlots:3};
 const l=g?.mode==='survival'?Infinity:currentLevel(g);
 const list=table=>Object.keys(table).filter(k=>table[k]<=l);
 return {towers:list(TOWER_UNLOCKS),heroes:list(HERO_UNLOCKS),heroSlots:l>=30?3:l>=16?2:l>=8?1:0};
}
export function canSummonKisa(g){
 return g.ruleset===1?g.level>=KISA.unlock:g.mode==='survival'?!g.heroDeploys?.some(h=>h.type==='kisa'):g.level>=KISA.unlock&&currentLevel(g)<=KISA.lastCampaign;
}
const D=(x,y,a,b)=>(x-a)**2+(y-b)**2;
export const LAYOUT_VERSION=2;
export const BUILD_LIMIT=28;
const hasV2=l=>LAYOUTS_V2[l?.id]?.version===LAYOUT_VERSION;
const makeRoute=path=>{
 let total=0;return path.slice(1).map(([x,y],i)=>{
  const [a,b]=path[i],length=Math.hypot(x-a,y-b),seg={a,b,x,y,length,from:total,till:total+length};
  total+=length;return seg;
 }).filter(s=>s.length>0);
};
const legacyRoutes=CAMPAIGN.map(l=>[makeRoute(l.path)]),v2Layouts=CAMPAIGN.map(l=>hasV2(l)?LAYOUTS_V2[l.id]:null);
const v2Routes=v2Layouts.map(l=>l?.routes.map(makeRoute));
const v2Info=CAMPAIGN.map((l,i)=>{
 const layout=v2Layouts[i];
 return layout?{...l,path:layout.routes[0],routes:layout.routes.slice(1),obstacles:layout.obstacles??[],pads:layout.pads??l.pads,waves:layout.waves??l.waves,layoutVersion:LAYOUT_VERSION,layout}:l;
});
const levelIndex=g=>typeof g==='number'?g:g?.level??0;
const isV2=g=>g?.mode!=='survival'&&g?.layoutVersion===LAYOUT_VERSION&&Boolean(v2Layouts[g.level]);
const baseInfo=g=>g?.mode==='survival'?SURVIVAL_MAPS[g.survival]:isV2(g)?v2Info[g.level]:CAMPAIGN[g?.level??0];
const infoCache=new WeakMap();
export function levelInfo(g){
 const base=baseInfo(g);
 if(!base||!Array.isArray(g?.buildSites)||!g.buildSites.length)return base;
 const hit=infoCache.get(g);
 if(hit?.sites===g.buildSites&&hit.base===base)return hit.info;
 const info={...base,pads:[...base.pads,...g.buildSites]};infoCache.set(g,{sites:g.buildSites,base,info});return info;
}
const map=levelInfo;
const sets=(g,version)=>typeof g==='number'&&version===LAYOUT_VERSION&&v2Routes[g]?v2Routes[g]:isV2(g)?v2Routes[g.level]:legacyRoutes[levelIndex(g)];
export const routeCount=(g,version)=>sets(g,version)?.length??0;
export function pointOnPath(g,d,route=0,version){
 const group=sets(g,version),segs=group?.[route]??group?.[0];if(!segs?.length)return [0,0];
 const p=Math.max(0,d),s=segs.find(x=>p<=x.till)||segs.at(-1),f=Math.min(1,(p-s.from)/s.length);
 return [s.a+(s.x-s.a)*f,s.b+(s.y-s.b)*f];
}
export const pathLength=(g,route=0,version)=>{const group=sets(g,version);return (group?.[route]??group?.[0])?.at(-1)?.till??0;};
function project(s,x,y){
 const f=Math.max(0,Math.min(1,((x-s.a)*(s.x-s.a)+(y-s.b)*(s.y-s.b))/s.length**2));
 return [s.a+(s.x-s.a)*f,s.b+(s.y-s.b)*f];
}
function anchor(g,x,y){
 let best=[x,y],score=Infinity;
 for(const route of sets(g)||[])for(const s of route){
  const q=project(s,x,y),d=D(x,y,...q);if(d<score){score=d;best=q}
 }
 return best;
}
const WINDOW=27,ROAD_MARGIN=36,PROP_MARGIN=21,TOWER_MARGIN=43;
const routeGap=(g,x,y)=>D(x,y,...anchor(g,x,y));
function obstruction(g,x,y,margin=PROP_MARGIN){
 for(const z of baseInfo(g)?.obstacles??[]){
  if(z.shape==='circle'){if(D(x,y,z.x,z.y)<(z.r+margin)**2)return true;}
  else if(z.shape==='rect'){
   const qx=Math.max(z.x,Math.min(z.x+z.w,x)),qy=Math.max(z.y,Math.min(z.y+z.h,y));
   if(D(x,y,qx,qy)<margin**2)return true;
  }
 }
 return false;
}
function terrainReason(g,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<WINDOW||x>W-WINDOW||y<WINDOW||y>H-WINDOW)return 'edge';
 if(routeGap(g,x,y)<ROAD_MARGIN**2)return 'road';
 if(obstruction(g,x,y))return 'obstacle';
 return null;
}
export function buildReason(g,x,y,type){
 if(!g||!playing(g))return 'phase';
 if(type!=null&&(!Object.hasOwn(TOWERS,type)||!unlocks(g).towers.includes(type)))return 'locked';
 if(g.towers.length>=BUILD_LIMIT)return 'limit';
 const raw=terrainReason(g,x,y);if(raw)return raw;
 if(g.towers.some(t=>D(x,y,t.x,t.y)<TOWER_MARGIN**2))return 'tower';
 if(g.units.some(u=>u.hp>0&&D(x,y,u.x,u.y)<29**2)||g.enemies.some(e=>e.hp>0&&D(x,y,e.x,e.y)<29**2))return 'unit';
 if(g.heroDeploys?.some(u=>D(x,y,u.x,u.y)<28**2))return 'unit';
 return null;
}
export const canBuildAt=(g,x,y,type)=>buildReason(g,x,y,type)===null;
export function buildAt(g,x,y,type){
 if(!canBuildAt(g,x,y,type)||!Object.hasOwn(TOWERS,type)||g.gold<TOWERS[type].cost)return false;
 x=Math.round(x*10)/10;y=Math.round(y*10)/10;
 if(!canBuildAt(g,x,y,type))return false;
 if((g.buildSites?.length??0)>=BUILD_LIMIT+3)return false;
 const n=(g.plotSerial??0)+1,id='plot-'+n,old=g.buildSites;
 const p={id,x,y,dynamic:true};g.buildSites=[...(old??[]),p];
 if(!buy(g,id,type)){if(old)g.buildSites=old;else delete g.buildSites;return false;}
 g.plotSerial=n;return id;
}
function pruneSites(g){
 if(!Array.isArray(g.buildSites)||!g.buildSites.length)return;
 const referenced=new Set([...g.towers.map(t=>t.pad),...(g.heroDeploys??[]).map(d=>d.pad)]);
 const keep=g.buildSites.filter(p=>referenced.has(p.id));if(keep.length!==g.buildSites.length)g.buildSites=keep;
}
function initial(level,mode,info){
 const l=level+1, tuned=mode==='campaign';
 // The first stages remain teachable, but weaker placements now lose more
 // gate health than the old always-safe tutorial. Survival stays separate.
 const lives=tuned&&l<=29?Math.min(info.lives,l<=3?8:l<=9?10:13):info.lives;
 return {version:VERSION,ruleset:2,branchRules:1,level,mode,status:'ready',wave:0,cleared:0,gold:info.gold,lives,
  ticks:0,waveTick:0,queue:[],cursor:0,serial:0,kills:0,towers:[],enemies:[],units:[],heroDeploys:[],
  shots:[],events:[],eventSeq:0,combat:[],combatSeq:0,kisa:{cd:0,x:0,y:0,life:0},runId:0,heroCooldowns:{},heroUltimates:{},heroPaid:[],heroParticipants:[],ultimateQueue:[],ward:null};
}
export function newGame(index=0,roster){
 const level=Number.isInteger(index)&&CAMPAIGN[index]?index:0,g=initial(level,'campaign',CAMPAIGN[level]);
 if(v2Layouts[level]){
  g.layoutVersion=LAYOUT_VERSION;
  g.gold+=Math.max(0,Math.min(250,Math.round(v2Layouts[level].difficulty?.gold??0)));
 }
 if(roster)attachRosterRun(g,roster);return g;
}
export function newSurvival(index=0,difficulty='normal',roster){
 if(typeof difficulty==='object'){roster=difficulty;difficulty='normal'}
 if(typeof index==='string')index=SURVIVAL_MAPS.findIndex(m=>m.id===index);
 const survival=Number.isInteger(index)&&SURVIVAL_MAPS[index]?index:0,info=SURVIVAL_MAPS[survival];
 const g=initial(info.level,'survival',info);g.survival=survival;g.difficulty=Object.hasOwn(DIFFICULTIES,difficulty)?difficulty:'normal';
 g.gold=Math.floor(info.gold*DIFFICULTIES[g.difficulty].gold);
 if(roster)attachRosterRun(g,roster);return g;
}
function playing(g){return g.status==='ready'||g.status==='wave'}
const padOf=(g,id)=>map(g).pads.find(p=>p.id===id);
const built=(g,pad)=>g.towers.find(t=>t.pad===pad);
const signal=(g,e)=>{g.eventSeq=(g.eventSeq||0)+1;if(g.events.length>=20)g.events.shift();g.events.push(e)};
export function buy(g,pad,type){
 const m=Object.hasOwn(TOWERS,type)?TOWERS[type]:null,p=padOf(g,pad);
 if(!playing(g)||!m||!p||built(g,pad)||g.gold<m.cost||!unlocks(g).towers.includes(type)||p.heroOnly||p.allowed&&!p.allowed.includes(type)||g.towers.length>=BUILD_LIMIT)return false;
 if((isV2(g)||p.dynamic)&&!canBuildAt(g,p.x,p.y,type))return false;
 const [ax,ay]=anchor(g,p.x,p.y);g.gold-=m.cost;
 g.towers.push({id:++g.serial,pad,type,rank:1,target:'first',cd:0,spent:m.cost,x:p.x,y:p.y,ax,ay});
 signal(g,'build');return true;
}
export const upgradeCost=(type,rank)=>rank>=3?0:Math.round(TOWERS[type].cost*(rank===1?.72:.98)/5)*5;
// Shared by the live simulation and the read-only in-arena preview. Timing
// fields are nominal simulation ticks; damage is before enemy armor.
const towerRange=(m,rank,b)=>m.range+9*(rank-1)+(b?.range??0);
const towerPower=(m,rank,b)=>m.damage*1.09*[1,1.65,2.55][rank-1]*(b?.damage??1);
const towerInterval=(m,rank,b)=>Math.round(m.interval*[1,.92,.81][rank-1]*(b?.interval??1));
const towerArea=(m,rank,b)=>(m.form==='splash'?47+(rank-1)*8:0)+(b?.area??0);
const towerSlow=(m,b)=>b?.slow??(m.form==='splash'?105:0);
const towerAir=type=>type==='archer'?1.27:1;
const towerPenetration=(m,type,b)=>b?.pen??(m.form==='splash'?.98:type==='sun'?.57:0);
const unitRange=(m,rank,b)=>m.range+(rank-1)*12+(b?.range??0);
const unitPower=(u,rank)=>u.damage*[1,1.62,2.43][rank-1];
const unitCycle=(u,type)=>u.cycle??(type==='hound'?22:type==='wisp'?30:28);
export const SQUAD_SIZE=3, SQUAD_STAGGER=12;
const SQUAD_HP=.43, SQUAD_HEAL=.43;
// A tower has uninterrupted attacks; troops travel, can be interrupted and
// can die. Their three independent attacks need more than one old attack
// split into thirds. These role-specific per-member multipliers keep shield
// and healing specialists weaker than damage-focused branches.
const SQUAD_POWER=Object.freeze({
 guard:.72,shieldguard:.68,duelist:.72,
 hound:.64,'swift-hound':.63,'guard-hound':.69,
 wisp:.58,'binding-wisp':.66,'spark-wisp':.58,
 'archer-recruit':.98,marksman:.96,skirmisher:.98,
 monk:.95,'healer-monk':.76,'caster-monk':.87
});
const squadPower=type=>SQUAD_POWER[type]??.345;
const unitHP=(t,m)=>m.hp*[1,1.54,2.25][t.rank-1]*SQUAD_HP;
const unitRespawn=(u,rank)=>u.respawn-(rank-1)*23;
const monkHeal=(rank,u)=>u?.heal?.[rank-1]??[17,25,36][rank-1];
const squadHeal=(rank,u)=>Math.max(1,Math.round(monkHeal(rank,u)*SQUAD_HEAL));
const HEAL_INTERVAL=96,HEAL_RECIPIENT=84;
const unitSlow=(u,type)=>u.slow??(type==='wisp'?31:type==='hound'?21:0);
const unitArea=(u,type)=>u.area??(type==='wisp'?29:0);
const unitPen=(u,type)=>u.pen??(type==='wisp'||type==='monk'?.82:.18);
const legacyPath={id:'legacy',name:'Обычное улучшение',description:'Сохраняет исходный облик, тип отряда и обычные характеристики.',towerSprite:null,unitSprite:null};
export function towerStats(type,rank,branchId='legacy'){
 if(!Object.hasOwn(TOWERS,type)||!Number.isInteger(rank)||rank<1||rank>3)return null;
 const b=spec(type,branchId);
 if((branchId!=='legacy'&&!b)||(rank===1&&b))return null;
 const m=TOWERS[type],troop=b?.unit??m.unit,u=UNITS[troop],base={type,rank,branch:b?.id??null,towerSprite:b?.towerSprite??type,
  kind:u?'summon':'shot',range:null,damage:null,interval:null,area:0,slow:0,airMultiplier:1,penetration:null,troop:null,hp:null,respawn:null,heal:null,healInterval:null,healRange:null,reach:null,speed:null};
 if(!u)return {...base,range:towerRange(m,rank,b),damage:towerPower(m,rank,b),interval:towerInterval(m,rank,b),area:towerArea(m,rank,b),slow:towerSlow(m,b),
  airMultiplier:towerAir(type),penetration:towerPenetration(m,type,b),targetAir:true};
 const interval=unitCycle(u,troop),power=unitPower(u,rank);
 return {...base,range:unitRange(m,rank,b),damage:(u.ranged?power:power*interval*TICK)*squadPower(troop),interval,squadDamagePerSecond:power*squadPower(troop)*SQUAD_SIZE*(u.ranged?1/(interval*TICK):1),squadSize:SQUAD_SIZE,spawnStagger:SQUAD_STAGGER,troop,unitSprite:troop,hp:unitHP({rank},u),
  respawn:unitRespawn(u,rank),heal:u.healer?squadHeal(rank,u):null,healInterval:u.healer?(u.healInterval??HEAL_INTERVAL):null,
  healRange:u.healer?(u.healRange??133):null,reach:u.reach,speed:u.speed,area:unitArea(u,troop),slow:unitSlow(u,troop),penetration:unitPen(u,troop),
  targetAir:!!u.flying,ranged:!!u.ranged,block:!!u.block};
}
const saleIncome=t=>Math.floor(t.spent*.63);
export function previewUpgrade(g,pad){
 const t=g?.towers?.find(x=>x.pad===pad);if(!t)return null;
 const {type,rank}=t,current=towerStats(type,rank,t.branch??'legacy');if(!current)return null;
 const nextRank=rank<3?rank+1:null,cost=nextRank?upgradeCost(type,rank):0,affordable=!!nextRank&&playing(g)&&g.gold>=cost;
 const branch=spec(type,t.branch),options=nextRank&&!branch?[...Object.values(TOWER_BRANCHES[type]),...(rank===2?[legacyPath]:[])]:[];
 const choices=options.map(b=>({id:b.id,name:b.name,description:b.description,towerSprite:b.towerSprite??type,unitSprite:b.unitSprite??TOWERS[type].unit??null,
   cost,affordable,current,next:towerStats(type,nextRank,b.id)}));
 return {type,rank,branch:branch?.id??null,nextRank,cost,affordable,current,choices,
  next:nextRank&&branch?towerStats(type,nextRank,branch.id):null,sellValue:saleIncome(t)};
}
export function upgrade(g,pad,branchId){
 const t=built(g,pad);if(!playing(g)||!t||t.rank>=3)return false;
 let b=spec(t.type,t.branch);
 if(b){if(branchId&&branchId!==b.id)return false;}
 else{
  b=spec(t.type,branchId);
  if(!b&& !(branchId==='legacy'&&t.rank===2) && !(branchId==null&&g.branchRules!==1))return false;
 }
 const n=upgradeCost(t.type,t.rank);if(g.gold<n)return false;
 g.gold-=n;t.spent+=n;t.rank++;
 if(b)t.branch=b.id;
 for(const ally of g.units.filter(u=>u.owner===t.id&&u.hp>0)){
  if(b?.unit&&b.unit!==ally.type){
   const fraction=Math.max(0,Math.min(1,ally.hp/ally.maxHp));ally.type=b.unit;ally.maxHp=unitHP(t,UNITS[ally.type]);
   ally.hp=ally.maxHp*fraction;ally.anim=null;ally.pose=ally.rallyMoving?'run':'idle';
  }else{ally.maxHp=unitHP(t,UNITS[ally.type]);ally.hp=Math.min(ally.maxHp,ally.hp*1.2);}
 }
 signal(g,'upgrade');return true;
}
export function sell(g,pad){
 const t=built(g,pad);if(!playing(g)||!t)return false;
 g.gold+=saleIncome(t);g.towers=g.towers.filter(v=>v!==t);g.units=g.units.filter(v=>v.owner!==t.id);pruneSites(g);signal(g,'sell');return true;
}
// Rally points are a local command for one summoning building, not a hero
// command or an independent deploy. The arena is open terrain outside pads.
const rallyRadius=t=>Math.min(130,Math.round(unitRange(TOWERS[t.type],t.rank,spec(t.type,t.branch))*.88));
const spawnTower=t=>Boolean(t&&TOWERS[t.type]?.form==='summon');
const rallyAnchor=t=>t.rally??{x:t.ax,y:t.ay};
function squadPost(g,t,slot=0){
 const a=rallyAnchor(t);if(slot===0)return a;
 const angle=Math.atan2(a.y-t.y,a.x-t.x),side=slot===1?-1:1;
 const occupied=slot===1?[a]:[a,squadPost(g,t,1)];
 const valid=(x,y)=>x>=8&&x<=W-8&&y>=8&&y<=H-8&&occupied.every(p=>D(p.x,p.y,x,y)>=16**2)&&
  !obstruction(g,x,y,7)&&!g.towers.some(v=>v!==t&&D(v.x,v.y,x,y)<17**2);
 const ideal=angle+side*Math.PI*.62;
 for(const radius of [25,32,42,53,70,89,106]){
  for(const turn of [0,.32,-.32,.65,-.65,1,-1,1.35,-1.35,1.8,-1.8,2.2,-2.2,2.7,-2.7,Math.PI]){
   const x=a.x+Math.cos(ideal+turn)*radius,y=a.y+Math.sin(ideal+turn)*radius;
   if(valid(x,y))return {x,y};
  }
 }
 // Keep a distinct safe-world point even for deliberately malformed arena data.
 return {x:Math.max(8,Math.min(W-8,a.x+(a.x<W*.5?1:-1)*slot*18)),y:Math.max(8,Math.min(H-8,a.y))};
}
export function squadPosts(g,pad){
 const t=g?.towers?.find(t=>t.pad===pad);
 return !spawnTower(t)?[]:Array.from({length:SQUAD_SIZE},(_,slot)=>({slot,...squadPost(g,t,slot)}));
}
function allowedRally(g,t,x,y){
 if(!spawnTower(t)||!Number.isFinite(x)||!Number.isFinite(y)||x<14||x>W-14||y<14||y>H-14||D(x,y,t.x,t.y)>rallyRadius(t)**2)return false;
 return !obstruction(g,x,y,10)&&!map(g).pads.some(p=>p.id!==t.pad&&D(x,y,p.x,p.y)<18**2);
}
export function rallyInfo(g,pad){
 const t=g?.towers?.find(v=>v.pad===pad);if(!spawnTower(t))return null;
 const a=rallyAnchor(t);
 return {x:a.x,y:a.y,defaultX:t.ax,defaultY:t.ay,originX:t.x,originY:t.y,range:rallyRadius(t),custom:!!t.rally,editable:playing(g)};
}
export function canRally(g,pad,x,y){
 const t=g?.towers?.find(v=>v.pad===pad);return !!t&&playing(g)&&allowedRally(g,t,x,y);
}
function rallyOrder(g,t){
 for(const u of g.units)if(u.owner===t.id&&!u.heroId&&u.hp>0){
  const a=squadPost(g,t,u.slot??0);
  u.anim=null;
  if(D(u.x,u.y,a.x,a.y)>.01){u.rallyMoving=true;u.pose='run';}
  else{delete u.rallyMoving;u.pose='idle';}
 }
 signal(g,'rally');return true;
}
export function setRally(g,pad,x,y){
 if(!canRally(g,pad,x,y))return false;
 const t=built(g,pad),rounded={x:Math.round(x*10)/10,y:Math.round(y*10)/10};
 if(!allowedRally(g,t,rounded.x,rounded.y))return false;
 if(t.rally&&D(t.rally.x,t.rally.y,rounded.x,rounded.y)<.0025)return false;
 t.rally=rounded;return rallyOrder(g,t);
}
export function resetRally(g,pad){
 const t=g?.towers?.find(v=>v.pad===pad);
 if(!spawnTower(t)||!playing(g)||!t.rally)return false;
 delete t.rally;return rallyOrder(g,t);
}
export function target(g,pad,strategy){
 const t=built(g,pad);if(!playing(g)||!t||!['first','strong','last'].includes(strategy))return false;
 t.target=strategy;return true;
}
export function summonKisa(g,pad){
 if(!canSummonKisa(g)||g.status!=='wave'||g.kisa.cd>0)return false;
 const p=padOf(g,pad);if(!p)return false;
 const [x,y]=anchor(g,p.x,p.y);
 Object.assign(g.kisa,{cd:KISA.cooldown,life:KISA.duration,x,y});
 g.shots.push({x,y,tx:x,ty:y,type:'kisa',life:25});signal(g,'kisa');return true;
}
const REDEPLOY=360,ORDER_PAUSE=210;
function deployedUnit(g,id){return g.units.find(u=>u.heroId===id&&u.hp>0)}
function pointOrder(g,d,p){
 const [ax,ay]=p.heroOnly?[p.x,p.y]:anchor(g,p.x,p.y);
 Object.assign(d,{pad:p.id,x:p.x,y:p.y,ax,ay});
}
const heroTerrain=(g,x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=18&&x<=W-18&&y>=18&&y<=H-18&&!obstruction(g,x,y,13);
export function canHeroAt(g,id,x,y){
 if(!g||!playing(g)||typeof id!=='string'||!heroTerrain(g,x,y))return false;
 return !g.towers.some(t=>D(x,y,t.x,t.y)<30**2)&&
  !g.heroDeploys.some(d=>d.id!==id&&D(x,y,d.x,d.y)<27**2)&&
  !g.units.some(u=>u.hp>0&&u.heroId!==id&&D(x,y,u.x,u.y)<23**2)&&
  !g.enemies.some(e=>e.hp>0&&D(x,y,e.x,e.y)<21**2);
}
function atHeroSite(g,id,x,y,act){
 if(!canHeroAt(g,id,x,y))return false;
 x=Math.round(x*10)/10;y=Math.round(y*10)/10;
 if(!canHeroAt(g,id,x,y))return false;
 const old=g.buildSites,n=(g.plotSerial??0)+1,site='plot-'+n;
 g.buildSites=[...(old??[]),{id:site,x,y,dynamic:true,heroOnly:true}];
 if(!act(site)){if(old)g.buildSites=old;else delete g.buildSites;return false;}
 g.plotSerial=n;return site;
}
export function deployWarriorAt(g,roster,id,x,y){
 return atHeroSite(g,id,x,y,pad=>deployWarrior(g,roster,id,pad));
}
export function moveWarriorAt(g,id,x,y){
 const d=g?.heroDeploys?.find(d=>d.id===id);
 return d&&D(d.x,d.y,x,y)>=1?atHeroSite(g,id,x,y,pad=>moveWarrior(g,id,pad,true)):false;
}
export function deployWarrior(g,roster,id,pad){
 const gate=unlocks(g);
 if(!playing(g)||!roster?.squad.includes(id)||g.heroDeploys.length>=gate.heroSlots||g.heroDeploys.some(v=>v.id===id||v.pad===pad)||g.ticks<(g.heroCooldowns[id]||0))return false;
 const p=padOf(g,pad),h=roster.heroes.find(v=>v.id===id);
 if(!p||!h||!gate.heroes.includes(h.type)||(g.ruleset!==1&&g.heroDeploys.some(v=>v.type===h.type)))return false;
 const fee=g.ruleset===1||g.heroPaid.includes(id)?0:WARRIORS[h.type].deploy;
 if(g.gold<fee||!attachRosterRun(g,roster))return false;
 g.gold-=fee;if(fee)g.heroPaid.push(id);
 const d={id,type:h.type,name:h.name,level:h.level,stats:warriorStats(h),respawnAt:0};
 pointOrder(g,d,p);g.heroDeploys.push(d);materialize(g,d);signal(g,'deploy');return true;
}
function materialize(g,d){
 const m=WARRIORS[d.type];
 g.units.push({id:++g.serial,owner:0,heroId:d.id,heroClass:d.type,heroName:d.name,heroLevel:d.level,type:m.sprite,x:d.x,y:d.y,hp:d.stats.hp,maxHp:d.stats.hp,pose:'idle'});
}
export function moveWarrior(g,id,pad,queueMarch=false){
 const d=g.heroDeploys.find(h=>h.id===id),p=padOf(g,pad),u=deployedUnit(g,id);
 if(!playing(g)||!d||!p||!u||d.pad===pad||d.order||g.heroDeploys.some(v=>v.pad===pad)||g.ticks<(d.readyAt||0))return false;
 pointOrder(g,d,p);pruneSites(g);u.anim=null;
 if(g.status==='ready'&&!queueMarch){u.x=p.x;u.y=p.y;u.pose='idle'}
 else{d.order='move';u.pose='run'}
 signal(g,'hero-move');return true;
}
function removeDeployment(g,d){
 g.heroDeploys=g.heroDeploys.filter(x=>x!==d);
 g.units=g.units.filter(u=>u.heroId!==d.id);
 g.heroCooldowns[d.id]=Math.max(g.heroCooldowns[d.id]||0,g.ticks+REDEPLOY);pruneSites(g);
}
export function withdrawWarrior(g,id){
 const d=g.heroDeploys.find(h=>h.id===id),u=deployedUnit(g,id);
 if(!playing(g)||!d||d.order==='withdraw')return false;
 if(g.status==='ready'||!u){removeDeployment(g,d);if(g.status==='ready')g.heroCooldowns[d.id]=g.ticks;}
 else{d.order='withdraw';d.retreatFrom={x:u.x,y:u.y};u.anim=null;u.pose='run';}
 signal(g,'hero-withdraw');return true;
}
export function ultimateInfo(g,id){
 const d=g.heroDeploys.find(h=>h.id===id),m=d&&ULTIMATES[d.type],u=deployedUnit(g,id),remaining=Math.max(0,(g.heroUltimates[id]||0)-g.ticks);
 const reason=!m?'Не на поле':g.mode!=='survival'&&currentLevel(g)<m.level?'Откроется на уровне '+m.level:
 g.status!=='wave'?'Только во время волны':!u?'Герой восстанавливается':d.order?'Сначала занять позицию':remaining?'Перезарядка':'';
 return {available:!reason,remaining,duration:m?.cooldown||0,name:m?.name||'',reason};
}
export function castUltimate(g,id){
 const d=g.heroDeploys.find(h=>h.id===id),u=deployedUnit(g,id);
 if(!ultimateInfo(g,id).available)return false;
 const m=ULTIMATES[d.type],wind=d.type==='warden'?17:13;
 if(d.type!=='warden'&&d.type!=='kisa'&&!g.enemies.some(e=>e.hp>0&&D(u.x,u.y,e.x,e.y)<=m.range**2))return false;
 if(!g.heroParticipants.includes(id))g.heroParticipants.push(id);
 g.heroUltimates[id]=g.ticks+m.cooldown;
 u.anim=null;u.ultUntil=g.ticks+wind+22;u.pose='ultimate';
 const fx={type:d.type,sourceId:u.id,heroId:id,start:g.ticks,hit:g.ticks+wind,end:g.ticks+wind+22,tx:u.x,ty:u.y};
 g.ultimateQueue.push(fx);
 battleEvent(g,'ultimate','unit',u,null,fx,0,'ultimate-'+d.type);
 signal(g,'ultimate-'+d.type);return true;
}
const challenge=g=>{
 if(!isV2(g))return null;
 const n=currentLevel(g),meta=v2Layouts[g.level].difficulty??{};
 const t=Math.max(0,Math.min(1,(n-4)/87));
 return {hp:(1.02+.22*t)*(meta.hp??1),speed:(1+.042*t)*(meta.speed??1),
  pace:(1-.075*t)*(meta.pace??1),extra:meta.extra??(n>=65?2:n>=25?1:0)};
};
function waveRoutes(g,n){
 const count=routeCount(g),w=v2Layouts[g.level]?.spawnMix;
 const weights=Array.from({length:count},(_,i)=>Math.min(8,Math.max(.05,Number(w?.[i])||1)));
 // Weighted fair schedule: longer weights cannot starve a secondary route.
 const debt=Array(count).fill(0),sum=weights.reduce((a,b)=>a+b,0);
 return ()=>{
  for(let i=0;i<count;i++)debt[i]+=weights[i];
  let k=(n-1)%count;for(let j=1;j<count;j++){const i=(n-1+j)%count;if(debt[i]>debt[k])k=i;}
  debt[k]-=sum;return k;
 };
}
export function startWave(g){
 if(g.status!=='ready'||g.mode!=='survival'&&g.wave>=map(g).waves.length)return false;
 const n=++g.wave,groups=g.mode==='survival'?survivalWave(g.survival,n,g.difficulty):map(g).waves[n-1];
 const boosted=g.mode==='campaign'&&g.ruleset===2&&currentLevel(g)<=7;
 const hard=challenge(g),routed=hard&&routeCount(g)>1,nextRoute=routed?waveRoutes(g,n):null;
 g.queue=[];g.cursor=0;g.waveTick=0;let at=44;
 for(const [group, {type,count,every,delay=0,route:groupRoute}] of groups.entries()){
  at+=Math.round(delay*60);
  const extra=type==='boss'?0:(boosted&&n>1?1:0)+(hard&&n>1?Math.max(0,Math.min(3,hard.extra-Number((group+n)%4===0))):0);
  const pace=(boosted&&n>1?.94:1)*(hard?.pace??1);
  const routeData=v2Layouts[g.level]?.routeGroups?.[n-1]?.[group]??groupRoute;
  const valid=r=>Number.isInteger(r)&&r>=0&&r<routeCount(g),options=(Array.isArray(routeData)?routeData:[routeData]).filter(valid);
  for(let k=0;k<count+extra;k++){
   const route=nextRoute?(options.length?options[k%options.length]:nextRoute()):null;
   g.queue.push({at,type,...(route!==null?{route}:{})});at+=Math.max(1,Math.round(every*pace*60));
  }
 }
 g.status='wave';signal(g,'wave');return true;
}
function spawn(g,entry){
 const {type,route=0}=entry,def=ENEMIES[type],pressure=g.mode==='survival'?1+(g.wave-1)*.115+(g.wave-1)**1.42*.011:1+(g.wave-1)*.059;
 const l=currentLevel(g),tuned=g.mode==='campaign'&&g.ruleset===2&&l<=29;
 const hp=Math.round(def.hp*map(g).health*pressure*(tuned?(l<=3?1.23:l<=7?1.23:l<=10?1.19:1.12):1)*(g.mode==='survival'?DIFFICULTIES[g.difficulty].health:1)*(challenge(g)?.hp??1));
 const [x,y]=pointOnPath(g,0,route);
 g.enemies.push({id:++g.serial,type,x,y,d:0,hp,maxHp:hp,slow:0,held:false,pose:'run',hitUntil:0,...(isV2(g)?{route,routeDistance:pathLength(g,route)}:{})});
}
const advance=e=>e.routeDistance==null?e.d:e.d-e.routeDistance;
function choose(enemies,x,y,range,strategy,air=true,reserved=null){
 let winner,score=-Infinity;
 for(const e of enemies)if(e.hp>0&&(air||!ENEMIES[e.type].flying)&&D(x,y,e.x,e.y)<range**2){
  if(reserved?.get(e.id)>=e.hp)continue;
  const n=strategy==='strong'?e.hp:strategy==='last'?-advance(e):advance(e);
  if(n>score){score=n;winner=e}
 }
 return winner;
}
function battleEvent(g,kind,actor,source,to,anim={},damage=0,type=source.type){
 const {start=g.ticks,hit=g.ticks,end=g.ticks}=anim;
 g.combat.push({seq:++g.combatSeq,kind,actor,sourceId:source.id,targetId:to?.id??anim.targetId??null,type,
  x:source.x,y:source.y,tx:to?.x??anim.tx??source.x,ty:to?.y??anim.ty??source.y,start,hit,end,damage,...(anim.healing?{healing:anim.healing}:{})});
 if(g.combat.length>80)g.combat.splice(0,g.combat.length-80);
}
const damageValue=(e,amount,penetration)=>e?.armorUnit?amount:amount*(1-(ENEMIES[e?.type]?.armor||0)*(1-penetration));
function applyDamage(g,e,amount,penetration,actor,source,anim,type=source.type){
 const take=damageValue(e,amount,penetration);
 const damage=Math.min(e.hp,Math.max(0,take));if(damage<=0)return;
 e.hp-=damage;e.hitUntil=g.ticks+7;
 battleEvent(g,'impact',actor,source,e,anim,damage,type);
 if(e.hp<=0){e.pose='defeat';battleEvent(g,'defeat',actor,source,e,anim,damage,type);}
}
function begin(g,source,e,actor,type,wind,travel,recover,extras){
 const anim={targetId:e.id,tx:e.x,ty:e.y,start:g.ticks,release:g.ticks+wind,hit:g.ticks+wind+travel,end:g.ticks+wind+Math.max(3,recover),travel,type,done:false,...extras};
 source.anim=anim;source.pose='windup';
 battleEvent(g,'windup',actor,source,e,anim,0,type);return anim;
}
function projectile(g,source,e,actor,a){
 if(g.shots.length>=150)return;
 const hit=g.ticks+a.travel, shotAnim={...a,hit,end:Math.max(a.end,hit+2)};
 g.shots.push({id:++g.serial,actor,sourceId:source.id,targetId:e.id,x:source.x,y:source.y,tx:e.x,ty:e.y,type:a.type,life:Math.max(1,a.travel),travel:a.travel,start:g.ticks,hit,end:hit+2,progress:0,power:a.power,pen:a.pen,splash:a.splash,slow:a.slow,...(a.healing?{healing:a.healing}:{})});
 battleEvent(g,'release',actor,source,e,shotAnim,0,a.type);if(!a.healing&&!a.silent)signal(g,a.cue??a.type);
}
function fizzle(g,actor,source,a){battleEvent(g,'miss',actor,source,null,a,0,a.type);}
function resolve(g,source,a,actor,e,valid){
 if(!a.done&&g.ticks>=a.release){
  a.done=true;
  if(!valid){fizzle(g,actor,source,a);source.pose='recover'}
  else if(a.travel){projectile(g,source,e,actor,a);source.pose='attack'}
  else{
   a.hit=g.ticks;battleEvent(g,'hit',actor,source,e,a,0,a.type);
   const ward=actor==='enemy'&&((g.kisa.life>0&&D(e.x,e.y,g.kisa.x,g.kisa.y)<KISA.range**2)?.41:
    (g.ward?.until>g.ticks&&D(e.x,e.y,g.ward.x,g.ward.y)<g.ward.range**2)?.60:e.protectedUntil>g.ticks?.70:1);
   applyDamage(g,e,a.power*(actor==='enemy'?ward:1),a.pen,actor,source,a,a.type);
   if(a.slow)e.slow=Math.max(e.slow||0,a.slow);
   if(a.splash)for(const q of g.enemies)if(q!==e&&q.hp>0&&D(e.x,e.y,q.x,q.y)<a.splash**2){
    applyDamage(g,q,a.power*.26,a.pen,actor,source,a,a.type);if(a.slow)q.slow=Math.max(q.slow,22);
   }
   source.pose='attack';
  }
 }else if(g.ticks>a.release+4)source.pose='recover';
 if(g.ticks>=a.end){source.anim=null;source.pose='idle';}
}
function moveShots(g,enemyIndex,unitIndex){
 const kept=[];
 for(const s of g.shots){
  if(!s.actor){if(--s.life>0)kept.push(s);continue} // pre-upgrade visual-only shots and Kisa FX
  const e=(s.healing?unitIndex:enemyIndex).get(s.targetId),source={id:s.sourceId,x:s.x,y:s.y,type:s.type};
  if(!e||e.hp<=0){
   // A projectile already visible follows its last validated endpoint then
   // expires as a miss, without retargeting or touching any HP.
   s.progress=Math.min(1,(g.ticks-s.start)/s.travel);
   s.life=Math.max(0,s.hit-g.ticks);
   if(s.life>0)kept.push(s);else fizzle(g,s.actor,source,s);
   continue;
  }
  s.tx=e.x;s.ty=e.y;s.progress=Math.min(1,(g.ticks-s.start)/s.travel);s.life=Math.max(0,s.hit-g.ticks);
  if(g.ticks<s.hit){kept.push(s);continue;}
  if(s.healing){
   const amount=Math.min(e.maxHp-e.hp,s.healing);
   if(amount>.01&&!(e.healedUntil>g.ticks)){e.hp+=amount;e.healedUntil=g.ticks+HEAL_RECIPIENT;battleEvent(g,'heal',s.actor,source,e,{...s,healing:amount},0,s.type);signal(g,'heal')}
   continue;
  }
  applyDamage(g,e,s.power,s.pen,s.actor,source,s);
  if(s.slow)e.slow=Math.max(e.slow,s.slow);
  if(s.splash)for(const q of g.enemies)if(q!==e&&q.hp>0&&D(e.x,e.y,q.x,q.y)<s.splash**2){
   applyDamage(g,q,s.power*.48,s.pen,s.actor,source,s);q.slow=Math.max(q.slow,s.slow?Math.floor(s.slow*.78):0);
  }
 }
 g.shots=kept;
}
function shoot(g,t,m,index,reserved){
 const b=spec(t.type,t.branch);
 if(t.cd>0)t.cd--;
 if(t.anim){
  const e=index.get(t.anim.targetId);
  resolve(g,t,t.anim,'tower',e,e?.hp>0&&D(t.x,t.y,e.x,e.y)<(towerRange(m,t.rank,b)+30)**2);
  return;
 }
 if(t.cd>0)return;
 const range=towerRange(m,t.rank,b),area=towerArea(m,t.rank,b);
 const e=choose(g.enemies,t.x,t.y,range,t.target,true,reserved)??(area?choose(g.enemies,t.x,t.y,range,t.target):null);
 if(!e){t.pose='idle';return}
 const wind=b?.wind??(t.type==='archer'?7:t.type==='crystal'?12:16),dist=Math.hypot(t.x-e.x,t.y-e.y);
 const travel=b?.travel??(t.type==='sun'?4:Math.max(5,Math.min(12,Math.round(dist/(b?.flight??(t.type==='archer'?18:16))))));
 const power=towerPower(m,t.rank,b)*(ENEMIES[e.type].flying?towerAir(t.type):1);
 const data={power,pen:towerPenetration(m,t.type,b),splash:area,slow:towerSlow(m,b),...(b?{cue:t.type}:{})};
 begin(g,t,e,'tower',b?.towerSprite??t.type,wind,travel,b?.recover??(t.type==='archer'?8:14),data);
 reserved.set(e.id,(reserved.get(e.id)||0)+damageValue(e,power,data.pen));
 t.cd=towerInterval(m,t.rank,b);
}
function ensureSquad(g,t){
 if(t.squad)return;
 const occupants=g.units.filter(u=>u.owner===t.id&&!u.heroId&&!u.temp&&u.hp>0);
 const slots=[g.ticks+Math.max(0,t.cd??0),g.ticks+SQUAD_STAGGER,g.ticks+2*SQUAD_STAGGER];
 for(const [i,u] of occupants.slice(0,SQUAD_SIZE).entries()){u.slot=i;slots[i]=null;}
 t.squad=slots;
}
function summon(g,t,m){
 ensureSquad(g,t);
 const troop=spec(t.type,t.branch)?.unit??m.unit,kind=UNITS[troop],hp=unitHP(t,kind);
 const occupied=new Set(g.units.filter(a=>a.owner===t.id&&a.hp>0&&!a.heroId&&!a.temp).map(a=>a.slot));
 for(let slot=0;slot<SQUAD_SIZE;slot++){
  if(occupied.has(slot))continue;
  if(t.squad[slot]===null){t.squad[slot]=g.ticks+unitRespawn(kind,t.rank);continue;}
  if(t.squad[slot]>g.ticks)continue;
  const spread=(slot===1?-1:slot===2?1:0)*7;
  g.units.push({id:++g.serial,owner:t.id,slot,type:troop,x:t.x+spread,y:t.y,hp,maxHp:hp,pose:'run',armorUnit:true,rallyMoving:true});
  t.squad[slot]=null;signal(g,'summon');
 }
}
function moveUnit(u,x,y,speed){
 const dx=x-u.x,dy=y-u.y,len=Math.hypot(dx,dy),n=Math.min(len,speed*TICK);
 if(len>.0001){u.x+=dx*n/len;u.y+=dy*n/len}
}
function protectedUnit(g,u,range){
 return g.units.filter(v=>v!==u&&v.hp>0&&v.hp<v.maxHp*.76&&!UNITS[v.type]?.healer&&!v.temp&&D(u.x,u.y,v.x,v.y)<range**2)
   .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id-b.id)[0];
}
function executeUltimates(g,index){
 g.ultimateQueue=g.ultimateQueue.filter(fx=>{
  if(fx.hit>g.ticks)return true;
  const u=g.units.find(v=>v.id===fx.sourceId&&v.hp>0);
  if(!u)return false;
  const m=ULTIMATES[fx.type],type='ultimate-'+fx.type;
  battleEvent(g,'ultimate-impact','unit',u,null,{...fx,tx:u.x,ty:u.y},0,type);
  if(fx.type==='warden'){
   for(const side of [-1,1]){
    const x=Math.max(8,Math.min(592,u.x+side*25)),y=Math.max(8,Math.min(632,u.y+8));
    g.units.push({id:++g.serial,type:'guard',owner:0,temp:true,group:u.heroId,x,y,ax:x,ay:y,hp:52,maxHp:52,pose:'idle',expires:g.ticks+420});
   }
  }else if(fx.type==='ranger'){
   const targets=g.enemies.filter(e=>e.hp>0&&D(u.x,u.y,e.x,e.y)<m.range**2).sort((a,b)=>advance(b)-advance(a)||a.id-b.id).slice(0,4);
   for(const e of targets)projectile(g,u,e,'unit',{...fx,type:'ranger-volley',travel:8,power:27,pen:.18,splash:0,slow:0,silent:true});
  }else if(fx.type==='mystic'){
   for(const e of g.enemies.filter(e=>e.hp>0&&D(u.x,u.y,e.x,e.y)<m.range**2).sort((a,b)=>advance(b)-advance(a)||a.id-b.id).slice(0,7)){
    applyDamage(g,e,23,.86,'unit',u,fx,type);e.slow=Math.max(e.slow,126);
   }
  }else g.ward={x:u.x,y:u.y,range:m.range,until:g.ticks+290};
  return false;
 });
}
function allies(g,index,reserved){
 const contacts=new Map(),removed=new Set();
 for(const d of g.heroDeploys)if(d.order!=='withdraw'&&d.respawnAt<=g.ticks&&!deployedUnit(g,d.id))materialize(g,d);
 const byUnit=new Map(g.units.map(u=>[u.id,u]));
 for(const u of g.units){
  if(u.hp<=0)continue;
  u.armorUnit=true;
  if(u.temp&&u.expires<=g.ticks){u.hp=0;continue}
  const hero=u.heroId?g.heroDeploys.find(h=>h.id===u.heroId):null;
  const t=hero??(u.temp?{ax:u.ax,ay:u.ay,type:'barracks',rank:1,target:'first'}:g.towers.find(v=>v.id===u.owner));
  if(!t){u.hp=0;continue}
  const m=hero?WARRIORS[hero.type]:TOWERS[t.type],kind=hero?m:UNITS[u.type];
  const speed=hero?hero.stats.speed:kind.speed;
  if(hero?.order){
   u.pose='run';moveUnit(u,hero.x,hero.y,speed*(hero.order==='withdraw'?1.13:1));
   if(D(u.x,u.y,hero.x,hero.y)<.1){
    if(hero.order==='withdraw'){removed.add(hero);u.hp=0;}
    else{delete hero.order;hero.readyAt=g.ticks+ORDER_PAUSE;u.pose='idle'}
   }
   continue;
  }
  const post=hero||u.temp?null:squadPost(g,t,u.slot??0);
  const postX=post?.x??t.ax,postY=post?.y??t.ay;
  if(u.rallyMoving&&!hero&&!u.temp){
   u.pose='run';moveUnit(u,postX,postY,speed);
   if(D(u.x,u.y,postX,postY)<.001){delete u.rallyMoving;u.pose='idle';}
   continue;
  }
  if(u.ultUntil>g.ticks){u.pose='ultimate';continue}
  const range=u.temp?65:(hero?m.range:unitRange(m,t.rank,spec(t.type,t.branch))),power=hero?hero.stats.damage:unitPower(kind,t.rank)*(u.temp?.52:squadPower(u.type));
  const reach=kind.reach,cycle=hero?hero.stats.cycle:unitCycle(kind,u.type);
  const wind=hero?hero.stats.wind:kind.wind??(u.type==='hound'?8:u.type==='wisp'?12:11);
  const ranged=!!kind.ranged,air=hero?!!m.flyingTarget:!!kind.flying;
  const body=ranged?17:Math.min(reach,24)+4;
  const bodyTouch=v=>v?.hp>0&&D(u.x,u.y,v.x,v.y)<body**2;
  let nearby;
  for(const candidate of g.enemies)if(bodyTouch(candidate)&&!ENEMIES[candidate.type].flying){
   if(candidate.engagedWith===u.id){nearby=candidate;break;}
   if(!nearby||D(u.x,u.y,candidate.x,candidate.y)<D(u.x,u.y,nearby.x,nearby.y))nearby=candidate;
  }
  // Enemy contact follows actual proximity even during a ranged cast/heal.
  const offerContact=e=>{
   if(!e)return;
   const existing=contacts.get(e.id);
   if(!existing||D(e.x,e.y,u.x,u.y)<D(e.x,e.y,existing.x,existing.y))contacts.set(e.id,u);
  };
  offerContact(nearby);
  const cast=()=>g.units.filter(v=>v!==u&&v.hp>0&&v.hp<v.maxHp*.76&&!UNITS[v.type]?.healer&&!v.temp&&D(u.x,u.y,v.x,v.y)<(kind.healRange??133)**2&&
   !(v.healedUntil>g.ticks)&&!g.shots.some(s=>s.healing&&s.targetId===v.id)&&!g.units.some(h=>h!==u&&h.anim?.healing&&!h.anim.done&&h.anim.targetId===v.id))
   .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id-b.id)[0];
  if(hero&&m.protect&&g.ticks>=(u.protectAt||0)){
   const ally=protectedUnit(g,u,96);
   if(ally){ally.protectedUntil=g.ticks+126;u.protectAt=g.ticks+570;
    battleEvent(g,'shield','unit',u,ally,{hit:g.ticks,end:g.ticks+126},0,'kisa-ward');}
  }
  if(u.anim?.healing){
   const marked=byUnit.get(u.anim.targetId);
   resolve(g,u,u.anim,'unit',marked,marked?.hp>0&&marked.hp<marked.maxHp&&D(u.x,u.y,marked.x,marked.y)<((kind.healRange??133)+12)**2);
   if(u.pose==='attack')u.pose='heal';
   continue;
  }
  if(!u.anim&&kind.healer&&g.ticks>=(u.healAt||0)){
   const wounded=cast();
   if(wounded){
    const strength=squadHeal(t.rank,kind),healWind=kind.healWind??14,healTravel=kind.healTravel??10;
    begin(g,u,wounded,'unit',u.type+'-heal',healWind,healTravel,cycle-healWind,{power:0,pen:0,slow:0,splash:0,healing:strength});
    u.healAt=g.ticks+(kind.healInterval??HEAL_INTERVAL);continue;
   }
  }
  let e=u.anim?index.get(u.anim.targetId):null;
  if(!(e?.hp>0))e=nearby??(ranged?choose(g.enemies,postX,postY,range,hero?'first':t.target,air,reserved):null)??choose(g.enemies,postX,postY,range,hero?'first':t.target,air);
  const touching=e&&D(u.x,u.y,e.x,e.y)<reach**2;
  if(!nearby&&bodyTouch(e))offerContact(e);
  if(touching){
   if(kind.block&&!u.temp&&(!nearby||nearby===e)&&!ENEMIES[e.type].boss&&!ENEMIES[e.type].flying&&!e.heldBy){
    e.held=true;e.heldBy=u.id;
   }
   if(!hero&&unitSlow(kind,u.type))e.slow=Math.max(e.slow,unitSlow(kind,u.type));
  }
  if(u.anim){
   const marked=index.get(u.anim.targetId),valid=marked?.hp>0&&D(u.x,u.y,marked.x,marked.y)<(reach+11)**2;
   if(u.anim.done&&!u.anim.travel&&e&&!touching&&!kind.block)moveUnit(u,e.x,e.y,speed*.45);
   resolve(g,u,u.anim,'unit',marked,valid);continue;
  }
  if(!e){
   u.pose='return';moveUnit(u,postX,postY,speed*.82);
   u.hp=Math.min(u.maxHp,u.hp+(hero?.13:u.temp?0:.37));continue
  }
  if(!touching){u.pose='run';moveUnit(u,e.x,e.y,speed);continue;}
  const type=hero?(hero.type==='kisa'?'kisa-star':hero.type):u.type,travel=ranged?Math.max(5,Math.min(13,Math.round(Math.sqrt(D(u.x,u.y,e.x,e.y))/12))):0;
  const damage=ranged?power:power*cycle*TICK;
  if(hero&&!g.heroParticipants.includes(hero.id))g.heroParticipants.push(hero.id);
  const penetration=hero?(m.splash||m.protect||u.type==='wisp'?.82:.18):unitPen(kind,u.type);
  if(ranged)reserved.set(e.id,(reserved.get(e.id)||0)+damageValue(e,damage,penetration));
  begin(g,u,e,'unit',type,wind,travel,cycle-wind-1,{power:damage,pen:penetration,
   slow:hero&&m.splash?52:hero&&m.protect?40:unitSlow(kind,u.type),splash:hero&&m.splash?31:unitArea(kind,u.type),
   ...(!hero&&t.branch?{cue:TOWERS[t.type].unit}:{})});
 }
 for(const d of removed)removeDeployment(g,d);
 return contacts;
}
const leaving=(g,u)=>Boolean(u?.rallyMoving||u?.heroId&&g.heroDeploys.find(d=>d.id===u.heroId)?.order);
const rangedActor=u=>u&&(u.heroId?!!WARRIORS[u.heroClass]?.ranged:!!UNITS[u.type]?.ranged);
function engaged(e,u){
 if(u?.hp>0){e.engagedWith=u.id;e.engageX=u.x;e.engageY=u.y;}
 else{delete e.engagedWith;delete e.engageX;delete e.engageY;}
}
function enemyAttack(g,e,m,unitIndex,contact,claims){
 const close=u=>u?.hp>0&&!leaving(g,u)&&D(e.x,e.y,u.x,u.y)<(rangedActor(u)?25:36)**2&&
  (!claims.has(u.id)||claims.get(u.id)===e.id);
 const claim=u=>{claims.set(u.id,e.id);engaged(e,u);};
 const holdCapable=!m.flying&&!m.boss;
 const pin=unitIndex.get(e.heldBy);
 if(e.anim){
  const a=e.anim,u=unitIndex.get(a.targetId);
  if(!close(u)){
   if(!a.done)fizzle(g,'enemy',e,a);
   e.anim=null;e.pose=close(pin)?'idle':'run';engaged(e,close(pin)?pin:null);return false;
  }
  claim(u);
  resolve(g,e,a,'enemy',u,true);
  if(u.hp<=0)engaged(e,null);
  return holdCapable&&u.hp>0;
 }
 const opponent=close(pin)?pin:contact;
 if(!close(opponent)){e.pose='run';engaged(e,null);return false}
 claim(opponent);
 const cycle=m.boss?37:30,wind=m.boss?15:10;
 begin(g,e,opponent,'enemy',e.type,wind,0,cycle-wind,{power:m.attack*cycle*TICK,pen:1,splash:0,slow:0});
 return holdCapable;
}
function stepOne(g){
 if(g.status!=='wave')return;
 g.ticks++;g.waveTick++;
 if(g.kisa.cd>0)g.kisa.cd--;
 if(g.kisa.life>0)g.kisa.life--;
 while(g.queue[g.cursor]?.at<=g.waveTick)spawn(g,g.queue[g.cursor++]);
 const index=new Map(g.enemies.map(e=>[e.id,e]));
 executeUltimates(g,index);
 moveShots(g,index,new Map(g.units.map(u=>[u.id,u])));
 if(g.ward?.until<=g.ticks)g.ward=null;
 const reserved=new Map();
 for(const p of g.shots)if(p.actor&&!p.healing)reserved.set(p.targetId,(reserved.get(p.targetId)||0)+damageValue(index.get(p.targetId),p.power,p.pen));
 for(const source of [...g.towers,...g.units])if(source.anim&&!source.anim.done&&!source.anim.healing)reserved.set(source.anim.targetId,(reserved.get(source.anim.targetId)||0)+damageValue(index.get(source.anim.targetId),source.anim.power,source.anim.pen));
 for(const e of g.enemies){e.held=false;delete e.heldBy;}
 for(const t of g.towers){const m=TOWERS[t.type];if(m.form==='summon')summon(g,t,m);else shoot(g,t,m,index,reserved)}
 const contacts=allies(g,index,reserved),unitIndex=new Map(g.units.map(u=>[u.id,u]));
 // Existing in-range clashes get priority, one active ground opponent per
 // fighter. An adjacent enemy may walk past a defender already occupied.
 const claims=new Map();
 for(const e of g.enemies){
  const u=unitIndex.get(e.anim?.targetId);
  if(e.hp>0&&u?.hp>0&&!u.rallyMoving&&!claims.has(u.id)&&D(e.x,e.y,u.x,u.y)<(rangedActor(u)?25:36)**2)claims.set(u.id,e.id);
 }
 const alive=[],speedFactor=g.mode==='survival'?DIFFICULTIES[g.difficulty].speed*(1+Math.min(.30,(g.wave-1)*.011)):challenge(g)?.speed??1;
 for(const e of g.enemies){
  const m=ENEMIES[e.type];
  if(e.hp<=0){g.gold+=m.reward;g.kills++;signal(g,'kill');continue}
  if(m.regen)e.hp=Math.min(e.maxHp,e.hp+m.regen*TICK);
  if(m.heal&&(g.waveTick+e.id)%90===0){
   for(const q of g.enemies)if(q.hp>0&&q!==e&&D(e.x,e.y,q.x,q.y)<73**2)q.hp=Math.min(q.maxHp,q.hp+q.maxHp*.063);
  }
  if(g.kisa.life>0&&!m.flying&&D(e.x,e.y,g.kisa.x,g.kisa.y)<KISA.range**2)e.slow=Math.max(e.slow,4);
  const inMelee=enemyAttack(g,e,m,unitIndex,contacts.get(e.id),claims),blocker=unitIndex.get(e.heldBy);
  // The exact same path coordinate remains while physically intercepted.
  // Enemy attack animation also stops during a real ground melee exchange,
  // not for normal ranged fire or during flight. A corpse cannot block.
  const pinned=blocker?.hp>0&&(!claims.has(blocker.id)||claims.get(blocker.id)===e.id);
  if(pinned&&!claims.has(blocker.id))claims.set(blocker.id,e.id);
  if(!pinned){e.held=false;delete e.heldBy;}
  const drag=pinned||inMelee?0:e.slow?(m.boss?.75:.52):1;
  e.d+=m.speed*drag*speedFactor*TICK;if(e.slow>0)e.slow--;
  [e.x,e.y]=pointOnPath(g,e.d,e.route??0);
  if(e.d>=pathLength(g,e.route??0)){g.lives=Math.max(0,g.lives-m.impact);signal(g,'leak')}else alive.push(e);
 }
 g.enemies=alive;
 for(const u of g.units)if(u.hp<=0&&u.heroId){const h=g.heroDeploys.find(d=>d.id===u.heroId);if(h?.order==='withdraw')removeDeployment(g,h);
  else if(h){delete h.order;h.respawnAt=g.ticks+480;}}
 g.units=g.units.filter(u=>u.hp>0);
 if(g.lives<=0){g.status='lost';signal(g,'lost');return;}
 if(g.cursor>=g.queue.length&&!g.enemies.length){
  // Do not snap a walking hero when the last enemy falls. Movement pauses
  // during the breather, with the same physical position and target saved.
  g.units=g.units.filter(u=>!u.temp);
  g.units.forEach(u=>{u.pose=u.rallyMoving||g.heroDeploys.some(d=>d.id===u.heroId&&d.order)?'run':'idle';u.hp=u.maxHp;u.anim=null;delete u.ultUntil;delete u.protectedUntil;delete u.healedUntil});
  g.ward=null;g.ultimateQueue=[];
  g.towers.forEach(t=>{t.pose='idle';t.anim=null});g.shots=[];
  g.cleared=g.wave;
  const won=g.mode!=='survival'&&g.wave>=map(g).waves.length;
  g.status=won?'won':'ready';if(!won)g.gold+=38+g.wave*7;
  signal(g,won?'won':'clear');
 }
}
export function step(g,n=1){
 for(let i=0;i<Math.min(3600,n|0)&&g.status==='wave';i++)stepOne(g);
 return g;
}
export function restore(raw){
 const g=typeof raw==='string'?(()=>{try{return JSON.parse(raw)}catch{return null}})():raw;
 if(!g||g.version!==VERSION||!CAMPAIGN[g.level]||!['ready','wave','won','lost'].includes(g.status))return null;
 if(g.mode!=null&&!['campaign','survival'].includes(g.mode))return null;
 if(g.mode==='survival'&&(!SURVIVAL_MAPS[g.survival]||SURVIVAL_MAPS[g.survival].level!==g.level||!Object.hasOwn(DIFFICULTIES,g.difficulty)||g.status==='won'))return null;
 if(![g.gold,g.lives,g.wave,g.ticks,g.waveTick,g.cursor,g.serial].every(x=>Number.isSafeInteger(x)&&x>=0)||g.mode!=='survival'&&g.wave>baseInfo(g).waves.length)return null;
 if(![g.towers,g.units,g.enemies,g.shots,g.events,g.queue].every(Array.isArray)||g.towers.length>BUILD_LIMIT||g.units.length>BUILD_LIMIT*SQUAD_SIZE+10||g.enemies.length>260||g.queue.length>260)return null;
 if(g.layoutVersion!=null&&g.layoutVersion!==1&&!isV2(g))return null;
 if(g.buildSites!=null){
  if(!Array.isArray(g.buildSites)||g.buildSites.length>BUILD_LIMIT+3||!Number.isSafeInteger(g.plotSerial)||g.plotSerial<0)return null;
  const ids=new Set();
  for(const p of g.buildSites){
   if(!(p?.dynamic===true)||typeof p.id!=='string'||!/^plot-[1-9][0-9]*$/.test(p.id)||Number(p.id.slice(5))>g.plotSerial||ids.has(p.id)||(p.heroOnly?!heroTerrain(g,p.x,p.y):terrainReason(g,p.x,p.y)))return null;
   ids.add(p.id);
  }
 }
 const validRoute=v=>v==null||Number.isInteger(v)&&v>=0&&v<routeCount(g);
 if(g.towers.some(t=>!Object.hasOwn(TOWERS,t.type)||!padOf(g,t.pad)||
    (!!padOf(g,t.pad).dynamic&&(padOf(g,t.pad).heroOnly||t.x!==padOf(g,t.pad).x||t.y!==padOf(g,t.pad).y))||!Number.isInteger(t.rank)||t.rank<1||t.rank>3||(t.branch!=null&&(t.rank===1||!spec(t.type,t.branch))))
   ||g.enemies.some(e=>!Object.hasOwn(ENEMIES,e.type)||!validRoute(e.route)||(e.routeDistance!=null&&e.routeDistance!==pathLength(g,e.route??0))||![e.x,e.y,e.d,e.hp,e.maxHp].every(Number.isFinite))
   ||g.units.some(u=>!Object.hasOwn(UNITS,u.type)||![u.x,u.y,u.hp,u.maxHp].every(Number.isFinite))
   ||g.queue.some(v=>!Object.hasOwn(ENEMIES,v.type)||!validRoute(v.route)||!Number.isSafeInteger(v.at)||v.at<0)
   ||!g.kisa||![g.kisa.x,g.kisa.y,g.kisa.cd,g.kisa.life].every(Number.isFinite))return null;
 const game=JSON.parse(JSON.stringify(g));
 game.mode??='campaign';game.cleared??=Math.max(0,game.wave-(['wave','lost'].includes(game.status)?1:0));game.runId??=0;game.kills??=0;
 if(!Number.isSafeInteger(game.eventSeq))game.eventSeq=0;
 if(!Number.isSafeInteger(game.combatSeq))game.combatSeq=0;
 game.combat=Array.isArray(game.combat)?game.combat.slice(-80):[];
 if(game.heroDeploys!=null&&(!Array.isArray(game.heroDeploys)||game.heroDeploys.length>3||game.heroDeploys.some(d=>!Object.hasOwn(WARRIORS,d.type)||!padOf(game,d.pad)||!d.stats||![d.x,d.y,d.ax,d.ay,d.stats.hp,d.stats.speed,d.stats.damage,d.stats.cycle,d.stats.wind,d.respawnAt].every(Number.isFinite))))return null;
 // Legacy saves never receive a rally property; valid optional orders round-trip.
 for(const t of game.towers)if(t.rally!=null&&!allowedRally(game,t,t.rally.x,t.rally.y))delete t.rally;
 for(const u of game.units)if(Object.hasOwn(u,'rallyMoving')&&(u.rallyMoving!==true||u.heroId||u.temp||!game.towers.some(t=>t.id===u.owner&&spawnTower(t))))delete u.rallyMoving;
 for(const t of game.towers){
  if(!spawnTower(t))continue;
  const owned=game.units.filter(u=>u.owner===t.id&&!u.heroId&&!u.temp&&u.hp>0);
  if(owned.length>SQUAD_SIZE)return null;
  if(t.squad!=null){
   if(!Array.isArray(t.squad)||t.squad.length!==SQUAD_SIZE||t.squad.some(n=>n!==null&&(!Number.isSafeInteger(n)||n<0)))return null;
   const slots=new Set();
   for(const u of owned){
    if(!Number.isInteger(u.slot)||u.slot<0||u.slot>=SQUAD_SIZE||slots.has(u.slot)||t.squad[u.slot]!==null)return null;
    slots.add(u.slot);
   }
  }else if(owned.length){ensureSquad(game,t);}
 }
 game.heroDeploys??=[];pruneSites(game);
 game.ruleset??=1;
 for(const d of game.heroDeploys)if(d.type==='warden'&&/^Руна(?: [0-9]+)?$/.test(d.name))d.name=d.name.replace('Руна','Свят');
 for(const u of game.units)if(u.heroClass==='warden'&&/^Руна(?: [0-9]+)?$/.test(u.heroName))u.heroName=u.heroName.replace('Руна','Свят');
 function ticks(raw){return Object.fromEntries(Object.entries(raw&&typeof raw==='object'?raw:{}).filter(([id,n])=>/^warrior-[1-9][0-9]{0,8}$/.test(id)&&Number.isSafeInteger(n)&&n>=0).slice(0,12))}
 const ids=v=>[...new Set(Array.isArray(v)?v.filter(id=>typeof id==='string'&&/^warrior-[1-9][0-9]{0,8}$/.test(id)):[])].slice(0,12);
 game.heroCooldowns=ticks(game.heroCooldowns);game.heroUltimates=ticks(game.heroUltimates);
 game.heroPaid=ids(game.heroPaid??game.heroDeploys.map(h=>h.id));game.heroParticipants=ids(game.heroParticipants);
 game.ward=game.ward&&[game.ward.x,game.ward.y,game.ward.range,game.ward.until].every(Number.isFinite)?game.ward:null;
 game.ultimateQueue=Array.isArray(game.ultimateQueue)?game.ultimateQueue.filter(v=>v&&Object.hasOwn(ULTIMATES,v.type)&&Number.isSafeInteger(v.sourceId)&&[v.start,v.hit,v.end,v.tx,v.ty].every(Number.isFinite)).slice(0,3):[];
 return game;
}
