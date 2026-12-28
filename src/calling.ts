// Classes: how you play, where the hero is who you are. You pick one of three as a run begins, and it grows twice. In code a class is
// a "calling", since `class` is taken. No Phaser here: the screen is ClassScene, the maze's side is in MazeScene and the fights' in src/battle.ts.

export type Calling = 'grave' | 'path' | 'rage' | 'duel';

/** What a run keeps about it.
 *  `owed`: the pick is still to come. `deal`: the ones on offer, saved so a reload can't change them.
 *  `n`: Gravecaller, kills towards the next servant. Duelist, the streak. Pathfinder, the dead ends explored in `zone`.
 *  `zone`: counted from 1. Berserker, the one in which the hit that would have ended the run was last refused. */
export type CallingState = { key: Calling | null; owed: boolean; deal: Calling[]; n: number; zone: number };

export const GROWS = [4, 10]; // the floors you reach by beating the bosses that make it grow
/** How far it has grown on this floor: 1 to 3. */
export const callingRank = (floor: number) => 1 + GROWS.filter((f) => f <= floor).length;

type ByRank = [number, number, number];
export const at = (by: ByRank, rank: number) => by[rank - 1];

// In the maze.
export const GRAVE_KILLS: ByRank = [4, 3, 3]; // for a servant
export const SERVANT_KILLS: ByRank = [1, 2, 2]; // it makes before it falls
export const SERVANTS = 2; // at a time
export const PATH_ENDS: ByRank = [3, 2, 2]; // dead ends for a charge. The others pay gold
export const PATH_GOLD = 1;
export const PATH_HEART = 6; // the dead end on a floor that gives a heart, at rank 3
export const RAGE_HEARTS = 2; // or fewer, and kills charge spells
export const RAGE_CHARGES: ByRank = [1, 2, 2];
export const DUEL_KILLS: ByRank = [3, 2, 2]; // in a row for a charge
export const DUEL_SAFE = 2; // a streak with which gliding into a monster is safe, at rank 3

// In boss fights.
export const SERVANT_BITE: ByRank = [0.2, 0.3, 0.4]; // of your weapon's own hit, each turn
export const PATH_CUT: ByRank = [10, 15, 20]; // the most % off the boss's health, one for each dead end
export const RAGE_HIT: ByRank = [15, 20, 25]; // % harder with no health left, and in proportion before that
export const DUEL_EDGE: ByRank = [10, 13, 16]; // % harder your spells hit for the rest of the fight, for each weapon hit
export const EDGES = 3; // weapon hits that count, at most

type CallingInfo = { key: Calling; name: string; icon: string; color: number; text: string; maze: [string, string, string]; boss: [string, string, string] };
const each = (say: (rank: number) => string): [string, string, string] => [say(1), say(2), say(3)];
const nth = (n: number) => (n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

export const CALLINGS: CallingInfo[] = [
  {
    key: 'grave',
    name: 'Gravecaller',
    icon: 'class-grave',
    color: 0x6fcf97,
    text: '#9af0bd',
    maze: each((r) => `Every ${nth(at(GRAVE_KILLS, r))} monster you kill rises to serve you, and kills ${at(SERVANT_KILLS, r) === 1 ? 'one more' : `${at(SERVANT_KILLS, r)} more`} before it falls${r === 3 ? '. It also takes a hit for you' : ''}`),
    boss: each((r) => `A servant strikes every turn, for ${at(SERVANT_BITE, r) * 100}% of your weapon's damage`),
  },
  {
    key: 'path',
    name: 'Pathfinder',
    icon: 'class-path',
    color: 0x7bb8f2,
    text: '#a9d4ff',
    maze: each((r) => `Dead ends pay you: a spell charge for every ${nth(at(PATH_ENDS, r))}, and gold for the rest${r === 3 ? `. The ${nth(PATH_HEART)} on a floor gives a heart` : ''}`),
    boss: each((r) => `Each dead end you explored in its zone takes 1% off its health, up to ${at(PATH_CUT, r)}%`),
  },
  {
    key: 'rage',
    name: 'Berserker',
    icon: 'class-rage',
    color: 0xe8564f,
    text: '#ff9a8f',
    maze: each((r) => `With ${RAGE_HEARTS} hearts or fewer, every kill gives ${at(RAGE_CHARGES, r) === 1 ? 'a spell charge' : `${at(RAGE_CHARGES, r)} spell charges`}${r === 3 ? '. Once in every 3 floors, a hit that would end your run doesn\'t' : ''}`),
    boss: each((r) => `The less health you have, the harder you hit, up to ${at(RAGE_HIT, r)}%`),
  },
  {
    key: 'duel',
    name: 'Duelist',
    icon: 'class-duel',
    color: 0xffc65c,
    text: '#ffd98a',
    maze: each((r) => `Every ${nth(at(DUEL_KILLS, r))} monster you glide into and kill, without casting in between, gives a spell charge${r === 3 ? `. After ${DUEL_SAFE} in a row, gliding into a monster never hurts, except an ogre` : ''}`),
    boss: each((r) => `Your first ${EDGES} weapon hits each make your spells hit ${at(DUEL_EDGE, r)}% harder for the rest of the fight`),
  },
];
export const callingInfo = (key: Calling) => CALLINGS.find((c) => c.key === key)!;
export const isCalling = (key: unknown): key is Calling => CALLINGS.some((c) => c.key === key);

/** `owed`: this run gets to pick one. */
export const newCalling = (owed: boolean): CallingState => ({ key: null, owed, deal: [], n: 0, zone: 0 });
export const noCalling = () => newCalling(false);

/** From a save. A run from before there were classes never gets one. */
export function cleanCalling(raw: Partial<CallingState> | undefined): CallingState {
  if (!raw) return noCalling();
  const key = isCalling(raw.key) ? raw.key : null;
  const whole = (n: unknown) => Math.max(0, Math.floor(Number(n)) || 0);
  return { key, owed: !key && !!raw.owed, deal: Array.isArray(raw.deal) ? raw.deal.filter(isCalling) : [], n: whole(raw.n), zone: whole(raw.zone) };
}

export const CALLINGS_DEALT = 3;
/** Three at random. One is new to you, as long as there are any you haven't `played`. */
export function dealCallings(played: readonly unknown[]): Calling[] {
  const mix = <T>(all: T[]) => all.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const all = mix(CALLINGS.map((c) => c.key));
  const fresh = all.find((key) => !played.includes(key));
  return mix([...(fresh ? [fresh] : []), ...all.filter((key) => key !== fresh)].slice(0, CALLINGS_DEALT));
}

/** What it brings to a boss fight on this floor. `ends`: the dead ends explored in its zone. */
export type Trained = { key: Calling; rank: number; ends: number };
export function trainedFor(c: CallingState, floor: number, zone: number): Trained | undefined {
  return c.key ? { key: c.key, rank: callingRank(floor), ends: c.key === 'path' && c.zone === zone ? c.n : 0 } : undefined;
}
