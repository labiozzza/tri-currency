import { MODES, MODE_KEY, modeKey, restoreGame, newGame, moveGame, canMove, canThaw } from './game.js?v=20270101-polished-records-2048';
import { startCat } from './cat.js?v=20270101-polished-records-2048';
import { createTileMotion } from './animation.js?v=20270101-polished-records-2048';
import { createSounds } from './audio.js?v=20270101-polished-records-2048';

const THEME_KEY = 'moneyflip-2048-theme-v1';
const SOUND_KEY = 'moneyflip-2048-sound-v1';
const $ = s => document.querySelector(s);
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
let mode = Object.hasOwn(MODES, read(MODE_KEY)) ? read(MODE_KEY) : 'classic';
function loadGame(selectedMode) {
  let saved;
  try { saved = JSON.parse(read(modeKey(selectedMode))); } catch { saved = null; }
  return restoreGame(saved, selectedMode);
}
let game = loadGame(mode);
const shell = $('#game-shell'), board = $('#board');
const themes = ['system', 'light', 'dark'];
const themeNames = { system:'Системная', light:'Светлая', dark:'Тёмная' };
let theme = themes.includes(read(THEME_KEY)) ? read(THEME_KEY) : 'system';
let sound = read(SOUND_KEY) === 'true';
const audio = createSounds(sound);
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  $('#theme').setAttribute('aria-label', 'Тема: ' + themeNames[theme] + '. Сменить тему');
  $('#theme').title = 'Тема: ' + themeNames[theme];
}
function applySound() {
  $('#sound').setAttribute('aria-pressed', String(sound));
  $('#sound').setAttribute('aria-label', sound ? 'Выключить звук' : 'Включить звук');
}
applyTheme(); applySound();
$('#theme').addEventListener('click', () => {
  theme = themes[(themes.indexOf(theme) + 1) % themes.length];
  write(THEME_KEY, theme); applyTheme();
  $('#announcement').textContent = 'Тема: ' + themeNames[theme];
});
$('#sound').addEventListener('click', () => {
  sound = !sound; write(SOUND_KEY, String(sound)); audio.enable(sound); applySound();
});
shell.addEventListener('pointerdown', audio.unlock, { capture:true, passive:true });
window.addEventListener('keydown', audio.unlock, true);

