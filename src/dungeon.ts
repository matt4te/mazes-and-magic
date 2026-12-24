// Draws the maze itself: stone walls, floor tiles and the soft fog. No game rules in here.
// Everything is painted at 16 art pixels per cell, the same density as the sprites, then scaled up.
import Phaser from 'phaser';
import { ZONE_FLOORS } from './battle';
import { DELTA, Dir } from './maze';
import { blend } from './ui';

export const ART = 16; // art pixels per cell
export const PAD = 8; // art pixels around the maze, for the outer wall and its shadow
const FACE = 4; // height of the brick face under a wall's top
const WALL_REACH = 2; // how far a wall's top reaches into the cells beside it

// Floor details. `growth` creeps in from side walls; `bones` only lie in dead ends.
type Decor = 'crack' | 'growth' | 'bones' | 'mushrooms' | 'rune' | 'web' | 'glint' | 'stars' | 'constellation' | 'drift' | 'lid' | 'claws' | 'chain';

/** The look of one part of the dungeon. */
export type Theme = {
  name: string;
  dark: number; // the unknown, and the screen around the maze
  tiles: number[]; // floor stones, picked at random
  checker?: boolean; // or laid out in turn, like a chessboard
  stone: [number, number]; // their width, and height (which must divide 16)
  grout: number;
  crack: number;
  growth: number[]; // moss, frost, ash
  mushroom: number;
  rune: number;
  web: number;
  glint: number; // light on a polished floor, or stars seen through it
  bone: number;
  decor: Partial<Record<Decor, number>>; // the share of cells with each one
  cap: number; // top of the walls
  capLight: number;
  capDark: number;
  brick: number; // front of the walls
  brickDark: number;
  mortar: number;
  drip: number; // share of the wall front with growth hanging down it
  niches: number; // share of the wall front with a skull in a niche
};

/** Also the title screen's look, when there's no run to come back to. */
export const CRYPT: Theme = {
  name: 'The Violet Crypt',
  dark: 0x14101f,
  tiles: [0x2b2442, 0x2f2848, 0x282140, 0x332b4d],
  stone: [11, 8],
  grout: 0x1f1933,
  crack: 0x191429,
  growth: [0x35524c, 0x2b433f],
  mushroom: 0x8f87a3,
  rune: 0x4d3f75,
  web: 0x4a4560,
  glint: 0x4a4560,
  bone: 0x8f87a3,
  decor: { crack: 0.16, growth: 0.2, bones: 0.14 },
  cap: 0x8472b8,
  capLight: 0xb5a1e6,
  capDark: 0x6b5a9c,
  brick: 0x54467f,
  brickDark: 0x43376a,
  mortar: 0x2c2349,
  drip: 0,
  niches: 0,
};

