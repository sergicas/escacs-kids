// Unmistakable, high-contrast, kid-friendly SVG chess pieces
// Supports 4 unlockable styles (classic, animals, espai, pirates) + optional letter badges

export const PIECE_INFO = {
  p: { name: 'Peó', letter: 'P', emoji: '♟️', color: '#10B981', short: 'Avança pas a pas i captura en diagonal!' },
  r: { name: 'Torre', letter: 'T', emoji: '♜', color: '#3B82F6', short: 'Corre en línia recta com un coet!' },
  n: { name: 'Cavall', letter: 'C', emoji: '♞', color: '#F97316', short: 'Salta en forma de L per sobre de tothom!' },
  b: { name: 'Alfil', letter: 'A', emoji: '♝', color: '#8B5CF6', short: 'Es mou en diagonal pel seu color preferit!' },
  q: { name: 'Reina', letter: 'D', emoji: '♛', color: '#EC4899', short: 'La més poderosa: recta i en diagonal!' },
  k: { name: 'Rei', letter: 'R', emoji: '♚', color: '#EAB308', short: 'Fa 1 pas a qualsevol costat. Protegeix-lo!' },
};

export const PIECE_STYLES = {
  classic: {
    id: 'classic',
    name: 'Clàssic Colorit',
    emoji: '👑',
    cost: 0,
    desc: 'Peces clares i brillants amb colors màgics!',
  },
  animals: {
    id: 'animals',
    name: 'Regne Animal',
    emoji: '🦁',
    cost: 4,
    desc: 'Peces simpàtiques amb orelles i somriures!',
  },
  espai: {
    id: 'espai',
    name: 'Espai Galàctic',
    emoji: '🚀',
    cost: 8,
    desc: 'Colors còsmics neó i visors d\'astronauta!',
  },
  pirates: {
    id: 'pirates',
    name: 'Pirates d\'Or',
    emoji: '🏴‍☠️',
    cost: 12,
    desc: 'Mocadors pirates i tresors daurats!',
  },
};

let activePieceStyle = 'classic';

export function setPieceStyle(styleId) {
  if (PIECE_STYLES[styleId]) activePieceStyle = styleId;
}

export function getPieceStyle() {
  return activePieceStyle;
}

