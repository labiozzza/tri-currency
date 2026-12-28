import * as E from '../engine.js?asset=64dacb4c0a7d67ad002d369181a8475985dd40f4930bc406dee32d51a6cedc05';
import {aiStep} from './battle.js?asset=ad8942eb0d6819f7db8d60dfde65ae8765c826b41bff4a5ba85cdaa39aa411fb';
import * as G from './nav.js';
import * as X from './expansion.js?asset=ee0523f8fd57f484a3083db4d2f30641d76ce31e736a31189b5977cd93180ced';
export {X};
export {G};
export const VERSION=1, SAVE='normis-strategy-prototype-v1';
export const NODES=[
 {id:'haven',name:'Заречье',kind:'city',x:260,y:560,initial:'player',desc:'Укреплённый торговый город.'},
 {id:'wood',name:'Лесная застава',kind:'pass',x:310,y:335},
 {id:'mine',name:'Железный рудник',kind:'mine',x:475,y:215,initial:'neutral',income:{iron:2},enemies:['100000','010000','000100']},
 {id:'ford',name:'Каменный брод',kind:'bridge',x:590,y:410},
 {id:'stone',name:'Каменоломня',kind:'quarry',x:715,y:560,initial:'neutral',income:{stone:2},enemies:['100100','010000','000010']},
 {id:'west',name:'Вороньи Врата',kind:'city',x:770,y:160,initial:'raven',income:{gold:65},enemies:['200100','020000','100001','001000']},
 {id:'march',name:'Перепутье',kind:'pass',x:930,y:365},
 {id:'east',name:'Солнечный Дол',kind:'city',x:1080,y:560,initial:'sun',income:{gold:65},enemies:['110000','020000','000002','200010']},
 {id:'camp',name:'Заброшенное святилище',kind:'ruin',x:1020,y:190,initial:'neutral',income:{gold:25},enemies:['002000','000100','010000']},
 {id:'grove',name:'Берёзовая роща',kind:'pass',x:465,y:650}
];
export const EDGES=[['haven','wood',1],['wood','mine',2],['wood','ford',1],['mine','west',2],['west','ford',1],['ford','stone',2],['stone','east',1],['stone','grove',1],['grove','haven',1],['ford','march',1],['march','east',1],['march','camp',2],['camp','west',2]];
export const node=id=>NODES.find(n=>n.id===id);
export const OWNERS={player:'Вольная дружина',neutral:'Независимые',raven:'Воронье братство',sun:'Союз Солнца'};
export const DAY_MS=86400000;
const EPOCH=Date.UTC(2030,0,1);
export function seeded(seed=123456){let x=seed>>>0;return ()=>((x=(Math.imul(1664525,x)+1013904223)>>>0)/4294967296)}
worldSchema();
function worldSchema(){if(new Set(NODES.map(n=>n.id)).size!==NODES.length)throw Error('duplicate map node');}
export function create(seed=2711){
 const rng=seeded(seed), roster=E.newState(rng);roster.roster=roster.roster.slice(0,9);roster.next=9;roster.team=roster.roster.slice(0,5).map(u=>u.id);E.migrateHeroes(roster);E.migrateArtifacts(roster);E.selectLeader(roster,roster.heroes[0].id);
 const s={schema:VERSION,roster,world:{day:1,position:'haven',moves:3,condition:4,stock:{gold:240,iron:1,stone:1},owners:Object.fromEntries(NODES.filter(n=>n.initial).map(n=>[n.id,n.initial])),rivalBattles:[],rivals:[{owner:'raven',name:'Варяг Ратмир',at:'west',route:['west','mine','wood','ford','west'],step:0},{owner:'sun',name:'Капитан Мирена',at:'east',nextPatrol:3,route:['east','stone','ford','march','east'],step:0}],visit:{},log:['Век Раскола: дружины защищают поселения в обмен на содержание.'],pending:null,lastBattle:null,serial:0,seed}};migrateGrid(s);X.migrate(s);X.spawnGroups(s,NODES.map(n=>siteCell(n.id)),3);return s;
}
export const now=s=>EPOCH+s.world.day*DAY_MS;
export function log(s,msg){s.world.log.unshift(msg);s.world.log=s.world.log.slice(0,35)}
export const siteCell=id=>{const n=node(id);return n?G.grid(n.x,n.y):null};
export function footprint(id){let n=node(id),p=siteCell(id);if(!n||n.kind==='bridge')return [];if(n.kind==='city')return [p,{x:p.x-1,y:p.y},{x:p.x+1,y:p.y}].filter(G.valid);if(n.kind==='mine'||n.kind==='quarry')return [p,{x:p.x,y:p.y-1}].filter(G.valid);return [p]}
const solidSites=()=>new Set(NODES.flatMap(n=>footprint(n.id).map(G.key)));
function siteApproaches(id,blocked){let n=node(id),tile=siteCell(id);if(!n||!tile)return [];if(n.kind==='bridge')return G.passable(tile,blocked)?[tile]:G.approaches(tile,blocked);const m=new Map();for(const p of footprint(id))for(const q of G.approaches(p,blocked))m.set(G.key(q),q);return [...m.values()]}
const aliveParty=s=>E.battleParty(s.roster).filter(u=>!u.dead);
export function slowSpeed(s){let party=aliveParty(s);return party.length?Math.max(1,Math.min(...party.map(u=>E.stats(u).move))):1}
export const budgetFor=(speed,condition=4)=>Math.floor((96+12*Math.max(1,speed))*(.8+.05*Math.max(0,Math.min(4,condition))));
export function movementBudget(s){return budgetFor(slowSpeed(s),s.world.condition)}
export function blockers(s,who='player'){const blocked=solidSites();if(who!=='player'&&G.valid(s.world.cell))blocked.add(G.key(s.world.cell));for(const r of s.world.rivals||[])if(r.owner!==who&&!r.rest&&G.valid(r.cell))blocked.add(G.key(r.cell));for(const m of s.world.expansion?.mobs||[])if(G.valid(m.cell))blocked.add(G.key(m.cell));return blocked}
function atSite(s,id,from=s.world.cell,who='player'){const tile=siteCell(id);if(!tile||!G.valid(from))return false;return siteApproaches(id,blockers(s,who)).some(p=>G.eq(p,from))}
function spawnNear(s,id,who='player'){const tile=siteCell(id)||siteCell('haven'),blocked=blockers(s,who);const opts=siteApproaches(id,blocked);return opts.sort((a,b)=>(G.terrain(a)==='r'?0:1)-(G.terrain(b)==='r'?0:1)||a.y-b.y||a.x-b.x)[0]||G.nearestOpen(tile,blocked)}
const squadKeys={sun:['200100','020000','000002','110000'],raven:['200100','010100','001001','020000']};
function rivalBase(s,r){const rng=seeded(s.world.seed+(r.owner==='sun'?991:512));return squadKeys[r.owner].map((key,i)=>{const u=E.makeUnit(i,rng,r.owner);u.skills=E.vectorSkills(key);u.xp=[...key].reduce((n,c)=>n+Number(c),0)*E.XP_STEP;return u})}
function migrateGrid(s){
 const w=s.world;if(w.gridVersion===2){if(w.route)w.route.active=false;return s;}
 const oldMoves=Math.max(0,Math.min(3,Number(w.moves)||0));w.gridVersion=2;w.cell=spawnNear(s,w.position||'haven');w.maxMoves=movementBudget(s);w.moves=Math.floor(w.maxMoves*oldMoves/3);w.travelWear=0;w.route=null;
 for(const r of w.rivals||[]){r.cell=spawnNear(s,r.at||r.route[0],r.owner);r.speed=Math.max(1,Math.min(...rivalBase(s,r).map(u=>E.stats(u).move)));r.maxMoves=budgetFor(r.speed);r.moves=r.maxMoves;r.lastPath=[];}
 if(w.pending){w.pending.originCell={...w.cell};w.pending.approachCell=spawnNear(s,w.pending.id);}
 return s;
}
export function validate(s){const w=s?.world;return !!(s&&s.schema===VERSION&&w&&Number.isInteger(w.day)&&w.day>0&&Number.isInteger(w.moves)&&w.moves>=0&&((w.gridVersion===2&&G.valid(w.cell)&&Number.isInteger(w.maxMoves)&&w.moves<=w.maxMoves&&(!w.position||node(w.position)))||(!w.gridVersion&&node(w.position)&&w.moves<=3))&&s.roster?.version===E.SAVE_VERSION&&Array.isArray(s.roster.roster)&&s.roster.roster.filter(u=>!u.permanentUndead).length<=500&&Array.isArray(s.roster.heroes)&&w.stock&&['gold','iron','stone'].every(k=>Number.isFinite(w.stock[k])&&w.stock[k]>=0)&&(!w.pending===!s.roster.battle))}
export function load(raw){try{const s=JSON.parse(raw);if(!validate(s))return null;E.migrateNecromancy(s.roster);E.migrateArtifacts(s.roster);migrateGrid(s);if(X.migrate(s))X.spawnGroups(s,NODES.map(n=>siteCell(n.id)),3);return validate(s)?s:null}catch{return null}}
export const targetSite=id=>({kind:'site',id});
export const targetCell=cell=>({kind:'cell',cell});
export const targetRival=id=>({kind:'rival',id});
export const targetMob=id=>({kind:'mob',id});
export function targetName(s,t){return t?.kind==='site'?node(t.id)?.name:t?.kind==='rival'?s.world.rivals.find(r=>r.owner===t.id)?.name:t?.kind==='mob'?s.world.expansion.mobs.find(m=>m.id===t.id)?.name:t?.kind==='cell'?G.NAMES[G.terrain(t.cell)]+' · '+(t.cell.x+1)+':'+(t.cell.y+1):'Цель'}
function details(s,target,who='player'){const blocked=blockers(s,who);if(!target)return null;let tile,goals;
 if(target.kind==='site'){const n=node(target.id);if(!n)return null;tile=siteCell(n.id);goals=siteApproaches(n.id,blocked);}
 if(target.kind==='rival'){const r=s.world.rivals.find(r=>r.owner===target.id&&!r.rest);if(!r)return null;tile=r.cell;goals=G.approaches(tile,blocked);}
 if(target.kind==='mob'){const m=s.world.expansion.mobs.find(q=>q.id===target.id);if(!m)return null;tile=m.cell;goals=G.approaches(tile,blocked);}
 if(target.kind==='cell'){tile=target.cell;goals=G.passable(tile,blocked)?[tile]:[];}
 return tile&&G.valid(tile)?{tile,goals,blocked}:null;
}
export function preview(s,target,who='player'){let d=details(s,target,who);if(!d)return null;const from=who==='player'?s.world.cell:s.world.rivals.find(r=>r.owner===who)?.cell;if(!from)return null;return G.pathfind(from,d.goals,d.blocked)}
export function setRoute(s,target){if(!noBattle(s)||!E.activeLeader(s.roster))return false;const p=preview(s,target);if(!p)return false;s.world.route={target:E.clone(target),active:false};return true}
export function stopRoute(s,clear=false){if(!s.world.route)return false;if(clear)s.world.route=null;else s.world.route.active=false;return true}
export function routeInfo(s){let r=s.world.route;if(!r)return null;return preview(s,r.target)}
export function nextStep(s){if(!noBattle(s)||!s.world.route||!E.activeLeader(s.roster))return null;let p=routeInfo(s);if(!p)return {status:'blocked'};if(!p.steps.length)return {status:'arrive'};let step=p.steps[0];return step.cost<=s.world.moves?{status:'step',...step}:{status:'day',cost:step.cost}}
export function encounterPreview(s,target){let w=s.world;if(target?.kind==='mob'){const m=w.expansion.mobs.find(q=>q.id===target.id);return m?{name:m.name,keys:m.keys,reward:m.reward}:null}if(target?.kind==='rival'){const a=w.rivals.find(q=>q.owner===target.id&&!q.rest);return a?{name:a.name,keys:['110000','010100','001000']}:null}if(target?.kind==='site'){const n=node(target.id);if(n?.enemies&&w.owners[n.id]!=='player')return {name:n.name,keys:n.enemies,reward:n.income}}return null}
function arrive(s,target){
 let w=s.world;if(target.kind==='cell'){w.position=null;w.route=null;return true;}
 if(target.kind==='mob'){const m=w.expansion.mobs.find(q=>q.id===target.id);w.route=null;if(!m)return false;return encounter(s,nearestSite(m.cell).id,'mob',null,m);}
 if(target.kind==='rival'){const r=w.rivals.find(r=>r.owner===target.id&&!r.rest);if(!r)return stopRoute(s,true);let site=nearestSite(r.cell);w.route=null;return encounter(s,site.id,'rival',r);}
 const n=node(target.id);if(!n)return false;w.route=null;
 if(n.enemies&&w.owners[n.id]!=='player')return encounter(s,n.id);
 w.position=n.id;log(s,'Дружина прибыла: '+n.name+(n.income&&w.owners[n.id]==='player'?' · Ваше владение, доход начисляется в следующий день.':n.kind==='pass'||n.kind==='bridge'?' · Проход свободен, ресурсы не начисляются.':''));return true;
}
export function advanceRoute(s,confirmEncounter=true){
 const n=nextStep(s),r=s.world.route;if(!n)return null;const w=s.world;
 if(n.status==='blocked'||n.status==='day'){r.active=false;return n;}
 if(n.status==='arrive'){if(!confirmEncounter&&encounterPreview(s,r.target)){r.active=false;return {status:'confirm',target:E.clone(r.target)}}arrive(s,r.target);return n;}
 // One actual grid transition and point charge in a single synchronous commit.
 const cost=G.stepCost(w.cell,n.cell,blockers(s));if(cost!==n.cost||cost>w.moves){r.active=false;return {status:'blocked'}}
 w.cell={...n.cell};w.moves-=cost;w.position=null;w.travelWear=(w.travelWear||0)+1;if(w.travelWear>=10){w.condition=Math.max(0,w.condition-1);w.travelWear=0;}
 let p=routeInfo(s);if(p&&!p.steps.length){if(!confirmEncounter&&encounterPreview(s,r.target)){r.active=false;return {status:'confirm',target:E.clone(r.target),cell:w.cell,cost}}arrive(s,r.target);return {status:'arrive',cell:w.cell,cost};}
 return {status:'step',cell:w.cell,cost};
}
// Synchronous helper for tests/AI, never used to animate player's UI.
export function walkUntilStop(s,target,limit=1000){if(target&&!setRoute(s,target))return false;let k=0,n;while(s.world.route&&k++<limit){n=advanceRoute(s);if(!n||['blocked','day','arrive'].includes(n.status))break}return n||false}
function nearestSite(p){return [...NODES].sort((a,b)=>Math.hypot(siteCell(a.id).x-p.x,siteCell(a.id).y-p.y)-Math.hypot(siteCell(b.id).x-p.x,siteCell(b.id).y-p.y)||a.id.localeCompare(b.id))[0]}
export function income(s){let r={gold:45,iron:0,stone:0};for(const n of NODES){if(s.world.owners[n.id]!=='player'||n.id==='haven')continue;for(const [k,v] of Object.entries(n.income||{}))r[k]+=v}return r}
export function town(s){let n=node(s.world.position);return n?.kind==='city'&&s.world.owners[n.id]==='player'&&atSite(s,n.id)?n:null}
const spend=(s,cost)=>{if(Object.entries(cost).some(([k,v])=>s.world.stock[k]<v))return false;Object.entries(cost).forEach(([k,v])=>s.world.stock[k]-=v);return true};
const noBattle=s=>!s.world.pending&&!s.roster.battle;
export function encounter(s,id,kind='site',rival=null,mob=null){
 if(!noBattle(s)||!E.battleParty(s.roster).length)return false;
 const n=node(id);if(!n||kind==='site'&&!atSite(s,id)||kind==='rival'&&(!rival||rival.rest||!G.approaches(rival.cell,blockers(s)).some(p=>G.eq(p,s.world.cell))))return false;if(kind==='mob'){mob=mob&&s.world.expansion.mobs.find(q=>q.id===mob.id&&G.eq(q.cell,mob.cell));if(!mob||!G.approaches(mob.cell,blockers(s)).some(p=>G.eq(p,s.world.cell)))return false;}const v=mob?mob.keys:rival?['110000','010100','001000']:n.enemies;
 if(!v?.length)return false;
 const config=v.map(key=>({key,level:[...key].reduce((n,c)=>n+Number(c),0)}));
 const rng=seeded(s.world.seed+(++s.world.serial)*811),b=E.beginBattle(s.roster,rng,{testEnemies:config,deploy:true,tactics:true});
 if(!b)return false;
 b.strategyEncounter=true;b.rngState=(s.world.seed+s.world.serial*811)>>>0;
 s.world.pending={id,kind,rival:rival?.owner||null,mob:mob?.id||null,mobName:mob?.name||null,origin:s.world.position,originCell:{...s.world.cell},approachCell:{...s.world.cell}};
 log(s,'Начат настоящий тактический бой: '+(mob?.name||rival?.name||n.name));return true
}
export function resolveEncounter(s){
 const p=s.world.pending,b=s.roster.battle;if(!p||!b||!b.strategyEncounter||b.phase!=='done')return null;
 const result=E.finishBattle(s.roster);if(!result)return null;
 s.world.pending=null;s.world.lastBattle={...result,site:p.id};
 if(p.kind==='mob'&&result.result==='victory'){const x=s.world.expansion,m=x.mobs.find(q=>q.id===p.mob);if(m){for(const [k,v] of Object.entries(m.reward))s.world.stock[k]+=v;x.mobs=x.mobs.filter(q=>q.id!==m.id);log(s,'Нейтральный отряд побеждён. Добыча: '+X.priceText(m.reward));}s.world.position=null;return result}
 if(result.result==='victory'){s.world.position=p.kind==='site'?p.id:null;if(p.kind==='site'){s.world.cell=p.approachCell||s.world.cell;}if(p.kind==='site'){s.world.owners[p.id]='player';s.world.stock.gold+=75;log(s,'Победа. '+node(p.id).name+' приняло защиту дружины. +75 золота.')}else {if(node(p.id).enemies&&s.world.owners[p.id]!=='player')s.world.position=p.origin;let r=s.world.rivals.find(r=>r.owner===p.rival);r.rest=s.world.day+2;r.at=r.route[0];r.cell=spawnNear(s,r.at,r.owner);r.step=0;log(s,'Соперник отступил к своему городу. Владение местом не меняется.');}}
 else{s.world.position=p.origin;s.world.cell=p.originCell||s.world.cell;log(s,'Дружина отступила; владение не изменилось.');if(!E.activeLeader(s.roster)){s.world.position='haven';s.world.cell=spawnNear(s,'haven');s.world.moves=0;log(s,'Оставшиеся вернулись в Заречье; герой в таверне.');}}
 return result
}
// Rival patrols contest only independent assets in this small region. An
// off-screen fight uses the same deterministic tactical engine and cannot
// rewrite player roster, player-controlled ownership or grant player XP.
export function tryRivalCapture(s,r){
 const n=node(r.at);if(!n||!atSite(s,n.id,r.cell,r.owner)||s.world.owners[n.id]!=='neutral'||!n.enemies)return null;
 const rng=seeded(s.world.seed+s.world.day*93+(r.owner==='sun'?91:12));
 const roster=rivalBase(s,r);
 const isolated={version:E.SAVE_VERSION,roster,team:roster.map(u=>u.id),battle:null,history:[],bonds:{},settings:{sound:false}};
 const b=E.beginBattle(isolated,rng,{tactics:true,testEnemies:n.enemies.map(key=>({key,level:[...key].reduce((a,b)=>a+Number(b),0)}))});if(!b)return null;
 let steps=0;while(b.phase!=='done'&&steps++<900)if(!aiStep(b))break;
 if(b.phase!=='done'){r.rest=s.world.day+2;return null;}
 const result=E.finishBattle(isolated),event={day:s.world.day,site:n.id,commander:r.owner,result:result.result,round:result.round,fallen:result.fallen.length};
 s.world.rivalBattles??=[];s.world.rivalBattles.unshift(event);s.world.rivalBattles=s.world.rivalBattles.slice(0,20);
 if(result.result==='victory'){s.world.owners[n.id]=r.owner;log(s,r.name+' победил гарнизон: '+n.name+' под его защитой.');}
 else{r.rest=s.world.day+2;r.step=0;r.at=r.route[0];r.cell=spawnNear(s,r.at,r.owner);log(s,r.name+' проиграл у '+n.name+' и отступил.');}
 return event
}
export function nextDay(s){
 if(!noBattle(s))return false;
 const w=s.world;w.day++;E.restoreSpellSlots(s.roster);w.condition=Math.min(4,w.condition+1);w.maxMoves=movementBudget(s);w.moves=w.maxMoves;w.travelWear=0;if(w.route)w.route.active=false;
 const i=income(s);Object.entries(i).forEach(([k,v])=>w.stock[k]+=v);X.completeDay(s,msg=>log(s,msg));const xp=[...s.roster.roster,...s.roster.heroes].filter(u=>!u.dead&&u.training?.kind==='campaign-day').reduce((n,u)=>n+E.collectTraining(u,now(s)),0);
 for(const r of w.rivals){r.lastPath=[];r.maxMoves=budgetFor(r.speed);r.moves=r.maxMoves;
  if(r.nextPatrol&&r.nextPatrol>w.day)continue;delete r.nextPatrol;if(r.rest&&r.rest>w.day)continue;delete r.rest;
  let next=(r.step+1)%r.route.length,goal=targetSite(r.route[next]);let p=preview(s,goal,r.owner);if(!p)continue;
  if(p.steps.length){r.lastPath.push({...r.cell});for(const step of p.steps){const cost=G.stepCost(r.cell,step.cell,blockers(s,r.owner));if(!Number.isFinite(cost)||cost>r.moves)break;r.moves-=cost;r.cell={...step.cell};r.lastPath.push({...r.cell});}}
  if(atSite(s,goal.id,r.cell,r.owner)){r.step=next;r.at=goal.id;tryRivalCapture(s,r);}
 }
 X.worldTick(s,NODES.map(n=>siteCell(n.id)),msg=>log(s,msg));
 log(s,'День '+w.day+' · +'+i.gold+' золота, +'+i.iron+' железа, +'+i.stone+' камня'+(xp?' · обучение: +'+xp+' XP':''));return true
}
function once(s,service){const key=s.world.position+':'+service;return s.world.visit[key]!==s.world.day}
function commit(s,service){s.world.visit[s.world.position+':'+service]=s.world.day}
export function recruit(s){if(!town(s)||!noBattle(s)||!once(s,'recruit')||s.roster.roster.filter(u=>!u.dead).length>=50||s.world.stock.gold<70)return false;const u=E.makeUnit(s.roster.next++,seeded(s.world.seed+s.roster.next));s.roster.roster.push(u);spend(s,{gold:70});if(E.canFollow(s.roster,u))E.toggleFollower(s.roster,u.id);commit(s,'recruit');log(s,u.name+' вступает в резерв.');return true}
export function train(s,id){if(!town(s)||!noBattle(s)||!once(s,'train')||s.world.stock.gold<40)return false;let u=E.findRosterUnit(s.roster,id);if(!u||u.id===s.roster.leaderId||s.roster.team.includes(id)||!E.train(u,now(s),86400))return false;u.training.kind='campaign-day';spend(s,{gold:40});commit(s,'train');log(s,u.name+' тренируется до следующего дня.');return true}
export function recover(s,id){if(!town(s)||!noBattle(s)||!once(s,'recover')||s.world.stock.gold<60)return false;if(!E.recoverHero(s.roster,id,seeded(s.world.seed+s.world.day)))return false;spend(s,{gold:60});commit(s,'recover');log(s,'Герой вернулся из таверны.');return true}
export function market(s){if(!town(s)||!noBattle(s)||!once(s,'market')||!spend(s,{gold:35}))return false;s.world.stock.iron++;s.world.stock.stone++;commit(s,'market');log(s,'Куплены материалы: железо и камень.');return true}
export function repair(s){if(!town(s)||!noBattle(s)||!once(s,'repair')||s.world.condition===4||!spend(s,{gold:20,iron:1}))return false;s.world.condition=4;commit(s,'repair');log(s,'Кузнец восстановил походное снаряжение.');return true}
export function learn(s,id,skill){if(!town(s)||!noBattle(s))return false;const u=E.findRosterUnit(s.roster,id);return !!u&&!u.training&&E.learn(u,skill)}
export function chooseLeader(s,id){return !!town(s)&&noBattle(s)&&E.selectLeader(s.roster,id)}
export function toggle(s,id){return !!town(s)&&noBattle(s)&&E.toggleFollower(s.roster,id)}
export function equip(s,key){const leader=E.activeLeader(s.roster);if(!town(s)||!noBattle(s)||!leader)return false;return E.equipArtifact(s.roster,leader.id,key)}
export function unequip(s,slot){const leader=E.activeLeader(s.roster);if(!town(s)||!noBattle(s)||!leader)return false;return E.unequipArtifact(s.roster,leader.id,slot)}
export function buyArtifact(s,key){if(!town(s)||!noBattle(s)||!once(s,'artifact')||!E.ARTIFACTS[key]||E.ARTIFACTS[key].starter||s.roster.artifactInventory.owned.includes(key)||!spend(s,{gold:140,iron:1}))return false;
 s.roster.artifactInventory.owned.push(key);commit(s,'artifact');log(s,'Куплен артефакт: '+E.ARTIFACTS[key].name);return true}
export const engine=E;

export function guildStudy(s,id,a){const n=town(s),u=E.findRosterUnit(s.roster,id);if(!n||!noBattle(s)||!u||!X.guildStudy(s,n.id,u,a))return false;log(s,u.name+' изучил '+E.GUILD_SPELLS[a].name+' в гильдии магов.');return true}
export function construct(s,key){let n=town(s);if(!n||!noBattle(s)||!X.startBuild(s,n.id,key))return false;log(s,'Начато строительство: '+X.BUILDINGS[key].name);return true}
export function enrollSchool(s,id,tree){let n=town(s),u=E.findRosterUnit(s.roster,id);if(!n||!noBattle(s)||!X.enroll(s,n.id,tree,u))return false;log(s,u.name+' отправлен в '+X.SCHOOL_NAMES[tree]+'.');return true}
export function cancelSchool(s,id){let n=town(s);if(!n||!noBattle(s)||!X.cancelCourse(s,n.id,id))return false;log(s,'Обучение отменено. Оплата не возвращается.');return true}
