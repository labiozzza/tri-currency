import { LEVELS,layoutFor,adaptLayout,newGame,removePair,reshuffle,matchingPairs,freeIds,hintPair,validGame,CAMPAIGN_COUNT,campaignLevel,campaignSpecs } from './game.js';
import { animalSprite,animalIcon,NAMES } from './animals.js';
import { startCat } from './cat.js';
import { createAudio } from './audio.js';

const $=s=>document.querySelector(s),app=$('#app'),board=$('#board'),table=$('#table'),dialog=$('#dialog');
const KEY='animal-mahjong-save-v1';
let data;
try {data=JSON.parse(localStorage.getItem(KEY));}catch {}
if(!data||!Object.prototype.hasOwnProperty.call(LEVELS,data.level)||!data.games||typeof data.sound!=='boolean'||typeof data.music!=='boolean')
  data={level:'easy',games:{},sound:true,music:false};
for (const level of Object.keys(LEVELS)){
  if(!validGame(data.games[level])||data.games[level].level!==level)delete data.games[level];
  else data.games[level]=adaptLayout(data.games[level]);
}
data.faces=data.faces==='symbols'?'symbols':'animals';
data.ambient=['brook','forest','river','waterfall','rain'].includes(data.ambient)?data.ambient:'brook';
data.waterVolume=Number.isFinite(data.waterVolume)?Math.max(0,Math.min(100,data.waterVolume)):45;
data.mode=['classic','campaign','tray'].includes(data.mode)?data.mode:'classic';
data.chapters=data.chapters||{campaign:1,tray:1};
data.won=data.won||{campaign:[],tray:[]};data.history=data.history||{};data.records=data.records||{};
for (const mode of ['campaign','tray']){
 if(!Number.isInteger(data.chapters[mode])||data.chapters[mode]<1||data.chapters[mode]>CAMPAIGN_COUNT)data.chapters[mode]=1;
 if(!Array.isArray(data.won[mode]))data.won[mode]=[];
}
const currentChapter=()=>data.mode==='classic'?0:data.chapters[data.mode];
const slotKey=()=>data.mode==='classic'?data.level:data.mode+'-'+currentChapter();
const trayMode=()=>data.mode==='tray';
const complete=()=>!game.tiles.length&&!(game.tray||[]).length;
const saveGame=()=>{data.games[slotKey()]=game;save();};
function tileIcon(face){
 if(data.faces==='animals')return animalIcon(face);
 const suit=Math.floor(face/9),num=face%9+1,marks=['●','▮','✿','◆','✦'],color=['#147c66','#2575af','#c94338','#7956b0','#d08a20'][suit];
 return '<span class="symbol" style="--symbol-color:'+color+'"><b>'+num+'</b><i>'+marks[suit]+'</i></span>';
}
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const save=()=>{accrue();try{localStorage.setItem(KEY,JSON.stringify(data));}catch {}};
function getGame() {
 if(data.mode!=='classic')data.level=campaignLevel(currentChapter());
 const k=slotKey(),g=data.games[k],tray=g?.tray||[];
 if(g&&validGame(trayMode()?{...g,tiles:[...g.tiles,...tray],witness:null}:g))return g;
 return data.games[k]={...newGame(data.level,currentChapter()?0xA731+currentChapter()*719:seed(),currentChapter()),...(trayMode()?{tray:[]}:{} )};
}
let session=data.games[slotKey()]?'Партия сохранена':'Новая партия';
let game=getGame(),selected=null,hints=new Set(),ghosts=new Set(),suspended=false,frozen=false,blurred=false,paused=false,winTimer=0;
const COMBO_MS=4000;
let streak=0,lastMatch=0,comboTimer=0;
function resetCombo(){clearTimeout(comboTimer);streak=0;lastMatch=0;renderCombo();}
function renderCombo(){const el=$('#combo');if(!el)return;el.hidden=streak<2;el.textContent=streak>=2?'КОМБО ×'+Math.min(streak,5)+' · '+streak+' подряд':'';el.dataset.tier=String(Math.min(streak,5));}
function rewardPair(g){const now=performance.now();streak=now-lastMatch<=COMBO_MS&&streak?streak+1:1;lastMatch=now;clearTimeout(comboTimer);comboTimer=setTimeout(resetCombo,COMBO_MS);g.peakCombo=Math.max(Number(g.peakCombo)||0,streak);g.comboBonus=(Number.isSafeInteger(g.comboBonus)&&g.comboBonus>=0?g.comboBonus:0)+100*(Math.min(streak,5)-1);return g;}
// Only foreground play counts. Old saves start their clock at zero.
let clockGame=game,clockAnchor=performance.now(),clockRunning=true;
const duration=ms=>{const s=Math.floor(Math.max(0,Number(ms)||0)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function accrue(){
 const now=performance.now();
 if(clockGame===game&&clockRunning)game.elapsedMs=Math.min(86400000,(Number.isFinite(game.elapsedMs)?game.elapsedMs:0)+Math.max(0,now-clockAnchor));
 clockGame=game;clockAnchor=now;clockRunning=!paused&&!complete();
 if($('#elapsed'))$('#elapsed').textContent=duration(game.elapsedMs);
}
setInterval(accrue,1000);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const audio=createAudio(data);
app.insertAdjacentHTML('afterbegin',animalSprite());
const cat=startCat(app,table,$('#cat'));
const icons={
  sound:'<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="sound-on" d="M16 9q3 3 0 6 M19 6q6 6 0 12"/><path class="sound-off" d="M16 9l5 6m0-6-5 6"/></svg>',
  music:'<svg viewBox="0 0 24 24"><path d="M9 18V6l11-2v12 M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/></svg>'
};
$('#sound').innerHTML=icons.sound;$('#music').innerHTML=icons.music;
function settings() {
  for(const k of ['sound','music']){
    const el=$('#'+k);el.setAttribute('aria-pressed',String(data[k]));el.dataset.state=data[k]?'on':'off';
    el.setAttribute('aria-label',(data[k]?'Выключить ':'Включить ')+(k==='sound'?'звуки':'фон воды'));
    el.title=el.getAttribute('aria-label');
  }
}
settings();
for(const k of ['sound','music'])$('#'+k).addEventListener('click',()=>{
  data[k]=!data[k];save();settings();audio.update();if(k==='sound'&&data.sound)audio.play('select');
});
app.addEventListener('pointerdown',audio.unlock,{capture:true,passive:true});
window.addEventListener('keydown',audio.unlock,true);
function announce(s){$('#announce').textContent=s;}
function clearGhosts(){for(const a of ghosts){a.cancel();}ghosts.clear();document.querySelectorAll('.tile-ghost,.match-spark,.combo-ring,.combo-burst').forEach(e=>e.remove());}
function syncPause() {
  const away=document.hidden||suspended||frozen||blurred;
  const next=away||dialog.open;
  audio.pause(away);
  app.dataset.away=String(away);
  if(away)clearGhosts();
  if(next===paused)return;
  accrue();
  if(next)resetCombo();
  paused=next;clockRunning=!paused&&!complete();clockAnchor=performance.now();cat.pause(paused);
  if(!paused){fit();cat.measure();}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)blurred=false;syncPause();});
