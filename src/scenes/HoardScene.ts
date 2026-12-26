import Phaser from 'phaser';
import { DungeonArt, LIGHT, lightScale, themeOf } from '../dungeon';
import { HOARD_COLS, HOARD_MS, HOARD_ROWS, HOARD_STEP_MS, hoardGlide, HoardRoom, makeHoard, SACK_GOLD } from '../hoard';
import { clearStop, flyTo, hitStop, irisIn, irisOut, pop } from '../juice';
import { DELTA, Dir } from '../maze';
import { play } from '../sound';
import { SPRITE_SIZE } from '../sprites';
import { PIXEL_FONT, READ_FONT } from '../ui';
import { heroLook } from '../unlock';
import { coverWhenAway } from './CoverScene';
import { noteSeen } from '../seen';

// The goblin's hoard (src/hoard.ts makes the room). It runs on top of MazeScene, which is paused underneath and owns the gold:
// it's told of every coin as you take it, so a reload keeps them.

export type HoardVisit = {
  floor: number;
  x: number; // where you stand on the screen, for the portal
  y: number;
  onGold: (n: number) => void;
  onDone: (now: number) => void; // the time by this scene's clock, since the maze's stood still
};

const CELL = 72;
const LEFT = (720 - HOARD_COLS * CELL) / 2;
const TOP = 262;
const LOOK_MS = 1500; // to take in the room before the clock starts
const HURRY_MS = 3000; // the last seconds, when the clock turns red and ticks
const SWIPE = 30;
const DEPTH_ROOM = 10;
const DEPTH_IRIS = 20;
const SPARKS = [0xffd166, 0xfff3a0, 0xf2c53d];

export class HoardScene extends Phaser.Scene {
  private visit!: HoardVisit;
  private room!: HoardRoom;
  private hero!: Phaser.GameObjects.Image;
  private light!: Phaser.GameObjects.Image;
  private gold = new Map<string, Phaser.GameObjects.Image>();
  private bar!: Phaser.GameObjects.Rectangle;
  private title!: Phaser.GameObjects.Text;
  private count!: Phaser.GameObjects.Text;
  private purse!: Phaser.GameObjects.Image;
  private at = { x: 0, y: 0 };
  private path: { x: number; y: number }[] = []; // what's left of this glide
  private along = 0; // ms since the last cell
  private inARow = 0; // coins taken on this glide, each ringing higher
  private next: Dir | null = null; // a swipe made mid-glide, for when it ends
  private clock = 0; // below 0: the clock hasn't started
  private got = 0;
  private live = false;

  constructor() {
    super('HoardScene');
  }

  init(data: HoardVisit) {
    this.visit = data;
    this.live = false;
    this.got = this.along = this.inARow = 0;
    this.clock = -LOOK_MS;
    this.path = [];
    this.next = null;
    this.gold.clear();
  }

  create() {
    this.scene.bringToTop(); // a practice link adds MazeScene last
    clearStop(this);
    coverWhenAway(this);
    noteSeen('thing:hoard');
    this.add.rectangle(360, 640, 720, 1280, 0x07050d, 0.001).setInteractive(); // swallows taps
    const { x, y } = this.visit;
    play('portal');
    this.portal(x, y, 700);
    this.time.delayedCall(700, () => {
      const shut = irisOut(this, x, y, 380, DEPTH_IRIS, () => {
        this.build();
        shut.destroy();
        const c = this.centre(this.at);
        irisIn(this, c.x, c.y, 420, DEPTH_IRIS);
        this.live = true;
      });
    });
  }

