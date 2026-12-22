import {CAMPAIGN} from './campaign.mjs';
import {SURVIVAL_MAPS,DIFFICULTIES,WARRIORS,attachRosterRun,survivalWave,warriorStats} from './rpg.mjs';
export {SURVIVAL_MAPS,DIFFICULTIES,WARRIORS,SKILLS,newRoster,restoreRoster,recruitWarrior,setSquad,spendSkill,skillPoints,warriorStats,attachRosterRun,awardProgress,survivalWave} from './rpg.mjs';
export const TICK=1/60, VERSION=1;
export const TOWERS={
 archer:{name:'Стрелковая башня',short:'Лучники',color:'#54a467',cost:105,range:142,damage:25,interval:30,form:'shot',describe:'Быстрые физические стрелы. Хорошо против летучих мышей.'},
 crystal:{name:'Кристальный шпиль',short:'Кристалл',color:'#6bc5ed',cost:150,range:123,damage:32,interval:54,form:'splash',describe:'Ледяной взрыв замедляет группу и пробивает броню.'},
 sun:{name:'Солнечная башня',short:'Солнце',color:'#ed9e43',cost:180,range:169,damage:77,interval:68,form:'heavy',describe:'Медленный тяжёлый луч с частичным пробитием брони.'},
 barracks:{name:'Казарма',short:'Стражи',color:'#ca7659',cost:135,range:100,form:'summon',unit:'guard',describe:'Страж встаёт поперёк тропы и держит одного наземного врага.'},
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
 kisa:{name:'Киса — лунная хранительница',color:'#ab8ae6',hp:1,speed:0,range:145}
};
export const KISA={unlock:10,range:145,duration:210,cooldown:1560,name:'Лунная печать'};
const D=(x,y,a,b)=>(x-a)**2+(y-b)**2;
const routes=CAMPAIGN.map(({path})=>{
 let total=0;return path.slice(1).map(([x,y],i)=>{
  const [a,b]=path[i],length=Math.hypot(x-a,y-b),seg={a,b,x,y,length,from:total,till:total+length};
  total+=length;return seg;
 });
});
export const levelInfo=g=>g?.mode==='survival'?SURVIVAL_MAPS[g.survival]:CAMPAIGN[g?.level??0];
const map=levelInfo;
export function pointOnPath(index,d){
 const segs=routes[index],p=Math.max(0,d),s=segs.find(x=>p<=x.till)||segs.at(-1),f=Math.min(1,(p-s.from)/s.length);
 return [s.a+(s.x-s.a)*f,s.b+(s.y-s.b)*f];
}
export const pathLength=index=>routes[index].at(-1).till;
function anchor(index,x,y){
 let best=[x,y],score=Infinity;
 for(const s of routes[index]){
  const f=Math.max(0,Math.min(1,((x-s.a)*(s.x-s.a)+(y-s.b)*(s.y-s.b))/s.length**2));
  const q=[s.a+(s.x-s.a)*f,s.b+(s.y-s.b)*f],d=D(x,y,...q);if(d<score){score=d;best=q}
 }
 return best;
}
function initial(level,mode,info){
 return {version:VERSION,level,mode,status:'ready',wave:0,cleared:0,gold:info.gold,lives:info.lives,
  ticks:0,waveTick:0,queue:[],cursor:0,serial:0,kills:0,towers:[],enemies:[],units:[],heroDeploys:[],
  shots:[],events:[],eventSeq:0,combat:[],combatSeq:0,kisa:{cd:0,x:0,y:0,life:0},runId:0};
}
export function newGame(index=0,roster){
 const level=Number.isInteger(index)&&CAMPAIGN[index]?index:0,g=initial(level,'campaign',CAMPAIGN[level]);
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
 const m=TOWERS[type],p=padOf(g,pad);
 if(!playing(g)||!m||!p||built(g,pad)||g.gold<m.cost||p.allowed&&!p.allowed.includes(type))return false;
 const [ax,ay]=anchor(g.level,p.x,p.y);g.gold-=m.cost;
 g.towers.push({id:++g.serial,pad,type,rank:1,target:'first',cd:0,spent:m.cost,x:p.x,y:p.y,ax,ay});
 signal(g,'build');return true;
}
export const upgradeCost=(type,rank)=>rank>=3?0:Math.round(TOWERS[type].cost*(rank===1?.72:.98)/5)*5;
export function upgrade(g,pad){
 const t=built(g,pad);if(!playing(g)||!t||t.rank>=3)return false;
 const n=upgradeCost(t.type,t.rank);if(g.gold<n)return false;
 g.gold-=n;t.spent+=n;t.rank++;
 const ally=g.units.find(u=>u.owner===t.id);
 if(ally){ally.maxHp=unitHP(t,UNITS[ally.type]);ally.hp=Math.min(ally.maxHp,ally.hp*1.2);}
 signal(g,'upgrade');return true;
}
export function sell(g,pad){
 const t=built(g,pad);if(!playing(g)||!t)return false;
 g.gold+=Math.floor(t.spent*.63);g.towers=g.towers.filter(v=>v!==t);g.units=g.units.filter(v=>v.owner!==t.id);signal(g,'sell');return true;
}
export function target(g,pad,strategy){
 const t=built(g,pad);if(!playing(g)||!t||!['first','strong','last'].includes(strategy))return false;
 t.target=strategy;return true;
}
export function summonKisa(g,pad){
 if(g.level<KISA.unlock||g.status!=='wave'||g.kisa.cd>0)return false;
 const p=padOf(g,pad);if(!p)return false;
 const [x,y]=anchor(g.level,p.x,p.y);
 Object.assign(g.kisa,{cd:KISA.cooldown,life:KISA.duration,x,y});
 g.shots.push({x,y,tx:x,ty:y,type:'kisa',life:25});signal(g,'kisa');return true;
}
export function deployWarrior(g,roster,id,pad){
 if(!playing(g)||!roster?.squad.includes(id)||g.heroDeploys.length>=3||g.heroDeploys.some(v=>v.id===id||v.pad===pad))return false;
 const p=padOf(g,pad),h=roster.heroes.find(v=>v.id===id);if(!p||!h||!WARRIORS[h.type])return false;
 if(!attachRosterRun(g,roster))return false;
 const [ax,ay]=anchor(g.level,p.x,p.y),stats=warriorStats(h);
 const d={id,type:h.type,pad,x:p.x,y:p.y,ax,ay,name:h.name,level:h.level,stats,respawnAt:0};
 g.heroDeploys.push(d);materialize(g,d);signal(g,'deploy');return true;
}
function materialize(g,d){
 const m=WARRIORS[d.type];
 g.units.push({id:++g.serial,owner:0,heroId:d.id,heroClass:d.type,heroName:d.name,heroLevel:d.level,type:m.sprite,x:d.x,y:d.y,hp:d.stats.hp,maxHp:d.stats.hp,pose:'idle'});
}
export function startWave(g){
 if(g.status!=='ready'||g.mode!=='survival'&&g.wave>=map(g).waves.length)return false;
 const n=++g.wave,groups=g.mode==='survival'?survivalWave(g.survival,n,g.difficulty):map(g).waves[n-1];
 g.queue=[];g.cursor=0;g.waveTick=0;let at=44;
 for(const {type,count,every,delay=0} of groups){
  at+=Math.round(delay*60);
  for(let i=0;i<count;i++){g.queue.push({at,type});at+=Math.max(1,Math.round(every*60))}
 }
 g.status='wave';signal(g,'wave');return true;
}
function spawn(g,type){
 const def=ENEMIES[type],pressure=g.mode==='survival'?1+(g.wave-1)*.115+(g.wave-1)**1.42*.011:1+(g.wave-1)*.059;
 const hp=Math.round(def.hp*map(g).health*pressure*(g.mode==='survival'?DIFFICULTIES[g.difficulty].health:1));
 const [x,y]=pointOnPath(g.level,0);
 g.enemies.push({id:++g.serial,type,x,y,d:0,hp,maxHp:hp,slow:0,held:false,pose:'run',hitUntil:0});
}
function choose(enemies,x,y,range,strategy,air=true,reserved=null){
 let winner,score=-Infinity;
 for(const e of enemies)if(e.hp>0&&(air||!ENEMIES[e.type].flying)&&D(x,y,e.x,e.y)<range**2){
  if(reserved?.get(e.id)>=e.hp)continue;
  const n=strategy==='strong'?e.hp:strategy==='last'?-e.d:e.d;
  if(n>score){score=n;winner=e}
 }
 return winner;
}
function battleEvent(g,kind,actor,source,to,anim={},damage=0,type=source.type){
 const {start=g.ticks,hit=g.ticks,end=g.ticks}=anim;
 g.combat.push({seq:++g.combatSeq,kind,actor,sourceId:source.id,targetId:to?.id??anim.targetId??null,type,
  x:source.x,y:source.y,tx:to?.x??anim.tx??source.x,ty:to?.y??anim.ty??source.y,start,hit,end,damage});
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
 g.shots.push({id:++g.serial,actor,sourceId:source.id,targetId:e.id,x:source.x,y:source.y,tx:e.x,ty:e.y,type:a.type,life:Math.max(1,a.travel),travel:a.travel,start:g.ticks,hit,end:hit+2,progress:0,power:a.power,pen:a.pen,splash:a.splash,slow:a.slow});
 battleEvent(g,'release',actor,source,e,shotAnim,0,a.type);signal(g,a.type);
}
function fizzle(g,actor,source,a){battleEvent(g,'miss',actor,source,null,a,0,a.type);}
function resolve(g,source,a,actor,e,valid){
 if(!a.done&&g.ticks>=a.release){
  a.done=true;
  if(!valid){fizzle(g,actor,source,a);source.pose='recover'}
  else if(a.travel){projectile(g,source,e,actor,a);source.pose='attack'}
  else{
   a.hit=g.ticks;battleEvent(g,'hit',actor,source,e,a,0,a.type);
   applyDamage(g,e,a.power,a.pen,actor,source,a,a.type);
   if(a.slow)e.slow=Math.max(e.slow||0,a.slow);
   if(a.splash)for(const q of g.enemies)if(q!==e&&q.hp>0&&D(e.x,e.y,q.x,q.y)<a.splash**2){
    applyDamage(g,q,a.power*.26,a.pen,actor,source,a,a.type);q.slow=Math.max(q.slow,22);
   }
   source.pose='attack';
  }
 }else if(g.ticks>a.release+4)source.pose='recover';
 if(g.ticks>=a.end){source.anim=null;source.pose='idle';}
}
function moveShots(g,enemyIndex){
 const kept=[];
 for(const s of g.shots){
  if(!s.actor){if(--s.life>0)kept.push(s);continue} // pre-upgrade visual-only shots and Kisa FX
  const e=enemyIndex.get(s.targetId),source={id:s.sourceId,x:s.x,y:s.y,type:s.type};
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
  applyDamage(g,e,s.power,s.pen,s.actor,source,s);
  if(s.slow)e.slow=Math.max(e.slow,s.slow);
  if(s.splash)for(const q of g.enemies)if(q!==e&&q.hp>0&&D(e.x,e.y,q.x,q.y)<s.splash**2){
   applyDamage(g,q,s.power*.48,s.pen,s.actor,source,s);q.slow=Math.max(q.slow,s.slow?Math.floor(s.slow*.78):0);
  }
 }
 g.shots=kept;
}
function shoot(g,t,m,index,reserved){
 if(t.cd>0)t.cd--;
 if(t.anim){
  const e=index.get(t.anim.targetId);
  resolve(g,t,t.anim,'tower',e,e?.hp>0&&D(t.x,t.y,e.x,e.y)<(m.range+9*(t.rank-1)+30)**2);
  return;
 }
 if(t.cd>0)return;
 const range=m.range+9*(t.rank-1);
 const e=choose(g.enemies,t.x,t.y,range,t.target,true,reserved)??(m.form==='splash'?choose(g.enemies,t.x,t.y,range,t.target):null);
 if(!e){t.pose='idle';return}
 const wind=t.type==='archer'?7:t.type==='crystal'?12:16,dist=Math.hypot(t.x-e.x,t.y-e.y);
 const travel=t.type==='sun'?4:Math.max(5,Math.min(12,Math.round(dist/(t.type==='archer'?18:16))));
 const power=m.damage*1.09*[1,1.65,2.55][t.rank-1]*(t.type==='archer'&&ENEMIES[e.type].flying?1.27:1);
 const data={power,pen:m.form==='splash'?.98:t.type==='sun'?.57:0,splash:m.form==='splash'?47+(t.rank-1)*8:0,slow:m.form==='splash'?105:0};
 begin(g,t,e,'tower',t.type,wind,travel,t.type==='archer'?8:14,data);
 reserved.set(e.id,(reserved.get(e.id)||0)+damageValue(e,power,data.pen));
 t.cd=Math.round(m.interval*[1,.92,.81][t.rank-1]);
}
const unitHP=(t,m)=>m.hp*[1,1.54,2.25][t.rank-1];
function summon(g,t,m){
 const ally=g.units.find(a=>a.owner===t.id&&a.hp>0);
 if(ally)return;if(t.cd>0){t.cd--;return}
 const kind=UNITS[m.unit],hp=unitHP(t,kind);
 g.units.push({id:++g.serial,owner:t.id,type:m.unit,x:t.x,y:t.y,hp,maxHp:hp,pose:'idle',armorUnit:true});
 t.cd=kind.respawn-(t.rank-1)*23;signal(g,'summon');
}
function moveUnit(u,x,y,speed){
 const dx=x-u.x,dy=y-u.y,len=Math.hypot(dx,dy),n=Math.min(len,speed*TICK);
 if(len>.0001){u.x+=dx*n/len;u.y+=dy*n/len}
}
function allies(g,index){
 const contacts=new Map();
 for(const d of g.heroDeploys)if(d.respawnAt<=g.ticks&&!g.units.some(u=>u.heroId===d.id&&u.hp>0))materialize(g,d);
 for(const u of g.units){
  u.armorUnit=true;
  const hero=u.heroId?g.heroDeploys.find(h=>h.id===u.heroId):null,t=hero||g.towers.find(v=>v.id===u.owner);
  if(!t){u.hp=0;continue}
  const m=hero?WARRIORS[hero.type]:TOWERS[t.type],kind=hero?m:UNITS[u.type];
  const range=m.range+(hero?0:(t.rank-1)*12),power=hero?hero.stats.damage:kind.damage*[1,1.62,2.43][t.rank-1];
  const reach=kind.reach,cycle=hero?hero.stats.cycle:u.type==='hound'?22:u.type==='wisp'?30:28;
  const wind=hero?hero.stats.wind:u.type==='hound'?8:u.type==='wisp'?12:11;
  const speed=hero?hero.stats.speed:kind.speed,air=hero?!!m.flyingTarget:!!kind.flying;
  let e=u.anim?index.get(u.anim.targetId):null;
  if(!(e?.hp>0))e=choose(g.enemies,t.ax,t.ay,range,hero?'first':t.target,air);
  const touching=e&&D(u.x,u.y,e.x,e.y)<reach**2;
  if(e&&D(u.x,u.y,e.x,e.y)<(Math.min(reach,24)+4)**2){
   const existing=contacts.get(e.id);
   if(!existing||D(e.x,e.y,u.x,u.y)<D(e.x,e.y,existing.x,existing.y))contacts.set(e.id,u);
  }
  if(touching){
   if(kind.block&&!ENEMIES[e.type].boss)e.held=true;
   if(!hero&&u.type==='hound')e.slow=Math.max(e.slow,21);
   if(!hero&&u.type==='wisp')e.slow=Math.max(e.slow,31);
  }
  if(u.anim){
   const marked=index.get(u.anim.targetId),valid=marked?.hp>0&&D(u.x,u.y,marked.x,marked.y)<(reach+11)**2;
   if(u.anim.done&&!u.anim.travel&&e&&!touching&&!kind.block)moveUnit(u,e.x,e.y,speed*.45);
   resolve(g,u,u.anim,'unit',marked,valid);continue;
  }
  if(!e){u.pose='return';moveUnit(u,t.ax,t.ay,speed*.82);u.hp=Math.min(u.maxHp,u.hp+.37);continue}
  if(!touching){u.pose='run';moveUnit(u,e.x,e.y,speed);continue;}
  // Per-cycle power preserves the balance of continuous legacy attacks but
  // now hits as one readable strike, with a follow-through and cooldown.
  const type=hero?hero.type:u.type,travel=hero&&m.ranged?Math.max(5,Math.min(9,Math.round(Math.sqrt(D(u.x,u.y,e.x,e.y))/12))):0;
  const damage=hero&&m.ranged?power:power*cycle*TICK;
  begin(g,u,e,'unit',type,wind,travel,cycle-wind-1,{power:damage,pen:hero&&m.splash||u.type==='wisp'?.82:.18,
   slow:hero&&m.splash?58:u.type==='wisp'?31:u.type==='hound'?21:0,splash:hero&&m.splash?40:u.type==='wisp'?29:0});
 }
 return contacts;
}
function enemyAttack(g,e,m,unitIndex,contact){
 if(e.anim){
  const a=e.anim,u=unitIndex.get(a.targetId),valid=u?.hp>0&&D(e.x,e.y,u.x,u.y)<36**2;
  resolve(g,e,a,'enemy',u,valid);return;
 }
 if(!contact||contact.hp<=0){e.pose='run';return}
 const cycle=m.boss?37:30,wind=m.boss?15:10,shield=g.kisa.life>0&&D(contact.x,contact.y,g.kisa.x,g.kisa.y)<KISA.range**2;
 begin(g,e,contact,'enemy',e.type,wind,0,cycle-wind,{power:m.attack*cycle*TICK*(shield?.41:1),pen:1,splash:0,slow:0});
}
function stepOne(g){
 if(g.status!=='wave')return;
 g.ticks++;g.waveTick++;
 if(g.kisa.cd>0)g.kisa.cd--;
 if(g.kisa.life>0)g.kisa.life--;
 while(g.queue[g.cursor]?.at<=g.waveTick)spawn(g,g.queue[g.cursor++].type);
 const index=new Map(g.enemies.map(e=>[e.id,e]));moveShots(g,index);
 const reserved=new Map();
 for(const p of g.shots)if(p.actor)reserved.set(p.targetId,(reserved.get(p.targetId)||0)+damageValue(index.get(p.targetId),p.power,p.pen));
 for(const t of g.towers)if(t.anim&&!t.anim.done)reserved.set(t.anim.targetId,(reserved.get(t.anim.targetId)||0)+damageValue(index.get(t.anim.targetId),t.anim.power,t.anim.pen));
 for(const e of g.enemies)e.held=false;
 for(const t of g.towers){const m=TOWERS[t.type];if(m.form==='summon')summon(g,t,m);else shoot(g,t,m,index,reserved)}
 const contacts=allies(g,index),unitIndex=new Map(g.units.map(u=>[u.id,u]));
 const alive=[],distance=pathLength(g.level),speedFactor=g.mode==='survival'?DIFFICULTIES[g.difficulty].speed*(1+Math.min(.30,(g.wave-1)*.011)):1;
 for(const e of g.enemies){
  const m=ENEMIES[e.type];
  if(e.hp<=0){g.gold+=m.reward;g.kills++;signal(g,'kill');continue}
  if(m.regen)e.hp=Math.min(e.maxHp,e.hp+m.regen*TICK);
  if(m.heal&&(g.waveTick+e.id)%90===0){
   for(const q of g.enemies)if(q.hp>0&&q!==e&&D(e.x,e.y,q.x,q.y)<73**2)q.hp=Math.min(q.maxHp,q.hp+q.maxHp*.063);
  }
  if(g.kisa.life>0&&!m.flying&&D(e.x,e.y,g.kisa.x,g.kisa.y)<KISA.range**2)e.slow=Math.max(e.slow,4);
  enemyAttack(g,e,m,unitIndex,contacts.get(e.id));
  const drag=e.held?.08:e.slow?(m.boss?.75:.52):1;
  e.d+=m.speed*drag*speedFactor*TICK;if(e.slow>0)e.slow--;
  [e.x,e.y]=pointOnPath(g.level,e.d);
  if(e.d>=distance){g.lives=Math.max(0,g.lives-m.impact);signal(g,'leak')}else alive.push(e);
 }
 g.enemies=alive;
 for(const u of g.units)if(u.hp<=0&&u.heroId){const h=g.heroDeploys.find(d=>d.id===u.heroId);if(h)h.respawnAt=g.ticks+330;}
 g.units=g.units.filter(u=>u.hp>0);
 if(g.lives<=0){g.status='lost';signal(g,'lost');return;}
 if(g.cursor>=g.queue.length&&!g.enemies.length){
  g.units.forEach(u=>{u.pose='idle';u.hp=u.maxHp;u.anim=null});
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
 if(![g.gold,g.lives,g.wave,g.ticks,g.waveTick,g.cursor,g.serial].every(x=>Number.isSafeInteger(x)&&x>=0)||g.mode!=='survival'&&g.wave>CAMPAIGN[g.level].waves.length)return null;
 if(![g.towers,g.units,g.enemies,g.shots,g.events,g.queue].every(Array.isArray)||g.towers.length>14||g.units.length>17||g.enemies.length>100||g.queue.length>100)return null;
 if(g.towers.some(t=>!Object.hasOwn(TOWERS,t.type)||!padOf(g,t.pad)||!Number.isInteger(t.rank)||t.rank<1||t.rank>3)
   ||g.enemies.some(e=>!Object.hasOwn(ENEMIES,e.type)||![e.x,e.y,e.d,e.hp,e.maxHp].every(Number.isFinite))
   ||g.units.some(u=>!Object.hasOwn(UNITS,u.type)||![u.x,u.y,u.hp,u.maxHp].every(Number.isFinite))
   ||g.queue.some(v=>!Object.hasOwn(ENEMIES,v.type)||!Number.isSafeInteger(v.at)||v.at<0)
   ||!g.kisa||![g.kisa.x,g.kisa.y,g.kisa.cd,g.kisa.life].every(Number.isFinite))return null;
 const game=JSON.parse(JSON.stringify(g));
 game.mode??='campaign';game.cleared??=Math.max(0,game.wave-(['wave','lost'].includes(game.status)?1:0));game.runId??=0;game.kills??=0;
 if(!Number.isSafeInteger(game.eventSeq))game.eventSeq=0;
 if(!Number.isSafeInteger(game.combatSeq))game.combatSeq=0;
 game.combat=Array.isArray(game.combat)?game.combat.slice(-80):[];
 if(game.heroDeploys!=null&&(!Array.isArray(game.heroDeploys)||game.heroDeploys.length>3||game.heroDeploys.some(d=>!Object.hasOwn(WARRIORS,d.type)||!padOf(game,d.pad)||!d.stats||![d.x,d.y,d.ax,d.ay,d.stats.hp,d.stats.speed,d.stats.damage,d.stats.cycle,d.stats.wind,d.respawnAt].every(Number.isFinite))))return null;
 game.heroDeploys??=[];
 return game;
}
