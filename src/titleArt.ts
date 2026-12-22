// Paints the title screen: the logo, and the hall with its lit archway. Four screen pixels to one art pixel, like the menus.
import Phaser from 'phaser';
import { Theme } from './dungeon';
import { blend } from './ui';

export const TITLE_PX = 4;
export const HALL = 'title-hall';
export const LOGO = 'title-logo';

// The hall, in art pixels. The arch is a half circle on straight sides.
const W = 180;
const H = 320;
export const ARCH = { x: 90, y: 156, r: 34, floor: 215 };
const RIM = 7;
const GOLD = 0xffd166;
const INK = 0x0b0813;
const TORCHES = [24, 156]; // x of each wall torch
const TORCH_Y = 150;
/** The way in to the Phase 10 mode: a tear in the wall where the right-hand torch hung, in art pixels. */
export const RIFT = { x: 155, top: 128, bottom: ARCH.floor };
/** Where the wall torches hang, in screen pixels. The split hall has only the first. */
export const TORCH_SPOTS = TORCHES.map((x) => ({ x: x * TITLE_PX, y: TORCH_Y * TITLE_PX }));

export function noise(x: number, y: number) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Replaces any canvas of that name, painting each pixel from a function; undefined leaves it clear.
export function paint(scene: Phaser.Scene, key: string, w: number, h: number, at: (x: number, y: number) => number | undefined) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  const data = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = at(x, y);
      if (c !== undefined) data.data.set([c >> 16, (c >> 8) & 255, c & 255, 255], (y * w + x) * 4);
    }
  }
  ctx.putImageData(data, 0, 0);
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

// ---- Cracks with stars behind them, for the unlock and the title screen after it ----

/** The sky underneath: deep blue with drifts of violet, and stars. */
export function starfield(x: number, y: number) {
  const n = noise(x, y + 4000);
  if (n < 0.012) return 0xffffff;
  if (n < 0.03) return 0x9fb4ff;
  if (n < 0.05) return 0x5a62b0;
  const drift = Math.sin(x * 0.07 + y * 0.045) + Math.sin(y * 0.06 - x * 0.03 + 2);
  const shade = Math.floor((drift + 2) * 1.5 + noise(x, y) * 0.8) / 6;
  return blend(0x080a24, 0x33246e, Math.min(1, Math.max(0, shade)));
}

/** A jagged line: from -1 to 1, with a corner every `every` pixels. */
export function jag(at: number, seed: number, every: number) {
  const i = Math.floor(at / every);
  const t = at / every - i;
  return (noise(i, seed) + (noise(i + 1, seed) - noise(i, seed)) * t) * 2 - 1;
}

/** What a crack paints this far (`out`) from its opening: stars inside, a bright rim, a dark edge, then nothing. */
export function crackPixel(out: number, x: number, y: number) {
  if (out < -1) return starfield(x, y);
  if (out < 0) return 0xcfdcff;
  if (out < 1.2) return INK;
  return undefined;
}

// ---- The hall ----

// How far outside the arch's opening a point is; negative inside it.
const outside = (x: number, y: number, r: number) => (y < ARCH.y ? Math.hypot(x - ARCH.x, y - ARCH.y) : Math.abs(x - ARCH.x)) - r;

