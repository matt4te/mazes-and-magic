import Phaser from 'phaser';
import { pickFrom } from './seed';

export type Dir = 'N' | 'S' | 'E' | 'W';
export const DELTA: Record<Dir, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
export const OPPOSITE: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' };

/** A perfect maze (one path between any two cells): open[y][x] holds the directions with no wall. */
export function generateMaze(cols: number, rows: number, random = Math.random): Set<Dir>[][] {
  const open = Array.from({ length: rows }, () => Array.from({ length: cols }, () => new Set<Dir>()));
  const seen = new Set<string>(['0,0']);
  const stack: [number, number][] = [[0, 0]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = (Object.keys(DELTA) as Dir[]).filter((d) => {
      const nx = x + DELTA[d][0];
      const ny = y + DELTA[d][1];
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(`${nx},${ny}`);
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const d = pickFrom(options, random);
    const nx = x + DELTA[d][0];
    const ny = y + DELTA[d][1];
    open[y][x].add(d);
    open[ny][nx].add(OPPOSITE[d]);
    seen.add(`${nx},${ny}`);
    stack.push([nx, ny]);
  }
  return open;
}

/** Moves up to `count` walls within `reach` cells of (x, y): each time one opens, another closes on the loop that makes, so every cell can
 * still be reached. Walls of the cells in `held` stay as they are. If `ok()` says no in the end, it tries again from the start, and at last
 * leaves everything alone. Returns the walls that moved, each as a cell and a side. */
export function shiftWalls(open: Set<Dir>[][], x: number, y: number, reach: number, count: number, held: Set<string>, ok: () => boolean) {
  type Wall = { x: number; y: number; d: Dir };
  const other = ({ x, y, d }: Wall) => ({ x: x + DELTA[d][0], y: y + DELTA[d][1], d: OPPOSITE[d] });
  const put = (w: Wall, wall: boolean) => {
    for (const s of [w, other(w)]) {
      if (wall) open[s.y][s.x].delete(s.d);
      else open[s.y][s.x].add(s.d);
    }
  };
  const loose = (c: { x: number; y: number }) => c.x >= 0 && c.y >= 0 && c.y < open.length && c.x < open[0].length && Math.abs(c.x - x) <= reach && Math.abs(c.y - y) <= reach && !held.has(`${c.x},${c.y}`);
  const name = ({ x, y, d }: Wall) => (d === 'S' ? `${x},${y + 1},N` : d === 'E' ? `${x + 1},${y},W` : `${x},${y},${d}`);
  const walls: Wall[] = [];
  for (let cy = y - reach; cy <= y + reach; cy++) {
    for (let cx = x - reach; cx <= x + reach; cx++) for (const d of ['E', 'S'] as Dir[]) if (loose({ x: cx, y: cy }) && loose(other({ x: cx, y: cy, d }))) walls.push({ x: cx, y: cy, d });
  }
  // The walk from one side of a wall to the other, as the openings it passes through.
  const way = (from: Wall) => {
    const to = other(from);
    const came = new Map<string, Wall | null>([[`${from.x},${from.y}`, null]]);
    const queue = [{ x: from.x, y: from.y }];
    for (let c = queue.shift(); c; c = queue.shift()) {
      for (const d of open[c.y][c.x]) {
        const n = other({ ...c, d });
        if (came.has(`${n.x},${n.y}`)) continue;
        came.set(`${n.x},${n.y}`, { ...c, d });
        queue.push({ x: n.x, y: n.y });
      }
    }
    const path: Wall[] = [];
    for (let step = came.get(`${to.x},${to.y}`); step; step = came.get(`${step.x},${step.y}`)) path.push(step);
    return path;
  };
  for (let tries = 0; tries < 6; tries++) {
    const moved: Wall[] = [];
    const touched = new Set<string>();
    for (const w of Phaser.Utils.Array.Shuffle([...walls])) {
      if (moved.length >= count * 2) break;
      if (open[w.y][w.x].has(w.d) || touched.has(name(w))) continue;
      const shut = way(w).filter((o) => loose(o) && loose(other(o)) && !touched.has(name(o)));
      if (!shut.length) continue;
      const o = Phaser.Utils.Array.GetRandom(shut) as Wall;
      put(w, false);
      put(o, true);
      touched.add(name(w)).add(name(o));
      moved.push(w, o);
    }
    if (ok()) return moved;
    for (let i = moved.length - 1; i >= 0; i--) put(moved[i], i % 2 === 0);
  }
  return [];
}
