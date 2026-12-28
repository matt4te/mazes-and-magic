// The terrain of the new mazes: what each zone's floor and walls do. No Phaser here, so `npm run sim -- mazes` can check it.
// It never comes in deep runs.
import { DEEP_FIRST, ZONE_FLOORS } from './battle';
import { DELTA, Dir, OPPOSITE } from './maze';
import { pickFrom, shuffle, stream } from './seed';
import { newMaze, stepsFrom } from './shapes';

export type Terrain = 'violetTorch' | 'ice' | 'sand' | 'fadeWall' | 'gate';
type Open = Set<Dir>[][];
type Random = () => number;
type Cell = [number, number];

const ZONES: (Terrain | null)[] = [null, null, 'violetTorch', 'ice', 'sand', 'fadeWall', 'gate', null];

const MIXES: Terrain[][] = [['ice', 'sand'], ['ice', 'fadeWall'], ['ice', 'gate'], ['sand', 'fadeWall'], ['sand', 'gate'], ['fadeWall', 'gate']]; // for the Sanctum, in an order old seeds rely on
const SANCTUM = 22; // its first floor

/** What this floor has. `n`: its seed, which picks two kinds in the Sanctum. */
export function terrainOn(level: number, n: number): Terrain[] {
  if (!newMaze.on || level >= DEEP_FIRST) return [];
  if (level >= SANCTUM) return pickFrom(MIXES, stream(`${n} ${level} terrain`));
  const one = ZONES[Math.floor((level - 1) / ZONE_FLOORS)];
  return one ? [one] : [];
}

/** How many violet torches, patches of ice or sand, fading walls, or pairs of gates. Fewer in the Sanctum, where two kinds share a floor. */
export const TORCHES = 3;
export const PATCHES = 2;
export const sandsOn = (level: number) => (level >= SANCTUM ? 2 : 3);
export const gatePairsOn = (level: number) => (level >= SANCTUM ? 1 : 2);
export const fadingOn = (level: number) => (level >= SANCTUM ? 4 : level >= 18 ? 5 : 4);

// ---- Violet torches ----

export const TORCH_REACH = 2; // walking steps each one lights
const FROM_START = 6; // steps from where you start, at least, so its light never touches yours as you arrive
const APART = [10, 8, 6, 5]; // steps between two, at least: the first that can be had. At 5 their lights just miss each other
const AS_FLIES = 0.7; // and this share of it through the walls, so they're spread over the map

/** The cells whose north wall has a torch: that's the wall whose front you see. `quiet`: cells no torch may light (the exit, people). */
export function placeTorches(open: Open, count: number, [startX, startY]: Cell, quiet: Cell[], random: Random): Cell[] {
  const cols = open[0].length;
  const fromStart = stepsFrom(open, startX, startY).steps;
  const dark = new Set(quiet.flatMap(([x, y]) => stepsFrom(open, x, y).steps.flatMap((d, at) => (d <= TORCH_REACH ? [at] : []))));
  const spots: Cell[] = [];
  open.forEach((row, y) => row.forEach((ways, x) => !ways.has('N') && fromStart[y * cols + x] >= FROM_START && !dark.has(y * cols + x) && spots.push([x, y])));
  shuffle(spots, random);
  let best: Cell[] = [];
  for (const apart of APART) {
    const made: Cell[] = [];
    const near = new Set<number>();
    for (const [x, y] of spots) {
      if (made.length === count) return made;
      if (near.has(y * cols + x)) continue;
      made.push([x, y]);
      stepsFrom(open, x, y).steps.forEach((d, at) => (d < apart || Math.abs((at % cols) - x) + Math.abs(Math.floor(at / cols) - y) < apart * AS_FLIES) && near.add(at));
    }
    if (made.length > best.length) best = made;
    if (best.length === count) return best;
  }
  return best;
}

/** The cells those torches light, by y * cols + x, and how many steps each is from the nearest. */
export function litBy(open: Open, torches: Cell[]) {
  const lit = new Map<number, number>();
  for (const [x, y] of torches) stepsFrom(open, x, y).steps.forEach((d, at) => d <= TORCH_REACH && d < (lit.get(at) ?? Infinity) && lit.set(at, d));
  return lit;
}

// ---- Ice ----