document.addEventListener('freeze',()=>{frozen=true;syncPause();});
document.addEventListener('resume',()=>{frozen=false;suspended=false;if(!document.hidden)blurred=false;syncPause();});
window.addEventListener('pagehide',()=>{suspended=true;save();syncPause();});
window.addEventListener('pageshow',()=>{suspended=false;frozen=false;if(!document.hidden)blurred=false;syncPause();});
window.addEventListener('blur',()=>{blurred=true;syncPause();});
window.addEventListener('focus',()=>{blurred=false;syncPause();});
dialog.addEventListener('close',syncPause);
// Some installed browsers omit a focus event on return. A visible user gesture
// also rearms input after a blur, while hidden/frozen pages stay paused.
for(const type of ['pointerdown','keydown'])window.addEventListener(type,()=>{
  if(!document.hidden&&!frozen&&!suspended&&blurred){blurred=false;syncPause();}
},{capture:true,passive:true});
function fit() {
  const vv=window.visualViewport,h=vv&&Math.abs(vv.scale-1)<.01?Math.min(innerHeight,vv.height):innerHeight;
  if(h>0)document.documentElement.style.setProperty('--app-height',h+'px');
  const {width,height,slots,layoutVersion,minX=0,minY=0}=layoutFor(game),r=table.getBoundingClientRect();
  const depth=Math.max(...slots.map(s=>s.z)),offset=layoutVersion===1?depth*2:0;
  board.dataset.layoutVersion=String(layoutVersion);
  const max={easy:94,medium:76,hard:65}[data.level];
  const ratio=1.19,pitch=Math.max(1,Math.min(max,(r.width-16-offset)/width,(r.height-14-offset)/(height*ratio)));
  board.style.width=(width*pitch+offset)+'px';board.style.height=(height*pitch*ratio+offset)+'px';
  table.classList.toggle('has-room',r.height-(height*pitch+offset)>78);
  for(const el of board.querySelectorAll('.tile')){
    const s=slots[Number(el.dataset.id)];
    Object.assign(el.style,{left:((s.x-minX)*pitch/2+(layoutVersion===1?s.z*2:0))+'px',top:((s.y-minY)*pitch*ratio/2+(layoutVersion===1?(depth-s.z)*2:0))+'px',
      width:Math.max(1,pitch-(layoutVersion===2?Math.min(3,pitch*.12):3))+'px',height:Math.max(1,pitch*ratio-(layoutVersion===2?Math.min(4,pitch*.14):4))+'px',zIndex:String(s.z*100+s.id+1)});
  }
}
if(window.ResizeObserver){const observer=new ResizeObserver(()=>{fit();cat.measure();});observer.observe(table);}
window.addEventListener('resize',fit);
window.visualViewport?.addEventListener('resize',fit);
function render() {
  const {slots}=layoutFor(game),ids=new Set(game.tiles.map(t=>t.id)),free=new Set(freeIds(slots,ids));
  const pairs=matchingPairs(slots,game.tiles),available=new Set(pairs.flat());
  app.dataset.mode=data.level;
  $('#session').textContent=session;
  $('#mode-detail').textContent=LEVELS[data.level].name+' · '+(Math.max(...slots.map(s=>s.z))+1)+' слоя';
  document.querySelectorAll('[data-mode-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modeChoice===data.mode)));
  $('#chapter').textContent=currentChapter()?'Уровень '+currentChapter()+' / 50':LEVELS[data.level].name;
  renderTray(slots);
  $('#total').textContent=' / '+slots.length;
  board.setAttribute('aria-label',LEVELS[data.level].name+' · '+slots.length+' плиток при старте');
  board.replaceChildren();
  for (const t of game.tiles) {
    const el=document.createElement('button');el.type='button';el.className='tile';
    el.dataset.id=t.id;el.dataset.face=t.face;el.dataset.layer=String(slots[t.id].z);el.innerHTML=tileIcon(t.face);
    el.classList.toggle('free',free.has(t.id));el.classList.toggle('selected',selected===t.id);
    el.classList.toggle('hint',hints.has(t.id));
    el.classList.toggle('available',available.has(t.id));
    const picked=game.tiles.find(q=>q.id===selected);
    el.classList.toggle('match-ready',!!picked&&picked.face===t.face&&t.id!==selected&&available.has(t.id));
    el.setAttribute('aria-disabled',String(!free.has(t.id)));
    el.setAttribute('aria-pressed',String(selected===t.id));
    el.setAttribute('aria-label',NAMES[t.face]+', слой '+(slots[t.id].z+1)+', '+(free.has(t.id)?'свободна':'заблокирована'));
    board.append(el);
  }
  $('#remaining').textContent=game.tiles.length+(game.tray||[]).length;$('#pairs').textContent=pairs.length;
  const cleared=(slots.length-game.tiles.length-(game.tray||[]).length)/2;$('#score').textContent=String(cleared*100+(Number.isSafeInteger(game.comboBonus)&&game.comboBonus>=0?game.comboBonus:0));renderCombo();$('#progress-label').textContent=cleared+'/'+(slots.length/2);$('#progress-fill').style.width=(cleared*200/slots.length)+'%';
  document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===data.level)));
  $('#hint').disabled=trayMode()?!free.size:!pairs.length;$('#shuffle').disabled=!game.tiles.length;$('#undo').disabled=!(data.history[slotKey()]||[]).length;
  fit();
}
function renderTray(slots){
 const t=$('#tray');t.hidden=!trayMode();t.replaceChildren();
 if(!trayMode())return;
 for(let i=0;i<4;i++){const el=document.createElement('span');el.className='tray-cell';const tile=(game.tray||[])[i];if(tile){el.classList.add('filled');el.innerHTML=tileIcon(tile.face);el.setAttribute('aria-label',NAMES[tile.face]);}t.append(el);}
}
function remember(){
 const h=data.history[slotKey()]||=[];h.push(JSON.parse(JSON.stringify(game)));if(h.length>16)h.shift();
 // Keep undo history bounded across 100 levels; completed boards remain intact.
 const keys=Object.keys(data.history);for(const k of keys.slice(0,Math.max(0,keys.length-12)))if(k!==slotKey())delete data.history[k];
}
function undo(){
 const h=data.history[slotKey()]||[];if(!h.length)return;
 resetCombo();clearTimeout(winTimer);clearGhosts();game=h.pop();if(currentChapter()&&!complete())data.won[data.mode]=data.won[data.mode].filter(n=>n!==currentChapter());selected=null;hints.clear();session='Ход отменён';saveGame();render();audio.play('select');
}
function trackAnimation(el, frames, options){
  const anim=el.animate(frames,options);
  ghosts.add(anim);anim.finished.catch(()=>{}).finally(()=>{ghosts.delete(anim);el.remove();});
}
function boardEnter(){
  board.classList.remove('board-enter');
  if(!motion.matches){void board.offsetWidth;board.classList.add('board-enter');}
}
function animateGone(elements) {
  if(paused||motion.matches)return;
  const a=app.getBoundingClientRect(),rs=elements.filter(Boolean).map(el=>({el,r:el.getBoundingClientRect()}));
  if(!rs.length)return;
  const x=rs.reduce((n,q)=>n+q.r.left+q.r.width/2,0)/rs.length-a.left;
  const y=rs.reduce((n,q)=>n+q.r.top+q.r.height/2,0)/rs.length-a.top;
  for(const [j,{el,r}] of rs.entries()){
    const clone=el.cloneNode(true),dx=x-(r.left-a.left+r.width/2),dy=y-(r.top-a.top+r.height/2);
    clone.removeAttribute('id');clone.className='tile tile-ghost';clone.setAttribute('aria-hidden','true');clone.removeAttribute('aria-pressed');clone.removeAttribute('aria-disabled');clone.tabIndex=-1;clone.inert=true;
    Object.assign(clone.style,{left:(r.left-a.left)+'px',top:(r.top-a.top)+'px',width:r.width+'px',height:r.height+'px',zIndex:'1100',pointerEvents:'none'});
    app.append(clone);const rot=j%2?12:-12,arc=Math.min(28,r.height*.37);
    trackAnimation(clone,[{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+dx*.46+'px,'+(dy*.46-arc)+'px) rotate('+rot+'deg) scale(.92)',opacity:1,offset:.42},{transform:'translate('+dx+'px,'+dy+'px) rotate(0deg) scale(.52)',opacity:1,offset:.72},{transform:'translate('+dx+'px,'+dy+'px) scale(.03)',opacity:0}],{duration:420,easing:'cubic-bezier(.22,.68,.26,1)'});
  }
  const tier=Math.min(streak,5),ring=document.createElement('i');ring.className='combo-ring';ring.setAttribute('aria-hidden','true');ring.style.left=x+'px';ring.style.top=y+'px';app.append(ring);
  trackAnimation(ring,[{transform:'translate(-50%,-50%) scale(.12)',opacity:0},{transform:'translate(-50%,-50%) scale(.6)',opacity:.95,offset:.15},{transform:'translate(-50%,-50%) scale('+ (1.3+tier*.18)+')',opacity:0}],{duration:380,delay:260,easing:'ease-out'});
  for(let i=0;i<8+tier*3;i++){
    const spark=document.createElement('i'),theta=i*2.399963,dist=24+(i%5)*7+tier*6,dx=Math.cos(theta)*dist,dy=Math.sin(theta)*dist;
    spark.className='match-spark';spark.setAttribute('aria-hidden','true');spark.style.left=(x-3)+'px';spark.style.top=(y-3)+'px';spark.style.setProperty('--spark',['#ffd779','#a9f0d0','#fff0bf'][i%3]);app.append(spark);
    trackAnimation(spark,[{transform:'scale(.25)',opacity:0},{transform:'translate('+dx*.3+'px,'+dy*.3+'px) scale(1)',opacity:1,offset:.18},{transform:'translate('+dx+'px,'+(dy+12)+'px) rotate(130deg) scale(.15)',opacity:0}],{duration:370+tier*25,delay:280,easing:'ease-out'});
  }
  if(tier>=2){const label=document.createElement('b');label.className='combo-burst';label.textContent='+'+(100*tier)+' · ×'+tier;label.style.left=x+'px';label.style.top=y+'px';app.append(label);trackAnimation(label,[{transform:'translate(-50%,0) scale(.7)',opacity:0},{transform:'translate(-50%,-18px) scale(1.08)',opacity:1,offset:.25},{transform:'translate(-50%,-48px) scale(.85)',opacity:0}],{duration:600,delay:240,easing:'ease-out'});}
}
function animateIntoTray(el,index){
 if(paused||motion.matches||!el)return;
 const target=$('#tray').children[index];if(!target)return;
 const r=el.getBoundingClientRect(),to=target.getBoundingClientRect(),a=app.getBoundingClientRect(),clone=el.cloneNode(true);
 clone.className='tile tile-ghost';clone.setAttribute('aria-hidden','true');clone.tabIndex=-1;
 Object.assign(clone.style,{left:(r.left-a.left)+'px',top:(r.top-a.top)+'px',width:r.width+'px',height:r.height+'px',zIndex:'1100',pointerEvents:'none'});
 app.append(clone);const dx=to.left+to.width*.5-r.left-r.width*.5,dy=to.top+to.height*.5-r.top-r.height*.5,scale=Math.min(to.width/r.width,to.height/r.height);
 trackAnimation(clone,[{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:.25}],{duration:225,easing:'cubic-bezier(.2,.8,.2,1)'});
}
function choose(id,el) {
  if(paused)return;
  const {slots}=layoutFor(game),free=new Set(freeIds(slots,new Set(game.tiles.map(t=>t.id))));
  if(!free.has(id)){audio.play('blocked');announce('Плитка закрыта сверху или с двух сторон');return;}
  hints.clear();
  if(trayMode()){
    const item=game.tiles.find(t=>t.id===id);if(!item||(game.tray||[]).length>=4)return;
    remember();const tray=[...(game.tray||[])],match=tray.findIndex(t=>t.face===item.face);
    if(match>=0){const target=$('#tray').children[match];tray.splice(match,1);rewardPair(game);animateGone([el,target]);audio.play(streak>=2?'combo':'match');cat.react();}
    else {animateIntoTray(el,tray.length);tray.push(item);audio.play('select');}
    game={...game,tiles:game.tiles.filter(t=>t.id!==id),tray,witness:null};saveGame();render();
    if(complete()){audio.play('win');showWin(true);}else if(tray.length>=4)trayLost();
    return;
  }
  if(selected===id){selected=null;render();return;}
  if(selected===null){selected=id;audio.play('select');render();board.querySelector('[data-id="'+id+'"]')?.focus({preventScroll:true});return;}
  const first=game.tiles.find(t=>t.id===selected),second=game.tiles.find(t=>t.id===id);
  if(!first||!second)return;
  if(first.face!==second.face){selected=id;audio.play('invalid');render();announce('Зверята разные. Попробуй другую пару.');return;}
  const old=game,next=removePair(game,selected,id);
  if(next===old){selected=null;render();return;}
  const elements=[board.querySelector('[data-id="'+selected+'"]'),el];
  remember();game=rewardPair(next);animateGone(elements);saveGame();
  selected=null;session=game.tiles.length?'Партия идёт':'Уровень пройден';render();cat.react();announce('Пара снята. Осталось '+game.tiles.length);
  if(!game.tiles.length){
    audio.play('win');const won=game;
    clearTimeout(winTimer);winTimer=setTimeout(()=>{if(game===won&&!dialog.open)showWin(true);},motion.matches?0:470);
  } else audio.play(streak>=2?'combo':'match');
  if(game.tiles.length&&!matchingPairs(slots,game.tiles).length)deadlock();
}
board.addEventListener('click',e=>{
  const el=e.target.closest('.tile');if(el)choose(Number(el.dataset.id),el);
});
function winStats(){
 accrue();const key=slotKey(),old=data.records[key]||{},ms=Math.max(0,Math.round(game.elapsedMs||0)),peak=Math.max(1,Number(game.peakCombo)||1);
 const bestMs=old.bestMs>0?Math.min(old.bestMs,Math.max(1000,ms)):Math.max(1000,ms);
 const bestCombo=Math.max(Number(old.bestCombo)||0,peak);
 data.records[key]={bestMs,bestCombo};save();
 return 'Время: '+duration(ms)+' · Лучшее: '+duration(bestMs)+'\nМакс. комбо: ×'+peak+' · Лучшее: ×'+bestCombo;
}
function showWin(ceremony=false){
 const stats=winStats();
  if(currentChapter()){const list=data.won[data.mode];if(!list.includes(currentChapter()))list.push(currentChapter());save();const n=currentChapter()+1;message('Уровень пройден!','Все пары собраны!\n'+stats,n<=CAMPAIGN_COUNT?[['Следующий уровень →',()=>openMode(data.mode,n)],['Ещё раз',fresh]]:[['Ещё раз',fresh]],'★','win',ceremony);return;}
  const all=Object.keys(LEVELS),next=all[all.indexOf(data.level)+1];
  const actions=next?[[LEVELS[next].name+' уровень →',()=>switchLevel(next)],['Сыграть ещё',fresh]]:[['Сыграть ещё',fresh]];
  message('Уровень пройден!','Все '+(layoutFor(game).slots.length/2)+' пар нашли друг друга.\n'+stats,actions,'★','win',ceremony);
}
function addFollow(){
 const key='mahjong-follow-dismissed';try{if(localStorage.getItem(key)==='1')return}catch{}
 const card=document.createElement('aside');card.className='follow-card';
 card.innerHTML='<div><strong>Игры Свята</strong><small>Ещё разработки и разборы</small></div><a href="https://www.instagram.com/bysviat/" target="_blank" rel="noopener noreferrer">@bysviat ↗</a>';
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Скрыть предложение');close.onclick=()=>{try{localStorage.setItem(key,'1')}catch{}card.remove()};card.append(close);
 $('#dialog-buttons').before(card);
}
function message(title,copy,buttons,art='🐾',kind='',ceremony=false) {
  dialog.querySelector('.follow-card')?.remove();
  dialog.classList.toggle('win',kind==='win');dialog.querySelector('.volume-control')?.remove();
  const celebrate=dialog.querySelector('.celebration');celebrate.replaceChildren();
  if(ceremony&&!motion.matches){
    const colors=['#df7f74','#e1ac46','#62b3a0','#9a83c1'];
    for(let i=0;i<22;i++){
      const bit=document.createElement('i');
      for(const [name,value] of Object.entries({x:((i*47)%100)+'%',color:colors[i%4],duration:(830+(i%5)*125)+'ms',
        delay:((i*69)%330)+'ms',drift:(((i*41)%99)-49)+'px'}))bit.style.setProperty('--'+name,value);
      celebrate.append(bit);
    }
  }
  $('#dialog-title').textContent=title;$('#dialog-copy').textContent=copy;
  dialog.querySelector('.dialog-art').textContent=art;
  const box=$('#dialog-buttons');box.classList.remove('chapter-grid');box.replaceChildren();
  for(const [label,action] of buttons){
    const b=document.createElement('button');b.textContent=label;
    b.addEventListener('click',()=>{dialog.close();syncPause();action();});box.append(b);
  }
  if(kind==='win')addFollow();
  if(!dialog.open)dialog.showModal();syncPause();
}
function fresh(){
  resetCombo();
  clearTimeout(winTimer);clearGhosts();game={...newGame(data.level,currentChapter()?0xA731+currentChapter()*719:seed(),currentChapter()),...(trayMode()?{tray:[]}:{} )};data.games[slotKey()]=game;data.history[slotKey()]=[];
  session='Новая партия';selected=null;hints.clear();save();render();boardEnter();audio.play('new');announce('Новая игра');
}
function doShuffle(){
  resetCombo();
  clearGhosts();remember();game={...reshuffle(trayMode()?{...game,tiles:[...game.tiles,...(game.tray||[])],tray:[],witness:null}:game)};data.games[slotKey()]=game;selected=null;hints.clear();
  session='Плитки перемешаны';save();render();boardEnter();audio.play('shuffle');announce('Плитки перемешаны. Снятые пары сохранены.');
}
function trayLost(){message('Лоток заполнен','Собери пары до заполнения всех четырёх ячеек.',[['Отменить ход',undo],['Начать заново',fresh]],'!');}
function deadlock(){
  message('Нет доступных пар','Перемешай оставшиеся плитки. Снятые пары сохранятся.',
    [['Перемешать',doShuffle],['Позже',()=>{}]],'✦');
}
$('#close').addEventListener('click',()=>dialog.close());
$('#help').addEventListener('click',()=>message('Как играть',
  trayMode()?'Снимай свободные плитки в лоток. Две одинаковые исчезают. Если четыре ячейки заполнены разными плитками, уровень проигран.':'Найди двух одинаковых зверят. Плитка свободна, если сверху ничего нет и хотя бы один бок открыт. Нажми на две одинаковые свободные плитки. ✦ покажет пару. В новых партиях встречаются зверята и герои.',
  [['Понятно',()=>{}]],'✦'));
