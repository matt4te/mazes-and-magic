// The new mazes: a shape for each zone, loops, and a start anywhere along the outer edge. No Phaser here, so `npm run sim -- mazes` can check them.
// Every run has used them since 2026-12-24. Before that, floors came straight from generateMaze(), from the top left corner.
import { DEEP_FIRST, ZONE_FLOORS } from './battle';
import { DELTA, Dir, generateMaze, OPPOSITE } from './maze';
import { pickFrom, shuffle, stream } from './seed';

/** Whether floors have terrain. Always, in the game: only `npm run sim -- mazes` turns it off, to compare with the old mazes. */
export const newMaze = { on: true };

export type Shape = 'branchy' | 'halls' | 'winding' | 'mirrored';
type Open = Set<Dir>[][];
type Random = () => number;

const ALL: Shape[] = ['branchy', 'halls', 'winding', 'mirrored']; // for the Sanctum, in an order old seeds rely on
const ZONES: (Shape | null)[] = ['branchy', 'halls', 'winding', 'halls', 'branchy', 'winding', 'mirrored', null]; // null: a different one each floor

const HALL_STRAIGHT = 0.6; // chance that a hall goes straight on where it could turn
const BRANCH_ON = 0.7; // chance that a branchy maze goes on from its newest cell; otherwise it branches off anywhere
const LOOP_LEAST = [16, 10, 6]; // steps a loop saves you from walking, at least: the first that can be had
const LOOP_MOST = 0.18; // and at most, as a share of the cells, or one loop would skip most of the maze
const START_FAR = 0.9; // a start's farthest cell is at least this share of the best start's

const COLS = [7, 8, 9, 10, 10, 11, 11, 11]; // for each zone. 'mirrored' needs an odd number, so both zones that can have it do
const DEEP_SIZE = { cols: 15, rows: 22 };

/** How big a floor is: one size for each zone, in a portrait shape, so the cells stay swipeable. */
export function mazeSize(level: number) {
  if (level >= DEEP_FIRST) return { ...DEEP_SIZE };
  const cols = COLS[Math.floor((level - 1) / ZONE_FLOORS)];
  return { cols, rows: Math.round(cols * 1.45) };
}

/** Everyone and everything that could want a dead end of its own on this floor, all at once, which never really happens. */
export const endsWanted = (floor: number) => 1 + Number(floor < 31) + Number(floor <= DEEP_FIRST - 1) + 2 * Number(floor >= 10) + 4 * Number(floor >= 11 && floor <= DEEP_FIRST - 1) + Number(floor >= 13) + 2 * Number(floor >= 19) + (floor >= 25 && floor < 28 ? 2 : floor >= 28 && floor < 31 ? 1 : 0);
/** Whether a maze has that many. Deep runs never ask: their mazes are big, and their old seeds must hold. */
export const enoughEnds = (open: Open, level: number) => level >= DEEP_FIRST || open.flat().filter((ways) => ways.size === 1).length >= endsWanted(level);

/** `n`: the floor's seed, which decides it in the Sanctum. */
export function shapeOf(level: number, n: number): Shape {
  if (level >= DEEP_FIRST) return 'winding';
  return ZONES[Math.floor((level - 1) / ZONE_FLOORS)] ?? pickFrom(ALL, stream(`${n} ${level} shape`));
}

/** Whether this floor's shape is up to its seed. */
export const anyShape = (level: number) => level < DEEP_FIRST && ZONES[Math.floor((level - 1) / ZONE_FLOORS)] === null;

/** How many loops a floor has. */
export function loopsOn(level: number, random: Random) {
  if (level === 1) return 0;
  if (level <= 6) return 1 + Math.floor(random() * 2);
  return level <= 10 ? 2 : level <= 16 ? 3 : 4;
}

const flip: Record<Dir, Dir> = { N: 'N', S: 'S', E: 'W', W: 'E' };
const solidMaze = (cols: number, rows: number): Open => Array.from({ length: rows }, () => Array.from({ length: cols }, () => new Set<Dir>()));
function join(open: Open, x: number, y: number, d: Dir) {
  open[y][x].add(d);
  open[y + DELTA[d][1]][x + DELTA[d][0]].add(OPPOSITE[d]);
}

/** A maze of this shape, with one way between any two cells but for its loops. 'mirrored' needs an odd number of columns, as the last two zones have. */
export function shapedMaze(shape: Shape, cols: number, rows: number, loops: number, random: Random): Open {
  const most = Math.round(cols * rows * LOOP_MOST);
  if (shape === 'mirrored') return mirroredMaze(cols, rows, loops, most, random);
  const open = shape === 'winding' ? generateMaze(cols, rows, random) : grow(cols, rows, shape === 'halls' ? 1 : BRANCH_ON, shape === 'halls' ? HALL_STRAIGHT : 0, random);
  // Last, so what flees from you takes the old way when both are as good: it hardly ever escapes through a loop.
  addLoops(open, loops, most, random);
  return open;
}

