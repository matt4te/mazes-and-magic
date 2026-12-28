// Paints your room in the village: a fire, a table and a bed. Four screen pixels to one art pixel, like the story's pictures. No game rules in here.
import Phaser from 'phaser';
import { noise, paint } from './titleArt';
import { blend } from './ui';

export const ROOM = 'home-room';
export const TABLE = 'home-table'; // in front of whoever sits at it
export const BLANKET = 'home-blanket'; // over whoever lies in the bed
export const BOOK = 'home-book';
export const SOUP = 'home-soup';

// All in art pixels.
const W = 180;
const H = 206;
const FLOOR = 150;
export const FIRE_SPOT = { x: 32, y: 155 }; // the middle of the logs
export const TABLE_SPOT = { x: 78, y: 152, base: 178 }; // the middle of its top
export const BED_SPOT = { x: 137, y: 151 }; // where a head and shoulders lie
export const BLANKET_SPOT = { x: 156, y: 166 }; // the middle of its lower edge

type Rect = [x: number, y: number, w: number, h: number, color: number];
const WOOD = 0x8a5a38;
const DARK_WOOD = 0x5f3b2a;
const STONE = 0x8a7f96;

const spines = [0xb8443f, 0x4a6fb0, 0xd0a040, 0x5a8a54, 0x7a56a8, 0xc87840];
const books = (left: number, shelf: number, n: number): Rect[] => Array.from({ length: n }, (_, i) => {
  const tall = 9 + Math.floor(noise(i, shelf) * 5);
  return [left + i * 4, shelf - tall, 3, tall, spines[Math.floor(noise(i + 7, shelf) * spines.length)]];
});

// The last one that covers a pixel paints it.
const THINGS: Rect[] = [
  // The hearth
  [14, 0, 36, 100, STONE], [10, 103, 44, 56, STONE], [7, 98, 50, 5, WOOD], [7, 102, 50, 1, DARK_WOOD],
  [18, 114, 28, 44, 0x120a10], [20, 112, 24, 2, 0x120a10], [6, 158, 52, 4, 0x6e6480],
  [12, 91, 4, 7, 0xf4ead8], [13, 89, 1, 2, 0xffc65a], [43, 90, 8, 8, 0xa8553f], [42, 89, 10, 2, 0xc87860],
  [21, 154, 22, 3, 0x4a2c20], [24, 151, 17, 3, 0x6b4028],
  // The window, and the long night outside
  [72, 64, 34, 34, DARK_WOOD], [74, 66, 30, 30, 0x101638], [74, 90, 30, 6, 0xa9bbea], [88, 66, 2, 30, DARK_WOOD], [74, 80, 30, 2, DARK_WOOD], [70, 98, 38, 3, WOOD],
  // Shelves
  [120, 74, 52, 3, WOOD], [120, 98, 52, 3, WOOD], ...books(122, 74, 8), ...books(134, 98, 9), [160, 68, 8, 6, 0x7bdff2], [122, 91, 8, 7, 0x9a90aa],
  // The bed
  [174, 138, 4, 38, DARK_WOOD], [114, 128, 5, 48, DARK_WOOD], [113, 126, 7, 3, WOOD], [119, 156, 55, 8, 0xe8dfd0], [118, 164, 57, 6, WOOD], [119, 170, 55, 4, 0x1d1428],
  [119, 149, 15, 8, 0xf4f0ff], [119, 155, 15, 2, 0xc2bcd6],
];

