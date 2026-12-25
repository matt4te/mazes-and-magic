// How strong a build is in a boss fight, and how much weaker or stronger that makes the boss. No Phaser here.
// It goes both ways (asked for by Matt): a build below what's usual for its floor meets a weaker boss, and one above it a stronger one.
import { Mode, modeInfo } from './difficulty';
import { Known, pairsIn } from './spells';

/** What counts. `hearts` are your full ones, so arriving hurt doesn't help. The battle potion stays out, and so does Second wind:
 * counting it would make every boss after the one it saved you from harder than if you'd never bought it. */
export type Build = { spells: Known[]; runes: number; level: number; hearts: number; hp: number; sharp: number; weapon: number; quick: boolean };

// How much each adds to the odds of winning (in log-odds), from about 80,000 simulated fights. Trios hardly matter against bosses.
const WORTH = { rank: 0.28, pair: 0.25, fusion: 1.2, rune: 0.1, level: 0.24, health: 0.033, sharp: 0.02, weapon: 0.22, quick: 0.35 };

/** A fused spell counts the ranks of both it was made from. */
export function power(b: Build) {
  const ranks = b.spells.reduce((sum, k) => sum + k.rank * (k.with ? 2 : 1), 0);
  const fused = b.spells.filter((k) => k.with).length;
  return WORTH.rank * ranks + WORTH.pair * pairsIn(b.spells).length + WORTH.fusion * fused + WORTH.rune * b.runes + WORTH.level * b.level + WORTH.health * (10 * b.hearts + b.hp) + WORTH.sharp * b.sharp + WORTH.weapon * b.weapon + (b.quick ? WORTH.quick : 0);
}

// The middle build of someone with about 200 shards, at the bosses on floors 3, 6, 9 and so on. `power` in what `npm run sim -- normal` saves with OUT.
const USUAL = [4.8, 6.4, 8.3, 10.4, 12.3, 15.2, 17.7, 20.4];
// How far below or above that the boss changes all it can. It must stay well above what the change itself is worth, or getting stronger wouldn't pay.
const REACH = 3;

/** Multiplies the health of the boss at the end of this floor's zone: 1 for a usual build, less for a weak one and more for a strong one. Floors past the last of USUAL never change. */
export function matching(floor: number, mode: Mode, zoneFloors: number, build: Build) {
  const usual = USUAL[Math.ceil(floor / zoneFloors) - 1];
  if (usual === undefined) return 1;
  return 1 + modeInfo(mode).match * Math.min(1, Math.max(-1, (power(build) - usual) / REACH));
}