/** Grows from the top left corner. `on`: the chance to go on from the newest cell, and not any other. `straight`: the chance to keep its direction. */
function grow(cols: number, rows: number, on: number, straight: number, random: Random): Open {
  const open = solidMaze(cols, rows);
  const seen = new Set([0]);
  const live: { x: number; y: number; d: Dir | null }[] = [{ x: 0, y: 0, d: null }];
  while (live.length) {
    const i = random() < on ? live.length - 1 : Math.floor(random() * live.length);
    const { x, y, d: was } = live[i];
    const ways = (Object.keys(DELTA) as Dir[]).filter((d) => {
      const [nx, ny] = [x + DELTA[d][0], y + DELTA[d][1]];
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(ny * cols + nx);
    });
    if (!ways.length) {
      live.splice(i, 1);
      continue;
    }
    const d = was && ways.includes(was) && random() < straight ? was : pickFrom(ways, random);
    join(open, x, y, d);
    const next = { x: x + DELTA[d][0], y: y + DELTA[d][1], d };
    seen.add(next.y * cols + next.x);
    live.push(next);
  }
  return open;
}

/** Walking steps from a cell to every other, by y * cols + x (-1 if it can't be reached), and one of the farthest cells. */
export function stepsFrom(open: Open, x: number, y: number) {
  const cols = open[0].length;
  const steps = new Array<number>(cols * open.length).fill(-1);
  const queue = [y * cols + x];
  steps[queue[0]] = 0;
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i];
    for (const d of open[Math.floor(at / cols)][at % cols]) {
      const to = at + DELTA[d][1] * cols + DELTA[d][0];
      if (steps[to] >= 0) continue;
      steps[to] = steps[at] + 1;
      queue.push(to);
    }
  }
  return { steps, last: queue[queue.length - 1] };
}

// Opens walls between two cells that already have two ways out, so no dead end is used up, or three if there's no other place.
// The loops lie apart from each other if they can.
function addLoops(open: Open, count: number, most: number, random: Random) {
  const [cols, rows] = [open[0].length, open.length];
  const walls: { x: number; y: number; d: Dir }[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (const d of ['E', 'S'] as Dir[]) if ((d === 'E' ? x < cols - 1 : y < rows - 1) && !open[y][x].has(d)) walls.push({ x, y, d });
  shuffle(walls, random);
  const made: { x: number; y: number }[] = [];
  const tries = [...LOOP_LEAST.map((least, i) => ({ least, apart: (cols + rows) / (5 + 3 * i), ways: 2, most })), { least: LOOP_LEAST[2], apart: 0, ways: 3, most }, { least: 4, apart: 0, ways: 3, most: Infinity }];
  for (const t of tries) {
    for (const { x, y, d } of walls) {
      if (made.length >= count) return;
      const [nx, ny] = [x + DELTA[d][0], y + DELTA[d][1]];
      const ways = [open[y][x].size, open[ny][nx].size];
      if (open[y][x].has(d) || Math.min(...ways) < 2 || Math.max(...ways) > t.ways || made.some((m) => Math.abs(m.x - x) + Math.abs(m.y - y) < t.apart)) continue;
      const round = stepsFrom(open, x, y).steps[ny * cols + nx];
      if (round < t.least || round > t.most) continue;
      join(open, x, y, d);
      made.push({ x, y });
    }
  }
}

// The left half and its reflection, on either side of a middle column. That column is cut into stretches, each with one crossing, so
// every stretch after the first makes a loop. With three loops or more, two of them are a pair in the halves.
function mirroredMaze(cols: number, rows: number, loops: number, most: number, random: Random): Open {
  const mid = Math.floor(cols / 2);
  const half = generateMaze(mid, rows, random);
  const pairs = loops >= 3 ? 1 : 0;
  addLoops(half, pairs, most, random);
  const open = solidMaze(cols, rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < mid; x++) {
      for (const d of half[y][x]) {
        open[y][x].add(d);
        open[y][cols - 1 - x].add(flip[d]);
      }
    }
  }
  const stretches = loops - 2 * pairs + 1;
  const cuts = Array.from({ length: stretches + 1 }, (_, i) => Math.round((rows * i) / stretches + (i % stretches ? (random() - 0.5) * 4 : 0)));
  for (let i = 0; i < stretches; i++) {
    for (let y = cuts[i]; y < cuts[i + 1] - 1; y++) join(open, mid, y, 'S');
    const at = shuffle(Array.from({ length: cuts[i + 1] - cuts[i] }, (_, k) => cuts[i] + k), random);
    const y = at.find((r) => half[r][mid - 1].size === 2) ?? at.find((r) => half[r][mid - 1].size > 1) ?? at[0];
    join(open, mid, y, 'W');
    join(open, mid, y, 'E');
  }
  return open;
}

/** Where you start: on the outer edge, not in a dead end, and with somewhere far away for the exit. */
export function edgeStart(open: Open, random: Random): [number, number] {
  const [cols, rows] = [open[0].length, open.length];
  // The farthest cell from anywhere is one of the maze's two ends, near enough.
  const one = stepsFrom(open, 0, 0).last;
  const a = stepsFrom(open, one % cols, Math.floor(one / cols));
  const b = stepsFrom(open, a.last % cols, Math.floor(a.last / cols));
  const edge: { xy: [number, number]; far: number }[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const outer = x === 0 || y === 0 || x === cols - 1 || y === rows - 1;
      if (outer && open[y][x].size > 1) edge.push({ xy: [x, y], far: Math.max(a.steps[y * cols + x], b.steps[y * cols + x]) });
    }
  }
  const best = Math.max(...edge.map((e) => e.far));
  return pickFrom(edge.filter((e) => e.far >= best * START_FAR), random).xy;
}
