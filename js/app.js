// Main Application Controller for "Regne dels Escacs" v3
// Features: Videos, School, Multi-move Puzzles, AI + 2-Player, Blunder Coach, Profile & Star Shop

import { ChessGame } from './chess-engine.js';
import { InteractiveBoard, BOARD_THEMES } from './board-ui.js';
import { PIECE_INFO, PIECE_STYLES, getPieceSVG, setPieceStyle } from './pieces-svg.js';
import { VIDEO_EPISODES } from './data-videos.js';
import { LESSONS } from './data-lessons.js';
import { lessonMoves, solveLesson } from './lesson-solver.js';
import { PUZZLES } from './data-puzzles.js';
import { PATHS, PATH_VOICE } from './data-paths.js';
import { AnimatedVideoPlayer } from './video-player.js';
import { sound, MELODIES } from './audio.js';
import { confetti } from './confetti.js';

const STORAGE_KEY = 'regne_escacs_kids_v1';
const AVATARS = ['🦁', '🦄', '🐼', '🦊', '🐸', '🐱', '🚀', '🦖'];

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
  {
    id: '2p',
    name: '2 Jugadors',
    emoji: '👨‍👩‍👧',
    level: 'Família i Amics',
    color: '#06D6A0',
    desc: 'Juga amb algú al teu costat al mateix iPhone, iPad o ordinador!',
    quotes: [],
  },
];

const SPEAK_BTN = `<button type="button" class="speak-btn" aria-label="Escolta què has de fer">🔊</button>`;

// Piece with its article and pronoun, for the error warning
const BLUNDER_TEXT = {
  n: 'el <strong>Cavall</strong>, te\'l',
  b: 'l\'<strong>Alfil</strong>, te\'l',
  r: 'la <strong>Torre</strong>, te la',
  q: 'la <strong>Reina</strong>, te la',
};

