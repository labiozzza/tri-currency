import * as A2 from './act2.js?asset=4de7e72af5f3615474ede2c8c111cfae6fa9e16919b52105c82933cfd9ef4cab';
export const STORY_SCHEMA=1;
export const STORY_ACTS=Object.freeze({
 1:{title:'Акт I. Ворота королевства',cap:2,locations:[
  {id:'yard',title:'Спасти деревню',part:'Урок I',training:true,prologue:true,threeFactions:true,arena:'arena',enemies:[{key:'100000',level:1,name:'Мечник-разбойник'},{key:'100000',level:1,name:'Мечник-наёмник'},{key:'100000',level:1,name:'Мечник-бандит'}],party:['story-recruit'],deploy:true,goals:['move','attack'],gold:20,story:'Трое вооружённых мечников атакуют деревню. Ваш герой входит с третьего направления. Управляйте героем; крестьяне действуют самостоятельно, защищаются и могут отступить в безопасное место. Не бросайтесь в одиночку: поддержите жителей, атакуйте вместе с ними. Победите разбойников и спасите хотя бы одного крестьянина. За каждого спасённого — дополнительная награда.'},
  {id:'watch',title:'Часовой у ворот',part:'урок II',training:true,arena:'arena',enemies:[{key:'200000',level:2,name:'Старший инструктор'}],party:['story-guard'],setup:'reaction',goals:['reaction','bonus'],gold:25,story:'Часовой намеренно становится рядом с вами. Он покажет, почему уходить из зоны ближнего боя опасно. Щитоносец отряда знает быструю защиту.'},
  {id:'chapel',title:'Двор храмовой школы',part:'урок III',training:true,arena:'arena',enemies:[{key:'000000',level:0,name:'Ученик с посохом'},{key:'010000',level:1,name:'Ученик-стрелок'}],party:['story-guard','story-healer'],setup:'magic',goals:['buff'],gold:25,story:'Послушник показывает, как благословения помогают соратникам. Используйте его заклинание на союзнике и выиграйте учебную схватку.'},
  {id:'road',title:'Лесная дорога',part:'испытание I',training:false,arena:'arena-forest',party:['story-recruit','story-guard','story-healer'],enemies:[{key:'100000',level:1,name:'Дорожный налётчик'},{key:'010000',level:1,name:'Лесной стрелок'}],deploy:true,goals:[],gold:40,story:'Настоящее поручение капитана: Мирон возвращается в дружину вместе с Богданом и Ладом. Освободите дорогу. Теперь потери отряда настоящие.'},
  {id:'bridge',title:'Старый мост',part:'испытание II',training:false,arena:'arena-forest',enemies:[{key:'100100',level:2,name:'Предводитель налётчиков'},{key:'010000',level:1,name:'Лучник'},{key:'000100',level:1,name:'Охранник моста'}],deploy:true,goals:[],gold:65,story:'Последняя преграда перед столицей. Победите небольшой отряд на мосту и принесите весть капитану.'},
  {id:'report',title:'Вернуться к Богдану',part:'отчёт',training:false,nonCombat:true,goals:[],gold:10,story:'Вернитесь через лес к заставе и доложите Богдану о наёмниках.'}
 ]},
 2:{title:'Акт II. За стеной',cap:4,locations:[]},
 3:{title:'Акт III. Судьба королевства',cap:6,locations:[]}
});
export const YARD_DEFENDERS=Object.freeze([
 {id:'yard-villager-1',name:'Крестьянин Глеб',traits:['tough','fast'],stats:{hp:43,str:11,dex:10,def:3,int:7}},
 {id:'yard-villager-2',name:'Крестьянин Радомир',traits:['fast','precise'],stats:{hp:43,str:11,dex:10,def:3,int:7}},
 {id:'yard-villager-3',name:'Крестьянин Твердислав',traits:['tough','precise'],stats:{hp:41,str:10,dex:9,def:3,int:7}}
]);
const YARD_ATTACKERS=[
 {traits:['precise','keen'],stats:{hp:36,str:9,dex:9,def:2,int:8}},
 {traits:['fast','keen'],stats:{hp:36,str:10,dex:8,def:2,int:8}},
 {traits:['resolute','keen'],stats:{hp:37,str:9,dex:8,def:2,int:8}}
];
const HERO_START={sviat:'100000',kisa:'000001',steroidhead:'001000',loki:'000010',perun:'100000'};
export const GOALS={
 move:['Передвижение','Выберите пустой доступный гекс. Движение расходуется отдельно от действия.'],
 attack:['Основное действие','Выберите удар или выстрел и выберите подходящую цель.'],
 reaction:['Ответное действие','На первом ходу отойдите обычным движением от соседнего инструктора: он совершит перехват. Реакции ограничены за раунд.'],
 bonus:['Бонусное действие','На ходу щитоносца нажмите «Быстрая защита». Основное действие останется доступно.'],
 buff:['Благословение','На ходу послушника откройте книгу заклинаний и примените «Благословение» к союзнику. Нажмите союзника, чтобы увидеть эффект.']
};
export const storyAct=state=>STORY_ACTS[state.story?.act]||STORY_ACTS[1];
export const storyNode=state=>state.story?.act===2?A2.currentBattle(state):storyAct(state).locations[state.story?.node??0]||null;
const capXP=s=>storyAct(s).cap*100;
export function enforceStoryCap(state){
 if(!state.story||state.story.schema!==STORY_SCHEMA)return;
 // Story companion's canonical display label, preserving ids, XP and user names.
 for(const u of [...state.roster,...(state.battle?.units||[]),...(state.battle?.storyCheckpoint?.roster||[])])if(u.id==='story-healer'&&u.name==='Послушница Лада')u.name='Послушник Лад';
 const cap=capXP(state);
 for(const u of [...state.roster,...(state.heroes||[])]){
  if(u.undead)continue;
  const before=Number.isFinite(u.storyCap)?u.storyCap:cap;u.storyCap=cap;
  u.storyXPBank=Math.max(0,Number(u.storyXPBank)||0);
  u.xp=Math.max(0,Number(u.xp)||0);
  if(u.xp>cap){u.storyXPBank+=u.xp-cap;u.xp=cap}
  if(cap>before&&u.storyXPBank){const released=Math.min(cap-u.xp,u.storyXPBank);u.xp+=released;u.storyXPBank-=released}
 }
}
function makeFollower(E,id,name,key,traits,stats){
 const u=E.makeUnit(0,()=>.5);Object.assign(u,{id,name,skills:E.vectorSkills(key),xp:E.totalSkills({skills:E.vectorSkills(key)})*100,traits,stats,dead:false,training:null});return u
}
export function createStory(E,settings={}){
 const state=E.newState(()=>.5);state.roster=[
  makeFollower(E,'story-recruit','Мирон','100000',['tough','fast'],{hp:39,str:10,dex:8,def:3,int:7}),
  makeFollower(E,'story-guard','Ратник Богдан','000200',['tough','fast'],{hp:40,str:9,dex:8,def:3,int:7}),
  makeFollower(E,'story-healer','Послушник Лад','000001',['wise','fast'],{hp:36,str:7,dex:8,def:2,int:12})
 ];state.team=[];state.next=100;E.migrateHeroes(state);for(const h of state.heroes){h.skills=E.vectorSkills(HERO_START[h.heroId]);h.xp=100;h.storyXPBank=0;h.storyCap=200;}E.migrateArtifacts(state);state.settings={...state.settings,...settings};state.story={schema:STORY_SCHEMA,act:1,node:0,heroId:null,completed:[],gold:0,attempts:{},lastOutcome:null,finished:false};return state
}
export function chooseStoryHero(state,E,id){
 const st=state.story;if(!st||st.heroId||state.battle||!HERO_START[id])return false;
 const u=state.heroes.find(x=>x.heroId===id);if(!u)return false;
 u.skills=E.vectorSkills(HERO_START[id]);u.xp=100;u.storyXPBank=0;u.storyCap=200;u.heroStatus='available';u.dead=false;
 state.heroes=[u];state.squads={};state.leaderId=null;state.team=['story-recruit'];
 if(!E.selectLeader(state,u.id))return false;
 st.heroId=id;enforceStoryCap(state);return true
}
function storyFormation(state,E,ids){
 if(!ids)return;state.team=ids.filter(id=>state.roster.some(u=>u.id===id&&!u.dead&&!u.training));E.migrateHeroes(state)
}
export function beginStoryNode(state,E,rng=Math.random){
 if(state.story?.act===2)return A2.beginAct2Battle(state,E,rng);
 const st=state.story,node=storyNode(state);if(!st?.heroId||st.finished||!node||node.nonCombat||state.battle||state.leaderId!=='hero-'+st.heroId)return null;
 enforceStoryCap(state);
 if(!node.prologue){storyFormation(state,E,node.party);E.restoreSpellSlots(state);}
 const checkpoint=E.clone(state),battleState=node.prologue?E.clone(state):state;
 let b;
 if(node.threeFactions){
  const leader=battleState.heroes.find(x=>x.id===state.leaderId);if(!leader)return null;const companion=['kisa','steroidhead','loki'].includes(leader.heroId)?battleState.roster.find(u=>u.id==='story-recruit'&&!u.dead):null;
  const defenders=YARD_DEFENDERS.map(d=>makeFollower(E,d.id,d.name,'000000',d.traits.slice(),{...d.stats}));
  const enemies=node.enemies.map((d,i)=>{const v=makeFollower(E,'yard-raider-'+(i+1),d.name,d.key,YARD_ATTACKERS[i].traits.slice(),{...YARD_ATTACKERS[i].stats});v.xp=d.level*100;return v});
  b=E.beginFactionBattle(battleState,rng,{layout:E.THREE_PETAL_LAYOUT,objective:'protect-villagers',protectFaction:3,deploy:true,factions:[
   {side:0,alliance:0,controller:'player',role:'hero',units:companion?[leader,companion]:[leader],positions:companion?[{q:4,r:2},{q:4,r:3}]:[{q:4,r:2}]},
   {side:1,alliance:1,controller:'ai',role:'raider',units:enemies,positions:[{q:7,r:5},{q:8,r:5},{q:7,r:6}]},
   {side:3,alliance:0,controller:'ai',role:'villager',units:defenders,positions:[{q:3,r:7},{q:2,r:8},{q:3,r:8}]}
  ]});if(!b)return null;b.storyPrologue=true;b.log=['Спасите деревню. Герой под вашим управлением. Мечники нападают, жители защищаются самостоятельно.'];state.battle=b;
 }else{
  b=E.beginBattle(state,rng,{deploy:!!node.deploy,tactics:true,testEnemies:node.enemies.map(({key,level})=>({key,level}))});if(!b)return null;
 }
 b.storyNode=node.id;b.storyAct=st.act;b.storyTraining=!!node.training;b.storyEvents={};b.storyCheckpoint=checkpoint;b.arena=node.arena;
 b.units.filter(u=>u.side===1).forEach((u,i)=>{u.name=node.enemies[i].name});
 if(node.setup){
  const hero=b.units.find(x=>x.id===state.leaderId),guards=b.units.filter(x=>x.side===0&&x.id!==hero.id),enemies=b.units.filter(x=>x.side===1);
  Object.assign(hero,{q:3,r:2,facing:0});
  guards.forEach((g,i)=>Object.assign(g,{q:2,r:2+i,facing:0}));
  enemies.forEach((e,i)=>Object.assign(e,{q:node.setup==='reaction'?4:6,r:2+i,facing:3}));
  b.cover=[];b.turns=[hero.id,...guards.map(x=>x.id),...enemies.map(x=>x.id)];b.cursor=0;
 }
 st.attempts[node.id]=(st.attempts[node.id]||0)+1;
 return b
}
export function markStoryEvent(state,event,details={}){
 const b=state.battle;if(!state.story||!b?.storyNode||!Object.hasOwn(GOALS,event))return false;
 if(b.storyEvents[event])return false;b.storyEvents[event]={round:b.round,...details};return true
}
export function storyBattleResult(state){
 const b=state.battle,node=storyNode(state);if(!node||b?.storyNode!==node.id)return null;
 const missing=node.goals.filter(k=>!b.storyEvents?.[k]);return {success:b.result==='victory'&&!missing.length,missing,result:b.result}
}
export function finishStoryNode(state,E){
 if(state.story?.act===2){const next=A2.finishAct2Battle(state,E);if(next)enforceStoryCap(next);return next}
 const b=state.battle,node=storyNode(state),out=storyBattleResult(state);if(!out||b.phase!=='done'||!b.storyCheckpoint)return null;
 const checkpoint=b.storyCheckpoint,attempts={...state.story.attempts},events={...b.storyEvents};
 if(!out.success&&node.training){
  const saved=E.clone(checkpoint);saved.story.attempts=attempts;saved.story.lastOutcome={node:node.id,success:false,missing:out.missing,result:out.result,retry:true,prologue:!!b.storyPrologue};if(b.storyPrologue)saved.settings={...state.settings};return saved
 }
 if(b.storyPrologue){
  const saved=E.clone(checkpoint),st=saved.story;st.attempts=attempts;saved.settings={...state.settings};
  const rescued=b.factions?E.factionRescued(b,3):null,gold=node.gold+(rescued??0)*5,hero=saved.heroes.find(h=>h.id===saved.leaderId),participant=b.units.find(x=>x.id===saved.leaderId);
  const xp=b.factions&&hero&&participant?E.awardXP(hero,(participant.earned||0)+55):0;enforceStoryCap(saved);
  st.lastOutcome={node:node.id,success:true,result:b.result,missing:[],retry:false,prologue:true,events,experience:xp,gold,...(rescued===null?{}:{rescued,totalVillagers:3})};
  if(!st.completed.some(x=>x.id===node.id)){st.completed.push({id:node.id,events,round:b.round,gold,...(rescued===null?{}:{rescued})});st.gold+=gold;st.node++;}
  return saved;
 }
 const result=E.finishBattle(state);if(!result)return null;
 if(node.training){for(const u of state.roster.filter(u=>u.dead)){const before=checkpoint.roster.find(v=>v.id===u.id);if(before&&!before.dead){u.dead=false;u.training=null;delete u.hp;delete u.maxHp;}}E.migrateHeroes(state)}
 enforceStoryCap(state);
 const st=state.story,reward=node.gold+(node.id==='road'?(st.explore?.flags?.suppliesChoice==='return'?10:st.explore?.flags?.suppliesChoice==='keep'?20:0):node.id==='bridge'&&st.explore?.flags?.suppliesChoice==='return'?5:0);st.lastOutcome={node:node.id,success:out.success,missing:out.missing,result:out.result,retry:!out.success,events,experience:result.experience,gold:out.success?reward:0};
 if(out.success){
  if(!st.completed.some(x=>x.id===node.id)){st.completed.push({id:node.id,events,round:result.round,gold:reward});st.gold+=reward;st.node++;}
  if(st.node>=storyAct(state).locations.length)st.finished=true;
 }else if(!state.leaderId){const hero='hero-'+st.heroId;E.recoverHero(state,hero);enforceStoryCap(state)}
 return state
}
export function finishStoryReport(state,E){const st=state.story,node=storyNode(state);if(!st||st.finished||node?.id!=='report'||state.battle||!st.explore?.flags?.reportReady)return false;if(!st.completed.some(c=>c.id==='bridge'))return false;if(!st.completed.some(c=>c.id==='report')){st.completed.push({id:'report',gold:node.gold,events:{report:true}});st.gold+=node.gold;}st.lastOutcome={node:'report',success:true,gold:node.gold,result:'reported',missing:[],retry:false};st.node=storyAct(state).locations.length;st.finished=true;enforceStoryCap(state);return true}
export function storyHint(state){
 const b=state.battle,node=storyNode(state);if(!node?.training||!b?.storyNode)return null;
 const pending=node.goals.filter(k=>!b.storyEvents?.[k]);return {title:node.id==='yard'&&!b.storyPrologue?'Тренировочный двор':node.title,text:pending.length?(b.storyPrologue&&pending[0]==='move'?(b.factions?'Вы управляете героем. Жители действуют самостоятельно. ':'Трое крестьян защищают деревню. ')+GOALS.move[1]:GOALS[pending[0]][1]):'Все учебные действия выполнены. Завершите бой победой.',done:node.goals.length-pending.length,total:node.goals.length}
}
