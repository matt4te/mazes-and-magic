// Relics: passive items that change how you move and explore, for the rest of the run. You pick one of three as you reach
// certain floors. No Phaser here: the menu is src/relicMenu.ts, the screen RelicScene, and what each does is mostly in MazeScene.

import { Perks, relicOffers } from './upgrades';

export type Relic = 'ram' | 'shoes' | 'magnet' | 'dust' | 'coin' | 'twin' | 'glass' | 'heel' | 'compass' | 'moth';

/** What a run keeps about them. `relicDeal`: the ones on offer, saved so a reload can't change them. `relicTurns`: how many times you've picked. */
export type RelicState = { relics: Relic[]; relicDeal: Relic[]; relicTurns: number };

export const RAM_CELLS = 6; // a glide this long kills
export const QUIET = 2; // cells closer before a monster notices you
export const PULL = 2; // walking steps from which things fly to you
export const COIN_GOLD = 8; // for one hit
export const GLASS_HEARTS = 2;
export const COMPASS_SWIPES = 5;
export const MOTH_TORCH = 2; // times as long
export const MOTH_REACH = 2; // cells farther that ghosts see you from

type RelicInfo = { key: Relic; name: string; icon: string; color: number; text: string; about: string };
export const RELICS: RelicInfo[] = [
  { key: 'ram', name: 'Ram\'s horn', icon: 'relic-ram', color: 0xd8b27a, text: '#ecc994', about: `A glide of ${RAM_CELLS} cells or more kills any ordinary monster, even head-on` },
  { key: 'shoes', name: 'Soft shoes', icon: 'relic-shoes', color: 0x7a8fd8, text: '#aebcff', about: `Monsters have to be ${QUIET} cells closer to notice you` },
  { key: 'magnet', name: 'Magnet stone', icon: 'relic-magnet', color: 0xe8384f, text: '#ff8a9a', about: `Orbs, torches and keys within ${PULL} steps fly to you. Torches wait until yours is out` },
  { key: 'dust', name: 'Grave dust', icon: 'relic-dust', color: 0xb7b2c4, text: '#dfe3f5', about: 'Skeletons never rise again' },
  { key: 'coin', name: 'Miser\'s coin', icon: 'relic-coin', color: 0xffd166, text: '#ffd166', about: `A hit takes ${COIN_GOLD} gold instead of hearts, if you have it` },
  { key: 'twin', name: 'Twin orb', icon: 'relic-twin', color: 0xc77dff, text: '#d9a6ff', about: 'Each orb charges two spells, but there are half as many' },
  { key: 'glass', name: 'Glass heart', icon: 'relic-glass', color: 0x7bdff2, text: '#7bdff2', about: `${GLASS_HEARTS} more hearts, but clearing a floor only heals you if it had a boss` },
  { key: 'heel', name: 'Spring heel', icon: 'relic-heel', color: 0x4fd69c, text: '#7ff0bf', about: 'Once a floor, swipe into the same wall twice to break it' },
  { key: 'compass', name: 'Old compass', icon: 'relic-compass', color: 0xd99a2b, text: '#ffc65c', about: `Points to the exit for your first ${COMPASS_SWIPES} swipes on a floor` },
  { key: 'moth', name: 'Moth lantern', icon: 'lantern', color: 0xffb347, text: '#ffb347', about: `Torches last twice as long, but ghosts notice you from ${MOTH_REACH} cells farther` },
];
export const relicInfo = (key: Relic) => RELICS.find((r) => r.key === key)!;
/** Only real ones, once each. */
export const cleanRelics = (raw: unknown): Relic[] => (Array.isArray(raw) ? RELICS.map((r) => r.key).filter((key) => raw.includes(key)) : []);

const FLOORS = [2, 7, 13, 19]; // you pick as you arrive: on floor 2, and after the bosses on 6, 12 and 18
const HUNTER_FLOOR = 10; // one more, with the last Relic hunter upgrade
/** The floors where this run picks a relic. */
export const relicFloors = ({ perks }: Pick<Where, 'perks'>) => ((perks.relic ?? 0) >= 2 ? [...FLOORS, HUNTER_FLOOR] : FLOORS);

type Where = { level: number; deep: boolean; perks: Perks };
type Fork = { fork?: { doors?: unknown[] } }; // src/fork.ts
type Class = { calling?: { owed: boolean } }; // src/calling.ts
/** Picks a run has had by the time it's on this floor. A `deep` one has a single pick, with its draft. */
export const relicsBy = ({ level, deep, perks }: Where) => (deep ? 1 : relicFloors({ perks }).filter((f) => f <= level).length);
/** Picks still waiting. Whoever skips a floor, by a ladder or in practice, still gets its pick. */
export const relicsOwed = (run: Where & RelicState) => Math.max(0, relicsBy(run) - (run.relicTurns ?? 0));

/** The screen to go to for this run's floor. Always ask this rather than starting MazeScene for a new floor or a saved run. */
export const floorScene = (run: Where & RelicState & Fork & Class) => (run.fork?.doors ? 'ForkScene' : run.calling?.owed ? 'ClassScene' : relicsOwed(run) ? 'RelicScene' : 'MazeScene');

/** Three you don't have, or four with Relic hunter. */
export const dealRelics = (held: Relic[], perks: Perks): Relic[] =>
  RELICS.filter((r) => !held.includes(r.key))
    .map((r) => [Math.random(), r.key] as const)
    .sort((a, b) => a[0] - b[0])
    .slice(0, relicOffers(perks))
    .map(([, key]) => key);

/** Adds it to the run and counts the pick. Save the run after. */
export function takeRelic(run: RelicState & { hearts: number }, key: Relic) {
  run.relics = [...run.relics, key];
  run.relicDeal = [];
  run.relicTurns++;
  if (key === 'glass') run.hearts += GLASS_HEARTS;
}
