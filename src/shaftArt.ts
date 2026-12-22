// Paints the stair shaft between floors: DescentScene goes down it, and ClimbScene comes all the way back up.
import Phaser from 'phaser';
import { Theme } from './dungeon';
import { noise, paint } from './titleArt';
import { blend } from './ui';

// All in art pixels. Flight 0 starts at START on the left; even flights cross in front of the pillar, odd ones behind it.
export const SHAFT_W = 180;
const W = SHAFT_W;
export const START = 140;
export const FLIGHT = 72; // how far down each flight goes
export const STEPS = 8;
export const RISE = FLIGHT / STEPS;
const TREAD = 15; // width of a step
export const LEFT = 30; // where the steps begin, with a landing outside them
const THICK = 13;
const PILLAR = 13; // half its width
const EDGE = 12; // the shaft's side walls
const BRICK = { w: 14, h: 8 };
export const INK = 0x0b0813;

export const SHAFT_BACK = 'descent-back';
export const SHAFT_FRONT = 'descent-front';

type Spot = { x: number; y: number };
type ThemeAt = (y: number, block: number, row: number) => Theme;
type Shaft = {
  flights: number;
  ladder?: boolean;
  themeAt: ThemeAt; // whose stone each block is
  door?: boolean; // the stairs start here: nothing above the top landing but a way out
  niches?: Spot[]; // alcoves in the wall, given by the middle of their floor. The torches hang higher to make room
};

const NICHE = { half: 19, tall: 46 };
const WAY_OUT = { x: 29, half: 13, tall: 40 }; // standing on the top landing

/** The next floor's stone takes over one block at a time on the way down. */
export const themesBetween = (from: Theme, to: Theme, flights: number): ThemeAt => (y, block, row) =>
  noise(block + 40, row + 90) < Phaser.Math.Clamp((y - START - 10) / (flights * FLIGHT * 0.8), 0, 1) ? to : from;

/** The tall gap beside the stairs, where flights k - 1 and k meet on the other side: its torch hangs there. */
const gapSpot = (k: number): Spot => ({ x: k % 2 ? 27 : W - 27, y: START + k * FLIGHT - 10 });
/** The floor of a niche in that gap. */
export const nicheSpot = (k: number): Spot => ({ x: k % 2 ? 33 : W - 33, y: START + k * FLIGHT + 56 });

/** Where feet are, `at` steps down. It goes over the edge of each step first, then drops. */
export function stepSpot(at: number, flights: number) {
  const k = Math.min(flights - 1, Math.floor(at / STEPS));
  const across = LEFT + (at - k * STEPS) * TREAD;
  const step = Math.floor(at);
  const back = k % 2 === 1; // behind the pillar, heading left on the way down
  return { x: back ? W - across : across, y: START + (step + Phaser.Math.Clamp((at - step - 0.35) / 0.65, 0, 1) ** 2) * RISE, back };
}

// The top of the stairs at x, on flight k.
function stairY(x: number, k: number) {
  const along = k % 2 ? W - 1 - x : x;
  return START + k * FLIGHT + Phaser.Math.Clamp(Math.floor((along - LEFT) / TREAD) + 1, 0, STEPS) * RISE;
}

