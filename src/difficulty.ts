// The difficulty levels, and everything each one changes. No Phaser here. A "level" in code is a floor, so these are modes.
// A run keeps the mode it began on (`mode` in Carry). src/run.ts says which one you've picked, and which are open.
// Warnings before an attack last as long in every mode, so what you've learned stays true.

export type Mode = 'chilling' | 'gaming' | 'locking';

export type ModeInfo = {
  key: Mode;
  name: string;
  color: number;
  text: string;
  about: string; // who it's for, on the title screen's panel
  shards: number; // multiplies all that a run pays
  hearts: number; // more than your upgrades give
  heal: (floor: number) => number; // hearts back for clearing this floor
  safe: number; // multiplies how long nothing can hurt you after a hit
  ogre: number; // hearts an ogre costs
  sight: number; // steps farther you see, except on a pitch dark floor
  crowd: number; // multiplies how many monsters a floor has
  haste: number; // divides the time a monster takes over a step
  torch: number; // multiplies the swipes a torch lasts, before the boon
  boss: number[]; // multiplies the health and blows in BOSSES, on floors 3, 6, 9 and so on. The last three are for `deep` runs, whose bosses have bigger numbers of their own
  match: number; // how much weaker or stronger a boss gets, at most, to match your build (src/power.ts)
};

export const MODES: ModeInfo[] = [
  { key: 'chilling', name: 'Chilling', color: 0x4fd69c, text: '#7ff0bf', about: 'New here, or half paying attention. More hearts, fewer monsters, weaker bosses.', shards: 0.75, hearts: 2, heal: () => 2, safe: 2, ogre: 1, sight: 1, crowd: 0.75, haste: 1, torch: 1, boss: [0.8, 0.8, 0.8, 0.8, 0.75, 0.75, 0.75, 0.65, 0.65, 0.72, 0.7], match: 0 },
  { key: 'gaming', name: 'Gaming', color: 0xd9a94a, text: '#ffd166', about: 'You know the rules. Mistakes cost you, and a good build wins.', shards: 1, hearts: 0, heal: () => 1, safe: 1, ogre: 2, sight: 0, crowd: 1, haste: 1, torch: 1, boss: [1, 1.05, 1.15, 1.3, 1.4, 1.45, 1.5, 1.55, 0.85, 1.15, 1.2], match: 0.1 },
  { key: 'locking', name: 'LOCKING IN', color: 0xe8384f, text: '#ff8a80', about: 'A wall to climb. More monsters, less healing, brutal bosses.', shards: 1.5, hearts: 0, heal: (floor) => (floor % 2 ? 0 : 1), safe: 1, ogre: 2, sight: 0, crowd: 1.25, haste: 1.15, torch: 2 / 3, boss: [1.3, 1.35, 1.45, 1.55, 1.65, 1.7, 1.9, 2, 1, 1.35, 1.35], match: 0 },
];

export const isMode = (key: unknown): key is Mode => MODES.some((m) => m.key === key);
export const modeInfo = (key: Mode) => MODES.find((m) => m.key === key)!;

/** What multiplies the boss at the end of this floor's zone. */
export const bossTimes = (mode: Mode, floor: number, zoneFloors: number) => modeInfo(mode).boss[Math.ceil(floor / zoneFloors) - 1] ?? 1;

// ---- How many monsters live on a floor ----

/** Kinds there's never one more of. */
const ALONE = ['necromancer', 'double', 'ratKing'];

/** Adds monsters to a floor's, or takes some away, from the most common kind first.
 * A floor pays the same in every mode: `gone` are the ones taken, whose gold and XP the others should carry, and `more` the ones added, which should pay nothing. */
export function crowd<K extends string>(usual: Partial<Record<K, number>>, mode: Mode, random = Math.random): { who: Partial<Record<K, number>>; gone: K[]; more: K[] } {
  const who = { ...usual };
  const gone: K[] = [];
  const more: K[] = [];
  const kinds = (Object.keys(who) as K[]).filter((k) => !ALONE.includes(k) && who[k]! > 0);
  const all = kinds.reduce((sum, k) => sum + who[k]!, 0);
  let change = Math.round(all * modeInfo(mode).crowd) - all;
  const added: Partial<Record<K, number>> = {};
  for (; change < 0; change++) {
    const most = Math.max(...kinds.map((k) => who[k]!));
    const from = kinds.filter((k) => who[k] === most);
    const k = from[Math.floor(random() * from.length)];
    who[k]!--;
    gone.push(k);
  }
  for (; change > 0; change--) {
    // One of each at most, until every kind has had one.
    const least = Math.min(...kinds.map((k) => added[k] ?? 0));
    const from = kinds.filter((k) => (added[k] ?? 0) === least);
    const k = from[Math.floor(random() * from.length)];
    who[k]!++;
    more.push(k);
    added[k] = (added[k] ?? 0) + 1;
  }
  return { who, gone, more };
}
