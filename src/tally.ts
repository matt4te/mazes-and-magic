// What a run counts as it goes, for the run log (src/history.ts). It lives in `Carry` as `log`, and everything shares the one object:
// unlike the rest of the save it's never rolled back, so a floor played twice counts twice.
import type { BossKey } from './battle';
import type { ForkTally } from './fork';
import type { GameKey } from './games';
import type { Spell } from './spells';

export type Kind = 'goblin' | 'looter' | 'skeleton' | 'spider' | 'rat' | 'ghost' | 'ogre' | 'rogue' | 'necromancer' | 'double' | 'mage' | 'moth' | 'gargoyle' | 'hellhound' | 'treasure' | 'ratKing';
/** Whatever takes a heart in the maze: a monster, a trap, or a price you paid. */
export type Cause = Kind | 'arrow' | 'vent' | 'falseDoor' | 'brimstone' | 'outcast' | 'twins' | 'arena' | 'stall';

export type Hit = { by: Cause; floor: number; n: number };
export type FloorTally = { floor: number; ms: number; swipes: number; hearts: number; twist?: string; seed?: number }; // hearts: as you arrived. seed: src/seed.ts
export type Fight = { boss: BossKey; floor: number; turns: number; hp: number; of: number; won: boolean }; // hp: yours, after the last turn
export type Chest = { floor: number; prize: string; curse: string }; // prize: "ram", "blast +2", or "ram and blast +2" for Latch, who takes both
/** A game against the Outcast. No `won`: the app was closed in the middle of it, which loses the bet too. */
export type Bet = { floor: number; game: GameKey; won?: boolean };
/** Relics or runes you could pick from, and the one you took, if any. */
export type Offered = { floor: number; kind: 'relic' | 'rune' | 'class'; of: string[]; took?: string };
/** `first`: your first win over a boss, which ends the run there (src/firstWins.ts). */
export type End = { how: 'won' } | { how: 'first'; boss: BossKey } | { how: 'left' } | { how: 'died'; by: Cause | BossKey };

export type Tally = {
  ms: number; // in mazes and fights, without pauses and menus
  swipes: number; // glides
  gold: number; // earned, whatever became of it
  kills: Partial<Record<Kind, number>>;
  casts: Partial<Record<Spell, [maze: number, boss: number]>>; // a fused spell counts under the one whose button it's on
  hits: Hit[];
  floors: FloorTally[];
  fights: Fight[];
  chests: Chest[]; // cursed ones you took from
  bets: Bet[]; // the Outcast's games you played
  deals: { floor: number; what: string }[]; // the goblin market's specials
  forks: ForkTally[]; // where the stairs split: the doors, and the one you took
  offers: Offered[]; // the relic picks, and the runes at the Runesmith's or in a vault
  replays: number; // times a floor was started over, by leaving in the middle of it
  wind: number; // the floor Second wind saved you on; 0: it didn't
  partial?: number; // the floor counting began on, for a run from before there was a log
  end?: End; // set as the run ends
};

export const newTally = (partial?: number): Tally => ({ ms: 0, swipes: 0, gold: 0, kills: {}, casts: {}, hits: [], floors: [], fights: [], chests: [], bets: [], deals: [], forks: [], offers: [], replays: 0, wind: 0, ...(partial ? { partial } : {}) });

/** The tally in a save, or a partial one from this floor on if it has none. */
export function cleanTally(raw: Partial<Tally> | undefined, floor: number): Tally {
  if (!raw || ![raw.hits, raw.floors, raw.fights].every(Array.isArray)) return newTally(floor);
  return { ...newTally(), ...raw };
}

/** Call as a floor starts. The same one again means it was left halfway. */
export function startFloor(t: Tally, floor: number, hearts: number, twist?: string, seed?: number): FloorTally {
  const last = t.floors[t.floors.length - 1];
  if (last?.floor === floor) {
    if (last.ms > 0) t.replays++;
    if (seed) last.seed = seed; // for a floor that began before floors had one
    return last;
  }
  const next: FloorTally = { floor, ms: 0, swipes: 0, hearts, ...(twist ? { twist } : {}), ...(seed ? { seed } : {}) };
  t.floors.push(next);
  return next;
}

/** Returns what takes it back, for a stake that's saved as lost until it's won. */
export function countHit(t: Tally, by: Cause, floor: number, n: number) {
  if (n <= 0) return () => {};
  const hit = { by, floor, n };
  t.hits.push(hit);
  return () => {
    const i = t.hits.lastIndexOf(hit);
    if (i >= 0) t.hits.splice(i, 1);
  };
}

/** Set `took` on what it returns. Opening the same menu again on a floor doesn't count twice. */
export function countOffer(t: Tally, kind: Offered['kind'], floor: number, of: string[]): Offered {
  let offer = t.offers.find((o) => o.kind === kind && o.floor === floor);
  if (!offer) t.offers.push((offer = { floor, kind, of }));
  if (!offer.took) offer.of = of;
  return offer;
}

export function countCastIn(t: Tally, spell: Spell, boss: boolean) {
  const [maze, fight] = t.casts[spell] ?? [0, 0];
  t.casts[spell] = boss ? [maze, fight + 1] : [maze + 1, fight];
}

/** The fight on this floor, begun or carried on. */
export function fightOn(t: Tally, boss: BossKey, floor: number): Fight {
  let fight = t.fights.find((f) => f.floor === floor);
  if (!fight) t.fights.push((fight = { boss, floor, turns: 0, hp: 0, of: 0, won: false }));
  return fight;
}