/** Paints the shaft and its stairs, and says where the torches hang. */
export function drawShaft(scene: Phaser.Scene, { flights, ladder = false, themeAt, door = false, niches = [] }: Shaft) {
  const h = START + flights * FLIGHT + 190;
  const torches: Spot[] = [];
  // The tall gaps between flights open on the left and right in turn.
  for (let k = -2; k <= flights + 3; k++) torches.push({ x: gapSpot(k).x, y: gapSpot(k).y - (niches.length ? 6 : 0) });
  const lit = (c: number, dark: number, x: number, y: number, least = 0.35) => {
    let best = 0;
    for (const t of torches) if (Math.abs(y - t.y + 4) < 85) best = Math.max(best, 1 - Math.hypot(x - t.x, y - t.y + 4) / 85);
    const v = Math.min(1, Math.floor(best ** 1.4 * 8 + noise(x, y) * 0.6) / 8);
    return blend(blend(dark, c, least + v * (1 - least)), 0xffa040, v * 0.18);
  };
  // One pixel of the stairs of flight k, or nothing.
  const stair = (x: number, y: number, k: number, shade: number) => {
    const top = stairY(x, k);
    if (x < EDGE || x >= W - EDGE || y < top || y >= top + THICK) return undefined;
    const along = k % 2 ? W - 1 - x : x;
    const i = Math.floor((along - LEFT) / TREAD);
    const t = themeAt(y, i, k);
    const d = y - top;
    const riser = (along - LEFT) % TREAD === 0 && along >= LEFT && along < LEFT + STEPS * TREAD;
    const c = d === 0 ? t.capLight : d < 4 ? t.cap : d === 4 || d === THICK - 1 ? INK : riser ? t.mortar : t.brick;
    return lit(blend(c, t.dark, shade), t.dark, x, y, 0.72);
  };
  const flightsAt = (y: number, odd: number) => {
    const k = Math.floor((y - START) / FLIGHT);
    return [k - 1, k, k + 1].filter((f) => Math.abs(f % 2) === odd && (!door || f >= 0));
  };
  // An arched alcove, black inside, with a sill to stand on.
  const niche = (x: number, y: number) => {
    const n = niches.find((s) => y >= s.y - NICHE.tall - 3 && y < s.y + 4 && Math.abs(x + 0.5 - s.x) < NICHE.half + 3);
    if (!n) return undefined;
    const t = themeAt(y, 60, Math.floor(n.y / 8));
    const dx = Math.abs(x + 0.5 - n.x);
    if (y >= n.y) return lit(y === n.y ? t.capLight : t.cap, t.dark, x, y, 0.6);
    const springs = n.y - NICHE.tall + NICHE.half;
    const out = (y < springs ? Math.hypot(dx, y + 0.5 - springs) : dx) - NICHE.half;
    if (out < 0) return blend(INK, t.dark, Math.min(1, Math.max(0, (y - n.y + 14) / 14)) * 0.8);
    return out < 2.5 ? lit(t.capDark, t.dark, x, y) : undefined;
  };

  paint(scene, SHAFT_BACK, W, h, (x, y) => {
    if (!ladder) {
      for (const k of flightsAt(y, 1)) {
        const c = stair(x, y, k, 0.35);
        if (c !== undefined) return c;
      }
    } else {
      const off = Math.abs(x + 0.5 - W / 2);
      if (off > 12 && off < 16) return off > 15 || off < 13 ? 0x4a2d16 : 0xc98f4a;
      const rung = (y - START + RISE * 40) % RISE;
      if (off <= 12 && rung < 3) return rung === 2 ? 0x4a2d16 : 0x9a6432;
    }
    const row = Math.floor(y / BRICK.h);
    if (x < EDGE || x >= W - EDGE) {
      const t = themeAt(y, x < EDGE ? 70 : 71, row);
      const rim = x === EDGE - 1 || x === W - EDGE;
      return rim ? INK : lit(y % (BRICK.h * 2) === 0 ? t.capDark : t.cap, t.dark, x, y);
    }
    if (door && y < START && y >= START - WAY_OUT.tall - 4) {
      const dx = Math.abs(x + 0.5 - WAY_OUT.x);
      const springs = START - WAY_OUT.tall + WAY_OUT.half;
      const out = (y < springs ? Math.hypot(dx, y + 0.5 - springs) : dx) - WAY_OUT.half;
      const t = themeAt(y, 61, 0);
      if (out < 0) return blend(0xdfe6ff, 0x7f8fd0, Math.floor((START - y) / 8 + noise(x, y) * 0.6) / 5); // the grey before the sun
      if (out < 4) return out < 1 ? INK : (Math.floor(y / 5) + Math.floor(x / 6)) % 4 ? t.capLight : t.cap;
    }
    const alcove = niche(x, y);
    if (alcove !== undefined) return alcove;
    // The round wall behind: bricks that narrow towards the sides, where it turns away.
    const bend = (x + 0.5 - W / 2) / (W / 2 - EDGE);
    const round = (Math.asin(Phaser.Math.Clamp(bend, -1, 1)) / Math.PI) * W + W + (row % 2 ? BRICK.w / 2 : 0);
    const col = Math.floor(round / BRICK.w);
    const t = themeAt(y, col, row);
    const seam = y % BRICK.h === 0 || round % BRICK.w < 1.2;
    return lit(blend(seam ? t.mortar : noise(col, row) < 0.4 ? t.brickDark : t.brick, t.dark, 0.3 + bend * bend * 0.35), t.dark, x, y);
  });
  paint(scene, SHAFT_FRONT, W, h, (x, y) => {
    if (ladder) return undefined;
    for (const k of flightsAt(y, 0)) {
      const c = stair(x, y, k, 0);
      if (c !== undefined) return c;
    }
    const off = x + 0.5 - W / 2;
    if (Math.abs(off) > PILLAR) return undefined;
    if (Math.abs(off) > PILLAR - 1) return INK;
    const row = Math.floor(y / 18);
    const t = themeAt(y, 50, row);
    return lit(blend(y % 18 === 0 ? t.mortar : t.brick, off < -4 ? t.capLight : t.dark, off < -4 ? 0.25 : off > 5 ? 0.45 : 0), t.dark, x, y);
  });
  return torches;
}
