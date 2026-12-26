// Foggy, a rogue at home among traps. TODO, all of it is a stand-in: his lines, his drawing, his show (src/shows/foggy.ts) and his moment (src/introduce.ts).
import type { DeedInfo } from './hero';

export const foggy: DeedInfo = {
  deed: 'traps',
  need: 10,
  comes: 'then',
  draft: true,
  name: 'Foggy',
  color: 0x8f9bb3,
  text: '#c3cde0',
  line: '"(Foggy\'s line)"',
  perk: 'Traps don\'t affect him.',
  near: 'shimmer',
  sprite: {
    finish: 'outline',
    palette: { c: '#8f9bb3', C: '#5c667d', y: '#e9f2ff', s: '#f2c29b', d: '#cfd6dd', b: '#8a5632', k: '#241f1a' },
    rows: [
      '................',
      '.....cccccc.....',
      '....cccccccc....',
      '...ccCCCCCCcc...',
      '...cCyCCCyCCc...',
      '...cCCCCCCCCc...',
      '....cCCCCCCc....',
      '...cccccccccc...',
      '..ccccCCCCcccc..',
      '..cCccCCCCccCc..',
      '..s.ccbbbbcc.s..',
      '..d.cccCCccc.d..',
      '..d.ccCCCCcc.d..',
      '....ccC..Ccc....',
      '....kk....kk....',
      '................',
    ],
  },
};