function roomPixel(x: number, y: number) {
  for (let i = THINGS.length - 1; i >= 0; i--) {
    const [left, top, w, h, color] = THINGS[i];
    if (x < left || y < top || x >= left + w || y >= top + h) continue;
    if (color === STONE) {
      const row = y >> 3;
      const seam = y % 8 === 0 || (x + (row % 2) * 6) % 12 === 0;
      return seam ? 0x4a4058 : noise(Math.floor((x + (row % 2) * 6) / 12), row) < 0.4 ? 0x766c84 : STONE;
    }
    if (color === 0x101638 && noise(x, y + 40) < 0.03) return 0xdfe6ff; // stars
    if (color === WOOD && y === top) return 0xb07a4c;
    return color;
  }
  if (y >= FLOOR) {
    const rug = ((x - 90) / 50) ** 2 + ((y - 184) / 10) ** 2;
    if (rug < 1) return rug > 0.8 ? 0xe0b060 : rug > 0.62 ? 0x8f2f3f : (x + y) % 8 === 0 ? 0xc85a58 : 0xa83f48;
    const down = y - FLOOR;
    if (down === 0) return DARK_WOOD;
    const board = Math.floor(down / 7);
    return down % 7 === 0 || (x + board * 37) % 58 === 0 ? 0x4a2e24 : noise(x >> 3, board) < 0.3 ? 0x74492f : 0x7f5236;
  }
  if (y >= FLOOR - 5) return y === FLOOR - 5 ? 0x9a6a44 : DARK_WOOD; // the skirting
  if (y > 28 && y < 34) return y === 29 ? 0x9a6a44 : DARK_WOOD; // a beam
  return x % 15 === 0 ? 0x4a3040 : noise(x, y >> 3) < 0.07 ? 0x6a4a50 : 0x785560;
}

// The fire lights the room, in flat steps. Things in front are as far from it as where they stand.
function byTheFire(c: number, x: number, y: number) {
  const near = Math.max(0, 1 - Math.hypot(x - FIRE_SPOT.x, (y - 140) * 0.9) / 165);
  const v = Math.min(1, Math.floor(near * 8 + noise(x, y) * 0.6) / 8);
  return blend(blend(0x120c22, c, 0.42 + 0.58 * v), 0xffa040, v * 0.2);
}

const TABLE_W = 44;
const TABLE_H = 26;
const BLANKET_W = 38;
const BLANKET_H = 20;
const BOOK_ROWS = ['.pppp...pppp.', 'pllppp.pppllp', 'ppllpp.pllppp', 'pllppppppllpp', 'rrrrrrrrrrrrr'];
const SOUP_ROWS = ['.oooooooo.', 'bOOoOOoOOb', 'bbbbbbbbbb', '.bBBBBBBb.', '..bbbbbb..'];

export function paintRoom(scene: Phaser.Scene) {
  if (scene.textures.exists(ROOM)) return;
  paint(scene, ROOM, W, H, (x, y) => blend(byTheFire(roomPixel(x, y), x, y), 0x14101f, Math.min(1, Math.max(0, Math.floor(((y - 188) / 18) * 9 + noise(x, y) * 0.7) / 9))));
  paint(scene, TABLE, TABLE_W, TABLE_H, (x, y) => {
    const at = (c: number) => byTheFire(c, x + TABLE_SPOT.x - TABLE_W / 2, y + TABLE_SPOT.y);
    if (y < 2) return at(0xb07a4c);
    if (y < 5) return at(y === 4 ? DARK_WOOD : WOOD);
    if (x >= 3 && x < TABLE_W - 3 && y < 14) return at(y === 13 || x % 13 === 0 ? 0x3a2420 : DARK_WOOD); // its front hides their legs
    return (x >= 3 && x < 7) || (x >= TABLE_W - 7 && x < TABLE_W - 3) ? at(DARK_WOOD) : undefined;
  });
  paint(scene, BLANKET, BLANKET_W, BLANKET_H, (x, y) => {
    const top = 6 * (Math.abs(x - 14) / 24) ** 2 + (x < 2 ? 2 - x : 0); // it bulges over whoever's under it
    if (y < top) return undefined;
    const patch = (Math.floor(x / 6) + Math.floor(y / 6)) % 3;
    return byTheFire(x < 4 ? 0xf4ead8 : y < top + 1 ? 0x8fb0e8 : x % 6 === 0 || y % 6 === 0 ? 0x3a4f86 : [0x4f70b8, 0xa8505c, 0x5f86cc][patch], x + 137, y + 146);
  });
  const book: Record<string, number> = { p: 0xf4ead8, l: 0x9a8a78, r: 0x8f2f3f };
  paint(scene, BOOK, BOOK_ROWS[0].length, BOOK_ROWS.length, (x, y) => book[BOOK_ROWS[y][x]]);
  const soup: Record<string, number> = { o: 0xc87840, O: 0xe0a050, b: 0x6b4028, B: 0x9a6a44 };
  paint(scene, SOUP, SOUP_ROWS[0].length, SOUP_ROWS.length, (x, y) => soup[SOUP_ROWS[y][x]]);
}