// How far a point is outside the cracks of the split hall: the rift, and what it sends across the floor.
function hallCracks(healed: boolean) {
  type Row = { x: number; half: number }[];
  const rows: Row[] = [];
  for (let y = 0; y < H; y++) {
    const row: Row = [];
    if (y >= RIFT.top && y < RIFT.bottom) {
      const t = (y - RIFT.top) / (RIFT.bottom - RIFT.top);
      row.push({ x: RIFT.x + jag(y, 31, 9) * 5, half: Math.sin(Math.PI * Math.min(1, t * (healed ? 0.97 : 0.86) + 0.02)) ** 0.7 * 13 + jag(y, 32, 4) * 1.5 });
    }
    const d = y - RIFT.bottom;
    if (d >= 0 && !healed) {
      const main = (at: number) => RIFT.x - at * 0.95 + jag(at, 41, 11) * 8 * Math.min(1, at / 10);
      row.push({ x: main(d), half: 4 + d / 22 + jag(y, 42, 5) });
      if (d > 14) row.push({ x: main(14) + (d - 14) * 0.45 + jag(d, 43, 9) * 5 * Math.min(1, (d - 14) / 9), half: 2 + d / 45 + jag(y, 44, 5) * 0.8 });
      if (d > 34) row.push({ x: main(34) - (d - 34) * 2.1 + jag(d, 45, 6) * 4 * Math.min(1, (d - 34) / 6), half: Math.max(0, 3.5 - (d - 34) / 16) });
    }
    rows.push(row);
  }
  return (x: number, y: number) => Math.min(99, ...rows[y].map((c) => Math.abs(x + 0.5 - c.x) - c.half));
}

/** `split`: cracked open, with starlight coming through. `dawn`: whole again but for the rift, with the morning in the arch. */
export type HallState = 'whole' | 'split' | 'dawn';

// The morning through the arch.
function daybreak(x: number, y: number) {
  const step = (v: number) => Math.min(1, Math.max(0, Math.floor(v * 9 + noise(x, y) * 0.7) / 9));
  const toSun = Math.hypot(x + 0.5 - ARCH.x, y + 0.5 - 158);
  const hill = (far: number, tall: number, seed: number) => ARCH.floor - tall - (jag(x, seed, 9) + 1) * far;
  if (y > hill(2, 8, 81)) return blend(0x6f8f4e, 0x3f5a44, step((y - 204) / 11));
  if (y > hill(4, 15, 82)) return blend(0xe08a72, 0x8a5f86, step(toSun / 70));
  if (toSun < 11) return toSun < 9 ? 0xfff6cf : 0xffe08a;
  const ray = Math.sin(Math.atan2(y - 158, x - ARCH.x) * 14) > 0.35 ? 0.1 : 0;
  return blend(blend(0x6a58b4, 0xe87f98, step((y - 122) / 50)), 0xffd98f, step(1 - toSun / 48 + ray));
}

