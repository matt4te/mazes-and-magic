// Draws the maze itself: stone walls, floor tiles and the soft fog. No game rules in here.
// Everything is painted at 16 art pixels per cell, the same density as the sprites, then scaled up.
import Phaser from 'phaser';
import { DELTA, Dir } from './maze';

export const ART = 16; // art pixels per cell
export const PAD = 8; // art pixels around the maze, for the outer wall and its shadow
const FACE = 4; // height of the brick face under a wall's top
const WALL_REACH = 2; // how far a wall's top reaches into the cells beside it

// Colours for one part of the dungeon.
export type Theme = {
  tiles: number[]; // floor stones, picked at random
  grout: number;
  crack: number;
  moss: number[];
  cap: number; // top of the walls
  capLight: number;
  capDark: number;
  brick: number; // front of the walls
  brickDark: number;
  mortar: number;
  bone: number;
};

export const CRYPT: Theme = {
  tiles: [0x2b2442, 0x2f2848, 0x282140, 0x332b4d],
  grout: 0x1f1933,
  crack: 0x191429,
  moss: [0x35524c, 0x2b433f],
  cap: 0x8472b8,
  capLight: 0xb5a1e6,
  capDark: 0x6b5a9c,
  brick: 0x54467f,
  brickDark: 0x43376a,
  mortar: 0x2c2349,
  bone: 0x8f87a3,
};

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

/** The floor and walls, as one image. Call `draw()` again whenever a wall opens. */
export class DungeonArt {
  private tex: Phaser.Textures.CanvasTexture;
  private data: ImageData;

  constructor(scene: Phaser.Scene, ox: number, oy: number, cell: number, private open: Open, private theme: Theme, private seed: number) {
    const w = open[0].length * ART + PAD * 2;
    const h = open.length * ART + PAD * 2;
    this.tex = freshCanvas(scene, MAZE_KEY, w, h);
    this.tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.data = this.tex.getContext().createImageData(w, h);
    this.draw();
    const s = cell / ART;
    scene.add.image(ox - PAD * s, oy - PAD * s, MAZE_KEY).setOrigin(0).setScale(s);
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
        // Two rows of flagstones per cell, each row's joints shifted.
        for (let j = 0; j < ART; j++) {
          const row = y * 2 + (j >> 3);
          for (let i = 0; i < ART; i++) {
            const across = x * ART + i + (row % 2) * 5;
            const stone = Math.floor(across / 11);
            const joint = j % 8 === 7 || across % 11 === 10;
            this.set(left + i, top + j, joint ? t.grout : t.tiles[Math.floor(noise(stone, row, seed) * t.tiles.length)]);
          }
        }
        this.decorate(x, y, left, top);
      }
    }
  }

  // Wear and tear. Kept dark and flat, so nothing here looks like an item or a trap.
  private decorate(x: number, y: number, left: number, top: number) {
    const { theme: t, seed } = this;
    const o = this.open[y][x];
    const pick = noise(x, y, seed + 1);
    const at = (i: number) => noise(x * 31 + i, y, seed + 2);
    if (pick < 0.16) {
      let cx = 4 + Math.floor(at(0) * 7);
      for (let j = 0; j < 7; j++) {
        this.set(left + cx, top + 6 + j, t.crack);
        cx += Math.floor(at(j + 1) * 3) - 1;
      }
    } else if (pick < 0.36) {
      // Moss creeps in from a wall.
      const west = !o.has('W');
      if (!west && o.has('E')) return;
      for (let i = 0; i < 16; i++) {
        const reach = Math.floor(at(i) * at(i + 20) * 6);
        const px = west ? left + 2 + reach : left + ART - 3 - reach;
        this.set(px, top + 5 + Math.floor(at(i + 40) * 10), t.moss[i % t.moss.length]);
      }
    } else if (o.size === 1 && pick < 0.5) {
      // An old bone or two in a dead end.
      const bx = left + 4 + Math.floor(at(1) * 5);
      const by = top + 10 + Math.floor(at(2) * 3);
      for (let i = 0; i < 4; i++) this.set(bx + i, by, t.bone);
      for (const [dx, dy] of [[-1, -1], [-1, 1], [4, -1], [4, 1]]) this.set(bx + dx, by + dy, t.bone);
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
          this.set(x, y + 1 + j, j === 0 || across % 6 === 0 ? t.mortar : dark || j === FACE - 1 ? t.brickDark : t.brick);
        }
      }
    }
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