// One look per zone, each ending with a boss. The last three are only for `deep` runs.
// Floors stay dark and walls light, in every one, so the maze reads the same and monsters stand out.
const THEMES: Theme[] = [
  {
    ...CRYPT,
    name: 'The Goblin Warrens',
    dark: 0x0f1512,
    tiles: [0x2c2a20, 0x312e23, 0x29281f, 0x353125],
    stone: [7, 8],
    grout: 0x211f18,
    crack: 0x1a1812,
    growth: [0x47643a, 0x3a5231],
    mushroom: 0x6b5a48,
    decor: { growth: 0.34, mushrooms: 0.07, bones: 0.14 },
    cap: 0x6f8a58,
    capLight: 0xa3bf7f,
    capDark: 0x587046,
    brick: 0x57503a,
    brickDark: 0x46402f,
    mortar: 0x2b281d,
    drip: 0.3,
  },
  {
    ...CRYPT,
    name: 'The Webbed Hollow',
    dark: 0x120f14,
    tiles: [0x2a2329, 0x2f272e, 0x262025, 0x342b32],
    stone: [9, 16],
    grout: 0x1d181d,
    crack: 0x171217,
    growth: [0x6c6570, 0x57515c],
    web: 0x6c6570,
    bone: 0x968d90,
    decor: { web: 0.3, growth: 0.12, bones: 0.24 },
    cap: 0x8b8791,
    capLight: 0xcfcbd6,
    capDark: 0x6e6a75,
    brick: 0x5a4450,
    brickDark: 0x4a3742,
    mortar: 0x2b1f27,
    drip: 0.34,
  },
  CRYPT,
  {
    ...CRYPT,
    name: 'The Frozen Catacombs',
    dark: 0x0e131f,
    tiles: [0x242f47, 0x28344d, 0x212b42, 0x2c3953],
    stone: [16, 16],
    grout: 0x182135,
    crack: 0x141c2d,
    growth: [0x5d7796, 0x4b627f],
    bone: 0x98a3b5,
    decor: { crack: 0.2, growth: 0.14, bones: 0.3 },
    cap: 0x7390bd,
    capLight: 0xb4d0f2,
    capDark: 0x5c769f,
    brick: 0x43587f,
    brickDark: 0x36486a,
    mortar: 0x202c45,
    drip: 0.1,
    niches: 0.14,
  },
  {
    ...CRYPT,
    name: 'The Ember Forge',
    dark: 0x19100f,
    tiles: [0x35231f, 0x3a2722, 0x31201d, 0x402b25],
    stone: [8, 8],
    grout: 0x271816,
    crack: 0x8a3a1c,
    growth: [0x4d423d, 0x423834],
    bone: 0xa6937c,
    decor: { crack: 0.3, growth: 0.16, bones: 0.1 },
    cap: 0xb59a7c,
    capLight: 0xe6cfa9,
    capDark: 0x947b62,
    brick: 0x754b3c,
    brickDark: 0x603c31,
    mortar: 0x38211c,
  },
  {
    ...CRYPT,
    name: 'The Spectral Deep',
    dark: 0x0a1218,
    tiles: [0x1c2e38, 0x20343e, 0x192a34, 0x243a45],
    stone: [11, 16],
    grout: 0x122029,
    crack: 0x0f1b23,
    growth: [0x4b3f70, 0x3f355f],
    rune: 0x2f6f72,
    decor: { crack: 0.14, growth: 0.14, rune: 0.12, bones: 0.1 },
    cap: 0x4f9a98,
    capLight: 0x96e0d4,
    capDark: 0x3f7c7e,
    brick: 0x3d4a78,
    brickDark: 0x323d66,
    mortar: 0x1b2442,
    drip: 0.12,
  },
  {
    ...CRYPT,
    name: 'The Mirror Halls',
    dark: 0x11111c,
    tiles: [0x262a44, 0x353a58],
    checker: true,
    stone: [8, 8],
    grout: 0x1b1e33,
    crack: 0x4d5580,
    glint: 0x59628f,
    decor: { glint: 0.26, crack: 0.12 },
    cap: 0xa9aecb,
    capLight: 0xf2f4ff,
    capDark: 0x868bab,
    brick: 0x6d5a94,
    brickDark: 0x594a7c,
    mortar: 0x2e2747,
  },
  {
    ...CRYPT,
    name: 'The Wizard\'s Sanctum',
    dark: 0x140812,
    tiles: [0x301a30, 0x361e36, 0x2a172b, 0x3c223b],
    stone: [16, 8],
    grout: 0x1e0f1f,
    crack: 0x180b19,
    rune: 0x8a2f76,
    decor: { rune: 0.24, crack: 0.12, bones: 0.1 },
    cap: 0x984a84,
    capLight: 0xe392cc,
    capDark: 0x7a3a69,
    brick: 0x8a6a35,
    brickDark: 0x71552b,
    mortar: 0x33172c,
  },
  {
    ...CRYPT,
    name: 'The Stars Below',
    dark: 0x05060f,
    tiles: [0x0f1230, 0x131638, 0x0d102a, 0x171541], // dark glass, with the sky under it
    stone: [16, 16],
    grout: 0x20264f,
    crack: 0x262d5c,
    growth: [0xc79a4a, 0xa37a34], // gold, let into the walls
    glint: 0x6d79bd,
    rune: 0x343c74, // the lines of a constellation
    decor: { stars: 0.5, constellation: 0.16, crack: 0.06 },
    cap: 0x7f8bc9,
    capLight: 0xdbe4ff,
    capDark: 0x646fa8,
    brick: 0x343a76,
    brickDark: 0x2a2f62,
    mortar: 0x161a3a,
    drip: 0.09,
  },
  {
    ...CRYPT,
    name: 'The Sleeper\'s Dream',
    dark: 0x0a1218,
    tiles: [0x1f323b, 0x243841, 0x1b2c35, 0x293e47],
    stone: [16, 16],
    grout: 0x17262e,
    crack: 0x2c4650,
    growth: [0x7d4f6c, 0x653f59], // rosy mist, lying along the walls
    glint: 0x3f5f68, // drifts of it across the floor
    rune: 0x46606c, // eyes in the stone, fast asleep
    decor: { drift: 0.34, lid: 0.12, growth: 0.24 },
    cap: 0xc98fa6,
    capLight: 0xffd3dc,
    capDark: 0xa5708a,
    brick: 0x5f5480,
    brickDark: 0x4e456b,
    mortar: 0x272440,
    drip: 0.2,
  },
  {
    ...CRYPT,
    name: 'Hell',
    dark: 0x120506,
    tiles: [0x271619, 0x2c191c, 0x221316, 0x311c1e], // black rock, all cold: only brimstone glows
    stone: [8, 16],
    grout: 0x1a0d10,
    crack: 0x150a0c,
    growth: [0xff7a2a, 0xd8431e], // fire, running down the walls
    rune: 0x54414a, // iron
    bone: 0xb09a86,
    decor: { claws: 0.2, chain: 0.12, crack: 0.1, bones: 0.4 },
    cap: 0xa83e34,
    capLight: 0xf58a62,
    capDark: 0x862c28,
    brick: 0x5c2426,
    brickDark: 0x481b1e,
    mortar: 0x2a0d10,
    drip: 0.13,
    niches: 0.16,
  },
];
export const themeOf = (floor: number) => THEMES[Math.min(THEMES.length - 1, Math.floor((floor - 1) / ZONE_FLOORS))];
/** Whether this is the first floor of a new part of the dungeon. */
export const themeStarts = (floor: number) => floor === 1 || themeOf(floor) !== themeOf(floor - 1);