export const RUN_UP = 3; // cells of ice you slide over before an opening, from one side at least, so there's time to swipe
const SIZE = [8, 14]; // cells in a patch
const HALL = [3, 11]; // cells in each straight stretch of it
const OPENINGS = 2; // that you'd slide past, at least
const ICE_FROM_START = 3; // steps
const DRAWN = 1500; // patches drawn at random, to choose from
const PICKS = 40; // ways to choose, when the first patches leave no room for the rest

const AXES: [Dir, Dir][] = [['W', 'E'], ['N', 'S']];

/** The openings you'd slide past in this ice: cells you can cross straight, with a way out at the side. `runUp`: cells of ice before it, from its better side. */
export function openingsIn(open: Open, ice: Set<number>) {
  const cols = open[0].length;
  const found: { at: number; runUp: number }[] = [];
  for (const at of ice) {
    const [x, y] = [at % cols, Math.floor(at / cols)];
    AXES.forEach(([a, b], i) => {
      const side = AXES[1 - i];
      if (!open[y][x].has(a) || !open[y][x].has(b) || !side.some((d) => open[y][x].has(d))) return;
      const run = (d: Dir) => {
        let [n, cx, cy] = [0, x, y];
        while (open[cy][cx].has(d) && ice.has((cy + DELTA[d][1]) * cols + cx + DELTA[d][0])) {
          cx += DELTA[d][0];
          cy += DELTA[d][1];
          n++;
        }
        return n;
      };
      found.push({ at, runUp: Math.max(run(a), run(b)) });
    });
  }
  return found;
}

/** Patches of ice, each one a few straight stretches that cross. `dry`: cells that never have any (the exit, people). There can be fewer than you ask for: then try another maze, LAY_TRIES times at most. */
export function placeIce(open: Open, count: number, [startX, startY]: Cell, dry: Cell[], random: Random): Set<number>[] {
  const cols = open[0].length;
  const barred = new Set(dry.map(([x, y]) => y * cols + x));
  stepsFrom(open, startX, startY).steps.forEach((d, at) => d < ICE_FROM_START && barred.add(at));
  const halls = hallsOf(open, barred);
  if (!halls.length) return [];
  const crossing = halls.map((h) => halls.filter((o) => o !== h && o.some((at) => h.includes(at))));
  const pool = new Map<string, Set<number>>();
  for (let i = 0; i < DRAWN; i++) {
    const ice = drawPatch(halls, crossing, random);
    if (ice.size < SIZE[0] || ice.size > SIZE[1]) continue;
    const key = [...ice].sort((a, b) => a - b).join();
    if (pool.has(key)) continue;
    const openings = openingsIn(open, ice);
    if (new Set(openings.map((o) => o.at)).size >= OPENINGS && openings.every((o) => o.runUp >= RUN_UP)) pool.set(key, ice);
  }
  let best: Set<number>[] = [];
  const all = [...pool.values()];
  for (let i = 0; i < PICKS && best.length < count; i++) {
    const patches: Set<number>[] = [];
    const near = new Set<number>(); // bare floor all round each one, or two would slide like one
    for (const patch of shuffle(all, random)) {
      if (patches.length === count) break;
      if ([...patch].some((at) => near.has(at))) continue;
      patches.push(patch);
      for (const at of patch) {
        near.add(at);
        for (const d of open[Math.floor(at / cols)][at % cols]) near.add(at + DELTA[d][1] * cols + DELTA[d][0]);
      }
    }
    if (patches.length > best.length) best = patches;
  }
  return best;
}

/** For a frozen floor: ice on every cell but these, and but the openings you'd have no time to swipe at. There you stop, as on any bare floor. */
export function freezeOver(open: Open, dry: Cell[]): Set<number> {
  const cols = open[0].length;
  const bare = new Set(dry.map(([x, y]) => y * cols + x));
  const ice = new Set(open.flatMap((row, y) => row.map((_, x) => y * cols + x)).filter((at) => !bare.has(at)));
  // A bare cell shortens the run-up to others, so it goes on until none is too short.
  for (;;) {
    const short = openingsIn(open, ice).filter((o) => o.runUp < RUN_UP);
    if (!short.length) return ice;
    for (const { at } of short) ice.delete(at);
  }
}

