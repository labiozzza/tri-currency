import { LEVELS,layout,newGame,removePair,reshuffle,matchingPairs,freeIds,hintPair,validGame } from './game.js';
import { animalSprite,animalIcon,NAMES } from './animals.js';
import { startCat } from './cat.js';
import { createAudio } from './audio.js';

const $=s=>document.querySelector(s),app=$('#app'),board=$('#board'),table=$('#table'),dialog=$('#dialog');
const KEY='animal-mahjong-save-v1';
let data;
try {data=JSON.parse(localStorage.getItem(KEY));}catch {}
if(!data||!Object.hasOwn(LEVELS,data.level)||!data.games||typeof data.sound!=='boolean'||typeof data.music!=='boolean')
  data={level:'easy',games:{},sound:false,music:false};
for (const level of Object.keys(LEVELS)) if(!validGame(data.games[level])||data.games[level].level!==level)delete data.games[level];
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));}catch {}};
function getGame() {return data.games[data.level] ||= newGame(data.level,seed());}
let game=getGame(),selected=null,hints=new Set(),ghosts=new Set(),suspended=false,frozen=false,blurred=false,paused=false;
const audio=createAudio(data);
app.insertAdjacentHTML('afterbegin',animalSprite());
const cat=startCat(app,table,$('#cat'));
const icons={
  sound:'<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12"/></svg>',
  music:'<svg viewBox="0 0 24 24"><path d="M9 18V6l11-2v12 M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/></svg>'
};
$('#sound').innerHTML=icons.sound;$('#music').innerHTML=icons.music;
function settings() {
  for(const k of ['sound','music']){
    const el=$('#'+k);el.setAttribute('aria-pressed',String(data[k]));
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
function clearGhosts(){for(const a of ghosts){a.cancel();}ghosts.clear();document.querySelectorAll('.tile-ghost').forEach(e=>e.remove());}
function syncPause() {
  const next=document.hidden||suspended||frozen||blurred||dialog.open;
  if(next===paused)return;
  paused=next;audio.pause(paused);cat.pause(paused);
  if(paused)clearGhosts();else {fit();cat.measure();}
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
  const {width,height,slots}=layout(data.level),r=table.getBoundingClientRect();
  const depth=Math.max(...slots.map(s=>s.z)),offset=depth*2;
  const max={easy:94,medium:76,hard:65}[data.level];
  const pitch=Math.max(1,Math.min(max,(r.width-22-offset)/(width),(r.height-22-offset)/height));
  board.style.width=(width*pitch+offset)+'px';board.style.height=(height*pitch+offset)+'px';
  table.classList.toggle('has-room',r.height-(height*pitch+offset)>78);
  for(const el of board.querySelectorAll('.tile')){
    const s=slots[Number(el.dataset.id)];
    Object.assign(el.style,{left:(s.x*pitch/2+s.z*2)+'px',top:(s.y*pitch/2+(depth-s.z)*2)+'px',
      width:Math.max(1,pitch-3)+'px',height:Math.max(1,pitch-4)+'px',zIndex:String(s.z*100+s.id+1)});
  }
}
const observer=new ResizeObserver(()=>{fit();cat.measure();});
observer.observe(table);
window.addEventListener('resize',fit);
window.visualViewport?.addEventListener('resize',fit);
function render() {
  const {slots}=layout(data.level),ids=new Set(game.tiles.map(t=>t.id)),free=new Set(freeIds(slots,ids));
  const pairs=matchingPairs(slots,game.tiles),available=new Set(pairs.flat());
  board.replaceChildren();
  for (const t of game.tiles) {
    const el=document.createElement('button');el.type='button';el.className='tile';
    el.dataset.id=t.id;el.dataset.face=t.face;el.innerHTML=animalIcon(t.face);
    el.classList.toggle('free',free.has(t.id));el.classList.toggle('selected',selected===t.id);
    el.classList.toggle('hint',hints.has(t.id));
    el.classList.toggle('available',data.level==='easy'&&available.has(t.id));
    el.setAttribute('aria-disabled',String(!free.has(t.id)));
    el.setAttribute('aria-pressed',String(selected===t.id));
    el.setAttribute('aria-label',NAMES[t.face]+', '+(free.has(t.id)?'свободна':'заблокирована'));
    board.append(el);
  }
  $('#remaining').textContent=game.tiles.length;$('#pairs').textContent=pairs.length;
  document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===data.level)));
  $('#hint').disabled=!pairs.length;$('#shuffle').disabled=!game.tiles.length;
  fit();
}
function animateGone(elements) {
  if(paused||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const el of elements){
    const r=el.getBoundingClientRect(),a=app.getBoundingClientRect(),clone=el.cloneNode(true);
    clone.removeAttribute('id');clone.className='tile tile-ghost';clone.setAttribute('aria-hidden','true');
    Object.assign(clone.style,{left:(r.left-a.left)+'px',top:(r.top-a.top)+'px',width:r.width+'px',
      height:r.height+'px',zIndex:'1100',pointerEvents:'none'});
    app.append(clone);
    const anim=clone.animate([{transform:'scale(1)',opacity:1},{transform:'scale(1.08)',opacity:1,offset:.35},
      {transform:'scale(.65)',opacity:0}],{duration:220,easing:'ease-out'});
    ghosts.add(anim);anim.finished.catch(()=>{}).finally(()=>{ghosts.delete(anim);clone.remove();});
  }
}
function choose(id,el) {
  if(paused)return;
  const {slots}=layout(data.level),free=new Set(freeIds(slots,new Set(game.tiles.map(t=>t.id))));
  if(!free.has(id)){audio.play('blocked');announce('Плитка закрыта сверху или с двух сторон');return;}
  hints.clear();
  if(selected===id){selected=null;render();return;}
  if(selected===null){selected=id;audio.play('select');render();board.querySelector('[data-id="'+id+'"]')?.focus({preventScroll:true});return;}
  const first=game.tiles.find(t=>t.id===selected),second=game.tiles.find(t=>t.id===id);
  if(first.face!==second.face){selected=id;audio.play('select');render();return;}
  const old=game,next=removePair(game,selected,id);
  if(next===old){selected=null;render();return;}
  const elements=[board.querySelector('[data-id="'+selected+'"]'),el];
  animateGone(elements);game=next;data.games[data.level]=game;save();
  selected=null;render();audio.play('match');cat.react();announce('Пара снята. Осталось '+game.tiles.length);
  if(!game.tiles.length){audio.play('win');message('Победа!','Все зверята нашли пару. Сыграем ещё?',[
    ['Новая игра',()=>fresh()],['Закрыть',()=>{}]],'✦');}
  else if(!matchingPairs(slots,game.tiles).length)deadlock();
}
board.addEventListener('click',e=>{
  const el=e.target.closest('.tile');if(el)choose(Number(el.dataset.id),el);
});
function message(title,copy,buttons,art='🐾') {
  $('#dialog-title').textContent=title;$('#dialog-copy').textContent=copy;
  dialog.querySelector('.dialog-art').textContent=art;
  const box=$('#dialog-buttons');box.replaceChildren();
  for(const [label,action] of buttons){
    const b=document.createElement('button');b.textContent=label;
    b.addEventListener('click',()=>{dialog.close();action();});box.append(b);
  }
  if(!dialog.open)dialog.showModal();syncPause();
}
function fresh(){
  clearGhosts();game=newGame(data.level,seed());data.games[data.level]=game;
  selected=null;hints.clear();save();render();audio.play('new');announce('Новая игра');
}
function doShuffle(){
  clearGhosts();game=reshuffle(game);data.games[data.level]=game;selected=null;hints.clear();
  save();render();audio.play('shuffle');announce('Плитки перемешаны. Снятые пары сохранены.');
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
document.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>{
  const level=b.dataset.level;if(level===data.level)return;
  clearGhosts();data.level=level;game=getGame();selected=null;hints.clear();save();render();audio.play('new');
  if(!game.tiles.length)message('Победа!','Партия завершена. Начать заново?',[['Новая игра',fresh],['Закрыть',()=>{}]],'✦');
  else if(!matchingPairs(layout(level).slots,game.tiles).length)deadlock();
}));
for(const type of ['gesturestart','gesturechange','dblclick','contextmenu','wheel'])
  app.addEventListener(type,e=>e.preventDefault(),{passive:false});
save();render();syncPause();
if(!game.tiles.length)message('Победа!','Партия завершена. Начать заново?',[['Новая игра',fresh],['Закрыть',()=>{}]],'✦');
else if(!matchingPairs(layout(data.level).slots,game.tiles).length)deadlock();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