type Open = Set<Dir>[][];

// A repeatable random number from 0 to 1, so a redraw (after Blast) leaves every stone where it was.
function noise(x: number, y: number, seed: number) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483647 - 40960);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// A canvas texture of exactly this size, replacing the last floor's.
function freshCanvas(scene: Phaser.Scene, key: string, w: number, h: number) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  return scene.textures.createCanvas(key, w, h)!;
}

const MAZE_KEY = 'dungeon';
const ICE = { flat: 0x4f8fa8, deep: 0x4785a0, shine: 0x86c6d6, rim: 0x9fdce6 }; // greener than the walls of the Frozen Catacombs, so they stay apart

/** The floor and walls, as one image. A cell with no way in or out is solid stone (only the goblin's hoard has those). Call `draw()` again whenever a wall opens. */
export class DungeonArt {
  private tex: Phaser.Textures.CanvasTexture;
  private data: ImageData;

  constructor(scene: Phaser.Scene, ox: number, oy: number, cell: number, private open: Open, private theme: Theme, private seed: number, key = MAZE_KEY, private ice = new Set<string>()) {
    const w = open[0].length * ART + PAD * 2;
    const h = open.length * ART + PAD * 2;
    this.tex = freshCanvas(scene, key, w, h);
    this.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.data = this.tex.getContext().createImageData(w, h);
    this.draw();
    const s = cell / ART;
    scene.add.image(ox - PAD * s, oy - PAD * s, key).setOrigin(0).setScale(s);
  }

  draw() {
    this.data.data.fill(0);
    this.drawFloor();
    this.drawWalls();
    this.tex.getContext().putImageData(this.data, 0, 0);
    this.tex.refresh();
  }

  private set(x: number, y: number, color: number) {
    const { width, height, data } = this.data;
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    data[i] = color >> 16;
    data[i + 1] = (color >> 8) & 255;
    data[i + 2] = color & 255;
    data[i + 3] = 255;
  }

  private darken(x: number, y: number, by: number) {
    const { width, height, data } = this.data;
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    for (let k = 0; k < 3; k++) data[i + k] *= by;
  }

  private drawFloor() {
    const { open, theme: t, seed } = this;
    for (let y = 0; y < open.length; y++) {
      for (let x = 0; x < open[0].length; x++) {
        const left = PAD + x * ART;
        const top = PAD + y * ART;
        // Rows of flagstones, with every other row's joints shifted.
        const [sw, sh] = t.stone;
        for (let j = 0; j < ART; j++) {
          const row = Math.floor((y * ART + j) / sh);
          for (let i = 0; i < ART; i++) {
            const across = x * ART + i + (t.checker ? 0 : (row % 2) * (sw >> 1));
            const stone = Math.floor(across / sw);
            const joint = j % sh === sh - 1 || across % sw === sw - 1;
            this.set(left + i, top + j, joint ? t.grout : t.tiles[t.checker ? (stone + row) % t.tiles.length : Math.floor(noise(stone, row, seed) * t.tiles.length)]);
          }
        }
        if (this.ice.has(`${x},${y}`)) this.freeze(x, y, left, top);
        else this.decorate(x, y, left, top);
      }
    }
  }

