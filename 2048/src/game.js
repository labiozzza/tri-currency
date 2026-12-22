export const SIZE = 4;
export const DIRECTIONS = ['left', 'right', 'up', 'down'];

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
  while (result.length < SIZE) result.push(0);
  return { line: result, score, merges };
}

function indices(direction, row) {
  return Array.from({ length: SIZE }, (_, col) => {
    if (direction === 'left') return row * SIZE + col;
    if (direction === 'right') return row * SIZE + SIZE - 1 - col;
    if (direction === 'up') return col * SIZE + row;
    return (SIZE - 1 - col) * SIZE + row;
  });
}

export function slide(board, direction) {
  if (!DIRECTIONS.includes(direction)) throw new Error('Invalid direction');
  const next = board.slice();
  let score = 0;
  let merges = 0;
  for (let row = 0; row < SIZE; row++) {
    const cells = indices(direction, row);
    const moved = slideLine(cells.map(i => board[i]));
    cells.forEach((i, j) => { next[i] = moved.line[j]; });
    score += moved.score;
    merges += moved.merges;
  }
  return { board: next, score, merges, changed: next.some((v, i) => v !== board[i]) };
}

export function spawn(board, random = Math.random) {
  const empty = board.flatMap((v, i) => v === 0 ? [i] : []);
  if (!empty.length) return board.slice();
  const next = board.slice();
  next[empty[Math.min(empty.length - 1, Math.floor(random() * empty.length))]] = random() < 0.9 ? 2 : 4;
  return next;
}

export function canMove(board) {
  return board.some((v, i) => !v || (i % SIZE < SIZE - 1 && v === board[i + 1]) ||
    (i < SIZE * (SIZE - 1) && v === board[i + SIZE]));
}

export function newGame(best = 0, random = Math.random) {
  return { version: 1, board: spawn(spawn(Array(16).fill(0), random), random),
    score: 0, best, won: false, continuing: false, over: false };
}

export function moveGame(game, direction, random = Math.random) {
  if (game.over || (game.won && !game.continuing)) return { game, changed: false, merges: 0 };
  const moved = slide(game.board, direction);
  if (!moved.changed) return { game, changed: false, merges: 0 };
  const board = spawn(moved.board, random);
  const score = game.score + moved.score;
  const won = game.won || board.some(v => v >= 2048);
  return { changed: true, merges: moved.merges, game: { ...game, board, score,
    best: Math.max(game.best, score), won, over: !canMove(board) } };
}

export function validGame(g) {
  return !!g && g.version === 1 && Array.isArray(g.board) && g.board.length === 16 &&
    g.board.every(v => Number.isSafeInteger(v) && (v === 0 || (v >= 2 && Number.isInteger(Math.log2(v))))) &&
    Number.isSafeInteger(g.score) && g.score >= 0 && Number.isSafeInteger(g.best) && g.best >= g.score &&
    typeof g.won === 'boolean' && typeof g.continuing === 'boolean' && typeof g.over === 'boolean';
}
