// Cute, expressive storybook-style SVG chess pieces for kids

export const PIECE_INFO = {
  p: { name: 'Peó', emoji: '♟️', color: '#06D6A0', short: 'Avança pas a pas i captura en diagonal!' },
  r: { name: 'Torre', emoji: '♜', color: '#4CC9F0', short: 'Corre en línia recta com un coet!' },
  n: { name: 'Cavall', emoji: '♞', color: '#FF9F1C', short: 'Salta en forma de L per sobre de tothom!' },
  b: { name: 'Alfil', emoji: '♝', color: '#9B5DE5', short: 'Llisca en diagonal pel seu color preferit!' },
  q: { name: 'Reina', emoji: '♛', color: '#FF5E7E', short: 'La més poderosa: recta i en diagonal!' },
  k: { name: 'Rei', emoji: '♚', color: '#FFD166', short: 'Fa 1 pas a qualsevol costat. Protegeix-lo!' },
};

export function getPieceSVG(type, color = 'w') {
  const isW = color === 'w';
  const fill = isW ? '#FFFDF5' : '#3B3363';
  const shade = isW ? '#FDE68A' : '#261F47';
  const stroke = isW ? '#3B2F63' : '#191433';
  const accent = isW ? '#FF9F1C' : '#F472B6';
  const cheek = isW ? '#FDA4AF' : '#C084FC';
  const eyeFill = isW ? '#261F47' : '#FFFFFF';
  const eyeSpark = isW ? '#FFFFFF' : '#38BDF8';

  const face = (y = 52, scale = 1) => `
    <g transform="translate(50 ${y}) scale(${scale})">
      <circle cx="-10" cy="0" r="4.2" fill="${eyeFill}"/>
      <circle cx="10" cy="0" r="4.2" fill="${eyeFill}"/>
      <circle cx="-11.3" cy="-1.5" r="1.5" fill="${eyeSpark}"/>
      <circle cx="8.7" cy="-1.5" r="1.5" fill="${eyeSpark}"/>
      <ellipse cx="-16" cy="5" rx="3.5" ry="2" fill="${cheek}" opacity="0.75"/>
      <ellipse cx="16" cy="5" rx="3.5" ry="2" fill="${cheek}" opacity="0.75"/>
      <path d="M -5 5 Q 0 11 5 5" fill="none" stroke="${eyeFill}" stroke-width="2.6" stroke-linecap="round"/>
    </g>
  `;

  switch (type) {
    case 'p':
      return `<svg viewBox="0 0 100 100" class="chess-piece-svg" aria-label="Peó">
        <ellipse cx="50" cy="87" rx="28" ry="6" fill="rgba(0,0,0,0.16)"/>
        <path d="M 26 83 Q 26 70 37 64 L 63 64 Q 74 70 74 83 Z" fill="${shade}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M 32 76 Q 34 55 50 55 Q 66 55 68 76 Z" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
        <circle cx="50" cy="38" r="20" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
        <path d="M 38 22 Q 50 14 62 22" fill="none" stroke="${accent}" stroke-width="4.5" stroke-linecap="round"/>
        ${face(38, 0.85)}
      </svg>`;

    case 'r':
      return `<svg viewBox="0 0 100 100" class="chess-piece-svg" aria-label="Torre">
        <ellipse cx="50" cy="88" rx="31" ry="6" fill="rgba(0,0,0,0.16)"/>
        <rect x="23" y="75" width="54" height="10" rx="5" fill="${shade}" stroke="${stroke}" stroke-width="4"/>
        <path d="M 30 75 L 34 38 L 66 38 L 70 75 Z" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M 25 38 L 25 18 L 37 18 L 37 26 L 45 26 L 45 18 L 55 18 L 55 26 L 63 26 L 63 18 L 75 18 L 75 38 Z" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>
        <rect x="33" y="34" width="34" height="6" rx="3" fill="${accent}"/>
        ${face(55, 0.9)}
      </svg>`;

    case 'n':
      return `<svg viewBox="0 0 100 100" class="chess-piece-svg" aria-label="Cavall">
        <ellipse cx="50" cy="88" rx="31" ry="6" fill="rgba(0,0,0,0.16)"/>
        <rect x="23" y="75" width="54" height="10" rx="5" fill="${shade}" stroke="${stroke}" stroke-width="4"/>
        <path d="M 30 75 C 28 56 32 42 40 34 C 36 25 41 16 48 16 C 53 16 57 20 59 24 C 71 27 77 37 76 47 C 75 54 67 57 59 55 C 58 63 64 68 70 75 Z" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M 41 24 C 33 32 30 44 33 56" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="56" cy="36" r="4.2" fill="${eyeFill}"/>
        <circle cx="54.8" cy="34.7" r="1.5" fill="${eyeSpark}"/>
        <ellipse cx="63" cy="43" rx="3.5" ry="2" fill="${cheek}" opacity="0.8"/>
        <path d="M 62 48 Q 67 51 71 47" fill="none" stroke="${eyeFill}" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`;

    case 'b':
      return `<svg viewBox="0 0 100 100" class="chess-piece-svg" aria-label="Alfil">
        <ellipse cx="50" cy="88" rx="30" ry="6" fill="rgba(0,0,0,0.16)"/>
        <rect x="24" y="75" width="52" height="10" rx="5" fill="${shade}" stroke="${stroke}" stroke-width="4"/>
        <path d="M 32 75 C 29 53 33 31 50 20 C 67 31 71 53 68 75 Z" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="50" cy="15" r="7" fill="${accent}" stroke="${stroke}" stroke-width="3.5"/>
        <path d="M 43 32 L 57 44" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
        ${face(54, 0.85)}
      </svg>`;

    case 'q':
      return `<svg viewBox="0 0 100 100" class="chess-piece-svg" aria-label="Reina">
        <ellipse cx="50" cy="88" rx="32" ry="6" fill="rgba(0,0,0,0.16)"/>
        <rect x="22" y="75" width="56" height="10" rx="5" fill="${shade}" stroke="${stroke}" stroke-width="4"/>
        <path d="M 28 75 L 22 33 L 38 46 L 50 24 L 62 46 L 78 33 L 72 75 Z" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="22" cy="27" r="5.5" fill="${accent}" stroke="${stroke}" stroke-width="3"/>
        <circle cx="50" cy="18" r="6.5" fill="#FFD166" stroke="${stroke}" stroke-width="3"/>
        <circle cx="78" cy="27" r="5.5" fill="${accent}" stroke="${stroke}" stroke-width="3"/>
        <rect x="30" y="67" width="40" height="6" rx="3" fill="${accent}"/>
        ${face(55, 0.88)}
      </svg>`;

    case 'k':
      return `<svg viewBox="0 0 100 100" class="chess-piece-svg" aria-label="Rei">
        <ellipse cx="50" cy="88" rx="32" ry="6" fill="rgba(0,0,0,0.16)"/>
        <rect x="22" y="75" width="56" height="10" rx="5" fill="${shade}" stroke="${stroke}" stroke-width="4"/>
        <path d="M 28 75 C 22 50 27 32 50 32 C 73 32 78 50 72 75 Z" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M 50 10 L 50 29 M 40 18 L 60 18" stroke="#FFD166" stroke-width="7" stroke-linecap="round"/>
        <path d="M 50 10 L 50 29 M 40 18 L 60 18" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="31" y="67" width="38" height="6" rx="3" fill="#FFD166"/>
        ${face(53, 0.92)}
      </svg>`;

    default:
      return '';
  }
}
