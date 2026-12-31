// Moves and shortest solution for the school mini-games: only White moves, `blocked` squares
// ("r,c") cannot be entered, and the goal is to collect the stars or capture every black piece.
import { inBounds } from './chess-engine.js';

const STRAIGHT = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAGONAL = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];

export function lessonMoves(board, blocked, r, c) {
  const p = board[r][c];
  if (!p || p.color !== 'w') return [];
  const moves = [];
  const addIfValid = (nr, nc) => {
    if (!inBounds(nr, nc) || blocked.has(`${nr},${nc}`)) return false;
    const target = board[nr][nc];
    if (!target) {
      moves.push({ from: [r, c], to: [nr, nc] });
      return true;
    }
    if (target.color === 'b') moves.push({ from: [r, c], to: [nr, nc], capture: target });
    return false;
  };

  if (p.type === 'p') {
    const free = (nr) => inBounds(nr, c) && !blocked.has(`${nr},${c}`) && !board[nr][c];
    if (free(r - 1)) {
      moves.push({ from: [r, c], to: [r - 1, c] });
      if (r === 6 && free(r - 2)) moves.push({ from: [r, c], to: [r - 2, c] });
    }
    for (const nc of [c - 1, c + 1]) {
      if (inBounds(r - 1, nc) && board[r - 1][nc]?.color === 'b') {
        moves.push({ from: [r, c], to: [r - 1, nc], capture: board[r - 1][nc] });
      }
    }
  } else if (p.type === 'n' || p.type === 'k') {
    for (const [dr, dc] of p.type === 'n' ? KNIGHT : [...STRAIGHT, ...DIAGONAL]) addIfValid(r + dr, c + dc);
  } else {
    const dirs = [...(p.type === 'b' ? [] : STRAIGHT), ...(p.type === 'r' ? [] : DIAGONAL)];
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (addIfValid(nr, nc)) { nr += dr; nc += dc; }
    }
  }
  return moves;
}

// Shortest list of moves that finishes the level from here, or null if it can no longer be
// finished. Each move gets one star or piece at most, so what is left is a safe estimate (A*).
export function solveLesson(board, stars, blocked, captureAllBlack) {
  const left = (s) => (captureAllBlack ? s.board.flat().filter(p => p?.color === 'b').length : s.stars.length);
  const keyOf = (s) => s.board.map(row => row.map(p => (p ? (p.color === 'w' ? p.type.toUpperCase() : p.type) : '.')).join('')).join('')
    + s.stars.map(x => x.join('')).join(' ');
  const queues = []; // states by estimated total length
  const best = new Map();
  const add = (s) => {
    const key = keyOf(s);
    if ((best.get(key) ?? Infinity) <= s.path.length) return;
    best.set(key, s.path.length);
    (queues[s.path.length + left(s)] ??= []).push(s);
  };
  add({ board, stars, path: [] });

  for (let total = 0; total < queues.length; total++) {
    while (queues[total]?.length) {
      const s = queues[total].pop();
      if (left(s) === 0) return s.path;
      if (best.get(keyOf(s)) < s.path.length) continue;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          for (const move of lessonMoves(s.board, blocked, r, c)) {
            const [tr, tc] = move.to;
            const next = s.board.map(row => row.slice());
            const piece = next[r][c];
            next[r][c] = null;
            next[tr][tc] = piece.type === 'p' && tr === 0 ? { type: 'q', color: 'w' } : piece;
            add({ board: next, stars: s.stars.filter(([a, b]) => a !== tr || b !== tc), path: [...s.path, move] });
          }
        }
      }
    }
  }
  return null;
}