  // Ice over a cell: smooth and pale, with streaks of light all one way, and a ragged edge where bare floor begins.
  private freeze(x: number, y: number, left: number, top: number) {
    const { seed } = this;
    const bare = (d: Dir) => this.open[y][x].has(d) && !this.ice.has(`${x + DELTA[d][0]},${y + DELTA[d][1]}`);
    const edge = { N: bare('N'), S: bare('S'), W: bare('W'), E: bare('E') };
    for (let j = 0; j < ART; j++) {
      for (let i = 0; i < ART; i++) {
        const [ax, ay] = [x * ART + i, y * ART + j];
        const rag = (n: number) => Math.floor(noise(n >> 1, x + y * 40, seed + 9) * 3);
        const gap = Math.min(edge.W ? i - rag(ay) : 9, edge.E ? ART - 1 - i - rag(ay) : 9, edge.N ? j - rag(ax) : 9, edge.S ? ART - 1 - j - rag(ax) : 9);
        if (gap < 0) continue;
        const band = (ax + ay) % 23; // the streaks run on from cell to cell
        const streak = (band === 0 || band === 1 || band === 4) && noise((ax - ay) >> 3, Math.floor((ax + ay) / 23), seed + 10) < 0.5;
        this.set(left + i, top + j, gap === 0 ? ICE.rim : streak ? ICE.shine : noise(ax >> 2, ay >> 2, seed + 11) < 0.2 ? ICE.deep : ICE.flat);
      }
    }
  }

