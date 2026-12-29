// Reusable colorful interactive ChessBoard component with smooth gliding, capture bursts, piece labels & 6 themes

import { FILES, RANKS } from './chess-engine.js';
import { getPieceSVG, PIECE_INFO } from './pieces-svg.js';

export const BOARD_THEMES = {
  prat: {
    name: 'Prat Verd',
    emoji: '🌿',
    cost: 0,
    light: '#F4FBE4',
    dark: '#7BC950',
    border: '#4E9A2D',
  },
  castell: {
    name: 'Castell Blau',
    emoji: '🏰',
    cost: 0,
    light: '#EFF6FF',
    dark: '#60A5FA',
    border: '#2563EB',
  },
  dolcos: {
    name: 'Dolços Rosa',
    emoji: '🍬',
    cost: 0,
    light: '#FFF1F5',
    dark: '#F472B6',
    border: '#DB2777',
  },
  espai: {
    name: 'Espai Còsmic',
    emoji: '🚀',
    cost: 0,
    light: '#EEF2FF',
    dark: '#818CF8',
    border: '#4338CA',
  },
  ocea: {
    name: 'Oceà Màgic',
    emoji: '🐬',
    cost: 5,
    light: '#ECFEFF',
    dark: '#06B6D4',
    border: '#0E7490',
  },
  volca: {
    name: 'Volcà de Foc',
    emoji: '🌋',
    cost: 9,
    light: '#FFF7ED',
    dark: '#FB923C',
    border: '#C2410C',
  },
};

export class InteractiveBoard {
  constructor(container, options = {}) {
    this.container = container;
    this.theme = options.theme || 'prat';
    this.showLabels = Boolean(options.showLabels);
    this.onSquareClick = options.onSquareClick || (() => {});
    this.state = {
      board: Array.from({ length: 8 }, () => Array(8).fill(null)),
      selected: null,
      legalMoves: [],
      lastMove: null,
      checkSquare: null,
      stars: [],
      obstacles: [],
      highlightSquares: [],
      hintArrow: null,
      bounceSquare: null,
    };
    this.buildDOM();
  }

  buildDOM() {
    this.container.innerHTML = '';
    this.wrapper = document.createElement('div');
    this.wrapper.className = 'chess-board-shell';

    this.grid = document.createElement('div');
    this.grid.className = 'chess-board-grid';

    this.squares = [];
    for (let r = 0; r < 8; r++) {
      this.squares[r] = [];
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('button');
        sq.type = 'button';
        sq.className = `chess-sq ${(r + c) % 2 === 0 ? 'sq-light' : 'sq-dark'}`;
        sq.dataset.r = r;
        sq.dataset.c = c;
        sq.setAttribute('aria-label', `${FILES[c]}${RANKS[r]}`);
        sq.addEventListener('click', () => this.onSquareClick(r, c));
        this.grid.appendChild(sq);
        this.squares[r][c] = sq;
      }
    }

    // SVG overlay for hint arrows
    this.arrowSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.arrowSvg.setAttribute('viewBox', '0 0 800 800');
    this.arrowSvg.classList.add('board-arrow-overlay');

    // FX layer for smooth piece gliding and capture sparkles
    this.fxLayer = document.createElement('div');
    this.fxLayer.className = 'board-fx-layer';

