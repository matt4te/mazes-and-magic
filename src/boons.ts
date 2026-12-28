// Boons: what a level-up offers once every spell you hold is at the highest rank. They last for the run.
// The big ones come once each; the small ones repeat, and fill in as the big ones run out. No drawing here: levelUp.ts shows them.
import type { Hero } from './heroes';
import { Charges, heldCap, Known, MAX_RANK, Spell } from './spells';

export type BoonKey = 'vigor' | 'sharp' | 'well' | 'head' | 'wick' | 'warm' | 'skin' | 'spoils' | 'health' | 'heart' | 'charge' | 'gold';
export type Boons = Partial<Record<BoonKey, number>>; // how many times each has been taken

type Boon = {
  key: BoonKey;
  name: string;
  icon: string; // a sprite
  color: number;
  text: string;
  about: string;
  small?: boolean;
  aims?: string; // it asks for one of your spells, with this question
};

const VIGOR_HP = 10;
const HEALTH_HP = 1;
const SHARP = 3; // %
const WELL = 2;
const WICK = 10;
const SKIN = 2; // times as long
export const BOON_GOLD = 5;
export const BOON_CHARGES = 2;

export const BOONS: Boon[] = [
  { key: 'vigor', name: 'Vigor', icon: 'potion', color: 0xe8384f, text: '#ff8a9a', about: `+${VIGOR_HP} health in boss fights` },
  { key: 'sharp', name: 'Sharp mind', icon: 'book', color: 0xc77dff, text: '#d9a6ff', about: `Your spells hit bosses ${SHARP}% harder` },
  { key: 'well', name: 'Deep well', icon: 'orb', color: 0x7bdff2, text: '#7bdff2', about: `One spell of your choice holds ${WELL} more charges`, aims: 'Which spell holds more?' },
  { key: 'head', name: 'Head start', icon: 'hourglass', color: 0xffd166, text: '#ffd166', about: 'On each new floor, your emptiest spell gains a charge' },
  { key: 'wick', name: 'Long wick', icon: 'torch', color: 0xffb347, text: '#ffb347', about: `Torches last ${WICK} more swipes` },
  { key: 'warm', name: 'Warm blood', icon: 'fire', color: 0xff6b35, text: '#ff9a5c', about: 'Ghosts freeze you for half as long' },
  { key: 'skin', name: 'Thick skin', icon: 'ogre', color: 0xd8b27a, text: '#ecc994', about: 'After a hit, nothing can hurt you for 2s instead of 1s' },
  { key: 'spoils', name: 'Spoils', icon: 'shield', color: 0x4fd69c, text: '#7ff0bf', about: 'Every boss you beat gives you a shield' },
  { key: 'health', name: 'A little health', icon: 'potion', color: 0x9a5a68, text: '#ff8a9a', about: `+${HEALTH_HP} health in boss fights`, small: true },
  { key: 'heart', name: 'A heart', icon: 'heart', color: 0x9a5a68, text: '#ff8a9a', about: '+1 heart now', small: true },
  { key: 'charge', name: 'Spell charges', icon: 'orb', color: 0x6a5a9a, text: '#d9a6ff', about: `+${BOON_CHARGES} charges for one spell now`, small: true, aims: 'Which spell do you charge?' },
  { key: 'gold', name: 'Gold', icon: 'coin', color: 0x9a7f3a, text: '#ffd166', about: `+${BOON_GOLD} gold now`, small: true },
];

export const boonInfo = (key: BoonKey) => BOONS.find((b) => b.key === key)!;
export const isBoon = (key: unknown) => BOONS.some((b) => b.key === key);

/** Drops anything that isn't a real boon. */
export function cleanBoons(raw: unknown): Boons {
  const boons: Boons = {};
  for (const { key } of BOONS) {
    const n = Math.floor(Number((raw as Boons | null | undefined)?.[key]) || 0);
    if (n > 0) boons[key] = n;
  }
  return boons;
}

// ---- What they're worth ----

export const boonHp = (b: Boons) => VIGOR_HP * (b.vigor ?? 0) + HEALTH_HP * (b.health ?? 0);
export const boonSharp = (b: Boons) => SHARP * (b.sharp ?? 0);
export const boonSwipes = (b: Boons) => WICK * (b.wick ?? 0);
export const chillTimes = (b: Boons) => (b.warm ? 0.5 : 1);
export const safeTimes = (b: Boons) => (b.skin ? SKIN : 1);

type Magic = { spells: Known[]; charges: Charges; well: Spell | null; hero: Hero };

/** The charges a spell can hold, with Deep well. Use this for a spell you hold, never chargeCap() or heldCap(). */
export const holdsUpTo = ({ spells, well, hero }: Pick<Magic, 'spells' | 'well' | 'hero'>, key: Spell) => heldCap(spells.find((k) => k.key === key), hero) + (well === key ? WELL : 0);

/** Takes away what's over the limit: from a new run's charges, or a save from before the limit changed. */
export function trimCharges(c: Magic) {
  for (const { key } of c.spells) c.charges[key] = Math.min(c.charges[key], holdsUpTo(c, key));
}

export const allMaxed = (held: Known[]) => held.every((k) => k.rank >= MAX_RANK);

/** The spells a boon that asks for one can go to. */
export const boonTargets = (key: BoonKey, c: Magic): Spell[] => c.spells.map((k) => k.key).filter((s) => key !== 'charge' || c.charges[s] < holdsUpTo(c, s));

function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const DEALT = 3;
export const BESIDE_SWAP = 2; // with a new spell in the third place

/** Whether you could swap one of your spells for a new one. A fused spell is yours for good. */
export const canSwap = (held: Known[], news: number) => news > 0 && held.some((k) => !k.with);

/** Up to three you can use, or two beside a new spell (`swap`), big ones first. `bosses`: some are still to come that Spoils would pay for. */
export function rollBoons(c: Magic & { boons: Boons }, hurt: boolean, bosses: boolean, swap: boolean): BoonKey[] {
  const usable = BOONS.filter(({ key, small }) => {
    if (key === 'heart') return hurt;
    if (key === 'charge') return boonTargets(key, c).length > 0;
    if (key === 'spoils' && !bosses) return false;
    return small || !c.boons[key];
  });
  const some = (small: boolean) => shuffle(usable.filter((b) => !!b.small === small)).map((b) => b.key);
  return [...some(false), ...some(true)].slice(0, swap ? BESIDE_SWAP : DEALT);
}