  // Wear and tear. Kept dark and flat, so nothing here looks like an item or a trap.
  private decorate(x: number, y: number, left: number, top: number) {
    const { theme: t, seed } = this;
    const o = this.open[y][x];
    const at = (i: number) => noise(x * 31 + i, y, seed + 2);
    let pick = noise(x, y, seed + 1);
    const kind = (Object.keys(t.decor) as Decor[]).find((k) => (pick -= t.decor[k]!) < 0);
    if (kind === 'crack') {
      let cx = 4 + Math.floor(at(0) * 7);
      for (let j = 0; j < 7; j++) {
        this.set(left + cx, top + 6 + j, t.crack);
        cx += Math.floor(at(j + 1) * 3) - 1;
      }
    } else if (kind === 'growth') {
      const west = !o.has('W');
      if (!west && o.has('E')) return;
      for (let i = 0; i < 16; i++) {
        const reach = Math.floor(at(i) * at(i + 20) * 6);
        const px = west ? left + 2 + reach : left + ART - 3 - reach;
        this.set(px, top + 5 + Math.floor(at(i + 40) * 10), t.growth[i % t.growth.length]);
      }
    } else if (kind === 'bones' && o.size === 1) {
      const bx = left + 4 + Math.floor(at(1) * 5);
      const by = top + 10 + Math.floor(at(2) * 3);
      for (let i = 0; i < 4; i++) this.set(bx + i, by, t.bone);
      for (const [dx, dy] of [[-1, -1], [-1, 1], [4, -1], [4, 1]]) this.set(bx + dx, by + dy, t.bone);
    } else if (kind === 'mushrooms' && !o.has('W')) {
      // Two little caps tucked against the wall.
      for (const [mx, my] of [[3, 10 + Math.floor(at(1) * 2)], [6, 12]]) {
        for (let i = 0; i < 3; i++) this.set(left + mx + i, top + my, t.mushroom);
        this.set(left + mx + 1, top + my - 1, t.mushroom);
        this.set(left + mx + 1, top + my + 1, t.grout);
      }
    } else if (kind === 'rune') {
      // A worn carving: a broken ring, different in each cell.
      for (let i = 0; i < 16; i++) {
        if (at(i) < 0.3) continue;
        const a = (Math.PI * i) / 8;
        this.set(left + 8 + Math.round(Math.cos(a) * 3), top + 10 + Math.round(Math.sin(a) * 3), t.rune);
      }
      this.set(left + 8, top + 10, t.rune);
    } else if (kind === 'web' && !o.has('N') && (!o.has('W') || !o.has('E'))) {
      // Spun across a corner: three threads, tied together by two more.
      const side = o.has('W') ? -1 : 1;
      const cx = side > 0 ? left + 2 : left + ART - 3;
      const cy = top + 5;
      for (let i = 0; i < 9; i++) {
        this.set(cx + side * i, cy, t.web);
        this.set(cx, cy + i, t.web);
        if (i < 7) this.set(cx + side * i, cy + i, t.web);
      }
      for (const r of [4, 7]) for (let i = 1; i < r; i++) this.set(cx + side * i, cy + r - i + (i === 1 || i === r - 1 ? 0 : -1), t.web);
    } else if (kind === 'stars') {
      // Faint ones, far below the glass. One in three cells has a brighter one.
      for (let i = 0; i < 4; i++) this.set(left + 3 + Math.floor(at(i) * 10), top + 5 + Math.floor(at(i + 10) * 9), i % 2 ? t.rune : blend(t.rune, t.glint, 0.5));
      if (at(20) < 0.33) {
        const sx = left + 5 + Math.floor(at(21) * 6);
        const sy = top + 7 + Math.floor(at(22) * 5);
        this.set(sx, sy, t.glint);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) this.set(sx + dx, sy + dy, t.rune);
      }
    } else if (kind === 'constellation') {
      const stars = [0, 1, 2, 3].map((i) => [left + 3 + i * 3 + Math.floor(at(i) * 2), top + 6 + Math.floor(at(i + 10) * 7)]);
      for (let i = 0; i < 3; i++) {
        const [[ax, ay], [bx, by]] = [stars[i], stars[i + 1]];
        const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
        for (let k = 1; k < n; k++) this.set(Math.round(ax + ((bx - ax) * k) / n), Math.round(ay + ((by - ay) * k) / n), t.rune);
      }
      for (const [sx, sy] of stars) this.set(sx, sy, t.glint);
    } else if (kind === 'drift') {
      // Slow waves of mist, rolling across the slab.
      for (let row = 0; row < 3; row++) {
        const from = 2 + Math.floor(at(row) * 5);
        const swell = at(row + 5) * 6;
        for (let i = 0; i < 8; i++) this.set(left + from + i, top + 6 + row * 3 + Math.round(Math.sin((i + swell) / 1.7)), blend(t.tiles[0], t.glint, 0.75));
      }
    } else if (kind === 'claws') {
      // Three gouges, raked across the slab.
      const gx = left + 4 + Math.floor(at(0) * 3);
      for (let c = 0; c < 3; c++) for (let i = 0; i < 6 - (c % 2); i++) this.set(gx + c * 3 + (i >> 1), top + 6 + (c % 2) + i, t.crack);
    } else if (kind === 'chain') {
      // A few links of broken chain.
      const cx = left + 4 + Math.floor(at(0) * 3);
      const cy = top + 8 + Math.floor(at(1) * 3);
      for (const [dx, dy] of [[0, 0], [1, -1], [2, -1], [3, 0], [2, 1], [1, 1], [4, 0], [5, 0], [6, 1], [7, 0], [8, 0], [9, 1], [8, 2], [7, 2]]) this.set(cx + dx, cy + dy, t.rune);
    } else if (kind === 'lid') {
      // A closed eye, with its lashes.
      const ex = left + 4 + Math.floor(at(0) * 2);
      const ey = top + 8 + Math.floor(at(1) * 2);
      for (const [dx, dy] of [[0, 0], [1, 1], [2, 2], [3, 2], [4, 2], [5, 1], [6, 0], [1, 3], [3, 4], [5, 3]]) this.set(ex + dx, ey + dy, t.rune);
    } else if (kind === 'glint') {
      const gx = left + 5 + Math.floor(at(0) * 4);
      for (let i = 0; i < 5; i++) this.set(gx + i, top + 11 - i, t.glint);
      for (let i = 0; i < 3; i++) this.set(gx + 3 + i, top + 12 - i, t.glint);
    }
  }

  private drawWalls() {
    const { open, theme: t, seed } = this;
    const { width: w, height: h } = this.data;
    const cap = new Uint8Array(w * h);
    const block = (x0: number, y0: number, bw: number, bh: number) => {
      for (let y = y0; y < y0 + bh; y++) cap.fill(1, y * w + x0, y * w + x0 + bw);
    };
    open.forEach((line, y) =>
      line.forEach((o, x) => {
        const l = PAD + x * ART - WALL_REACH;
        const u = PAD + y * ART - WALL_REACH;
        if (!o.size) block(l, u, ART + 4, ART + 3);
        if (!o.has('N')) block(l, u, ART + 4, 3);
        if (!o.has('W')) block(l, u, 4, ART + 3);
        if (x === line.length - 1 && !o.has('E')) block(l + ART, u, 4, ART + 3);
        if (y === open.length - 1 && !o.has('S')) block(l, u + ART, ART + 4, 3);
      }),
    );
    const isCap = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && cap[y * w + x] === 1;
    // Shadows first, so the walls cover them.
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!isCap(x, y)) continue;
        if (!isCap(x + 1, y)) for (const [d, by] of [[1, 0.6], [2, 0.8]]) if (!isCap(x + d, y)) this.darken(x + d, y, by);
        if (!isCap(x, y + 1)) for (const [d, by] of [[1, 0.45], [2, 0.6], [3, 0.8]]) if (!isCap(x, y + FACE + d)) this.darken(x, y + FACE + d, by);
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!isCap(x, y)) continue;
        // Worn top edges catch the light; the right edge falls away.
        const worn = noise(x, y, seed + 3);
        const lit = !isCap(x, y - 1) || !isCap(x - 1, y);
        this.set(x, y, lit ? (worn < 0.12 ? t.cap : t.capLight) : !isCap(x + 1, y) || worn < 0.08 ? t.capDark : t.cap);
        if (isCap(x, y + 1)) continue;
        for (let j = 0; j < FACE && !isCap(x, y + 1 + j); j++) {
          const course = j >> 1;
          const across = x + course * 3;
          const dark = noise(Math.floor(across / 6), y + course, seed + 4) < 0.4;
          // Skulls sit in the middle of a 6-pixel stretch of wall.
          const slot = x % 6;
          if (j > 0 && slot > 0 && slot < 5 && noise(Math.floor(x / 6), y, seed + 5) < t.niches) {
            const skull = (slot === 2 || slot === 3) && j < 3;
            this.set(x, y + 1 + j, skull ? t.bone : t.mortar);
            continue;
          }
          if (noise(x, y, seed + 6) < t.drip && j <= noise(x, y, seed + 7) * FACE) {
            this.set(x, y + 1 + j, t.growth[x % t.growth.length]);
            continue;
          }
          this.set(x, y + 1 + j, j === 0 || across % 6 === 0 ? t.mortar : dark || j === FACE - 1 ? t.brickDark : t.brick);
        }
      }
    }
  }
}

