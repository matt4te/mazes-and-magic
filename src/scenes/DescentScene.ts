import Phaser from 'phaser';
import { LIGHT, lightScale, makeLightTexture, Theme, themeOf } from '../dungeon';
import { irisIn, irisOut } from '../juice';
import { playMusic } from '../music';
import { Run } from '../run';
import { play } from '../sound';
import { makeSpriteTextures, savedHero, SPRITE_SIZE } from '../sprites';
import { noise, paint, TITLE_PX } from '../titleArt';
import { blend, READ_FONT } from '../ui';

// Between floors: the hero goes down a spiral stair (or a ladder) while the stone changes to the next floor's.
// The run is saved before this starts, so nothing here matters to it, and a tap skips it.

export type Descent = { run: Run; by?: 'ladder' | 'boss'; note?: string }; // note: a line to read on the way down

// All in art pixels. Flight 0 starts at START on the left; even flights cross in front of the pillar, odd ones behind it.
const W = 180;
const START = 140;
const FLIGHT = 72; // how far down each flight goes
const STEPS = 8;
const RISE = FLIGHT / STEPS;
const TREAD = 15; // width of a step
const LEFT = 30; // where the steps begin, with a landing outside them
const THICK = 13;
const PILLAR = 13; // half its width
const EDGE = 12; // the shaft's side walls
const BRICK = { w: 14, h: 8 };
const INK = 0x0b0813;

const BACK = 'descent-back';
const FRONT = 'descent-front';
const HERO_PX = 96;
const LOOK_Y = 600; // where on the screen the hero stays

const FLIGHTS = 2;
const BOSS_FLIGHTS = 4; // a boss ends its zone, so the way down is longer
const FLIGHT_MS = 640;
const OPEN_MS = 180;
const CLOSE_MS = 260;
const SKIP_MS = 120;

const DEPTH_BEHIND = 1;
const DEPTH_FRONT = 2;
const DEPTH_HERO = 3;
const DEPTH_TEXT = 5;
const DEPTH_IRIS = 10;

/** The top of the stairs at x, on flight k. */
function stairY(x: number, k: number) {
  const along = k % 2 ? W - 1 - x : x;
  return START + k * FLIGHT + Phaser.Math.Clamp(Math.floor((along - LEFT) / TREAD) + 1, 0, STEPS) * RISE;
}

export class DescentScene extends Phaser.Scene {
  private run!: Run;
  private by?: 'ladder' | 'boss';
  private note = '';
  private leaving = false;

  constructor() {
    super('DescentScene');
  }

  init({ run, by, note }: Descent) {
    this.run = run;
    this.by = by;
    this.note = note ?? '';
    this.leaving = false;
  }

