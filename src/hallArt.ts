// Paints each boss's hall: brick, carved pillars, torchlight and an alcove of its own. No game rules in here.
// Four screen pixels to one art pixel, like the title screen.
import Phaser from 'phaser';
import { BossKey } from './battle';
import { noise, paint, TITLE_PX } from './titleArt';
import { blend } from './ui';

type Hall = { dark: number; brick: number; brickDark: number; mortar: number; cap: number; tiles: number[]; grout: number; trim: number; banner: number; light: number; deep: number };

export type HallKey = BossKey | 'arena';
const HALLS: Record<HallKey, Hall> = {
  arena: { dark: 0x140c0a, brick: 0x8a6440, brickDark: 0x745234, mortar: 0x3a2618, cap: 0xd8b586, tiles: [0x8a6d48, 0x92754e, 0x806442], grout: 0x6a5236, trim: 0xffd166, banner: 0xa8302c, light: 0xffb050, deep: 0x1a0f0c },
  goblinKing: { dark: 0x150a18, brick: 0x6b2f4a, brickDark: 0x57253f, mortar: 0x33152a, cap: 0xa67a9a, tiles: [0x4a3350, 0x523958, 0x432d49], grout: 0x2b1b32, trim: 0xffd166, banner: 0xa3243f, light: 0xffa040, deep: 0x2a0d1c },
  spiderQueen: { dark: 0x100b14, brick: 0x5a4450, brickDark: 0x4a3742, mortar: 0x271b24, cap: 0x9a94a2, tiles: [0x3a3038, 0x42363f, 0x332a31], grout: 0x211a20, trim: 0xcfcbd6, banner: 0x5a2f66, light: 0xff86a4, deep: 0x120a14 },
  lurker: { dark: 0x070f12, brick: 0x2c5353, brickDark: 0x234444, mortar: 0x12282b, cap: 0x6f9a8a, tiles: [0x28423f, 0x2d4a45, 0x233a39], grout: 0x142624, trim: 0x8fbf5c, banner: 0x2f5a3f, light: 0x9cff7a, deep: 0x050b0d },
  skeletonWarrior: { dark: 0x0b0e1a, brick: 0x4a5880, brickDark: 0x3d496d, mortar: 0x222a45, cap: 0x9fb0d6, tiles: [0x3a4463, 0x414c6e, 0x343d5a], grout: 0x1f263c, trim: 0xe8e4d4, banner: 0x35589a, light: 0x7fb4ff, deep: 0x10162a },
  forgeGolem: { dark: 0x160a08, brick: 0x5a4442, brickDark: 0x4a3736, mortar: 0x261918, cap: 0xa88a76, tiles: [0x40302f, 0x483635, 0x382a29], grout: 0x201615, trim: 0xffa24a, banner: 0x4a3a3e, light: 0xff7a2a, deep: 0x240b06 },
  wraith: { dark: 0x0a0718, brick: 0x43357a, brickDark: 0x372b68, mortar: 0x1d163d, cap: 0x8a78c8, tiles: [0x2d2a5a, 0x343064, 0x27244f], grout: 0x17153a, trim: 0x8cffe0, banner: 0x4b2a8c, light: 0x6fffe0, deep: 0x0d0a26 },
  mirrorWitch: { dark: 0x0e0e1c, brick: 0x565a86, brickDark: 0x484b72, mortar: 0x232544, cap: 0xc3c9e8, tiles: [0x34385c, 0x434870, 0x34385c], grout: 0x1f2140, trim: 0xf2f4ff, banner: 0x6a55b8, light: 0xc9d2ff, deep: 0x14152c },
  wizard: { dark: 0x0c0614, brick: 0x3d2450, brickDark: 0x311c42, mortar: 0x180c24, cap: 0x8d6aa6, tiles: [0x33213f, 0x3a2648, 0x2c1c38], grout: 0x170d20, trim: 0xffd166, banner: 0x7a1a5c, light: 0xff6ad8, deep: 0x0a0414 },
  timekeeper: { dark: 0x060816, brick: 0x2f3a78, brickDark: 0x263064, mortar: 0x121835, cap: 0x8f9fd8, tiles: [0x1f2750, 0x252e5c, 0x1b2247], grout: 0x0f1430, trim: 0xffd98a, banner: 0x27357e, light: 0x8fd0ff, deep: 0x070a1e },
  sleeper: { dark: 0x0a1016, brick: 0x3c5a66, brickDark: 0x314b56, mortar: 0x1a2a32, cap: 0xc98fa6, tiles: [0x283b46, 0x2e434f, 0x23343e], grout: 0x16232a, trim: 0xffd3dc, banner: 0x6a4378, light: 0xff9fc0, deep: 0x0e1a24 },
  candleMonk: { dark: 0x120a0c, brick: 0x6a4238, brickDark: 0x57352e, mortar: 0x2c1916, cap: 0xc79a72, tiles: [0x4a3029, 0x52362e, 0x412a24], grout: 0x251613, trim: 0xffd98a, banner: 0x7a2f2a, light: 0xffc45c, deep: 0x1e0f0e },
  frostQueen: { dark: 0x081220, brick: 0x3f6f98, brickDark: 0x345d82, mortar: 0x1a3350, cap: 0xc4e8f6, tiles: [0x325878, 0x3a6486, 0x2b4d6b], grout: 0x182f46, trim: 0xe8fbff, banner: 0x2f5fb0, light: 0xa9ecf7, deep: 0x0c1c34 },
  magmaWyrm: { dark: 0x140807, brick: 0x4a2c2e, brickDark: 0x3c2326, mortar: 0x1e1012, cap: 0x9a5f4c, tiles: [0x33201f, 0x3b2524, 0x2b1a1a], grout: 0x190d0d, trim: 0xffb03a, banner: 0x8a2a1a, light: 0xff6a22, deep: 0x2a0c06 },
  satan: { dark: 0x120406, brick: 0x5e2024, brickDark: 0x4a181d, mortar: 0x22090c, cap: 0xb0685a, tiles: [0x2e171b, 0x361b1f, 0x271317], grout: 0x170a0c, trim: 0xffc25a, banner: 0x8a1420, light: 0xff5a2a, deep: 0x200606 },
};
/** The colour of a boss's torchlight. */
export const hallLight = (boss: HallKey) => HALLS[boss].light;

