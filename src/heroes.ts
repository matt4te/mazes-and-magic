// Who you can play, and who you've picked. No Phaser here, so a run can remember its hero. Their drawings are in src/sprites.ts.
import { ASKED_JOIN, Deed, DEED_HEROES, DeedHero, deedInfo, isDeedHero, reached } from './deeds';
import { Friend, FRIENDS, friendInfo, keepOrder, keptOrder, NOTED_KEY, noteOrder, rescued, RESCUED_KEY, WELCOMED_KEY, welcomed } from './friend';
import { loadRun } from './run'; // which imports this too: only use it inside functions
import { askedHero, askedTell, practising, store } from './store';

export const HEROES = ['wizard', 'broomRider', 'emberRogue', 'moonGirl'] as const; // the title screen has its own order: heroPages()
export type Hero = (typeof HEROES)[number] | DeedHero | Friend;
export const HERO_KEY = 'mm.hero';

const isFriend = (hero: Hero): hero is Friend => FRIENDS.some((f) => f === hero);

// Two of them only join once the boss of this floor has fallen. Until then nothing may hint at them.
// `line` is what they say when they do (src/introduce.ts), one box or several, approved by Matt word for word. `near`: heard as they walk onto the title screen.
export type BossHero = 'emberRogue' | 'moonGirl';
export const JOINING: Record<BossHero, { floor: number; line: string | string[]; near: 'torch' | 'shimmer' }> = {
  emberRogue: {
    floor: 15,
    line: [
      '"You put his fire out.\nLucky for you, I kept a spark."',
      '"I\'m the best thief there is. Then someone stole the dawn, and it wasn\'t me. I took that personally."',
      '"So I came down to steal it back. The Golem caught me and threw me in his furnace. Joke\'s on him. I like it warm."',
      '"Next time, take me along.\nI bring my own light."',
    ],
    near: 'torch',
  },
  moonGirl: {
    floor: 3,
    line: [
      '"You got the king?\nI\'ve been tracking him for three nights.\nWell. It\'s all one night now."',
      '"I\'m Sitka. I hunt by moonlight.\nSince the dawn was stolen, the moon hasn\'t had a single night off."',
      '"She\'s tired. So am I.\nSo now I\'m hunting whoever took the sun."',
      '"Take me along. I don\'t miss.\nJust don\'t ask about the stag."',
    ],
    near: 'shimmer',
  },
};
export const BOSS_HEROES = Object.keys(JOINING) as BossHero[];
/** Everyone but the two you start with. */
export type Found = BossHero | DeedHero | Friend;
/** Those who join by themselves, rather than being rescued. */
export type Joiner = BossHero | DeedHero;
export const isFound = (hero: Hero): hero is Found => isFriend(hero) || isDeedHero(hero) || BOSS_HEROES.some((h) => h === hero);

const listed = (key: string) => (store.get(key) ?? '').split(',').filter(Boolean);
const list = (key: string, who: string) => !listed(key).includes(who) && store.set(key, [...listed(key), who].join(','));

const JOINED_KEY = 'mm.joined';
const joined = (h: Joiner) => listed(JOINED_KEY).includes(h);
/** Whether someone is still to join once this floor's boss has fallen. */
export const waitsBehind = (floor: number) => BOSS_HEROES.some((h) => JOINING[h].floor === floor && !joined(h));
export function join(h: Joiner) {
  if (joined(h)) return;
  list(JOINED_KEY, h);
  noteOrder(h);
}

