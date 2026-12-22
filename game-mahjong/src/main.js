import { LEVELS,layoutFor,adaptLayout,newGame,removePair,reshuffle,matchingPairs,freeIds,hintPair,validGame } from './game.js';
import { animalSprite,animalIcon,NAMES } from './animals.js';
import { startCat } from './cat.js';
import { createAudio } from './audio.js';

const $=s=>document.querySelector(s),app=$('#app'),board=$('#board'),table=$('#table'),dialog=$('#dialog');
const KEY='animal-mahjong-save-v1';
let data;
try {data=JSON.parse(localStorage.getItem(KEY));}catch {}
if(!data||!Object.hasOwn(LEVELS,data.level)||!data.games||typeof data.sound!=='boolean'||typeof data.music!=='boolean')
  data={level:'easy',games:{},sound:true,music:false};
for (const level of Object.keys(LEVELS)){
  if(!validGame(data.games[level])||data.games[level].level!==level)delete data.games[level];
  else data.games[level]=adaptLayout(data.games[level]);
}
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));}catch {}};
function getGame() {return data.games[data.level] ||= newGame(data.level,seed());}
let session=data.games[data.level]?'Партия сохранена':'Новая партия';
let game=getGame(),selected=null,hints=new Set(),ghosts=new Set(),suspended=false,frozen=false,blurred=false,paused=false,winTimer=0;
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
    el.setAttribute('aria-label',(data[k]?'Выключить ':'Включить ')+(k==='sound'?'звуки':'музыку'));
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
function clearGhosts(){for(const a of ghosts){a.cancel();}ghosts.clear();document.querySelectorAll('.tile-ghost,.match-spark').forEach(e=>e.remove());}
function syncPause() {
  const away=document.hidden||suspended||frozen||blurred;
  const next=away||dialog.open;
  audio.pause(away||(dialog.open&&!dialog.classList.contains('win')));
  app.dataset.away=String(away);
  if(away)clearGhosts();
  if(next===paused)return;
  paused=next;cat.pause(paused);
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
  const pitch=Math.max(1,Math.min(max,(r.width-22-offset)/(width),(r.height-22-offset)/height));
  board.style.width=(width*pitch+offset)+'px';board.style.height=(height*pitch+offset)+'px';
  table.classList.toggle('has-room',r.height-(height*pitch+offset)>78);
  for(const el of board.querySelectorAll('.tile')){
    const s=slots[Number(el.dataset.id)];
    Object.assign(el.style,{left:((s.x-minX)*pitch/2+(layoutVersion===1?s.z*2:0))+'px',top:((s.y-minY)*pitch/2+(layoutVersion===1?(depth-s.z)*2:0))+'px',
      width:Math.max(1,pitch-(layoutVersion===2?Math.min(3,pitch*.12):3))+'px',height:Math.max(1,pitch-(layoutVersion===2?Math.min(4,pitch*.14):4))+'px',zIndex:String(s.z*100+s.id+1)});
  }
}
const observer=new ResizeObserver(()=>{fit();cat.measure();});
observer.observe(table);
window.addEventListener('resize',fit);
window.visualViewport?.addEventListener('resize',fit);
function render() {
  const {slots}=layoutFor(game),ids=new Set(game.tiles.map(t=>t.id)),free=new Set(freeIds(slots,ids));
  const pairs=matchingPairs(slots,game.tiles),available=new Set(pairs.flat());
  app.dataset.mode=data.level;
  $('#session').textContent=session;
  $('#mode-detail').textContent=LEVELS[data.level].name+' · '+LEVELS[data.level].layers.length+' слоя';
  $('#total').textContent=' / '+slots.length;
  board.setAttribute('aria-label',LEVELS[data.level].name+' · '+slots.length+' плиток при старте');
  board.replaceChildren();
  for (const t of game.tiles) {
    const el=document.createElement('button');el.type='button';el.className='tile';
    el.dataset.id=t.id;el.dataset.face=t.face;el.dataset.layer=String(slots[t.id].z);el.innerHTML=animalIcon(t.face);
    el.classList.toggle('free',free.has(t.id));el.classList.toggle('selected',selected===t.id);
    el.classList.toggle('hint',hints.has(t.id));
    el.classList.toggle('available',data.level==='easy'&&available.has(t.id));
    el.setAttribute('aria-disabled',String(!free.has(t.id)));
    el.setAttribute('aria-pressed',String(selected===t.id));
    el.setAttribute('aria-label',NAMES[t.face]+', слой '+(slots[t.id].z+1)+', '+(free.has(t.id)?'свободна':'заблокирована'));
    board.append(el);
  }
  $('#remaining').textContent=game.tiles.length;$('#pairs').textContent=pairs.length;
  document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===data.level)));
  $('#hint').disabled=!pairs.length;$('#shuffle').disabled=!game.tiles.length;
  fit();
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
  for(const el of elements){
    if(!el)continue;
    const r=el.getBoundingClientRect(),a=app.getBoundingClientRect(),clone=el.cloneNode(true);
    clone.removeAttribute('id');clone.className='tile tile-ghost';clone.setAttribute('aria-hidden','true');
    clone.removeAttribute('aria-pressed');clone.removeAttribute('aria-disabled');clone.tabIndex=-1;clone.inert=true;
    Object.assign(clone.style,{left:(r.left-a.left)+'px',top:(r.top-a.top)+'px',width:r.width+'px',
      height:r.height+'px',zIndex:'1100',pointerEvents:'none'});
    app.append(clone);
    trackAnimation(clone,[{transform:'scale(1)',opacity:1},{transform:'scale(1.06)',opacity:1,offset:.23},
      {transform:'translateY(-7px) scale(.28)',opacity:0}],{duration:280,easing:'cubic-bezier(.22,.75,.2,1)'});
    for(let i=0;i<6;i++){
      const spark=document.createElement('i'),theta=(i+.25)*Math.PI/3;
      const distance=Math.min(35,r.width*.72),x=Math.cos(theta)*distance,y=Math.sin(theta)*distance;
      spark.className='match-spark';spark.setAttribute('aria-hidden','true');
      spark.style.left=r.left-a.left+r.width*.5-3+'px';spark.style.top=r.top-a.top+r.height*.5-3+'px';
      spark.style.setProperty('--spark',['#ffd779','#a9f0d0','#fff0bf'][i%3]);app.append(spark);
      trackAnimation(spark,[{transform:'scale(.25)',opacity:0},{transform:`translate(${x*.36}px,${y*.36}px) scale(1)`,opacity:.75,offset:.25},
        {transform:`translate(${x}px,${y}px) scale(.18)`,opacity:0}],{duration:335,easing:'ease-out'});
    }
  }
}
function choose(id,el) {
  if(paused)return;
  const {slots}=layoutFor(game),free=new Set(freeIds(slots,new Set(game.tiles.map(t=>t.id))));
  if(!free.has(id)){audio.play('blocked');announce('Плитка закрыта сверху или с двух сторон');return;}
  hints.clear();
  if(selected===id){selected=null;render();return;}
  if(selected===null){selected=id;audio.play('select');render();board.querySelector('[data-id="'+id+'"]')?.focus({preventScroll:true});return;}
  const first=game.tiles.find(t=>t.id===selected),second=game.tiles.find(t=>t.id===id);
  if(!first||!second)return;
  if(first.face!==second.face){selected=id;audio.play('invalid');render();announce('Зверята разные. Попробуй другую пару.');return;}
  const old=game,next=removePair(game,selected,id);
  if(next===old){selected=null;render();return;}
  const elements=[board.querySelector('[data-id="'+selected+'"]'),el];
  animateGone(elements);game=next;data.games[data.level]=game;save();
  selected=null;session=game.tiles.length?'Партия идёт':'Уровень пройден';render();cat.react();announce('Пара снята. Осталось '+game.tiles.length);
  if(!game.tiles.length){
    audio.play('win');const won=game;
    clearTimeout(winTimer);winTimer=setTimeout(()=>{if(game===won&&!dialog.open)showWin(true);},motion.matches?0:305);
  } else audio.play('match');
  if(game.tiles.length&&!matchingPairs(slots,game.tiles).length)deadlock();
}
board.addEventListener('click',e=>{
  const el=e.target.closest('.tile');if(el)choose(Number(el.dataset.id),el);
});
function showWin(ceremony=false){
  const all=Object.keys(LEVELS),next=all[all.indexOf(data.level)+1];
  const actions=next?[[LEVELS[next].name+' уровень →',()=>switchLevel(next)],['Сыграть ещё',fresh]]:[['Сыграть ещё',fresh]];
  message('Уровень пройден!','Все '+(layoutFor(game).slots.length/2)+' пар нашли друг друга.',actions,'★','win',ceremony);
}
function message(title,copy,buttons,art='🐾',kind='',ceremony=false) {
  dialog.classList.toggle('win',kind==='win');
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
  const box=$('#dialog-buttons');box.replaceChildren();
  for(const [label,action] of buttons){
    const b=document.createElement('button');b.textContent=label;
    b.addEventListener('click',()=>{dialog.close();syncPause();action();});box.append(b);
  }
  if(!dialog.open)dialog.showModal();syncPause();
}
function fresh(){
  clearTimeout(winTimer);clearGhosts();game=newGame(data.level,seed());data.games[data.level]=game;
  session='Новая партия';selected=null;hints.clear();save();render();boardEnter();audio.play('new');announce('Новая игра');
}
function doShuffle(){
  clearGhosts();game=reshuffle(game);data.games[data.level]=game;selected=null;hints.clear();
  session='Плитки перемешаны';save();render();boardEnter();audio.play('shuffle');announce('Плитки перемешаны. Снятые пары сохранены.');
}
function deadlock(){
  message('Нет доступных пар','Перемешай оставшиеся плитки. Снятые пары сохранятся.',
    [['Перемешать',doShuffle],['Позже',()=>{}]],'✦');
}
$('#close').addEventListener('click',()=>dialog.close());
$('#help').addEventListener('click',()=>message('Как играть',
  'Найди двух одинаковых зверят. Плитка свободна, если сверху ничего нет и хотя бы один бок открыт. Нажми на две одинаковые свободные плитки. ✦ покажет пару. В новых партиях встречаются зверята и герои.',
  [['Понятно',()=>{}]],'✦'));
