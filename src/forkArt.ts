// Paints the landing where the stairs split: a wall of the floor below's stone, with two dark arches, and from each a flight of steps
// sunk into the landing. They get darker and narrower towards the bottom of the screen, so they can only be going down.
import Phaser from 'phaser';
import { Theme } from './dungeon';
import { noise, paint } from './titleArt';
import { blend } from './ui';

// All in art pixels, as in src/shaftArt.ts.
const W = 180;
const H = 320;
const INK = 0x0b0813;
const BRICK = { w: 14, h: 8 };
export const ARCH = { left: 48, right: 132, foot: 188, half: 27, tall: 82 };
const RIM = 5;
const STEP = 8; // how high each step is
const STEPS = 4;
const LANDING = STEP * STEPS + 3;
export const TORCH = { x: W / 2, y: 108 };

/** Returns the texture's key. */
export function paintFork(scene: Phaser.Scene, t: Theme) {
  const key = 'fork';
  if (scene.textures.exists(key)) scene.textures.remove(key); // the last one was of another zone's stone
  const springs = ARCH.foot - ARCH.tall + ARCH.half;
  const lit = (c: number, x: number, y: number, least = 0.3) => {
    const near = Math.max(0, 1 - Math.hypot(x - TORCH.x, y - TORCH.y) / 125);
    const v = Math.min(1, Math.floor(near ** 1.3 * 8 + noise(x, y) * 0.6) / 8);
    return blend(blend(t.dark, c, least + v * (1 - least)), 0xffa040, v * 0.16);
  };
  paint(scene, key, W, H, (x, y) => {
    if (y < ARCH.foot) {
      for (const at of [ARCH.left, ARCH.right]) {
        const dx = Math.abs(x + 0.5 - at);
        const out = (y < springs ? Math.hypot(dx, y + 0.5 - springs) : dx) - ARCH.half;
        if (out >= RIM) continue;
        if (out >= 0) return out < 1 ? INK : lit((Math.floor(y / 7) + Math.floor(x / 7)) % 4 ? t.capLight : t.cap, x, y, 0.5);
        return blend(INK, t.dark, Phaser.Math.Clamp((y - springs) / 60, 0, 0.6));
      }
      const row = Math.floor(y / BRICK.h);
      const across = x + (row % 2 ? BRICK.w / 2 : 0);
      const seam = y % BRICK.h === 0 || across % BRICK.w < 1;
      return lit(seam ? t.mortar : noise(Math.floor(across / BRICK.w), row) < 0.4 ? t.brickDark : t.brick, x, y);
    }
    // The landing.
    const deep = y - ARCH.foot;
    const dx = Math.min(Math.abs(x + 0.5 - ARCH.left), Math.abs(x + 0.5 - ARCH.right));
    if (dx < ARCH.half && deep < STEP * STEPS) {
      const down = Math.floor(deep / STEP);
      if (dx > ARCH.half - 1 - down * 4) return INK;
      return blend(deep % STEP < 2 ? t.capLight : deep % STEP < 5 ? t.cap : t.brickDark, INK, 0.12 + down * 0.24);
    }
    if (deep < LANDING) return deep === 0 ? lit(t.capLight, x, y, 0.5) : lit((x + (deep > 16 ? 12 : 0)) % 24 === 0 || deep === 16 ? t.mortar : t.cap, x, y, 0.4);
    return blend(deep === LANDING ? INK : t.dark, INK, Math.min(0.7, deep / 60));
  });
  return key;
}
