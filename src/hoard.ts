// The goblin's hoard: now and then, catching the treasure goblin opens a portal to a room full of gold.
// No Phaser here, so rooms can be checked in Node (`npm run sim -- hoard`). The room itself is HoardScene.
import type { Dir } from './maze';
import { askedHoard } from './store';

const HOARD_FROM = 10; // when gold starts to matter: the first floor with specials, runes and vaults
const HOARD_CHANCE = 0.3; // of each catch, which makes about one a run

export const hoardOpens = (floor: number) => askedHoard || (floor >= HOARD_FROM && Math.random() < HOARD_CHANCE);

export const HOARD_MS = 12000; // until the portal closes
export const HOARD_STEP_MS = 50; // per cell of a glide
export const HOARD_COLS = 9;
export const HOARD_ROWS = 13;
const PILLARS = 14;
const COINS = 20;
const SACKS = 5;
const BY_WALL = 3; // of the coins lie along the outer walls, which are easy to sweep; the rest, and every sack, lie farther in
export const SACK_GOLD = 3;

type Cell = { x: number; y: number };
/** `gold` maps a cell ("x,y") to what lies there: 1 for a coin, SACK_GOLD for a sack. `start` is where the portal drops you. */
export type HoardRoom = { pillars: Set<string>; gold: Map<string, number>; start: Cell };

// The same as DELTA in src/maze.ts, which needs Phaser.
const STEPS: Record<Dir, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
export const DIRS = Object.keys(STEPS) as Dir[];
const id = (c: Cell) => `${c.x},${c.y}`;

/** The cells a glide crosses: on until a wall or a pillar, with no stops at openings as in the maze. */
export function hoardGlide(pillars: Set<string>, from: Cell, d: Dir): Cell[] {
  const path: Cell[] = [];
  for (let { x, y } = from; ; ) {
    x += STEPS[d][0];
    y += STEPS[d][1];
    if (x < 0 || y < 0 || x >= HOARD_COLS || y >= HOARD_ROWS || pillars.has(`${x},${y}`)) return path;
    path.push({ x, y });
  }
}

// Every cell you can stop on from here.
function stopsFrom(pillars: Set<string>, start: Cell) {
  const stops = new Map([[id(start), start]]);
  for (const at of stops.values()) {
    for (const d of DIRS) {
      const end = hoardGlide(pillars, at, d).at(-1);
      if (end) stops.set(id(end), end);
    }
  }
  return stops;
}

const shuffled = <T>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** A new room. Gold only lies where a glide can cross it, and nothing you do can put any of it out of reach. */
export function makeHoard(): HoardRoom {
  const start = { x: (HOARD_COLS - 1) / 2, y: (HOARD_ROWS - 1) / 2 };
  for (;;) {
    // Pillars go anywhere but around the start. Some have to touch the outer walls: without those, a glide only ever leads round the edge.
    const pillars = new Set<string>();
    const spots: Cell[] = [];
    for (let y = 0; y < HOARD_ROWS; y++) for (let x = 0; x < HOARD_COLS; x++) if (Math.max(Math.abs(x - start.x), Math.abs(y - start.y)) > 1) spots.push({ x, y });
    for (const c of shuffled(spots).slice(0, PILLARS)) pillars.add(id(c));
    // The stops you can always get back to, whatever you do. Gold only counts if a glide from one of those crosses it.
    const all = [...stopsFrom(pillars, start).values()];
    const reach = all.map((s) => stopsFrom(pillars, s));
    const stops = all.filter((s) => reach.every((r) => r.has(id(s))));
    if (!stops.length) continue;
    // How many glides cross each cell. Few means you have to work out how to get there.
    const crossed = new Map<string, number>();
    for (const s of stops) for (const d of DIRS) for (const c of hoardGlide(pillars, s, d)) crossed.set(id(c), (crossed.get(id(c)) ?? 0) + 1);
    crossed.delete(id(start));
    const byWall = ([key]: [string, number]) => {
      const [x, y] = key.split(',').map(Number);
      return x === 0 || y === 0 || x === HOARD_COLS - 1 || y === HOARD_ROWS - 1;
    };
    const inside = shuffled([...crossed].filter((c) => !byWall(c))).sort((a, b) => a[1] - b[1]).map(([key]) => key);
    const edge = shuffled([...crossed].filter(byWall)).map(([key]) => key);
    const sacks: string[] = [];
    for (const key of inside) {
      const [x, y] = key.split(',').map(Number);
      const near = sacks.some((o) => {
        const [ox, oy] = o.split(',').map(Number);
        return Math.abs(x - ox) + Math.abs(y - oy) < 4;
      });
      if (!near) sacks.push(key);
      if (sacks.length === SACKS) break;
    }
    const coins = [...shuffled(inside.filter((key) => !sacks.includes(key))).slice(0, COINS - BY_WALL), ...edge.slice(0, BY_WALL)];
    if (sacks.length < SACKS || coins.length < COINS) continue;
    return { pillars, start, gold: new Map([...sacks.map((k) => [k, SACK_GOLD] as const), ...coins.map((k) => [k, 1] as const)]) };
  }
}
