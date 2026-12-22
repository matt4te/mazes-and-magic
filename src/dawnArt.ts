// The world outside the dungeon: the dawn you win, and the same view once its sun goes dark. Used by VictoryScene and UnlockScene.
import Phaser from 'phaser';
import { LIGHT, lightScale, makeLightTexture } from './dungeon';
import { SPRITE_SIZE } from './sprites';
import { crackPixel, jag, noise, paint, starfield, TITLE_PX } from './titleArt';
import { blend, PIXEL_FONT, READ_FONT } from './ui';
import { heroLook } from './unlock';

const DAWN = 'victory-dawn';
export const DARK_DAWN = 'victory-dark';
export const CRACK = 'victory-crack';
const ART_W = 180;
const ART_H = 320;
export const SUN = { x: 90, y: 78, r: 17 }; // in art pixels
/** Where it hangs once it's dark: clear of the hills. */
export const DARK_SUN_Y = 50;
const GROUND = 108;
export const DOOR = { x: 26, top: 84, r: 9 };
export const HERO_X = 360;
export const HERO_Y = 404;

/** The view, the sun's glow, the hero and the heading. Whoever calls it animates them. */
export function setDawn(scene: Phaser.Scene, heroX: number, news = 'The Evil Wizard is defeated') {
  makeLightTexture(scene);
  paintDawn(scene, false);
  scene.add.image(0, 0, DAWN).setOrigin(0).setScale(TITLE_PX);
  const glow = scene.add.image(SUN.x * TITLE_PX, SUN.y * TITLE_PX, LIGHT).setScale(lightScale(330)).setTint(0xffc46b).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
  const glowing = scene.tweens.add({ targets: glow, alpha: 0.55, scale: glow.scale * 1.06, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const shadow = scene.add.ellipse(heroX, HERO_Y + 50, 92, 20, 0x000000, 0.35).setDepth(2);
  const hero = scene.add.image(heroX, HERO_Y, heroLook()).setScale(112 / SPRITE_SIZE).setDepth(2);
  const title = scene.add.text(360, 96, 'Victory!', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '104px', color: '#ffe9a8', fontStyle: 'bold' }).setOrigin(0.5).setStroke('#3a1436', 14).setDepth(3);
  const line = scene.add.text(360, 178, news, { fontFamily: READ_FONT, fontSize: '34px', color: '#fff4d6', fontStyle: 'bold' }).setOrigin(0.5).setStroke('#3a1436', 8).setDepth(3);
  return { glow, glowing, shadow, hero, title, line };
}

export function confetti(scene: Phaser.Scene) {
  const colors = [0xffd166, 0xff8a9a, 0x7bdff2, 0xc77dff, 0x7ff0bf];
  return Array.from({ length: 26 }, (_, i) => {
    const bit = scene.add.rectangle(0, -20, 8, 12, colors[i % colors.length]).setDepth(4);
    const fall = () => {
      bit.setPosition(Phaser.Math.Between(0, 720), -20).setAlpha(1);
      scene.tweens.add({ targets: bit, y: Phaser.Math.Between(380, 500), x: bit.x + Phaser.Math.Between(-70, 70), angle: 360, alpha: { from: 1, to: 0.2 }, delay: Phaser.Math.Between(0, 2600), duration: Phaser.Math.Between(2600, 4400), onComplete: fall });
    };
    fall();
    return bit;
  });
}

export const hopForJoy = (scene: Phaser.Scene, hero: Phaser.GameObjects.Image) =>
  scene.tweens.add({ targets: hero, y: HERO_Y - 34, duration: 260, yoyo: true, repeat: -1, repeatDelay: 420, ease: 'Quad.easeOut' });

// Sunrise over the hills, with the dungeon's mouth on the left. The lower half falls dark, behind the shard count.
export function paintDawn(scene: Phaser.Scene, dark: boolean) {
  const name = dark ? DARK_DAWN : DAWN;
  if (scene.textures.exists(name)) return;
  const ridge = (x: number, seed: number, wide: number) => {
    const at = (i: number) => noise(i, seed);
    const i = Math.floor(x / wide);
    const t = x / wide - i;
    return at(i) + (at(i + 1) - at(i)) * t * t * (3 - 2 * t);
  };
  const night = (c: number) => (dark ? blend(c, 0x0a0c22, 0.78) : c);
  paint(scene, name, ART_W, ART_H, (x, y) => {
    const step = (v: number) => Math.min(1, Math.max(0, Math.floor(v * 9 + noise(x, y) * 0.7) / 9));
    const toSun = Math.hypot(x + 0.5 - SUN.x, y + 0.5 - (dark ? DARK_SUN_Y : SUN.y));
    // The dungeon's mouth: a stone arch in a rocky mound.
    const dx = Math.abs(x + 0.5 - DOOR.x);
    if (y < GROUND) {
      const arch = (y < DOOR.top + DOOR.r ? Math.hypot(dx, y + 0.5 - DOOR.top - DOOR.r) : dx) - DOOR.r;
      if (arch < 0) return night(blend(0x0b0813, 0x3a1f5a, step((y - DOOR.top) / 40)));
      if (arch < 4) return night(arch < 1 || arch > 3.3 ? 0x1d1428 : (Math.floor(y / 4) + Math.floor(x / 5)) % 3 ? 0x8a78a8 : 0x6f5f8c);
      const mound = DOOR.top - 12 + (dx / 30) ** 2 * 22 + ridge(x, 7, 6) * 4;
      if (y > mound) return night(noise(x, y + 50) < 0.12 ? 0x4a3560 : y < mound + 2 ? 0x8a6a7c : 0x3a284c);
    }
    if (y >= GROUND) {
      // Grass catching the light, then the dark.
      const d = y - GROUND;
      const tuft = noise(x, y + 11) < 0.1;
      const grass = blend(tuft ? 0x8fae52 : d < 2 ? 0xd8c868 : 0x4f7a44, 0x1c2438, step(d / 26));
      return night(blend(grass, 0x14101f, step((d - 8) / 26)));
    }
    if (y > 96 - ridge(x, 3, 22) * 16) return night(blend(0x5a4a6e, 0xd07a5c, step(0.7 - toSun / 110))); // near hills
    if (y > 84 - ridge(x, 4, 30) * 26) return night(blend(0x8a5f86, 0xffa86a, step(0.9 - toSun / 100))); // far hills
    if (dark) {
      // A black sun with a thin, ragged crown of light.
      if (toSun < SUN.r) return 0x05040c;
      const crown = SUN.r + 2 + 4 * noise(Math.floor((Math.atan2(y - DARK_SUN_Y, x - SUN.x) + 4) * 7), 5);
      if (toSun < SUN.r + 1.5) return 0xe6ecff;
      return blend(starfield(x, y), 0x8fa4ff, toSun < crown ? 0.6 : step(0.45 - (toSun - SUN.r) / 60));
    }
    if (toSun < SUN.r) return toSun < SUN.r - 3 ? 0xfff6cf : 0xffe08a;
    const angle = Math.atan2(y - SUN.y, x - SUN.x);
    const ray = Math.sin(angle * 14) > 0.35 ? 0.1 : 0;
    const sky = blend(blend(0x3a2a6e, 0xc8588a, step(y / 60)), 0xffb765, step(1 - toSun / 85 + ray));
    const cloud = ridge(x + y * 2, 20 + Math.floor(y / 7), 16) > 0.78 && y % 7 < 3 && y > 34;
    return cloud ? blend(sky, 0xffe9d0, 0.45) : sky;
  });
}

const CRACK_TOP = GROUND - 1;

/** The crack that runs from the dungeon's door down the screen. `reach` is how far along it has come and `open` how wide, both 0 to 1. `fire` fills it with that instead of stars. */
export function paintCrack(scene: Phaser.Scene, reach: number, open: number, fire = false) {
  const end = CRACK_TOP + (ART_H - CRACK_TOP) * reach;
  // Each branch: where it leaves the main crack, how it leans, and its share of the width.
  const branches = [{ from: 150, lean: 0.9, wide: 0.3 }, { from: 196, lean: -0.55, wide: 0.35 }, { from: 240, lean: 0.8, wide: 0.4 }];
  const main = (y: number) => DOOR.x + (y - CRACK_TOP) * 0.36 + jag(y, 61, 13) * 7 * Math.min(1, (y - CRACK_TOP) / 20);
  const rows = Array.from({ length: ART_H - CRACK_TOP }, (_, down) => {
    const y = CRACK_TOP + down;
    const tip = reach >= 1 ? 1 : Math.min(1, Math.max(0, end - y) / 30); // it narrows to a point while it's still running
    const half = (3 + down * 0.13) * open * tip + jag(y, 62, 5) * 1.2 * tip;
    const row = [{ x: main(y), half }];
    branches.forEach(({ from, lean, wide }, i) => {
      const d = y - from;
      if (d >= 0 && d <= 75) row.push({ x: main(from) + d * lean + jag(d, 70 + i, 9) * 4 * Math.min(1, d / 9), half: half * wide * (1 - d / 75) });
    });
    return row;
  });
  const flame = (x: number, y: number) => blend(0xffb03a, 0xb01c14, Math.floor(noise(x >> 1, y >> 2) * 5) / 5);
  paint(scene, CRACK, ART_W, ART_H, (x, y) => {
    if (y < CRACK_TOP) {
      // Starlight in the doorway itself.
      const dx = Math.abs(x + 0.5 - DOOR.x);
      const arch = (y < DOOR.top + DOOR.r ? Math.hypot(dx, y + 0.5 - DOOR.top - DOOR.r) : dx) - DOOR.r;
      return arch < 0 && dx < DOOR.r * Math.min(1, open * 3) ? (fire ? flame(x, y) : starfield(x, y)) : undefined;
    }
    if (y > end) return undefined;
    const out = Math.min(...rows[y - CRACK_TOP].map((c) => Math.abs(x + 0.5 - c.x) - c.half));
    if (fire && out < 0) return out < -1 ? flame(x, y) : 0xfff0b0;
    return crackPixel(out, x, y);
  });
}
