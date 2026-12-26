// Foggy, a rogue at home among traps: a blindfold he sees through better than most do without, and a long black coat. His show is in src/shows/foggy.ts, how he joins in src/moments/foggy.ts,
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
      h: '#f6f7ff', H: '#aab1d8', // hair
      s: '#f2c29b', S: '#cf9573',
      x: '#26233f', X: '#57507f', // the blindfold, and its tail behind him
      c: '#332c4d', C: '#1f1a30', v: '#7a62bd', // the coat, and its sheen
      l: '#6fe8ff', L: '#2c9cc4', W: '#ffffff', // his eyes, when you get to see them
      k: '#15121f',
    },
    rows: [
      '......h..hh.....',
      '..hh.hhh.hh..h..',
      '...hhhHhhhHhhh..',
      'hhhHhhHhhhHhhhh.',
      '.HhhHhhhHhhHhH..',
      '..xxxxxxxxxxx...',
      '.xxxXXxxxXXxx...',
      '.x.HsssssssS....',
      '....SsssSSs.....',
      '...vcccccvcc....',
      '...cccccCccc....',
      '..cvvcccCcvvc...',
      '..cccvvcCccvc...',
      '..scccccCcccs...',
      '....ccc.ccc.....',
      '...kkk...kkk....',
    ],
  },
};
