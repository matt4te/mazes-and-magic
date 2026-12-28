// Strange floors: now and then a floor has a twist, named as you arrive. No Phaser here: this says which floors, and how each
// one is explained. How they play is in MazeScene.
import { LAST_FLOOR } from './battle';
import { shuffle } from './seed';
import { askedStrange } from './store';

export type Strange = 'dark' | 'rats' | 'market' | 'lantern' | 'payday' | 'silence' | 'wild' | 'frozen' | 'flood' | 'restless' | 'brawl';

/** What a stall at the goblin market can sell. */
export type Bargain = 'heart' | 'shield' | 'scroll' | 'brew' | 'watch' | 'kit';

/** What only the goblin market sells, one at each stall: a stolen relic with a curse, a mystery sack, and a spell rank for a heart. */
export type Rare = 'relic' | 'sack' | 'blood';
export const RARES: Rare[] = ['relic', 'sack', 'blood'];
export const RELIC_PRICE = 10;
export const STOLEN_CURSE = 2; // floors to clear until its curse lifts
export const MYSTERY_PRICE = 6;
export const MYSTERY_GOLD = 12;
const SACK_BAD = 0.25; // how often a looter jumps out with your gold
export type SackPrize = 'gold' | 'shield' | 'charges' | 'card';
const SACK_PRIZES: SackPrize[] = ['gold', 'shield', 'charges', 'card'];
/** What's in the sack: a looter, or one of the prizes you can use. The same for the same `dice`. */
export function openSack(dice: () => number, useful: (p: SackPrize) => boolean): SackPrize | 'looter' {
  const bad = dice() < SACK_BAD;
  const prizes = shuffle([...SACK_PRIZES], dice).filter(useful);
  return bad ? 'looter' : (prizes[0] ?? 'gold');
}

/** Rolled once for each floor and saved, so a reload can't change it. `last`: the one you met most recently, which won't come up twice in a row. `done`: the rat king is dead and has paid, so a reload doesn't bring him back. `deal`: everything the goblin market could sell, in the order it's offered. `spent`: the specials you've had there, saved at once. */
export type StrangeSpot = { floor: number; kind: Strange | null; last?: Strange; done?: boolean; deal?: Bargain[]; spent?: Rare[] };

/** `from` and `to`: the floors it can be on. */
type StrangeInfo = { key: Strange; from: number; to: number; name: string; icon: string; text: string; hint: string; about: string };
export const STRANGE: StrangeInfo[] = [
  { key: 'lantern', from: 4, to: 9, name: 'Lantern night', icon: 'lantern', text: '#ffe29a', hint: 'No fog tonight. Everyone is out!', about: 'There is no fog, so you see the whole floor from the start. But half again as many monsters live here.' },
  { key: 'payday', from: 4, to: 9, name: 'Payday', icon: 'goldSack', text: '#ffd166', hint: 'Only looters here, with full pockets!', about: 'Only looters live here, and each one drops double gold.' },
  { key: 'wild', from: 4, to: 9, name: 'Wild magic', icon: 'orb', text: '#d9a6ff', hint: 'Every kill charges your spells!', about: 'Every kill gives a charge to each of your spells. But twice as many monsters live here.' },
  { key: 'frozen', from: 4, to: 9, name: 'Frozen over', icon: 'iceFloor', text: '#a9ecf7', hint: 'Ice everywhere. Mind your feet!', about: 'Nearly the whole floor is ice, so you slide past openings unless you swipe before them. You always stop on a patch of bare floor. Lines of coins lie on the ice.' },
  { key: 'flood', from: 4, to: 9, name: 'Flooded', icon: 'waterFloor', text: '#8fc4ff', hint: 'The water is rising!', about: 'Water spreads from where you start, and slows you down as you wade. Monsters too. Coins float in on it, one at a time. Leave early, or stay for more.' },
  { key: 'dark', from: 11, to: LAST_FLOOR, name: 'Pitch dark', icon: 'torch', text: '#aebcff', hint: 'You can barely see. Kills pay double here!', about: 'You see only 2 steps, and forget the way behind you. Kills pay double gold and XP, and there are more torches.' },
  { key: 'rats', from: 11, to: LAST_FLOOR, name: 'Rat king\'s nest', icon: 'ratKing', text: '#e3b7a0', hint: 'Rats, rats, rats... and their king', about: 'Only rats live here, and they bring their king the gold they take. He falls on the third hit, whatever hits him. After each one he runs and calls two more rats. Kill him to get your gold back and two prizes, or just leave.' },
  { key: 'restless', from: 11, to: LAST_FLOOR, name: 'Restless dead', icon: 'ghost', text: '#bfefff', hint: 'Nothing stays dead tonight.', about: 'Whatever you kill comes back once, as a ghost. Kill the ghost with a spell and it pays as much again. Banish still sends them away for good.' },
  { key: 'brawl', from: 11, to: LAST_FLOOR, name: 'Brawl', icon: 'goblin', text: '#ffb066', hint: 'They\'re fighting each other!', about: 'There are more monsters, and they fight each other when they meet. You can see the fights through the fog. The loser drops its gold on the floor for you to pick up. While two are fighting, you can hit either one for free.' },
  { key: 'market', from: 7, to: LAST_FLOOR, name: 'Goblin market', icon: 'hawker', text: '#a5f58c', hint: 'Bargains! But watch your purse', about: 'Three goblin stalls stand in dead ends. They all sell the same three things at half price, picked from what you can use. Each also has one special of its own, with a catch. Only goblins and looters live here, more than usual, and each hit from one also costs you 3 gold.' },
];
const QUIET = 'So quiet... Few monsters here, and poor ones';
/** Never rolled, and the help doesn't tell: it's only behind a door where the stairs split (src/fork.ts). */
const SILENCE: StrangeInfo = { key: 'silence', from: 0, to: 0, name: 'Silence', icon: 'door', text: '#dfe3f5', hint: QUIET, about: QUIET };
export const strangeInfo = (key: Strange) => [...STRANGE, SILENCE].find((s) => s.key === key)!;
const isRolled = (key: unknown): key is Strange => STRANGE.some((s) => s.key === key);
const isStrange = (key: unknown): key is Strange => isRolled(key) || key === 'silence';

