// Guided paths of the home page: ordered stages, each with a few short steps.
// A step is 'v:' + video id, 'l:' + lesson id, 'p:' + puzzle id or 'g:' + mascot id (finish a game).
// What the child has already done counts in both paths.

export const PATHS = {
  zero: {
    emoji: '🌱',
    title: 'Començo de zero',
    desc: 'Encara no sé jugar a escacs',
    stages: [
      { icon: '🏁', title: 'El tauler', steps: ['v:vid-tauler'] },
      { piece: 'r', title: 'La Torre', steps: ['v:vid-torre', 'l:les-torre-1'] },
      { piece: 'b', title: 'L\'Alfil', steps: ['v:vid-alfil', 'l:les-alfil-1'] },
      { piece: 'q', title: 'La Reina', steps: ['v:vid-reina', 'l:les-reina-1'] },
      { piece: 'n', title: 'El Cavall', steps: ['v:vid-cavall', 'l:les-cavall-1'] },
      { piece: 'p', title: 'El Peó', steps: ['v:vid-peo', 'l:les-peo-1'] },
      { piece: 'k', title: 'El Rei', steps: ['v:vid-rei', 'l:les-rei-1'] },
      { icon: '💥', title: 'Capturar', steps: ['l:les-captura-1', 'p:puz-7', 'p:puz-8'] },
      { icon: '🏆', title: 'Escac i mat', steps: ['p:puz-5', 'p:puz-1', 'p:puz-2'] },
      { icon: '🐣', title: 'Primera partida', steps: ['g:pollet'] },
    ],
  },
  base: {
    emoji: '🚀',
    title: 'Ja en sé una mica',
    desc: 'Ja sé com es mouen les peces',
    stages: [
      { icon: '💪', title: 'Escalfament', steps: ['l:les-captura-1', 'l:les-laberint'] },
      { icon: '🏰', title: 'El Rei segur', steps: ['v:vid-rei', 'v:vid-enroc', 'p:puz-5'] },
      { icon: '💥', title: 'Bones captures', steps: ['p:puz-7', 'p:puz-8'] },
      { icon: '🎯', title: 'Mat en una', steps: ['p:puz-1', 'p:puz-2', 'p:puz-4'] },
      { icon: '⚔️', title: 'La forquilla', steps: ['v:vid-forquilla', 'l:les-forquilla', 'p:puz-3', 'p:puz-9'] },
      { icon: '👑', title: 'Coronar', steps: ['l:les-gran-final', 'p:puz-10'] },
      { icon: '🏆', title: 'Mats de campió', steps: ['p:puz-6', 'p:puz-11', 'p:puz-12'] },
      { icon: '🦊', title: 'La gran partida', steps: ['g:guineu'] },
    ],
  },
};

// What the voice says on the home page
export const PATH_VOICE = {
  choose: 'Per on comencem? Si encara no saps jugar a escacs, toca la planta. El coet és per als que ja saben com es mouen les peces.',
  follow: 'Toca el botó gran per continuar el teu camí!',
  done: 'Molt bé! Has acabat tot el camí!',
};