// Part of a hall, then parts of others that cross it, until it's big enough. Whether you can play on it is up to placeIce().
function drawPatch(halls: number[][], crossing: number[][][], random: Random): Set<number> {
  const any = <T>(list: T[]) => list[Math.floor(random() * list.length)];
  // Of any size, holding this cell of the hall.
  const cut = (hall: number[], keep: number) => {
    const size = Math.min(hall.length, HALL[0] + Math.floor(random() * (HALL[1] - HALL[0] + 1)));
    const i = hall.indexOf(keep);
    const from = Math.max(0, i - size + 1);
    const to = Math.min(i, hall.length - size);
    const at = from + Math.floor(random() * (to - from + 1));
    return hall.slice(at, at + size);
  };
  const first = any(halls);
  const ice = new Set(cut(first, any(first)));
  const used = [first];
  while (ice.size < SIZE[0]) {
    const next = used.flatMap((h) => crossing[halls.indexOf(h)]).filter((h) => !used.includes(h) && h.some((at) => ice.has(at)));
    if (!next.length) break;
    const hall = any(next);
    used.push(hall);
    for (const at of cut(hall, hall.find((c) => ice.has(c))!)) ice.add(at);
  }
  return ice;
}

// Every straight stretch of at least HALL[0] cells that ice may cover.
function hallsOf(open: Open, barred: Set<number>) {
  const [cols, rows] = [open[0].length, open.length];
  const halls: number[][] = [];
  for (const d of ['E', 'S'] as Dir[]) {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const back = OPPOSITE[d];
      const free = (cx: number, cy: number) => !barred.has(cy * cols + cx);
      if (!free(x, y) || (open[y][x].has(back) && free(x + DELTA[back][0], y + DELTA[back][1]))) continue;
      const hall = [y * cols + x];
      let [cx, cy] = [x, y];
      while (open[cy][cx].has(d) && free(cx + DELTA[d][0], cy + DELTA[d][1])) {
        cx += DELTA[d][0];
        cy += DELTA[d][1];
        hall.push(cy * cols + cx);
      }
      if (hall.length >= HALL[0]) halls.push(hall);
    }
  }
  return halls;
}

// ---- Sand ----

export const SAND_SIZE = [5, 9]; // cells in a patch
export const SAND_FROM_START = 4; // steps
const SAND_DRAWN = 400;
const SAND_PICKS = 20;
const ROUND_MOST = 24; // steps longer that the way round the first patch may be, or nobody would take it

/** Steps from a cell to every other, never through `sand`. -1 where there's no way. */
export function stepsRound(open: Open, [x, y]: Cell, sand: Set<number>) {
  const cols = open[0].length;
  const dry = open.map((row, cy) => row.map((ways, cx) => new Set([...ways].filter((d) => !sand.has((cy + DELTA[d][1]) * cols + cx + DELTA[d][0])))));
  return stepsFrom(dry, x, y).steps;
}

/** Patches of sand along the corridors, bare floor all round each. The first lies across the shortest way to the exit, with a way round that isn't much longer,
 * if the loops allow it, so it's a choice. All of them together never cover every way there. `bare`: cells that never have any (people). */
