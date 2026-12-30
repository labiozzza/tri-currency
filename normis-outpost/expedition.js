/* Adapter for frozen original Normis tactics engine. Persistent colony has no XP. */
import * as E from './tactics-engine.js';
export const QUESTS={rescue:'Спасти целителя',patrol:'Лесной патруль',bandits:'Лагерь разбойников'};
const baseStats={w1:{hp:41,str:11,dex:9,def:3,int:8},w2:{hp:39,str:10,dex:11,def:2,int:8},w3:{hp:37,str:9,dex:12,def:2,int:9},w4:{hp:40,str:10,dex:9,def:3,int:10},healer:{hp:36,str:7,dex:9,def:2,int:12}};
export function level(w){return Object.values(w.skills||{}).reduce((a,b)=>a+b,0)}
export function profile(w){return {id:w.id,name:w.id==='healer'?'Целитель Лад':'#'+w.id.slice(1)+' '+E.classTitle(w),stats:{...baseStats[w.id]||baseStats.w1},traits:w.id==='healer'?['wise','fast']:['precise'],skills:{...w.skills},guildSpells:[...(w.guildSpells||[])],xp:level(w)*E.XP_STEP,spellSpent:[...(w.combat?.spellSpent||[0,0,0,0,0])],dead:false,training:null}}
export const maxHP=w=>E.stats(profile(w)).hp;
export function ensureCombat(w){const cap=maxHP(w);if(!w.combat)w.combat={hp:cap,maxHp:cap,spellSpent:[0,0,0,0,0]};else if(w.combat.maxHp!==cap){const missing=Math.max(0,w.combat.maxHp-w.combat.hp);w.combat.maxHp=cap;w.combat.hp=w.combat.hp===0?0:Math.max(1,Math.min(cap,cap-missing))}return w}
export const slotStatus=w=>E.spellSlots(profile(w));
export const trained=w=>level(w)>0;
export function canDeploy(w){return !!w&&trained(w)&&w.combat.hp>0&&!w.training&&!w.rest&&!w.cargo&&!['toExpedition','expeditionWait','deployed','toReturn'].includes(w.phase)}
const foe=(i,kind)=>({id:'foe-'+i,name:kind==='rescue'?['Наёмник','Сторож наёмников'][i]:['Лесной мародёр','Сторож тропы'][i],stats:{hp:kind==='rescue'?26+i*2:32+i*2,str:7+i,dex:8+i,def:1,int:6},traits:['resolute'],skills:{...E.emptySkills(),melee:1},xp:100,dead:false,training:null});
const rescued=()=>({id:'healer-objective',name:'Целитель Лад',stats:{hp:36,str:7,dex:9,def:2,int:12},traits:['wise','fast'],skills:{...E.emptySkills(),support:1},xp:100,dead:false,training:null,spellSpent:[0,0,0,0,0]});
export function newQuest(){return {healerRescued:false,banditDisclosed:false,banditsDefeated:false,necroDisclosed:false,attempts:0,completedPatrols:0,history:[]}}
export function startActualBattle(s){
 const e=s.expedition;if(!e||e.status!=='departing')return false;
 const selected=e.selected.map(id=>s.workers.find(w=>w.id===id));if(selected.some(w=>!w||!w.combat||w.combat.hp<=0))return false;
 const party=selected.map(profile),players=party.map((_,i)=>[{q:4,r:2},{q:4,r:3},{q:5,r:2}][i]);
 const enemies=e.kind==='bandits'?[{...foe(0,'patrol'),name:'Главарь шайки',stats:{hp:24,str:7,dex:6,def:1,int:6},skills:{...E.emptySkills(),melee:1},xp:100},{...foe(1,'patrol'),name:'Разбойник-стрелок',stats:{hp:20,str:6,dex:7,def:1,int:6},skills:{...E.emptySkills(),ranged:1},xp:100},{...foe(2,'patrol'),name:'Метатель ножей',stats:{hp:18,str:6,dex:7,def:0,int:6},skills:{...E.emptySkills(),assassin:2},xp:200}]:[foe(0,e.kind),foe(1,e.kind)];
 const factions=[{side:0,alliance:0,controller:'player',role:'expedition',units:party,positions:players},{side:1,alliance:1,controller:'ai',role:'mercenaries',units:enemies,positions:e.kind==='bandits'?[{q:7,r:5},{q:8,r:5},{q:7,r:6}]:[{q:7,r:5},{q:7,r:6}]}];
 if(e.kind==='rescue')factions.push({side:3,alliance:0,controller:'ai',role:'healer',units:[rescued()],positions:[{q:2,r:8}]});
 const temp={roster:party,heroes:[],team:party.map(u=>u.id),leaderId:party[0].id,bonds:{}};
 const b=E.beginFactionBattle(temp,Math.random,{layout:E.THREE_PETAL_LAYOUT,factions,deploy:false,objective:e.kind==='rescue'?'protect-villagers':null,protectFaction:e.kind==='rescue'?3:null});
 if(!b)return false;
 for(const w of selected){const u=b.units.find(u=>u.id===w.id);u.hp=Math.min(u.maxHp,w.combat.hp);u.spellSpent=[...w.combat.spellSpent];w.phase='deployed';}
 E.orderRound(b);b.arena='arena-forest';b.log=[e.kind==='rescue'?'Спасите целителя: победите наёмников. Лад должен выжить.':e.kind==='bandits'?'Шайка защищает лагерь. Победите главаря и его людей.':'Патруль у леса: победите противников.'];
 e.battle=b;e.status='battle';e.events=[];e.seq=0;e.priorHP=Object.fromEntries(selected.map(w=>[w.id,w.combat.hp]));return true;
}
export const currentUnit=s=>s.expedition?.battle?E.current(s.expedition.battle):null;
export const targetedAction=a=>['melee','shot','throw','heal','cleanse'].includes(a)||E.isSpell(a);
export function battleInfo(s){const b=s.expedition?.battle,u=b&&E.current(b);if(!u||b.phase!=='playing')return {actor:u?.id||null,paths:[],actions:[],targets:{}};const actions=E.available(u).filter(a=>targetedAction(a)||['guard','end'].includes(a));return {actor:u.id,side:u.side,paths:!u.moved?[...E.paths(b,u)].filter(([,p])=>p.length).map(([k])=>k):[],actions,targets:Object.fromEntries(actions.filter(targetedAction).map(a=>[a,E.living(b).filter(t=>E.canTarget(b,u,a,t)).map(t=>t.id)]))}}
export function performBattle(s,action,target=null,controller='player'){
 const e=s.expedition,b=e?.battle,u=b&&E.current(b);if(!u||b.phase!=='playing'||(controller==='player'?u.side!==0:u.side===0))return false;
 const rng=E.battleRandom(b),from={q:u.q,r:u.r};let ev={actor:u.id,action,from,to:from},ok=false;
 if(action==='move'){const p=Array.isArray(target)?target:E.paths(b,u).get(String(target));if(p?.length&&E.moveUnit(b,u,p,rng.next)){ok=true;ev.path=p;ev.to={q:u.q,r:u.r}}}
 else if(action==='guard'&&!u.actions){u.actions++;u.defending=true;u.quickGuard=false;E.addLog(b,u.name+' принимает защитную стойку.');E.turnEnd(b);ok=true}
 else if(action==='end'){E.turnEnd(b);ok=true}
 else if(action==='wait'){ok=E.waitTurn(b,u)}
 else if(action==='flee'){ok=E.fleeUnit(b,u)}
 else if(action==='quickGuard'){ok=E.beginQuickGuard(b,u);if(ok)E.turnEnd(b)}
 else if(targetedAction(action)){const before=E.spellSlotSpent(u);const t=b.units.find(v=>v.id===(typeof target==='string'?target:target?.id));const r=t&&E.resolve(b,u,action,t,rng.next);if(r){ok=true;ev.target=t.id;ev.damage=r.damage||0;ev.heal=r.heal||0;ev.miss=!!r.miss;ev.effectTargets=r.effectTargets||[];ev.spellSpentBefore=before;ev.spellSpentAfter=E.spellSlotSpent(u);ev.status={...(t?.status||{})};}}
 if(!ok)return false;rng.commit();ev.seq=++e.seq;e.events.push(ev);e.events=e.events.slice(-80);return true;
}
export function suggestedAction(s){const b=s.expedition?.battle,u=b&&E.current(b);if(!u||b.phase!=='playing')return null;const rng=E.battleRandom(b);if(u.id==='healer-objective'){const injured=E.living(b).filter(t=>!E.hostile(u,t)&&t.hp<t.maxHp&&E.canTarget(b,u,'heal',t)).sort((a,z)=>a.hp/a.maxHp-z.hp/z.maxHp)[0];if(injured)return{action:'heal',target:injured.id}}
 const c=E.aiAction(b,u,rng.next);return {action:c.action,target:c.target?.id??null,path:c.path||null};}
