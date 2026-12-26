// Sasha, a soldier who thinks with her stomach. For now she keeps close to the character she's named after: a name and look of her own come before the App Store (Matt).
// Her perk is in src/refill.ts.
import type { DeedInfo } from './hero';

export const sasha: DeedInfo = {
  deed: 'heals',
  need: 10,
  comes: 'then',
  name: 'Sasha',
  color: 0xa45fe0,
  text: '#d9a8ff',
  line: [
    '"Sasha, of the village guard.\nI watched over the granary, until\nthere was nothing in it to watch."',
    '"No dawn, no wheat. No wheat,\nno bread. These loaves are\nthe last ones anybody baked."',
    '"The others came down here for\nglory. I came down for breakfast.\nIt can\'t be breakfast until\nthere\'s a morning."',
    '"And you live on hearts?\nThat\'s no meal. I\'m coming along,\nand I\'m bringing the bread."',
  ],
  perk: 'Starts with bread and a potato. Hearts from refills and treasure count double.',
  note: 'Starts each run with bread and a potato in her bag, which take two of its slots. Each gives back 2 hearts, and so does every heart refill or heart from treasure. Clearing a floor gives her no more than anyone else, and nothing takes her past full hearts.',
  near: 'munch',
  // Purple hair in a thick plait, a blue scarf, a breastplate over a quilted coat, a loaf in her pack and another in her hand.
  sprite: {
    finish: 'outline',
    palette: {
      p: '#9a52d6', P: '#c98cff', q: '#6a329e', s: '#f2c29b', S: '#d99a72', e: '#3a1f5c', m: '#a8434f', o: '#7a2a38', w: '#ffffff',
      g: '#3568c0', G: '#5f9cf0', a: '#b9c4d8', A: '#eef4ff', d: '#7f8ba6', c: '#a8483c', C: '#cf6a52', D: '#74302c', y: '#ffd166',
      n: '#8a6238', N: '#b98a54', k: '#4a3028', b: '#d08a3e', B: '#f0b768', W: '#fff0cc',
    },
    rows: [
      '.Bb...PPppp.....',
      '.BWb.PPpppppp...',
      '..BbPPpppppppp..',
      '..BWpPppppppppp.',
      '..Bbpppsspsspp..',
      '.nnnpqsssssssq..',
      'nNNnpqsesssesq..',
      'nNNnpqsesssesq..',
      'nNNnPpsssmmss.BB',
      'nnnnpPgGGGGgg.Wb',
      'nNNnqpaAAaadAdBb',
      'nNNnPpaAaaadCssW',
      '.nnnqpDyDDyD..Bb',
      '....y.CCcCcc..b.',
      '......cc..cc....',
      '......kk..kkk...',
    ],
  },
};