  // Golden rings turning into each other, growing from nothing.
  private portal(x: number, y: number, ms: number) {
    const glow = this.add.image(x, y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd166).setScale(0).setDepth(DEPTH_ROOM);
    this.tweens.add({ targets: glow, scale: lightScale(190), duration: ms, ease: 'Back.easeOut' });
    for (let i = 0; i < 14; i++) {
      const spark = this.add.rectangle(x, y, 10, 10, SPARKS[i % SPARKS.length]).setDepth(DEPTH_ROOM);
      const turn = { a: (Math.PI * 2 * i) / 14, r: 0 };
      this.tweens.add({ targets: turn, a: turn.a + Math.PI * 2.5, r: 55 + (i % 2) * 28, duration: ms + 380, ease: 'Sine.easeOut', onUpdate: () => spark.setPosition(x + Math.cos(turn.a) * turn.r, y + Math.sin(turn.a) * turn.r) });
    }
  }

  private build() {
    this.children.removeAll(true);
    this.room = makeHoard();
    const { pillars, gold, start } = this.room;
    const theme = themeOf(this.visit.floor);
    this.add.rectangle(360, 640, 720, 1280, theme.dark).setInteractive();
    // An open hall: every cell leads to its neighbours, except pillars, which are walls through and through.
    const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < HOARD_COLS && y < HOARD_ROWS && !pillars.has(`${x},${y}`);
    const open = Array.from({ length: HOARD_ROWS }, (_, y) => Array.from({ length: HOARD_COLS }, (_, x) => new Set(inside(x, y) ? (Object.keys(DELTA) as Dir[]).filter((d) => inside(x + DELTA[d][0], y + DELTA[d][1])) : [])));
    new DungeonArt(this, LEFT, TOP, CELL, open, theme, Math.floor(Math.random() * 1e6), 'hoard');
    this.add.image(360, TOP + (HOARD_ROWS * CELL) / 2, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc24d).setAlpha(0.22).setScale(lightScale(560), lightScale(720));

    const scale = (CELL * 0.8) / SPRITE_SIZE;
    for (const [key, worth] of gold) {
      const [x, y] = key.split(',').map(Number);
      const c = this.centre({ x, y });
      const img = this.add.image(c.x, c.y, worth === SACK_GOLD ? 'goldSack' : 'coin').setScale(worth === SACK_GOLD ? scale : scale * 0.72);
      this.tweens.add({ targets: img, y: c.y - 5, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: (x + y) * 70 });
      this.gold.set(key, img);
    }

    this.at = { ...start };
    const c = this.centre(start);
    this.light = this.add.image(c.x, c.y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb347).setAlpha(0.45).setScale(lightScale(170));
    this.hero = this.add.image(c.x, c.y, heroLook()).setScale(scale).setDepth(1);

    this.add.text(360, 62, 'The goblin\'s hoard!', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '52px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0.5);
    this.title = this.add.text(360, 122, `Grab all you can in ${HOARD_MS / 1000} seconds`, { fontFamily: READ_FONT, fontSize: '32px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    this.purse = this.add.image(318, 178, 'coin').setScale(3);
    this.count = this.add.text(352, 178, '0', { fontFamily: READ_FONT, fontSize: '42px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0, 0.5);
    this.add.rectangle(360, 222, 568, 18, 0x000000, 0.5);
    this.bar = this.add.rectangle(80, 222, 560, 10, 0xffd166).setOrigin(0, 0.5);

    // A glide starts as soon as the finger has moved far enough, one for each swipe.
    let usedDown = -1;
    const swipe = (p: Phaser.Input.Pointer) => {
      const dx = p.x - p.downX;
      const dy = p.y - p.downY;
      if (p.downTime === usedDown || Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
      usedDown = p.downTime;
      this.next = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';
    };
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown) swipe(p);
    });
    this.input.on('pointerup', swipe); // a flick too quick to have been seen moving
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' };
      if (map[e.key]) this.next = map[e.key];
    });
  }

  private centre({ x, y }: { x: number; y: number }) {
    return { x: LEFT + (x + 0.5) * CELL, y: TOP + (y + 0.5) * CELL };
  }

  update(_: number, delta: number) {
    if (!this.live) return;
    const ms = Math.min(delta, 50); // a slow frame, or a call coming in, mustn't eat the clock
    const before = this.clock;
    this.clock += ms;
    if (this.clock < 0) {
      this.next = null;
      return;
    }
    if (before < 0) {
      this.title.setText('Go!').setColor('#ffd166');
      pop(this, this.title, 1.3);
    }
    const left = HOARD_MS - this.clock;
    this.bar.setScale(Math.max(0, left / HOARD_MS), 1);
    if (left < HURRY_MS && Math.ceil(left / 1000) !== Math.ceil((left + ms) / 1000) && left > 0) {
      this.bar.setFillStyle(0xff6b6b);
      this.title.setText(`The portal is closing! ${Math.ceil(left / 1000)}`).setColor('#ff8a80');
      play('tap');
    }
    this.glide(ms);
    if (!this.gold.size) this.finish(true);
    else if (left <= 0) this.finish(false);
  }

  private glide(ms: number) {
    if (!this.path.length) {
      if (!this.next) return;
      const d = this.next;
      this.next = null;
      this.path = hoardGlide(this.room.pillars, this.at, d);
      this.along = this.inARow = 0;
      if (d === 'E' || d === 'W') this.hero.setFlipX(d === 'W');
      play(this.path.length ? 'glide' : 'bump', this.path.length);
      if (!this.path.length) return;
    }
    this.along += ms;
    while (this.path.length && this.along >= HOARD_STEP_MS) {
      this.along -= HOARD_STEP_MS;
      this.at = this.path.shift()!;
      this.take();
    }
    const from = this.centre(this.at);
    const to = this.path.length ? this.centre(this.path[0]) : from;
    const part = this.along / HOARD_STEP_MS;
    this.hero.setPosition(from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part);
    this.light.setPosition(this.hero.x, this.hero.y);
    if (!this.path.length) play('bump');
  }

  private take() {
    const key = `${this.at.x},${this.at.y}`;
    const img = this.gold.get(key);
    if (!img) return;
    const worth = this.room.gold.get(key)!;
    this.gold.delete(key);
    this.got += worth;
    this.visit.onGold(worth);
    play('coin', this.inARow++);
    this.count.setText(`${this.got}`);
    this.tweens.killTweensOf(img);
    const { x, y } = img;
    img.destroy();
    for (let i = 0; i < worth; i++) flyTo(this, this.add.image(x, y, 'coin').setScale(2.4).setDepth(DEPTH_ROOM), this.purse.x, this.purse.y, i * 60, () => pop(this, this.purse, 1.3));
    if (worth === 1) return;
    const t = this.add.text(x, y - 30, `+${worth}`, { fontFamily: READ_FONT, fontSize: '34px', color: '#ffd166', fontStyle: 'bold', stroke: '#14101f', strokeThickness: 6 }).setOrigin(0.5).setDepth(DEPTH_ROOM);
    this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, duration: 800, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  // Out you go, with what you have. Long enough to read, and for a last swipe not to land in the maze.
  private finish(all: boolean) {
    this.live = false;
    this.title.setText(all ? 'Every last coin!' : 'Time\'s up!').setColor('#ffd166');
    play(all ? 'loot' : 'portal');
    hitStop(this, 60);
    const { x, y } = this.hero;
    this.portal(x, y, 700);
    const msg = this.add.text(360, 640, `+${this.got} gold`, { fontFamily: READ_FONT, fontSize: '84px', color: '#ffd166', fontStyle: 'bold', stroke: '#14101f', strokeThickness: 14 }).setOrigin(0.5).setDepth(DEPTH_ROOM + 1).setScale(0.6);
    this.tweens.add({ targets: msg, scale: 1, duration: 220, ease: 'Back.easeOut' });
    this.time.delayedCall(1300, () =>
      irisOut(this, x, y, 380, DEPTH_IRIS, () => {
        this.scene.resume('MazeScene');
        this.scene.stop();
        this.visit.onDone(this.time.now);
      }),
    );
  }
}