$('#hint').addEventListener('click',()=>{
  const p=hintPair(game);if(!p){deadlock();return;}
  selected=null;hints=new Set(p);render();audio.play('hint');announce('Подсказка: '+NAMES[game.tiles.find(t=>t.id===p[0]).face]);
});
$('#shuffle').addEventListener('click',()=>message('Перемешать?','Снятые пары сохранятся.',
  [['Перемешать',doShuffle],['Отмена',()=>{}]],'⤨'));
$('#new').addEventListener('click',()=>message('Новая игра?','Текущая партия этого уровня начнётся заново. В новой раскладке будут зверята и герои.',
  [['Начать',fresh],['Отмена',()=>{}]],'↻'));
function switchLevel(level){
  if(level===data.level)return;
  clearTimeout(winTimer);clearGhosts();
  data.level=level;session=data.games[level]?'Партия продолжена':'Новая партия';
  game=getGame();selected=null;hints.clear();save();render();boardEnter();audio.play('new');
  announce(session+' · '+LEVELS[level].name+' · '+layoutFor(game).slots.length+' плиток при старте');
  if(!game.tiles.length){session='Уровень пройден';render();showWin();}
  else if(!matchingPairs(layoutFor(game).slots,game.tiles).length)deadlock();
}
document.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>switchLevel(b.dataset.level)));
for(const type of ['gesturestart','gesturechange','dblclick','contextmenu','wheel'])
  app.addEventListener(type,e=>e.preventDefault(),{passive:false});
// Capture DOM zoom combinations on the entire page, including desktop margins.
window.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)e.preventDefault()},{capture:true,passive:false});
window.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
  if(['+','-','=','_','0'].includes(e.key)||['Equal','Minus','Digit0','NumpadAdd','NumpadSubtract','Numpad0'].includes(e.code))
    e.preventDefault();
},{capture:true,passive:false});
if(!game.tiles.length)session='Уровень пройден';
save();render();syncPause();
if(!game.tiles.length)showWin();
else if(!matchingPairs(layoutFor(game).slots,game.tiles).length)deadlock();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
