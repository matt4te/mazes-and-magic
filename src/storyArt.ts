// Paints the pictures of the story: the village by day, in the long night and once all is well (`home`), and the dungeon door up close.
// Four screen pixels to one art pixel, like the title screen. No game rules in here.
import Phaser from 'phaser';
import { jag, noise, paint, TITLE_PX } from './titleArt';
import { blend } from './ui';

export const VALE_DAY = 'story-day';
export const VALE_NIGHT = 'story-night';
export const VALE_HOME = 'story-home'; // only seen at the end of a deep run
export const WIZARD_STONE = 'story-stone';
export const DOORSTEP = 'story-door';
export const LANTERN = 'story-lantern';

const W = 180;
const H = 206;
/** How far down the screen a picture reaches. */
export const PICTURE_H = H * TITLE_PX;

// All in art pixels.
const HORIZON = 118;
export const VALE_SUN = { x: 126, y: 82, r: 14 };
export const HOME_SUN = { x: 108, y: 44, r: 15 };
export const STONE_SPOT = { x: 66, y: 156 };
export const VALE_DOOR = { x: 34, top: 92, r: 16, base: 144 };
export const NEAR_DOOR = { x: 116, y: 98, r: 36, base: 164 };

type House = { x: number; y: number; w: number; h: number; roof: number; lit?: boolean; color: number };
// Back to front. `lit`: someone still has a fire in the long night.
const HOUSES: House[] = [
  { x: 138, y: 130, w: 9, h: 25, roof: 13, color: 0x5d5a86 }, // the bell tower
  { x: 94, y: 132, w: 20, h: 11, roof: 10, color: 0xa8553f },
  { x: 161, y: 133, w: 20, h: 11, roof: 10, color: 0x94503f },
  { x: 118, y: 143, w: 24, h: 14, roof: 12, color: 0xb8603f, lit: true },
  { x: 155, y: 156, w: 28, h: 16, roof: 14, color: 0xa04a3c, lit: true },
  { x: 88, y: 163, w: 24, h: 14, roof: 12, color: 0x8f4a44 },
];
/** Where the chimneys smoke. */
export const CHIMNEYS = HOUSES.slice(1).map((h) => ({ x: h.x + Math.floor(h.w / 4) + 1, y: h.y - h.h - h.roof - 3 }));
export const LIT_WINDOWS = HOUSES.filter((h) => h.lit).map((h) => ({ x: h.x, y: h.y - h.h / 2 }));

/** Yours: dark until you're home. In art pixels: its door, the middle of each window, and the top of the chimney. */
export const YOUR_HOUSE = ((h) => ({ x: h.x, panes: [h.x - 7, h.x + 7], pane: h.y - h.h + 5, smoke: { x: h.x + Math.floor(h.w / 4) + 1, y: h.y - h.h - h.roof - 3 } }))(HOUSES[5]);

const PINES = [{ x: 70, y: 128, h: 17 }, { x: 78, y: 131, h: 13 }, { x: 176, y: 134, h: 20 }, { x: 8, y: 174, h: 30 }, { x: 174, y: 194, h: 34 }, { x: 60, y: 198, h: 25 }];
const WELL = { x: 122, y: 180 };

const CLOUDS = [{ x: 38, y: 30, w: 24 }, { x: 58, y: 34, w: 17 }, { x: 98, y: 20, w: 15 }, { x: 152, y: 46, w: 19 }, { x: 84, y: 58, w: 13 }, { x: 14, y: 62, w: 16 }];

const FROST = 0xa9bbea;

// A house's colour at a point, or undefined outside it.
function housePixel(house: House, x: number, y: number, night: boolean) {
  const { w, h, roof, lit, color } = house;
  const dx = x - house.x;
  const half = Math.floor(w / 2);
  const eave = house.y - h;
  if (y >= house.y || y < eave - roof - 4) return undefined;
  if (y < eave) {
    const up = eave - y;
    const reach = (half + 2) * (1 - (w < 12 ? 0.95 : 0.55) * (up / roof));
    if (up <= roof && Math.abs(dx) <= reach) {
      if (night && up > roof * 0.45 + jag(x, house.x, 3) * 2) return up > roof - 2 ? 0xe6ecff : FROST; // snow
      if (up === 1 || Math.abs(dx) > reach - 1) return blend(color, 0x1d1428, 0.55);
      return blend(color, up % 3 ? 0xffc890 : 0x1d1428, up % 3 ? 0.08 + 0.2 * (up / roof) : 0.25);
    }
    const chimney = dx - Math.floor(w / 4);
    if (w > 12 && chimney >= 0 && chimney < 4 && up > roof * 0.3) return night && up > roof + 2 ? 0xe6ecff : chimney === 0 ? 0x4a3a52 : 0x7d6a80;
    return undefined;
  }
  if (Math.abs(dx) > half) return undefined;
  const down = y - eave;
  const pane = Math.abs(Math.abs(dx) - Math.round(half * 0.58)) <= 1 && down >= 3 && down <= 6;
  if (w > 12 ? pane : Math.abs(dx) <= 1 && down >= 3 && down <= 8) return night ? (lit ? 0xffc65a : 0x1a1c38) : 0x3f4a78;
  if (w > 12 && Math.abs(dx) <= 2 && down >= h - 8) return Math.abs(dx) === 2 || down === h - 8 ? 0x3a2430 : 0x6b4028;
  if (Math.abs(dx) === half || down === 0 || (w > 12 && Math.abs(dx) === 4)) return 0x5a3a34; // timbers
  return noise(x, y) < 0.08 ? 0xcfae88 : 0xe8cda2;
}

