// Heroes who join for something you've done often enough, over any number of runs: what's counted, and who for. No Phaser here.
// Each hero has a file in src/deeds/. When they may join is in src/heroes.ts, how they do in MazeScene (callHero()) and src/introduce.ts.
// Nothing in the game may show these counts, or hint that anything is being counted.
import { fojo } from './deeds/fojo';
import { nib } from './deeds/nib';
import type { DeedInfo } from './deeds/hero';
import { latch } from './deeds/latch';
import { sasha } from './deeds/sasha';
import { askedJoin, practising, store } from './store';

// ---- The heroes. The order is only for the help and the like: the title screen goes by who joined last ----

const INFO = {
  fojo,
  sasha,
  nib,
  latch,
} satisfies Record<string, DeedInfo>;

export type DeedHero = keyof typeof INFO; // also the key of their sprite
export const DEED_HEROES = Object.keys(INFO) as DeedHero[];
export const deedInfo = (who: DeedHero): DeedInfo => INFO[who];
export const isDeedHero = (who: string): who is DeedHero => DEED_HEROES.some((h) => h === who);

/** &join=fojo on a practice link: one deed short of joining, whoever has joined already. One with a moment of their own has done them all, and only waits for that. */
export const ASKED_JOIN = DEED_HEROES.find((h) => h === askedJoin?.toLowerCase());

// ---- What's counted ----

/** traps: a wall arrow or a flame vent cost you something, or a smoke bomb went off. heals: hearts you got back from a refill, treasure or Drain, not for clearing a floor.
 *  goblins: treasure goblins caught, from GOBLIN_FLOOR (src/deeds/nib.ts) on. curses: curses that ended while you lived. */
export const DEEDS = ['traps', 'heals', 'goblins', 'curses'] as const; // only add to the end: the backup code goes by the order
export type Deed = (typeof DEEDS)[number];
export type Deeds = Partial<Record<Deed, number>>;

const KEY = 'mm.deeds';
const whole = (n: unknown) => Math.max(0, Math.floor(Number(n)) || 0);
const clean = (raw: unknown): Deeds => {
  const all = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(DEEDS.map((d) => [d, whole(all[d])] as const).filter(([, n]) => n > 0));
};

// Practice has its own, only for the hero the link asks for, so trying things out never counts and never brings anyone.
const practice: Deeds = ASKED_JOIN ? { [deedInfo(ASKED_JOIN).deed]: deedInfo(ASKED_JOIN).need - (deedInfo(ASKED_JOIN).comes === 'called' ? 0 : 1) } : {};

/** Everything counted so far. */
export function deeds(): Deeds {
  if (practising) return practice;
  try {
    return clean(JSON.parse(store.get(KEY) ?? 'null'));
  } catch {
    return {};
  }
}
function write(next: Deeds) {
  try {
    store.set(KEY, JSON.stringify(next));
  } catch {
    // No room: that costs you a count, not your run.
  }
}
export const reached = (who: DeedHero) => (deeds()[deedInfo(who).deed] ?? 0) >= deedInfo(who).need;

/** What this floor has added to the counts, in `Carry`. A reload starts the floor again but keeps this, and only what goes beyond it counts:
 *  a floor never adds more than the most you did in one go, however often you start it over. */
export type DeedSpot = { floor: number; done: Deeds };
export const deedsOn = (floor: number, was?: Partial<DeedSpot>): DeedSpot => ({ floor, done: was?.floor === floor ? clean(was.done) : {} });

/** Call once it has happened. `now`: what you've done since the floor last started, which starts empty and isn't saved. Save the run after it. */
export function countDeed(spot: DeedSpot, now: Deeds, deed: Deed, n = 1) {
  now[deed] = (now[deed] ?? 0) + n;
  const more = now[deed]! - (spot.done[deed] ?? 0);
  if (more <= 0) return;
  spot.done[deed] = now[deed];
  if (!practising) write({ ...deeds(), [deed]: (deeds()[deed] ?? 0) + more });
  else if (ASKED_JOIN && deedInfo(ASKED_JOIN).deed === deed) practice[deed] = (practice[deed] ?? 0) + more;
}

// ---- In the backup code: bare numbers, so a code that's been unpicked says nothing about what they're for ----

export const packDeeds = () => {
  const all = deeds();
  return DEEDS.map((d) => all[d] ?? 0);
};
export const cleanPack = (raw: unknown) => DEEDS.map((_, i) => whole(Array.isArray(raw) ? raw[i] : 0));
/** The higher of the two counts, so an old code takes nothing away and no deed counts twice. */
export const mergeDeeds = (from: number[]) => {
  const all = deeds();
  write(clean(Object.fromEntries(DEEDS.map((d, i) => [d, Math.max(all[d] ?? 0, from[i] ?? 0)]))));
};