export function placeSand(open: Open, count: number, start: Cell, [goalX, goalY]: Cell, bare: Cell[], random: Random): Set<number>[] {
  const cols = open[0].length;
  const goal = goalY * cols + goalX;
  const ways = (at: number) => [...open[Math.floor(at / cols)][at % cols]].map((d) => at + DELTA[d][1] * cols + DELTA[d][0]);
  const barred = new Set([goal, ...bare.map(([x, y]) => y * cols + x)]);
  const fromStart = stepsFrom(open, ...start).steps;
  const toGoal = stepsFrom(open, goalX, goalY).steps;
  // Dead ends are for people, mirrors and rogues.
  fromStart.forEach((d, at) => (d < SAND_FROM_START || ways(at).length < 2) && barred.add(at));
  const free = fromStart.map((_, at) => at).filter((at) => !barred.has(at));
  if (!free.length) return [];
  const pool = new Map<string, Set<number>>();
  for (let i = 0; i < SAND_DRAWN; i++) {
    const size = SAND_SIZE[0] + Math.floor(random() * (SAND_SIZE[1] - SAND_SIZE[0] + 1));
    const patch = new Set([free[Math.floor(random() * free.length)]]);
    while (patch.size < size) {
      const next = [...patch].flatMap(ways).filter((at) => !barred.has(at) && !patch.has(at));
      if (!next.length) break;
      patch.add(next[Math.floor(random() * next.length)]);
    }
    if (patch.size === size) pool.set([...patch].sort((a, b) => a - b).join(), patch);
  }
  const longer = (sand: Set<number>) => {
    const round = stepsRound(open, start, sand)[goal];
    return round < 0 ? Infinity : round - fromStart[goal];
  };
  const all = [...pool.values()];
  const across = all.filter((patch) => {
    if (![...patch].some((at) => fromStart[at] + toGoal[at] === fromStart[goal])) return false;
    const more = longer(patch);
    return more > 0 && more <= ROUND_MOST;
  });
  let best: Set<number>[] = [];
  for (let i = 0; i < SAND_PICKS && best.length < count; i++) {
    const patches: Set<number>[] = [];
    const near = new Set<number>();
    for (const patch of [...shuffle([...across], random).slice(0, 1), ...shuffle([...all], random)]) {
      if (patches.length === count) break;
      if ([...patch].some((at) => near.has(at)) || longer(new Set([...patches, patch].flatMap((p) => [...p]))) === Infinity) continue;
      patches.push(patch);
      for (const at of patch) for (const n of [at, ...ways(at)]) near.add(n);
    }
    if (patches.length > best.length) best = patches;
  }
  return best;
}

// ---- Fading walls ----

export const FADE_SAVES = [16, 10, 6]; // steps each saves you while it's gone, at least: the first that can be had
const FADE_MOST = 0.25; // and at most, as a share of the cells
const FADE_APART = [7, 5, 3]; // cells between two, at least

/** Walls that come and go, each as a cell and its E or S side. The maze is whole with all of them up, so they're only ever shortcuts.
 * None opens into a dead end, which people and mirrors need. `bare`: cells that never have any (the exit, people, other terrain). */
