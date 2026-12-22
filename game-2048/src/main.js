import { newGame, moveGame, validGame } from './game.js';
import { startCat } from './cat.js';

const GAME_KEY = 'moneyflip-2048-game-v1';
const THEME_KEY = 'moneyflip-2048-theme-v1';
const $ = s => document.querySelector(s);
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Storage may be unavailable. */ } };
let saved;
try { saved = JSON.parse(read(GAME_KEY)); } catch { saved = null; }
let game = validGame(saved) ? saved : newGame();
const theme = $('#theme');
theme.value = ['light', 'dark', 'system'].includes(read(THEME_KEY)) ? read(THEME_KEY) : 'system';
document.documentElement.dataset.theme = theme.value;
theme.addEventListener('change', () => {
  document.documentElement.dataset.theme = theme.value;
  write(THEME_KEY, theme.value);
});

const board = $('#board');
const tiles = [];
for (let row = 0; row < 4; row++) {
  const rowEl = document.createElement('div');
  rowEl.setAttribute('role', 'row');
  rowEl.className = 'board-row';
  for (let col = 0; col < 4; col++) {
    const tile = document.createElement('div');
    tile.setAttribute('role', 'gridcell');
    tile.className = 'tile empty';
    tile.dataset.perch = 'tile-' + (row * 4 + col);
    rowEl.append(tile);
    tiles.push(tile);
  }
  board.append(rowEl);
}
let modalOpen = false;
let previousFocus;
function render() {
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
  const result = $('#result');
  result.hidden = !show;
  if (show) {
    $('#result-title').textContent = game.over ? 'Игра окончена' : 'Победа!';
    $('#result-copy').textContent = game.over ? 'Ходов больше нет.' : 'Вы собрали 2048. Можно продолжить.';
    $('#continue').hidden = game.over;
    if (!modalOpen) {
      previousFocus = document.activeElement;
      (game.over ? $('#result-restart') : $('#continue')).focus();
    }
  } else if (modalOpen) {
    (previousFocus?.isConnected ? previousFocus : board).focus();
  }
  modalOpen = show;
  window.dispatchEvent(new Event('game-layout'));
}
function move(direction) {
  const result = moveGame(game, direction);
  if (!result.changed) return;
  const newWin = result.game.won && !game.won;
  game = result.game;
  render();
  $('#announcement').textContent = 'Счёт ' + game.score + (newWin ? '. Победа!' : game.over ? '. Игра окончена.' : '');
  if (result.merges || newWin) window.dispatchEvent(new Event('cat-react'));
}
function restart() {
  game = newGame(game.best);
  render();
  $('#announcement').textContent = 'Новая игра';
}
$('#restart').addEventListener('click', restart);
$('#result-restart').addEventListener('click', restart);
$('#continue').addEventListener('click', () => { game = { ...game, continuing: true }; render(); });
const keys = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
  ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
window.addEventListener('keydown', e => {
  if (modalOpen && e.key === 'Tab') {
    const buttons = [...$('#result').querySelectorAll('button:not([hidden])')];
    if (e.shiftKey && document.activeElement === buttons[0]) { e.preventDefault(); buttons.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === buttons.at(-1)) { e.preventDefault(); buttons[0].focus(); }
    return;
  }
  if (modalOpen || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(e.target.tagName)) return;
  const direction = keys[e.key] || keys[e.key.toLowerCase()];
  if (direction) { e.preventDefault(); move(direction); }
});
let touch;
board.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
  touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
  board.setPointerCapture(e.pointerId);
});
board.addEventListener('pointerup', e => {
  if (!touch || touch.id !== e.pointerId) return;
  const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
  touch = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24 || modalOpen) return;
  move(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up');
});
board.addEventListener('pointercancel', () => { touch = null; });

let installPrompt;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installPrompt = e; $('#install').hidden = false;
});
$('#install').addEventListener('click', async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  installPrompt = null; $('#install').hidden = true;
});
window.addEventListener('appinstalled', () => { $('#install').hidden = true; });
render();
startCat();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
}
