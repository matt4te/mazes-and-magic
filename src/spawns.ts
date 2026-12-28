// How many monsters live on each floor, and what a floor pays for them. No Phaser here, so the simulator uses the same numbers.
import { DEEP_FIRST } from './battle';
import type { Kind } from './tally';

export type Crowd = Partial<Record<Kind, number>>;
type Row = { from: number; who: Crowd };
const rowOf = (rows: Row[], floor: number) => rows.filter((r) => r.from <= floor).pop()!.who;

// The last row whose `from` you've reached. New kinds arrive one at a time.
// From floor 3 on that's one monster to about 15 cells, so change this along with mazeSize() in src/shapes.ts.
const SPAWNS: Row[] = [
  { from: 1, who: { looter: 3 } },
  { from: 2, who: { goblin: 1, looter: 3 } },
  { from: 3, who: { goblin: 2, looter: 2, skeleton: 1 } },
  { from: 4, who: { goblin: 2, looter: 2, skeleton: 1, spider: 1 } },
  { from: 5, who: { goblin: 2, looter: 1, skeleton: 1, spider: 1, rat: 1 } },
  { from: 6, who: { goblin: 1, looter: 1, skeleton: 1, spider: 1, rat: 2 } },
  { from: 7, who: { goblin: 2, looter: 1, skeleton: 1, spider: 1, rat: 2, ogre: 1 } },
  { from: 8, who: { goblin: 2, looter: 1, skeleton: 1, spider: 1, rat: 1, ogre: 1, ghost: 1 } },
  { from: 10, who: { goblin: 2, looter: 1, skeleton: 2, spider: 1, rat: 1, ogre: 1, ghost: 1, rogue: 1 } },
  { from: 11, who: { goblin: 2, looter: 1, skeleton: 1, spider: 1, rat: 1, ogre: 2, ghost: 1, rogue: 1 } },
  { from: 16, who: { goblin: 2, looter: 1, skeleton: 2, spider: 1, rat: 2, ogre: 2, ghost: 1, rogue: 1 } },
  { from: 17, who: { goblin: 2, looter: 1, skeleton: 1, spider: 1, rat: 2, ogre: 1, ghost: 2, rogue: 1, necromancer: 1 } },
  { from: 20, who: { goblin: 1, looter: 1, skeleton: 1, spider: 1, rat: 2, ogre: 2, ghost: 1, rogue: 1, necromancer: 1, double: 1 } },
  // Deep runs only. They start gently, and the crowd grows with each zone: 17, 20, 23.
  { from: 25, who: { goblin: 2, looter: 1, skeleton: 2, spider: 1, rat: 2, ogre: 2, ghost: 2, rogue: 2, necromancer: 1, moth: 2 } },
  { from: 28, who: { goblin: 2, looter: 1, skeleton: 2, spider: 2, rat: 2, ogre: 2, ghost: 2, rogue: 2, necromancer: 1, double: 1, moth: 1, gargoyle: 2 } },
  { from: 31, who: { goblin: 2, looter: 1, skeleton: 2, spider: 2, rat: 2, ogre: 3, ghost: 3, rogue: 3, necromancer: 1, double: 1, gargoyle: 1, hellhound: 2 } },
];

// What a floor pays for: the monsters it had while the mazes were bigger, until 2026-12-28. Those that are left share the pay of the missing ones.
const PAID: Row[] = [
  { from: 1, who: { looter: 3 } },
  { from: 2, who: { goblin: 1, looter: 3 } },
  { from: 3, who: { goblin: 2, looter: 3, skeleton: 1 } },
  { from: 4, who: { goblin: 2, looter: 2, skeleton: 1, spider: 1 } },
  { from: 5, who: { goblin: 2, looter: 2, skeleton: 2, spider: 1, rat: 1 } },
  { from: 6, who: { goblin: 2, looter: 1, skeleton: 1, spider: 2, rat: 2 } },
  { from: 7, who: { goblin: 3, looter: 1, skeleton: 2, spider: 1, rat: 2, ogre: 1 } },
  { from: 8, who: { goblin: 3, looter: 1, skeleton: 2, spider: 1, rat: 2, ogre: 1, ghost: 1 } },
  { from: 9, who: { goblin: 3, looter: 1, skeleton: 2, spider: 1, rat: 3, ogre: 1, ghost: 1 } },
  { from: 10, who: { goblin: 3, looter: 1, skeleton: 2, spider: 1, rat: 3, ogre: 1, ghost: 1, rogue: 1 } },
  { from: 11, who: { goblin: 3, looter: 1, skeleton: 2, spider: 1, rat: 3, ogre: 2, ghost: 1, rogue: 1 } },
  { from: 13, who: { goblin: 4, looter: 1, skeleton: 3, spider: 1, rat: 3, ogre: 2, ghost: 1, rogue: 1 } },
  { from: 16, who: { goblin: 3, looter: 1, skeleton: 3, spider: 2, rat: 4, ogre: 2, ghost: 2, rogue: 2 } },
  { from: 17, who: { goblin: 3, looter: 1, skeleton: 2, spider: 2, rat: 4, ogre: 2, ghost: 2, rogue: 2, necromancer: 1 } },
  { from: 20, who: { goblin: 3, looter: 1, skeleton: 2, spider: 2, rat: 3, ogre: 3, ghost: 2, rogue: 3, necromancer: 1, double: 1 } },
];

/** Who lives on this floor. */
export const livesOn = (floor: number) => rowOf(SPAWNS, floor);
/** The monsters whose gold and XP it pays. In deep runs, just those who live there. */
export const paidOn = (floor: number) => (floor >= DEEP_FIRST ? livesOn(floor) : rowOf(PAID, floor));

export const KILL_XP: Record<Kind, number> = { looter: 2, goblin: 3, skeleton: 3, spider: 3, rat: 2, ghost: 3, ogre: 5, rogue: 4, necromancer: 5, double: 5, mage: 6, moth: 3, gargoyle: 5, hellhound: 6, treasure: 0, ratKing: 15 };
/** The gold each kind drops. */
export const killGold = (kind: Kind) => (['ogre', 'necromancer', 'double', 'mage', 'gargoyle', 'hellhound'].includes(kind) ? 2 : 1);

/** Shares out this much more gold and XP, a coin and a point at a time, to whoever has had the least. Rats only get any if there's no one else: they can rob you of it. */
export function shareOut<T extends { kind: Kind; gold: number; moreXp: number }>(all: T[], gold: number, xp: number) {
  const paying = all.filter((e) => e.gold > 0 && e.kind !== 'ratKing' && e.kind !== 'treasure');
  const others = paying.filter((e) => e.kind !== 'rat');
  const heirs = others.length ? others : paying;
  if (!heirs.length) return;
  const had = new Map(heirs.map((e) => [e, 0]));
  for (; gold > 0; gold--) {
    const heir = heirs.reduce((a, b) => (had.get(b)! < had.get(a)! ? b : a));
    had.set(heir, had.get(heir)! + 1);
    heir.gold++;
  }
  for (; xp > 0; xp--) heirs.reduce((a, b) => (b.moreXp < a.moreXp ? b : a)).moreXp++;
}