// ---- Fading walls (src/terrain.ts) ----

const FADE = { capLight: 0xf1ebff, cap: 0xb9a6ee, brick: 0x6f5fa8, mortar: 0x473b78 };

/** The image of a wall that fades, on the E or S side of a cell. The maze's own art leaves a gap there. */
export function fadeWallArt(scene: Phaser.Scene, ox: number, oy: number, cell: number, x: number, y: number, d: Dir) {
  const across = d === 'S';
  const key = `fade-${across ? 'S' : 'E'}`;
  // Between the posts at its ends: 3 of cap and then its front, or a cap all the way.
  const [w, h] = across ? [ART - 4, 3 + FACE] : [4, ART - 3];
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, w, h)!;
    const g = tex.getContext();
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const front = across && j >= 3;
        const c = front ? (j === 3 || (i + (j >> 1) * 3) % 6 === 0 ? FADE.mortar : FADE.brick) : (across ? j === 0 : i === 0) ? FADE.capLight : FADE.cap;
        g.fillStyle = `#${c.toString(16).padStart(6, '0')}`;
        g.fillRect(i, j, 1, 1);
      }
    }
    tex.refresh();
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  const s = cell / ART;
  const [left, top] = across ? [x * ART + 2, (y + 1) * ART - 2] : [(x + 1) * ART - 2, y * ART + 1];
  return scene.add.image(ox + left * s, oy + top * s, key).setOrigin(0).setScale(s);
}

// ---- Conveyor belts (src/terrain.ts) ----

const BELT = { rail: 0x7d7886, track: 0x34323b, arrow: 0xc98a34 };
const BELT_FRAMES = 8; // one art pixel further each, until the next arrow is where the last one was
const BELT_ANGLE: Record<Dir, number> = { N: 0, E: 90, S: 180, W: 270 };
const beltKey = (turns: boolean, frame: number) => `belt-${turns ? 'turn' : 'on'}-${frame}`;