export function placeFading(open: Open, count: number, [startX, startY]: Cell, bare: Cell[], random: Random): { x: number; y: number; d: Dir }[] {
  const [cols, rows] = [open[0].length, open.length];
  const barred = new Set([...bare, [startX, startY]].map(([x, y]) => y * cols + x));
  const walls: { x: number; y: number; d: Dir; saves: number }[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (const d of ['E', 'S'] as Dir[]) {
    const [nx, ny] = [x + DELTA[d][0], y + DELTA[d][1]];
    if (nx >= cols || ny >= rows || open[y][x].has(d) || open[y][x].size < 2 || open[ny][nx].size < 2 || barred.has(y * cols + x) || barred.has(ny * cols + nx)) continue;
    const saves = stepsFrom(open, x, y).steps[ny * cols + nx] - 1;
    if (saves <= cols * rows * FADE_MOST) walls.push({ x, y, d, saves });
  }
  shuffle(walls, random);
  const made: typeof walls = [];
  for (const [i, least] of FADE_SAVES.entries()) {
    for (const w of walls) {
      if (made.length === count) break;
      if (w.saves >= least && !made.some((m) => Math.abs(m.x - w.x) + Math.abs(m.y - w.y) < FADE_APART[i])) made.push(w);
    }
  }
  return made.map(({ x, y, d }) => ({ x, y, d }));
}

// ---- One-way gates ----

const GATES_APART = 5; // cells between two, at least

/** You can go `d` from this cell, but not come back that way. */
export type Gate = { x: number; y: number; d: Dir };

/** The steps a gate doesn't let you take, as `x,y,d`. */
export const shutBy = (gates: Gate[]) => new Set(gates.map(({ x, y, d }) => `${x + DELTA[d][0]},${y + DELTA[d][1]},${OPPOSITE[d]}`));

/** Whether you can get from every cell to every other with these gates. */
export function allConnected(open: Open, gates: Gate[]) {
  const shut = shutBy(gates);
  const cols = open[0].length;
  // From one corner to everywhere, and from everywhere to it.
  return [false, true].every((back) => {
    const seen = new Set([0]);
    for (const at of seen) {
      const [x, y] = [at % cols, Math.floor(at / cols)];
      for (const d of open[y][x]) {
        const [nx, ny] = [x + DELTA[d][0], y + DELTA[d][1]];
        if (!shut.has(back ? `${nx},${ny},${OPPOSITE[d]}` : `${x},${y},${d}`)) seen.add(ny * cols + nx);
      }
    }
    return seen.size === cols * open.length;
  });
}

/** Pairs of gates, always on loops, so there's a way round each. In a mirrored maze a gate's twin is its reflection, but lets you through the other way.
 * `bare`: cells that never have any (the exit, people, other terrain). */
export function placeGates(open: Open, pairs: number, mirrored: boolean, [startX, startY]: Cell, bare: Cell[], random: Random): Gate[] {
  const [cols, rows] = [open[0].length, open.length];
  const barred = new Set([...bare, [startX, startY]].map(([x, y]) => y * cols + x));
  const free = ({ x, y, d }: Gate) => !barred.has(y * cols + x) && !barred.has((y + DELTA[d][1]) * cols + x + DELTA[d][0]);
  const spots: Gate[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (const d of Object.keys(DELTA) as Dir[]) {
    // One side of the middle is enough, and not right beside it.
    if (open[y][x].has(d) && (!mirrored || Math.max(x, x + DELTA[d][0]) < Math.floor(cols / 2) - 1)) spots.push({ x, y, d });
  }
  const gates: Gate[] = [];
  const far = (g: Gate) => gates.every((o) => Math.abs(o.x - g.x) + Math.abs(o.y - g.y) >= GATES_APART);
  for (const gate of shuffle(spots, random)) {
    if (gates.length >= pairs * 2) break;
    const { x, y, d } = gate;
    // Its reflection, turned round: from the far side back to this one.
    const twin: Gate = { x: cols - 1 - (x + DELTA[d][0]), y: y + DELTA[d][1], d: d === 'E' || d === 'W' ? d : OPPOSITE[d] };
    const both = mirrored ? [gate, twin] : [gate];
    if (both.every((g) => free(g) && far(g)) && allConnected(open, [...gates, ...both])) gates.push(...both);
  }
  return gates;
}

// ---- All of it ----

export const LAY_TRIES = 30; // mazes to draw until one has room for all its terrain (with ice, about 1 in 2 does); then make do with less

export type Laid = { ice: Set<number>[]; sand: Set<number>[]; gates: Gate[]; walls: ReturnType<typeof placeFading>; short: boolean };

/** Everything but torches, each kind clear of the ones before it. `people`: the exit first, then everyone's cell.
 * `short`: this maze hasn't enough room. */
export function layTerrain(open: Open, level: number, n: number, mirrored: boolean, start: Cell, people: Cell[], dice: (part: string) => Random): Laid {
  const cols = open[0].length;
  const kinds = terrainOn(level, n);
  const taken = [...people];
  const take = (all: Iterable<number>, round: boolean) => {
    for (const at of all) {
      const [x, y] = [at % cols, Math.floor(at / cols)];
      taken.push([x, y]);
      if (round) for (const d of open[y][x]) taken.push([x + DELTA[d][0], y + DELTA[d][1]]);
    }
  };
  const ice = kinds.includes('ice') ? placeIce(open, PATCHES, start, taken, dice('ice')) : [];
  // And off the cells beside it too, walls and all: an opening that comes and goes would change where you slide.
  for (const patch of ice) take(patch, true);
  const sand = kinds.includes('sand') ? placeSand(open, sandsOn(level), start, people[0], taken, dice('sand')) : [];
  for (const patch of sand) take(patch, false);
  const gates = kinds.includes('gate') ? placeGates(open, gatePairsOn(level), mirrored, start, taken, dice('gates')) : [];
  for (const { x, y, d } of gates) take([y * cols + x, (y + DELTA[d][1]) * cols + x + DELTA[d][0]], false);
  const walls = kinds.includes('fadeWall') ? placeFading(open, fadingOn(level), start, taken, dice('fading walls')) : [];
  const lacks = (kind: Terrain, got: number, want: number) => kinds.includes(kind) && got < want;
  return { ice, sand, gates, walls, short: lacks('ice', ice.length, PATCHES) || lacks('sand', sand.length, sandsOn(level)) || lacks('gate', gates.length, gatePairsOn(level) * 2) || lacks('fadeWall', walls.length, fadingOn(level)) };
}
