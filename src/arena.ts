// The colosseum behind a fake vault: who you fight there, and which spells you get to use. No Phaser here.
// The fighters themselves are in BOSSES (src/battle.ts), and the fight follows the rules of any boss fight.
import { ArenaKey, Battle, startArena, ZONE_FLOORS } from './battle';
import { bossTimes, Mode } from './difficulty';
import { Known, PAIRS, Spell, TRIOS } from './spells';

export const ARENA_SPELLS = 3; // that the crowd lets you keep
export const ARENA_HEARTS = 2; // what losing costs, though never your last one
export const ARENA_PRIZES = 2; // how many of the vault's prizes a win lets you take

// From which floor on: how many you face, and what multiplies their health and their blows. `npm run sim -- arena` measures it.
// Up to floor 24 it follows the bosses: in whole runs (`npm run sim -- normal`) you win about 3 in 4 with 200 shards, 9 in 10 with 500. Below that `npm run sim -- run` measures it, to the same aim.
const ZONES = [
  { from: 1, foes: 3, tough: 1.1, might: 1.15 },
  { from: 13, foes: 3, tough: 1.2, might: 1.3 },
  { from: 16, foes: 4, tough: 1.25, might: 1.2 },
  { from: 19, foes: 4, tough: 1.3, might: 1.35 },
  { from: 22, foes: 5, tough: 1.3, might: 1.3 },
  { from: 25, foes: 5, tough: 1.2, might: 1.05 },
  { from: 28, foes: 5, tough: 1.2, might: 1.2 },
  { from: 31, foes: 5, tough: 1.25, might: 1.35 },
];
const zoneOf = (floor: number) => ZONES.filter((z) => floor >= z.from).at(-1)!;

const shuffle = <T,>(from: T[]) => from.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** Who comes out, in order: never the same one twice, and never the ogre first. */
export function arenaFoes(floor: number): ArenaKey[] {
  const foes = shuffle<ArenaKey>(['goblin', 'spider', 'skeleton', 'ghost', 'ogre']).slice(0, zoneOf(floor).foes);
  return foes[0] === 'ogre' ? foes.reverse() : foes;
}

const ATTACK: Spell[] = ['blast', 'banish', 'lightning', 'ember', 'drain', 'quake', 'flare'];
const DEFEND: Spell[] = ['ward', 'blink', 'freeze', 'hex', 'decoy', 'gust', 'swap'];

/** The spells you may use: at random, but always one that attacks and one that defends if you hold them, and as few pairs and trios as that allows. */
export function arenaSpells(all: Known[]): Known[] {
  // It splits what the Twins fused, and then breaks up the pair like any other.
  const held = all.flatMap(({ key, rank, with: joined }): Known[] => (joined ? [{ key, rank }, { key: joined, rank }] : [{ key, rank }]));
  if (held.length <= ARENA_SPELLS) return held.map((k) => ({ ...k }));
  const sets: Known[][] = [];
  for (let i = 0; i < held.length; i++) for (let j = i + 1; j < held.length; j++) for (let k = j + 1; k < held.length; k++) sets.push([held[i], held[j], held[k]]);
  const cost = (set: Known[]) => {
    const has = (keys: Spell[]) => keys.some((key) => set.some((s) => s.key === key));
    const whole = (keys: Spell[]) => keys.every((key) => set.some((s) => s.key === key));
    return (has(ATTACK) ? 0 : 100) + (has(DEFEND) ? 0 : 100) + [...PAIRS, ...TRIOS].filter((c) => whole(c.spells)).length;
  };
  const best = Math.min(...sets.map(cost));
  return shuffle(sets.filter((s) => cost(s) === best))[0].map((k) => ({ ...k }));
}

// The numbers above are for Gaming. The other levels change them as much as they change that zone's boss.
const strengthOn = (floor: number, mode: Mode = 'gaming') => {
  const { tough, might } = zoneOf(floor);
  const times = bossTimes(mode, floor, ZONE_FLOORS) / bossTimes('gaming', floor, ZONE_FLOORS);
  return { tough: tough * times, might: might * times };
};

/** The battle potion and Second wind stay out of it: they're for bosses. */
export const arenaFight = (floor: number, hearts: number, playerLevel: number, perks: Parameters<typeof startArena>[5], { tough, might } = strengthOn(floor, perks?.mode)): Battle => {
  return startArena(arenaFoes(floor), tough, might, hearts, playerLevel, { ...perks, wind: false, potion: false });
};
