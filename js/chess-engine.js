// Complete lightweight Chess Engine + Kid-Friendly AI (zero dependencies)
// Pieces: { type: 'p'|'r'|'n'|'b'|'q'|'k', color: 'w'|'b' }
// Board: 8x8 array, row 0 = rank 8 (top), row 7 = rank 1 (bottom), col 0 = 'a', col 7 = 'h'

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export function rcToSq(r, c) {
  return FILES[c] + RANKS[r];
}

export function sqToRc(sq) {
  const c = FILES.indexOf(sq[0]);
  const r = RANKS.indexOf(sq[1]);
  return [r, c];
}

export function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

const CENTER_BONUS = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 5, 5, 5, 5, 5, 5, 0],
  [0, 5, 15, 20, 20, 15, 5, 0],
  [0, 5, 20, 30, 30, 20, 5, 0],
  [0, 5, 20, 30, 30, 20, 5, 0],
  [0, 5, 15, 20, 20, 15, 5, 0],
  [0, 5, 5, 5, 5, 5, 5, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

export class ChessGame {
  constructor(fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') {
    this.loadFen(fen);
  }

  loadFen(fen) {
    const parts = fen.trim().split(/\s+/);
    const rows = parts[0].split('/');
    this.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (let r = 0; r < 8; r++) {
      let c = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          c += parseInt(ch, 10);
        } else {
          const color = ch === ch.toUpperCase() ? 'w' : 'b';
          const type = ch.toLowerCase();
          this.board[r][c] = { type, color };
          c++;
        }
      }
    }
    this.turn = parts[1] || 'w';
    const castlingStr = parts[2] || '-';
    this.castling = {
      wK: castlingStr.includes('K'),
      wQ: castlingStr.includes('Q'),
      bK: castlingStr.includes('k'),
      bQ: castlingStr.includes('q'),
    };
    this.enPassant = parts[3] && parts[3] !== '-' ? sqToRc(parts[3]) : null;
    this.halfmove = parseInt(parts[4] || '0', 10);
    this.fullmove = parseInt(parts[5] || '1', 10);
    this.history = [];
    this.captured = { w: [], b: [] };
  }

  cloneState() {
    return {
      board: this.board.map(row => row.map(cell => (cell ? { ...cell } : null))),
      turn: this.turn,
      castling: { ...this.castling },
      enPassant: this.enPassant ? [...this.enPassant] : null,
      halfmove: this.halfmove,
      fullmove: this.fullmove,
      captured: {
        w: [...this.captured.w],
        b: [...this.captured.b],
      },
    };
  }

  restoreState(st) {
    this.board = st.board;
    this.turn = st.turn;
    this.castling = st.castling;
    this.enPassant = st.enPassant;
    this.halfmove = st.halfmove;
    this.fullmove = st.fullmove;
    this.captured = st.captured;
  }

  findKing(color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.color === color && p.type === 'k') return [r, c];
      }
    }
    return null;
  }

  isSquareAttacked(r, c, byColor) {
    // Pawn attacks
    const pawnDir = byColor === 'w' ? 1 : -1;
    for (const dc of [-1, 1]) {
      const pr = r + pawnDir;
      const pc = c + dc;
      if (inBounds(pr, pc)) {
        const p = this.board[pr][pc];
        if (p && p.color === byColor && p.type === 'p') return true;
      }
    }
    // Knight attacks
    const knOffsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of knOffsets) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc)) {
        const p = this.board[nr][nc];
        if (p && p.color === byColor && p.type === 'n') return true;
      }
    }
    // King attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const kr = r + dr, kc = c + dc;
        if (inBounds(kr, kc)) {
          const p = this.board[kr][kc];
          if (p && p.color === byColor && p.type === 'k') return true;
        }
      }
    }
    // Rook / Queen straight lines
    const straight = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of straight) {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        const p = this.board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
    // Bishop / Queen diagonals
    const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diag) {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        const p = this.board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
    return false;
  }

  inCheck(color = this.turn) {
    const king = this.findKing(color);
    if (!king) return false;
    const opp = color === 'w' ? 'b' : 'w';
    return this.isSquareAttacked(king[0], king[1], opp);
  }

  generatePseudoMovesFor(r, c, ignoreTurn = false) {
    const piece = this.board[r][c];
    if (!piece) return [];
    if (!ignoreTurn && piece.color !== this.turn) return [];
    const moves = [];
    const color = piece.color;
    const opp = color === 'w' ? 'b' : 'w';

    if (piece.type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const promoRow = color === 'w' ? 0 : 7;

      const r1 = r + dir;
      if (inBounds(r1, c) && !this.board[r1][c]) {
        if (r1 === promoRow) {
          moves.push({ from: [r, c], to: [r1, c], promotion: 'q' });
        } else {
          moves.push({ from: [r, c], to: [r1, c] });
          const r2 = r + dir * 2;
          if (r === startRow && inBounds(r2, c) && !this.board[r2][c]) {
            moves.push({ from: [r, c], to: [r2, c], doublePush: true });
          }
        }
      }
      // Captures
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (inBounds(r1, nc)) {
          const target = this.board[r1][nc];
          if (target && target.color === opp) {
            moves.push({
              from: [r, c],
              to: [r1, nc],
              capture: target,
              promotion: r1 === promoRow ? 'q' : undefined,
            });
          } else if (this.enPassant && this.enPassant[0] === r1 && this.enPassant[1] === nc) {
            moves.push({
              from: [r, c],
              to: [r1, nc],
              enPassant: true,
              capture: this.board[r][nc],
            });
          }
        }
      }
    } else if (piece.type === 'n') {
      const offsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      for (const [dr, dc] of offsets) {
        const nr = r + dr, nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = this.board[nr][nc];
        if (!target || target.color === opp) {
          moves.push({ from: [r, c], to: [nr, nc], capture: target || undefined });
        }
      }
    } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
      const dirs = [];
      if (piece.type === 'r' || piece.type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      if (piece.type === 'b' || piece.type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
          const target = this.board[nr][nc];
          if (!target) {
            moves.push({ from: [r, c], to: [nr, nc] });
          } else {
            if (target.color === opp) {
              moves.push({ from: [r, c], to: [nr, nc], capture: target });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (piece.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const target = this.board[nr][nc];
          if (!target || target.color === opp) {
            moves.push({ from: [r, c], to: [nr, nc], capture: target || undefined });
          }
        }
      }
      // Castling
      const homeRow = color === 'w' ? 7 : 0;
      if (r === homeRow && c === 4 && !this.isSquareAttacked(homeRow, 4, opp)) {
        const canK = color === 'w' ? this.castling.wK : this.castling.bK;
        const canQ = color === 'w' ? this.castling.wQ : this.castling.bQ;
        if (
          canK &&
          !this.board[homeRow][5] &&
          !this.board[homeRow][6] &&
          this.board[homeRow][7]?.type === 'r' &&
          this.board[homeRow][7]?.color === color &&
          !this.isSquareAttacked(homeRow, 5, opp) &&
          !this.isSquareAttacked(homeRow, 6, opp)
        ) {
          moves.push({ from: [r, c], to: [homeRow, 6], castle: 'K' });
        }
        if (
          canQ &&
          !this.board[homeRow][3] &&
          !this.board[homeRow][2] &&
          !this.board[homeRow][1] &&
          this.board[homeRow][0]?.type === 'r' &&
          this.board[homeRow][0]?.color === color &&
          !this.isSquareAttacked(homeRow, 3, opp) &&
          !this.isSquareAttacked(homeRow, 2, opp)
        ) {
          moves.push({ from: [r, c], to: [homeRow, 2], castle: 'Q' });
        }
      }
    }

    return moves;
  }

  getLegalMovesFor(r, c, enforceKingSafety = true) {
    const pseudo = this.generatePseudoMovesFor(r, c, !enforceKingSafety);
    if (!enforceKingSafety) return pseudo;
    const piece = this.board[r][c];
    if (!piece) return [];
    const legal = [];
    for (const m of pseudo) {
      const snap = this.cloneState();
      this.applyMoveRaw(m);
      if (!this.inCheck(piece.color)) {
        legal.push(m);
      }
      this.restoreState(snap);
    }
    return legal;
  }

  getAllLegalMoves(color = this.turn) {
    const prevTurn = this.turn;
    this.turn = color;
    const moves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p.color === color) {
          moves.push(...this.getLegalMovesFor(r, c, true));
        }
      }
    }
    this.turn = prevTurn;
    return moves;
  }

  applyMoveRaw(move, promotionPiece = null) {
    const [fr, fc] = move.from;
    const [tr, tc] = move.to;
    const piece = this.board[fr][fc];
    const target = this.board[tr][tc];

    if (target) {
      this.captured[piece.color].push(target.type);
    }

    if (move.enPassant) {
      const capPiece = this.board[fr][tc];
      if (capPiece) this.captured[piece.color].push(capPiece.type);
      this.board[fr][tc] = null;
    }

    this.board[tr][tc] = {
      type: move.promotion ? (promotionPiece || move.promotion) : piece.type,
      color: piece.color,
    };
    this.board[fr][fc] = null;

    if (move.castle === 'K') {
      this.board[tr][5] = this.board[tr][7];
      this.board[tr][7] = null;
    } else if (move.castle === 'Q') {
      this.board[tr][3] = this.board[tr][0];
      this.board[tr][0] = null;
    }

    // Update castling rights
    if (piece.type === 'k') {
      if (piece.color === 'w') { this.castling.wK = false; this.castling.wQ = false; }
      else { this.castling.bK = false; this.castling.bQ = false; }
    }
    if (fr === 7 && fc === 0 || tr === 7 && tc === 0) this.castling.wQ = false;
    if (fr === 7 && fc === 7 || tr === 7 && tc === 7) this.castling.wK = false;
    if (fr === 0 && fc === 0 || tr === 0 && tc === 0) this.castling.bQ = false;
    if (fr === 0 && fc === 7 || tr === 0 && tc === 7) this.castling.bK = false;

    // En passant square
    if (move.doublePush) {
      this.enPassant = [(fr + tr) / 2, fc];
    } else {
      this.enPassant = null;
    }

    if (piece.color === 'b') this.fullmove++;
    this.turn = piece.color === 'w' ? 'b' : 'w';
  }

  makeMove(move, promotionPiece = null) {
    this.history.push({ state: this.cloneState(), move });
    this.applyMoveRaw(move, promotionPiece);
    return move;
  }

  undo() {
    if (this.history.length === 0) return false;
    const prev = this.history.pop();
    this.restoreState(prev.state);
    return true;
  }

  getGameStatus() {
    const moves = this.getAllLegalMoves(this.turn);
    const checked = this.inCheck(this.turn);
    if (moves.length === 0) {
      if (checked) {
        return { over: true, result: 'checkmate', winner: this.turn === 'w' ? 'b' : 'w' };
      }
      return { over: true, result: 'stalemate', winner: null };
    }
    if (this.isDeadDraw()) return { over: true, result: 'draw', winner: null };
    return { over: false, inCheck: checked };
  }

  // Games that nobody can win any more, or that go round in circles: only the kings
  // left (with one knight or bishop at most), or 50 moves each without captures or pawn moves
  isDeadDraw() {
    const others = this.board.flat().filter(p => p && p.type !== 'k');
    if (others.length === 0) return true;
    if (others.length === 1 && 'nb'.includes(others[0].type)) return true;
    const last = this.history.slice(-100);
    return last.length === 100 && last.every(({ state, move }) =>
      !move.capture && state.board[move.from[0]][move.from[1]].type !== 'p');
  }

  // Try a move, look at the position with `look`, and put everything back
  tryMove(move, look) {
    const snap = this.cloneState();
    this.applyMoveRaw(move);
    const result = look();
    this.restoreState(snap);
    return result;
  }

  // Material a move wins at once (captured piece, promotion)
  moveGain(move) {
    return (move.capture ? PIECE_VALUES[move.capture.type] : 0)
      + (move.promotion ? PIECE_VALUES[move.promotion] - PIECE_VALUES.p : 0);
  }

  // Most material the side to move can win by exchanging pieces on one square
  exchangeOn(r, c) {
    let best = 0;
    for (const m of this.getAllLegalMoves()) {
      if (m.capture && m.to[0] === r && m.to[1] === c) {
        best = Math.max(best, this.moveGain(m) - this.tryMove(m, () => this.exchangeOn(r, c)));
      }
    }
    return best;
  }

  // Best answer for the side to move: checkmate, or the capture that wins most
  bestReply() {
    let best = 0;
    for (const m of this.getAllLegalMoves()) {
      const value = this.tryMove(m, () => {
        if (this.inCheck() && this.getAllLegalMoves().length === 0) return Infinity;
        return m.capture || m.promotion ? this.moveGain(m) - this.exchangeOn(...m.to) : 0;
      });
      best = Math.max(best, value);
    }
    return best;
  }

  // Most material the side to move can win with one capture (on `square` only, if given),
  // once the other side has answered as well as it can
  biggestThreat(square = null) {
    let worst = 0;
    for (const m of this.getAllLegalMoves()) {
      if (!m.capture || (square && (m.to[0] !== square[0] || m.to[1] !== square[1]))) continue;
      worst = Math.max(worst, this.moveGain(m) - this.tryMove(m, () => this.bestReply()));
    }
    return worst;
  }

  // Did the last move give a knight, bishop, rook or queen away? Returns the piece type, or
  // null when it is a fair exchange, a good sacrifice, or nothing better could be played
  findBlunder() {
    const last = this.history.at(-1);
    if (!last) return null;
    const { move } = last;
    const piece = this.board[move.to[0]][move.to[1]];
    if ('pk'.includes(piece.type)) return null;
    const MARGIN = 150; // smaller differences, like bishop for knight, are not mistakes
    const gain = this.moveGain(move);
    if (this.biggestThreat(move.to) - gain < MARGIN) return null;

    const result = gain - this.biggestThreat();
    const now = this.cloneState();
    this.restoreState(last.state);
    this.restoreState(this.cloneState()); // work on a copy: undo still needs the original
    const better = this.getAllLegalMoves().some(m =>
      this.tryMove(m, () => this.moveGain(m) - this.biggestThreat() >= result + MARGIN));
    this.restoreState(now);
    return better ? piece.type : null;
  }

  // Evaluate board from perspective of `aiColor`
  evaluate(aiColor) {
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (!p) continue;
        let val = PIECE_VALUES[p.type] + CENTER_BONUS[r][c];
        if (p.type === 'p') {
          val += p.color === 'w' ? (6 - r) * 12 : (r - 1) * 12;
        }
        score += p.color === aiColor ? val : -val;
      }
    }
    return score;
  }

  // Kid-friendly AI: 'pollet' (easy), 'guineu' (medium), 'drago' (smart)
  chooseAIMove(level = 'pollet') {
    const aiColor = this.turn;
    const moves = this.getAllLegalMoves(aiColor);
    if (moves.length === 0) return null;

    if (level === 'pollet') {
      // Very friendly beginner: mostly random, occasionally grabs a free capture
      const captures = moves.filter(m => m.capture);
      if (captures.length > 0 && Math.random() < 0.35) {
        return captures[Math.floor(Math.random() * captures.length)];
      }
      return moves[Math.floor(Math.random() * moves.length)];
    }

    if (level === 'guineu') {
      // 1-ply evaluation with playful randomness
      let bestScore = -Infinity;
      let bestMoves = [];
      for (const m of moves) {
        const snap = this.cloneState();
        this.applyMoveRaw(m);
        let sc = this.evaluate(aiColor) + (Math.random() * 25 - 12);
        if (this.inCheck(this.turn)) sc += 30;
        this.restoreState(snap);
        if (sc > bestScore) {
          bestScore = sc;
          bestMoves = [m];
        } else if (Math.abs(sc - bestScore) < 10) {
          bestMoves.push(m);
        }
      }
      return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    // 'drago': 2-ply minimax with alpha-beta
    const minimax = (depth, alpha, beta, maximizing) => {
      const legal = this.getAllLegalMoves(this.turn);
      if (legal.length === 0) {
        if (this.inCheck(this.turn)) {
          return maximizing ? -100000 - depth : 100000 + depth;
        }
        return 0;
      }
      if (depth === 0) return this.evaluate(aiColor);

      // Order captures first for speed
      legal.sort((a, b) => (b.capture ? PIECE_VALUES[b.capture.type] : 0) - (a.capture ? PIECE_VALUES[a.capture.type] : 0));

      if (maximizing) {
        let maxEval = -Infinity;
        for (const m of legal) {
          const snap = this.cloneState();
          this.applyMoveRaw(m);
          const ev = minimax(depth - 1, alpha, beta, false);
          this.restoreState(snap);
          if (ev > maxEval) maxEval = ev;
          if (ev > alpha) alpha = ev;
          if (beta <= alpha) break;
        }
        return maxEval;
      } else {
        let minEval = Infinity;
        for (const m of legal) {
          const snap = this.cloneState();
          this.applyMoveRaw(m);
          const ev = minimax(depth - 1, alpha, beta, true);
          this.restoreState(snap);
          if (ev < minEval) minEval = ev;
          if (ev < beta) beta = ev;
          if (beta <= alpha) break;
        }
        return minEval;
      }
    };

    let bestScore = -Infinity;
    let bestMove = moves[0];
    moves.sort((a, b) => (b.capture ? 1 : 0) - (a.capture ? 1 : 0));
    for (const m of moves) {
      const snap = this.cloneState();
      this.applyMoveRaw(m);
      const sc = minimax(1, -Infinity, Infinity, false) + (Math.random() * 8 - 4);
      this.restoreState(snap);
      if (sc > bestScore) {
        bestScore = sc;
        bestMove = m;
      }
    }
    return bestMove;
  }
}