function wellPixel(x: number, y: number, night: boolean) {
  const dx = x - WELL.x;
  const up = WELL.y - y;
  if (up < 0 || up > 19) return undefined;
  if (up > 13) return Math.abs(dx) <= (20 - up) * 1.6 ? (night && up > 15 ? 0xe6ecff : 0x7a4a34) : undefined;
  if (Math.abs(dx) <= 8 && up < 7) {
    if (up === 6 || up === 5) return Math.abs(dx) > 6 ? 0xb3a8bc : night ? 0xd8e8ff : 0x2c5a86; // the water, or ice
    if (night && up > 2 + noise(x, 77) * 4) return 0xc4d6ff; // icicles over the rim
    return (x + (Math.floor(up / 2) % 2) * 2) % 4 === 0 || up % 2 === 0 ? 0x6e6480 : 0x9a90aa;
  }
  return Math.abs(dx) === 7 ? 0x5a3a34 : undefined;
}

function pinePixel(x: number, y: number, night: boolean) {
  for (const p of PINES) {
    const up = p.y - y;
    if (up < 0 || up >= p.h) continue;
    const dx = Math.abs(x - p.x);
    if (up < 3) {
      if (dx < 1.5) return 0x4a3028;
      continue;
    }
    const tier = 1 - ((up - 3) % 6) / 14;
    if (dx <= (1 - (up - 3) / (p.h - 3)) * p.h * 0.36 * tier + 0.5) return night && (up - 3) % 6 > 3 ? FROST : (x + y) % 3 ? 0x2f5a44 : 0x24483c;
  }
  return undefined;
}

// The stone arch in its mound; undefined outside both.
function moundPixel(x: number, y: number, night: boolean) {
  const d = VALE_DOOR;
  if (y >= d.base) return undefined;
  const dx = Math.abs(x + 0.5 - d.x);
  const out = (y < d.top + d.r ? Math.hypot(dx, y + 0.5 - d.top - d.r) : dx) - d.r;
  if (out < 0) return blend(0x07050d, 0x3a1f5a, Math.floor(Math.max(0, (y - d.top) / (d.base - d.top)) * 5) / 9);
  if (out < 6) {
    if (out < 1 || out > 5) return 0x1d1428;
    return (Math.floor(y / 6) + Math.floor(x / 7)) % 3 ? 0x8a78a8 : 0x6f5f8c;
  }
  const top = d.top - 17 + (dx / 34) ** 2 * 26 + jag(x, 7, 5) * 3;
  if (y < top) return undefined;
  if (y < top + 3) return night ? 0xd4defc : 0x7f9a54;
  return noise(x, y + 50) < 0.1 ? 0x5a4570 : noise(x >> 2, (y >> 2) + 9) < 0.3 ? 0x453257 : 0x3a284c;
}

const pathAt = (x: number) => 166 + 7 * Math.sin((x - 20) * 0.045);

// Flags on a string between two points; undefined off it.
const STRINGS = [{ x: 96, y: 118, to: 134, end: 108 }, { x: 142, y: 108, to: 162, end: 120 }, { x: 122, y: 122, to: 154, end: 131 }];
function buntingPixel(x: number, y: number) {
  for (const s of STRINGS) {
    if (x < s.x || x > s.to) continue;
    const t = (x - s.x) / (s.to - s.x);
    const down = y - Math.round(s.y + (s.end - s.y) * t + Math.sin(t * Math.PI) * 5);
    if (down === 0) return 0xf4ead8;
    const along = (x - s.x) % 6;
    if (down > 0 && down <= 4 && along < 5 && Math.abs(along - 2) <= 2 - down * 0.5) return [0xe8384f, 0xffd166, 0x4aa8e0, 0xf4ead8][Math.floor((x - s.x) / 6) % 4];
  }
  return undefined;
}

