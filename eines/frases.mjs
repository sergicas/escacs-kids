// Llista totes les frases que diu l'app, tal com les demana sound.speak().
import { toSpokenText, voiceKey } from '../js/audio.js';
import { LESSONS } from '../js/data-lessons.js';
import { PUZZLES } from '../js/data-puzzles.js';
import { VIDEO_EPISODES } from '../js/data-videos.js';
import { PATH_VOICE } from '../js/data-paths.js';
import { PIECE_INFO } from '../js/pieces-svg.js';

const phrases = [
  ...LESSONS.map(l => `${l.goal} ${l.tip}`),
  'Molt bé! Has completat el nivell!',
  ...PUZZLES.flatMap(p => [p.prompt, p.successMsg]),
  ...VIDEO_EPISODES.flatMap(v => v.scenes.map(s => s.caption)),
  ...Object.values(PIECE_INFO).map(i => `${i.name}! ${i.short}`),
  'Escac i mat! Felicitats!',
  ...Object.values(PATH_VOICE),
];
const spoken = [...new Set(phrases.map(toSpokenText))];
console.log(JSON.stringify(spoken.map(text => ({ key: voiceKey(text), text })), null, 1));
