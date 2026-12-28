// Additive strategic progression: purely game-day driven, no real-world timer.
import * as E from '../engine.js?asset=64dacb4c0a7d67ad002d369181a8475985dd40f4930bc406dee32d51a6cedc05';
import * as G from './nav.js';
export const EXPANSION_VERSION=1, MOB_CAP=7, SCHOOL_NAMES={melee:'Школа клинка',ranged:'Школа стрелков',arcane:'Башня стихий',defense:'Школа защиты',assassin:'Гильдия теней',support:'Храм света'};
export function calendar(day){return {day,weekday:(day-1)%7+1,week:Math.floor((day-1)/7)+1,month:Math.floor((day-1)/28)+1,monthWeek:Math.floor((day-1)%28/7)+1}}
export const BUILDINGS={
 hall2:{name:'Замок II · Каменная цитадель',cost:{gold:160,iron:2,stone:3},days:3,required:['hall1']},
 hall3:{name:'Замок III · Великая крепость',cost:{gold:260,iron:4,stone:5},days:5,required:['hall2']},
 ...Object.fromEntries(E.TREES.map(t=>['school-'+t.id,{name:SCHOOL_NAMES[t.id],cost:{gold:90,iron:1,stone:1},days:2,required:['hall1'],school:t.id}])),
 ...Object.fromEntries([1,2,3,4,5].map(level=>['mage-guild-'+level,{name:'Гильдия магов '+['','I','II','III','IV','V'][level],days:level+1,cost:{gold:80+level*45,iron:level,stone:level+1},required:level===1?['hall1']:['mage-guild-'+(level-1),...(level>=4?['hall3']:level>=3?['hall2']:[])],mageGuild:level}]))
};
const THEMES=[
 {name:'Лесные разбойники',keys:['000010','100000','010000','100010','010010'],slot:12},
 {name:'Бродячие наёмники',keys:['100000','000100','010000','200100','020000'],slot:13},
 {name:'Изгнанные чародеи',keys:['001000','000001','010000','002000','001001'],slot:14}
];
const rngNext=w=>((w.expansion.rng=(Math.imul(w.expansion.rng,1664525)+1013904223)>>>0)/4294967296);
export function migrate(s){const w=s.world;if(w.expansion?.version===EXPANSION_VERSION)return false;
 w.expansion={version:EXPANSION_VERSION,rng:((w.seed||2711)^0x3AC40351)>>>0,nextMob:1,lastWeek:calendar(w.day).week,lastMonth:calendar(w.day).month,mobs:[],towns:{},courses:[],completed:[]};return true}
export function townProgress(s,id){return s.world.expansion.towns[id]||{built:['hall1'],construction:null}}
function mutableTown(s,id){return s.world.expansion.towns[id]??=( {built:['hall1'],construction:null} )}
export const priceText=cost=>Object.entries(cost).filter(([,v])=>v).map(([k,v])=>v+({gold:' зол.',iron:' жел.',stone:' кам.'}[k])).join(' + ');
export function affordable(s,cost){return Object.entries(cost).every(([k,v])=>s.world.stock[k]>=v)}
function charge(s,cost){for(const [k,v] of Object.entries(cost))s.world.stock[k]-=v}
export function buildInfo(s,id,key){const b=BUILDINGS[key],t=townProgress(s,id);if(!b)return {ok:false,reason:'Неизвестное здание'};
 if(s.world.owners[id]!=='player')return {ok:false,reason:'Нужен собственный город'};if(t.lastBuildDay===s.world.day)return {ok:false,reason:'Сегодня уже начали строительство'};if(t.built.includes(key))return {ok:false,reason:'Построено'};if(t.construction)return {ok:false,reason:'Идёт строительство'};
 if(!b.required.every(k=>t.built.includes(k)))return {ok:false,reason:'Требуется '+b.required.map(k=>BUILDINGS[k]?.name||'Замок I').join(', ')};
 if(!affordable(s,b.cost))return {ok:false,reason:'Недостаточно ресурсов'};return {ok:true,reason:''}}
