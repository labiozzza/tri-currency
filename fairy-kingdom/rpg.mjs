import {CAMPAIGN} from './campaign.mjs';

export const SKILLS={
 power:{name:'Сила',description:'Усиление базового урона за каждый ранг.'},
 vitality:{name:'Стойкость',description:'Усиление запаса здоровья за каждый ранг.'},
 haste:{name:'Проворство',description:'Быстрее движение и атака за ранг.'}
};
export const WARRIORS={
 warden:{name:'Свят',class:'Мечник со щитом',description:'Мечом и щитом держит один узкий проход. Призывает двух временных мечников.',color:'#de8568',sprite:'guard',cost:36,range:108,reach:20,hp:157,damage:25,speed:137,cycle:35,wind:11,block:true,deploy:35,skills:SKILLS},
 ranger:{name:'Тис',class:'Следопыт',description:'Стреляет по летящим противникам, особый приём — залп в небольшой области.',color:'#7fbd6d',sprite:'hound',cost:36,range:133,reach:92,hp:99,damage:16,speed:174,cycle:44,wind:10,ranged:true,flyingTarget:true,deploy:40,skills:SKILLS},
 mystic:{name:'Ива',class:'Чародейка',description:'Магический удар обходит броню и замедляет врагов вокруг цели.',color:'#66c9c5',sprite:'wisp',cost:36,range:122,reach:69,hp:105,damage:17,speed:146,cycle:50,wind:14,ranged:true,flyingTarget:true,splash:true,deploy:45,skills:SKILLS},
 kisa:{name:'Киса',class:'Лунная хранительница',description:'Звёздными снарядами замедляет врагов и иногда прикрывает раненого союзника. Лунный круг защищает отряд.',color:'#ab8ae6',sprite:'kisa',cost:36,range:128,reach:79,hp:99,damage:13,speed:154,cycle:51,wind:14,ranged:true,flyingTarget:true,protect:true,deploy:45,skills:SKILLS}
};
const ROSTER_VERSION=1, MAX_ROSTER=12, MAX_LEVEL=15;
const threshold=l=>18*(l-1)*l;
const skills=()=>({power:0,vitality:0,haste:0});
const add=(r,type)=>{
 const id='warrior-'+(++r.serial),hero={id,type,name:WARRIORS[type].name+(r.heroes.some(h=>h.type===type)?' '+(r.heroes.filter(h=>h.type===type).length+1):''),xp:0,level:1,skills:skills()};
 r.heroes.push(hero);if(r.squad.length<3)r.squad.push(id);return hero;
};
export function newRoster(){
 const r={version:ROSTER_VERSION,renown:18,heroes:[],squad:[],records:{},serial:0,runSerial:0,
  rewards:{campaign:{runId:0,wave:0,finish:false},survival:{runId:0,wave:0,finish:false}}};
 for(const type of Object.keys(WARRIORS))add(r,type);return r;
}
const clampInt=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
export function restoreRoster(raw){
 let r=raw;if(typeof raw==='string')try{r=JSON.parse(raw)}catch{return newRoster()}
 if(!r||r.version!==ROSTER_VERSION||!Array.isArray(r.heroes))return newRoster();
 const t=newRoster();t.heroes=[];t.squad=[];const done=new Set();
 for(const h of r.heroes.slice(0,MAX_ROSTER+1)){
  if(!h||!Object.hasOwn(WARRIORS,h.type)||typeof h.id!=='string'||!/^warrior-[1-9][0-9]{0,8}$/.test(h.id)||done.has(h.id))continue;
  done.add(h.id);const xp=clampInt(h.xp,threshold(MAX_LEVEL+1)-1);let level=1;while(level<MAX_LEVEL&&xp>=threshold(level+1))level++;
  const stats=skills();let budget=level-1;
  for(const k of Object.keys(stats)){stats[k]=Math.min(clampInt(h.skills?.[k],3),budget);budget-=stats[k]}
  const oldName=typeof h.name==='string'&&h.name.length<=35?h.name:WARRIORS[h.type].name;
  const name=h.type==='warden'&&/^Руна(?: [0-9]+)?$/.test(oldName)?oldName.replace('Руна','Свят'):oldName;
  t.heroes.push({id:h.id,type:h.type,name,xp,level,skills:stats});
 }
 if(!t.heroes.length)return newRoster();
 t.squad=[...new Set((Array.isArray(r.squad)?r.squad:[]).filter(id=>done.has(id)))].slice(0,3);
 t.serial=Math.max(clampInt(r.serial),...t.heroes.map(h=>Number(h.id.slice(8))));
 // Existing qualified rosters gain the fourth story companion without
 // altering old IDs, squad, levels, skills, renown, or active run rewards.
 if(!t.heroes.some(h=>h.type==='kisa')&&t.heroes.length<=MAX_ROSTER){const original=[...t.squad];add(t,'kisa');t.squad=original}
 t.renown=clampInt(r.renown,999999);t.runSerial=clampInt(r.runSerial);
 for(const mode of ['campaign','survival']){
  const m=r.rewards?.[mode];if(m&&Number.isSafeInteger(m.runId)&&m.runId>=0&&m.runId<=t.runSerial)t.rewards[mode]={runId:m.runId,wave:clampInt(m.wave),finish:!!m.finish};
 }
 if(r.records&&typeof r.records==='object')for(const [key,v] of Object.entries(r.records)){
  if(!/^(meadow|forest|frost|ember|castle):(normal|hard)$/.test(key)||!v)continue;
  t.records[key]={wave:clampInt(v.wave),kills:clampInt(v.kills),ticks:clampInt(v.ticks)};
 }
 return t;
}
export function recruitWarrior(r,type){
 const def=Object.hasOwn(WARRIORS,type)?WARRIORS[type]:null;
 if(!r||!def||r.heroes.length>=MAX_ROSTER||r.renown<def.cost)return false;
 r.renown-=def.cost;add(r,type);return true;
}
export function setSquad(r,ids){
 if(!r||!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>!r.heroes.some(h=>h.id===id)))return false;
 r.squad=[...ids];return true;
}
export const skillPoints=h=>Math.max(0,h.level-1-Object.values(h.skills).reduce((a,b)=>a+b,0));
export function spendSkill(r,id,skill){
 const h=r?.heroes.find(v=>v.id===id);
 if(!h||!Object.hasOwn(SKILLS,skill)||h.skills[skill]>=3||skillPoints(h)<1)return false;
 h.skills[skill]++;return true;
}
export function warriorStats(h){
 const w=WARRIORS[h.type],l=h.level-1;
 return {hp:Math.round(w.hp*(1+l*.055+h.skills.vitality*.14)),damage:w.damage*(1+l*.042+h.skills.power*.11),
  speed:w.speed*(1+h.skills.haste*.07),cycle:Math.max(24,Math.round(w.cycle/(1+h.skills.haste*.07))),wind:Math.max(7,Math.round(w.wind/(1+h.skills.haste*.06)))};
}
export const SURVIVAL_MAPS=[0,12,23,34,47].map((level,i)=>{
 const l=CAMPAIGN[level];return {id:l.chapter,level,name:['Последняя переправа','Огни на опушке','Снежный караул','Тлеющий мост','Ночной рубеж'][i],
  chapter:l.chapter,path:l.path,pads:l.pads,waves:[],endless:true,gold:380+55*i+[0,0,55,125,145][i],lives:15,health:1+i*.085,
  briefing:['На луговую заставу идут стаи. Продержись до рассвета — или побей собственный рекорд.',
   'Феи зажгли путевые огни. Сохраняй защиту, пока из леса выходят новые волны.',
   'Перевал закрывать поздно. Сдержи всё более тяжёлые отряды на ледяных поворотах.',
   'Кузнецы ещё не успели уйти. Продержись как можно дольше под стенами печей.',
   'Сторожи ночной двор замка и проверяй, сколько волн выдержит отряд.'][i],
  rule:l.rule,goal:'Продержись как можно больше волн.'};
});
export const DIFFICULTIES={normal:{name:'Обычная',health:1,speed:1,gold:1},hard:{name:'Тяжёлая',health:1.16,speed:1.065,gold:.91}};
export function survivalWave(index,wave,difficulty='normal'){
 const types=[
  ['goblin','slime','bat'],['bat','goblin','witch'],['golem','bat','slime'],['slime','witch','bat'],['golem','witch','goblin']
 ];
 const choices=types[index]??types[0],hard=difficulty==='hard',pressure=Math.min(11,Math.floor((wave-1)/2));
 if(wave===1)return [{type:'goblin',count:7+index+Number(hard),every:.68,delay:.12},{type:index%2?'bat':'slime',count:3, every:.72,delay:.45}];
 if(index===4&&wave===2)return [{type:'golem',count:4+Number(hard),every:.88},{type:'bat',count:5,every:.59},{type:'goblin',count:8,every:.56}];
 if(index===4&&wave===3)return [{type:'witch',count:3,every:.84},{type:'bat',count:6+Number(hard),every:.53},{type:'slime',count:6,every:.66}];
 const out=choices.map((type,i)=>({type,count:Math.min(15,4+pressure+((index+wave+i*2)%4)+Number(hard)-Number(wave<4)),every:Math.max(.37,.72-i*.045-pressure*.027),delay:.13+i*.07}));
 if(wave%5===0)out.push({type:'boss',count:wave>=15?2:1,every:1.85,delay:.9});
 else if(wave>=8&&wave%3===0)out.splice(1,0,{type:'golem',count:Math.min(8,2+pressure),every:.65,delay:.2});
 return out;
}
const validMode=g=>g?.mode==='survival'?'survival':'campaign';
export function attachRosterRun(g,r){
 if(!g||!r)return false;const mode=validMode(g),existing=r.rewards[mode];
 if(g.runId)return g.runId===existing?.runId;
 const runId=++r.runSerial;g.runId=runId;r.rewards[mode]={runId,wave:g.cleared??Math.max(0,g.wave-(g.status==='wave'||g.status==='lost'?1:0)),finish:g.status==='won'||g.status==='lost'};
 return true;
}
const empty=()=>({xp:0,renown:0,levels:[],wave:0,changed:false});
export function awardProgress(r,g){
 const out=empty();if(!r||!g)return out;
 const mode=validMode(g),ledger=r.rewards[mode];
 if(!g.runId||g.runId!==ledger?.runId)return out;
 const done=Math.max(0,g.cleared||0),first=ledger.wave,last=Math.max(first,done);
 let xp=0,coin=0;
 for(let w=first+1;w<=last;w++){xp+=(mode==='survival'?15:17)+Math.min(18,w*3);coin+=mode==='survival'?6:5;}
 if(last!==first){ledger.wave=last;out.changed=true}
 if(!ledger.finish&&['won','lost'].includes(g.status)){
  ledger.finish=true;out.changed=true;
  if(g.status==='won'){xp+=28;coin+=13}
  else if(g.ticks>=180&&g.wave>0){xp+=9+Math.min(12,done*2);coin+=4}
 }
 if(mode==='survival'){
  const key=SURVIVAL_MAPS[g.survival]?.id+':'+g.difficulty,better=r.records[key];
  if(!better||done>better.wave||(done===better.wave&&(g.kills||0)>better.kills)){
   if(done>0||g.kills>0){r.records[key]={wave:done,kills:g.kills||0,ticks:g.ticks};out.changed=true;}
  }
 }
 r.renown=Math.min(999999,r.renown+coin);
 const deployed=new Set([...(g.heroDeploys||[]).map(x=>x.id),...(g.heroParticipants||[])]);
 for(const h of r.heroes)if(xp&&deployed.has(h.id)){
  const prev=h.level,prior=h.xp;h.xp=Math.min(threshold(MAX_LEVEL+1)-1,h.xp+xp);
  while(h.level<MAX_LEVEL&&h.xp>=threshold(h.level+1))h.level++;
  if(h.level!==prev)out.levels.push({id:h.id,level:h.level,name:h.name});
  out.xp+=h.xp-prior;
 }
 out.renown=coin;out.wave=last;return out;
}
