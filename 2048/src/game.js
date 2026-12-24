export const SIZE = 4; // Legacy public constant.
export const DIRECTIONS = ['left', 'right', 'up', 'down'];
export const MODES = Object.freeze({
  classic: Object.freeze({ size: 4, goal: 2048, label: 'Обычная' }),
  super: Object.freeze({ size: 5, goal: 4096, label: 'Супер' }),
  hyper: Object.freeze({ size: 6, goal: 8192, label: 'Гипер' })
});
export const FREEZE_TURNS = 3;
export const FREEZE_INTERVAL = 5;
export const CLASSIC_KEY = 'moneyflip-2048-game-v1';
export const MODE_KEY = 'moneyflip-2048-mode-v1';
export const modeKey = mode => mode === 'classic' ? CLASSIC_KEY : 'moneyflip-2048-game-' + mode + '-v2';
const freezeArray = size => Array(size * size).fill(0);

export function slideLine(line) {
  const values = line.filter(Boolean);
  const result = [];
  let score = 0;
  let merges = 0;
  for (let i = 0; i < values.length; i++) {
    if (values[i] === values[i + 1]) {
      const value = values[i] * 2;
      result.push(value);
      score += value;
      merges++;
      i++;
    } else result.push(values[i]);
  }
  while (result.length < line.length) result.push(0);
  return { line: result, score, merges };
}

function indices(direction, row, size) {
  return Array.from({ length: size }, (_, col) => {
    if (direction === 'left') return row * size + col;
    if (direction === 'right') return row * size + size - 1 - col;
    if (direction === 'up') return col * size + row;
    return (size - 1 - col) * size + row;
  });
}

// Frozen cells are fixed barriers. Slide each contiguous segment independently.
export function slide(board, direction, frozen = Array(board.length).fill(0)) {
  if (!DIRECTIONS.includes(direction)) throw new Error('Invalid direction');
  const size = Math.sqrt(board.length);
  if (![4, 5, 6].includes(size) || frozen.length !== board.length) throw new Error('Invalid board');
  const next = board.slice(), tiles = [], merged = [];
  let score = 0, merges = 0;
  function segment(cells) {
    const occupied = cells.filter(i => board[i]);
    let dest = 0;
    for (let i = 0; i < occupied.length; i++) {
      const from = occupied[i], to = cells[dest++], value = board[from];
      if (i + 1 < occupied.length && board[occupied[i + 1]] === value) {
        tiles.push({ from, to, value }, { from: occupied[++i], to, value });
        merged.push(to); score += value * 2; merges++;
      } else tiles.push({ from, to, value });
    }
    const values = slideLine(cells.map(i => board[i])).line;
    cells.forEach((cell, i) => { next[cell] = values[i]; });
  }
  for (let row = 0; row < size; row++) {
    let cells = [];
    for (const cell of indices(direction, row, size)) {
      if (frozen[cell] > 0) {
        segment(cells); cells = [];
        tiles.push({ from: cell, to: cell, value: board[cell] });
      } else cells.push(cell);
    }
    segment(cells);
  }
  return { board: next, score, merges, tiles, merged, changed: next.some((v, i) => v !== board[i]) };
}

// Weights are cumulative probability cutoffs, highest tiles remain rare.
export const SPAWN_CUTOFFS = Object.freeze({
  classic: Object.freeze([.9]),
  super: Object.freeze([.8, .95]),
  hyper: Object.freeze([.72, .9, .97])
});
export function spawnValue(mode = 'classic', random = Math.random) {
  const roll = random();
  const cutoffs = SPAWN_CUTOFFS[mode];
  const index = cutoffs.findIndex(cutoff => roll < cutoff);
  return 2 ** (1 + (index === -1 ? cutoffs.length : index));
}
export function spawn(board, random = Math.random, mode = 'classic') {
  const empty = board.flatMap((v, i) => v === 0 ? [i] : []);
  if (!empty.length) return board.slice();
  // Use the selected mode distribution for both initial and post-move tiles.
  const next = board.slice();
  next[empty[Math.min(empty.length - 1, Math.floor(random() * empty.length))]] = spawnValue(mode, random);
  return next;
}