const INTRODUCED_KEY = 'mm.introduced'; // whose introduction you've seen. Not in the backup code
export const introduced = (h: Joiner) => listed(INTRODUCED_KEY).includes(h);
export const noteIntroduced = (h: Joiner) => list(INTRODUCED_KEY, h);
const MOST_MET = 1;
/** Whether a run that has met these new heroes has room to meet this one: one a run, so they come at a pace. */
export const roomFor = (h: Found, met: Found[]) => met.length < MOST_MET || met.includes(h);
/** Call as a boss falls: who joins, if their introduction is still to come. Practice always shows it. Someone there's no room for waits for another run. */
export function joinsAfter(floor: number, met: Found[]): BossHero | undefined {
  const h = BOSS_HEROES.find((h) => JOINING[h].floor === floor);
  if (!h || !roomFor(h, met)) return undefined;
  join(h);
  return practising || !introduced(h) ? h : undefined;
}

// The others who join by themselves come for something you've done often enough (src/deeds.ts). Nothing may hint at them before they do.
let cameHere = false; // on a practice link that asks for one
/** Whether they can introduce themselves now: you've done enough, and this run has room for them. If it hasn't, they wait for another run.
 *  Someone whose introduction was cut short, by closing the app, comes again. */
export function mayJoin(who: DeedHero, met: Found[], playing: Hero) {
  if (!reached(who) || (!practising && !roomFor(who, met))) return false; // a link that asks for one always gets them
  return practising ? who === ASKED_JOIN && !cameHere : !deedInfo(who).draft && who !== playing && !(joined(who) && introduced(who));
}
/** Who comes right after this deed, if anyone. */
export const cameFor = (deed: Deed, met: Found[], playing: Hero) => DEED_HEROES.find((h) => deedInfo(h).deed === deed && deedInfo(h).comes === 'then' && mayJoin(h, met, playing));
/** They're about to say their line: from here on they're one of yours. */
export function joinNow(who: DeedHero) {
  cameHere = true;
  join(who);
}
export const deedHeroes = () => DEED_HEROES.filter(joined);

/** Everyone you can play: those above who have joined, then the lost heroes you've rescued. */
export const heroes = (): Hero[] => [...firstHeroes(), ...deedHeroes(), ...rescued()];
export const firstHeroes = () => HEROES.filter((h) => !isFound(h) || joined(h as BossHero));

/** Everyone who has joined, the newest last. */
export function foundOrder(): Found[] {
  const here = heroes().filter(isFound);
  // From before the order was kept, all there is to go by is who walked in on the title screen first, and then who joined first.
  const order = [...keptOrder(), ...welcomed(), ...listed(JOINED_KEY), ...rescued()];
  return [...new Set(order)].filter((h): h is Found => here.some((f) => f === h));
}
/** Call before the game starts, so whoever joins next counts as newer than everyone already here. */
export const settleOrder = () => keepOrder(foundOrder());

export const PAGE = 4; // portraits on a page of the title screen
/** The title screen's pages, without those in `leaveOut`. The first has the two you start with and the newest to join; everyone else follows, the newest first. */
export function heroPages(leaveOut: Hero[] = []): Hero[][] {
  const all = [...heroes().filter((h) => !isFound(h)), ...foundOrder().reverse()].filter((h) => !leaveOut.includes(h));
  return Array.from({ length: Math.ceil(all.length / PAGE) }, (_, i) => all.slice(i * PAGE, (i + 1) * PAGE));
}
/** Those the title screen hasn't shown yet, the newest last. */
export const newcomers = (): Found[] => foundOrder().filter((h) => !welcomed().includes(h));
/** What you hear as they walk in. */
export const nearSound = (h: Found) => (isFriend(h) ? friendInfo(h).sounds.near : isDeedHero(h) ? deedInfo(h).near : JOINING[h].near);

// &hero=petra on a practice link. Wick is left out: the link mustn't give him away.
const ASKED = ([...HEROES, ...DEED_HEROES, 'petra', 'moose', 'gibbz'] as Hero[]).find((h) => h.toLowerCase() === askedHero?.toLowerCase());

/** For &tell=petra on a practice link: whose story to show. Not Wick's, for the same reason. */
export const TELLING = ([...BOSS_HEROES, ...DEED_HEROES, 'petra', 'moose', 'gibbz'] as Found[]).find((h) => h.toLowerCase() === askedTell?.toLowerCase());

