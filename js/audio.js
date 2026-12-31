// Web Audio API playful music (3 melodies) & sound effects + Catalan voice narration

import { VOICE_LINES } from './voice-lines.js';

export const MELODIES = {
  aventura: {
    id: 'aventura',
    name: 'Aventura Alegre',
    emoji: '🎵',
    cost: 0,
    stepMs: 310,
    melody: [
      523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 659.25, 0,      587.33, 0,
      523.25, 659.25, 783.99, 1046.5, 880.00, 783.99, 659.25, 523.25,
      587.33, 659.25, 587.33, 493.88, 523.25, 0,      392.00, 0,
    ],
    bass: [
      261.63, 0, 196.00, 0, 220.00, 0, 196.00, 0,
      174.61, 0, 261.63, 0, 196.00, 0, 196.00, 0,
      261.63, 0, 196.00, 0, 220.00, 0, 174.61, 0,
      196.00, 0, 246.94, 0, 261.63, 0, 196.00, 0,
    ],
  },
  castell: {
    id: 'castell',
    name: 'Castell Màgic',
    emoji: '🏰',
    cost: 3,
    stepMs: 360,
    melody: [
      392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 0,
      440.00, 523.25, 659.25, 783.99, 659.25, 587.33, 0,      0,
      392.00, 493.88, 587.33, 880.00, 783.99, 659.25, 587.33, 493.88,
      523.25, 493.88, 440.00, 392.00, 392.00, 0,      0,      0,
    ],
    bass: [
      196.00, 0, 0, 196.00, 246.94, 0, 0, 0,
      220.00, 0, 0, 220.00, 261.63, 0, 0, 0,
      196.00, 0, 0, 246.94, 261.63, 0, 0, 196.00,
      220.00, 0, 146.83, 0, 196.00, 0, 0, 0,
    ],
  },
  espai: {
    id: 'espai',
    name: 'Galàxia Feliç',
    emoji: '🚀',
    cost: 6,
    stepMs: 260,
    melody: [
      349.23, 440.00, 523.25, 698.46, 659.25, 523.25, 440.00, 523.25,
      392.00, 493.88, 587.33, 783.99, 698.46, 587.33, 0,      0,
      440.00, 523.25, 698.46, 880.00, 783.99, 698.46, 587.33, 523.25,
      587.33, 523.25, 440.00, 392.00, 349.23, 0,      0,      0,
    ],
    bass: [
      174.61, 0, 220.00, 0, 174.61, 0, 261.63, 0,
      196.00, 0, 246.94, 0, 196.00, 0, 293.66, 0,
      220.00, 0, 261.63, 0, 233.08, 0, 196.00, 0,
      261.63, 0, 196.00, 0, 174.61, 0, 0, 0,
    ],
  },
};