export function makeHall(scene: Phaser.Scene, t: Theme, state: HallState = 'whole') {
  const split = state !== 'whole';
  const dawn = state === 'dawn';
  const cracks = split ? hallCracks(dawn) : () => 99;
  const torches = split ? TORCHES.slice(0, 1) : TORCHES;
  // Light in four flat steps, with a speckled edge between them, so it looks painted rather than airbrushed.
  const step = (v: number, x: number, y: number) => Math.min(1, Math.floor(v * 8 + noise(x, y) * 0.6) / 8);
  const pool = (x: number, y: number, cx: number, cy: number, reach: number) => Math.max(0, 1 - Math.hypot(x - cx, y - cy) / reach) ** 1.5;
  const lit = (c: number, x: number, y: number) => {
    const torch = Math.max(...torches.map((tx) => pool(x, y, tx, TORCH_Y - 8, 70)));
    const v = step(Math.min(1, torch * 0.9 + pool(x, y, ARCH.x, 190, dawn ? 230 : 110) * (dawn ? 1.15 : 0.8)), x, y);
    const warm = blend(blend(t.dark, c, (dawn ? 0.45 : 0.3) + v * (dawn ? 0.55 : 0.7)), dawn ? 0xffc89a : 0xffa040, v * (dawn ? 0.3 : 0.22));
    if (!split) return warm;
    const cold = step(Math.max(0, 1 - cracks(x, y) / (dawn ? 16 : 26)) ** 1.6, x, y);
    return blend(blend(warm, c, cold * 0.5), 0x7f97ff, cold * 0.4);
  };
  paint(scene, HALL, W, H, (x, y) => {
    const crack = crackPixel(cracks(x, y), x, y);
    if (crack !== undefined) return crack;
    const out = outside(x + 0.5, y + 0.5, ARCH.r);
    if (y < ARCH.floor && out < 0) {
      if (dawn) return out > -2 ? blend(daybreak(x, y), INK, 0.45) : daybreak(x, y);
      // Through the arch: a passage with two more arches in it, brighter the deeper it goes.
      const deep = Math.hypot(x - ARCH.x, (y - 186) * 0.8) / 44;
      const glow = blend(0xfff0b8, 0xb5521c, Math.min(1, step(deep, x, y)));
      for (const r of [26, 18]) {
        const edge = outside(x + 0.5, y + 0.5 - (ARCH.r - r) * 0.4, r);
        if (edge >= 0 && edge < 2) return blend(glow, 0x5a2414, 0.45);
      }
      return out > -3 ? blend(glow, INK, 0.5) : glow;
    }
    if (y < ARCH.floor && out < RIM) {
      // The stones round the arch, wedge by wedge, with a gold keystone.
      if (out < 1 || out >= RIM - 1) return INK;
      const key = y < ARCH.y && Math.abs(x + 0.5 - ARCH.x) < 5;
      if (key) return Math.abs(x + 0.5 - ARCH.x) > 4 ? INK : out > RIM - 2.5 ? 0xfff0b8 : out < 2.5 ? 0xa9762a : GOLD;
      const along = y < ARCH.y ? (Math.atan2(ARCH.y - y, Math.abs(x + 0.5 - ARCH.x)) * ARCH.r) / 9 : (y - ARCH.y) / 9;
      if (along % 1 < 0.12) return lit(t.mortar, x, y);
      return lit(out > RIM - 2.5 ? t.capLight : out < 2.5 ? t.capDark : t.cap, x, y);
    }
    if (y >= ARCH.floor) {
      // The floor: rows of flagstones that widen towards you, with light spilling from the arch.
      const d = y - ARCH.floor;
      if (d < 2) return lit(t.capDark, x, y);
      const row = Math.floor(Math.sqrt(d) * 1.15);
      const joint = row !== Math.floor(Math.sqrt(d - 1) * 1.15);
      const wide = 1 + d / 60;
      const across = (x - ARCH.x) / wide / 22 + (row % 2) * 0.5 + 50;
      const seam = (across % 1) * 22 * wide < 1;
      const stone = joint || seam ? t.grout : t.tiles[Math.floor(noise(Math.floor(across), row) * t.tiles.length)];
      const spill = Math.abs(x - ARCH.x) < ARCH.r + d * 0.45 ? Math.max(0, 1 - d / (dawn ? 105 : 62)) : 0;
      return blend(lit(blend(stone, t.cap, 0.18), x, y), dawn ? 0xffdca0 : 0xffb045, step(spill, x, y) * (dawn ? 0.55 : 0.42));
    }
    // The wall: bricks, darker in the shadow of the arch.
    const course = Math.floor(y / 8);
    const bx = x + (course % 2) * 8;
    const worn = noise(x, y + 900);
    const brick = noise(Math.floor(bx / 16), course + 300) < 0.35 ? t.brickDark : t.brick;
    const c = y % 8 === 7 || bx % 16 === 15 ? t.mortar : y % 8 === 0 ? blend(brick, t.cap, 0.35) : worn < 0.05 ? t.brickDark : brick;
    return lit(out < RIM + 3 ? blend(c, INK, 0.5) : c, x, y);
  });
}