    this.wrapper.appendChild(this.grid);
    this.wrapper.appendChild(this.arrowSvg);
    this.wrapper.appendChild(this.fxLayer);
    this.container.appendChild(this.wrapper);
    this.applyTheme(this.theme);
  }

  applyTheme(themeKey) {
    this.theme = themeKey;
    const t = BOARD_THEMES[themeKey] || BOARD_THEMES.prat;
    this.wrapper.style.setProperty('--sq-light', t.light);
    this.wrapper.style.setProperty('--sq-dark', t.dark);
    this.wrapper.style.setProperty('--board-border', t.border);
  }

  setShowLabels(val) {
    this.showLabels = Boolean(val);
    this.render();
  }

  spawnCaptureBurst(r, c) {
    const burst = document.createElement('div');
    burst.className = 'capture-burst';
    burst.style.left = `${(c + 0.5) * 12.5}%`;
    burst.style.top = `${(r + 0.5) * 12.5}%`;
    const sparks = ['✨', '💥', '⭐', '🌟'];
    for (let i = 0; i < 6; i++) {
      const sp = document.createElement('span');
      sp.className = 'burst-spark';
      sp.textContent = sparks[i % sparks.length];
      const ang = (i / 6) * Math.PI * 2;
      sp.style.setProperty('--tx', `${Math.cos(ang) * 34}px`);
      sp.style.setProperty('--ty', `${Math.sin(ang) * 34}px`);
      burst.appendChild(sp);
    }
    this.fxLayer.appendChild(burst);
    setTimeout(() => burst.remove(), 550);
  }

  animatePieceMove(from, to, piece, isCapture = false) {
    if (!from || !to || !piece) return;
    const [fr, fc] = from;
    const [tr, tc] = to;
    if (fr === tr && fc === tc) return;

    const destSq = this.squares[tr]?.[tc];
    const destWrap = destSq?.querySelector('.piece-wrap');
    if (destWrap) destWrap.style.visibility = 'hidden';

    const ghost = document.createElement('div');
    ghost.className = `glide-piece${piece.type === 'n' ? ' glide-jump' : ''}`;
    ghost.style.left = `${fc * 12.5}%`;
    ghost.style.top = `${fr * 12.5}%`;
    ghost.innerHTML = getPieceSVG(piece.type, piece.color);
    this.fxLayer.appendChild(ghost);

    // Force layout before animating to destination
    void ghost.offsetWidth;
    ghost.style.left = `${tc * 12.5}%`;
    ghost.style.top = `${tr * 12.5}%`;

    setTimeout(() => {
      ghost.remove();
      if (destWrap) {
        destWrap.style.visibility = '';
        destWrap.classList.add('piece-bounce');
      }
      if (isCapture) this.spawnCaptureBurst(tr, tc);
    }, 240);
  }

  render(nextState = {}) {
    const animateMove = nextState.animateMove || null;
    const cleanNext = { ...nextState };
    delete cleanNext.animateMove;
    this.state = { ...this.state, ...cleanNext };

    const {
      board,
      selected,
      legalMoves = [],
      lastMove,
      checkSquare,
      stars = [],
      obstacles = [],
      highlightSquares = [],
      hintArrow,
      bounceSquare,
    } = this.state;

    const legalMap = new Map();
    for (const m of legalMoves) {
      legalMap.set(`${m.to[0]},${m.to[1]}`, m);
    }
    const starSet = new Set(stars.map(([r, c]) => `${r},${c}`));
    const obsMap = new Map(obstacles.map(([r, c, type]) => [`${r},${c}`, type]));
    const hlMap = new Map();
    for (const h of highlightSquares) {
      hlMap.set(`${h.r},${h.c}`, h.color || 'rgba(255, 209, 102, 0.65)');
    }

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = this.squares[r][c];
        const key = `${r},${c}`;
        sq.classList.remove('sq-selected', 'sq-last-from', 'sq-last-to', 'sq-check', 'sq-legal', 'sq-capture');

        if (selected && selected[0] === r && selected[1] === c) sq.classList.add('sq-selected');
        if (lastMove) {
          if (lastMove.from[0] === r && lastMove.from[1] === c) sq.classList.add('sq-last-from');
          if (lastMove.to[0] === r && lastMove.to[1] === c) sq.classList.add('sq-last-to');
        }
        if (checkSquare && checkSquare[0] === r && checkSquare[1] === c) sq.classList.add('sq-check');

        const legal = legalMap.get(key);
        const piece = board[r][c];
        const hasStar = starSet.has(key);
        const blocker = obsMap.get(key);

        if (legal) {
          if (piece || legal.capture || hasStar) sq.classList.add('sq-capture');
          else sq.classList.add('sq-legal');
        }

        let html = '';
        if (c === 0) html += `<span class="coord-rank">${RANKS[r]}</span>`;
        if (r === 7) html += `<span class="coord-file">${FILES[c]}</span>`;
        if (hlMap.has(key)) html += `<span class="sq-custom-hl" style="background:${hlMap.get(key)}"></span>`;

        if (legal) {
          html += (piece || legal.capture || hasStar)
            ? `<span class="capture-ring"></span>`
            : `<span class="legal-dot"></span>`;
        }

        if (hasStar) html += `<span class="board-star" aria-label="Estrella">⭐</span>`;
        if (blocker) html += `<span class="piece-wrap piece-fixed" role="img" aria-label="${PIECE_INFO[blocker].name} blanc que no es mou">${getPieceSVG(blocker, 'w')}</span>`;

        if (piece) {
          const bounceCls = !animateMove && bounceSquare && bounceSquare[0] === r && bounceSquare[1] === c ? ' piece-bounce' : '';
          const badge = this.showLabels
            ? `<span class="piece-letter-badge" style="--plc:${PIECE_INFO[piece.type].color}">${PIECE_INFO[piece.type].letter}</span>`
            : '';
          html += `<span class="piece-wrap${bounceCls}">${getPieceSVG(piece.type, piece.color)}${badge}</span>`;
        }

        sq.innerHTML = html;
      }
    }

    this.renderArrow(hintArrow);

    if (animateMove) {
      this.animatePieceMove(animateMove.from, animateMove.to, animateMove.piece, animateMove.capture);
    }
  }

  renderArrow(arrow) {
    if (!arrow) {
      this.arrowSvg.innerHTML = '';
      return;
    }
    const [fr, fc] = arrow.from;
    const [tr, tc] = arrow.to;
    const x1 = fc * 100 + 50;
    const y1 = fr * 100 + 50;
    const x2 = tc * 100 + 50;
    const y2 = tr * 100 + 50;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ex = x2 - (dx / len) * 18;
    const ey = y2 - (dy / len) * 18;

    this.arrowSvg.innerHTML = `
      <defs>
        <marker id="magic-arrowhead" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <path d="M 0 0 L 6 3 L 0 6 z" fill="#FF9F1C" />
        </marker>
      </defs>
      <line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}"
        stroke="#FF9F1C" stroke-width="18" stroke-linecap="round"
        opacity="0.88" marker-end="url(#magic-arrowhead)" class="hint-arrow-line" />
    `;
  }
}