// What the narrator should say: no emojis or chess symbols (they'd be read by name),
// and words in capitals as normal words (so they aren't spelled out).
export function toSpokenText(text) {
  return String(text)
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u2654-\u265F\uFE0F\u200D]/gu, '')
    .replace(/\p{Lu}{2,}/gu, w => w.toLowerCase())
    .replace(/(\p{L} )I(?= )/gu, '$1i')
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// File name of a recorded phrase: FNV-1a of the spoken text (veu/<key>.mp3)
export function voiceKey(spokenText) {
  let h = 0x811c9dc5;
  for (let i = 0; i < spokenText.length; i++) {
    h = Math.imul(h ^ spokenText.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = false;
    this.voiceEnabled = true;
    this.speech = null; // { onEnd, source?, utter? } currently being spoken
    this.currentMelodyId = 'aventura';
    this.musicTimer = null;
    this.musicStep = 0;
    this.masterGain = null;
    this.musicGain = null;

    // Quiet while the app is in the background, and carry on when the child is back
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      (document.hidden ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
    });
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.6;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.masterGain);
    }
    if (this.ctx.state !== 'running' && !document.hidden) { // 'suspended', or 'interrupted' on iPhone after a call
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playNote(freq, duration = 0.18, type = 'triangle', volume = 0.3, delay = 0, dest = null) {
    if (document.hidden) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest || this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(effect) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    switch (effect) {
      case 'click':
        this.playNote(587.33, 0.07, 'sine', 0.22);
        break;
      case 'pickup':
        this.playNote(440, 0.08, 'sine', 0.22);
        this.playNote(659.25, 0.09, 'sine', 0.18, 0.04);
        break;
      case 'move':
        this.playNote(330, 0.09, 'triangle', 0.26);
        this.playNote(493.88, 0.11, 'sine', 0.2, 0.04);
        break;
      case 'capture':
        this.playNote(523.25, 0.08, 'square', 0.14);
        this.playNote(392.0, 0.09, 'triangle', 0.25, 0.05);
        this.playNote(783.99, 0.16, 'sine', 0.25, 0.1);
        break;
      case 'invalid':
        this.playNote(220, 0.12, 'sawtooth', 0.12);
        this.playNote(185, 0.16, 'sawtooth', 0.12, 0.09);
        break;
      case 'warning':
        this.playNote(587.33, 0.1, 'triangle', 0.24, 0);
        this.playNote(440.00, 0.16, 'triangle', 0.24, 0.11);
        break;
      case 'star':
        this.playNote(659.25, 0.1, 'sine', 0.25, 0);
        this.playNote(783.99, 0.1, 'sine', 0.25, 0.07);
        this.playNote(1046.5, 0.22, 'triangle', 0.28, 0.14);
        break;
      case 'unlock':
        [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
          this.playNote(n, 0.16, 'sine', 0.26, i * 0.065);
        });
        break;
      case 'check':
        this.playNote(880, 0.12, 'triangle', 0.28, 0);
        this.playNote(698.46, 0.12, 'triangle', 0.28, 0.12);
        this.playNote(880, 0.18, 'triangle', 0.3, 0.24);
        break;
      case 'promote':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
          this.playNote(n, 0.18, 'triangle', 0.24, i * 0.07);
        });
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((n, i) => {
          const delays = [0, 0.11, 0.22, 0.34, 0.5, 0.62];
          const durs = [0.14, 0.14, 0.14, 0.2, 0.14, 0.45];
          this.playNote(n, durs[i], 'triangle', 0.28, delays[i]);
          this.playNote(n / 2, durs[i], 'sine', 0.15, delays[i]);
        });
        break;
      case 'pop':
        this.playNote(520, 0.06, 'sine', 0.2);
        this.playNote(740, 0.08, 'sine', 0.18, 0.03);
        break;
      default:
        this.playNote(523.25, 0.1, 'sine', 0.2);
    }
  }

  setMelody(melodyId) {
    if (!MELODIES[melodyId]) return;
    this.currentMelodyId = melodyId;
    if (this.musicEnabled) {
      this.stopMusic();
      this.startMusic();
    }
  }

  startMusic() {
    if (this.musicTimer) return;
    this.ensureContext();
    this.musicEnabled = true;

    const track = MELODIES[this.currentMelodyId] || MELODIES.aventura;
    this.musicStep = 0;

    const tick = () => {
      if (!this.musicEnabled) return;
      const idx = this.musicStep % track.melody.length;
      const m = track.melody[idx];
      const b = track.bass[idx];
      if (m > 0) {
        this.playNote(m, 0.24, 'sine', 0.34, 0, this.musicGain);
        this.playNote(m * 2, 0.1, 'triangle', 0.08, 0, this.musicGain);
      }
      if (b > 0) {
        this.playNote(b, 0.36, 'triangle', 0.24, 0, this.musicGain);
      }
      this.musicStep++;
    };

    tick();
    this.musicTimer = setInterval(tick, track.stepMs);
  }

  stopMusic() {
    this.musicEnabled = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  toggleMusic() {
    if (this.musicEnabled) this.stopMusic();
    else this.startMusic();
    return this.musicEnabled;
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.sfxEnabled) this.play('pop');
    return this.sfxEnabled;
  }

  toggleVoice() {
    this.voiceEnabled = !this.voiceEnabled;
    if (!this.voiceEnabled) this.stopSpeaking();
    return this.voiceEnabled;
  }

  // Returns true if speech was requested. `onEnd` runs once, when that speech finishes,
  // fails or is stopped (but not when another speak() replaces it).
  speak(text, onEnd = null) {
    if (!this.voiceEnabled) return false;
    const spoken = toSpokenText(text);
    const key = voiceKey(spoken);
    this.silence();
    if (VOICE_LINES.has(key) && this.ensureContext()) {
      this.playRecording(key, spoken, onEnd);
      return true;
    }
    return this.speakWithDevice(spoken, onEnd);
  }

  async playRecording(key, spoken, onEnd) {
    const speech = { onEnd };
    this.speech = speech;
    try {
      const resp = await fetch(`./veu/${key}.mp3`);
      if (!resp.ok) throw new Error(`veu ${resp.status}`);
      const data = await resp.arrayBuffer();
      // Callback form: older iPhones don't return a promise here
      const buffer = await new Promise((ok, ko) => this.ctx.decodeAudioData(data, ok, ko));
      if (this.speech !== speech) return; // replaced or stopped while loading
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.ctx.destination);
      source.onended = () => {
        if (this.speech !== speech) return;
        this.speech = null;
        if (onEnd) onEnd();
      };
      speech.source = source;
      source.start();
    } catch {
      // The recording can't be loaded: use the device's own voice
      if (this.speech !== speech) return;
      this.speech = null;
      if (!this.speakWithDevice(spoken, onEnd) && onEnd) onEnd();
    }
  }

  speakWithDevice(spoken, onEnd) {
    if (!('speechSynthesis' in window)) return false;
    try {
      const utter = new SpeechSynthesisUtterance(spoken);
      utter.lang = 'ca-ES';
      utter.rate = 0.96;
      utter.pitch = 1.15;
      const voices = window.speechSynthesis.getVoices();
      const caVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ca'));
      const esVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('es'));
      if (caVoice) utter.voice = caVoice;
      else if (esVoice) utter.voice = esVoice;
      const speech = { utter, onEnd };
      const done = () => {
        if (this.speech !== speech) return;
        this.speech = null;
        if (onEnd) onEnd();
      };
      utter.onend = done;
      utter.onerror = done;
      this.speech = speech;
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      // Ignore speech synthesis errors on unsupported browsers
      this.speech = null;
      return false;
    }
  }

  stopSpeaking() {
    const stopped = this.speech;
    this.silence();
    if (stopped && stopped.onEnd) stopped.onEnd();
  }

  // Cut whatever is being said, without telling anyone
  silence() {
    const source = this.speech && this.speech.source;
    this.speech = null;
    if (source) source.stop();
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const sound = new SoundEngine();