/** The village, with the dungeon's door on the hill beside it. */
export function paintVale(scene: Phaser.Scene, when: 'day' | 'night' | 'home') {
  const night = when === 'night';
  const home = when === 'home';
  const key = night ? VALE_NIGHT : home ? VALE_HOME : VALE_DAY;
  const sun = home ? HOME_SUN : VALE_SUN;
  if (scene.textures.exists(key)) return;
  const steps = (x: number, y: number, v: number) => Math.min(1, Math.max(0, Math.floor(v * 9 + noise(x, y) * 0.7) / 9));
  // What light there is: things keep their colours by day and lose most of them at night.
  const lit = (c: number) => (night && c !== 0xffc65a ? blend(c, 0x0a0c26, c === 0xe6ecff || c === FROST || c === 0xd4defc ? 0.38 : 0.66) : c);
  paint(scene, key, W, H, (x, y) => {
    const toSun = Math.hypot(x + 0.5 - sun.x, y + 0.5 - sun.y);
    const fade = (c: number) => blend(c, 0x14101f, steps(x, y, (y - 188) / 26)); // into the words below
    const well = wellPixel(x, y, night);
    if (well !== undefined) return fade(lit(well));
    const flag = home ? buntingPixel(x, y) : undefined;
    if (flag !== undefined) return flag;
    const pine = pinePixel(x, y, night);
    if (pine !== undefined) return fade(lit(pine));
    for (let i = HOUSES.length - 1; i >= 0; i--) {
      const c = housePixel(HOUSES[i], x, y, night);
      if (c !== undefined) return lit(c);
    }
    const mound = moundPixel(x, y, night);
    if (mound !== undefined) return lit(mound);

    if (y >= HORIZON + jag(x, 12, 20) * 2) {
      const toDoor = Math.abs(x - VALE_DOOR.x - (y - VALE_DOOR.base) * 0.35) < 11 - (y - VALE_DOOR.base) * 0.22 + jag(y, 14, 3) && y >= VALE_DOOR.base && y < pathAt(x);
      if (toDoor || Math.abs(y - pathAt(x)) < 3.5 + jag(x, 13, 4)) return fade(lit(noise(x, y) < 0.15 ? 0x9a7a58 : 0xb89468));
      if (night) return fade(lit(blend(0x4a6a58, FROST, noise(x >> 2, y >> 1) < 0.45 ? 0.75 : 0.5)));
      const n = noise(x, y + 11);
      if (y > (home ? 124 : 150) && n < (home ? 0.05 : 0.012)) return fade(n < 0.006 ? 0xffe27a : n < 0.02 ? 0xff9fb8 : n < 0.035 ? 0xffffff : 0xffd166); // flowers
      return fade(blend(n < 0.12 ? 0xa3c060 : 0x6d9a4c, 0x3f6f48, steps(x, y, (y - HORIZON) / 80)));
    }
    const near = 108 - (jag(x, 3, 26) + 1) * 7;
    const far = 98 - (jag(x, 4, 34) + 1) * 11;
    if (night) {
      if (y > near) return 0x141a38;
      if (y > far) return 0x1b2248;
      const n = noise(x, y + 4000);
      if (n < 0.005) return 0xdfe6ff;
      if (n < 0.012) return 0x5a66a8;
      return blend(0x060819, 0x1d2550, steps(x, y, y / 110));
    }
    if (y > near) return blend(0x5f7a6a, 0xe0a070, steps(x, y, 0.8 - toSun / 90));
    if (toSun < sun.r && y <= far) return toSun < sun.r - 3 ? 0xfff6cf : 0xffe08a;
    if (y > far) return blend(0x8a6a92, 0xffb27a, steps(x, y, 0.9 - toSun / 90));
    const ray = Math.sin(Math.atan2(y - sun.y, x - sun.x) * 14) > 0.35 ? 0.1 : 0;
    const sky = blend(home ? blend(0x4a8ad8, 0xb8dcee, steps(x, y, y / 95)) : blend(0x5a62b8, 0xe88fa0, steps(x, y, y / 85)), 0xffcf80, steps(x, y, 1 - toSun / 85 + ray));
    // Clouds: a few flat-bottomed drifts, thinner at the ends.
    const cloud = CLOUDS.some((c) => y <= c.y && c.y - y < 5 * (1 - (Math.abs(x - c.x) / c.w) ** 2) + jag(x, c.y, 4) * 1.2 && Math.abs(x - c.x) < c.w);
    return cloud ? blend(sky, 0xfff2dc, 0.5) : sky;
  });
}

