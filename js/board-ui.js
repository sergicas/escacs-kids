// Reusable colorful interactive ChessBoard component with animations, stars, hints, and themes

import { FILES, RANKS } from './chess-engine.js';
import { getPieceSVG } from './pieces-svg.js';

export const BOARD_THEMES = {
  prat: {
    name: 'Prat Verd',
    emoji: '🌿',
    light: '#F4FBE4',
    dark: '#7BC950',
    border: '#4E9A2D',
  },
  castell: {
    name: 'Castell Blau',
    emoji: '🏰',
    light: '#EFF6FF',
    dark: '#60A5FA',
    border: '#2563EB',
  },
  dolcos: {
    name: 'Dolços Rosa',
    emoji: '🍬',
    light: '#FFF1F5',
    dark: '#F472B6',
    border: '#DB2777',
  },
  espai: {
    name: 'Espai Còsmic',
    emoji: '🚀',
    light: '#EEF2FF',
    dark: '#818CF8',
    border: '#4338CA',
  },
};

export class InteractiveBoard {
  constructor(container, options = {}) {
    this.container = container;
    this.theme = options.theme || 'prat';
    this.onSquareClick = options.onSquareClick || (() => {});
    this.flipped = false;
    this.state = {
      board: Array.from({ length: 8 }, () => Array(8).fill(null)),
      selected: null,        // [r, c]
      legalMoves: [],        // [{ to: [r, c], capture?: ... }]
      lastMove: null,        // { from: [r,c], to: [r,c] }
      checkSquare: null,     // [r, c]
      stars: [],             // [[r, c], ...]
      obstacles: [],         // [[r, c], ...]
      highlightSquares: [],  // [{ r, c, color }]
      hintArrow: null,       // { from: [r, c], to: [r, c] }
      bounceSquare: null,    // [r, c]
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

    // SVG overlay for hint arrows and magic trails
    this.arrowSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.arrowSvg.setAttribute('viewBox', '0 0 800 800');
    this.arrowSvg.classList.add('board-arrow-overlay');

    this.wrapper.appendChild(this.grid);
    this.wrapper.appendChild(this.arrowSvg);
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

  render(nextState = {}) {
    this.state = { ...this.state, ...nextState };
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
    const obsSet = new Set(obstacles.map(([r, c]) => `${r},${c}`));
    const hlMap = new Map();
    for (const h of highlightSquares) {
      hlMap.set(`${h.r},${h.c}`, h.color || 'rgba(255, 209, 102, 0.65)');
    }

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = this.squares[r][c];
        const key = `${r},${c}`;
        sq.classList.remove('sq-selected', 'sq-last-from', 'sq-last-to', 'sq-check', 'sq-legal', 'sq-capture');
        sq.style.boxShadow = '';

        if (selected && selected[0] === r && selected[1] === c) {
          sq.classList.add('sq-selected');
        }
        if (lastMove) {
          if (lastMove.from[0] === r && lastMove.from[1] === c) sq.classList.add('sq-last-from');
          if (lastMove.to[0] === r && lastMove.to[1] === c) sq.classList.add('sq-last-to');
        }
        if (checkSquare && checkSquare[0] === r && checkSquare[1] === c) {
          sq.classList.add('sq-check');
        }

        const legal = legalMap.get(key);
        const piece = board[r][c];
        const hasStar = starSet.has(key);
        const hasObs = obsSet.has(key);

        if (legal) {
          if (piece || legal.capture || hasStar) sq.classList.add('sq-capture');
          else sq.classList.add('sq-legal');
        }

        let html = '';

        // Coordinates on edges
        if (c === 0) html += `<span class="coord-rank">${RANKS[r]}</span>`;
        if (r === 7) html += `<span class="coord-file">${FILES[c]}</span>`;

        // Custom highlight glow
        if (hlMap.has(key)) {
          html += `<span class="sq-custom-hl" style="background:${hlMap.get(key)}"></span>`;
        }

        // Legal dot / capture ring
        if (legal) {
          if (piece || legal.capture || hasStar) {
            html += `<span class="capture-ring"></span>`;
          } else {
            html += `<span class="legal-dot"></span>`;
          }
        }

        // Star collectible
        if (hasStar) {
          html += `<span class="board-star" aria-label="Estrella">⭐</span>`;
        }

        // Friendly tree/rock obstacle in mini-games
        if (hasObs) {
          html += `<span class="board-obstacle" aria-label="Obstacle">🌳</span>`;
        }

        // Piece SVG
        if (piece) {
          const bounceCls = bounceSquare && bounceSquare[0] === r && bounceSquare[1] === c ? ' piece-bounce' : '';
          html += `<span class="piece-wrap${bounceCls}">${getPieceSVG(piece.type, piece.color)}</span>`;
        }

        sq.innerHTML = html;
      }
    }

    this.renderArrow(hintArrow);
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

    // Shorten end slightly so arrowhead sits cleanly in square center
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const ex = x2 - ux * 18;
    const ey = y2 - uy * 18;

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