export function canMove(board, frozen = Array(board.length).fill(0)) {
  // Testing actual directional moves matters with immovable barriers.
  return DIRECTIONS.some(direction => slide(board, direction, frozen).changed);
}
export const canThaw = (board, frozen) => frozen.some(Boolean) && canMove(board);
export const isOver = (board, frozen) => !canMove(board, frozen) && !canThaw(board, frozen);

export function newGame(best = 0, random = Math.random, mode = 'classic') {
  const { size } = MODES[mode];
  return { version: 2, mode, board: spawn(spawn(Array(size * size).fill(0), random, mode), random, mode),
    frozen: freezeArray(size), turns: 0, score: 0, best, won: false, continuing: false, over: false };
}

export function moveGame(game, direction, random = Math.random) {
  if (game.over || (game.won && !game.continuing)) return { game, changed: false, merges: 0 };
  const mode = game.mode || 'classic', { goal } = MODES[mode];
  const frozen = game.frozen || Array(game.board.length).fill(0);
  const moved = slide(game.board, direction, frozen);
  const tick = () => frozen.map(v => Math.max(0, v - 1));
  if (!moved.changed) {
    // An ice-only deadlock is not defeat. A swipe is then a waiting turn,
    // with no score/spawn; it advances only existing ice counters.
    if (!canMove(game.board, frozen) && canThaw(game.board, frozen)) {
      const nextFrozen = tick();
      return { changed: true, waited: true, merges: 0,
        game: { ...game, frozen: nextFrozen, over: isOver(game.board, nextFrozen) } };
    }
    return { game, changed: false, merges: 0 };
  }
  const board = spawn(moved.board, random, mode);
  const spawned = board.findIndex((v, i) => v !== moved.board[i]);
  const nextFrozen = tick(), turns = (game.turns || 0) + 1;
  if (mode === 'hyper' && spawned >= 0 && turns % FREEZE_INTERVAL === 0 && !nextFrozen.some(Boolean) && canMove(board)) {
    nextFrozen[spawned] = FREEZE_TURNS;
  }
  const score = game.score + moved.score;
  const won = game.won || board.some(v => v >= goal);
  return { changed: true, merges: moved.merges,
    animation: { tiles: moved.tiles, merged: moved.merged, spawned },
    game: { ...game, board, frozen: nextFrozen, turns, score,
      best: Math.max(game.best, score), won, over: isOver(board, nextFrozen) } };
}

export function validGame(g, mode = 'classic') {
  if (!Object.hasOwn(MODES, mode) || !g || ![1, 2].includes(g.version)) return false;
  const size = MODES[mode].size;
  if (g.version === 1 && mode !== 'classic') return false;
  if (g.version === 2 && (g.mode !== mode || !Number.isSafeInteger(g.turns) || g.turns < 0 ||
      !Array.isArray(g.frozen) || g.frozen.length !== size * size ||
      !g.frozen.every((v, i) => Number.isInteger(v) && v >= 0 && v <= FREEZE_TURNS &&
        (!v || (mode === 'hyper' && !!g.board?.[i]))))) return false;
  return Array.isArray(g.board) && g.board.length === size * size &&
    g.board.every(v => Number.isSafeInteger(v) && (v === 0 || (v >= 2 && Number.isInteger(Math.log2(v))))) &&
    Number.isSafeInteger(g.score) && g.score >= 0 && Number.isSafeInteger(g.best) && g.best >= g.score &&
    typeof g.won === 'boolean' && typeof g.continuing === 'boolean' && typeof g.over === 'boolean';
}

export function restoreGame(saved, mode = 'classic', random = Math.random) {
  if (!validGame(saved, mode)) return newGame(0, random, mode);
  if (saved.version === 1) return { ...saved, version: 2, mode, turns: 0, frozen: freezeArray(SIZE) };
  return saved;
}
