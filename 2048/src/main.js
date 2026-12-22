import { newGame, moveGame, validGame } from './game.js?v=ca48e182bc1d23ee';
import { startCat } from './cat.js?v=ca48e182bc1d23ee';
import { createTileMotion } from './animation.js?v=ca48e182bc1d23ee';
import { createSounds } from './audio.js?v=ca48e182bc1d23ee';

const GAME_KEY = 'moneyflip-2048-game-v1';
const THEME_KEY = 'moneyflip-2048-theme-v1';
const SOUND_KEY = 'moneyflip-2048-sound-v1';
const $ = s => document.querySelector(s);
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
let saved;
try { saved = JSON.parse(read(GAME_KEY)); } catch { saved = null; }
let game = validGame(saved) ? saved : newGame();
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

const tiles = [];
for (let row = 0; row < 4; row++) {
  const rowEl = document.createElement('div');
  rowEl.setAttribute('role', 'row'); rowEl.className = 'board-row';
  for (let col = 0; col < 4; col++) {
    const tile = document.createElement('div');
    tile.setAttribute('role', 'gridcell'); tile.className = 'tile empty';
    tile.dataset.perch = 'tile-' + (row * 4 + col);
    rowEl.append(tile); tiles.push(tile);
  }
  board.append(rowEl);
}
const motion = createTileMotion(board, tiles);
const resultDialog = $('#result'), rules = $('#rules');
let paused = false;
function syncPause() {
  const next = document.hidden || !!document.querySelector('dialog[open]');
  if (next !== paused) {
    paused = next; audio.pause(paused);
    window.dispatchEvent(new CustomEvent('cat-pause', { detail:paused }));
  }
}
function render(deferResult = false) {
  tiles.forEach((tile, i) => {
    const v = game.board[i];
    tile.textContent = v || '';
    tile.className = 'tile' + (!v ? ' empty' : v > 2048 ? ' high' : '');
    tile.dataset.value = String(v);
    tile.setAttribute('aria-label', 'Строка ' + (Math.floor(i / 4) + 1) + ', столбец ' + (i % 4 + 1) + ': ' + (v || 'пусто'));
  });
  $('#score').textContent = game.score.toLocaleString('ru-RU');
  $('#best').textContent = game.best.toLocaleString('ru-RU');
  write(GAME_KEY, JSON.stringify(game));
  const show = game.over || (game.won && !game.continuing);
  if (show && !deferResult && !resultDialog.open && !rules.open) {
    $('#result-title').textContent = game.over ? 'Игра окончена' : 'Победа!';
    $('#result-copy').textContent = game.over ? 'Ходов больше нет.' : '2048 собрана. Можно продолжить.';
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
  game = result.game;
  const finish = newWin || game.over;
  render(finish);
  if (finish) window.setTimeout(() => render(), 650);
  void motion.animate(result.animation);
  audio.play(result.merges ? 'merge' : 'move');
  audio.play('spawn', .12);
  if (newWin || game.over) audio.play(newWin ? 'win' : 'over', .18);
  $('#announcement').textContent = 'Счёт ' + game.score + (newWin ? '. Победа!' : game.over ? '. Игра окончена.' : '');
  if (result.merges || newWin) window.dispatchEvent(new Event('cat-react'));
}
function restart() {
  motion.clear(); game = newGame(game.best); render();
  $('#announcement').textContent = 'Новая игра';
}
$('#restart').addEventListener('click', restart);
$('#result-restart').addEventListener('click', restart);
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
// Limit browser gestures to this installed game surface.
for (const type of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'wheel']) {
  shell.addEventListener(type, e => e.preventDefault(), { passive:false });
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
