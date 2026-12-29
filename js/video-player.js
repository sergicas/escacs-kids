// Interactive Animated Video Lesson Player with smooth gliding/jumping pieces, subtitles & voice

import { getPieceSVG } from './pieces-svg.js';
import { BOARD_THEMES } from './board-ui.js';
import { sound } from './audio.js';
import { confetti } from './confetti.js';

export class AnimatedVideoPlayer {
  constructor(container, options = {}) {
    this.container = container;
    this.onComplete = options.onComplete || (() => {});
    this.theme = options.theme || 'castell';
    this.episode = null;
    this.sceneIdx = 0;
    this.playing = false;
    this.timer = null;
    this.moveTimer = null;
    this.voiceTimer = null;
    this.minElapsed = false; // the scene's minimum duration has passed
    this.voiceDone = true; // the narrator has finished this scene's caption
    this.needsReplay = false; // paused mid-scene: play() must start the scene again
    this.sceneToken = 0;
  }

  destroy() {
    this.pause();
  }

  loadEpisode(episode, autoPlay = true) {
    this.pause();
    this.episode = episode;
    this.sceneIdx = 0;
    this.renderShell();
    this.showScene(0);
    if (autoPlay) this.play();
  }

  renderShell() {
    const ep = this.episode;
    const t = BOARD_THEMES[this.theme] || BOARD_THEMES.castell;

    this.container.innerHTML = `
      <div class="video-cinema" style="--ep-color:${ep.color}; --sq-light:${t.light}; --sq-dark:${t.dark}; --board-border:${t.border};">
        <div class="video-header">
          <span class="video-badge">${ep.badge}</span>
          <h3>${ep.title}</h3>
          <span class="video-scene-count" id="vid-counter">Escena 1 / ${ep.scenes.length}</span>
        </div>

        <div class="video-stage">
          <div class="video-board-wrap">
            <div class="video-board-grid" id="vid-grid"></div>
            <svg viewBox="0 0 800 800" class="board-arrow-overlay" id="vid-arrow"></svg>
            <div class="video-pieces-layer" id="vid-pieces"></div>
          </div>

          <div class="video-subtitle-card" id="vid-subtitle-card">
            <div class="video-speaker" id="vid-speaker"></div>
            <p class="video-caption" id="vid-caption"></p>
          </div>
        </div>

        <div class="video-controls">
          <button type="button" class="vid-btn" id="vid-prev" title="Escena anterior">⏮️</button>
          <button type="button" class="vid-btn vid-btn-play" id="vid-play" title="Reproduir / Pausar">▶️</button>
          <button type="button" class="vid-btn" id="vid-next" title="Següent escena">⏭️</button>
          <button type="button" class="vid-btn" id="vid-replay" title="Tornar a començar">🔄</button>

          <div class="vid-timeline" id="vid-timeline">
            ${ep.scenes.map((_, i) => `<button type="button" class="vid-dot" data-idx="${i}" aria-label="Escena ${i + 1}"></button>`).join('')}
          </div>
        </div>
      </div>
    `;

    // Build 64 squares once
    const grid = this.container.querySelector('#vid-grid');
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('div');
        sq.className = `chess-sq ${(r + c) % 2 === 0 ? 'sq-light' : 'sq-dark'}`;
        sq.dataset.r = r;
        sq.dataset.c = c;
        grid.appendChild(sq);
      }
    }

    this.container.querySelector('#vid-play').addEventListener('click', () => {
      sound.play('click');
      if (this.playing) this.pause();
      else this.play();
    });
    this.container.querySelector('#vid-prev').addEventListener('click', () => {
      sound.play('click');
      this.goToScene(Math.max(0, this.sceneIdx - 1));
    });
    this.container.querySelector('#vid-next').addEventListener('click', () => {
      sound.play('click');
      if (this.sceneIdx < this.episode.scenes.length - 1) {
        this.goToScene(this.sceneIdx + 1);
      } else {
        this.finishEpisode();
      }
    });
    this.container.querySelector('#vid-replay').addEventListener('click', () => {
      sound.play('click');
      this.goToScene(0);
      this.play();
    });
    this.container.querySelectorAll('.vid-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        sound.play('click');
        this.goToScene(parseInt(dot.dataset.idx, 10));
      });
    });
  }

  goToScene(idx) {
    this.clearTimers();
    this.sceneIdx = idx;
    this.showScene(idx);
    if (this.playing) {
      this.scheduleNext();
    }
  }

  showScene(idx) {
    const ep = this.episode;
    const sc = ep.scenes[idx];
    if (!sc) return;

    this.container.querySelector('#vid-counter').textContent = `Escena ${idx + 1} / ${ep.scenes.length}`;
    this.container.querySelector('#vid-speaker').textContent = sc.speaker;
    this.container.querySelector('#vid-caption').textContent = sc.caption;

    this.container.querySelectorAll('.vid-dot').forEach((d, i) => {
      d.classList.toggle('active', i === idx);
      d.classList.toggle('done', i < idx);
    });

    // Clear highlights & stars on grid
    const grid = this.container.querySelector('#vid-grid');
    grid.querySelectorAll('.chess-sq').forEach(sq => { sq.innerHTML = ''; });

    if (sc.highlights) {
      for (const h of sc.highlights) {
        const sq = grid.querySelector(`.chess-sq[data-r="${h.r}"][data-c="${h.c}"]`);
        if (sq) {
          sq.innerHTML += `<span class="sq-custom-hl" style="background:${h.color}"></span>`;
        }
      }
    }
    if (sc.stars) {
      for (const [r, c] of sc.stars) {
        const sq = grid.querySelector(`.chess-sq[data-r="${r}"][data-c="${c}"]`);
        if (sq) sq.innerHTML += `<span class="board-star">⭐</span>`;
      }
    }

    // Arrow
    const arrowSvg = this.container.querySelector('#vid-arrow');
    if (sc.arrow) {
      const [fr, fc] = sc.arrow.from;
      const [tr, tc] = sc.arrow.to;
      const x1 = fc * 100 + 50, y1 = fr * 100 + 50;
      const x2 = tc * 100 + 50, y2 = tr * 100 + 50;
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const ex = x2 - (dx / len) * 18, ey = y2 - (dy / len) * 18;
      arrowSvg.innerHTML = `
        <defs>
          <marker id="vid-arrowhead" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
            <path d="M 0 0 L 6 3 L 0 6 z" fill="#FF9F1C" />
          </marker>
        </defs>
        <line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}"
          stroke="#FF9F1C" stroke-width="18" stroke-linecap="round"
          opacity="0.88" marker-end="url(#vid-arrowhead)" class="hint-arrow-line" />
      `;
    } else {
      arrowSvg.innerHTML = '';
    }

    // Render pieces in absolute animated layer
    const layer = this.container.querySelector('#vid-pieces');
    layer.innerHTML = '';
    const pieceNodes = [];
    for (const p of sc.pieces) {
      const el = document.createElement('div');
      el.className = 'vid-piece';
      el.style.left = `${p.c * 12.5}%`;
      el.style.top = `${p.r * 12.5}%`;
      el.innerHTML = getPieceSVG(p.type, p.color);
      layer.appendChild(el);
      pieceNodes.push({ data: p, el });
    }

    // Speak caption in Catalan if voice enabled; the scene waits for the voice to finish
    const token = ++this.sceneToken;
    this.needsReplay = false;
    this.voiceDone = false;
    const speaking = sound.speak(sc.caption, () => {
      if (token !== this.sceneToken) return;
      this.voiceDone = true;
      this.tryAdvance();
    });
    if (!speaking) this.voiceDone = true;

    // Animate move after short pause
    if (sc.move) {
      clearTimeout(this.moveTimer);
      this.moveTimer = setTimeout(() => {
        const [fr, fc] = sc.move.from;
        const [tr, tc] = sc.move.to;
        const mover = pieceNodes.find(n => n.data.r === fr && n.data.c === fc);
        const target = pieceNodes.find(n => n.data.r === tr && n.data.c === tc && n !== mover);
        if (mover) {
          if (sc.move.jump) mover.el.classList.add('vid-jump');
          mover.el.style.left = `${tc * 12.5}%`;
          mover.el.style.top = `${tr * 12.5}%`;
          sound.play(sc.move.capture ? 'capture' : 'move');
        }
        if (target && sc.move.capture) {
          setTimeout(() => {
            target.el.classList.add('vid-captured');
          }, 350);
        }
        if (mover && sc.move.promoteTo) {
          setTimeout(() => {
            mover.el.innerHTML = getPieceSVG(sc.move.promoteTo, mover.data.color);
            mover.el.classList.add('piece-bounce');
            sound.play('promote');
          }, 600);
        }
      }, 950);
    }
  }

  play() {
    this.playing = true;
    if (this.needsReplay) this.showScene(this.sceneIdx);
    const btn = this.container.querySelector('#vid-play');
    if (btn) btn.textContent = '⏸️';
    this.scheduleNext();
  }

  pause() {
    this.playing = false;
    this.clearTimers();
    this.sceneToken++; // ignore the end of the voice we are about to stop
    this.needsReplay = true;
    sound.stopSpeaking();
    const btn = this.container.querySelector('#vid-play');
    if (btn) btn.textContent = '▶️';
  }

  clearTimers() {
    clearTimeout(this.timer);
    clearTimeout(this.moveTimer);
    clearTimeout(this.voiceTimer);
  }

  scheduleNext() {
    clearTimeout(this.timer);
    clearTimeout(this.voiceTimer);
    const sc = this.episode.scenes[this.sceneIdx];
    const dur = sc ? sc.duration : 4200;
    this.minElapsed = false;
    this.timer = setTimeout(() => {
      this.minElapsed = true;
      this.tryAdvance();
    }, dur);
    // Safety net: some browsers never report the end of the speech
    this.voiceTimer = setTimeout(() => {
      this.voiceDone = true;
      this.tryAdvance();
    }, Math.max(dur, 3000 + (sc ? sc.caption.length : 0) * 130));
  }

  // Move on only when the minimum duration has passed AND the voice has finished
  tryAdvance() {
    if (!this.playing || !this.minElapsed || !this.voiceDone) return;
    clearTimeout(this.timer);
    clearTimeout(this.voiceTimer);
    this.timer = setTimeout(() => {
      if (!this.playing) return;
      if (this.sceneIdx < this.episode.scenes.length - 1) {
        this.goToScene(this.sceneIdx + 1);
      } else {
        this.finishEpisode();
      }
    }, 400);
  }

  finishEpisode() {
    this.pause();
    sound.play('win');
    confetti.burst(65);
    this.onComplete(this.episode.id);
  }
}
