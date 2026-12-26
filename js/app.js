// Main Application Controller for "Regne dels Escacs"

import { ChessGame, inBounds } from './chess-engine.js';
import { InteractiveBoard, BOARD_THEMES } from './board-ui.js';
import { PIECE_INFO, getPieceSVG } from './pieces-svg.js';
import { VIDEO_EPISODES } from './data-videos.js';
import { LESSONS } from './data-lessons.js';
import { PUZZLES } from './data-puzzles.js';
import { AnimatedVideoPlayer } from './video-player.js';
import { sound } from './audio.js';
import { confetti } from './confetti.js';

const STORAGE_KEY = 'regne_escacs_kids_v1';

const BOTS = [
  {
    id: 'pollet',
    name: 'Pollet Piu',
    emoji: '🐣',
    level: 'Principiant',
    color: '#FFD166',
    desc: 'Està aprenent com tu! Ideal per a les teves primeres partides.',
    quotes: [
      'Piu piu! Quin moviment més xulo!',
      'Mmm... on puc moure aquesta peça?',
      'M\'encanta jugar amb tu!',
      'Ui! Aquesta peça m\'ha sorprès!',
    ],
  },
  {
    id: 'guineu',
    name: 'Guineu Llista',
    emoji: '🦊',
    level: 'Aventurer',
    color: '#FF9F1C',
    desc: 'Vigila les teves peces! A la Guineu li agrada capturar.',
    quotes: [
      'Jeje! Bona jugada, però jo també tinc trucs!',
      'Compte amb les diagonals!',
      'Estàs jugant molt bé!',
      'A veure si trobes la meva sorpresa!',
    ],
  },
  {
    id: 'drago',
    name: 'Dragó Savi',
    emoji: '🐉',
    level: 'Campió',
    color: '#9B5DE5',
    desc: 'El guardià del Regne! Pensa dos passos endavant.',
    quotes: [
      'Magnífic moviment, jove mestre!',
      'Pensa bé abans de moure, el tauler té secrets!',
      'Quina partida més emocionant!',
      'Protegeix sempre el teu Rei!',
    ],
  },
];

const TROPHIES = [
  { id: 't-first-vid', icon: '🎬', title: 'Estrella del Cinema', desc: 'Mira el teu primer vídeo animat', check: p => p.videosWatched.length >= 1 },
  { id: 't-all-vids', icon: '🍿', title: 'Savi dels Vídeos', desc: 'Mira tots els vídeos animats', check: p => p.videosWatched.length >= VIDEO_EPISODES.length },
  { id: 't-first-les', icon: '🎓', title: 'Aprenent Valent', desc: 'Completa la teva primera lliçó', check: p => Object.keys(p.lessonsDone).length >= 1 },
  { id: 't-all-les', icon: '🌟', title: 'Mestre de les Peces', desc: 'Completa totes les lliçons de l\'Escola', check: p => Object.keys(p.lessonsDone).length >= LESSONS.length },
  { id: 't-first-puz', icon: '🧩', title: 'Detectiu d\'Escacs', desc: 'Resol el teu primer repte màgic', check: p => p.puzzlesDone.length >= 1 },
  { id: 't-all-puz', icon: '🧠', title: 'Geni dels Reptes', desc: 'Resol tots els reptes màgics', check: p => p.puzzlesDone.length >= PUZZLES.length },
  { id: 't-first-win', icon: '🏆', title: 'Primer Triomf!', desc: 'Guanya una partida contra un amic', check: p => p.wins >= 1 },
  { id: 't-stars-15', icon: '👑', title: 'Corona d\'Or', desc: 'Aconsegueix 15 estrelles en total', check: p => countTotalStars(p) >= 15 },
];

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        videosWatched: parsed.videosWatched || [],
        lessonsDone: parsed.lessonsDone || {},
        puzzlesDone: parsed.puzzlesDone || [],
        wins: parsed.wins || 0,
        theme: parsed.theme || 'prat',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { videosWatched: [], lessonsDone: {}, puzzlesDone: [], wins: 0, theme: 'prat' };
}

function saveProgress(prog) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // ignore
  }
}

function countTotalStars(prog) {
  let total = prog.videosWatched.length;
  for (const s of Object.values(prog.lessonsDone)) total += s;
  total += prog.puzzlesDone.length * 2;
  total += prog.wins * 3;
  return total;
}

class EscacsKidsApp {
  constructor() {
    this.progress = loadProgress();
    this.currentView = 'home';
    this.videoPlayer = null;
    this.activeVideoId = VIDEO_EPISODES[0].id;
    this.activeLessonIdx = 0;
    this.activePuzzleIdx = 0;
    this.activeBotId = 'pollet';

    this.root = document.getElementById('app-content');
    this.setupNav();
    this.updateTopBar();
    this.navigate('home');
  }