$('#hint').addEventListener('click',()=>{
 resetCombo();
  if(trayMode()){const fr=freeIds(layoutFor(game).slots,new Set(game.tiles.map(t=>t.id)));const t=game.tiles.find(t=>fr.includes(t.id)&&(game.tray||[]).some(a=>a.face===t.face));const p=t?[t.id]:hintPair(game)||fr.slice(0,1);hints=new Set(p);render();audio.play('hint');return;}
  const p=hintPair(game);if(!p){deadlock();return;}
  selected=null;hints=new Set(p);render();audio.play('hint');announce('Подсказка: '+NAMES[game.tiles.find(t=>t.id===p[0]).face]);
});
$('#shuffle').addEventListener('click',()=>message('Перемешать?','Снятые пары сохранятся.',
  [['Перемешать',doShuffle],['Отмена',()=>{}]],'⤨'));
$('#new').addEventListener('click',()=>message('Новая игра?','Текущая партия этого уровня начнётся заново. В новой раскладке будут зверята и герои.',
  [['Начать',fresh],['Отмена',()=>{}]],'↻'));
function switchLevel(level){
  resetCombo();
  if(level===data.level&&data.mode==='classic'){render();return;}
  data.mode='classic';
  clearTimeout(winTimer);clearGhosts();
  data.level=level;session=data.games[level]?'Партия продолжена':'Новая партия';
  game=getGame();selected=null;hints.clear();save();render();boardEnter();audio.play('new');
  announce(session+' · '+LEVELS[level].name+' · '+layoutFor(game).slots.length+' плиток при старте');
  if(!game.tiles.length){session='Уровень пройден';render();showWin();}
  else if(!matchingPairs(layoutFor(game).slots,game.tiles).length)deadlock();
}
function openMode(mode,chapter=1){
 resetCombo();
 clearTimeout(winTimer);clearGhosts();data.mode=mode;data.chapters[mode]=chapter;
 game=getGame();selected=null;hints.clear();session='Уровень '+chapter;save();render();boardEnter();audio.play('new');
 if(complete())showWin();else if(trayMode()&&(game.tray||[]).length>=4)trayLost();else if(!trayMode()&&!matchingPairs(layoutFor(game).slots,game.tiles).length)deadlock();
}
function chooseChapter(mode=data.mode){
 if(mode==='classic'){message('Классика','Выбери сложность.',Object.entries(LEVELS).map(([k,v])=>[v.name,()=>switchLevel(k)]),'♟');return;}
 message(mode==='tray'?'Сбор пар':'Кампания','50 уровней · выбери любую раскладку.',[],'★');
 const box=$('#dialog-buttons');box.classList.add('chapter-grid');
 for(let n=1;n<=CAMPAIGN_COUNT;n++){const b=document.createElement('button');b.textContent=n+(data.won[mode].includes(n)?' ✓':'');b.dataset.difficulty=campaignLevel(n);b.addEventListener('click',()=>{box.classList.remove('chapter-grid');dialog.close();openMode(mode,n);});box.append(b);}
}
$('#menu').addEventListener('click',()=>message('Режим игры','Три классические сложности, 50 уровней кампании и 50 уровней лотка.',[['Классика',()=>chooseChapter('classic')],['Кампания',()=>chooseChapter('campaign')],['Сбор пар',()=>chooseChapter('tray')]],'♟'));
document.querySelectorAll('[data-mode-choice]').forEach(b=>b.addEventListener('click',()=>{const m=b.dataset.modeChoice;if(m==='classic'){chooseChapter(m);}else if(m===data.mode){chooseChapter(m);}else openMode(m,data.chapters[m]);}));
$('#chapter').addEventListener('click',()=>chooseChapter());
$('#undo').addEventListener('click',undo);
function showSettings(){message('Настройки','Звуки плиток и природа управляются отдельно.',[[data.sound?'Звуки: вкл':'Звуки: выкл',()=>{$('#sound').click();showSettings();}],[data.music?'Природа: играет':'Природа: пауза',()=>{$('#music').click();showSettings();}],[data.faces==='animals'?'Плитки: животные':'Плитки: символы',()=>{data.faces=data.faces==='animals'?'symbols':'animals';save();render();showSettings();}],['Как играть',()=>$('#help').click()],['Начать заново',()=>$('#new').click()],['Закрыть',()=>{}]],'♫');const label=document.createElement('label');label.className='volume-control';label.textContent='Громкость природы ';const input=document.createElement('input');input.type='range';input.min=0;input.max=100;input.value=data.waterVolume;input.addEventListener('input',()=>{data.waterVolume=Number(input.value);save();audio.update();});label.append(input);const scene=document.createElement('div');scene.className='ambient-choices';for(const [key,name] of Object.entries({brook:'Ручей',forest:'Лес',river:'Река',waterfall:'Водопад',rain:'Дождь'})){const b=document.createElement('button');b.type='button';b.dataset.ambient=key;b.textContent=name;b.setAttribute('aria-pressed',String(data.ambient===key));b.addEventListener('click',()=>{data.ambient=key;data.music=true;save();audio.update();showSettings();});scene.append(b);}label.append(scene);$('#dialog-buttons').before(label);}
$('#settings').addEventListener('click',showSettings);

for(const type of ['gesturestart','gesturechange','dblclick','contextmenu','wheel'])
  app.addEventListener(type,e=>{if(type!=='wheel'||!e.target.closest('.chapter-grid'))e.preventDefault();},{passive:false});
// Capture DOM zoom combinations on the entire page, including desktop margins.
window.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)e.preventDefault()},{capture:true,passive:false});
window.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
  if(['+','-','=','_','0'].includes(e.key)||['Equal','Minus','Digit0','NumpadAdd','NumpadSubtract','Numpad0'].includes(e.code))
    e.preventDefault();
},{capture:true,passive:false});
if(complete())session='Уровень пройден';
save();render();syncPause();
if(complete())showWin();
else if(trayMode()&&(game.tray||[]).length>=4)trayLost();
else if(!trayMode()&&!matchingPairs(layoutFor(game).slots,game.tiles).length)deadlock();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
