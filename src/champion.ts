// Champions: once in every zone of three floors an ordinary monster is bigger, glows and has one extra trick. Killing it pays a prize like the
// treasure goblin's (rollLoot() in src/treasure.ts). No Phaser here; how each trick works is in MazeScene.
import { ZONE_FLOORS } from './battle';
import { askedChampion } from './store';

export type Trick = 'fast' | 'split' | 'shield';

/** The floor in this zone that has one, rolled once for each zone and saved. `trick` turns null once its prize is paid, so a reload can't pay it twice. */
export type ChampionSpot = { floor: number; trick: Trick | null };

type TrickInfo = { key: Trick; from: number; color: number; text: string; hint: string };
export const TRICKS: TrickInfo[] = [
  { key: 'fast', from: 7, color: 0xff5a3c, text: '#ff9a7a', hint: 'A champion! This one is fast' },
  { key: 'split', from: 1, color: 0x6dff5a, text: '#a5f58c', hint: 'A champion! It splits in two' },
  { key: 'shield', from: 4, color: 0x4fa8ff, text: '#9bd0ff', hint: 'A champion! Its shield takes one hit' },
];
export const trickInfo = (key: Trick) => TRICKS.find((t) => t.key === key)!;

/** The tricks they can have on this floor. New ones arrive one at a time. */
const tricksOn = (floor: number) => TRICKS.filter((t) => floor >= t.from).map((t) => t.key);
const zone = (floor: number) => Math.floor((floor - 1) / ZONE_FLOORS);
const isTrick = (key: unknown): key is Trick => TRICKS.some((t) => t.key === key);

/** Picks a floor among those left in this zone. */
export function rollChampion(level: number): ChampionSpot {
  const last = (zone(level) + 1) * ZONE_FLOORS;
  const floor = askedChampion === null ? level + Math.floor(Math.random() * (last - level + 1)) : level;
  const tricks = tricksOn(floor);
  return { floor, trick: isTrick(askedChampion) ? askedChampion : tricks[Math.floor(Math.random() * tricks.length)] };
}

/** The one from the save if it's for this zone, or else a new one. */
export function championFor(level: number, was?: ChampionSpot): ChampionSpot {
  const kept = was && (askedChampion === null ? zone(was.floor) === zone(level) : was.floor === level);
  return kept ? { floor: was.floor, trick: isTrick(was.trick) ? was.trick : null } : rollChampion(level);
}
