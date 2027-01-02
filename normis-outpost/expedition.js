/* Adapter for frozen original Normis tactics engine. Persistent colony has no XP. */
import {validRaid} from './pvp.js';
import * as E from './tactics-engine.js';
export const QUESTS={rescue:'Спасти целителя',patrol:'Лесной патруль',bandits:'Лагерь разбойников',necromancer:'Руины некроманта',raid:'Набег на бота',defense:'Оборона поселения'};
const baseStats={w1:{hp:41,str:11,dex:9,def:3,int:8},w2:{hp:39,str:10,dex:11,def:2,int:8},w3:{hp:37,str:9,dex:12,def:2,int:9},w4:{hp:40,str:10,dex:9,def:3,int:10},healer:{hp:36,str:7,dex:9,def:2,int:12}};
export function level(w){return Object.values(w.skills||{}).reduce((a,b)=>a+b,0)}
export function profile(w){const def=E.HERO_DEFS.find(d=>d.heroId===w.heroId&&w.id==='hero-'+d.heroId);if(def)return{id:w.id,heroId:def.heroId,immortal:true,heroStatus:'available',name:def.name,stats:{...def.stats},traits:[...def.traits],skills:{...w.skills},guildSpells:[],xp:level(w)*E.XP_STEP,spellSpent:[...(w.combat?.spellSpent||[0,0,0,0,0])],dead:false,training:null};return {id:w.id,name:w.capturedName|| (w.id==='healer'?'Целитель Лад':'#'+w.id.slice(1)+' '+E.classTitle(w)),stats:{...baseStats[w.id]||baseStats.w1},traits:w.id==='healer'?['wise','fast']:['precise'],skills:{...w.skills},guildSpells:[...(w.guildSpells||[])],xp:level(w)*E.XP_STEP,spellSpent:[...(w.combat?.spellSpent||[0,0,0,0,0])],dead:false,training:null}}
export const maxHP=w=>E.stats(profile(w)).hp;
export function ensureCombat(w){const cap=maxHP(w);if(!w.combat)w.combat={hp:cap,maxHp:cap,spellSpent:[0,0,0,0,0]};else if(w.combat.maxHp!==cap){const missing=Math.max(0,w.combat.maxHp-w.combat.hp);w.combat.maxHp=cap;w.combat.hp=w.combat.hp===0?0:Math.max(1,Math.min(cap,cap-missing))}return w}
export const slotStatus=w=>E.spellSlots(profile(w));
export const trained=w=>level(w)>0;
export function canDeploy(w){return !!w&&w.combat.hp>0&&!w.guard&&!w.training&&!w.rest&&!w.cargo&&!['toExpedition','expeditionWait','deployed','toReturn'].includes(w.phase)}
const foe=(i,kind)=>({id:'foe-'+i,name:kind==='rescue'?['Наёмник','Сторож наёмников'][i]:['Лесной мародёр','Сторож тропы'][i],stats:{hp:kind==='rescue'?26+i*2:32+i*2,str:7+i,dex:8+i,def:1,int:6},traits:['resolute'],skills:{...E.emptySkills(),melee:1},xp:100,dead:false,training:null});
const rescued=()=>({id:'healer-objective',name:'Целитель Лад',stats:{hp:36,str:7,dex:9,def:2,int:12},traits:['wise','fast'],skills:{...E.emptySkills(),support:1},xp:100,dead:false,training:null,spellSpent:[0,0,0,0,0]});
export function newQuest(){return {healerRescued:false,banditDisclosed:false,banditsDefeated:false,necroDisclosed:false,necroDefeated:false,attempts:0,completedPatrols:0,history:[]}}
export function startActualBattle(s){
 const e=s.expedition;if(!e||e.status!=='departing')return false;
 const selected=e.selected.map(id=>s.workers.find(w=>w.id===id));if(selected.some(w=>!w||!w.combat||w.combat.hp<=0))return false;
 const reserve=s.undeadReserve.filter(v=>e.selected.includes(v.necroOwnerId)).slice(0,Math.min(2,Math.max(0,5-selected.length)));const party=[...selected.map(profile),...reserve.map(v=>({...structuredClone(v),xp:0,spellSpent:[0,0,0,0,0],dead:false,training:null}))],players=party.map((_,i)=>[{q:4,r:2},{q:4,r:3},{q:5,r:2},{q:3,r:2},{q:5,r:1}][i]);
 const boss={id:'foe-necro',name:'Некромант Руин',stats:{hp:28,str:3,dex:15,def:1,int:9},traits:[],skills:{...E.emptySkills(),arcane:3,assassin:1},xp:400,dead:false,training:null,spellSpent:[1,2,2,2,1]};
 const raid=e.raid,botEnemies=raid?[...Array(raid.bot.tier>=2?3:2)].map((_,i)=>({...foe(i,'patrol'),id:'bot-unit-'+i,name:['Бот · Страж','Бот · Лучник','Бот · Целитель'][i],stats:{hp:26+raid.bot.tier*3,str:5+raid.bot.tier,dex:7+raid.bot.tier,def:1,int:7},skills:{...E.emptySkills(),[i===0?'melee':i===1?'ranged':'support']:raid.bot.tier},xp:raid.bot.tier*100})):null;const enemies=botEnemies|| (e.kind==='necromancer'?[boss,{...foe(1,'patrol'),name:'Страж руин',stats:{hp:24,str:5,dex:6,def:1,int:5}}, {...foe(0,'patrol'),id:'foe-archer',name:'Лучник руин',stats:{hp:20,str:5,dex:7,def:1,int:5},skills:{...E.emptySkills(),ranged:1}}]:e.kind==='bandits'?[{...foe(0,'patrol'),name:'Главарь шайки',stats:{hp:24,str:7,dex:6,def:1,int:6},skills:{...E.emptySkills(),melee:1},xp:100},{...foe(1,'patrol'),name:'Разбойник-стрелок',stats:{hp:20,str:6,dex:7,def:1,int:6},skills:{...E.emptySkills(),ranged:1},xp:100},{...foe(2,'patrol'),name:'Метатель ножей',stats:{hp:18,str:6,dex:7,def:0,int:6},skills:{...E.emptySkills(),assassin:2},xp:200}]:[foe(0,e.kind),foe(1,e.kind)]);
 const factions=[{side:0,alliance:0,controller:'player',role:e.kind==='defense'?'settlement-defense':'expedition',units:party,positions:players},{side:1,alliance:1,controller:'ai',role:'mercenaries',units:enemies,positions:enemies.length===3?[{q:7,r:5},{q:8,r:5},{q:7,r:6}]:[{q:7,r:5},{q:7,r:6}]}];
 if(e.kind==='rescue')factions.push({side:3,alliance:0,controller:'ai',role:'healer',units:[rescued()],positions:[{q:2,r:8}]});
 const leader=party.find(u=>E.immortalHero(u))||party[0];const temp={roster:party.filter(u=>!E.immortalHero(u)),heroes:party.filter(u=>E.immortalHero(u)),team:party.map(u=>u.id),leaderId:leader.id,bonds:{}};
 const b=E.beginFactionBattle(temp,Math.random,{layout:E.THREE_PETAL_LAYOUT,factions,deploy:false,objective:e.kind==='rescue'?'protect-villagers':null,protectFaction:e.kind==='rescue'?3:null});
 if(!b)return false;if(e.kind==='defense')b.factions.find(f=>f.side===0).controller=e.control==='player'?'player':'ai';
 for(const w of selected){const u=b.units.find(u=>u.id===w.id);u.hp=Math.min(u.maxHp,w.combat.hp);u.spellSpent=[...w.combat.spellSpent];if(E.family(w)==='peasant'&&(w.tool==='axe'||w.assignment==='wood'))u.jobWeapon='axe';w.phase=e.kind==='defense'?'guardBattle':'deployed';}
 for(const v of reserve){const u=b.units.find(u=>u.id===v.id);if(u){u.hp=Math.min(v.hp,v.maxHp);u.maxHp=v.maxHp;u.ownerId=v.necroOwnerId;}}
 E.orderRound(b);b.arena='arena-forest';b.log=[e.kind==='defense'?'ИИ управляет защитниками поселения. Нападающий — локальный бот.':e.kind==='raid'?'Набег на поселение локального бота. Добыча только после победы.':e.kind==='rescue'?'Спасите целителя: победите наёмников. Лад должен выжить.':e.kind==='necromancer'?'В руинах некромант защищён стражей; прежние ритуалы истощили его, но он ещё способен вызвать скелета.':e.kind==='bandits'?'Шайка защищает лагерь. Победите главаря и его людей.':'Патруль у леса: победите противников.'];
 e.battle=b;e.status='battle';e.events=[];e.seq=0;e.priorHP=Object.fromEntries(selected.map(w=>[w.id,w.combat.hp]));return true;
}
export const currentUnit=s=>s.expedition?.battle?E.current(s.expedition.battle):null;
export const targetedAction=a=>['melee','shot','throw','heal','cleanse','reanimate','summon'].includes(a)||E.isSpell(a);
export function battleInfo(s){const b=s.expedition?.battle,u=b&&E.current(b);if(!u||b.phase!=='playing')return {actor:u?.id||null,paths:[],actions:[],targets:{}};const actions=E.available(u).filter(a=>targetedAction(a)||['guard','end','raise'].includes(a));return {actor:u.id,side:u.side,paths:!u.moved?[...E.paths(b,u)].filter(([,p])=>p.length).map(([k])=>k):[],actions,raise:E.canNecroSummon(b,u),targets:Object.fromEntries(actions.filter(targetedAction).map(a=>[a,a==='reanimate'?E.necroRevivalTargets(b,u).map(t=>t.id):E.living(b).filter(t=>E.canTarget(b,u,a,t)).map(t=>t.id)]))}}
export function performBattle(s,action,target=null,controller='player'){
 const e=s.expedition,b=e?.battle,u=b&&E.current(b);if(!u||b.phase!=='playing'||(controller==='player'?(u.side!==0||(e.kind==='defense'&&e.control!=='player')):(u.side===0&&(e.kind!=='defense'||e.control==='player'))))return false;
 const rng=E.battleRandom(b),from={q:u.q,r:u.r};let ev={actor:u.id,action,from,to:from},ok=false;
 if(action==='move'){const p=Array.isArray(target)?target:E.paths(b,u).get(String(target));if(p?.length&&E.moveUnit(b,u,p,rng.next)){ok=true;ev.path=p;ev.to={q:u.q,r:u.r}}}
 else if(action==='guard'&&!u.actions){u.actions++;u.defending=true;u.quickGuard=false;E.addLog(b,u.name+' принимает защитную стойку.');E.turnEnd(b);ok=true}
 else if(action==='end'){E.turnEnd(b);ok=true}
 else if(action==='wait'){ok=E.waitTurn(b,u)}
 else if(action==='flee'){ok=E.fleeUnit(b,u)}
 else if(action==='quickGuard'){ok=E.beginQuickGuard(b,u);if(ok)E.turnEnd(b)}
 else if(['raise','reanimate','summon'].includes(action)){const before=E.spellSlotSpent(u);const ids=Array.isArray(target)?target:[target];const targets=ids.map(id=>b.units.find(x=>x.id===id));const out=action==='summon'?[E.summon(b,u,targets[0])].filter(Boolean):E.necroCast(b,u,action,action==='reanimate'?targets:[]);if(out.length){ok=true;ev.target=out[0].id;ev.effectTargets=out.map(x=>x.id);ev.spellSpentBefore=before;ev.spellSpentAfter=E.spellSlotSpent(u);ev.summoned=out.map(x=>({id:x.id,permanent:!!x.permanentNecro,undead:x.undead}));}}
 else if(targetedAction(action)){const before=E.spellSlotSpent(u);const t=b.units.find(v=>v.id===(typeof target==='string'?target:target?.id));const r=t&&E.resolve(b,u,action,t,rng.next);if(r){ok=true;ev.target=t.id;ev.damage=r.damage||0;ev.heal=r.heal||0;ev.miss=!!r.miss;ev.outcome=r.outcome||null;ev.variant=r.variant||null;ev.evade=!!r.evade;ev.block=!!r.block;ev.partial=!!r.partial;ev.kill=!!r.kill;ev.effectTargets=r.effectTargets||[];ev.spellSpentBefore=before;ev.spellSpentAfter=E.spellSlotSpent(u);ev.status={...(t?.status||{})};}}
 if(!ok)return false;rng.commit();ev.seq=++e.seq;e.events.push(ev);e.events=e.events.slice(-80);return true;
}
export function suggestedAction(s){const b=s.expedition?.battle,u=b&&E.current(b);if(!u||b.phase!=='playing')return null;const rng=E.battleRandom(b);if(u.id==='healer-objective'){const injured=E.living(b).filter(t=>!E.hostile(u,t)&&t.hp<t.maxHp&&E.canTarget(b,u,'heal',t)).sort((a,z)=>a.hp/a.maxHp-z.hp/z.maxHp)[0];if(injured)return{action:'heal',target:injured.id}}
 if(u.id==='foe-necro'&&E.canNecroSummon(b,u))return {action:'raise',target:null,path:null};const c=E.aiAction(b,u,rng.next);return {action:c.action,target:Array.isArray(c.target)?c.target.map(x=>x.id):c.target?.id??null,path:c.path||null};}
