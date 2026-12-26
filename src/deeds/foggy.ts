// Foggy, a rogue at home among traps: goggles that see through smoke, and a scarf like mist. His show is in src/shows/foggy.ts, how he joins in src/moments/foggy.ts,
// and what he can do in MazeScene, under `trapproof`.
import type { DeedInfo } from './hero';

export const foggy: DeedInfo = {
  deed: 'traps',
  need: 10,
  comes: 'then',
  name: 'Foggy',
  color: 0x8f9bb3,
  text: '#c3cde0',
  line: [
    '"That\'s one way to find a trap.\nI should know. I built it."',
    '"Foggy. I used to break into places.\nThen a wizard paid me to make one\nnobody could break into.\nGood gold. I never asked what for."',
    '"I went home and slept till morning.\nMorning never came."',
    '"So I\'m taking my traps back.\nThey won\'t hurt me. You, they like.\nLet me go first."',
  ],
  perk: 'Traps don\'t affect him.',
  note: 'Wall arrows and flame vents never hurt him. He walks right over raised spikes, and sees through smoke. Webs still catch him, and monsters still hurt him: so do their daggers and fireballs.',
  near: 'smoke',
  sprite: {
    finish: 'outline',
    palette: {
      h: '#eef3fb', H: '#a9b4c9', // hair
      s: '#f2c29b', S: '#cf9573',
      g: '#d9a03f', G: '#94622a', // his goggles
      l: '#6fe8ff', L: '#2c9cc4', W: '#ffffff',
      m: '#c3cde0', M: '#8f9bb3', // the scarf
      j: '#4d5674', J: '#333a55', // the jacket
      b: '#8a5632', k: '#241f1a', t: '#6d6076', T: '#51465a',
    },
    rows: [
      '......h..h......',
      '.....hhhhhh.....',
      '....hhhhhhhhh...',
      '...HhhHhhhhHh...',
      '...Hhhgghhggh...',
      '...GGgWlggWlg...',
      '...HHglLgglLg...',
      '....Hsggssggs...',
      '.mm..SsssSSs....',
      'mmMmmmmmmmmmm...',
      'M.MmMMMmmmMM....',
      '...jjjJMmJjj....',
      '..sjJjjMmjJjs...',
      '....jbbbbbbj....',
      '....ttT..ttT....',
      '...kkk...kkk....',
    ],
  },
};