const EARLY = 0.33; // on floors 4 to 9 with nothing else going on, which makes about one a run
const LATE = 0.45; // and from 11 on, about two
const LATE_FROM = 11;
/** The ones a floor can have. A link that names one can put it anywhere from floor 4. */
const on = (floor: number) => STRANGE.filter((s) => floor >= s.from && floor <= s.to);
const FIRST = Math.min(...STRANGE.map((s) => s.from));

/** What's strange about this floor: from the save if it's for this floor, or else a new roll. `avoid`: floors with a big thing of their own. */
export function strangeFor(floor: number, was: StrangeSpot | undefined, avoid: number[]): StrangeSpot {
  const last = [was?.kind, was?.last].find(isRolled);
  if (floor < FIRST || floor > LAST_FLOOR) return { floor, kind: null, last }; // never past the last normal floor
  if (was?.floor === floor) return { ...was, kind: isStrange(was.kind) ? was.kind : null, last: isRolled(was.last) ? was.last : undefined };
  if (askedStrange !== null) return { floor, ...twist(STRANGE.find((s) => s.key === askedStrange)?.key ?? rollStrange(floor, last)), last };
  const justHad = was?.floor === floor - 1 && isRolled(was.kind);
  return { floor, ...twist(justHad || avoid.includes(floor) || Math.random() >= (floor < LATE_FROM ? EARLY : LATE) ? null : rollStrange(floor, last)), last };
}

// The stalls offer one of the big things, and two of the others.
const BIG: Bargain[] = ['scroll', 'brew'];
const SMALL: Bargain[] = ['heart', 'shield', 'watch', 'kit'];
const shuffled = <T>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
/** What a floor of this kind needs. */
export const twist = (kind: Strange | null): Pick<StrangeSpot, 'kind' | 'deal'> => (kind === 'market' ? { kind, deal: [...shuffled(BIG), ...shuffled(SMALL)] } : { kind });

const STOCK = 3;
/** What the stalls have now: all you've bought, then what you can use, up to three things. A save from before they looked at you has only three in its deal. */
export function stockOf(deal: Bargain[], sold: Bargain[], useful: (b: Bargain) => boolean): Bargain[] {
  const stock = [...sold];
  const rest = [...new Set([...deal, ...BIG, ...SMALL])].filter((b) => !sold.includes(b) && useful(b));
  for (const b of rest) if (stock.length < STOCK && !(BIG.includes(b) && stock.some((s) => BIG.includes(s)))) stock.push(b);
  return stock;
}

/** Whether any of them can be on this floor. */
export const canBeStrange = (floor: number) => on(floor).length > 0;
/** One that fits this floor, and not the last one again. */
export function rollStrange(floor: number, last?: Strange): Strange | null {
  const all = on(floor);
  const others = all.filter((s) => s.key !== last);
  const from = others.length ? others : all;
  return from.length ? from[Math.floor(Math.random() * from.length)].key : null;
}