// In art pixels. The boss stands in front of the alcove; panels cover the wall's top corners.
const W = 180;
const H = 320;
const FLOOR = 112;
const NOOK = { x: 129, y: 80, r: 35 };
const PILLARS = [6, 80, 178];
const DAIS = { x: 129, y: 119, rx: 47, ry: 9 };
const TORCH_Y = 76;
export const HALL_TORCHES = [80, 173].map((x) => ({ x: x * TITLE_PX, y: TORCH_Y * TITLE_PX }));

const gap = (x: number, y: number, r: number) => (y < NOOK.y ? Math.hypot(x - NOOK.x, y - NOOK.y) : Math.abs(x - NOOK.x)) - r;

// What stands in the alcove behind each boss; undefined shows the dark at the back.
type Nook = (x: number, y: number, h: Hall) => number | undefined;
const NOOKS: Record<HallKey, Nook> = {
  // The crowd, packed in rows above the gate the fighters come out of.
  arena: (x, y) => {
    const d = Math.abs(x + 0.5 - NOOK.x);
    if (y > 78) {
      if (y < 81) return 0xd8b586;
      if (d > 21) return (Math.floor(y / 6) + (d > 27 ? 1 : 0)) % 2 ? 0x745234 : 0x8a6440;
      if (d > 19) return 0x3a2618;
      return Math.floor(d + 1) % 6 < 2 && y < 96 ? 0x9aa0ac : y === 88 ? 0x6d7480 : undefined; // half raised
    }
    const row = Math.floor((y - 42) / 9);
    const j = (((y - 42) % 9) + 9) % 9;
    const across = x - NOOK.x + 120 + (row % 2) * 4;
    const i = across % 8;
    const who = noise(Math.floor(across / 8), row + 70);
    const skin = [0x6f9a4a, 0xb8b0a0, 0x8a6fb0, 0xc08a5a][Math.floor(who * 4)];
    const up = who > 0.55 ? 1 : 0; // some of them are on their feet
    if (j >= 2 - up && j < 6 - up && i > 0 && i < 6) return j === 3 - up && (i === 2 || i === 4) ? 0xffe27a : skin;
    if (who > 0.8 && (i === 0 || i === 6) && j < 5) return skin; // arms in the air
    if (j >= 6 - up && i < 7) return blend(skin, 0x1a0f0c, 0.6);
    return undefined;
  },
  // A gilded throne among heaps of coins.
  goblinKing: (x, y, h) => {
    const d = Math.abs(x + 0.5 - NOOK.x);
    const heap = FLOOR - 13 + (d < 22 ? 40 : Math.abs(d - 29) * 0.9) + noise(x, 5) * 2;
    if (y > heap) return noise(x, y) < 0.3 ? 0x8f5a1e : noise(x, y + 9) < 0.25 ? 0xfff0b8 : 0xe0a83c;
    if (d < 4 && Math.abs(y - 50) + d < 4) return d + Math.abs(y - 50) < 2 ? 0xff8a9a : 0xe8384f;
    const top = 54 - Math.max(0, d - 17) * 1.6;
    if (d < 25 && y > top) {
      if (d > 19 || y < top + 3) return (x + y) % 7 === 0 ? 0xfff0b8 : d > 23 || y > top + 2 ? 0xa9762a : h.trim;
      return (Math.floor(d) + y) % 10 === 0 ? 0xe0a83c : (Math.floor(d) + y) % 10 === 5 ? 0x7a1a30 : h.banner;
    }
    return undefined;
  },
  // Her web, with egg sacs hung at the bottom of it.
  spiderQueen: (x, y) => {
    for (const [ex, ey, r] of [[-22, 98, 9], [21, 101, 8], [-7, 106, 6]]) {
      const dx = (x + 0.5 - NOOK.x - ex) / r;
      const dy = (y + 0.5 - ey) / (r * 1.25);
      const d = dx * dx + dy * dy;
      if (d < 1) return (x + y * 2) % 7 === 0 ? 0x8f8894 : dx + dy < -0.5 ? 0xf4eef2 : dx + dy > 0.6 ? 0x8f8894 : 0xc9c1cb;
    }
    const dx = x + 0.5 - NOOK.x;
    const dy = y + 0.5 - 72;
    const r = Math.hypot(dx, dy);
    const turn = ((Math.atan2(dy, dx) / Math.PI + 1) * 6) % 1; // twelve spokes
    const off = Math.min(turn, 1 - turn);
    if (off * r * 0.52 < 0.55) return 0xb8b0bd;
    return (r - 9 * off * (r / 20)) % 7 < 1 ? 0x857d8b : undefined; // the rings sag between them
  },
  // The mouth of a drain: bars, slime, and eyes in the dark.
  lurker: (x, y) => {
    const d = x - NOOK.x;
    const bar = ((d + 100) % 12 + 12) % 12;
    const drip = 50 + noise(Math.floor(x / 2), 3) * 26;
    if (gap(x + 0.5, y + 0.5, NOOK.r) > -3 && y < drip) return 0x4f8a3c;
    if (bar < 3 && y < 98 + noise(Math.floor((d + 100) / 12), 1) * 10) return y < drip - 8 ? 0x4f8a3c : bar === 0 ? 0x7d8a86 : bar === 1 ? 0x56645f : 0x323f3c;
    for (const [ex, ey] of [[-28, 72], [27, 82], [-17, 56], [15, 51]]) {
      if (y === ey && (d === ex || d === ex + 3)) return 0xc8ff7a;
    }
    if (y > 107) return noise(Math.floor(x / 4), y) < 0.3 ? 0x7fbf5c : 0x2f5a3f;
    return undefined;
  },
  // Shelves of skulls.
  skeletonWarrior: (x, y, h) => {
    const row = Math.floor((y - 44) / 11);
    const j = (((y - 44) % 11) + 11) % 11;
    if (j > 8) return j === 9 ? h.cap : h.mortar;
    const across = x - NOOK.x + 105 + (row % 2 ? 5 : 0);
    const i = across % 10;
    if (noise(Math.floor(across / 10), row + 40) < 0.12) return undefined;
    if (i < 1 || i > 7 || j < 2) return undefined;
    if ((j === 2 && (i === 1 || i === 7)) || (j > 6 && (i < 3 || i > 5))) return undefined;
    if ((j === 4 || j === 5) && (i === 2 || i === 3 || i === 5 || i === 6)) return 0x17121f;
    return j > 6 ? 0x8d8a92 : j === 2 ? 0xd6d3cc : 0xaeaaae;
  },
  // Molten metal pouring from a spout into a glowing pool, between hanging chains.
  forgeGolem: (x, y) => {
    const d = Math.abs(x + 0.5 - NOOK.x);
    const heat = (v: number) => (v > 0.75 ? 0xfff0b0 : v > 0.45 ? 0xffb03a : v > 0.2 ? 0xff7a2a : 0xc43a1c);
    const wave = 100 + Math.sin(x / 4) * 1.4;
    if (y > wave) return y < wave + 1.5 ? 0xfff0b0 : heat(0.75 - (y - wave) / 16 + noise(Math.floor(x / 3), y) * 0.3 - d / 60);
    if (y < 58 && d < 9 - Math.max(0, y - 50) * 0.5) return d > 7 - Math.max(0, y - 50) * 0.5 ? 0x2b2430 : y % 5 === 0 ? 0x3a3340 : 0x57505f;
    if (d < 4) return heat(0.95 - d / 5 + noise(x, y) * 0.15);
    if (y > 93 && noise(x, y) < 0.12 - d / 400) return 0xffb03a; // splashes
    for (const at of [17, 27]) {
      const c = Math.abs(d - at);
      if (y < 88 - at && c < 2) return y % 6 < 4 ? (c > 0.9 || y % 6 === 0 || y % 6 === 3 ? 0x6b6472 : undefined) : c < 0.9 ? 0x8a8292 : undefined;
    }
    return undefined;
  },
  // A whirlpool of souls.
  wraith: (x, y) => {
    const dx = x + 0.5 - NOOK.x;
    const dy = (y + 0.5 - 80) * 0.95;
    const r = Math.hypot(dx, dy);
    const turn = (((Math.atan2(dy, dx) / Math.PI) * 2 + r / 9 + 8) % 1.334) / 1.334;
    const v = turn < 0.22 ? 1 : turn < 0.45 ? 0.55 : turn < 0.65 ? 0.25 : 0.06;
    if (noise(x, y + 60) < 0.012) return 0xf2fffb;
    return blend(blend(0x1a1450, 0x6fffe0, v), 0x0d0a26, Math.min(0.75, (r / 46) ** 2 + noise(x, y) * 0.08));
  },
  // One tall mirror, cracked from a blow near its top.
  mirrorWitch: (x, y) => {
    const dx = x + 0.5 - NOOK.x;
    if (gap(x + 0.5, y + 0.5, NOOK.r) > -5) return (x + y) % 5 === 0 ? 0xfff0b8 : 0xc9a240;
    const cx = dx - 14;
    const cy = y + 0.5 - 62;
    const r = Math.hypot(cx, cy);
    const turn = (Math.atan2(cy, cx) / Math.PI + 1) * 3.5 + Math.sin(r / 5) * 0.12; // seven cracks, a little crooked
    const off = Math.min(turn % 1, 1 - (turn % 1));
    if (off * r * 0.9 < 0.5 && r < 46) return 0x3a3f6b;
    const pane = Math.floor(turn) * 0.09; // each piece catches the light differently
    const shine = (((dx + (y - 60) * 0.7 + pane * 90) % 34) + 34) % 34;
    return blend(blend(0x3f4680, 0xb9c6f2, Math.max(0, 0.75 - (y - 45) / 90 - pane * 0.6)), 0xffffff, shine < 4 ? 0.5 : shine > 7 && shine < 9 ? 0.3 : 0);
  },
  // A window onto the stars, with a summoning circle burning in it.
  wizard: (x, y, h) => {
    const dx = x + 0.5 - NOOK.x;
    const dy = y + 0.5 - 78;
    const r = Math.hypot(dx, dy);
    if (Math.abs(r - 31) < 0.8 || Math.abs(r - 25) < 0.6) return h.light;
    const turn = (Math.atan2(dy, dx) / Math.PI + 1) * 6; // twelve runes between the rings
    if (r > 26.5 && r < 29.5 && turn % 1 > 0.3 && turn % 1 < 0.7) return 0xffd6f6;
    // A great eye watches from inside it.
    const lid = 12 * (1 - (dx / 21) ** 2) - Math.abs(dy);
    if (Math.abs(dx) < 21 && lid > 0) {
      if (lid < 1.6) return 0xa8843a;
      const iris = Math.hypot(dx, dy);
      if (iris > 8.5) return 0x2a0f3a;
      return Math.abs(dx) < 2.4 - Math.abs(dy) * 0.22 ? 0x0a0414 : iris > 7 ? 0x6b1f6a : 0xa8378f;
    }
    const star = noise(x, y + 31);
    if (star < 0.02) return star < 0.006 ? 0xffffff : 0xb79ae6;
    return blend(0x0d0724, 0x54206e, Math.max(0, Math.sin(x / 9 + y / 14) * 0.5 + noise(x, y) * 0.12));
  },
  // The works of a great clock, turning in open sky.
  timekeeper: (x, y) => {
    const wheel = (cx: number, cy: number, r: number, teeth: number, light: number, dark: number) => {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      const turn = Math.atan2(dy, dx) / (Math.PI * 2) + 1;
      if (d > r + 3 || (d > r && (turn * teeth) % 1 > 0.5)) return undefined;
      const spoke = (turn * 6) % 1;
      if (d < r - 5 && d > r * 0.3 && Math.min(spoke, 1 - spoke) * d > 1.1) return undefined;
      if (d < 1.8) return 0x12142a;
      return dx + dy < -r * 0.2 ? light : dx + dy > r * 0.7 ? blend(dark, 0x12142a, 0.35) : dark;
    };
    const c = wheel(NOOK.x - 22, 64, 13, 14, 0xffe6a8, 0xc9973f) ?? wheel(NOOK.x + 21, 58, 9, 10, 0xe6ecff, 0x7f8fd0) ?? wheel(NOOK.x + 24, 92, 12, 13, 0xffe6a8, 0xb8862f) ?? wheel(NOOK.x - 25, 97, 9, 10, 0xe6ecff, 0x6f7fc0) ?? wheel(NOOK.x, 80, 27, 28, 0x5d6cb4, 0x424f92);
    if (c !== undefined) return c;
    const star = noise(x, y + 77);
    if (star < 0.03) return star < 0.01 ? 0xffffff : 0x8fa8f0;
    return blend(0x070a1e, 0x26357e, Math.max(0, Math.sin(x / 11 - y / 9) * 0.5 + noise(x, y) * 0.1));
  },
  // A dreamt sky: a crescent moon and paper stars on threads, over a sea of rosy cloud.
  sleeper: (x, y) => {
    const dx = x + 0.5 - NOOK.x;
    const cloud = y - (90 + Math.sin(x / 5) * 3 + Math.sin(x / 11 + 2) * 4);
    if (cloud > 0) return cloud < 1.5 ? 0xffe3ea : blend(0xd98fb0, 0x5a3f74, Math.min(1, Math.floor(cloud / 4) / 5));
    if (Math.hypot(dx + 20, y - 62) < 9) return Math.hypot(dx + 16, y - 60) < 8 ? 0x24485a : 0xfff3d6;
    for (const [sx, sy] of [[9, 53], [18, 66], [26, 57], [-6, 52], [-30, 78], [29, 80]]) {
      const d = Math.abs(dx - sx) + Math.abs(y + 0.5 - sy);
      if (d < 3.2) return d < 1.6 ? 0xffffff : 0xffd98a;
      if (Math.abs(dx - sx) < 0.6 && y < sy) return 0x5f8c96; // its thread
    }
    return blend(0x16303e, 0x8a5a86, Math.floor(Math.max(0, (y - 45) / 50 + noise(x, y) * 0.06) * 8) / 8);
  },
  // An altar of candles, tier on tier, with wax run down the front of it.
  candleMonk: (x, y) => {
    const dx = x + 0.5 - NOOK.x;
    for (const [top, wide, shift] of [[98, 33, 0], [84, 26, 4], [70, 17, 0]]) {
      if (Math.abs(dx) < wide && y >= top && y < top + 14) {
        const run = 2 + noise(Math.floor(x / 2), top) * 7;
        return y < top + run ? (y === top ? 0xfff6e0 : 0xdcc79c) : y > top + 12 ? 0x2c1916 : 0x6e4a34;
      }
      const at = (((dx + shift + 100) % 8) + 8) % 8;
      const i = Math.floor((dx + shift + 100) / 8);
      const tall = 4 + Math.floor(noise(i, top + 3) * 5);
      if (Math.abs(dx) < wide - 2 && y < top && y >= top - tall - 4) {
        if (y >= top - tall) return at >= 2 && at < 5 ? (at < 3 ? 0xfff6e0 : 0xd9c7a0) : undefined;
        const up = top - tall - y; // the flame, 1 to 4
        if (at >= 3 && at < 4 && up <= 4) return up > 3 ? 0xff8a3a : up > 1 ? 0xfff3a0 : 0xffb347;
        if (up === 2 && at >= 2 && at < 5) return 0xffb347;
      }
    }
    return undefined;
  },
  // Her window: spears of ice above and below, and snow over far mountains.
  frostQueen: (x, y) => {
    const dx = x + 0.5 - NOOK.x;
    const spear = (from: number, seed: number) => {
      const i = Math.floor((x + from) / 7);
      const mid = Math.abs((((x + from) % 7) + 7) % 7 - 3);
      return [(10 + noise(i, seed) * 20) * (1 - mid / 4), (((x + from) % 7) + 7) % 7] as const;
    };
    const [down, a] = spear(0, 11);
    if (y - 46 - Math.abs(dx) * 0.12 < down) return a < 3 ? 0xe8fbff : a < 5 ? 0xa9ecf7 : 0x5fb8e6;
    const [up, b] = spear(3, 12);
    if (112 - y < up * 0.8) return b < 3 ? 0xffffff : b < 5 ? 0xa9ecf7 : 0x4f9fd8;
    if (noise(x, y + 13) < 0.03) return 0xffffff;
    const peak = 84 + Math.abs((((dx + 60) % 30) + 30) % 30 - 15) * 1.1 - (Math.abs(dx) < 15 ? 8 : 0);
    if (y > peak) return y < peak + 4 ? 0xdff2fb : 0x3a5f94;
    return blend(0x16305c, 0x7fc4e8, Math.floor(Math.max(0, (y - 48) / 48 + noise(x, y) * 0.07) * 8) / 8);
  },
  // The heart of a volcano: lava falling down black rock into a lake of it.
  magmaWyrm: (x, y) => {
    const dx = x + 0.5 - NOOK.x;
    const heat = (v: number) => (v > 0.75 ? 0xfff0b0 : v > 0.5 ? 0xffb03a : v > 0.25 ? 0xff7a2a : 0xc43a1c);
    const wave = 94 + Math.sin(x / 5) * 1.6;
    if (y > wave) return y < wave + 1.5 ? 0xfff0b0 : noise(Math.floor(x / 5), Math.floor(y / 2)) < 0.22 ? 0x5a1c14 : heat(0.85 - (y - wave) / 22 + noise(Math.floor(x / 3), y) * 0.25);
    for (const [at, wide] of [[-19, 5], [4, 3], [22, 4]]) {
      const d = Math.abs(dx - at - Math.sin(y / 8 + at) * 1.5);
      if (d < wide) return heat(0.95 - d / wide * 0.6 + noise(x, Math.floor(y / 3)) * 0.2);
      if (d < wide + 1.5) return 0x7a2416;
    }
    const rock = noise(Math.floor((x + Math.floor(y / 6) * 3) / 7), Math.floor(y / 6));
    return blend(0x1c0f12, 0x4a2a2a, rock * 0.8 + (y % 6 === 0 ? 0.2 : 0));
  },
  // His gates, thrown open on a sea of fire, with black spires far off across it.
  satan: (x, y) => {
    const dx = x + 0.5 - NOOK.x;
    const d = Math.abs(dx);
    // Each gate leaf leans back against its side of the arch: iron bars with spear tips.
    if (d > 20) {
      const bar = Math.floor(d - 20) % 5;
      const top = 58 + (33 - d) * 0.5;
      if (bar < 2 && y > top) return bar ? 0x120a10 : 0x4a3a44;
      if (bar < 1 && y > top - 4) return 0x8a7480;
      if (y > top + 8 && y % 17 < 2) return 0x3a2c36;
    }
    const wave = 92 + Math.sin(x / 4) * 1.5 + Math.sin(x / 9 + 1) * 2;
    if (y > wave) return y < wave + 1.4 ? 0xfff0b0 : blend(0xff8a2a, 0x8a1420, Math.min(1, Math.floor((y - wave) / 3 + noise(Math.floor(x / 3), y) * 2) / 6));
    for (const [at, high, wide] of [[-13, 66, 5], [2, 58, 6], [13, 72, 4]]) if (Math.abs(dx - at) < ((y - high) / 34) * wide + 0.6 && y > high) return y % 9 === 4 && Math.abs(dx - at) < 1 ? 0xffb03a : 0x1c0709;
    if (noise(x, y + 21) < 0.015) return 0xffc25a; // sparks
    return blend(0x3a0a10, 0xf0602a, Math.floor(Math.max(0, (y - 46) / 52 + Math.sin(x / 7 + y / 5) * 0.07 + noise(x, y) * 0.08) * 8) / 8);
  },
};

