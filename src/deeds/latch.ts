// Latch, a chest with teeth and feet. He's the cursed chest you find once you've outlasted enough curses, and until he stands up nothing gives him away.
import type { DeedInfo } from './hero';

export const latch: DeedInfo = {
  deed: 'curses',
  need: 3,
  comes: 'called', // by tryChest() in MazeScene
  name: 'Latch',
  color: 0x8a5cc2,
  text: '#c4a8ff',
  line: [
    '"Most who open me lose a hand.\nRelax. You, I like."',
    '"Latch. The wizard needed a box\nto lock the dawn in,\nand he tried me first.\nIt was warm. I bit him."',
    '"So he stuffed me with curses\nand left me here as bait.\nMost who take one never\nwalk it off. You keep doing it."',
    '"Take me along. I owe him a bite.\nBut you opened a chest,\nso go on, reach in."',
  ],
  perk: 'Takes both prizes from a cursed chest. The curse still comes along.',
  near: 'rattle',
  // The wood, bands and lock of chestShut (src/sprites.ts), so that he's the same chest once he's up.
  sprite: {
    palette: { k: '#120d1c', m: '#8a5cc2', P: '#4a2b3f', p: '#6b3d52', e: '#8dff6a', K: '#1a3a12', D: '#2a0f24', w: '#fff7dc', W: '#f4ead2', r: '#e0506a', R: '#a82248', b: '#ffc65c', B: '#b5762a' },
    rows: [
      '..kkkkkkkkkkkk..',
      '.kmPPPPmmPPPPmk.',
      '.kmPppPmmPppPmk.',
      '.kmmmmmmmmmmmmk.',
      '.kWDDDDWWDDDDWk.',
      '.kDDwwwDDwwwDDk.',
      '.kDDwwkDDwwkDDk.',
      '.kDDDDDDDDDDDDk.',
      '.kWDWWDWWDrrrWk.',
      '.kmmmmmmmmrrrmk.',
      '.kmPPPeKKerrRmk.',
      '.kmPppeeeeppPmk.',
      '.kmmmmmmmmmmmmk.',
      '..kkkkkkkkkkkk..',
      '..bbb.....bbb...',
      '..BBBB....BBBB..',
    ],
  },
};
