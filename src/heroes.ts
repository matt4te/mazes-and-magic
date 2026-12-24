// Who you can play, and who you've picked. No Phaser here, so a run can remember its hero. Their drawings are in src/sprites.ts.
import { Friend, rescued } from './friend';
import { askedHero } from './store';

export const HEROES = ['wizard', 'broomRider', 'emberRogue', 'moonGirl'] as const; // in the title screen's order
export type Hero = (typeof HEROES)[number] | Friend;
export const HERO_KEY = 'mm.hero';

/** Everyone you can play, in the title screen's order: those above, then the lost heroes you've rescued. */
export const heroes = (): Hero[] => [...HEROES, ...rescued()];

// &hero=petra on a practice link. Wick is left out: the link mustn't give him away.
const ASKED = ([...HEROES, 'petra', 'moose', 'gibbz'] as Hero[]).find((h) => h.toLowerCase() === askedHero?.toLowerCase());

/** The hero picked on the title screen (saved between visits). */
export function savedHero(): Hero {
  if (ASKED) return ASKED;
  const v = localStorage.getItem(HERO_KEY);
  return heroes().find((h) => h === v) ?? 'wizard';
}

/** The heroes with rules of their own can't be swapped in or out during a run. The rest only look different. */
export const ownRules = (hero: Hero) => hero === 'petra';
/** Who really plays this run, whoever is picked on the title screen now. */
export const heroOf = (hero: Hero, picked = savedHero()) => (hero !== picked && (ownRules(hero) || ownRules(picked)) ? hero : picked);