// A standing stone, with a pointed hat left on it.
const STONE_ROWS = ['......v......', '.....vvv.....', '.....vVv.....', '....vvVvv....', '....ggggg....', '..vvvvvvvvv..', '...kkkkkkk...', '..kssssssSk..', '..kslllsSSk..', '..kssssssSk..', '..ksllllsSk..', '..kssssssSk..', '..kslllssSk..', '..kssssssSk..', '.pkkkkkkkkky.', 'ygpgygpgygpgy'];
export function paintStone(scene: Phaser.Scene) {
  if (scene.textures.exists(WIZARD_STONE)) return;
  const colors: Record<string, number> = { v: 0x7a56c4, V: 0x4a2f86, g: 0x6d9a4c, k: 0x3a3450, s: 0xb8b2c8, S: 0x8f88a6, l: 0x6a6284, p: 0xff9fb8, y: 0xffe27a };
  paint(scene, WIZARD_STONE, STONE_ROWS[0].length, STONE_ROWS.length, (x, y) => (y === 4 && STONE_ROWS[y][x] === 'g' ? 0xffd166 : colors[STONE_ROWS[y][x]]));
}

/** The dungeon's door from its doorstep, at night. */
export function paintDoorstep(scene: Phaser.Scene) {
  if (scene.textures.exists(DOORSTEP)) return;
  const d = NEAR_DOOR;
  paint(scene, DOORSTEP, W, H, (x, y) => {
    const fade = (c: number) => blend(c, 0x14101f, Math.min(1, Math.max(0, Math.floor(((y - 188) / 26) * 9 + noise(x, y) * 0.7) / 9)));
    const dx = Math.abs(x + 0.5 - d.x);
    if (y >= d.base) {
      const path = Math.abs(x - d.x + (y - d.base) * 1.3) < 27 + (y - d.base) * 0.5 + jag(y, 5, 4) * 2;
      if (y < d.base + 3 && dx < d.r + 8) return 0x4a4468; // the doorstep
      const stone = noise(Math.floor((x + ((y >> 2) % 2) * 5) / 10), y >> 2);
      if (path) return fade(y % 4 === 0 || (x + ((y >> 2) % 2) * 5) % 10 === 0 ? 0x1c1a34 : blend(0x34304f, 0x45406a, stone));
      return fade(noise(x >> 2, y >> 1) < 0.45 ? 0x5a6796 : 0x46527e);
    }
    const out = (y < d.y ? Math.hypot(dx, y + 0.5 - d.y) : dx) - d.r;
    if (out < 0) {
      // Stairs going down into nothing.
      const up = d.base - y;
      if (up < 26 && dx < d.r - up * 0.45) return up % 6 === 5 ? blend(0x4a3a6e, 0x07050d, up / 30) : blend(0x241a3c, 0x07050d, up / 26);
      return out > -2 ? 0x120c20 : 0x07050d;
    }
    if (out < 11) {
      if (out < 1 || out > 10) return 0x0b0813;
      if (y < d.y && dx < 6) return dx > 5 ? 0x1d1735 : out > 8 ? 0xb9a0e8 : 0x7a62ae; // the keystone
      const along = y < d.y ? (Math.atan2(d.y - y, dx) * d.r) / 11 : (y - d.y) / 11;
      if (((along % 1) + 1) % 1 < 0.1) return 0x1d1735;
      return out > 8 ? 0x8478ae : out < 3 ? 0x3a3158 : noise(x, y) < 0.08 ? 0x4a4070 : 0x5c5186;
    }
    const top = 36 + (dx / 70) ** 2 * 60 + jag(x, 7, 7) * 5;
    if (y >= top) {
      if (y < top + 4 + jag(x, 9, 4) * 2) return 0xa3b2e0; // snow
      const slab = noise(Math.floor((x + (y >> 3) * 5) / 14), y >> 3);
      return y % 8 === 0 ? 0x18142c : blend(0x282144, 0x352c58, slab);
    }
    const n = noise(x, y + 4000);
    return n < 0.006 ? 0xdfe6ff : n < 0.014 ? 0x5a66a8 : blend(0x060819, 0x1d2550, Math.floor((y / 150) * 9 + noise(x, y) * 0.7) / 9);
  });
}

const LAMP = ['..kkk..', '.k...k.', '.kkkkk.', 'kbbbbbk', 'kyyyyyk', 'kywwwyk', 'kywwwyk', 'kyyyyyk', 'kbbbbbk', '.kkkkk.'];
export function paintLantern(scene: Phaser.Scene) {
  if (scene.textures.exists(LANTERN)) return;
  const colors: Record<string, number> = { k: 0x1d1428, b: 0xa9762a, y: 0xffc65a, w: 0xfff6cf };
  paint(scene, LANTERN, LAMP[0].length, LAMP.length, (x, y) => colors[LAMP[y][x]]);
}
