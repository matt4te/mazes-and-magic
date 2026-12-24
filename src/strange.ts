// Strange floors: now and then a floor has a twist, named as you arrive. No Phaser here: this says which floors, and how each
// one is explained. How they play is in MazeScene.
import { LAST_FLOOR } from './battle';
import { askedStrange } from './store';

export type Strange = 'dark' | 'rats' | 'market';

/** What a stall at the goblin market can sell. */
export type Bargain = 'heart' | 'shield' | 'scroll' | 'brew' | 'watch' | 'kit';

/** Rolled once for each floor and saved, so a reload can't change it. `last`: the one you met most recently, which won't come up twice in a row. `done`: the rat king is dead and has paid, so a reload doesn't bring him back. `deal`: what the goblin market's stalls sell. */
export type StrangeSpot = { floor: number; kind: Strange | null; last?: Strange; done?: boolean; deal?: Bargain[] };

type StrangeInfo = { key: Strange; name: string; icon: string; text: string; hint: string; about: string };
export const STRANGE: StrangeInfo[] = [
  { key: 'dark', name: 'Pitch dark', icon: 'torch', text: '#aebcff', hint: 'You can barely see. Kills pay double here!', about: 'You see only 2 steps, and forget the way behind you. Kills pay double gold and XP, and there are more torches.' },
  { key: 'rats', name: 'Rat king\'s nest', icon: 'ratKing', text: '#e3b7a0', hint: 'Rats, rats, rats... and their king', about: 'Only rats live here, and they bring their king the gold they take. He falls on the third hit, whatever hits him. After each one he runs and calls two more rats. Kill him to get your gold back and two prizes, or just leave.' },
  { key: 'market', name: 'Goblin market', icon: 'hawker', text: '#a5f58c', hint: 'Bargains! But watch your purse', about: 'Three goblin stalls stand in dead ends, each selling one thing at half price. Only goblins and looters live here, more than usual, and each hit from one also costs you 3 gold.' },
];
export const strangeInfo = (key: Strange) => STRANGE.find((s) => s.key === key)!;
const isStrange = (key: unknown): key is Strange => STRANGE.some((s) => s.key === key);

export const STRANGE_FROM = 11;
const CHANCE = 0.4; // on floors with nothing else going on, which makes about two a run

/** What's strange about this floor: from the save if it's for this floor, or else a new roll. `avoid`: floors with a big thing of their own. */
export function strangeFor(floor: number, was: StrangeSpot | undefined, avoid: number[]): StrangeSpot {
  const last = [was?.kind, was?.last].find(isStrange);
  if (floor < STRANGE_FROM || floor > LAST_FLOOR) return { floor, kind: null, last }; // never past the last normal floor
  if (was?.floor === floor) return { ...was, kind: isStrange(was.kind) ? was.kind : null, last: isStrange(was.last) ? was.last : undefined };
  if (askedStrange !== null) return { floor, ...twist(STRANGE.find((s) => s.key === askedStrange)?.key ?? pick(last)), last };
  const justHad = was?.floor === floor - 1 && was.kind;
  return { floor, ...twist(justHad || avoid.includes(floor) || Math.random() >= CHANCE ? null : pick(last)), last };
}

// One of the big things, and two of the others.
const BIG: Bargain[] = ['scroll', 'brew'];
const SMALL: Bargain[] = ['heart', 'shield', 'watch', 'kit'];
const shuffled = <T>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
/** What a floor of this kind needs. */
export const twist = (kind: Strange | null): Pick<StrangeSpot, 'kind' | 'deal'> => (kind === 'market' ? { kind, deal: [...shuffled(BIG).slice(0, 1), ...shuffled(SMALL).slice(0, 2)] } : { kind });

function pick(last?: Strange): Strange {
  const others = STRANGE.filter((s) => s.key !== last);
  const from = others.length ? others : STRANGE;
  return from[Math.floor(Math.random() * from.length)].key;
}