  create() {
    makeSpriteTextures(this);
    makeLightTexture(this);
    playMusic('maze', this.run.level);
    const flights = this.by === 'boss' ? BOSS_FLIGHTS : FLIGHTS;
    const from = themeOf(this.run.level - 1);
    const to = themeOf(this.run.level);
    const torches = this.drawShaft(flights, from, to);
    this.cameras.main.setBackgroundColor(to.dark);

    this.add.image(0, 0, BACK).setOrigin(0).setScale(TITLE_PX);
    this.add.image(0, 0, FRONT).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_FRONT);
    for (const t of torches) {
      this.add.image(t.x * TITLE_PX, t.y * TITLE_PX, 'torch').setScale(TITLE_PX);
      const glow = this.add.image(t.x * TITLE_PX, (t.y - 4) * TITLE_PX, LIGHT).setScale(lightScale(190)).setTint(0xffa040).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_FRONT);
      this.tweens.add({ targets: glow, alpha: 0.42, duration: 170 + Math.random() * 120, yoyo: true, repeat: -1 });
    }
    // The dark below.
    const pit = this.add.graphics().setScrollFactor(0).setDepth(DEPTH_TEXT - 1);
    pit.fillGradientStyle(INK, INK, INK, INK, 0, 0, 0.92, 0.92).fillRect(0, 860, 720, 420);

    const hero = this.add.image(0, 0, savedHero()).setScale(HERO_PX / SPRITE_SIZE);
    const steps = flights * STEPS;
    const walk = { at: 0 };
    let heard = 0;
    const place = () => {
      const step = Math.floor(walk.at);
      const part = walk.at - step;
      if (this.by === 'ladder') {
        hero.setPosition((W / 2) * TITLE_PX, (START + walk.at * RISE) * TITLE_PX - HERO_PX / 2).setAngle(step % 2 ? 4 : -4).setDepth(DEPTH_HERO);
      } else {
        const k = Math.min(flights - 1, Math.floor(walk.at / STEPS));
        const across = LEFT + (walk.at - k * STEPS) * TREAD;
        // Down a step at a time: over the edge first, then the drop.
        const drop = step + Phaser.Math.Clamp((part - 0.35) / 0.65, 0, 1) ** 2;
        const back = k % 2 === 1;
        hero
          .setPosition((back ? W - across : across) * TITLE_PX, (START + drop * RISE) * TITLE_PX - HERO_PX / 2 - Math.sin(part * Math.PI) * 6)
          .setFlipX(back)
          .setDepth(back ? DEPTH_BEHIND : DEPTH_HERO);
      }
      this.cameras.main.scrollY = (START + walk.at * RISE) * TITLE_PX - LOOK_Y;
      if (step > heard) {
        heard = step;
        play('step', step / steps);
      }
    };
    place();
    this.tweens.add({ targets: walk, at: steps, duration: flights * FLIGHT_MS, delay: OPEN_MS / 2, ease: 'Linear', onUpdate: place });
    // Closes on where the last step ends: every walk has an even number of flights, so back on the left.
    this.time.delayedCall(OPEN_MS / 2 + flights * FLIGHT_MS - CLOSE_MS, () => this.leave(this.by === 'ladder' ? hero.x : LEFT * TITLE_PX, CLOSE_MS));

    this.showDepth(flights * FLIGHT_MS);
    if (this.note) this.label(1130, this.note, 34, '#ffd166');
    irisIn(this, hero.x, LOOK_Y - HERO_PX / 2, OPEN_MS, DEPTH_IRIS).setScrollFactor(0);

    const opened = performance.now();
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.downTime >= opened) this.leave(hero.x, SKIP_MS); // not the end of a swipe that began in the maze
    });
    this.input.keyboard?.on('keydown', () => this.leave(hero.x, SKIP_MS));
  }

  private label(y: number, msg: string, size: number, color: string) {
    return this.add
      .text(360, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, fontStyle: 'bold', align: 'center', wordWrap: { width: 660 } })
      .setOrigin(0.5)
      .setStroke('#14101f', 10)
      .setScrollFactor(0)
      .setDepth(DEPTH_TEXT);
  }

  // The old floor's number leaves upwards as the new one comes up from below, the way they'd pass you on the way down.
  private showDepth(ms: number) {
    const y = 190;
    const old = this.label(y, `Floor ${this.run.level - 1}`, 64, '#a99cc8');
    const next = this.label(y + 90, `Floor ${this.run.level}`, 64, '#ffd166').setAlpha(0);
    const at = { delay: ms * 0.22, duration: 320, ease: 'Cubic.easeInOut' };
    this.tweens.add({ targets: old, y: y - 90, alpha: 0, ...at });
    this.tweens.add({ targets: next, y, alpha: 1, ...at });
    const arrow = this.add.graphics().setScrollFactor(0).setDepth(DEPTH_TEXT);
    for (const [grow, color] of [[7, 0x14101f], [0, 0xffd166]]) arrow.fillStyle(color).fillTriangle(360 - 34 - grow * 1.7, 262 - grow, 360 + 34 + grow * 1.7, 262 - grow, 360, 296 + grow * 1.2);
    this.tweens.add({ targets: arrow, y: 14, duration: 240, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private leave(x: number, ms: number) {
    if (this.leaving) return;
    this.leaving = true;
    irisOut(this, x, LOOK_Y - HERO_PX / 2, ms, DEPTH_IRIS, () => this.scene.start('MazeScene', this.run)).setScrollFactor(0);
  }

  // Paints the shaft and its stairs, and says where the torches hang.
  private drawShaft(flights: number, from: Theme, to: Theme) {
    const h = START + flights * FLIGHT + 190;
    const ladder = this.by === 'ladder';
    const torches: { x: number; y: number }[] = [];
    // The tall gaps between flights open on the left and right in turn.
    for (let k = -2; k <= flights + 3; k++) torches.push({ x: k % 2 ? 27 : W - 27, y: START + k * FLIGHT - 10 });
    // The next floor's stone takes over one block at a time.
    const themeAt = (y: number, block: number, row: number) => (noise(block + 40, row + 90) < Phaser.Math.Clamp((y - START - 10) / (flights * FLIGHT * 0.8), 0, 1) ? to : from);
    const lit = (c: number, dark: number, x: number, y: number, least = 0.35) => {
      const near = Math.max(...torches.map((t) => Math.max(0, 1 - Math.hypot(x - t.x, y - t.y + 4) / 85))) ** 1.4;
      const v = Math.min(1, Math.floor(near * 8 + noise(x, y) * 0.6) / 8);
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
      return [k - 1, k, k + 1].filter((f) => Math.abs(f % 2) === odd);
    };

    paint(this, BACK, W, h, (x, y) => {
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
      // The round wall behind: bricks that narrow towards the sides, where it turns away.
      const bend = (x + 0.5 - W / 2) / (W / 2 - EDGE);
      const round = (Math.asin(Phaser.Math.Clamp(bend, -1, 1)) / Math.PI) * W + W + (row % 2 ? BRICK.w / 2 : 0);
      const col = Math.floor(round / BRICK.w);
      const t = themeAt(y, col, row);
      const seam = y % BRICK.h === 0 || round % BRICK.w < 1.2;
      return lit(blend(seam ? t.mortar : noise(col, row) < 0.4 ? t.brickDark : t.brick, t.dark, 0.3 + bend * bend * 0.35), t.dark, x, y);
    });
    paint(this, FRONT, W, h, (x, y) => {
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
}
