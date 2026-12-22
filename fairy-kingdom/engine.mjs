import {CAMPAIGN,W,H} from './campaign.mjs';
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
const map=g=>CAMPAIGN[g.level];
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
export function newGame(index=0){
 const level=Number.isInteger(index)&&CAMPAIGN[index]?index:0,s=CAMPAIGN[level];
 return {version:VERSION,level,status:'ready',wave:0,gold:s.gold,lives:s.lives,
  ticks:0,waveTick:0,queue:[],cursor:0,serial:0,towers:[],enemies:[],units:[],
  shots:[],events:[],eventSeq:0,kisa:{cd:0,x:0,y:0,life:0}};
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
export function startWave(g){
 if(g.status!=='ready'||g.wave>=map(g).waves.length)return false;
 const groups=map(g).waves[g.wave++];
 g.queue=[];g.cursor=0;g.waveTick=0;let at=44;
 for(const {type,count,every,delay=0} of groups){
  at+=Math.round(delay*60);
  for(let i=0;i<count;i++){g.queue.push({at,type});at+=Math.max(1,Math.round(every*60))}
 }
 g.status='wave';signal(g,'wave');return true;
}
function spawn(g,type){
 const def=ENEMIES[type],hp=Math.round(def.hp*map(g).health*(1+(g.wave-1)*.059));
 const [x,y]=pointOnPath(g.level,0);
 g.enemies.push({id:++g.serial,type,x,y,d:0,hp,maxHp:hp,slow:0,held:false});
}
function choose(enemies,x,y,range,strategy,air=true){
 let winner,score=-Infinity;
 for(const e of enemies)if(e.hp>0&&(air||!ENEMIES[e.type].flying)&&D(x,y,e.x,e.y)<range**2){
  const n=strategy==='strong'?e.hp:strategy==='last'?-e.d:e.d;
  if(n>score){score=n;winner=e}
 }
 return winner;
}
function hit(e,amount,penetration=0){
 e.hp-=amount*(1-ENEMIES[e.type].armor*(1-penetration));
}
const shot=(g,t,e,type=t.type)=>{if(g.shots.length<150)g.shots.push({x:t.x,y:t.y,tx:e.x,ty:e.y,type,life:type==='sun'?14:type==='crystal'?12:8})};
function shoot(g,t,m){
 if(t.cd>0){t.cd--;return}
 const e=choose(g.enemies,t.x,t.y,m.range+9*(t.rank-1),t.target);
 if(!e)return;
 const power=m.damage*[1,1.65,2.55][t.rank-1];
 if(m.form==='splash'){
  hit(e,power,.98);e.slow=Math.max(e.slow,105);
  for(const a of g.enemies)if(a!==e&&a.hp>0&&D(e.x,e.y,a.x,a.y)<(47+(t.rank-1)*8)**2){hit(a,power*.48,.98);a.slow=Math.max(a.slow,82)}
 }else hit(e,power*(t.type==='archer'&&ENEMIES[e.type].flying?1.27:1),t.type==='sun'?.57:0);
 shot(g,t,e);t.cd=Math.round(m.interval*[1,.92,.81][t.rank-1]);signal(g,t.type);
}
const unitHP=(t,m)=>m.hp*[1,1.54,2.25][t.rank-1];
function summon(g,t,m){
 const ally=g.units.find(a=>a.owner===t.id&&a.hp>0);
 if(ally)return;if(t.cd>0){t.cd--;return}
 const kind=UNITS[m.unit],hp=unitHP(t,kind);
 g.units.push({id:++g.serial,owner:t.id,type:m.unit,x:t.x,y:t.y,hp,maxHp:hp,pose:'spawn'});
 t.cd=kind.respawn-(t.rank-1)*23;signal(g,'summon');
}
function moveUnit(u,x,y,speed){
 const dx=x-u.x,dy=y-u.y,len=Math.hypot(dx,dy),n=Math.min(len,speed*TICK);
 if(len>.0001){u.x+=dx*n/len;u.y+=dy*n/len}
}
function allies(g){
 for(const u of g.units){
  const t=g.towers.find(v=>v.id===u.owner);if(!t){u.hp=0;continue}
  const m=TOWERS[t.type],kind=UNITS[u.type],range=m.range+(t.rank-1)*12,power=kind.damage*[1,1.62,2.43][t.rank-1];
  const e=choose(g.enemies,t.ax,t.ay,range,t.target,!!kind.flying);
  if(!e){u.pose='return';moveUnit(u,t.ax,t.ay,kind.speed*.82);u.hp=Math.min(u.maxHp,u.hp+.37);continue}
  u.pose='run';
  const d=D(u.x,u.y,e.x,e.y);
  if(d>kind.reach**2){moveUnit(u,e.x,e.y,kind.speed);continue}
  u.pose='fight';
  hit(e,power*TICK,u.type==='wisp'?.82:.18);
  if(kind.block&&!ENEMIES[e.type].boss)e.held=true;
  if(u.type==='hound')e.slow=Math.max(e.slow,21);
  if(u.type==='wisp'){e.slow=Math.max(e.slow,31);for(const q of g.enemies)if(q!==e&&D(u.x,u.y,q.x,q.y)<29**2){hit(q,power*.16*TICK,.8);q.slow=Math.max(q.slow,12)}}
  const protectedByKisa=g.kisa.life>0&&D(u.x,u.y,g.kisa.x,g.kisa.y)<KISA.range**2;
  u.hp-=ENEMIES[e.type].attack*TICK*(protectedByKisa?.41:1);
  if((g.waveTick+u.id)%23===0)shot(g,u,e,u.type);
 }
 g.units=g.units.filter(u=>u.hp>0);
}
function stepOne(g){
 if(g.status!=='wave')return;
 g.ticks++;g.waveTick++;
 if(g.kisa.cd>0)g.kisa.cd--;
 if(g.kisa.life>0)g.kisa.life--;
 while(g.queue[g.cursor]?.at<=g.waveTick)spawn(g,g.queue[g.cursor++].type);
 for(const e of g.enemies)e.held=false;
 for(const t of g.towers){const m=TOWERS[t.type];if(m.form==='summon')summon(g,t,m);else shoot(g,t,m)}
 allies(g);
 const alive=[];const distance=pathLength(g.level);
 for(const e of g.enemies){
  const m=ENEMIES[e.type];
  if(e.hp<=0){g.gold+=m.reward;signal(g,'kill');continue}
  if(m.regen)e.hp=Math.min(e.maxHp,e.hp+m.regen*TICK);
  if(m.heal&&(g.waveTick+e.id)%90===0){
   for(const q of g.enemies)if(q.hp>0&&q!==e&&D(e.x,e.y,q.x,q.y)<73**2)q.hp=Math.min(q.maxHp,q.hp+q.maxHp*.063);
  }
  if(g.kisa.life>0&&!m.flying&&D(e.x,e.y,g.kisa.x,g.kisa.y)<KISA.range**2)e.slow=Math.max(e.slow,4);
  // Bosses ignore body blocks and retain more speed when slowed.
  const drag=e.held?.08:e.slow?(m.boss?.75:.52):1;
  e.d+=m.speed*drag*TICK;if(e.slow>0)e.slow--;
  [e.x,e.y]=pointOnPath(g.level,e.d);
  if(e.d>=distance){g.lives=Math.max(0,g.lives-m.impact);signal(g,'leak')}else alive.push(e);
 }
 g.enemies=alive;
 g.shots=g.shots.filter(s=>--s.life>0);
 if(g.lives<=0){g.status='lost';signal(g,'lost');return;}
 if(g.cursor>=g.queue.length&&!g.enemies.length){
  g.units.forEach(u=>{u.pose='idle';u.hp=u.maxHp});
  const won=g.wave>=map(g).waves.length;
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
 if(![g.gold,g.lives,g.wave,g.ticks,g.waveTick,g.cursor,g.serial].every(x=>Number.isSafeInteger(x)&&x>=0)||g.wave>CAMPAIGN[g.level].waves.length)return null;
 if(![g.towers,g.units,g.enemies,g.shots,g.events,g.queue].every(Array.isArray)||g.towers.length>14||g.units.length>14||g.enemies.length>100||g.queue.length>100)return null;
 if(g.towers.some(t=>!TOWERS[t.type]||!padOf(g,t.pad)||!Number.isInteger(t.rank)||t.rank<1||t.rank>3)
   ||g.enemies.some(e=>!ENEMIES[e.type]||![e.x,e.y,e.d,e.hp,e.maxHp].every(Number.isFinite))
   ||g.units.some(u=>!UNITS[u.type]||![u.x,u.y,u.hp,u.maxHp].every(Number.isFinite))
   ||!g.kisa||![g.kisa.x,g.kisa.y,g.kisa.cd,g.kisa.life].every(Number.isFinite))return null;
 const game=JSON.parse(JSON.stringify(g));if(!Number.isSafeInteger(game.eventSeq))game.eventSeq=0;return game;
}