export function stepBattleAI(s){const b=s.expedition?.battle,u=b&&E.current(b);if(!u||u.side===0||b.phase!=='playing')return false;const c=suggestedAction(s);if(c&&performBattle(s,c.action,c.path||c.target,'ai'))return true;return performBattle(s,'end',null,'ai')}
export function commitBattle(s){
 const e=s.expedition,b=e?.battle;if(e?.status!=='battle'||b?.phase!=='done')return null;
 const wounds=[];
 for(const id of e.selected){const w=s.workers.find(w=>w.id===id),v=b.units.find(v=>v.id===id);if(!w||!v)continue;ensureCombat(w);w.combat.hp=Math.max(0,Math.min(w.combat.maxHp,v.hp));w.combat.spellSpent=E.spellSlotSpent(v);wounds.push({id,hp:w.combat.hp,maxHp:w.combat.maxHp,priorHP:e.priorHP[id],spellSpent:[...w.combat.spellSpent]})}
 const healer=b.units.find(v=>v.id==='healer-objective');const success=e.kind==='rescue'&&b.result==='victory'&&healer?.hp>0;
 if(success)s.quest.healerRescued=true;
 if(e.kind==='patrol'&&b.result==='victory')s.quest.completedPatrols++;if(e.kind==='bandits'&&b.result==='victory')s.quest.banditsDefeated=true;
 const result={kind:e.kind,result:b.result,round:b.round,wounds,healerRescued:success,banditsDefeated:e.kind==='bandits'&&b.result==='victory',actions:e.seq,healerHP:healer?.hp??null,healerSlots:healer?E.spellSlotSpent(healer):null};
 s.quest.history.unshift(result);s.quest.history=s.quest.history.slice(0,10);return result;
}
export function validCombat(w){const c=w.combat;return !!c&&Number.isFinite(c.hp)&&c.hp>=0&&c.hp<=c.maxHp&&c.maxHp===maxHP(w)&&Array.isArray(c.spellSpent)&&c.spellSpent.length===5&&c.spellSpent.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=E.spellSlotCap(profile(w))[i])}
export function validExpedition(s){
 const e=s.expedition;if(!e)return !s.workers.some(w=>['toExpedition','expeditionWait','deployed'].includes(w.phase));
 if(!['rescue','patrol','bandits'].includes(e.kind)||!['departing','battle'].includes(e.status)||!Array.isArray(e.selected)||e.selected.length<2||e.selected.length>3||new Set(e.selected).size!==e.selected.length||!e.selected.every(id=>s.workers.some(w=>w.id===id)))return false;
 const selected=s.workers.filter(w=>e.selected.includes(w.id));if(e.status==='departing')return !e.battle&&selected.every(w=>['toExpedition','expeditionWait'].includes(w.phase));
 const b=e.battle;if(!b||!['playing','done'].includes(b.phase)||b.layout!==E.THREE_PETAL_LAYOUT||!Array.isArray(b.units)||b.units.length>8||!Array.isArray(b.turns)||!Array.isArray(e.events)||!Number.isInteger(e.seq)||!Number.isInteger(b.round)||b.round<1||b.round>61)return false;
 return selected.every(w=>w.phase==='deployed'&&b.units.some(u=>u.id===w.id&&u.side===0))&&b.units.every(u=>E.valid(u,b)&&Number.isFinite(u.hp)&&u.hp>=0&&u.hp<=u.maxHp&&Number.isFinite(u.maxHp));
}
export {E};