  setupNav() {
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('click');
        this.navigate(btn.dataset.nav);
      });
    });

    const musicBtn = document.getElementById('btn-music');
    const sfxBtn = document.getElementById('btn-sfx');
    const voiceBtn = document.getElementById('btn-voice');

    musicBtn.addEventListener('click', () => {
      const on = sound.toggleMusic();
      musicBtn.classList.toggle('active', on);
      musicBtn.innerHTML = on ? '🎵 <span>Música ON</span>' : '🔇 <span>Música</span>';
    });

    sfxBtn.addEventListener('click', () => {
      const on = sound.toggleSfx();
      sfxBtn.classList.toggle('active', on);
      sfxBtn.innerHTML = on ? '🔊 <span>Sons</span>' : '🔈 <span>Silenci</span>';
    });

    voiceBtn.addEventListener('click', () => {
      const on = sound.toggleVoice();
      voiceBtn.classList.toggle('active', on);
      voiceBtn.innerHTML = on ? '🗣️ <span>Veu</span>' : '🤐 <span>Sense veu</span>';
    });
  }

  updateTopBar() {
    const starEl = document.getElementById('total-stars');
    if (starEl) starEl.textContent = countTotalStars(this.progress);
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.nav === this.currentView);
    });
  }

  navigate(view) {
    if (this.videoPlayer) {
      this.videoPlayer.destroy();
      this.videoPlayer = null;
    }
    sound.stopSpeaking();
    this.currentView = view;
    this.updateTopBar();
    window.scrollTo(0, 0);

    switch (view) {
      case 'home': this.renderHome(); break;
      case 'videos': this.renderVideos(); break;
      case 'lessons': this.renderLessons(); break;
      case 'puzzles': this.renderPuzzles(); break;
      case 'play': this.renderPlay(); break;
      case 'trophies': this.renderTrophies(); break;
      default: this.renderHome();
    }
  }

  // ==================== HOME VIEW ====================
  renderHome() {
    const stars = countTotalStars(this.progress);
    const unlockedTrophies = TROPHIES.filter(t => t.check(this.progress)).length;

    this.root.innerHTML = `
      <section class="home-hero">
        <div class="hero-mascot" aria-hidden="true">🐉</div>
        <div class="hero-text">
          <div class="hero-pill">✨ Benvingut al Regne dels Escacs!</div>
          <h1>Aprèn a jugar a escacs jugant!</h1>
          <p>Descobreix el poder màgic de cada peça amb vídeos animats, recollint estrelles, resolent reptes i jugant contra els nostres amics!</p>
          <div class="hero-actions">
            <button type="button" class="btn-3d btn-pink" data-go="videos">🎬 Mira els Vídeos</button>
            <button type="button" class="btn-3d btn-green" data-go="lessons">🎓 Comença l'Escola</button>
            <button type="button" class="btn-3d btn-blue" data-go="play">🤖 Juga una Partida</button>
          </div>
        </div>
      </section>

      <section class="mode-grid">
        <button type="button" class="mode-card card-pink" data-go="videos">
          <div class="mode-icon">🎬</div>
          <h3>Vídeos Animats</h3>
          <p>7 episodis curts amb animacions i veu en català per entendre cada peça.</p>
          <span class="mode-progress">${this.progress.videosWatched.length} / ${VIDEO_EPISODES.length} vistos</span>
        </button>

        <button type="button" class="mode-card card-green" data-go="lessons">
          <div class="mode-icon">🎓</div>
          <h3>Escola de Peces</h3>
          <p>Recull estrelles ⭐, salta arbres 🌳 i domina els moviments pas a pas!</p>
          <span class="mode-progress">${Object.keys(this.progress.lessonsDone).length} / ${LESSONS.length} nivells</span>
        </button>

        <button type="button" class="mode-card card-orange" data-go="puzzles">
          <div class="mode-icon">🧩</div>
          <h3>Reptes Màgics</h3>
          <p>Salva el Rei, captura peces i fes el teu primer Escac i Mat en 1!</p>
          <span class="mode-progress">${this.progress.puzzlesDone.length} / ${PUZZLES.length} resolts</span>
        </button>

        <button type="button" class="mode-card card-blue" data-go="play">
          <div class="mode-icon">🤖</div>
          <h3>Juga contra Amics</h3>
          <p>Enfronta't al Pollet Piu, la Guineu Llista o el Dragó Savi!</p>
          <span class="mode-progress">${this.progress.wins} victòries 🏆</span>
        </button>
      </section>

      <section class="pieces-showcase">
        <h2>Coneix l'equip dels Escacs!</h2>
        <p class="section-sub">Toca qualsevol peça per escoltar el seu secret 🔊</p>
        <div class="pieces-row">
          ${Object.entries(PIECE_INFO).map(([k, info]) => `
            <button type="button" class="piece-card" data-piece-talk="${k}" style="--pc:${info.color}">
              <div class="piece-card-svg">${getPieceSVG(k, 'w')}</div>
              <strong>${info.name}</strong>
              <span>${info.short}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <section class="theme-picker-bar">
        <div class="theme-picker-info">
          <strong>🎨 Tria el color del teu tauler:</strong>
          <span>Tens ${stars} ⭐ i ${unlockedTrophies}/${TROPHIES.length} 🏆</span>
        </div>
        <div class="theme-buttons">
          ${Object.entries(BOARD_THEMES).map(([key, t]) => `
            <button type="button" class="theme-chip ${this.progress.theme === key ? 'active' : ''}" data-theme="${key}">
              ${t.emoji} ${t.name}
            </button>
          `).join('')}
        </div>
      </section>
    `;

    this.root.querySelectorAll('[data-go]').forEach(el => {
      el.addEventListener('click', () => {
        sound.play('pop');
        this.navigate(el.dataset.go);
      });
    });

    this.root.querySelectorAll('[data-piece-talk]').forEach(el => {
      el.addEventListener('click', () => {
        const info = PIECE_INFO[el.dataset.pieceTalk];
        sound.play('star');
        el.classList.remove('piece-card-pop');
        void el.offsetWidth;
        el.classList.add('piece-card-pop');
        sound.speak(`${info.name}! ${info.short}`);
      });
    });

    this.root.querySelectorAll('[data-theme]').forEach(el => {
      el.addEventListener('click', () => {
        sound.play('click');
        this.progress.theme = el.dataset.theme;
        saveProgress(this.progress);
        this.renderHome();
      });
    });
  }

  // ==================== VIDEOS VIEW ====================
  renderVideos() {
    this.root.innerHTML = `
      <div class="view-header">
        <h2>🎬 Cinema dels Escacs</h2>
        <p>Tria un episodi animat per aprendre com es mouen les peces!</p>
      </div>
      <div class="videos-layout">
        <div class="video-player-col" id="video-player-mount"></div>
        <div class="video-list-col">
          <h3>Episodis</h3>
          <div class="episode-list">
            ${VIDEO_EPISODES.map(ep => {
              const watched = this.progress.videosWatched.includes(ep.id);
              const active = ep.id === this.activeVideoId;
              return `
                <button type="button" class="episode-item ${active ? 'active' : ''}" data-ep="${ep.id}" style="--ep-c:${ep.color}">
                  <span class="ep-icon">${ep.icon}</span>
                  <div class="ep-meta">
                    <strong>${ep.title}</strong>
                    <small>${ep.subtitle}</small>
                  </div>
                  <span class="ep-status">${watched ? '⭐' : ep.durationLabel}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    const mount = document.getElementById('video-player-mount');
    this.videoPlayer = new AnimatedVideoPlayer(mount, {
      theme: this.progress.theme,
      onComplete: (epId) => {
        if (!this.progress.videosWatched.includes(epId)) {
          this.progress.videosWatched.push(epId);
          saveProgress(this.progress);
          this.updateTopBar();
          const btn = this.root.querySelector(`[data-ep="${epId}"] .ep-status`);
          if (btn) btn.textContent = '⭐';
        }
      },
    });

    const currentEp = VIDEO_EPISODES.find(e => e.id === this.activeVideoId) || VIDEO_EPISODES[0];
    this.videoPlayer.loadEpisode(currentEp, true);

    this.root.querySelectorAll('[data-ep]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('click');
        this.activeVideoId = btn.dataset.ep;
        this.root.querySelectorAll('.episode-item').forEach(b => b.classList.toggle('active', b === btn));
        const ep = VIDEO_EPISODES.find(e => e.id === this.activeVideoId);
        if (ep) this.videoPlayer.loadEpisode(ep, true);
      });
    });
  }

  // ==================== LESSONS VIEW ====================
  renderLessons() {
    const lesson = LESSONS[this.activeLessonIdx] || LESSONS[0];

    this.root.innerHTML = `
      <div class="view-header">
        <h2>🎓 Escola de Peces</h2>
        <p>Practica amb minijocs divertits i recull totes les estrelles ⭐!</p>
      </div>

      <div class="level-pills">
        ${LESSONS.map((l, i) => {
          const stars = this.progress.lessonsDone[l.id] || 0;
          return `
            <button type="button" class="level-pill ${i === this.activeLessonIdx ? 'active' : ''}" data-les="${i}" style="--lc:${l.color}">
              <span>${PIECE_INFO[l.piece].emoji} ${l.title}</span>
              <span class="pill-stars">${stars > 0 ? '⭐'.repeat(stars) : l.badge}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="play-layout">
        <div class="board-column">
          <div id="lesson-board"></div>
        </div>
        <div class="side-column">
          <div class="coach-card" style="--accent:${lesson.color}">
            <div class="coach-top">
              <span class="coach-avatar">🦉</span>
              <div>
                <span class="coach-badge">${lesson.badge}</span>
                <h3>${lesson.title}</h3>
              </div>
            </div>
            <p class="coach-goal" id="lesson-goal">${lesson.goal}</p>
            <div class="coach-stats">
              <span>Moviments: <strong id="lesson-moves">0</strong></span>
              <span>Objectiu: <strong id="lesson-remaining"></strong></span>
            </div>
            <div class="coach-feedback" id="lesson-feedback">💡 ${lesson.tip}</div>
            <div class="coach-actions">
              <button type="button" class="btn-3d btn-orange" id="btn-lesson-hint">💡 Pista</button>
              <button type="button" class="btn-3d btn-blue" id="btn-lesson-reset">🔄 Reinicia</button>
              <button type="button" class="btn-3d btn-green hidden" id="btn-lesson-next">Següent Nivell ➡️</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-les]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('click');
        this.activeLessonIdx = parseInt(btn.dataset.les, 10);
        this.renderLessons();
      });
    });

    this.initLessonGame(lesson);
  }

  initLessonGame(lesson) {
    // Build a custom board state for the mini-game
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (const p of lesson.pieces) {
      board[p.r][p.c] = { type: p.type, color: p.color };
    }
    let stars = lesson.stars.map(s => [...s]);
    const obstacles = (lesson.obstacles || []).map(o => [...o]);
    const obsSet = new Set(obstacles.map(([r, c]) => `${r},${c}`));

    let selected = null;
    let legalMoves = [];
    let moveCount = 0;
    let completed = false;
    let lastMove = null;
    let hintArrow = null;

    const movesEl = document.getElementById('lesson-moves');
    const remEl = document.getElementById('lesson-remaining');
    const fbEl = document.getElementById('lesson-feedback');
    const nextBtn = document.getElementById('btn-lesson-next');

    const countBlack = () => {
      let n = 0;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c]?.color === 'b') n++;
      return n;
    };

    const updateRemaining = () => {
      if (lesson.captureAllBlack) {
        remEl.textContent = `${countBlack()} peces ♟️`;
      } else {
        remEl.textContent = `${stars.length} estrelles ⭐`;
      }
    };

    // Custom move generator that respects tree obstacles & mini-game rules
    const getMiniGameMoves = (r, c) => {
      const p = board[r][c];
      if (!p || p.color !== 'w') return [];
      const moves = [];
      const addIfValid = (nr, nc) => {
        if (!inBounds(nr, nc) || obsSet.has(`${nr},${nc}`)) return false;
        const target = board[nr][nc];
        if (!target) {
          moves.push({ from: [r, c], to: [nr, nc] });
          return true;
        }
        if (target.color === 'b') {
          moves.push({ from: [r, c], to: [nr, nc], capture: target });
        }
        return false;
      };

      if (p.type === 'p') {
        if (inBounds(r - 1, c) && !obsSet.has(`${r - 1},${c}`) && !board[r - 1][c]) {
          moves.push({ from: [r, c], to: [r - 1, c] });
          if (r === 6 && !obsSet.has(`${r - 2},${c}`) && !board[r - 2][c]) {
            moves.push({ from: [r, c], to: [r - 2, c] });
          }
        }
        for (const dc of [-1, 1]) {
          const nr = r - 1, nc = c + dc;
          if (inBounds(nr, nc) && board[nr][nc]?.color === 'b') {
            moves.push({ from: [r, c], to: [nr, nc], capture: board[nr][nc] });
          }
        }
      } else if (p.type === 'n') {
        for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
          addIfValid(r + dr, c + dc);
        }
      } else if (p.type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            addIfValid(r + dr, c + dc);
          }
        }
      } else {
        const dirs = [];
        if (p.type === 'r' || p.type === 'q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
        if (p.type === 'b' || p.type === 'q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
        for (const [dr, dc] of dirs) {
          let nr = r + dr, nc = c + dc;
          while (addIfValid(nr, nc)) {
            nr += dr;
            nc += dc;
          }
        }
      }
      return moves;
    };

    const ui = new InteractiveBoard(document.getElementById('lesson-board'), {
      theme: this.progress.theme,
      onSquareClick: (r, c) => {
        if (completed) return;
        const clickedMove = legalMoves.find(m => m.to[0] === r && m.to[1] === c);

        if (clickedMove) {
          const [fr, fc] = clickedMove.from;
          const mover = board[fr][fc];
          const captured = board[r][c];
          board[r][c] = mover;
          board[fr][fc] = null;

          // Pawn promotion in lesson!
          if (mover.type === 'p' && r === 0) {
            mover.type = 'q';
            sound.play('promote');
            fbEl.textContent = '👑 Uau!! El teu Peó s\'ha transformat en REINA!';
          }

          moveCount++;
          movesEl.textContent = moveCount;
          lastMove = { from: [fr, fc], to: [r, c] };
          hintArrow = null;

          // Check star pickup
          const starIdx = stars.findIndex(([sr, sc]) => sr === r && sc === c);
          if (starIdx !== -1) {
            stars.splice(starIdx, 1);
            sound.play('star');
            fbEl.textContent = '⭐ Genial! Has atrapat una estrella!';
          } else if (captured) {
            sound.play('capture');
            fbEl.textContent = '💥 Bona captura!';
          } else {
            sound.play('move');
          }

          selected = [r, c];
          legalMoves = getMiniGameMoves(r, c);
          updateRemaining();

          // Check victory
          const won = lesson.captureAllBlack ? countBlack() === 0 : stars.length === 0;
          if (won) {
            completed = true;
            selected = null;
            legalMoves = [];
            const earnedStars = moveCount <= lesson.parMoves + 1 ? 3 : (moveCount <= lesson.parMoves + 3 ? 2 : 1);
            const prev = this.progress.lessonsDone[lesson.id] || 0;
            this.progress.lessonsDone[lesson.id] = Math.max(prev, earnedStars);
            saveProgress(this.progress);
            this.updateTopBar();
            sound.play('win');
            confetti.burst(100);
            fbEl.innerHTML = `🎉 <strong>Nivell completat!</strong> Has guanyat ${'⭐'.repeat(earnedStars)}!`;
            sound.speak(`Molt bé! Has completat el nivell ${lesson.title}!`);
            if (this.activeLessonIdx < LESSONS.length - 1) {
              nextBtn.classList.remove('hidden');
            }
          }

          ui.render({ board, selected, legalMoves, lastMove, stars, obstacles, hintArrow, bounceSquare: [r, c] });
          return;
        }

        // Select white piece
        if (board[r][c] && board[r][c].color === 'w') {
          sound.play('pickup');
          selected = [r, c];
          legalMoves = getMiniGameMoves(r, c);
          ui.render({ board, selected, legalMoves, lastMove, stars, obstacles, hintArrow });
        } else if (selected) {
          sound.play('invalid');
          fbEl.textContent = '🤔 Ups! Aquesta peça no pot anar fins aquí. Mira els punts verds!';
        }
      },
    });

    // Auto-select single white piece for convenience
    if (lesson.pieces.filter(p => p.color === 'w').length === 1) {
      const wp = lesson.pieces.find(p => p.color === 'w');
      selected = [wp.r, wp.c];
      legalMoves = getMiniGameMoves(wp.r, wp.c);
    }

    updateRemaining();
    ui.render({ board, selected, legalMoves, lastMove, stars, obstacles, hintArrow });

    document.getElementById('btn-lesson-reset').addEventListener('click', () => {
      sound.play('click');
      this.renderLessons();
    });

    document.getElementById('btn-lesson-hint').addEventListener('click', () => {
      if (completed) return;
      sound.play('pop');
      // Find a legal move that grabs a star or black piece, or gets closer to one
      const targets = lesson.captureAllBlack
        ? (() => {
            const arr = [];
            for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c]?.color === 'b') arr.push([r, c]);
            return arr;
          })()
        : stars;

      let bestMove = null;
      let bestDist = Infinity;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (board[r][c]?.color === 'w') {
            for (const m of getMiniGameMoves(r, c)) {
              for (const [tr, tc] of targets) {
                const d = Math.abs(m.to[0] - tr) + Math.abs(m.to[1] - tc);
                if (d < bestDist) {
                  bestDist = d;
                  bestMove = m;
                }
              }
            }
          }
        }
      }
      if (bestMove) {
        selected = bestMove.from;
        legalMoves = getMiniGameMoves(bestMove.from[0], bestMove.from[1]);
        hintArrow = { from: bestMove.from, to: bestMove.to };
        ui.render({ board, selected, legalMoves, lastMove, stars, obstacles, hintArrow });
        fbEl.textContent = '💡 Prova de seguir la fletxa daurada!';
      }
    });

    nextBtn.addEventListener('click', () => {
      sound.play('pop');
      this.activeLessonIdx = Math.min(LESSONS.length - 1, this.activeLessonIdx + 1);
      this.renderLessons();
    });
  }

  // ==================== PUZZLES VIEW ====================
  renderPuzzles() {
    const puzzle = PUZZLES[this.activePuzzleIdx] || PUZZLES[0];

    this.root.innerHTML = `
      <div class="view-header">
        <h2>🧩 Reptes Màgics</h2>
        <p>Troba la jugada guanyadora en cada repte!</p>
      </div>

      <div class="level-pills">
        ${PUZZLES.map((p, i) => {
          const solved = this.progress.puzzlesDone.includes(p.id);
          return `
            <button type="button" class="level-pill ${i === this.activePuzzleIdx ? 'active' : ''}" data-puz="${i}" style="--lc:${p.color}">
              <span>${solved ? '✅' : '🧩'} ${p.title}</span>
              <span class="pill-stars">${p.difficulty}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="play-layout">
        <div class="board-column">
          <div id="puzzle-board"></div>
        </div>
        <div class="side-column">
          <div class="coach-card" style="--accent:${puzzle.color}">
            <div class="coach-top">
              <span class="coach-avatar">🧙‍♂️</span>
              <div>
                <span class="coach-badge">${puzzle.difficulty}</span>
                <h3>${puzzle.title}</h3>
              </div>
            </div>
            <p class="coach-goal">${puzzle.prompt}</p>
            <div class="coach-feedback" id="puzzle-feedback">✨ Mou les peces blanques!</div>
            <div class="coach-actions">
              <button type="button" class="btn-3d btn-orange" id="btn-puz-hint">💡 Pista</button>
              <button type="button" class="btn-3d btn-blue" id="btn-puz-reset">🔄 Reinicia</button>
              <button type="button" class="btn-3d btn-green hidden" id="btn-puz-next">Següent Repte ➡️</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-puz]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('click');
        this.activePuzzleIdx = parseInt(btn.dataset.puz, 10);
        this.renderPuzzles();
      });
    });

    const game = new ChessGame(puzzle.fen);
    let selected = null;
    let legalMoves = [];
    let hintArrow = null;
    let solved = false;
    let lastMove = null;

    const fbEl = document.getElementById('puzzle-feedback');
    const nextBtn = document.getElementById('btn-puz-next');

    const getCheckSq = () => (game.inCheck(game.turn) ? game.findKing(game.turn) : null);

    const ui = new InteractiveBoard(document.getElementById('puzzle-board'), {
      theme: this.progress.theme,
      onSquareClick: (r, c) => {
        if (solved) return;
        const chosen = legalMoves.find(m => m.to[0] === r && m.to[1] === c);
        if (chosen) {
          const isMatch = puzzle.anyLegalEscape
            ? true
            : (chosen.from[0] === puzzle.solution.from[0] &&
               chosen.from[1] === puzzle.solution.from[1] &&
               chosen.to[0] === puzzle.solution.to[0] &&
               chosen.to[1] === puzzle.solution.to[1]);

          if (isMatch) {
            game.makeMove(chosen);
            solved = true;
            selected = null;
            legalMoves = [];
            hintArrow = null;
            lastMove = { from: chosen.from, to: chosen.to };
            if (!this.progress.puzzlesDone.includes(puzzle.id)) {
              this.progress.puzzlesDone.push(puzzle.id);
              saveProgress(this.progress);
              this.updateTopBar();
            }
            sound.play('win');
            confetti.burst(100);
            fbEl.innerHTML = `🎉 <strong>${puzzle.successMsg}</strong>`;
            sound.speak(puzzle.successMsg);
            if (this.activePuzzleIdx < PUZZLES.length - 1) {
              nextBtn.classList.remove('hidden');
            }
            ui.render({ board: game.board, selected, legalMoves, lastMove, checkSquare: getCheckSq(), bounceSquare: [r, c] });
          } else {
            sound.play('invalid');
            fbEl.textContent = '🤔 Quasi! Aquest moviment és legal, però n\'hi ha un de millor! Torna-ho a provar o prem Pista 💡.';
            selected = null;
            legalMoves = [];
            ui.render({ board: game.board, selected, legalMoves, lastMove, checkSquare: getCheckSq(), hintArrow });
          }
          return;
        }

        const p = game.board[r][c];
        if (p && p.color === 'w') {
          sound.play('pickup');
          selected = [r, c];
          legalMoves = game.getLegalMovesFor(r, c, true);
          ui.render({ board: game.board, selected, legalMoves, lastMove, checkSquare: getCheckSq(), hintArrow });
        }
      },
    });

    ui.render({ board: game.board, checkSquare: getCheckSq() });

    document.getElementById('btn-puz-hint').addEventListener('click', () => {
      if (solved) return;
      sound.play('pop');
      hintArrow = puzzle.hint;
      selected = puzzle.hint.from;
      legalMoves = game.getLegalMovesFor(selected[0], selected[1], true);
      fbEl.textContent = '💡 Mira la fletxa daurada!';
      ui.render({ board: game.board, selected, legalMoves, lastMove, checkSquare: getCheckSq(), hintArrow });
    });

    document.getElementById('btn-puz-reset').addEventListener('click', () => {
      sound.play('click');
      this.renderPuzzles();
    });

    nextBtn.addEventListener('click', () => {
      sound.play('pop');
      this.activePuzzleIdx = Math.min(PUZZLES.length - 1, this.activePuzzleIdx + 1);
      this.renderPuzzles();
    });
  }

  // ==================== PLAY VS AI VIEW ====================
  renderPlay() {
    const bot = BOTS.find(b => b.id === this.activeBotId) || BOTS[0];

    this.root.innerHTML = `
      <div class="view-header">
        <h2>🤖 Juga una Partida!</h2>
        <p>Tria el teu rival i demostra tot el que has après!</p>
      </div>

      <div class="bot-selector">
        ${BOTS.map(b => `
          <button type="button" class="bot-card ${b.id === bot.id ? 'active' : ''}" data-bot="${b.id}" style="--bc:${b.color}">
            <span class="bot-emoji">${b.emoji}</span>
            <div>
              <strong>${b.name}</strong>
              <small>${b.level}</small>
            </div>
          </button>
        `).join('')}
      </div>

      <div class="play-layout">
        <div class="board-column">
          <div id="play-board"></div>
        </div>
        <div class="side-column">
          <div class="coach-card" style="--accent:${bot.color}">
            <div class="coach-top">
              <span class="coach-avatar">${bot.emoji}</span>
              <div>
                <span class="coach-badge">${bot.level}</span>
                <h3>${bot.name}</h3>
              </div>
            </div>
            <div class="turn-banner" id="play-turn">⚪ És el teu torn! (Blanques)</div>
            <div class="coach-feedback" id="play-bubble">💬 "${bot.desc}"</div>

            <div class="captured-box">
              <div><small>Peces que has capturat:</small><div id="cap-w" class="cap-list">—</div></div>
              <div><small>Capturades per ${bot.name}:</small><div id="cap-b" class="cap-list">—</div></div>
            </div>

            <div class="coach-actions">
              <button type="button" class="btn-3d btn-orange" id="btn-play-hint">💡 Pista</button>
              <button type="button" class="btn-3d btn-pink" id="btn-play-undo">↩️ Desfer</button>
              <button type="button" class="btn-3d btn-blue" id="btn-play-new">🔄 Nova Partida</button>
            </div>
          </div>
        </div>
      </div>

      <div class="promo-modal hidden" id="promo-modal">
        <div class="promo-dialog">
          <h3>👑 El teu Peó ha arribat al final!</h3>
          <p>En quina peça vols transformar-lo?</p>
          <div class="promo-choices">
            ${['q', 'r', 'b', 'n'].map(t => `
              <button type="button" class="promo-choice" data-promo="${t}">
                ${getPieceSVG(t, 'w')}
                <span>${PIECE_INFO[t].name}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-bot]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('click');
        this.activeBotId = btn.dataset.bot;
        this.renderPlay();
      });
    });

    const game = new ChessGame();
    let selected = null;
    let legalMoves = [];
    let lastMove = null;
    let hintArrow = null;
    let aiThinking = false;
    let pendingPromoMove = null;

    const turnEl = document.getElementById('play-turn');
    const bubbleEl = document.getElementById('play-bubble');
    const capWEl = document.getElementById('cap-w');
    const capBEl = document.getElementById('cap-b');
    const promoModal = document.getElementById('promo-modal');

    const updateCaptured = () => {
      capWEl.textContent = game.captured.w.length ? game.captured.w.map(t => PIECE_INFO[t].emoji).join(' ') : '—';
      capBEl.textContent = game.captured.b.length ? game.captured.b.map(t => PIECE_INFO[t].emoji).join(' ') : '—';
    };

    const getCheckSq = () => (game.inCheck(game.turn) ? game.findKing(game.turn) : null);

    const refreshBoard = (bounceSq = null) => {
      ui.render({
        board: game.board,
        selected,
        legalMoves,
        lastMove,
        checkSquare: getCheckSq(),
        hintArrow,
        bounceSquare: bounceSq,
      });
      updateCaptured();
    };

    const checkEnd = () => {
      const st = game.getGameStatus();
      if (st.over) {
        if (st.result === 'checkmate') {
          if (st.winner === 'w') {
            turnEl.textContent = '🏆 ESCAC I MAT! HAS GUANYAT!';
            turnEl.className = 'turn-banner win';
            bubbleEl.textContent = `🎉 "${bot.name}: Uau! Has jugat com un autèntic campió!"`;
            sound.play('win');
            confetti.burst(130);
            this.progress.wins++;
            saveProgress(this.progress);
            this.updateTopBar();
            sound.speak('Escac i mat! Has guanyat la partida! Felicitats!');
          } else {
            turnEl.textContent = `🏁 ${bot.name} ha fet Escac i Mat!`;
            turnEl.className = 'turn-banner lose';
            bubbleEl.textContent = `💛 "${bot.name}: Bona partida! Fem-ne una altra?"`;
            sound.play('check');
          }
        } else {
          turnEl.textContent = '🤝 Empat (Ofegat)!';
          bubbleEl.textContent = `😊 "${bot.name}: Hem empatat! Quina partida més igualada!"`;
        }
        return true;
      }
      if (st.inCheck) {
        sound.play('check');
        turnEl.textContent = game.turn === 'w' ? '⚠️ ESCAC! Protegeix el teu Rei!' : `⚡ Escac a ${bot.name}!`;
      } else {
        turnEl.textContent = game.turn === 'w' ? '⚪ És el teu torn! (Blanques)' : `${bot.emoji} ${bot.name} està pensant...`;
      }
      turnEl.className = 'turn-banner';
      return false;
    };

    const doAIMove = () => {
      if (game.turn !== 'b') return;
      aiThinking = true;
      setTimeout(() => {
        const aiMove = game.chooseAIMove(bot.id);
        aiThinking = false;
        if (!aiMove) {
          checkEnd();
          return;
        }
        game.makeMove(aiMove);
        lastMove = { from: aiMove.from, to: aiMove.to };
        sound.play(aiMove.capture ? 'capture' : 'move');
        const quote = bot.quotes[Math.floor(Math.random() * bot.quotes.length)];
        bubbleEl.textContent = `💬 "${quote}"`;
        refreshBoard(aiMove.to);
        checkEnd();
      }, 550);
    };

    const finishPlayerMove = (move, promoType = null) => {
      game.makeMove(move, promoType);
      selected = null;
      legalMoves = [];
      hintArrow = null;
      lastMove = { from: move.from, to: move.to };
      if (promoType) sound.play('promote');
      else sound.play(move.capture ? 'capture' : 'move');
      refreshBoard(move.to);
      if (!checkEnd()) {
        doAIMove();
      }
    };

    const ui = new InteractiveBoard(document.getElementById('play-board'), {
      theme: this.progress.theme,
      onSquareClick: (r, c) => {
        if (aiThinking || game.turn !== 'w' || game.getGameStatus().over) return;

        const chosen = legalMoves.find(m => m.to[0] === r && m.to[1] === c);
        if (chosen) {
          if (chosen.promotion) {
            pendingPromoMove = chosen;
            promoModal.classList.remove('hidden');
            return;
          }
          finishPlayerMove(chosen);
          return;
        }

        const p = game.board[r][c];
        if (p && p.color === 'w') {
          sound.play('pickup');
          selected = [r, c];
          legalMoves = game.getLegalMovesFor(r, c, true);
          refreshBoard();
        } else if (selected) {
          sound.play('invalid');
          selected = null;
          legalMoves = [];
          refreshBoard();
        }
      },
    });

    promoModal.querySelectorAll('[data-promo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.promo;
        promoModal.classList.add('hidden');
        if (pendingPromoMove) {
          const mv = pendingPromoMove;
          pendingPromoMove = null;
          finishPlayerMove(mv, type);
        }
      });
    });

    document.getElementById('btn-play-hint').addEventListener('click', () => {
      if (aiThinking || game.turn !== 'w' || game.getGameStatus().over) return;
      sound.play('pop');
      const best = game.chooseAIMove('guineu');
      if (best) {
        hintArrow = { from: best.from, to: best.to };
        selected = best.from;
        legalMoves = game.getLegalMovesFor(best.from[0], best.from[1], true);
        bubbleEl.textContent = '💡 Prova aquest moviment que marca la fletxa daurada!';
        refreshBoard();
      }
    });

    document.getElementById('btn-play-undo').addEventListener('click', () => {
      if (aiThinking) return;
      sound.play('click');
      // Undo both AI and player move if possible
      if (game.history.length >= 2) {
        game.undo();
        game.undo();
      } else if (game.history.length === 1) {
        game.undo();
      }
      selected = null;
      legalMoves = [];
      lastMove = null;
      hintArrow = null;
      refreshBoard();
      checkEnd();
    });

    document.getElementById('btn-play-new').addEventListener('click', () => {
      sound.play('click');
      this.renderPlay();
    });

    refreshBoard();
  }

  // ==================== TROPHIES VIEW ====================
  renderTrophies() {
    const stars = countTotalStars(this.progress);
    const unlockedCount = TROPHIES.filter(t => t.check(this.progress)).length;

    this.root.innerHTML = `
      <div class="view-header">
        <h2>🏆 Àlbum de Trofeus</h2>
        <p>Has aconseguit <strong>${stars} ⭐ estrelles</strong> i <strong>${unlockedCount} / ${TROPHIES.length} trofeus</strong>!</p>
      </div>

      <div class="trophy-grid">
        ${TROPHIES.map(t => {
          const unlocked = t.check(this.progress);
          return `
            <div class="trophy-card ${unlocked ? 'unlocked' : 'locked'}">
              <div class="trophy-icon">${unlocked ? t.icon : '🔒'}</div>
              <h3>${t.title}</h3>
              <p>${t.desc}</p>
              <span class="trophy-tag">${unlocked ? '✨ Desbloquejat!' : 'Encara bloquejat'}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new EscacsKidsApp();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