const TROPHIES = [
  { id: 't-first-vid', icon: '🎬', title: 'Estrella del Cinema', desc: 'Mira el teu primer vídeo animat', check: p => p.videosWatched.length >= 1 },
  { id: 't-all-vids', icon: '🍿', title: 'Savi dels Vídeos', desc: 'Mira tots els vídeos animats', check: p => p.videosWatched.length >= VIDEO_EPISODES.length },
  { id: 't-first-les', icon: '🎓', title: 'Aprenent Valent', desc: 'Completa la teva primera lliçó', check: p => Object.keys(p.lessonsDone).length >= 1 },
  { id: 't-all-les', icon: '🌟', title: 'Mestre de les Peces', desc: 'Completa totes les lliçons de l\'Escola', check: p => Object.keys(p.lessonsDone).length >= LESSONS.length },
  { id: 't-first-puz', icon: '🧩', title: 'Detectiu d\'Escacs', desc: 'Resol el teu primer repte màgic', check: p => p.puzzlesDone.length >= 1 },
  { id: 't-all-puz', icon: '🧠', title: 'Geni dels Reptes', desc: 'Resol tots els reptes màgics', check: p => p.puzzlesDone.length >= PUZZLES.length },
  { id: 't-first-win', icon: '🏆', title: 'Primer Triomf!', desc: 'Guanya una partida contra un amic', check: p => p.wins >= 1 },
  { id: 't-stars-20', icon: '👑', title: 'Corona d\'Or', desc: 'Aconsegueix 20 estrelles en total', check: p => countTotalStars(p) >= 20 },
];

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        videosWatched: p.videosWatched || [],
        lessonsDone: p.lessonsDone || {},
        puzzlesDone: p.puzzlesDone || [],
        wins: p.wins || 0,
        gamesFinished: p.gamesFinished || [], // mascots the child has finished a game with
        path: p.path || null, // guided path chosen on the home page
        games: p.games || {}, // unfinished games, by mascot
        theme: p.theme || 'prat',
        pieceStyle: p.pieceStyle || 'classic',
        melody: p.melody || 'aventura',
        showLabels: Boolean(p.showLabels),
        sfxOn: p.sfxOn !== false,
        voiceOn: p.voiceOn !== false,
        playerName: p.playerName || 'Campió',
        avatar: p.avatar || '🦁',
        unlocked: p.unlocked || ['classic', 'prat', 'castell', 'dolcos', 'espai', 'aventura'],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    videosWatched: [],
    lessonsDone: {},
    puzzlesDone: [],
    wins: 0,
    gamesFinished: [],
    path: null,
    games: {},
    theme: 'prat',
    pieceStyle: 'classic',
    melody: 'aventura',
    showLabels: false,
    sfxOn: true,
    voiceOn: true,
    playerName: 'Campió',
    avatar: '🦁',
    unlocked: ['classic', 'prat', 'castell', 'dolcos', 'espai', 'aventura'],
  };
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
    setPieceStyle(this.progress.pieceStyle);
    sound.setMelody(this.progress.melody);
    sound.sfxEnabled = this.progress.sfxOn;
    sound.voiceEnabled = this.progress.voiceOn;
    this.announcedKey = null; // level whose instructions were last read aloud
    this.guidedStep = null; // step of the path the child is doing now

    this.currentView = 'home';
    this.videoPlayer = null;
    this.activeBoardUI = null;
    this.activeVideoId = VIDEO_EPISODES[0].id;
    this.activeLessonIdx = 0;
    this.activePuzzleIdx = 0;
    this.activePuzzleTier = 'tots';
    this.activeBotId = 'pollet';
    this.activeTrophyTab = 'shop';

    this.root = document.getElementById('app-content');
    this.setupNav();
    this.setupBackButton();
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
    const labelsBtn = document.getElementById('btn-labels');

    if (labelsBtn) {
      labelsBtn.classList.toggle('active', this.progress.showLabels);
      labelsBtn.addEventListener('click', () => {
        sound.play('click');
        this.progress.showLabels = !this.progress.showLabels;
        saveProgress(this.progress);
        labelsBtn.classList.toggle('active', this.progress.showLabels);
        if (this.activeBoardUI) this.activeBoardUI.setShowLabels(this.progress.showLabels);
      });
    }

    musicBtn.addEventListener('click', () => {
      const on = sound.toggleMusic();
      musicBtn.classList.toggle('active', on);
      musicBtn.innerHTML = on ? '🎵 <span>Música ON</span>' : '🔇 <span>Música</span>';
    });

    const showSfx = (on) => {
      sfxBtn.classList.toggle('active', on);
      sfxBtn.innerHTML = on ? '🔊 <span>Sons</span>' : '🔈 <span>Silenci</span>';
    };
    showSfx(sound.sfxEnabled);
    sfxBtn.addEventListener('click', () => {
      this.progress.sfxOn = sound.toggleSfx();
      saveProgress(this.progress);
      showSfx(this.progress.sfxOn);
    });

    const showVoice = (on) => {
      voiceBtn.classList.toggle('active', on);
      voiceBtn.innerHTML = on ? '🗣️ <span>Veu</span>' : '🤐 <span>Sense veu</span>';
      document.body.classList.toggle('voice-off', !on); // hides the "listen" buttons
    };
    showVoice(sound.voiceEnabled);
    voiceBtn.addEventListener('click', () => {
      this.progress.voiceOn = sound.toggleVoice();
      saveProgress(this.progress);
      showVoice(this.progress.voiceOn);
    });
  }

  // Android's back button or gesture: from any section to the home page, and from there out of the app
  setupBackButton() {
    this.canGoBack = Boolean(window.history.state?.section); // still there after a reload
    window.addEventListener('popstate', () => {
      this.canGoBack = false;
      if (this.currentView !== 'home') this.navigate('home');
    });
  }

  updateTopBar() {
    const starEl = document.getElementById('total-stars');
    if (starEl) starEl.textContent = countTotalStars(this.progress);
    document.querySelectorAll('[data-nav]').forEach(tab => {
      if (tab.classList.contains('nav-tab') || tab.classList.contains('btab')) {
        tab.classList.toggle('active', tab.dataset.nav === this.currentView);
      }
    });
  }

  navigate(view, guidedStep = null) {
    if (this.videoPlayer) {
      this.videoPlayer.destroy();
      this.videoPlayer = null;
    }
    this.activeBoardUI = null;
    sound.stopSpeaking();
    this.announcedKey = null;
    this.currentView = view;
    if (view !== 'home' && !this.canGoBack) {
      window.history.pushState({ section: true }, '');
      this.canGoBack = true;
    }
    this.guidedStep = guidedStep;
    document.body.classList.toggle('guided', Boolean(guidedStep)); // hides the free-choice menus
    document.body.dataset.view = view; // lets the phone layout adapt to each section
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

  // Read the instructions aloud when a level opens (not when it is restarted) and
  // whenever the child taps the loudspeaker
  setupInstructions(key, text) {
    this.root.querySelector('.speak-btn').addEventListener('click', () => sound.speak(text));
    if (this.announcedKey === key) return;
    this.announcedKey = key;
    if (sound.voiceEnabled) sound.speak(text);
  }

  // ==================== GUIDED PATHS ====================
  get pathSteps() {
    const path = PATHS[this.progress.path];
    return path ? path.stages.flatMap(st => st.steps) : [];
  }

  isStepDone(step) {
    const id = step.slice(2);
    switch (step[0]) {
      case 'v': return this.progress.videosWatched.includes(id);
      case 'l': return Boolean(this.progress.lessonsDone[id]);
      case 'p': return this.progress.puzzlesDone.includes(id);
      default: return this.progress.gamesFinished.includes(id);
    }
  }

  describeStep(step) {
    const id = step.slice(2);
    switch (step[0]) {
      case 'v': return '🎬 Mira el vídeo';
      case 'l': return '🎓 Practica';
      case 'p': return '🧩 Resol el repte';
      default: return `${BOTS.find(b => b.id === id).emoji} Juga la partida`;
    }
  }

  // First step still to do, looking onwards from the given one and then from the start
  nextStep(after = null) {
    const steps = this.pathSteps;
    const from = steps.indexOf(after) + 1;
    return [...steps.slice(from), ...steps.slice(0, from)].find(st => !this.isStepDone(st)) || null;
  }

  startStep(step) {
    const id = step.slice(2);
    switch (step[0]) {
      case 'v':
        this.activeVideoId = id;
        this.navigate('videos', step);
        break;
      case 'l':
        this.activeLessonIdx = LESSONS.findIndex(l => l.id === id);
        this.navigate('lessons', step);
        break;
      case 'p':
        this.activePuzzleTier = 'tots';
        this.activePuzzleIdx = PUZZLES.findIndex(z => z.id === id);
        this.navigate('puzzles', step);
        break;
      default:
        this.activeBotId = id;
        this.navigate('play', step);
    }
  }

  // Strip above the activity: where the child is, and the way back to the path
  showPathStrip() {
    if (!this.guidedStep) return;
    const { stages } = PATHS[this.progress.path];
    const n = stages.findIndex(st => st.steps.includes(this.guidedStep));
    const strip = document.createElement('div');
    strip.className = 'path-strip';
    strip.innerHTML = `
      <button type="button" class="chip-btn">🗺️ El camí</button>
      <strong>${stages[n].title}</strong>
      <span class="path-dots" role="img" aria-label="Pas ${stages[n].steps.indexOf(this.guidedStep) + 1} de ${stages[n].steps.length}">
        ${stages[n].steps.map(st => `<i class="${this.isStepDone(st) ? 'done' : ''} ${st === this.guidedStep ? 'now' : ''}"></i>`).join('')}
      </span>
    `;
    strip.querySelector('button').addEventListener('click', () => {
      sound.play('pop');
      this.navigate('home');
    });
    this.root.prepend(strip);
  }

  // Once the step is done, a green button leads to the next one. Returns false outside the path.
  offerNextStep(container) {
    if (!this.guidedStep) return false;
    this.root.querySelector('.path-dots .now')?.classList.add('done');
    if (container.querySelector('.btn-next-step')) return true;
    const next = this.nextStep(this.guidedStep);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-3d btn-green btn-next-step';
    btn.textContent = next ? 'Següent pas ➡️' : '🏆 Final del camí!';
    btn.addEventListener('click', () => {
      sound.play('pop');
      if (next) {
        this.startStep(next);
      } else {
        this.navigate('home');
        sound.play('win');
        confetti.burst(130);
        sound.speak(PATH_VOICE.done);
      }
    });
    container.append(btn);
    btn.scrollIntoView({ block: 'nearest' }); // small screens
    return true;
  }

  pathCardHtml() {
    const path = PATHS[this.progress.path];
    if (!path) {
      return `
        <section class="path-card">
          <div class="path-head">
            <span class="path-mascot" aria-hidden="true">🐉</span>
            <h1>Per on comencem?</h1>
            ${SPEAK_BTN}
          </div>
          <div class="path-choices">
            ${Object.entries(PATHS).map(([id, p]) => `
              <button type="button" class="path-choice" data-path="${id}">
                <span class="path-choice-icon">${p.emoji}</span>
                <span><strong>${p.title}</strong><small>${p.desc}</small></span>
              </button>
            `).join('')}
          </div>
        </section>
      `;
    }

    const next = this.nextStep();
    const current = path.stages.findIndex(st => st.steps.includes(next));
    const otherId = Object.keys(PATHS).find(id => id !== this.progress.path);
    return `
      <section class="path-card">
        <div class="path-head">
          <span class="path-mascot" aria-hidden="true">${path.emoji}</span>
          <div>
            <h1>${next ? 'El teu camí' : 'Has acabat el camí!'}</h1>
            <small>${next ? `Etapa ${current + 1} de ${path.stages.length} · ${path.stages[current].title}` : 'Ja pots jugar amb qui vulguis!'}</small>
          </div>
          ${SPEAK_BTN}
        </div>
        ${next
          ? `<button type="button" class="btn-3d btn-green path-go" id="btn-path-go">▶️ <span>${this.describeStep(next)}</span></button>`
          : `<button type="button" class="btn-3d btn-green path-go" data-path="${otherId}">${PATHS[otherId].emoji} <span>Ves a l'altre camí</span></button>`}
        <ol class="path-stages">
          ${path.stages.map((st, i) => {
            const done = st.steps.every(x => this.isStepDone(x));
            const state = done ? 'done' : (i === current ? 'now' : 'later');
            const label = { done: 'fet', now: 'ara toca aquesta', later: 'encara no' }[state];
            return `
              <li class="path-stage ${state}">
                <button type="button" data-stage="${i}" ${state === 'later' ? 'disabled' : ''} aria-label="${i + 1}. ${st.title}: ${label}">
                  ${st.piece ? getPieceSVG(st.piece, 'w') : `<span>${st.icon}</span>`}
                </button>
                <small>${st.title}</small>
              </li>
            `;
          }).join('')}
        </ol>
        ${next ? `<button type="button" class="path-switch" data-path="${otherId}">Canvia de camí: ${PATHS[otherId].emoji} ${PATHS[otherId].title}</button>` : ''}
      </section>
    `;
  }

  setupPathCard() {
    const card = this.root.querySelector('.path-card');
    const phrase = !this.progress.path ? PATH_VOICE.choose : (this.nextStep() ? PATH_VOICE.follow : PATH_VOICE.done);
    card.querySelector('.speak-btn').addEventListener('click', () => sound.speak(phrase));
    card.querySelectorAll('[data-path]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('unlock');
        this.progress.path = btn.dataset.path;
        saveProgress(this.progress);
        this.navigate('home');
        if (this.nextStep()) sound.speak(PATH_VOICE.follow);
      });
    });
    card.querySelector('#btn-path-go')?.addEventListener('click', () => {
      sound.play('pop');
      this.startStep(this.nextStep());
    });
    card.querySelectorAll('[data-stage]').forEach(btn => {
      btn.addEventListener('click', () => {
        const { steps } = PATHS[this.progress.path].stages[btn.dataset.stage];
        sound.play('pop');
        this.startStep(steps.find(st => !this.isStepDone(st)) || steps[0]); // a finished stage can be repeated
      });
    });
  }

  // On phones the level list is a single sideways-scrolling row: keep the current one in sight
  centerActivePill() {
    const row = this.root.querySelector('.level-pills');
    const pill = row?.querySelector('.level-pill.active');
    if (!pill) return;
    row.scrollLeft += pill.getBoundingClientRect().left - row.getBoundingClientRect().left
      - (row.clientWidth - pill.offsetWidth) / 2;
  }

  // ==================== HOME VIEW ====================
  renderHome() {
    const stars = countTotalStars(this.progress);
    const unlockedTrophies = TROPHIES.filter(t => t.check(this.progress)).length;

    this.root.innerHTML = `
      <section class="profile-bar">
        <div class="profile-left">
          <button type="button" class="profile-avatar-btn" id="btn-edit-profile" title="Canvia el teu avatar i nom">
            ${this.progress.avatar}
          </button>
          <div>
            <div class="profile-greeting">Hola, <strong>${this.escapeHtml(this.progress.playerName)}</strong>! 👋</div>
            <small>Estil: ${PIECE_STYLES[this.progress.pieceStyle]?.emoji || '👑'} ${PIECE_STYLES[this.progress.pieceStyle]?.name || 'Clàssic'} · ${stars} ⭐ · ${unlockedTrophies}/${TROPHIES.length} 🏆</small>
          </div>
        </div>
        <div class="profile-right">
          <button type="button" class="chip-btn" id="btn-open-profile">✏️ Perfil</button>
          <button type="button" class="chip-btn chip-gold" data-go="trophies">🛍️ Botiga</button>
        </div>
      </section>

      ${this.pathCardHtml()}

      <h2 class="free-title">O tria tu mateix</h2>
      <section class="mode-grid">
        <button type="button" class="mode-card card-pink" data-go="videos">
          <div class="mode-icon">🎬</div>
          <h3>Vídeos Animats</h3>
          <p>9 episodis amb animacions i veu en català (incloent l'Enroc i la Forquilla!).</p>
          <span class="mode-progress">${this.progress.videosWatched.length} / ${VIDEO_EPISODES.length} vistos</span>
        </button>

        <button type="button" class="mode-card card-green" data-go="lessons">
          <div class="mode-icon">🎓</div>
          <h3>Escola de Peces</h3>
          <p>11 nivells recollint estrelles ⭐, fent salts de Cavall i coronant Peons!</p>
          <span class="mode-progress">${Object.keys(this.progress.lessonsDone).length} / ${LESSONS.length} nivells</span>
        </button>

        <button type="button" class="mode-card card-orange" data-go="puzzles">
          <div class="mode-icon">🧩</div>
          <h3>Reptes Màgics</h3>
          <p>12 reptes: captures, forquilles, Escac i Mat en 1 i en 2 jugades!</p>
          <span class="mode-progress">${this.progress.puzzlesDone.length} / ${PUZZLES.length} resolts</span>
        </button>

        <button type="button" class="mode-card card-blue" data-go="play">
          <div class="mode-icon">🤖</div>
          <h3>Juga (IA o 2P)</h3>
          <p>Contra 3 mascotes amb Assistent d'Errors o a 2 jugadors al mateix mòbil!</p>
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
              <strong>${info.name} (${info.letter})</strong>
              <span>${info.short}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <p class="credits">Veu: Elia, de Matxa (projecte Aina, BSC)</p>

      <div class="promo-modal hidden" id="profile-modal">
        <div class="promo-dialog">
          <h3>✨ El teu Perfil d'Escacs</h3>
          <p>Escriu el teu nom i tria la teva mascota preferida!</p>
          <input type="text" id="profile-name-input" class="profile-input" maxlength="18" value="${this.escapeHtml(this.progress.playerName)}" placeholder="El teu nom..." />
          <div class="avatar-grid">
            ${AVATARS.map(av => `
              <button type="button" class="avatar-pick ${this.progress.avatar === av ? 'active' : ''}" data-av="${av}">${av}</button>
            `).join('')}
          </div>
          <div class="coach-actions" style="justify-content:center; margin-top:16px;">
            <button type="button" class="btn-3d btn-green" id="btn-save-profile">✅ Guardar</button>
            <button type="button" class="btn-3d btn-pink" id="btn-close-profile">Tancar</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-go]').forEach(el => {
      el.addEventListener('click', () => {
        sound.play('pop');
        this.navigate(el.dataset.go);
      });
    });

    this.setupPathCard();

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

    const modal = document.getElementById('profile-modal');
    let chosenAvatar = this.progress.avatar;
    const openProfile = () => { sound.play('click'); modal.classList.remove('hidden'); };
    document.getElementById('btn-edit-profile').addEventListener('click', openProfile);
    document.getElementById('btn-open-profile').addEventListener('click', openProfile);
    document.getElementById('btn-close-profile').addEventListener('click', () => modal.classList.add('hidden'));

    modal.querySelectorAll('[data-av]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('pop');
        chosenAvatar = btn.dataset.av;
        modal.querySelectorAll('[data-av]').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    document.getElementById('btn-save-profile').addEventListener('click', () => {
      const val = document.getElementById('profile-name-input').value.trim();
      this.progress.playerName = val || 'Campió';
      this.progress.avatar = chosenAvatar;
      saveProgress(this.progress);
      sound.play('unlock');
      modal.classList.add('hidden');
      this.renderHome();
    });
  }

  escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  // ==================== VIDEOS VIEW ====================
  renderVideos() {
    this.root.innerHTML = `
      <div class="view-header">
        <h2>🎬 Cinema dels Escacs</h2>
        <p>9 episodis animats per dominar tots els secrets del tauler!</p>
      </div>
      <div class="videos-layout">
        <div class="video-player-col" id="video-player-mount"></div>
        <div class="video-list-col">
          <h3>Episodis (${this.progress.videosWatched.length}/${VIDEO_EPISODES.length})</h3>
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

    this.showPathStrip();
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
        this.offerNextStep(mount.querySelector('.video-controls'));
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
        <p>11 minijocs guiats per recollir estrelles ⭐ i dominar cada peça!</p>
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
            <div class="coach-goal"><span>${lesson.goal}</span>${SPEAK_BTN}</div>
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

    this.showPathStrip();
    this.centerActivePill();
    this.setupInstructions(lesson.id, `${lesson.goal} ${lesson.tip}`);
    this.initLessonGame(lesson);
  }

  initLessonGame(lesson) {
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (const p of lesson.pieces) {
      board[p.r][p.c] = { type: p.type, color: p.color };
    }
    let stars = lesson.stars.map(s => [...s]);
    // Els obstacles són peces blanques que no es mouen: peons, o cavalls si el nen ja juga amb un peó
    const blockerType = lesson.pieces.some(p => p.color === 'w' && p.type === 'p') ? 'n' : 'p';
    const obstacles = (lesson.obstacles || []).map(([r, c]) => [r, c, blockerType]);
    const obsSet = new Set(obstacles.map(([r, c]) => `${r},${c}`));

    let selected = null;
    let legalMoves = [];
    let moveCount = 0;
    let completed = false;
    let goingBack = false;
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
      remEl.textContent = lesson.captureAllBlack ? `${countBlack()} peces ♟️` : `${stars.length} estrelles ⭐`;
    };

    const getMiniGameMoves = (r, c) => lessonMoves(board, obsSet, r, c);
    const solve = () => solveLesson(board, stars, obsSet, lesson.captureAllBlack);

    // The child went into a dead end (a pawn cannot go back): show it, then undo that move
    const leaveDeadEnd = (undoMove) => {
      sound.play('invalid');
      fbEl.textContent = '🚧 Per aquí el camí està tallat! Tornem enrere i segueix la fletxa daurada.';
      goingBack = true;
      setTimeout(() => {
        if (this.activeBoardUI !== ui) return; // the child has left this level
        undoMove();
        goingBack = false;
        showHint();
      }, 1800);
    };

    const showHint = () => {
      const next = solve()?.[0];
      if (!next) return false;
      selected = next.from;
      legalMoves = getMiniGameMoves(...next.from);
      hintArrow = { from: next.from, to: next.to };
      ui.render({ board, selected, legalMoves, lastMove, stars, obstacles, hintArrow });
      return true;
    };

    const ui = new InteractiveBoard(document.getElementById('lesson-board'), {
      theme: this.progress.theme,
      showLabels: this.progress.showLabels,
      onSquareClick: (r, c) => {
        if (completed || goingBack) return;
        const clickedMove = legalMoves.find(m => m.to[0] === r && m.to[1] === c);

        if (clickedMove) {
          const [fr, fc] = clickedMove.from;
          const mover = board[fr][fc];
          const captured = board[r][c];
          const before = { type: mover.type, stars: [...stars], lastMove };
          board[r][c] = mover;
          board[fr][fc] = null;

          if (mover.type === 'p' && r === 0) {
            mover.type = 'q';
            sound.play('promote');
            fbEl.textContent = '👑 Uau!! El teu Peó s\'ha transformat en REINA!';
          }

          moveCount++;
          movesEl.textContent = moveCount;
          lastMove = { from: [fr, fc], to: [r, c] };
          hintArrow = null;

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
            sound.speak('Molt bé! Has completat el nivell!');
            if (!this.offerNextStep(nextBtn.parentElement) && this.activeLessonIdx < LESSONS.length - 1) nextBtn.classList.remove('hidden');
          }

          ui.render({
            board, selected, legalMoves, lastMove, stars, obstacles, hintArrow,
            animateMove: { from: [fr, fc], to: [r, c], piece: { ...mover }, capture: Boolean(captured || starIdx !== -1) },
          });

          if (!won && !solve()) {
            leaveDeadEnd(() => {
              mover.type = before.type;
              board[fr][fc] = mover;
              board[r][c] = captured;
              stars = before.stars;
              lastMove = before.lastMove;
              updateRemaining();
            });
          }
          return;
        }

        if (board[r][c] && board[r][c].color === 'w') {
          sound.play('pickup');
          selected = [r, c];
          legalMoves = getMiniGameMoves(r, c);
          ui.render({ board, selected, legalMoves, lastMove, stars, obstacles, hintArrow });
        } else if (obsSet.has(`${r},${c}`)) {
          sound.play('invalid');
          fbEl.textContent = '✋ Aquesta peça és teva i en aquest nivell no es mou. Només el Cavall la pot saltar!';
        } else if (selected) {
          sound.play('invalid');
          fbEl.textContent = '🤔 Ups! Aquesta peça no pot anar fins aquí. Mira els punts verds!';
        }
      },
    });
    this.activeBoardUI = ui;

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
      if (completed || goingBack) return;
      sound.play('pop');
      if (showHint()) fbEl.textContent = '💡 Prova de seguir la fletxa daurada!';
    });

    nextBtn.addEventListener('click', () => {
      sound.play('pop');
      this.activeLessonIdx = Math.min(LESSONS.length - 1, this.activeLessonIdx + 1);
      this.renderLessons();
      window.scrollTo(0, 0);
    });
  }

  // ==================== PUZZLES VIEW (SUPPORTS MULTI-MOVE MATE IN 2!) ====================
  renderPuzzles() {
    const filtered = this.activePuzzleTier === 'tots'
      ? PUZZLES
      : PUZZLES.filter(p => p.tier === this.activePuzzleTier);

    const puzzle = PUZZLES[this.activePuzzleIdx] || PUZZLES[0];

    this.root.innerHTML = `
      <div class="view-header">
        <h2>🧩 Reptes Màgics</h2>
        <p>12 reptes per entrenar la ment: Fàcil, Mitjà i Escac i Mat en 2!</p>
      </div>

      <div class="tier-filter">
        ${[
          { id: 'tots', label: '✨ Tots (12)' },
          { id: 'facil', label: '🌟 Fàcil' },
          { id: 'mitja', label: '🌟🌟 Mitjà' },
          { id: 'campio', label: '🌟🌟🌟 Campió' },
        ].map(t => `
          <button type="button" class="tier-btn ${this.activePuzzleTier === t.id ? 'active' : ''}" data-tier="${t.id}">${t.label}</button>
        `).join('')}
      </div>

      <div class="level-pills">
        ${filtered.map(p => {
          const globalIdx = PUZZLES.indexOf(p);
          const solved = this.progress.puzzlesDone.includes(p.id);
          return `
            <button type="button" class="level-pill ${globalIdx === this.activePuzzleIdx ? 'active' : ''}" data-puz="${globalIdx}" style="--lc:${p.color}">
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
            <div class="coach-goal"><span>${puzzle.prompt}</span>${SPEAK_BTN}</div>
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

    this.root.querySelectorAll('[data-tier]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('click');
        this.activePuzzleTier = btn.dataset.tier;
        const list = this.activePuzzleTier === 'tots' ? PUZZLES : PUZZLES.filter(p => p.tier === this.activePuzzleTier);
        if (list.length && !list.includes(PUZZLES[this.activePuzzleIdx])) {
          this.activePuzzleIdx = PUZZLES.indexOf(list[0]);
        }
        this.renderPuzzles();
      });
    });

    this.root.querySelectorAll('[data-puz]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('click');
        this.activePuzzleIdx = parseInt(btn.dataset.puz, 10);
        this.renderPuzzles();
      });
    });

    this.showPathStrip();
    this.centerActivePill();
    this.setupInstructions(puzzle.id, puzzle.prompt);

    const game = new ChessGame(puzzle.fen);
    const steps = puzzle.steps || (puzzle.solution ? [puzzle.solution] : []);
    let stepIdx = 0;
    let selected = null;
    let legalMoves = [];
    let hintArrow = null;
    let solved = false;
    let waitingReply = false;
    let lastMove = null;

    const fbEl = document.getElementById('puzzle-feedback');
    const nextBtn = document.getElementById('btn-puz-next');
    const getCheckSq = () => (game.inCheck(game.turn) ? game.findKing(game.turn) : null);

    const ui = new InteractiveBoard(document.getElementById('puzzle-board'), {
      theme: this.progress.theme,
      showLabels: this.progress.showLabels,
      onSquareClick: (r, c) => {
        if (solved || waitingReply) return;
        const chosen = legalMoves.find(m => m.to[0] === r && m.to[1] === c);
        if (chosen) {
          const expected = steps[stepIdx];
          // Any checkmate solves the puzzle, even if it is not the one we had in mind
          game.makeMove(chosen);
          const isMate = game.getGameStatus().result === 'checkmate';
          game.undo();
          const isMatch = puzzle.anyLegalEscape || isMate
            ? true
            : (expected &&
               chosen.from[0] === expected.from[0] &&
               chosen.from[1] === expected.from[1] &&
               chosen.to[0] === expected.to[0] &&
               chosen.to[1] === expected.to[1]);

          if (isMatch) {
            const mover = { ...game.board[chosen.from[0]][chosen.from[1]] };
            game.makeMove(chosen);
            if (chosen.promotion) mover.type = 'q';
            selected = null;
            legalMoves = [];
            hintArrow = null;
            lastMove = { from: chosen.from, to: chosen.to };

            const hasMoreSteps = !isMate && expected && expected.reply && stepIdx < steps.length - 1;
            if (hasMoreSteps) {
              sound.play('star');
              fbEl.textContent = '⭐ Molt bé! Primera jugada perfecta! Ara troba el remat!';
              ui.render({
                board: game.board, selected, legalMoves, lastMove, checkSquare: getCheckSq(),
                animateMove: { from: chosen.from, to: chosen.to, piece: mover, capture: Boolean(chosen.capture) },
              });
              waitingReply = true;
              setTimeout(() => {
                const rep = expected.reply;
                const repMoves = game.getLegalMovesFor(rep.from[0], rep.from[1], true);
                const repMove = repMoves.find(m => m.to[0] === rep.to[0] && m.to[1] === rep.to[1]);
                if (repMove) {
                  const repPiece = { ...game.board[repMove.from[0]][repMove.from[1]] };
                  game.makeMove(repMove);
                  lastMove = { from: repMove.from, to: repMove.to };
                  sound.play(repMove.capture ? 'capture' : 'move');
                  ui.render({
                    board: game.board, lastMove, checkSquare: getCheckSq(),
                    animateMove: { from: repMove.from, to: repMove.to, piece: repPiece, capture: Boolean(repMove.capture) },
                  });
                }
                stepIdx++;
                waitingReply = false;
              }, 600);
            } else {
              solved = true;
              if (!this.progress.puzzlesDone.includes(puzzle.id)) {
                this.progress.puzzlesDone.push(puzzle.id);
                saveProgress(this.progress);
                this.updateTopBar();
              }
              sound.play('win');
              confetti.burst(100);
              fbEl.innerHTML = `🎉 <strong>${puzzle.successMsg}</strong>`;
              sound.speak(puzzle.successMsg);
              if (!this.offerNextStep(nextBtn.parentElement) && this.activePuzzleIdx < PUZZLES.length - 1) nextBtn.classList.remove('hidden');
              ui.render({
                board: game.board, selected, legalMoves, lastMove, checkSquare: getCheckSq(),
                animateMove: { from: chosen.from, to: chosen.to, piece: mover, capture: Boolean(chosen.capture) },
              });
            }
          } else {
            sound.play('invalid');
            fbEl.textContent = '🤔 Quasi! Aquest moviment és legal, però n\'hi ha un de millor! Prova-ho de nou o prem Pista 💡.';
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
    this.activeBoardUI = ui;

    ui.render({ board: game.board, checkSquare: getCheckSq() });

    document.getElementById('btn-puz-hint').addEventListener('click', () => {
      if (solved || waitingReply) return;
      sound.play('pop');
      const curStep = steps[stepIdx] || puzzle.hint;
      hintArrow = { from: curStep.from, to: curStep.to };
      selected = curStep.from;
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
      window.scrollTo(0, 0);
    });
  }

  // ==================== PLAY VIEW (3 AI BOTS + 2-PLAYER + BLUNDER COACH!) ====================
  renderPlay() {
    const bot = BOTS.find(b => b.id === this.activeBotId) || BOTS[0];
    const is2P = bot.id === '2p';

    this.root.innerHTML = `
      <div class="view-header">
        <h2>🤖 Juga una Partida!</h2>
        <p>Tria una mascota o juga a <strong>2 Jugadors</strong> amb la família al mateix dispositiu!</p>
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
              <span class="coach-avatar" id="play-mascot">${bot.emoji}</span>
              <div>
                <span class="coach-badge">${bot.level}</span>
                <h3>${bot.name}</h3>
              </div>
            </div>
            <div class="turn-banner" id="play-turn">⚪ Torn de les Blanques!</div>

            <div class="blunder-alert hidden" id="blunder-alert">
              <div id="blunder-text"></div>
              <div class="blunder-btns">
                <button type="button" class="btn-3d btn-orange" id="btn-blunder-undo">↩️ Desfer jugada</button>
                <button type="button" class="btn-3d btn-blue" id="btn-blunder-keep">▶️ Seguir igualment</button>
              </div>
            </div>

            <div class="coach-feedback" id="play-bubble">💬 "${bot.desc}"</div>

            <div class="captured-box">
              <div><small>Capturades per Blanques:</small><div id="cap-w" class="cap-list">—</div></div>
              <div><small>Capturades per Negres:</small><div id="cap-b" class="cap-list">—</div></div>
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
          <h3>👑 El Peó ha arribat al final!</h3>
          <p>En quina peça vols transformar-lo?</p>
          <div class="promo-choices" id="promo-choices"></div>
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

    this.showPathStrip();
    let game = new ChessGame();
    let selected = null;
    let legalMoves = [];
    let lastMove = null;
    let hintArrow = null;
    let aiThinking = false;
    let waitingBlunderChoice = false;
    let pendingPromoMove = null;
    let winCounted = false; // undoing a checkmate and repeating it must not count twice

    // An unfinished game is kept move by move, so the child finds it again after visiting
    // another section or closing the app
    const saveGame = () => {
      if (game.history.length === 0 || game.getGameStatus().over) delete this.progress.games[bot.id];
      else this.progress.games[bot.id] = { moves: game.history.map(h => h.saved), winCounted };
      saveProgress(this.progress);
    };

    const playMove = (move, promoType = null) => {
      game.makeMove(move, promoType);
      game.history.at(-1).saved = [...move.from, ...move.to, promoType];
      saveGame();
    };

    const restoreGame = () => {
      const stored = this.progress.games[bot.id];
      if (!stored) return false;
      for (const [fr, fc, tr, tc, promoType] of stored.moves) {
        const move = game.getLegalMovesFor(fr, fc, true).find(m => m.to[0] === tr && m.to[1] === tc);
        if (!move) { // damaged data: start again
          game = new ChessGame();
          lastMove = null;
          delete this.progress.games[bot.id];
          return false;
        }
        game.makeMove(move, promoType);
        game.history.at(-1).saved = [fr, fc, tr, tc, promoType];
        lastMove = { from: move.from, to: move.to };
      }
      winCounted = stored.winCounted;
      return true;
    };

    const turnEl = document.getElementById('play-turn');
    const bubbleEl = document.getElementById('play-bubble');
    const mascotEl = document.getElementById('play-mascot');
    const blunderAlert = document.getElementById('blunder-alert');
    const blunderText = document.getElementById('blunder-text');
    const capWEl = document.getElementById('cap-w');
    const capBEl = document.getElementById('cap-b');
    const promoModal = document.getElementById('promo-modal');
    const promoChoices = document.getElementById('promo-choices');

    const bounceMascot = () => {
      mascotEl.classList.remove('piece-bounce');
      void mascotEl.offsetWidth;
      mascotEl.classList.add('piece-bounce');
    };

    const updateCaptured = () => {
      capWEl.textContent = game.captured.w.length ? game.captured.w.map(t => PIECE_INFO[t].emoji).join(' ') : '—';
      capBEl.textContent = game.captured.b.length ? game.captured.b.map(t => PIECE_INFO[t].emoji).join(' ') : '—';
    };

    const getCheckSq = () => (game.inCheck(game.turn) ? game.findKing(game.turn) : null);

    const refreshBoard = (animateMove = null) => {
      ui.render({
        board: game.board,
        selected,
        legalMoves,
        lastMove,
        checkSquare: getCheckSq(),
        hintArrow,
        animateMove,
      });
      updateCaptured();
    };

    const checkEnd = () => {
      const st = game.getGameStatus();
      if (st.over) {
        if (!is2P) {
          if (!this.progress.gamesFinished.includes(bot.id)) {
            this.progress.gamesFinished.push(bot.id);
            saveProgress(this.progress);
          }
          this.offerNextStep(document.getElementById('btn-play-new').parentElement);
        }
        if (st.result === 'checkmate') {
          if (st.winner === 'w') {
            turnEl.textContent = is2P ? '🏆 ESCAC I MAT! GUANYEN LES BLANQUES!' : '🏆 ESCAC I MAT! HAS GUANYAT!';
            turnEl.className = 'turn-banner win';
            bubbleEl.textContent = is2P
              ? '🎉 Quina gran partida en equip!'
              : `🎉 "${bot.name}: Uau! Has jugat com un autèntic campió!"`;
            sound.play('win');
            confetti.burst(130);
            if (!is2P && !winCounted) {
              winCounted = true;
              this.progress.wins++;
              saveProgress(this.progress);
              this.updateTopBar();
            }
            sound.speak('Escac i mat! Felicitats!');
          } else {
            turnEl.textContent = is2P ? '🏆 ESCAC I MAT! GUANYEN LES NEGRES!' : `🏁 ${bot.name} ha fet Escac i Mat!`;
            turnEl.className = is2P ? 'turn-banner win' : 'turn-banner lose';
            bubbleEl.textContent = is2P
              ? '🎉 Felicitats a les peces Negres!'
              : `💛 "${bot.name}: Bona partida! Fem-ne una altra?"`;
            sound.play(is2P ? 'win' : 'check');
            if (is2P) confetti.burst(130);
          }
        } else {
          turnEl.textContent = st.result === 'stalemate' ? '🤝 Empat (Ofegat)!' : '🤝 Empat! La partida s\'ha acabat.';
          bubbleEl.textContent = '😊 Hem empatat! Quina partida més igualada!';
        }
        return true;
      }
      if (st.inCheck) {
        sound.play('check');
        bounceMascot();
        turnEl.textContent = game.turn === 'w' ? '⚠️ ESCAC a les Blanques!' : '⚡ ESCAC a les Negres!';
      } else if (is2P) {
        turnEl.textContent = game.turn === 'w' ? '⚪ Torn de les Blanques!' : '⚫ Torn de les Negres!';
      } else {
        turnEl.textContent = game.turn === 'w' ? '⚪ És el teu torn! (Blanques)' : `${bot.emoji} ${bot.name} està pensant...`;
      }
      turnEl.className = 'turn-banner';
      return false;
    };

    const doAIMove = () => {
      if (is2P || game.turn !== 'b') return;
      aiThinking = true;
      setTimeout(() => {
        if (this.activeBoardUI !== ui) return; // the child has left; the mascot will move when they are back
        const aiMove = game.chooseAIMove(bot.id);
        aiThinking = false;
        if (!aiMove) { checkEnd(); return; }
        const aiPiece = { ...game.board[aiMove.from[0]][aiMove.from[1]] };
        playMove(aiMove);
        if (aiMove.promotion) aiPiece.type = 'q';
        lastMove = { from: aiMove.from, to: aiMove.to };
        sound.play(aiMove.capture ? 'capture' : 'move');
        bounceMascot();
        const quote = bot.quotes[Math.floor(Math.random() * bot.quotes.length)];
        bubbleEl.textContent = `💬 "${quote}"`;
        refreshBoard({ from: aiMove.from, to: aiMove.to, piece: aiPiece, capture: Boolean(aiMove.capture) });
        checkEnd();
      }, 550);
    };

    const finishPlayerMove = (move, promoType = null) => {
      const mover = { ...game.board[move.from[0]][move.from[1]] };
      playMove(move, promoType);
      if (promoType) mover.type = promoType;
      selected = null;
      legalMoves = [];
      hintArrow = null;
      lastMove = { from: move.from, to: move.to };
      if (promoType) sound.play('promote');
      else sound.play(move.capture ? 'capture' : 'move');

      refreshBoard({ from: move.from, to: move.to, piece: mover, capture: Boolean(move.capture) });
      if (!checkEnd()) replyToPlayer();
    };

    // The mascot's turn: warn about a mistake first, or move
    const replyToPlayer = () => {
      if (!is2P && game.turn === 'b') {
        const blunderType = game.findBlunder();
        if (blunderType) {
          waitingBlunderChoice = true;
          sound.play('warning');
          blunderText.innerHTML = `🐉 <strong>Assistent d'Errors:</strong> Compte! Si deixes aquí ${BLUNDER_TEXT[blunderType]} poden capturar! Vols desfer?`;
          turnEl.textContent = '⚠️ Atenció!';
          blunderAlert.classList.remove('hidden');
          return;
        }
        doAIMove();
      }
    };

    document.getElementById('btn-blunder-undo').addEventListener('click', () => {
      sound.play('click');
      blunderAlert.classList.add('hidden');
      waitingBlunderChoice = false;
      game.undo();
      saveGame();
      lastMove = null;
      refreshBoard();
      checkEnd();
    });

    document.getElementById('btn-blunder-keep').addEventListener('click', () => {
      sound.play('click');
      blunderAlert.classList.add('hidden');
      waitingBlunderChoice = false;
      checkEnd(); // puts back whose turn it is
      doAIMove();
    });

    const openPromoModal = (color) => {
      promoChoices.innerHTML = ['q', 'r', 'b', 'n'].map(t => `
        <button type="button" class="promo-choice" data-promo="${t}">
          ${getPieceSVG(t, color)}
          <span>${PIECE_INFO[t].name}</span>
        </button>
      `).join('');
      promoChoices.querySelectorAll('[data-promo]').forEach(btn => {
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
      promoModal.classList.remove('hidden');
    };

    const ui = new InteractiveBoard(document.getElementById('play-board'), {
      theme: this.progress.theme,
      showLabels: this.progress.showLabels,
      onSquareClick: (r, c) => {
        if (aiThinking || waitingBlunderChoice || game.getGameStatus().over) return;
        if (!is2P && game.turn !== 'w') return;

        const chosen = legalMoves.find(m => m.to[0] === r && m.to[1] === c);
        if (chosen) {
          if (chosen.promotion) {
            pendingPromoMove = chosen;
            openPromoModal(game.turn);
            return;
          }
          finishPlayerMove(chosen);
          return;
        }

        const p = game.board[r][c];
        if (p && p.color === game.turn) {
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
    this.activeBoardUI = ui;

    document.getElementById('btn-play-hint').addEventListener('click', () => {
      if (aiThinking || waitingBlunderChoice || game.getGameStatus().over) return;
      if (!is2P && game.turn !== 'w') return;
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
      blunderAlert.classList.add('hidden');
      waitingBlunderChoice = false;
      // Against a mascot, always go back to the child's (White's) turn: one step if
      // Black hasn't replied yet (error warning or checkmate), two steps otherwise.
      game.undo();
      while (!is2P && game.turn !== 'w' && game.undo());
      saveGame();
      selected = null;
      legalMoves = [];
      lastMove = null;
      hintArrow = null;
      refreshBoard();
      checkEnd();
    });

    document.getElementById('btn-play-new').addEventListener('click', () => {
      sound.play('click');
      delete this.progress.games[bot.id];
      saveProgress(this.progress);
      this.renderPlay();
    });

    const resumed = restoreGame();
    refreshBoard();
    if (resumed) {
      checkEnd();
      bubbleEl.textContent = '👋 Seguim la partida on la vam deixar!';
      replyToPlayer();
    }
  }

  // ==================== TROPHIES & STAR SHOP VIEW ====================
  renderTrophies() {
    const stars = countTotalStars(this.progress);
    const unlockedCount = TROPHIES.filter(t => t.check(this.progress)).length;
    const isUnlocked = (id, cost) => cost === 0 || this.progress.unlocked.includes(id);

    this.root.innerHTML = `
      <div class="view-header">
        <h2>🏆 Botiga d'Estrelles i Trofeus</h2>
        <p>Tens <strong>${stars} ⭐ estrelles</strong>! Desbloqueja estils de peces, taulers i música nova sense perdre les teves estrelles!</p>
      </div>

      <div class="tier-filter">
        <button type="button" class="tier-btn ${this.activeTrophyTab === 'shop' ? 'active' : ''}" data-ttab="shop">🛍️ Botiga d'Estrelles</button>
        <button type="button" class="tier-btn ${this.activeTrophyTab === 'trophies' ? 'active' : ''}" data-ttab="trophies">🏆 Trofeus (${unlockedCount}/${TROPHIES.length})</button>
      </div>

      ${this.activeTrophyTab === 'shop' ? `
        <section class="shop-section">
          <h3>🎭 Estils de Peces</h3>
          <div class="shop-grid">
            ${Object.values(PIECE_STYLES).map(st => {
              const owned = isUnlocked(st.id, st.cost);
              const equipped = this.progress.pieceStyle === st.id;
              const canUnlock = !owned && stars >= st.cost;
              return `
                <div class="shop-card ${equipped ? 'equipped' : ''}">
                  <div class="shop-preview">${getPieceSVG('n', 'w', st.id)}${getPieceSVG('q', 'b', st.id)}</div>
                  <strong>${st.emoji} ${st.name}</strong>
                  <small>${st.desc}</small>
                  ${equipped
                    ? `<span class="shop-badge-on">✅ Equipat</span>`
                    : owned
                      ? `<button type="button" class="btn-3d btn-blue" data-equip-piece="${st.id}">Posar-me'l</button>`
                      : canUnlock
                        ? `<button type="button" class="btn-3d btn-green" data-unlock-piece="${st.id}">✨ Desbloquejar (${st.cost} ⭐)</button>`
                        : `<span class="shop-locked">🔒 Necessites ${st.cost} ⭐</span>`
                  }
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="shop-section">
          <h3>🎨 Colors del Tauler</h3>
          <div class="shop-grid">
            ${Object.entries(BOARD_THEMES).map(([id, t]) => {
              const owned = isUnlocked(id, t.cost);
              const equipped = this.progress.theme === id;
              const canUnlock = !owned && stars >= t.cost;
              return `
                <div class="shop-card ${equipped ? 'equipped' : ''}">
                  <div class="board-swatch" style="--sw-l:${t.light}; --sw-d:${t.dark}; --sw-b:${t.border}">
                    <span></span><span></span><span></span><span></span>
                  </div>
                  <strong>${t.emoji} ${t.name}</strong>
                  ${equipped
                    ? `<span class="shop-badge-on">✅ Actiu</span>`
                    : owned
                      ? `<button type="button" class="btn-3d btn-blue" data-equip-theme="${id}">Triar tauler</button>`
                      : canUnlock
                        ? `<button type="button" class="btn-3d btn-green" data-unlock-theme="${id}">✨ Desbloquejar (${t.cost} ⭐)</button>`
                        : `<span class="shop-locked">🔒 Necessites ${t.cost} ⭐</span>`
                  }
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="shop-section">
          <h3>🎵 Melodies Musicals</h3>
          <div class="shop-grid">
            ${Object.values(MELODIES).map(m => {
              const owned = isUnlocked(m.id, m.cost);
              const equipped = this.progress.melody === m.id;
              const canUnlock = !owned && stars >= m.cost;
              return `
                <div class="shop-card ${equipped ? 'equipped' : ''}">
                  <div class="trophy-icon">${m.emoji}</div>
                  <strong>${m.name}</strong>
                  ${equipped
                    ? `<span class="shop-badge-on">🎵 Seleccionada</span>`
                    : owned
                      ? `<button type="button" class="btn-3d btn-pink" data-equip-melody="${m.id}">Escoltar</button>`
                      : canUnlock
                        ? `<button type="button" class="btn-3d btn-green" data-unlock-melody="${m.id}">✨ Desbloquejar (${m.cost} ⭐)</button>`
                        : `<span class="shop-locked">🔒 Necessites ${m.cost} ⭐</span>`
                  }
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : `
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
      `}
    `;

    this.root.querySelectorAll('[data-ttab]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.play('click');
        this.activeTrophyTab = btn.dataset.ttab;
        this.renderTrophies();
      });
    });

    const unlockAndApply = (id, field) => {
      if (!this.progress.unlocked.includes(id)) this.progress.unlocked.push(id);
      this.progress[field] = id;
      saveProgress(this.progress);
      if (field === 'pieceStyle') setPieceStyle(id);
      if (field === 'melody') {
        sound.setMelody(id);
        if (!sound.musicEnabled) {
          sound.startMusic();
          const mb = document.getElementById('btn-music');
          if (mb) { mb.classList.add('active'); mb.innerHTML = '🎵 <span>Música ON</span>'; }
        }
      }
      sound.play('unlock');
      confetti.burst(70);
      this.renderTrophies();
    };

    this.root.querySelectorAll('[data-equip-piece]').forEach(b => b.addEventListener('click', () => {
      this.progress.pieceStyle = b.dataset.equipPiece;
      setPieceStyle(this.progress.pieceStyle);
      saveProgress(this.progress);
      sound.play('pop');
      this.renderTrophies();
    }));
    this.root.querySelectorAll('[data-unlock-piece]').forEach(b => b.addEventListener('click', () => unlockAndApply(b.dataset.unlockPiece, 'pieceStyle')));

    this.root.querySelectorAll('[data-equip-theme]').forEach(b => b.addEventListener('click', () => {
      this.progress.theme = b.dataset.equipTheme;
      saveProgress(this.progress);
      sound.play('pop');
      this.renderTrophies();
    }));
    this.root.querySelectorAll('[data-unlock-theme]').forEach(b => b.addEventListener('click', () => unlockAndApply(b.dataset.unlockTheme, 'theme')));

    this.root.querySelectorAll('[data-equip-melody]').forEach(b => b.addEventListener('click', () => {
      this.progress.melody = b.dataset.equipMelody;
      sound.setMelody(this.progress.melody);
      if (!sound.musicEnabled) {
        sound.startMusic();
        const mb = document.getElementById('btn-music');
        if (mb) { mb.classList.add('active'); mb.innerHTML = '🎵 <span>Música ON</span>'; }
      }
      saveProgress(this.progress);
      sound.play('pop');
      this.renderTrophies();
    }));
    this.root.querySelectorAll('[data-unlock-melody]').forEach(b => b.addEventListener('click', () => unlockAndApply(b.dataset.unlockMelody, 'melody')));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new EscacsKidsApp();
  // The Android app carries all its files inside: no need to keep copies
  const insideAndroidApp = window.location.hostname === 'appassets.androidplatform.net';
  if ('serviceWorker' in navigator && !insideAndroidApp) {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
    navigator.serviceWorker.register('./sw.js')
      .then((reg) => { reg.update().catch(() => {}); })
      .catch(() => {});
  }
});
