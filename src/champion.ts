// Champions: now and then an ordinary monster is bigger, glows and has one extra trick. Killing it pays a prize like the
// treasure goblin's (rollLoot() in src/treasure.ts). No Phaser here; how each trick works is in MazeScene.
import { askedChampion } from './store';

export type Trick = 'fast' | 'split' | 'shield';

/** Rolled once for each floor and saved. `trick` turns null once its prize is paid, so a reload can't pay it twice. */
export type ChampionSpot = { floor: number; trick: Trick | null };

type TrickInfo = { key: Trick; color: number; text: string; hint: string };
export const TRICKS: TrickInfo[] = [
  { key: 'fast', color: 0xff5a3c, text: '#ff9a7a', hint: 'A champion! This one is fast' },
  { key: 'split', color: 0x6dff5a, text: '#a5f58c', hint: 'A champion! It splits in two' },
  { key: 'shield', color: 0x4fa8ff, text: '#9bd0ff', hint: 'A champion! Its shield takes one hit' },
];
export const trickInfo = (key: Trick) => TRICKS.find((t) => t.key === key)!;

export const CHAMPION_FROM = 10;
const CHAMPION_CHANCE = 1 / 3;

export function rollChampion(floor: number): ChampionSpot {
  const asked = askedChampion !== null;
  if (floor < CHAMPION_FROM || (!asked && Math.random() >= CHAMPION_CHANCE)) return { floor, trick: null };
  const named = TRICKS.find((t) => t.key === askedChampion);
  return { floor, trick: (named ?? TRICKS[Math.floor(Math.random() * TRICKS.length)]).key };
}

/** The one from the save if it's for this floor, or else a new roll. */
export const championFor = (floor: number, was?: ChampionSpot): ChampionSpot =>
  was?.floor === floor ? { floor, trick: TRICKS.find((t) => t.key === was.trick)?.key ?? null } : rollChampion(floor);