/** Paints the hall once for each boss and returns its texture key. */
export function makeBossHall(scene: Phaser.Scene, boss: HallKey) {
  const key = `hall-${boss}`;
  if (scene.textures.exists(key)) return key;
  const h = HALLS[boss];
  const step = (v: number, x: number, y: number) => Math.min(1, Math.floor(v * 8 + noise(x, y) * 0.6) / 8);
  const pool = (x: number, y: number, cx: number, cy: number, reach: number) => Math.max(0, 1 - Math.hypot(x - cx, y - cy) / reach) ** 1.4;
  const lit = (c: number, x: number, y: number) => {
    const torch = Math.max(...HALL_TORCHES.map((t) => pool(x, y, t.x / TITLE_PX, TORCH_Y - 6, 72)));
    const v = step(torch * 0.85 + pool(x, (y - 135) * 1.6 + 135, 92, 135, 105) * 0.7, x, y);
    return blend(blend(h.dark, c, 0.34 + v * 0.66), h.light, v * 0.16);
  };

  const floor = (x: number, y: number) => {
    // A round dais under the boss, with a lit rim and a ring carved in its top.
    const onDais = (cy: number, k = 1) => ((x + 0.5 - DAIS.x) / (DAIS.rx * k)) ** 2 + ((y + 0.5 - cy) / (DAIS.ry * k)) ** 2;
    const top = onDais(DAIS.y);
    if (top < 1) {
      if (top > 0.9) return lit(blend(h.cap, 0xffffff, 0.15), x, y);
      const ring = onDais(DAIS.y, 0.8);
      if (ring < 1 && ring > 0.8) return lit(h.trim, x, y);
      return lit(blend(h.cap, h.tiles[0], 0.45 + noise(x, y) * 0.1), x, y);
    }
    if (onDais(DAIS.y + 4) < 1) return lit(Math.floor(x / 9) % 2 ? h.brick : h.brickDark, x, y);
    const d = y - FLOOR;
    if (d < 2) return lit(h.mortar, x, y);
    const line = (v: number) => Math.floor(Math.sqrt(v) * 1.15);
    const row = line(d);
    const wide = 1 + d / 60;
    const across = (x - W / 2) / wide / 22 + (row % 2) * 0.5 + 50;
    const seam = row !== line(d - 1) || (across % 1) * 22 * wide < 1;
    let c = seam ? h.grout : h.tiles[Math.floor(noise(Math.floor(across), row) * h.tiles.length)];
    if (!seam && row !== line(d - 2)) c = blend(c, h.cap, 0.22); // each slab's far edge catches the light
    const under = onDais(DAIS.y + 7) < 1.08;
    // The floor falls away into the dark behind the buttons.
    return blend(lit(under ? blend(c, h.dark, 0.5) : c, x, y), 0x14101f, Math.min(1, Math.max(0, step((y - 158) / 30, x, y))));
  };

  paint(scene, key, W, H, (x, y) => {
    if (y >= FLOOR || ((x + 0.5 - DAIS.x) / DAIS.rx) ** 2 + ((y + 0.5 - DAIS.y) / DAIS.ry) ** 2 < 1) return floor(x, y);
    // Pillars: a fluted shaft between a carved head and foot.
    for (const px of PILLARS) {
      const d = Math.abs(x + 0.5 - px);
      const foot = y > FLOOR - 7;
      const head = y > 44 && y < 52;
      const half = foot || head ? 10 : 7;
      if (d >= half) continue;
      if (d >= half - 1) return 0x0b0813;
      if (y === FLOOR - 6 || y === 45) return lit(blend(h.cap, 0xffffff, 0.25), x, y);
      if (y === 51 || y === FLOOR - 1) return lit(h.mortar, x, y);
      if (head && y === 48) return lit(h.trim, x, y);
      const side = (x + 0.5 - px) / half; // round: light on the left, dark on the right
      const c = blend(h.cap, h.mortar, Math.max(0, side * 0.5 + 0.2));
      return lit(!foot && !head && Math.floor(d) % 3 === 1 ? blend(c, h.mortar, 0.4) : c, x, y);
    }
    const out = gap(x + 0.5, y + 0.5, NOOK.r);
    if (out < 0) {
      const c = NOOKS[boss](x, y, h);
      const back = blend(h.deep, h.light, step(pool(x, y, NOOK.x, 92, 50) * 0.3, x, y));
      return out > -2 ? blend(c ?? back, 0x0b0813, 0.6) : c === undefined ? back : boss === 'wraith' || boss === 'wizard' || boss === 'forgeGolem' || boss === 'mirrorWitch' || boss === 'timekeeper' || boss === 'sleeper' || boss === 'satan' || boss === 'magmaWyrm' || boss === 'frostQueen' ? c : blend(lit(c, x, y), c, 0.35);
    }
    if (out < 5) {
      if (out < 1 || out >= 4) return 0x0b0813;
      const along = y < NOOK.y ? (Math.atan2(NOOK.y - y, Math.abs(x + 0.5 - NOOK.x)) * NOOK.r) / 9 : (y - NOOK.y) / 9;
      return lit(along % 1 < 0.12 ? h.mortar : out > 3 ? blend(h.cap, 0xffffff, 0.2) : h.cap, x, y);
    }
    // A banner on the side wall, with a diamond and a swallowtail.
    const bx = Math.abs(x + 0.5 - 43);
    if (bx < 15 && y < 98 - (15 - bx) * 0.6) {
      const hem = y > 96 - (15 - bx) * 0.6;
      if (bx > 14) return 0x0b0813;
      if (bx > 12 || hem) return lit(h.trim, x, y);
      const gem = bx + Math.abs(y + 0.5 - 76);
      if (gem < 8 && gem > 5.5) return lit(h.trim, x, y);
      if (gem < 3) return lit(h.light, x, y);
      return lit(blend(h.banner, h.dark, Math.floor(x / 4) % 2 ? 0.22 : 0), x, y); // folds
    }
    const course = Math.floor(y / 8);
    const brickX = x + (course % 2) * 8;
    const brick = noise(Math.floor(brickX / 16), course + 300) < 0.35 ? h.brickDark : h.brick;
    const c = y % 8 === 7 || brickX % 16 === 15 ? h.mortar : y % 8 === 0 ? blend(brick, h.cap, 0.35) : noise(x, y + 900) < 0.05 ? h.brickDark : brick;
    const shadow = bx < 18 && y < 101 - (15 - Math.min(15, bx)) * 0.6; // thrown by the banner
    return lit(shadow || y > FLOOR - 3 ? blend(c, h.dark, 0.45) : c, x, y);
  });
  return key;
}