/** The hero picked on the title screen (saved between visits). */
export function savedHero(): Hero {
  if (ASKED) return ASKED;
  const v = localStorage.getItem(HERO_KEY);
  // One who hasn't joined can still be playing a run from before the reset: see settleHero().
  return [...HEROES, ...deedHeroes(), ...rescued(), ...finishing()].find((h) => h === v) ?? 'wizard';
}
/** Back to the wizard, if the one picked can't start a new run. */
export function settleHero() {
  if (!ASKED && !heroes().includes(savedHero())) localStorage.setItem(HERO_KEY, 'wizard');
}

// What each hero does that nobody else can, in one line (approved by Matt). The rescued ones' are in src/friend.ts, with a longer note, and those who come for a deed have theirs in src/deeds/.
// The rules themselves are where they happen: `this.hero` in MazeScene, fightPerks() and bossSpoils() in src/run.ts.
type HeroInfo = { name: string; text: string; perk: string };
const INFO: Record<(typeof HEROES)[number], HeroInfo> = {
  wizard: { name: 'Wisened Wizard', text: '#d5d5e2', perk: 'Starts with a card reroll, and gains one for each boss he beats.' },
  broomRider: { name: 'Lil\' Witch', text: '#b3b7ff', perk: 'Dodges the first hit in the maze every 3 floors.' },
  emberRogue: { name: 'Ember Rogue', text: '#ff9a6b', perk: 'Starts every floor with a lit torch. His torches last 10 swipes longer, and each kill adds 3.' },
  moonGirl: { name: 'Sitka', text: '#cfe0f8', perk: 'Her first spell on each floor is free.' },
};
export const heroInfo = (hero: Hero): HeroInfo => (isFriend(hero) ? friendInfo(hero) : isDeedHero(hero) ? deedInfo(hero) : INFO[hero]);

/** How this hero plays, if that takes more than a line and you haven't been told yet. */
export function unreadNote(who: Hero) {
  if (!isFriend(who) && !isDeedHero(who)) return null;
  const { note } = isFriend(who) ? friendInfo(who) : deedInfo(who);
  return note && !listed(NOTED_KEY).includes(who) ? { who, note } : null;
}
export const readNote = (who: Hero) => list(NOTED_KEY, who);

/** Who a run saved before heroes had perks was being played by: whoever was picked, except that Petra couldn't be swapped in or out. */
export const heroThen = (began: Hero | undefined, picked = savedHero()): Hero => (began === 'petra' ? began : picked !== 'petra' ? picked : (began ?? 'wizard'));
/** Someone who can go on with their run. "Forget" can take a lost hero away while it's saved. */
export const playable = (hero: Hero) => (hero === savedHero() || !isFriend(hero) || rescued().includes(hero) || finishing().includes(hero) ? hero : savedHero());

// ---- Starting over with the heroes, once for everyone (asked for by Matt on 2026-12-24) ----

const RESET_KEY = 'mm.heroReset'; // how many of these this browser has had
const RESET = '1';
const FINISHING_KEY = 'mm.finishing'; // lost heroes who were playing a saved run at the time, and may finish it
const finishing = () => FRIENDS.filter((f) => listed(FINISHING_KEY).includes(f));

/** Call before the game starts. Everyone but the first two has to be found again; shards, upgrades, wins, records and saved runs stay. */
export function resetHeroes() {
  if (store.get(RESET_KEY) === RESET) return;
  const playing = [loadRun(), loadRun(true)].flatMap((run) => (run ? [run.hero] : [])); // before anyone is gone, or the run would change hands
  store.set(FINISHING_KEY, playing.filter(isFriend).join(','));
  for (const key of [JOINED_KEY, INTRODUCED_KEY, RESCUED_KEY, WELCOMED_KEY, NOTED_KEY, 'mm.shown']) store.remove(key);
  keepOrder([]);
  store.set(RESET_KEY, RESET);
}