let tiles = [], motion, finishTimer = 0;
function buildBoard() {
  motion?.destroy();
  board.replaceChildren();
  const size = MODES[mode].size;
  board.style.setProperty('--size', String(size));
  board.dataset.size = String(size);
  board.setAttribute('aria-label', 'Поле ' + size + ' на ' + size);
  board.setAttribute('aria-rowcount', String(size));
  board.setAttribute('aria-colcount', String(size));
  tiles = [];
  for (let row = 0; row < size; row++) {
    const rowEl = document.createElement('div');
    rowEl.setAttribute('role', 'row'); rowEl.className = 'board-row';
    for (let col = 0; col < size; col++) {
      const tile = document.createElement('div');
      tile.setAttribute('role', 'gridcell'); tile.className = 'tile empty';
      tile.dataset.perch = 'tile-' + (row * size + col);
      rowEl.append(tile); tiles.push(tile);
    }
    board.append(rowEl);
  }
  motion = createTileMotion(board, tiles);
}
const resultDialog = $('#result'), rules = $('#rules');
function syncMode() {
  $('#goal').textContent = String(MODES[mode].goal);
  shell.dataset.mode = mode;
  for (const button of document.querySelectorAll('[data-mode]')) {
    if (button.tagName === 'BUTTON') button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
  $('#mode-rule').textContent = mode === 'hyper'
    ? 'Цель — 8192. Новые плитки: 2, 4, 8 и 16. Каждые 5 удачных ходов новая плитка может замёрзнуть на 3 хода: она не двигается и не объединяется. Если лёд временно заблокирует всё поле, свайп размораживает его без новой плитки.'
    : 'Цель — ' + MODES[mode].goal + (mode === 'super' ? '. Новые плитки: 2, 4 и 8.' : '. Новые плитки: 2 и 4.') + ' Рекорд и прогресс каждого режима сохраняются отдельно.';
}
function switchMode(next) {
  if (next === mode) return;
  clearTimeout(finishTimer);
  if (resultDialog.open) resultDialog.close();
  if (rules.open) rules.close();
  mode = next; write(MODE_KEY, mode);
  game = loadGame(mode);
  buildBoard(); syncMode(); render(); syncPause();
  $('#announcement').textContent = MODES[mode].label + ': поле ' + MODES[mode].size + ' на ' + MODES[mode].size;
}
for (const button of document.querySelectorAll('.mode-picker button')) {
  button.addEventListener('click', () => switchMode(button.dataset.mode));
}
buildBoard(); syncMode();
let paused = false;
function syncPause() {
  const next = document.hidden || !!document.querySelector('dialog[open]');
  if (next !== paused) {
    paused = next; audio.pause(paused);
    window.dispatchEvent(new CustomEvent('cat-pause', { detail:paused }));
  }
}
function render(deferResult = false) {
  const size = MODES[mode].size;
  tiles.forEach((tile, i) => {
    const v = game.board[i], frozen = game.frozen[i];
    tile.textContent = v || '';
    tile.className = 'tile' + (!v ? ' empty' : v > 2048 ? ' high' : '') + (frozen ? ' frozen' : '');
    tile.dataset.value = String(v);
    tile.title = frozen ? 'Заморожена: ' + frozen + ' ходов' : '';
    if (frozen) {
      const badge = document.createElement('span');
      badge.className = 'ice-badge'; badge.textContent = '❄ ' + frozen; badge.setAttribute('aria-hidden', 'true');
      tile.append(badge);
    }
    tile.setAttribute('aria-label', 'Строка ' + (Math.floor(i / size) + 1) + ', столбец ' + (i % size + 1) + ': ' + (v || 'пусто') + (frozen ? ', заморожена: ' + frozen + ' ходов' : ''));
  });
  const hyperCaption = $('.mode-picker button[data-mode="hyper"] small');
  const ice = mode === 'hyper' ? Math.max(...game.frozen) : 0;
  const wait = ice && !canMove(game.board, game.frozen) && canThaw(game.board, game.frozen);
  hyperCaption.textContent = wait ? 'Свайп: лёд' : ice ? '6×6 · ❄' + ice : '6×6 · лёд';
  $('#score').textContent = game.score.toLocaleString('ru-RU');
  $('#best').textContent = game.best.toLocaleString('ru-RU');
  write(modeKey(mode), JSON.stringify(game));
  const show = game.over || (game.won && !game.continuing);
  if (show && !deferResult && !resultDialog.open && !rules.open) {
    $('#result-score').textContent = game.score.toLocaleString('ru-RU');
    $('#result-best').textContent = game.best.toLocaleString('ru-RU');
    $('#share-status').textContent = '';
    $('#follow-card').hidden = !(game.won || (game.score>0 && game.score>=game.best)) || read('2048-follow-dismissed')==='1';
    $('#result-title').textContent = game.over ? 'Игра окончена' : 'Победа!';
    $('#result-copy').textContent = game.over ? 'Ходов больше нет.' : MODES[mode].goal + ' собрана. Можно продолжить.';
    $('#continue').hidden = game.over;
    resultDialog.showModal(); syncPause();
  } else if (!show && resultDialog.open) { resultDialog.close(); syncPause(); }
  window.dispatchEvent(new Event('game-layout'));
}
function move(direction) {
  if (paused) return;
  const result = moveGame(game, direction);
  if (!result.changed) return;
  const newWin = result.game.won && !game.won;
  const scoreDelta=result.game.score-game.score;
  game = result.game;
  const finish = newWin || game.over;
  render(finish);
  clearTimeout(finishTimer);
  if (finish) finishTimer = window.setTimeout(() => render(), 820);
  void motion.animate(result.animation,{scoreDelta});
  const peak=Math.max(0,...(result.animation?.merged||[]).map(i=>game.board[i]));
  const cue=peak>=1024?'merge_milestone':result.merges>=2?'merge_combo':peak>=128?'merge_high':result.merges?'merge':'move';
  audio.play(cue,result.merges ? .105 : 0);
  if (!result.waited) audio.play('spawn', .15);
  if (newWin || game.over) audio.play(newWin ? 'win' : 'over', .26);
  $('#announcement').textContent = (result.waited ? 'Лёд тает. ' : '') + 'Счёт ' + game.score + (newWin ? '. Победа!' : game.over ? '. Игра окончена.' : '');
  if (result.merges || newWin) window.dispatchEvent(new Event('cat-react'));
}
function restart() {
  clearTimeout(finishTimer); motion.clear(); game = newGame(game.best, Math.random, mode); render();
  $('#announcement').textContent = 'Новая игра';
}
// A share image is rendered locally. No score or identity is sent until the
// player explicitly chooses the system share sheet or saves the image.
function recordImage(score, best) {
  const c=document.createElement('canvas'); c.width=1200;c.height=630;
  const x=c.getContext('2d'),g=x.createLinearGradient(0,0,1200,630);
  g.addColorStop(0,'#172b50');g.addColorStop(.55,'#334a83');g.addColorStop(1,'#65468e');
  x.fillStyle=g;x.fillRect(0,0,1200,630);
  for(let i=0;i<10;i++){x.fillStyle='rgba(255,255,255,'+(.018+i*.004)+')';x.beginPath();x.arc(1090,70,65+i*55,0,Math.PI*2);x.fill();}
  function box(a,b,w,h,r,fill){x.fillStyle=fill;x.beginPath();if(x.roundRect)x.roundRect(a,b,w,h,r);else{x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}x.fill();}
  box(54,55,1092,520,36,'rgba(14,25,53,.57)');
  x.fillStyle='#c3d6ff';x.font='700 24px system-ui';x.fillText('ИГРЫ СВЯТА  ·  2048',92,108);
  x.fillStyle='#fff1ce';x.font='800 34px system-ui';x.fillText('Мой результат',92,177);
  x.fillStyle='#fff';x.font='800 84px system-ui';x.fillText(score.toLocaleString('ru-RU'),88,280,680);
  x.fillStyle='#c3d6ff';x.font='600 25px system-ui';x.fillText('Лучший: '+best.toLocaleString('ru-RU'),92,337);
  x.fillStyle='#f6d795';x.font='600 24px system-ui';x.fillText('Сможешь собрать больше?',92,500);
  const colors=['#f7c578','#a9c9ff','#9a94ef','#be9cf1'];
  for(let i=0;i<4;i++){const a=806+(i%2)*126,b=154+Math.floor(i/2)*126;
    box(a,b+7,108,108,20,'#18234288');box(a,b,108,108,20,colors[i]);
    x.fillStyle='#172444';x.font='800 35px system-ui';x.textAlign='center';x.fillText(String(128*2**i),a+54,b+66);}
  return new Promise(resolve=>c.toBlob(resolve,'image/png'));
}
$('#share-result').addEventListener('click',async()=>{
  const status=$('#share-status'),button=$('#share-result');button.disabled=true;
  try{
    const blob=await recordImage(game.score,game.best);if(!blob)throw Error('image');
    const file=new File([blob],'2048-result.png',{type:'image/png'});
    const url=location.origin+location.pathname;
    let shared=false;
    if(navigator.share){
      try{
        const payload=navigator.canShare?.({files:[file]})
          ? {title:'Мой результат в 2048',text:'Мой результат: '+game.score+' очков. Игры Свята',files:[file],url}
          : {title:'2048 · Игры Свята',text:'Мой результат: '+game.score+' очков. Лучший: '+game.best+'.',url};
        await navigator.share(payload);shared=true;status.textContent='Результат передан';
      }catch(e){if(e?.name==='AbortError')return;}
    }
    if(!shared){
      const objectURL=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=objectURL;a.download=file.name;document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(objectURL),30000);
      status.textContent='Карточка сохранена. Ею можно поделиться.';
    }
  }catch(e){if(e?.name!=='AbortError')status.textContent='Не удалось поделиться. Попробуй ещё раз.';}
  finally{button.disabled=false;}
});
$('#dismiss-follow').addEventListener('click',()=>{write('2048-follow-dismissed','1');$('#follow-card').hidden=true;});
$('#restart').addEventListener('click', restart);
$('#result-restart').addEventListener('click', restart);
$('#result-modes').addEventListener('click', () => { resultDialog.close(); syncPause(); $('.mode-picker button[aria-pressed="true"]').focus(); });
$('#continue').addEventListener('click', () => { game = { ...game, continuing:true }; render(); });
resultDialog.addEventListener('cancel', e => e.preventDefault());
$('#help').addEventListener('click', () => { rules.showModal(); syncPause(); });
$('#close-rules').addEventListener('click', () => rules.close());
for (const dialog of [rules, resultDialog]) dialog.addEventListener('close', () => { syncPause(); if (dialog === rules) render(); });
document.addEventListener('visibilitychange', () => { audio.visibility(); syncPause(); });

