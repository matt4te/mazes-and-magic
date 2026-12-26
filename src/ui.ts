// The look every menu shares: carved stone frames and the pixel font.
import Phaser from 'phaser';
import boldUrl from '@fontsource/pixelify-sans/files/pixelify-sans-latin-700-normal.woff2?url';
import regularUrl from '@fontsource/pixelify-sans/files/pixelify-sans-latin-400-normal.woff2?url';
import { Spell } from './spells';

/** Headings, buttons and names. Give it `letterSpacing: 1`, or "fl" and "fi" merge into one odd shape. Its 2, 5 and 8 look alike when small, so numbers that matter use READ_FONT. */
export const PIXEL_FONT = '"Pixelify Sans", sans-serif';
/** Numbers, and anything longer than a few words. */
export const READ_FONT = 'sans-serif';
/** The pixel font, unless there's a number in it. */
export const headingFont = (msg: string) => (/\d/.test(msg) ? { fontFamily: READ_FONT, letterSpacing: 0 } : { fontFamily: PIXEL_FONT, letterSpacing: 1 });

/** Call before the game starts: Phaser draws text once, so a font that arrives late never shows. Gives up after a while. */
export async function loadFonts() {
  const faces = [
    new FontFace('Pixelify Sans', `url(${regularUrl})`, { weight: '400' }),
    new FontFace('Pixelify Sans', `url(${boldUrl})`, { weight: '700' }),
  ];
  const all = Promise.all(faces.map(async (f) => document.fonts.add(await f.load())));
  await Promise.race([all.catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
}

/** The sprite for a spell's icon. */
export const iconKey = (spell: Spell | 'staff') => `icon-${spell}`;

export const STONE = 0x2a2140; // a button
export const STONE_DOWN = 0x45366b; // a button under a finger
export const PANEL = 0x1d1630; // a box with writing in it
export const GOLD = 0xd9a94a;
export const VIOLET = 0x9a78dc;
export const DULL = 0x6a5c8c;

const PX = 4; // screen pixels to one art pixel
const INK = 0x0b0813;

const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

export function blend(from: number, to: number, by: number) {
  const part = (shift: number) => Math.round(((from >> shift) & 255) + (((to >> shift) & 255) - ((from >> shift) & 255)) * by) << shift;
  return part(16) | part(8) | part(0);
}

type Look = { trim: number; fill: number; heavy?: boolean };

function frameTexture(scene: Phaser.Scene, w: number, h: number, { trim, fill, heavy }: Look) {
  const key = `frame-${w}x${h}-${trim}-${fill}-${heavy ? 1 : 0}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  const box = (color: number, x: number, y: number, bw: number, bh: number) => {
    ctx.fillStyle = css(color);
    ctx.fillRect(x, y, bw, bh);
  };
  const light = blend(trim, 0xffffff, 0.35);
  const shade = blend(trim, INK, 0.45);
  box(INK, 1, 0, w - 2, h);
  box(INK, 0, 1, w, h - 2);
  // A raised rim, lit from above.
  box(trim, 1, 1, w - 2, h - 2);
  box(light, 1, 1, w - 2, 1);
  box(shade, 1, h - 2, w - 2, 1);
  box(shade, w - 2, 2, 1, h - 3);
  if (heavy) box(light, 2, 2, w - 4, h - 4);
  // The face is sunk into it: dark under the top edge, with a lit lower lip.
  const e = heavy ? 3 : 2;
  box(fill, e, e, w - e * 2, h - e * 2);
  box(blend(fill, INK, 0.55), e, e, w - e * 2, 1);
  box(blend(fill, INK, 0.3), e, e + 1, 1, h - e * 2 - 1);
  box(blend(fill, 0xffffff, 0.1), e, h - e - 1, w - e * 2, 1);
  // Faint chips in the stone.
  for (let i = 0; i < (w * h) / 90; i++) {
    const n = Math.imul(i + 1, 2654435761) >>> 0;
    box(blend(fill, i % 2 ? 0xffffff : INK, i % 2 ? 0.05 : 0.22), e + 2 + (n % Math.max(1, w - e * 2 - 5)), e + 2 + ((n >>> 12) % Math.max(1, h - e * 2 - 4)), 1 + (i % 2), 1);
  }
  // A stud in each corner.
  for (const x of [1, w - 4]) {
    for (const y of [1, h - 4]) {
      box(INK, x, y, 3, 3);
      box(trim, x, y, 2, 2);
      box(light, x, y, 1, 1);
    }
  }
  tex.refresh();
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

/** A carved stone box. `look()` changes its colours; `press()` makes it light up under a finger. */
export class Frame extends Phaser.GameObjects.Image {
  private style: Look;
  private artW: number;
  private artH: number;

  constructor(scene: Phaser.Scene, x: number, y: number, w: number, h: number, trim: number, fill: number) {
    const artW = Math.round(w / PX);
    const artH = Math.round(h / PX);
    const style = { trim, fill };
    super(scene, x, y, frameTexture(scene, artW, artH, style));
    this.artW = artW;
    this.artH = artH;
    this.style = style;
    this.setDisplaySize(w, h);
    scene.add.existing(this);
  }

  look(style: Partial<Look>) {
    Object.assign(this.style, style);
    this.setTexture(frameTexture(this.scene, this.artW, this.artH, this.style));
    return this;
  }

  press() {
    const rest = this.style.fill;
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', () => this.look({ fill: STONE_DOWN }));
    this.on('pointerout', () => this.look({ fill: rest }));
    this.on('pointerup', () => this.look({ fill: rest }));
    return this;
  }
}

export const frame = (scene: Phaser.Scene, x: number, y: number, w: number, h: number, trim: number, fill: number) => new Frame(scene, x, y, w, h, trim, fill);

/** The box the story's words go in, low on the screen, with a hint under it. Returns the pieces, for whoever tells the story. */
export function storyBox(scene: Phaser.Scene, depth: number) {
  const box = frame(scene, 360, 1010, 688, 336, GOLD, PANEL).setDepth(depth);
  const words = scene.add.text(360, 1010, '', { fontFamily: READ_FONT, fontSize: '36px', color: '#f4ecff', align: 'center', lineSpacing: 10, wordWrap: { width: 620 } }).setOrigin(0.5).setDepth(depth);
  const hint = scene.add.text(360, 1238, '', { fontFamily: READ_FONT, fontSize: '28px', color: '#cbbbe8' }).setOrigin(0.5).setStroke('#0b0813', 8).setDepth(depth + 2);
  return { box, words, hint };
}

/** Skip, in the top right corner. Returns what it's made of, for a scene that goes on after it. */
export function skipButton(scene: Phaser.Scene, depth: number, onTap: (p: Phaser.Input.Pointer) => void) {
  const skip = frame(scene, 626, 60, 156, 80, VIOLET, STONE).press().setDepth(depth).setScrollFactor(0);
  const label = scene.add.text(626, 60, 'Skip', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '40px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5).setDepth(depth).setScrollFactor(0);
  skip.on('pointerup', onTap);
  return [skip, label];
}
