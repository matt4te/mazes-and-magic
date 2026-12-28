// The number behind each floor: with it, the floor's maze, people, monsters, items and traps can be made again. No Phaser here.
// It covers how a floor starts. What happens on it later (where monsters wander, what an orb charges) stays random.
import type { Trick } from './champion';
import type { Mode } from './difficulty';
import type { Strange } from './strange';

/** Rolled as you reach a floor, and saved. `floor`: the one it's for. `shapes`: what the Sanctum's floors have looked like so far, so that none comes twice (src/shapes.ts), and `lands` their terrain (src/terrain.ts). */
export type SeedSpot = { floor: number; n: number; shapes?: string[]; lands?: string[] };

/** What a floor held as you first reached it, which the number also says: the save forgets some of them once they're gone, and
 * everything else must stay where it was. */
// `twins`: whoever fuses spells here, the Twins or the Tinker.
export type Guests = { mode: Mode; outcast: boolean; smith: boolean; twins: boolean; vault: boolean; fake: boolean; friend: boolean; treasure: boolean; trick: Trick | null; chest: boolean; strange: Strange | null };

// How they're packed into the number's last 16 bits. Only ever add to the end of these lists, or old numbers change their meaning.
const MODES: Mode[] = ['chilling', 'gaming', 'locking']; // room for 4
const FLAGS = ['outcast', 'smith', 'twins', 'vault', 'fake', 'friend', 'treasure'] as const; // full. `twins` is the Tinker on her floors, 5 to 9, where they never are
const TRICKS: (Trick | null)[] = [null, 'fast', 'split', 'shield']; // full: the 4 after them mean the same, with a cursed chest
const TWISTS: (Strange | null)[] = [null, 'dark', 'rats', 'market', 'lantern', 'payday', 'silence', 'wild', 'frozen', 'flood', 'restless', 'brawl']; // room for 16
const PACKED = 2 ** 16;
const MOST = Math.floor(1e10 / PACKED); // so a number never has more than 10 digits

/** A new number for a floor that holds these. The daily dungeon can pass a `random` of its own. */
export function makeSeed(g: Guests, random = Math.random) {
  const flags = FLAGS.reduce((sum, key, i) => sum + (g[key] ? 2 ** i : 0), 0);
  const packed = Math.max(0, MODES.indexOf(g.mode)) + 4 * (flags + 128 * (Math.max(0, TRICKS.indexOf(g.trick)) + (g.chest ? TRICKS.length : 0) + 8 * Math.max(0, TWISTS.indexOf(g.strange))));
  return (1 + Math.floor(random() * (MOST - 1))) * PACKED + packed;
}

export function guestsIn(n: number): Guests {
  const packed = n % PACKED;
  const flags = Math.floor(packed / 4) % 128;
  const has = (key: (typeof FLAGS)[number]) => Math.floor(flags / 2 ** FLAGS.indexOf(key)) % 2 === 1;
  return {
    mode: MODES[packed % 4] ?? 'gaming',
    outcast: has('outcast'),
    smith: has('smith'),
    twins: has('twins'),
    vault: has('vault'),
    fake: has('fake'),
    friend: has('friend'),
    treasure: has('treasure'),
    trick: TRICKS[Math.floor(packed / 512) % TRICKS.length],
    chest: Math.floor(packed / 512) % 8 >= TRICKS.length,
    strange: TWISTS[Math.floor(packed / 4096)] ?? null,
  };
}

export const noSeed = (): SeedSpot => ({ floor: 0, n: 0 });
/** The one in a save, or none yet: MazeScene rolls it as the floor starts. */
export const cleanSeed = (was?: SeedSpot): SeedSpot => (was && Number.isSafeInteger(was.n) && was.n > 0 && Number.isInteger(was.floor) ? { floor: was.floor, n: was.n, ...(Array.isArray(was.shapes) ? { shapes: [...was.shapes] } : {}), ...(Array.isArray(was.lands) ? { lands: [...was.lands] } : {}) } : noSeed());

/** Random numbers from 0 to 1 that are always the same for the same name. Each part of a floor has a name of its own, so a change to one moves nothing else. */
export function stream(name: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), h | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

export const pickFrom = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)];

/** Shuffles the list itself, and returns it. */
export function shuffle<T>(list: T[], random: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