const keys = { ArrowLeft:'left', a:'left', ArrowRight:'right', d:'right', ArrowUp:'up', w:'up', ArrowDown:'down', s:'down' };
window.addEventListener('keydown', e => {
  if (paused || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const direction = keys[e.key] || keys[e.key.toLowerCase()];
  if (direction) { e.preventDefault(); move(direction); }
});
let touch;
board.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
  touch = { id:e.pointerId, x:e.clientX, y:e.clientY };
  board.setPointerCapture(e.pointerId);
});
board.addEventListener('pointerup', e => {
  if (!touch || touch.id !== e.pointerId) return;
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y; touch = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  move(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up');
});
board.addEventListener('pointercancel', () => { touch = null; });
// Keep browser zoom shortcuts from changing the fixed game viewport.
window.addEventListener('keydown', e => {
  const editable = e.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
  if (!editable && (e.ctrlKey || e.metaKey) && ['+', '=', '-', '0'].includes(e.key)) e.preventDefault();
}, { capture:true });

// Limit browser gestures to this installed game surface.
for (const type of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'wheel']) {
  shell.addEventListener(type, e => e.preventDefault(), { passive:false });
}

// Safari <16 lacks container-relative units: measure the real game slot.
if(!window.CSS||!CSS.supports('width','1cqw')){
 const slot=document.querySelector('.arena-space'),surface=document.querySelector('.board');
 const fitLegacy=()=>{const w=slot.clientWidth,h=slot.clientHeight;if(!w||!h)return;const width=Math.floor(Math.min(w,h*1,510));if(width<1)return;surface.style.width=width+'px';surface.style.height=(width/1)+'px';slot.style.setProperty("--legacy-cqw",(w/100)+"px");};
 if(typeof ResizeObserver==='function')new ResizeObserver(fitLegacy).observe(slot);
 window.addEventListener('resize',fitLegacy);window.addEventListener('orientationchange',fitLegacy);window.addEventListener('pageshow',fitLegacy);
 window.visualViewport?.addEventListener('resize',fitLegacy);fitLegacy();
}

function fitViewport() {
  const vv = window.visualViewport;
  const height = vv && Math.abs(vv.scale - 1) < .01 ? Math.min(window.innerHeight, vv.height) : window.innerHeight;
  if (height > 0) document.documentElement.style.setProperty('--view-height', height + 'px');
  window.dispatchEvent(new Event('game-layout'));
}
window.addEventListener('resize', fitViewport);
window.addEventListener('orientationchange', fitViewport);
window.visualViewport?.addEventListener('resize', fitViewport);
window.visualViewport?.addEventListener('scroll', fitViewport);
fitViewport();
render();
startCat();
if (paused) window.dispatchEvent(new CustomEvent('cat-pause', { detail:true }));
syncPause();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', { scope:'./' }).catch(() => {});