export function getPieceSVG(type, color = 'w', styleOverride = null) {
  const style = styleOverride || activePieceStyle;
  const isW = color === 'w';

  let body = isW ? '#FFFFFF' : '#1E2436';
  let bodyShade = isW ? '#E2E8F0' : '#334155';
  let stroke = isW ? '#1E293B' : '#0F172A';
  let detailStroke = isW ? '#1E293B' : '#F8FAFC';

  if (style === 'espai') {
    body = isW ? '#F0F9FF' : '#1E1B4B';
    bodyShade = isW ? '#BAE6FD' : '#312E81';
    stroke = isW ? '#0369A1' : '#0F172A';
  } else if (style === 'pirates') {
    body = isW ? '#FFFBEB' : '#292524';
    bodyShade = isW ? '#FDE68A' : '#44403C';
    stroke = isW ? '#78350F' : '#1C1917';
  } else if (style === 'animals') {
    body = isW ? '#FFFDF5' : '#312E59';
    bodyShade = isW ? '#FED7AA' : '#4C1D95';
  }

  const accents = {
    p: isW ? '#10B981' : '#34D399',
    r: isW ? '#3B82F6' : '#60A5FA',
    n: isW ? '#F97316' : '#FB923C',
    b: isW ? '#8B5CF6' : '#C084FC',
    q: isW ? '#EC4899' : '#F472B6',
    k: isW ? '#EAB308' : '#FACC15',
  };
  const acc = style === 'espai'
    ? (isW ? '#06B6D4' : '#E879F9')
    : style === 'pirates'
      ? (isW ? '#EF4444' : '#F59E0B')
      : (accents[type] || '#F59E0B');

  const cls = `chess-piece-svg ${isW ? 'piece-w' : 'piece-b'}`;

  // Style-specific cute overlay details that NEVER obscure the iconic silhouette
  const extraDetail = (y = 58) => {
    if (style === 'animals') {
      return `
        <circle cx="43" cy="${y}" r="2.6" fill="${detailStroke}"/>
        <circle cx="57" cy="${y}" r="2.6" fill="${detailStroke}"/>
        <ellipse cx="38" cy="${y + 4}" rx="3" ry="1.8" fill="#FDA4AF" opacity="0.85"/>
        <ellipse cx="62" cy="${y + 4}" rx="3" ry="1.8" fill="#FDA4AF" opacity="0.85"/>
        <path d="M 46 ${y + 4} Q 50 ${y + 8} 54 ${y + 4}" fill="none" stroke="${detailStroke}" stroke-width="2.2" stroke-linecap="round"/>
      `;
    }
    if (style === 'espai') {
      return `<rect x="37" y="${y - 4}" width="26" height="10" rx="5" fill="#38BDF8" stroke="${stroke}" stroke-width="2.5" opacity="0.9"/>`;
    }
    if (style === 'pirates') {
      return `
        <circle cx="43" cy="${y}" r="3.4" fill="#111827"/>
        <line x1="36" y1="${y - 3}" x2="62" y2="${y - 1}" stroke="#111827" stroke-width="2.2"/>
        <circle cx="57" cy="${y}" r="2.4" fill="${detailStroke}"/>
      `;
    }
    return '';
  };

  switch (type) {
    case 'p':
      return `<svg viewBox="0 0 100 100" class="${cls}" aria-label="Peó">
        <g>
          ${style === 'animals' ? `<circle cx="38" cy="22" r="6" fill="${acc}" stroke="${stroke}" stroke-width="3"/><circle cx="62" cy="22" r="6" fill="${acc}" stroke="${stroke}" stroke-width="3"/>` : ''}
          <rect x="27" y="80" width="46" height="10" rx="5" fill="${bodyShade}" stroke="${stroke}" stroke-width="4.5"/>
          <path d="M 33 80 C 35 66 40 58 43 52 L 57 52 C 60 58 65 66 67 80 Z" fill="${body}" stroke="${stroke}" stroke-width="4.5" stroke-linejoin="round"/>
          <rect x="35" y="47" width="30" height="8" rx="4" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          <circle cx="50" cy="34" r="14.5" fill="${body}" stroke="${stroke}" stroke-width="4.5"/>
          ${style === 'classic' ? `
            <circle cx="45" cy="34" r="2.2" fill="${detailStroke}"/>
            <circle cx="55" cy="34" r="2.2" fill="${detailStroke}"/>
            <path d="M 47 39 Q 50 42 53 39" fill="none" stroke="${detailStroke}" stroke-width="2" stroke-linecap="round"/>
          ` : extraDetail(34)}
        </g>
      </svg>`;

    case 'r':
      return `<svg viewBox="0 0 100 100" class="${cls}" aria-label="Torre">
        <g>
          <rect x="19" y="80" width="62" height="10" rx="4" fill="${bodyShade}" stroke="${stroke}" stroke-width="4.5"/>
          <path d="M 27 80 L 30 37 L 70 37 L 73 80 Z" fill="${body}" stroke="${stroke}" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M 21 37 L 21 14 L 34 14 L 34 24 L 43 24 L 43 14 L 57 14 L 57 24 L 66 24 L 66 14 L 79 14 L 79 37 Z" fill="${body}" stroke="${stroke}" stroke-width="4.5" stroke-linejoin="round"/>
          <rect x="26" y="33" width="48" height="8" rx="3" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          <path d="M 41 80 L 41 62 A 9 9 0 0 1 59 62 L 59 80 Z" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          ${style === 'classic' ? `
            <line x1="34" y1="49" x2="46" y2="49" stroke="${detailStroke}" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>
            <line x1="55" y1="49" x2="66" y2="49" stroke="${detailStroke}" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>
          ` : extraDetail(50)}
        </g>
      </svg>`;

    case 'n':
      return `<svg viewBox="0 0 100 100" class="${cls}" aria-label="Cavall">
        <g>
          <rect x="19" y="80" width="62" height="10" rx="5" fill="${bodyShade}" stroke="${stroke}" stroke-width="4.5"/>
          <path d="M 38 18 C 22 28 17 48 22 72 L 36 72 C 33 54 36 38 45 25 Z" fill="${acc}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/>
          <path d="M 27 80 C 26 60 30 43 38 30 L 37 13 L 49 21 C 57 19 66 23 73 31 L 83 45 C 86 50 82 57 75 58 L 62 56 C 58 63 63 72 72 80 Z" fill="${body}" stroke="${stroke}" stroke-width="4.5" stroke-linejoin="round"/>
          <circle cx="58" cy="34" r="3.6" fill="${detailStroke}"/>
          <circle cx="74" cy="48" r="2.2" fill="${detailStroke}"/>
          <path d="M 65 51 Q 71 53 76 50" fill="none" stroke="${detailStroke}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M 32 72 L 68 72" stroke="${acc}" stroke-width="4.5" stroke-linecap="round"/>
          ${style === 'pirates' ? `<line x1="46" y1="26" x2="68" y2="38" stroke="#111827" stroke-width="3"/><circle cx="58" cy="34" r="4.8" fill="#111827"/>` : ''}
        </g>
      </svg>`;

    case 'b':
      return `<svg viewBox="0 0 100 100" class="${cls}" aria-label="Alfil">
        <g>
          <rect x="21" y="80" width="58" height="10" rx="5" fill="${bodyShade}" stroke="${stroke}" stroke-width="4.5"/>
          <path d="M 30 80 C 33 65 39 58 41 53 L 59 53 C 61 58 67 65 70 80 Z" fill="${body}" stroke="${stroke}" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M 50 18 C 31 28 29 49 38 56 L 62 56 C 71 49 69 28 50 18 Z" fill="${body}" stroke="${stroke}" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M 41 31 L 60 47" stroke="${acc}" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M 41 31 L 60 47" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>
          <rect x="34" y="53" width="32" height="7" rx="3.5" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          <circle cx="50" cy="13" r="7.5" fill="${acc}" stroke="${stroke}" stroke-width="4"/>
          ${extraDetail(68)}
        </g>
      </svg>`;

    case 'q':
      return `<svg viewBox="0 0 100 100" class="${cls}" aria-label="Reina">
        <g>
          <rect x="17" y="80" width="66" height="10" rx="5" fill="${bodyShade}" stroke="${stroke}" stroke-width="4.5"/>
          <path d="M 24 80 L 14 31 L 33 50 L 38 22 L 50 47 L 62 22 L 67 50 L 86 31 L 76 80 Z" fill="${body}" stroke="${stroke}" stroke-width="4.5" stroke-linejoin="round"/>
          <circle cx="14" cy="27" r="6" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          <circle cx="38" cy="18" r="6.5" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          <circle cx="62" cy="18" r="6.5" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          <circle cx="86" cy="27" r="6" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          <polygon points="50,51 57,60 50,69 43,60" fill="${acc}" stroke="${stroke}" stroke-width="3"/>
          <rect x="25" y="71" width="50" height="8" rx="4" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          ${extraDetail(58)}
        </g>
      </svg>`;

    case 'k':
      return `<svg viewBox="0 0 100 100" class="${cls}" aria-label="Rei">
        <g>
          <rect x="44" y="5" width="12" height="29" rx="4" fill="${acc}" stroke="${stroke}" stroke-width="4"/>
          <rect x="34" y="12" width="32" height="11" rx="4" fill="${acc}" stroke="${stroke}" stroke-width="4"/>
          <rect x="17" y="80" width="66" height="10" rx="5" fill="${bodyShade}" stroke="${stroke}" stroke-width="4.5"/>
          <path d="M 24 80 C 16 58 17 34 34 34 C 42 34 46 38 50 42 C 54 38 58 34 66 34 C 83 34 84 58 76 80 Z" fill="${body}" stroke="${stroke}" stroke-width="4.5" stroke-linejoin="round"/>
          <line x1="50" y1="42" x2="50" y2="71" stroke="${detailStroke}" stroke-width="3.5" stroke-linecap="round"/>
          <rect x="24" y="70" width="52" height="9" rx="4" fill="${acc}" stroke="${stroke}" stroke-width="3.5"/>
          <circle cx="34" cy="54" r="4" fill="${acc}" stroke="${stroke}" stroke-width="2.5"/>
          <circle cx="66" cy="54" r="4" fill="${acc}" stroke="${stroke}" stroke-width="2.5"/>
          ${extraDetail(56)}
        </g>
      </svg>`;

    default:
      return '';
  }
}