function makeBeltTextures(scene: Phaser.Scene) {
  if (scene.textures.exists(beltKey(false, 0))) return;
  const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
  for (const turns of [false, true]) {
    for (let f = 0; f < BELT_FRAMES; f++) {
      const tex = scene.textures.createCanvas(beltKey(turns, f), ART, ART)!;
      const g = tex.getContext();
      for (let y = 0; y < ART; y++) {
        for (let x = 0; x < ART; x++) {
          // Up the cell, or in from below and out to the right. `side`: across the belt, 0 to 7. `on`: along it, 0 to 16.
          const [dx, dy] = [ART - 0.5 - x, ART - 0.5 - y];
          const side = turns ? Math.floor(12 - Math.hypot(dx, dy)) : x - 4;
          const on = turns ? (Math.atan2(dy, dx) / (Math.PI / 2)) * ART : dy;
          if (side < 0 || side > 7) continue;
          const arrow = (((Math.floor(on + Math.abs(side - 3.5) - f) % BELT_FRAMES) + BELT_FRAMES) % BELT_FRAMES) < 2;
          g.fillStyle = hex(side === 0 || side === 7 ? BELT.rail : arrow ? BELT.arrow : BELT.track);
          g.fillRect(x, y, 1, 1);
        }
      }
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
}

/** The moving belts, laid over the floor. `belts`: each one's cells in order, with the way they push you. Call `turn()` every frame. */
export class BeltArt {
  private parts: { img: Phaser.GameObjects.Image; turns: boolean }[] = [];
  private frame = -1;

  constructor(scene: Phaser.Scene, ox: number, oy: number, cell: number, belts: { x: number; y: number; d: Dir }[][]) {
    makeBeltTextures(scene);
    for (const belt of belts) {
      belt.forEach(({ x, y, d }, i) => {
        const from = belt[i - 1]?.d ?? d;
        const left = BELT_ANGLE[d] === (BELT_ANGLE[from] + 270) % 360;
        // An art pixel low, to keep clear of the wall's front.
        const img = scene.add.image(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell + cell / ART, beltKey(d !== from, 0)).setScale(cell / ART).setFlipX(left).setAngle(BELT_ANGLE[from]);
        this.parts.push({ img, turns: d !== from });
      });
    }
  }

  /** `cells`: how far the belts have moved. */
  turn(cells: number) {
    const frame = Math.floor(cells * ART) % BELT_FRAMES;
    if (frame === this.frame) return;
    this.frame = frame;
    for (const { img, turns } of this.parts) img.setTexture(beltKey(turns, frame));
  }
}

const FOG_KEY = 'fog';
const FOG_FADE_MS = 80; // how quickly light follows you

/**
 * The fog. Each cell has a darkness (0 lit, 1 unknown) and light blends between cells, but only through openings,
 * so a wall always cuts it off. `set()` says where a cell is heading and `tick()` eases it there.
 */
export class Fog {
  private tex: Phaser.Textures.CanvasTexture;
  private pixels: ImageData;
  private cols: number;
  private rows: number;
  private dark: Float32Array;
  private darkTo: Float32Array;
  private smoke: Float32Array;
  private smokeTo: Float32Array;
  private all = true; // repaint everything, at once

  constructor(scene: Phaser.Scene, ox: number, oy: number, cell: number, depth: number, private open: Open, private color: number, private smokeColor: number) {
    this.cols = open[0].length;
    this.rows = open.length;
    const n = this.cols * this.rows;
    this.dark = new Float32Array(n).fill(1);
    this.darkTo = new Float32Array(n).fill(1);
    this.smoke = new Float32Array(n);
    this.smokeTo = new Float32Array(n);
    const w = this.cols * ART + PAD * 2;
    const h = this.rows * ART + PAD * 2;
    this.tex = freshCanvas(scene, FOG_KEY, w, h);
    this.tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.pixels = this.tex.getContext().createImageData(w, h);
    const s = cell / ART;
    scene.add.image(ox - PAD * s, oy - PAD * s, FOG_KEY).setOrigin(0).setScale(s).setDepth(depth);
  }

  set(x: number, y: number, dark: number, smoky: boolean) {
    const i = y * this.cols + x;
    this.darkTo[i] = dark;
    this.smokeTo[i] = smoky ? 1 : 0;
  }

  /** A wall opened: light may spread differently, so paint the lot again. */
  repaint() {
    this.all = true;
  }

  tick(delta: number) {
    const k = this.all ? 1 : 1 - Math.exp(-delta / FOG_FADE_MS);
    const dirty = new Set<number>();
    const ease = (now: Float32Array, to: Float32Array, i: number) => {
      const gap = to[i] - now[i];
      if (gap === 0) return false;
      now[i] = Math.abs(gap) < 0.01 ? to[i] : now[i] + gap * k;
      return true;
    };
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const i = y * this.cols + x;
        const a = ease(this.dark, this.darkTo, i);
        const b = ease(this.smoke, this.smokeTo, i);
        if (!a && !b && !this.all) continue;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (this.inside(x + dx, y + dy)) dirty.add(i + dy * this.cols + dx);
      }
    }
    this.all = false;
    if (!dirty.size) return;
    for (const i of dirty) this.paint(i % this.cols, Math.floor(i / this.cols));
    this.tex.getContext().putImageData(this.pixels, 0, 0);
    this.tex.refresh();
  }

  private inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
  }

  private paint(x: number, y: number) {
    const { cols, dark, smoke, color, smokeColor } = this;
    const { data, width } = this.pixels;
    const o = this.open[y][x];
    const me = y * cols + x;
    // The cell on a side: what light blends with (itself if there's a wall), and what's behind the wall (or -1).
    const side = (d: Dir) => {
      const nx = x + DELTA[d][0];
      const ny = y + DELTA[d][1];
      const there = this.inside(nx, ny) ? ny * cols + nx : -1;
      return { next: o.has(d) && there >= 0 ? there : me, behind: o.has(d) ? -1 : there };
    };
    const west = side('W');
    const east = side('E');
    const north = side('N');
    const south = side('S');
    // Cells on the edge of the maze also cover the outer wall, and its face along the bottom. No farther, or they'd dim the HUD.
    const rim = WALL_REACH + 2;
    const x0 = x === 0 ? -rim : 0;
    const x1 = x === cols - 1 ? ART + rim : ART;
    const y0 = y === 0 ? -rim : 0;
    const y1 = y === this.rows - 1 ? ART + PAD : ART;
    const blend = (t: number) => {
      const u = Math.min(1, Math.abs(t) * 2);
      return (u * u * (3 - 2 * u)) / 2; // half of each cell's light where they meet
    };
    for (let j = y0; j < y1; j++) {
      const v = Phaser.Math.Clamp((j + 0.5) / ART, 0, 1) - 0.5;
      const vert = v < 0 ? north : south;
      const wy = blend(v);
      const nearY = j < WALL_REACH ? -1 : j >= ART - WALL_REACH ? 1 : 0;
      for (let i = x0; i < x1; i++) {
        const u = Phaser.Math.Clamp((i + 0.5) / ART, 0, 1) - 0.5;
        const horiz = u < 0 ? west : east;
        const wx = blend(u);
        const nearX = i < WALL_REACH ? -1 : i >= ART - WALL_REACH ? 1 : 0;
        let a = dark[me] + wx * (dark[horiz.next] - dark[me]) + wy * (dark[vert.next] - dark[me]);
        // A wall shows its whole width when either side of it is lit.
        if (nearX && horiz.behind >= 0) a = Math.min(a, dark[horiz.behind]);
        if (nearY && vert.behind >= 0) a = Math.min(a, dark[vert.behind]);
        if (nearX && nearY && this.inside(x + nearX, y + nearY)) a = Math.min(a, dark[me + nearY * cols + nearX]);
        const s = Phaser.Math.Clamp(smoke[me] + wx * (smoke[horiz.next] - smoke[me]) + wy * (smoke[vert.next] - smoke[me]), 0, 1);
        const at = ((j + PAD + y * ART) * width + i + PAD + x * ART) * 4;
        for (let c = 0; c < 3; c++) {
          const shift = 16 - c * 8;
          const from = (color >> shift) & 255;
          data[at + c] = from + (((smokeColor >> shift) & 255) - from) * s;
        }
        data[at + 3] = Phaser.Math.Clamp(a, 0, 1) * 255;
      }
    }
  }
}

export const LIGHT = 'light'; // a soft white pool of light, tinted and added over the floor
const LIGHT_SIZE = 256;

export function makeLightTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(LIGHT)) return;
  const tex = scene.textures.createCanvas(LIGHT, LIGHT_SIZE, LIGHT_SIZE)!;
  const ctx = tex.getContext();
  const r = LIGHT_SIZE / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  for (const [at, a] of [[0, 1], [0.25, 0.72], [0.5, 0.36], [0.75, 0.1], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LIGHT_SIZE, LIGHT_SIZE);
  tex.refresh();
}

/** Cuts the light off at the edges of the maze, so it doesn't spill behind the HUD. */
export function cropLight(light: Phaser.GameObjects.Image, left: number, top: number, w: number, h: number) {
  const s = light.scaleX;
  const onLight = (at: number, centre: number) => Phaser.Math.Clamp((at - centre) / s + LIGHT_SIZE / 2, 0, LIGHT_SIZE);
  const x = onLight(left, light.x);
  const y = onLight(top, light.y);
  light.setCrop(x, y, onLight(left + w, light.x) - x, onLight(top + h, light.y) - y);
}

/** The scale that gives the light this radius on screen. */
export const lightScale = (radius: number) => (radius * 2) / LIGHT_SIZE;
