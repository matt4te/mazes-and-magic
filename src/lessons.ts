// Who remembers which spell. Only the table: src/remembered.ts says which ones you have. It imports nothing that runs, so scripts/sim.ts can use it.
// Matt approved the words; docs/LORE.md has them too. src/rememberCard.ts shows them.
import type { BossKey } from './battle';
import type { Found } from './heroes';
import type { Spell } from './spells';

export type Lesson = { spells: Spell[]; line: string };

export const BY_BOSS: Partial<Record<BossKey, Lesson>> = {
  // Three, since the slot he opens asks you to pick from three cards.
  goblinKing: { spells: ['blink', 'lightning', 'gust'], line: 'With the goblins quiet, people start talking again. Between them, they remember three spells.' },
  spiderQueen: { spells: ['thorns'], line: 'Under her webs, the brambles are still alive. Someone remembers how to make them grow.' },
  lurker: { spells: ['hex'], line: 'Now that nobody fears the dark, someone remembers how to confuse what lives in it.' },
  skeletonWarrior: { spells: ['banish'], line: 'The gravedigger remembers the words that keep the dead lying down.' },
  forgeGolem: { spells: ['ember'], line: 'The smith finds one coal still warm, and remembers what else fire can do.' },
  wraith: { spells: ['drain'], line: 'After a good night\'s sleep, the healer remembers a spell she had been too scared to say aloud.' },
  mirrorWitch: { spells: ['decoy'], line: 'Your reflection shows you one last trick: how to be in two places.' },
};
export const BY_HERO: Partial<Record<Found, Lesson>> = {
  moonGirl: { spells: ['flare'], line: '"The moon taught me this one.\nIt\'s only borrowed, but it\'s bright."' },
  petra: { spells: ['quake'], line: '"Hit the floor. Really hard.\nThat\'s it. That\'s the spell."' },
  moose: { spells: ['tame'], line: '"Just freaking even stare until they do what you want. I don\'t freaking even blink. Works on every stinking human."' },
  nib: { spells: ['swap'], line: '"My best trade. You stand there,\nthey stand here. No refunds."' },
  fojo: { spells: ['recall'], line: '"First rule of breaking in:\nknow your way out."' },
};

export const bossLesson = (boss: BossKey): Lesson | undefined => BY_BOSS[boss];
export const heroLesson = (who: Found): Lesson | undefined => BY_HERO[who];