export function stepBattleAI(s){const b=s.expedition?.battle,u=b&&E.current(b);if(!u||(u.side===0&&(s.expedition.kind!=='defense'||s.expedition.control==='player'))||b.phase!=='playing')return false;const c=suggestedAction(s);if(c&&performBattle(s,c.action,c.path||c.target,'ai'))return true;return performBattle(s,'end',null,'ai')}
export function commitBattle(s){
 const e=s.expedition,b=e?.battle;if(e?.status!=='battle'||b?.phase!=='done')return null;
 const wounds=[];
 for(const id of e.selected){const w=s.workers.find(w=>w.id===id),v=b.units.find(v=>v.id===id);if(!w||!v)continue;ensureCombat(w);w.combat.hp=Math.max(0,Math.min(w.combat.maxHp,v.hp));w.combat.spellSpent=E.spellSlotSpent(v);wounds.push({id,hp:w.combat.hp,maxHp:w.combat.maxHp,priorHP:e.priorHP[id],spellSpent:[...w.combat.spellSpent]})}
 const healer=b.units.find(v=>v.id==='healer-objective');const success=e.kind==='rescue'&&b.result==='victory'&&healer?.hp>0;
 if(success)s.quest.healerRescued=true;
 if(e.kind==='patrol'&&b.result==='victory')s.quest.completedPatrols++;if(e.kind==='bandits'&&b.result==='victory')s.quest.banditsDefeated=true;if(e.kind==='necromancer'&&b.result==='victory')s.quest.necroDefeated=true;
 for(const v of s.undeadReserve){const u=b.units.find(u=>u.id===v.id);if(u)v.hp=Math.max(0,u.hp);}s.undeadReserve=s.undeadReserve.filter(v=>v.hp>0);const retained=[];for(const v of b.units){if(v.side!==0||!v.summoned||!v.undead||!v.permanentNecro||v.battleOnly||v.hp<=0||v.retreated||!b.units.some(o=>o.id===v.ownerId&&o.hp>0&&!o.retreated))continue;const ent={id:'reserve-'+s.undeadSerial++,name:v.name,undead:v.undead,permanentUndead:true,necroOwnerId:v.ownerId,hp:v.hp,maxHp:v.maxHp,stats:structuredClone(v.stats),skills:structuredClone(v.skills),traits:structuredClone(v.traits||[]),...(v.undead==="warrior"?{originalClass:v.originalClass,originalFamily:v.originalFamily,originalName:v.originalName}:{})};s.undeadReserve.push(ent);retained.push(ent.id);}
 const result={kind:e.kind,result:b.result,round:b.round,wounds,healerRescued:success,banditsDefeated:e.kind==='bandits'&&b.result==='victory',necromancerDefeated:e.kind==='necromancer'&&b.result==='victory',retained,actions:e.seq,healerHP:healer?.hp??null,healerSlots:healer?E.spellSlotSpent(healer):null};
 s.quest.history.unshift(result);s.quest.history=s.quest.history.slice(0,10);return result;
}
export function validCombat(w){const c=w.combat;return !!c&&Number.isFinite(c.hp)&&c.hp>=0&&c.hp<=c.maxHp&&c.maxHp===maxHP(w)&&Array.isArray(c.spellSpent)&&c.spellSpent.length===5&&c.spellSpent.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=E.spellSlotCap(profile(w))[i])}
export function validExpedition(s){
 const e=s.expedition;if(!e)return !s.workers.some(w=>['toExpedition','expeditionWait','deployed','guardBattle'].includes(w.phase));
 if(!['rescue','patrol','bandits','necromancer','raid','defense'].includes(e.kind)||!['departing','battle'].includes(e.status)||!Array.isArray(e.selected)||e.selected.length<1||e.selected.length>(e.kind==='defense'?5:3)||new Set(e.selected).size!==e.selected.length||!e.selected.every(id=>s.workers.some(w=>w.id===id)))return false;
 if(['raid','defense'].includes(e.kind)&&(!validRaid(e.raid,e.kind)||s.pvp?.resolved.includes(e.raid.eventId)))return false;const selected=s.workers.filter(w=>e.selected.includes(w.id));if(e.status==='departing')return !e.battle&&selected.every(w=>['toExpedition','expeditionWait'].includes(w.phase));
 const b=e.battle;if(!b||!['playing','done'].includes(b.phase)||b.layout!==E.THREE_PETAL_LAYOUT||!Array.isArray(b.units)||b.units.length>80||!Array.isArray(b.turns)||!Array.isArray(e.events)||!Number.isInteger(e.seq)||!Number.isInteger(b.round)||b.round<1||b.round>61)return false;
 return selected.every(w=>w.phase===(e.kind==='defense'?'guardBattle':'deployed')&&b.units.some(u=>u.id===w.id&&u.side===0))&&b.units.every(u=>E.valid(u,b)&&Number.isFinite(u.hp)&&u.hp>=0&&u.hp<=u.maxHp&&Number.isFinite(u.maxHp));
}
export {E};