const GLYPHS: Record<string, string[]> = {
  M: ['##.....##', '###...###', '####.####', '#########', '##.###.##', '##..#..##', '##.....##', '##.....##', '##.....##', '##.....##', '##.....##'],
  A: ['..#####..', '.#######.', '###...###', '##.....##', '##.....##', '#########', '#########', '##.....##', '##.....##', '##.....##', '##.....##'],
  Z: ['#########', '#########', '......###', '.....###.', '....###..', '...###...', '..###....', '.###.....', '###......', '#########', '#########'],
  E: ['#########', '#########', '##.......', '##.......', '#######..', '#######..', '##.......', '##.......', '##.......', '#########', '#########'],
  S: ['.#######.', '#########', '##.....##', '##.......', '########.', '.########', '.......##', '.......##', '##.....##', '#########', '.#######.'],
  G: ['.#######.', '#########', '##.....##', '##.......', '##.......', '##..#####', '##..#####', '##.....##', '##.....##', '#########', '.#######.'],
  I: ['####', '####', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '####', '####'],
  C: ['.#######.', '#########', '##.....##', '##.......', '##.......', '##.......', '##.......', '##.......', '##.....##', '#########', '.#######.'],
  N: ['##.....##', '###....##', '####...##', '#####..##', '##.###.##', '##..#####', '##...####', '##....###', '##.....##', '##.....##', '##.....##'],
  D: ['#######..', '########.', '##....###', '##.....##', '##.....##', '##.....##', '##.....##', '##.....##', '##....###', '########.', '#######..'],
};

type Line = { text: string; cell: number; y: number; colors: [number, number, number, number] }; // colours: lit edge, top, bottom, shade

const LOGO_W = 170;
const LOGO_H = 86;
// MAZES is cut from the dungeon's stone, MAGIC is gold.
const LINES: Line[] = [
  { text: 'MAZES', cell: 3, y: 3, colors: [0xf6eeff, 0xcdb6f7, 0x8868c8, 0x4a3484] },
  { text: 'AND', cell: 1, y: 43, colors: [0xffffff, 0xe9d8ff, 0xb79ae6, 0x6a4fa8] },
  { text: 'MAGIC', cell: 2, y: 59, colors: [0xfffbe0, 0xffdf7a, 0xe0902c, 0x8f4a17] },
];

export function makeLogo(scene: Phaser.Scene) {
  if (scene.textures.exists(LOGO)) return;
  const ink = new Int8Array(LOGO_W * LOGO_H).fill(-1); // which line each pixel belongs to
  LINES.forEach(({ text, cell, y }, n) => {
    const letters = [...text].map((ch) => GLYPHS[ch]);
    const width = letters.reduce((sum, g) => sum + g[0].length + 2, -2) * cell;
    let left = Math.floor((LOGO_W - width) / 2);
    for (const g of letters) {
      g.forEach((row, j) => [...row].forEach((ch, i) => {
        if (ch !== '#') return;
        for (let k = 0; k < cell * cell; k++) ink[(y + j * cell + Math.floor(k / cell)) * LOGO_W + left + i * cell + (k % cell)] = n;
      }));
      left += (g[0].length + 2) * cell;
    }
  });
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= LOGO_W || y >= LOGO_H ? -1 : ink[y * LOGO_W + x]);
  paint(scene, LOGO, LOGO_W, LOGO_H, (x, y) => {
    const n = at(x, y);
    if (n >= 0) {
      const { cell, y: top, colors: [edge, high, low, shade] } = LINES[n];
      if (at(x, y - 1) < 0 || (cell > 1 && at(x - 1, y) < 0)) return edge;
      if (cell > 1 && (at(x, y + 1) < 0 || at(x + 1, y) < 0)) return shade;
      const down = (y - top) / (11 * cell);
      const c = blend(high, low, Math.round(down * 5 + noise(x, y) * 0.6) / 5);
      return noise(x, y + 70) < 0.05 ? blend(c, shade, 0.4) : c; // chips in the stone
    }
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (at(x + i, y + j) >= 0) return INK;
    if (at(x, y - 2) >= 0 || at(x - 1, y - 2) >= 0 || at(x + 1, y - 2) >= 0) return INK;
    // A rule either side of AND.
    const fromMiddle = Math.abs(x + 0.5 - LOGO_W / 2);
    if (y === 48 && fromMiddle > 22 && fromMiddle < 62) return GOLD;
    if (Math.abs(y - 48) + Math.abs(fromMiddle - 64.5) < 2.5) return GOLD;
    if (y === 49 && fromMiddle > 22 && fromMiddle < 62) return 0x8f5a1e;
    return undefined;
  });
}
