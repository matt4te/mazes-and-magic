// Who you can play, and who you've picked. No Phaser here, so a run can remember its hero. Their drawings are in src/sprites.ts.
import { Friend, FRIENDS, friendInfo, rescued } from './friend';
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

// What each hero does that nobody else can, in one line (approved by Matt). The rescued ones' are in src/friend.ts, with a longer note.
// The rules themselves are where they happen: `this.hero` in MazeScene, fightPerks() and bossSpoils() in src/run.ts.
type HeroInfo = { name: string; text: string; perk: string };
const INFO: Record<(typeof HEROES)[number], HeroInfo> = {
  wizard: { name: 'Wizard', text: '#d5d5e2', perk: 'Starts with a card reroll, and gains one for each boss he beats.' },
  broomRider: { name: 'Broom Rider', text: '#b3b7ff', perk: 'Dodges the first hit in the maze every 3 floors.' },
  emberRogue: { name: 'Ember Rogue', text: '#ff9a6b', perk: 'Starts every floor with a lit torch, and her torches last 10 swipes longer.' },
  moonGirl: { name: 'Moon Girl', text: '#ffe9a0', perk: 'Her first spell on each floor is free.' },
};
const isFriend = (hero: Hero): hero is Friend => FRIENDS.some((f) => f === hero);
export const heroInfo = (hero: Hero): HeroInfo => (isFriend(hero) ? friendInfo(hero) : INFO[hero]);

/** Who a run saved before heroes had perks was being played by: whoever was picked, except that Petra couldn't be swapped in or out. */
export const heroThen = (began: Hero | undefined, picked = savedHero()): Hero => (began === 'petra' ? began : picked !== 'petra' ? picked : (began ?? 'wizard'));
/** Someone you can still play. A backup code or "forget" can take a hero away while their run is saved. */
export const playable = (hero: Hero) => (hero === savedHero() || heroes().includes(hero) ? hero : savedHero());
