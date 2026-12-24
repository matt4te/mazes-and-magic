// The Binding: the Twins' game, where two spirits become one. This is its rules and its boards; src/bindingPlay.ts draws it.
// No Phaser here, so a script can check the boards. Every swipe moves both spirits, but the second one mirrors east and west. They glide until
// a stone or the edge stops them, pass over nothing that isn't there, and fall into pits.

export type Way = 'N' | 'S' | 'E' | 'W';
const STEP: Record<Way, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const MIRROR: Record<Way, Way> = { N: 'N', S: 'S', E: 'W', W: 'E' };
export const WAYS: Way[] = ['N', 'S', 'E', 'W'];

export type Spot = { x: number; y: number };
export type Pair = [Spot, Spot];
export type Board = {
  cols: number;
  rows: number;
  stones: Set<string>;
  pits: Set<string>;
  rune: Spot | null; // both must be on it at the end of a swipe. Without one, they only have to touch
  start: Pair;
  swipes: number; // that you get
  best: number; // the fewest it takes
};

const at = (s: Spot) => `${s.x},${s.y}`;
const same = (a: Spot, b: Spot) => a.x === b.x && a.y === b.y;

export type Glide = { paths: [Spot[], Spot[]]; met: boolean; fell: [boolean, boolean] }; // paths: every cell each one enters, a tick at a time

/** What a swipe does. The spirits move a cell at a time, together, so they can meet on the way. The rune holds whoever reaches it. */
export function glide(b: Board, from: Pair, way: Way): Glide {
  const ways: [Way, Way] = [way, MIRROR[way]];
  const now: Pair = [from[0], from[1]];
  const paths: [Spot[], Spot[]] = [[], []];
  const going = [true, true];
  const fell: [boolean, boolean] = [false, false];
  while (going[0] || going[1]) {
    const was: Pair = [now[0], now[1]];
    for (const i of [0, 1] as const) {
      if (!going[i]) continue;
      const to = { x: now[i].x + STEP[ways[i]][0], y: now[i].y + STEP[ways[i]][1] };
      if (to.x < 0 || to.y < 0 || to.x >= b.cols || to.y >= b.rows || b.stones.has(at(to))) {
        going[i] = false;
        continue;
      }
      now[i] = to;
      paths[i].push(to);
      if (b.pits.has(at(to))) fell[i] = true;
      if (fell[i] || (b.rune && same(to, b.rune))) going[i] = false;
    }
    if (fell[0] || fell[1]) return { paths, met: false, fell };
    // In the same cell, or swapping cells. With a rune they pass through each other.
    if (!b.rune && (same(now[0], now[1]) || (same(now[0], was[1]) && same(now[1], was[0])))) return { paths, met: true, fell };
  }
  return { paths, met: !!b.rune && same(now[0], b.rune) && same(now[1], b.rune), fell };
}

/** Where they stand after it. */
export const after = (from: Pair, { paths }: Glide): Pair => [paths[0].at(-1) ?? from[0], paths[1].at(-1) ?? from[1]];

/** The fewest swipes that bring them together, or Infinity. */
export function fewest(b: Board): number {
  const key = (p: Pair) => `${at(p[0])};${at(p[1])}`;
  const seen = new Set([key(b.start)]);
  let edge: Pair[] = [b.start];
  for (let n = 1; edge.length; n++) {
    const next: Pair[] = [];
    for (const p of edge) {
      for (const way of WAYS) {
        const g = glide(b, p, way);
        if (g.met) return n;
        if (g.fell[0] || g.fell[1]) continue;
        const to = after(p, g);
        if (seen.has(key(to))) continue;
        seen.add(key(to));
        next.push(to);
      }
    }
    edge = next;
  }
  return Infinity;
}

type Level = { cols: number; rows: number; stones: number; pits: number; rune: boolean; best: [number, number] };
/** The three boards of a binding. `best` is the range its shortest answer must fall in. */
export const LEVELS: Level[] = [
  { cols: 6, rows: 7, stones: 8, pits: 0, rune: false, best: [3, 4] },
  { cols: 7, rows: 8, stones: 9, pits: 4, rune: false, best: [4, 5] },
  { cols: 7, rows: 8, stones: 9, pits: 3, rune: true, best: [5, 6] },
];
/** The Twins' second visit asks one more swipe of you on each. */
const HARDER = 1;
export const SPARE = 3; // swipes more than the shortest answer

/** A random board that can always be solved. */
export function makeBinding(round: number, visit = 0, random = Math.random): Board {
  const l = LEVELS[round];
  const pick = (n: number) => Math.floor(random() * n);
  for (;;) {
    const taken = new Set<string>();
    const free = (inside: (s: Spot) => boolean = () => true): Spot => {
      for (;;) {
        const s = { x: pick(l.cols), y: pick(l.rows) };
        if (taken.has(at(s)) || !inside(s)) continue;
        taken.add(at(s));
        return s;
      }
    };
    // One starts on each side.
    const start: Pair = [free((s) => s.x < Math.floor(l.cols / 2)), free((s) => s.x >= Math.ceil(l.cols / 2))];
    const rune = l.rune ? free((s) => s.x > 0 && s.x < l.cols - 1 && s.y > 0 && s.y < l.rows - 1) : null;
    const board: Board = {
      cols: l.cols,
      rows: l.rows,
      start,
      rune,
      stones: new Set(Array.from({ length: l.stones }, () => at(free()))),
      pits: new Set(Array.from({ length: l.pits }, () => at(free()))),
      swipes: 0,
      best: 0,
    };
    board.best = fewest(board);
    if (board.best < l.best[0] + visit * HARDER || board.best > l.best[1] + visit * HARDER) continue;
    board.swipes = board.best + SPARE;
    return board;
  }
}
