import Phaser from 'phaser';
import { LIGHT, lightScale, makeLightTexture } from '../dungeon';
import { clearStop, irisIn, irisOut } from '../juice';
import { cutMusic, playMusic } from '../music';
import type { Run } from '../run';
import { play } from '../sound';
import { makeSpriteTextures, SPRITE_SIZE } from '../sprites';
import { CHIMNEYS, DOORSTEP, LANTERN, LIT_WINDOWS, NEAR_DOOR, paintDoorstep, paintLantern, paintVale, PICTURE_H, VALE_DAY, VALE_DOOR, VALE_NIGHT, VALE_SUN } from '../storyArt';
import { TITLE_PX } from '../titleArt';
import { frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';
import { healed, heroLook, unlocked } from '../unlock';

// The story, before every new run: four pictures, a tap to go on, and Skip. The words are in docs/LORE.md.
// The run is saved before this starts (chooseStart()), so nothing here matters to it.

const LAST_WORDS = {
  first: 'So you take a lantern, and the last four spells anyone remembers. Find the wizard. Bring back the morning.',
  again: 'The sun went dark, and the wizard has the dawn again. Now you know what he wants it for. Take it anyway.',
  healed: 'So it began, and you know how it ends. But the lantern is still lit, and they always ask you to tell it once more.',
};
const lastWords = () => LAST_WORDS[healed() ? 'healed' : unlocked() ? 'again' : 'first'];

const HERO_PX = 128;
const THEFT_MS = 4200; // how long the wizard takes to reach the door
const TURN_MS = 160; // each half of the dip between two pictures
const SKIP_MS = 240;
const WIND_MS = 3600;

const DEPTH_ART = 1;
const DEPTH_LIGHT = 2;
const DEPTH_WHO = 3;
const DEPTH_WORDS = 4; // over the light, so a lantern can't wash them out
const DEPTH_COVER = 5; // darkens the picture and the words between pages
const DEPTH_UI = 6;
const DEPTH_IRIS = 10;

export class OpeningScene extends Phaser.Scene {
  private run!: Run;
  private page = 0;
  private turning = false;
  private leaving = false;
  private parts: Phaser.GameObjects.GameObject[] = []; // of this picture
  private walkIn: (() => void) | null = null; // the hero's exit, on the last picture
  private cover!: Phaser.GameObjects.Rectangle;
  private words!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private dots: Phaser.GameObjects.Rectangle[] = [];

  constructor() {
    super('OpeningScene');
  }

  init({ run }: { run: Run }) {
    this.run = run;
    this.page = 0;
    this.turning = this.leaving = false;
    this.parts = [];
    this.walkIn = null;
  }

  create() {
    makeSpriteTextures(this);
    makeLightTexture(this);
    clearStop(this);
    // All painted now, while nothing is moving.
    paintVale(this, false);
    paintVale(this, true);
    paintDoorstep(this);
    paintLantern(this);
    this.cameras.main.setBackgroundColor(0x14101f);
    playMusic('title');

    frame(this, 360, 1010, 688, 336, GOLD, PANEL).setDepth(DEPTH_WORDS);
    this.words = this.add.text(360, 1010, '', { fontFamily: READ_FONT, fontSize: '36px', color: '#f4ecff', align: 'center', lineSpacing: 10, wordWrap: { width: 620 } }).setOrigin(0.5).setDepth(DEPTH_WORDS);
    this.cover = this.add.rectangle(360, 640, 720, 1280, 0x14101f).setDepth(DEPTH_COVER).setAlpha(0);
    this.hint = this.add.text(360, 1238, '', { fontFamily: READ_FONT, fontSize: '28px', color: '#cbbbe8' }).setOrigin(0.5).setDepth(DEPTH_UI);
    this.dots = [0, 1, 2, 3].map((i) => this.add.rectangle(360 + (i - 1.5) * 32, 1200, 12, 12).setDepth(DEPTH_UI));

    const skip = frame(this, 626, 60, 156, 80, VIOLET, STONE).press().setDepth(DEPTH_UI);
    this.add.text(626, 60, 'Skip', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '40px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5).setDepth(DEPTH_UI);
    skip.on('pointerup', () => {
      play('tap');
      this.leave(SKIP_MS);
    });

    this.show();
    irisIn(this, 360, 420, 420, DEPTH_IRIS);
    const opened = performance.now();
    this.input.on('pointerup', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (p.downTime >= opened && !over.length) this.next(); // not the end of the tap that led here
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => (e.key === 'Escape' ? this.leave(SKIP_MS) : this.next()));
  }

  private next() {
    if (this.turning || this.leaving) return;
    if (this.page === 3) return this.walkIn?.();
    this.turning = true;
    play('tap');
    this.tweens.add({
      targets: this.cover,
      alpha: 1,
      duration: TURN_MS,
      onComplete: () => {
        this.page++;
        // Whatever the last picture was still doing stops here.
        this.tweens.killAll();
        this.time.removeAllEvents();
        for (const p of this.parts) p.destroy();
        this.parts = [];
        this.show();
        this.tweens.add({ targets: this.cover, alpha: 0, duration: TURN_MS, onComplete: () => (this.turning = false) });
      },
    });
  }

  private show() {
    [this.sunrise, this.theft, this.longNight, this.doorstep][this.page].call(this);
    this.hint.setText(this.page === 3 ? 'Tap to go in' : 'Tap to go on');
    this.dots.forEach((d, i) => d.setFillStyle(i === this.page ? 0xffd166 : 0x4a3f6a));
  }

  private keep<T extends Phaser.GameObjects.GameObject>(o: T) {
    this.parts.push(o);
    return o;
  }

  private view(key: string) {
    return this.keep(this.add.image(0, 0, key).setOrigin(0).setScale(TITLE_PX));
  }

  private light(x: number, y: number, radius: number, tint: number, alpha: number) {
    return this.keep(this.add.image(x, y, LIGHT).setScale(lightScale(radius)).setTint(tint).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_LIGHT));
  }

  // ---- The four pictures ----

  private sunrise() {
    this.words.setText('Once, the sun rose over these hills every morning.');
    this.view(VALE_DAY);
    const glow = this.light(VALE_SUN.x * TITLE_PX, VALE_SUN.y * TITLE_PX, 300, 0xffc46b, 0.3);
    this.tweens.add({ targets: glow, alpha: 0.5, scale: glow.scale * 1.08, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.smoke();
  }

  private smoke() {
    CHIMNEYS.forEach((c, i) => {
      for (let k = 0; k < 3; k++) {
        const puff = this.keep(this.add.rectangle(0, 0, 12, 12, 0xfff2e4).setDepth(DEPTH_ART).setAlpha(0));
        const from = { x: c.x * TITLE_PX, y: c.y * TITLE_PX };
        this.tweens.add({ targets: puff, x: { from: from.x, to: from.x + 34 }, y: { from: from.y, to: from.y - 84 }, scale: { from: 0.7, to: 2 }, alpha: { from: 0.6, to: 0 }, delay: i * 370 + k * 900, duration: 2700, repeat: -1 });
      }
    });
  }

  // He crosses the valley with the light trailing behind him, and it gets dark as he goes.
  private theft() {
    this.words.setText('Then the Evil Wizard stole the dawn. He carried it down into the old dungeon and locked it away, twenty-four floors deep. Nobody thought to ask why.');
    this.view(VALE_DAY);
    const night = this.view(VALE_NIGHT).setAlpha(0);
    const sun = { x: VALE_SUN.x * TITLE_PX, y: VALE_SUN.y * TITLE_PX };
    const glow = this.light(sun.x, sun.y, 300, 0xffc46b, 0.5);
    const door = { x: VALE_DOOR.x * TITLE_PX, y: VALE_DOOR.base * TITLE_PX };
    const him = this.keep(this.add.image(790, 640, 'evilWizard').setScale(TITLE_PX).setDepth(DEPTH_WHO));
    const ribbon = this.keep(this.add.graphics().setDepth(DEPTH_LIGHT));
    cutMusic();
    play('eclipse');

    const pull = { tail: 0 }; // how much of the ribbon has left the sun
    const draw = () => {
      ribbon.clear();
      const hand = { x: him.x - 13 * him.scale, y: him.y - 4 * him.scale };
      for (let i = 0; i <= 110; i++) {
        const t = i / 110; // 0 at the sun, 1 in his hand
        if (t < pull.tail) continue;
        const sway = Math.sin(t * 9 - this.time.now / 260) * 34 * Math.sin(t * Math.PI);
        const x = sun.x + (hand.x - sun.x) * t;
        const y = sun.y + (hand.y - sun.y) * t ** 1.7 + sway;
        const size = TITLE_PX * (t < 0.12 ? 5 : t > 0.9 ? 2 : 3);
        const snap = (v: number) => Math.round((v - size / 2) / TITLE_PX) * TITLE_PX;
        ribbon.fillStyle(i % 9 < 3 ? 0xfff6cf : i % 9 < 6 ? 0xffd977 : 0xffb547, 0.95).fillRect(snap(x), snap(y), size, size);
      }
    };
    this.tweens.add({ targets: him, x: door.x + 30, duration: THEFT_MS, ease: 'Sine.easeInOut', onUpdate: draw });
    this.tweens.add({ targets: him, y: door.y - 60, delay: THEFT_MS * 0.55, duration: THEFT_MS * 0.45, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: him, angle: { from: -2, to: 2 }, duration: 260, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: night, alpha: 1, delay: 500, duration: THEFT_MS - 300, ease: 'Sine.easeIn' });
    this.tweens.add({ targets: glow, alpha: 0, delay: 500, duration: THEFT_MS - 900 });
    this.tweens.add({ targets: pull, tail: 1, delay: THEFT_MS * 0.6, duration: THEFT_MS * 0.4 + 700, ease: 'Sine.easeIn' });
    this.time.delayedCall(THEFT_MS, () => {
      play('wizard');
      this.tweens.add({ targets: him, x: door.x, y: door.y - 50, scale: TITLE_PX * 0.55, alpha: 0, duration: 800, ease: 'Sine.easeIn', onUpdate: draw, onComplete: () => ribbon.clear() });
    });
  }

  private longNight() {
    this.words.setText('It has been night ever since. The wells have frozen, and things with teeth come creeping out of the dungeon. Everyone who went in to stop them is still in there.');
    this.view(VALE_NIGHT);
    for (const w of LIT_WINDOWS) this.flicker(this.light(w.x * TITLE_PX, w.y * TITLE_PX, 110, 0xffa040, 0.32));
    for (let i = 0; i < 26; i++) {
      const flake = this.keep(this.add.rectangle(0, 0, 4, 4, 0xdfe6ff, 0.8).setDepth(DEPTH_WHO));
      const x = Phaser.Math.Between(0, 720);
      this.tweens.add({ targets: flake, x: { from: x, to: x - 110 }, y: { from: -10, to: PICTURE_H - 40 }, delay: i * 230, duration: Phaser.Math.Between(5200, 8000), repeat: -1 });
      flake.setPosition(x, -10);
    }
    const { x, top, base } = VALE_DOOR;
    this.eyes([[x - 7, top + 20, 0xffe14d], [x + 5, top + 29, 0xff5a4a], [x - 4, base - 12, 0x9cff7a]]);
    this.wind();
  }

  private doorstep() {
    this.words.setText(lastWords());
    this.view(DOORSTEP);
    const { x, y, base } = NEAR_DOOR;
    this.eyes([[x + 14, y - 6, 0xffe14d], [x - 12, y + 12, 0xff5a4a]]);
    this.wind();
    const feet = (base + 20) * TITLE_PX;
    const hero = this.keep(this.add.image(216, feet - HERO_PX / 2, heroLook()).setScale(HERO_PX / SPRITE_SIZE).setDepth(DEPTH_WHO));
    const shadow = this.keep(this.add.ellipse(216, feet, 104, 20, 0x000000, 0.4).setDepth(DEPTH_ART));
    const lamp = this.keep(this.add.image(0, 0, LANTERN).setScale(TITLE_PX).setDepth(DEPTH_WHO));
    const glow = this.light(0, 0, 330, 0xffa040, 0.6);
    this.flicker(glow);
    const hold = () => {
      const s = hero.scale / (HERO_PX / SPRITE_SIZE);
      lamp.setPosition(hero.x - 50 * s, hero.y + 26 * s).setScale(TITLE_PX * s).setAlpha(hero.alpha);
      glow.setPosition(lamp.x, lamp.y);
      shadow.setPosition(hero.x, hero.y + (HERO_PX / 2) * s).setScale(s);
    };
    hold();
    this.walkIn = () => {
      this.walkIn = null;
      play('step', 0);
      this.time.addEvent({ delay: 230, repeat: 3, callback: () => play('step', 0.3) });
      this.tweens.add({ targets: hero, x: x * TITLE_PX, y: base * TITLE_PX - 40, scale: hero.scale * 0.7, duration: 1000, ease: 'Sine.easeInOut', onUpdate: hold });
      this.time.delayedCall(700, () => this.leave(480));
    };
  }

  // ---- What they share ----

  private flicker(glow: Phaser.GameObjects.Image) {
    this.tweens.add({ targets: glow, alpha: glow.alpha * 1.3, duration: 170 + Math.random() * 120, yoyo: true, repeat: -1 });
  }

  // Pairs of eyes in the dark, in art pixels. They open one after another, and blink.
  private eyes(spots: [number, number, number][]) {
    spots.forEach(([x, y, color], i) => {
      const pair = [-3, 3].map((dx) => this.keep(this.add.rectangle((x + dx) * TITLE_PX, y * TITLE_PX, 8, 8, color).setDepth(DEPTH_LIGHT).setScale(1, 0)));
      this.tweens.add({ targets: pair, scaleY: 1, delay: 700 + i * 650, duration: 160 });
      this.tweens.add({ targets: pair, scaleY: 0, delay: 2600 + i * 900, duration: 80, yoyo: true, repeat: -1, repeatDelay: 2300 + i * 500 });
    });
  }

  private wind() {
    play('wind');
    this.time.addEvent({ delay: WIND_MS, loop: true, callback: () => play('wind') });
  }

  private leave(ms: number) {
    if (this.leaving) return;
    this.leaving = true;
    const [x, y] = this.page === 3 ? [NEAR_DOOR.x * TITLE_PX, NEAR_DOOR.base * TITLE_PX - 60] : [360, 420];
    irisOut(this, x, y, ms, DEPTH_IRIS, () => this.scene.start('MazeScene', this.run));
  }
}
