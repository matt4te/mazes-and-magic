// The fork in the stairs: once in every zone from floor 4 the way down splits, and each door hints at what's on the floor behind it.
// No Phaser here. The screen is ForkScene, and what's behind each door plays as it does on any other floor.
import { LAST_FLOOR, ZONE_FLOORS } from './battle';
import { championFor, rollChampion } from './champion';
import { chestFor } from './chest';
import type { Run } from './run';
import { smithFor } from './runes';
import { askedFork } from './store';
import { tinkerFor } from './fusion';
import { canBeStrange, rollStrange, twist } from './strange';
import { maxHearts } from './upgrades';
import { vaultFor } from './vault';

export type Door = 'growl' | 'gold' | 'chains' | 'light' | 'silence';

/** `floor`: the one in this zone that a fork leads to (0: none). `doors`: the two you're standing in front of, saved so that nothing changes them. */
export type ForkSpot = { floor: number; doors?: Door[] };
/** For the run log. */
export type ForkTally = { floor: number; doors: Door[]; took: Door };

type DoorInfo = { key: Door; hint: string; text: string };
/** A hint always means the same: a champion, the treasure goblin, a cursed chest, a strange floor, and few monsters for little pay, with a heart back as you go in. */
export const DOORS: DoorInfo[] = [
  { key: 'growl', hint: 'Something growls', text: '#ff9a7a' },
  { key: 'gold', hint: 'It smells of gold', text: '#ffd166' },
  { key: 'chains', hint: 'A chest whispers your name', text: '#c4a8ff' },
  { key: 'light', hint: 'A strange light', text: '#7bdff2' },
  { key: 'silence', hint: 'Silence', text: '#dfe3f5' },
];
export const doorInfo = (key: Door) => DOORS.find((d) => d.key === key)!;
const isDoor = (key: unknown): key is Door => DOORS.some((d) => d.key === key);

export const FORK_FROM = 4;
const SILENCE_CHANCE = 0.2; // when there's room for it. With the times nothing else fits, that makes about one fork in three
const zone = (floor: number) => Math.floor((floor - 1) / ZONE_FLOORS);

/** The one from the save if it's for this zone, or else a new one, never to the floor you're on: that one is already made. */
export function forkFor(level: number, was?: Partial<ForkSpot>, deep = false): ForkSpot {
  if (deep || level < FORK_FROM || level > LAST_FLOOR) return { floor: 0 };
  if (was && Number.isInteger(was.floor) && was.floor! > 0 && zone(was.floor!) === zone(level)) {
    const doors = was.floor === level && Array.isArray(was.doors) ? was.doors.filter(isDoor) : [];
    return { floor: was.floor!, ...(doors.length === 2 ? { doors } : {}) };
  }
  const last = (zone(level) + 1) * ZONE_FLOORS;
  const left = last - level; // floors of this zone still ahead: 2 on its first
  return { floor: left > 0 ? level + 1 + Math.floor(Math.random() * left) : 0 };
}

const shuffled = <T>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/**
 * Call once you've taken the stairs to `run.level`, before saving: if they split there, this picks the two doors and puts what they
 * promise on that floor. Nothing is added to the run: a champion or a chest behind a door is the one that was coming anyway.
 */
export function splitStairs(run: Run) {
  const { level, deep } = run;
  const asked = askedFork !== null && level >= FORK_FROM && level <= LAST_FLOOR;
  if (deep || (!asked && run.fork.floor !== level)) return;
  run.champion = championFor(level, run.champion);
  run.chest = chestFor(level, run.chest, run.tinker.floor && Math.max(level, run.tinker.floor));
  run.tinker = tinkerFor(level, run.tinker, [run.outcast.floor, run.chest.floor, run.friend.floor], deep);
  run.smith = smithFor(level, run.smith, run.outcast.floor);
  run.vault = vaultFor(level, run.vault, [run.smith.floor, run.outcast.floor]);
  const champion = run.champion.trick !== null && run.champion.floor >= level;
  const chest = !run.chest.taken && run.chest.floor >= level && run.tinker.floor !== level && !(run.curse && run.curse.left > 0);
  const before = run.strange.floor === level - 1 && run.strange.kind && run.strange.kind !== 'silence';
  const strange = !before && canBeStrange(level) && ![run.smith.floor, run.vault.floor, run.friend.floor, run.tinker.floor].includes(level);

  // What was already on this floor is always behind one of the doors, or it would be there unannounced.
  const doors: Door[] = [];
  const wanted = (askedFork ?? '').split(',').filter(isDoor).filter((d) => d !== 'light' || canBeStrange(level));
  if (asked) doors.push(...new Set(wanted));
  else {
    if (champion && run.champion.floor === level) doors.push('growl');
    if (chest && run.chest.floor === level) doors.push('chains');
  }
  const add = (door: Door) => doors.length < 2 && !doors.includes(door) && doors.push(door);
  if (Math.random() < SILENCE_CHANCE) add('silence');
  const others: Door[] = ['gold', ...(champion ? ['growl' as const] : []), ...(chest ? ['chains' as const] : []), ...(strange ? ['light' as const] : [])];
  for (const door of shuffled(others)) add(door);
  add('silence');
  doors.length = 2;

  run.fork = { floor: level, doors: shuffled(doors) };
  const has = (door: Door) => doors.includes(door);
  if (has('growl')) run.champion = { floor: level, trick: run.champion.trick ?? rollChampion(level).trick };
  if (has('chains')) run.chest = { floor: level, taken: false };
  run.treasure = { floor: level, here: has('gold') };
  const last = [run.strange.kind, run.strange.last].find((k) => k && k !== 'silence') ?? undefined;
  run.strange = { floor: level, ...twist(has('light') ? rollStrange(level, last) : null), last };
}

export const SILENCE_HEARTS = 1;

/** Through one of the doors: what was behind the other is gone for good. Save the run after. Returns the hearts it gave back. */
export function takeDoor(run: Run, took: Door) {
  const { floor, doors } = run.fork;
  if (!doors?.includes(took)) return 0;
  const left = (door: Door) => door !== took && doors.includes(door);
  if (left('growl')) run.champion = { ...run.champion, trick: null };
  if (left('chains')) run.chest = { ...run.chest, taken: true };
  if (left('gold')) run.treasure = { floor, here: false };
  if (left('light')) run.strange = { floor, kind: null, last: run.strange.last };
  if (took === 'silence') run.strange = { floor, kind: 'silence', last: run.strange.last };
  run.fork = { floor };
  run.log.forks.push({ floor, doors, took });
  const healed = took === 'silence' ? Math.max(0, Math.min(SILENCE_HEARTS, maxHearts(run.perks, run.mode, run.relics) - run.hearts)) : 0;
  run.hearts += healed;
  return healed;
}
