// Nib, the treasure goblin, once he's tired of running. His half price is in cost() and pay() in MazeScene; the tag in the shops is src/bargain.ts.
import type { DeedInfo } from './hero';

/** His price, rounded up like the goblin market's. */
export const halved = (price: number) => Math.ceil(price / 2);

/** Only treasure goblins caught on this floor or deeper count for him, or he'd be the first hero to join. */
export const GOBLIN_FLOOR = 10;

export const nib: DeedInfo = {
  deed: 'goblins',
  need: 5,
  comes: 'then',
  name: 'Nib',
  color: 0x2fa89a,
  text: '#7fe3d2',
  line: [
    '"You again? Stop. Stop!\nI can\'t run another step."',
    '"Name\'s Nib. I had a market stall.\nOpen every morning, until somebody\nstole the morning."',
    '"So I hid down here with my gold.\nBut everyone who comes down sees\na goblin with a sack, and gives\nchase. I haven\'t sat down since."',
    '"My cousins can have the sack.\nYou get the morning back,\nand I\'ll do the haggling."',
  ],
  perk: 'His first purchase on each floor is half price.',
  note: 'The first thing you pay gold for on each floor costs half, rounded up, whoever sells it. Every shop shows whether you\'ve used it yet, so save it for something dear.',
  near: 'coin',
  // The treasure goblin's face, skin and cap. No sack: he stands up straight, in a teal coat, with a price tag on his cap.
  sprite: {
    finish: 'outline',
    palette: { g: '#f2c53d', G: '#c08a1e', e: '#2b1a10', w: '#fff6d8', c: '#c23a4b', C: '#8a2436', v: '#2fa89a', V: '#1d6f70', l: '#6fdccb', y: '#fff3a0', t: '#ffffff', T: '#b9c4d6', k: '#3b2a1a' },
    rows: [
      '........ccc.....',
      'tttt..cccccc....',
      'tCCttkccccccc...',
      'TTTT.cccccccc...',
      '.....CCCCCCCCC..',
      '.Gg..gggggggg.g.',
      '.GggggggeggeggG.',
      '..Gggggggggggg..',
      '....gggGwwwwg...',
      '.....GgggGGg....',
      '....lvvwwwvv....',
      '...lvvvvyvvvv...',
      '..ggVvvvvvvVgg..',
      '....VvvvyvvV....',
      '.....gg..gg.....',
      '....kkk..kkk....',
    ],
  },
};