export function startBuild(s,id,key){if(!buildInfo(s,id,key).ok)return false;let b=BUILDINGS[key],t=mutableTown(s,id);charge(s,b.cost);t.lastBuildDay=s.world.day;t.construction={key,started:s.world.day,finish:s.world.day+b.days,cost:{...b.cost}};return true}
export function mageGuildLevel(s,id){const t=townProgress(s,id);let level=0;for(let i=1;i<=5;i++){if(!t.built.includes('mage-guild-'+i))break;level=i}return level}
export function guildMembers(s){const leader=E.activeLeader(s.roster);if(!leader||leader.dead||leader.heroStatus==='tavern')return [];return E.battleParty(s.roster).filter(u=>u&&!u.dead&&!u.training&&!u.undead&&!u.illusion&&!u.summoned&&!u.wild&&u.heroStatus!=='tavern')}
export function guildStudyInfo(s,id,u,a){const spec=E.GUILD_SPELLS[a],t=townProgress(s,id),elig=E.guildEligibility(u,a),cost={gold:spec?25+spec.level*25:0};let reason='';if(!spec)reason='Неизвестное заклинание';else if(s.world.owners[id]!=='player')reason='Нужен союзный город';else if(!guildMembers(s).includes(u))reason='Боец не входит в дружину вошедшего героя';else if(!elig.ok)reason=elig.reason;else if(E.guildLearned(u,a))reason='Уже изучено';else if(mageGuildLevel(s,id)<spec.level)reason='Нужна гильдия '+['','I','II','III','IV','V'][spec.level];else if(t.guildStudyDay===s.world.day)reason='Гильдия уже обучала сегодня';else if(!affordable(s,cost))reason='Недостаточно золота';return {ok:!reason,reason,cost}}
export function guildStudy(s,id,u,a){const info=guildStudyInfo(s,id,u,a);if(!info.ok||!E.learnGuildSpell(u,a))return false;charge(s,info.cost);mutableTown(s,id).guildStudyDay=s.world.day;return true}
export function schoolInfo(s,id,tree,u){const t=townProgress(s,id),rank=(u?.skills?.[tree]||0)+1,cost={gold:45+rank*25},days=rank+1,def=E.TREES.find(x=>x.id===tree);let reason='';
 if(!def||!u)reason='Выберите бойца';
 else if(u.dead||u.undead||u.training||u.heroStatus==='tavern'||u.id===s.roster.leaderId||s.roster.squads?.[u.id]?.followers?.length||E.squadOwner(s.roster,u.id))reason='Боец недоступен';
 else if(rank>3||E.totalSkills(u)>=6)reason='Достигнут предел';
 else if(!t.built.includes('school-'+tree))reason='Школа не построена';
 else if(rank>=2&&!t.built.includes('hall'+rank))reason='Нужен замок '+rank;
 else if(s.world.expansion.courses.some(c=>c.city===id&&c.tree===tree))reason='В школе уже есть ученик';
 else if(!affordable(s,cost))reason='Недостаточно золота';
 return {ok:!reason,reason,rank,cost,days,skill:def?.skills[rank-1]?.[0]}}
export function enroll(s,id,tree,u){let info=schoolInfo(s,id,tree,u);if(!info.ok)return false;
 if(s.roster.team.includes(u.id)&&!E.toggleFollower(s.roster,u.id))return false;
 charge(s,info.cost);const course={city:id,tree,unit:u.id,rank:info.rank,started:s.world.day,finish:s.world.day+info.days,cost:info.cost};
 s.world.expansion.courses.push(course);u.training={kind:'school',city:id,tree,started:(s.world.day)*86400000,ends:Number.MAX_SAFE_INTEGER};return true}
export function cancelCourse(s,id,unit){const i=s.world.expansion.courses.findIndex(c=>c.city===id&&c.unit===unit);if(i<0)return false;
 const c=s.world.expansion.courses[i],u=E.findRosterUnit(s.roster,unit);if(u?.training?.kind==='school')u.training=null;
 s.world.expansion.courses.splice(i,1);return true}
