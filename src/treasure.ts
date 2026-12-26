// The treasure goblin: which floors he turns up on, and what he pays when you catch him.
// No Phaser here, so the odds can be checked in Node. How he runs is in MazeScene.
import { holdsUpTo } from './boons';
import type { Hero } from './heroes';
import { Charges, Known, MAX_RANK, Spell } from './spells';
import { askedGoblin } from './store';

/** Rolled once for each floor and saved. `here` turns false as soon as you've seen him, so a reload is no second chance. */
export type TreasureSpot = { floor: number; here: boolean };

const TREASURE_FROM = 2; // the first floor he can be on
const TREASURE_CHANCE = 1 / 3;

export const rollTreasure = (floor: number): TreasureSpot => ({ floor, here: floor >= TREASURE_FROM && (askedGoblin || Math.random() < TREASURE_CHANCE) });
export const noTreasure = (floor: number): TreasureSpot => ({ floor, here: false });

export type Loot = { kind: 'charges'; spell: Spell } | { kind: 'heart' } | { kind: 'shield' } | { kind: 'gold'; amount: number } | { kind: 'rank'; spell: Spell };

type Needs = { hearts: number; maxHearts: number; shield: boolean; spells: Known[]; charges: Charges; well: Spell | null; hero: Hero };

const ODDS: Record<Loot['kind'], number> = { charges: 30, heart: 25, shield: 20, gold: 15, rank: 10 };
const GOLD = 5; // and one more for each zone below the first

// Picks from a list of [thing, weight].
function pick<T>(from: [T, number][]): T {
  let roll = Math.random() * from.reduce((sum, [, w]) => sum + w, 0);
  for (const [thing, w] of from) if ((roll -= w) < 0) return thing;
  return from[from.length - 1][0];
}

/** Only ever something you can use: what you can't is left out, and the rest get likelier. Gold always fits. */
export function rollLoot(you: Needs, zone: number): Loot {
  // An emptier spell is likelier to be the one he fills.
  const empty = you.spells.map(({ key }): [Spell, number] => [key, holdsUpTo(you, key) - you.charges[key]]).filter(([, n]) => n > 0);
  const low = you.spells.filter((k) => k.rank < MAX_RANK).map((k): [Spell, number] => [k.key, 1]);
  const kinds: Loot['kind'][] = ['gold'];
  if (empty.length) kinds.push('charges');
  if (you.hearts < you.maxHearts) kinds.push('heart');
  if (!you.shield) kinds.push('shield');
  if (low.length) kinds.push('rank');
  const kind = pick(kinds.map((k) => [k, ODDS[k]]));
  if (kind === 'charges') return { kind, spell: pick(empty) };
  if (kind === 'rank') return { kind, spell: pick(low) };
  if (kind === 'gold') return { kind, amount: GOLD + zone };
  return { kind };
}