export function completeDay(s,log){const w=s.world,x=w.expansion;
 for(const [id,t] of Object.entries(x.towns)){if(t.construction&&w.day>=t.construction.finish){const b=t.construction;if(w.owners[id]==='player'){if(!t.built.includes(b.key))t.built.push(b.key);log(BUILDINGS[b.key].name+' построено.')}t.construction=null}}
 for(const c of [...x.courses]){if(w.day<c.finish)continue;let u=E.findRosterUnit(s.roster,c.unit),ok=false;
 if(u&&!u.dead&&u.training?.kind==='school'&&u.skills[c.tree]+1===c.rank&&E.totalSkills(u)<6&&w.owners[c.city]==='player'){
   u.training=null;u.xp=Math.max(u.xp,(E.totalSkills(u)+1)*E.XP_STEP);ok=E.learn(u,c.tree);
 }else if(u?.training?.kind==='school')u.training=null;
 x.courses=x.courses.filter(q=>q!==c);x.completed.unshift({...c,success:ok});x.completed=x.completed.slice(0,30);
 log((u?.name||'Ученик')+(ok?' освоил '+E.TREES.find(t=>t.id===c.tree).skills[c.rank-1][0]+'; вернулся в резерв.':' не завершил обучение.'));
 }
}
const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
// Only interior, broad grassy clearings, separated from sites, road network,
// other neutral groups and occupied cells. No mob ever autonomously attacks.
function safeCell(p,occupied,sites){if(!G.valid(p)||G.terrain(p)!=='g'||p.x<2||p.y<2||p.x>=G.COLS-2||p.y>=G.ROWS-2)return false;
 if(sites.some(q=>distance(p,q)<4)||occupied.some(q=>distance(p,q)<3))return false;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(G.terrain({x:p.x+dx,y:p.y+dy})!=='g')return false;
 return true}
export function spawnGroups(s,sites,count=2){const w=s.world,x=w.expansion,candidates=[];
 const occupied=[w.cell,...w.rivals.filter(r=>!r.rest).map(r=>r.cell),...x.mobs.map(m=>m.cell)].filter(G.valid);
 for(let y=2;y<G.ROWS-2;y++)for(let xx=2;xx<G.COLS-2;xx++){let p={x:xx,y};if(safeCell(p,occupied,sites))candidates.push(p)}
 for(let i=0;i<count&&x.mobs.length<MOB_CAP;i++){let opts=candidates.filter(p=>safeCell(p,occupied,sites));if(!opts.length)break;
 const cell=opts[Math.floor(rngNext(w)*opts.length)],theme=THEMES[Math.floor(rngNext(w)*THEMES.length)],month=calendar(w.day).month,tier=Math.min(3,1+Math.floor((month-1)/1)+(rngNext(w)<.23?1:0));
 const size=Math.min(5,1+tier),keys=Array.from({length:size},(_,j)=>theme.keys[(j+Math.floor(rngNext(w)*(tier===1?3:theme.keys.length)))%(tier===1?3:theme.keys.length)]);
 x.mobs.push({id:'neutral-'+x.nextMob++,name:theme.name,cell:{...cell},tier,slot:theme.slot,keys,spawned:w.day,reward:{gold:45+25*tier,iron:tier>=2?1:0,stone:tier>=3?1:0}});occupied.push(cell);
 }
}
export function worldTick(s,sites,log){const w=s.world,x=w.expansion,c=calendar(w.day);
 for(let m of x.mobs){let occupied=[w.cell,...w.rivals.filter(r=>!r.rest).map(r=>r.cell),...x.mobs.filter(q=>q!==m).map(q=>q.cell)].filter(G.valid),opts=G.DIR.map(d=>G.add(m.cell,d)).filter(p=>safeCell(p,occupied,sites)&&Number.isFinite(G.stepCost(m.cell,p)));
  if(opts.length&&rngNext(w)<.42)m.cell={...opts[Math.floor(rngNext(w)*opts.length)]};}
 if(c.week>x.lastWeek){x.lastWeek=c.week;const before=x.mobs.length;spawnGroups(s,sites,3);log('Неделя '+c.week+' · новых отрядов: '+(x.mobs.length-before)+'.');}
 if(c.month>x.lastMonth){x.lastMonth=c.month;log('Месяц '+c.month+' · на границах появляются более опытные нейтралы.');}
}
