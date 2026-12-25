import Phaser from 'phaser';
import { WRITINGS } from '../battle';
import { LIGHT, lightScale, makeLightTexture, themeOf } from '../dungeon';
import { irisIn, irisOut } from '../juice';
import { playMusic } from '../music';
import { floorScene } from '../relics';
import { Run } from '../run';
import { drawShaft, INK, LEFT, RISE, SHAFT_BACK, SHAFT_FRONT, SHAFT_W as W, START, STEPS, stepSpot, themesBetween } from '../shaftArt';
import { play } from '../sound';
import { makeSpriteTextures, SPRITE_SIZE } from '../sprites';
import { TITLE_PX } from '../titleArt';
import { READ_FONT } from '../ui';
import { heroLook } from '../unlock';

// Between floors: the hero goes down a spiral stair (or a ladder) while the stone changes to the next floor's.
// The run is saved before this starts, so nothing here matters to it, and a tap skips it. With something to read, it waits for that tap.

export type Descent = { run: Run; by?: 'ladder' | 'boss'; note?: string; wait?: boolean }; // note: a line to read on the way down. wait: it matters, so stay until a tap

const HERO_PX = 96;
const LOOK_Y = 600; // where on the screen the hero stays

const FLIGHTS = 2;
const BOSS_FLIGHTS = 4; // a boss ends its zone, so the way down is longer
const WRITING_FLIGHTS = 6; // long enough to read it
const FLIGHT_MS = 640;
const OPEN_MS = 180;
const CLOSE_MS = 260;
const SKIP_MS = 120;
const READ_MS = 500; // with something to read, taps count from here

const DEPTH_BEHIND = 1;
const DEPTH_FRONT = 2;
const DEPTH_HERO = 3;
const DEPTH_TEXT = 5;
const DEPTH_IRIS = 10;

export class DescentScene extends Phaser.Scene {
  private run!: Run;
  private by?: 'ladder' | 'boss';
  private note = '';
  private wait = false;
  private leaving = false;

  constructor() {
    super('DescentScene');
  }

  init({ run, by, note, wait }: Descent) {
    this.run = run;
    this.by = by;
    this.note = note ?? '';
    this.wait = !!wait;
    this.leaving = false;
  }

  create() {
    makeSpriteTextures(this);
    makeLightTexture(this);
    playMusic('maze', this.run.level);
    const writing = this.run.deep ? WRITINGS[this.run.level] : undefined;
    const flights = writing ? WRITING_FLIGHTS : this.by === 'boss' ? BOSS_FLIGHTS : FLIGHTS;
    const from = themeOf(this.run.level - 1);
    const to = themeOf(this.run.level);
    const torches = drawShaft(this, { flights, ladder: this.by === 'ladder', themeAt: themesBetween(from, to, flights) });
    this.cameras.main.setBackgroundColor(to.dark);

    this.add.image(0, 0, SHAFT_BACK).setOrigin(0).setScale(TITLE_PX);
    this.add.image(0, 0, SHAFT_FRONT).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_FRONT);
    for (const t of torches) {
      this.add.image(t.x * TITLE_PX, t.y * TITLE_PX, 'torch').setScale(TITLE_PX);
      const glow = this.add.image(t.x * TITLE_PX, (t.y - 4) * TITLE_PX, LIGHT).setScale(lightScale(190)).setTint(0xffa040).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_FRONT);
      this.tweens.add({ targets: glow, alpha: 0.42, duration: 170 + Math.random() * 120, yoyo: true, repeat: -1 });
    }
    // The dark below.
    const pit = this.add.graphics().setScrollFactor(0).setDepth(DEPTH_TEXT - 1);
    pit.fillGradientStyle(INK, INK, INK, INK, 0, 0, 0.92, 0.92).fillRect(0, 860, 720, 420);

    const hero = this.add.image(0, 0, heroLook()).setScale(HERO_PX / SPRITE_SIZE);
    const steps = flights * STEPS;
    const walk = { at: 0 };
    let heard = 0;
    const place = () => {
      const step = Math.floor(walk.at);
      const part = walk.at - step;
      if (this.by === 'ladder') {
        hero.setPosition((W / 2) * TITLE_PX, (START + walk.at * RISE) * TITLE_PX - HERO_PX / 2).setAngle(step % 2 ? 4 : -4).setDepth(DEPTH_HERO);
      } else {
        const { x, y, back } = stepSpot(walk.at, flights);
        hero
          .setPosition(x * TITLE_PX, y * TITLE_PX - HERO_PX / 2 - Math.sin(part * Math.PI) * 6)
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
    const waits = this.wait || !!writing;
    if (waits) this.time.delayedCall(READ_MS, () => this.label(1236, 'Tap to go on', 28, '#cbbbe8'));
    else this.time.delayedCall(OPEN_MS / 2 + flights * FLIGHT_MS - CLOSE_MS, () => this.leave(this.by === 'ladder' ? hero.x : LEFT * TITLE_PX, CLOSE_MS));

    this.showDepth(flights * FLIGHT_MS);
    if (writing) this.label(1090, writing, 36, '#cfdcff');
    else if (this.note) this.label(1130, this.note, 34, '#ffd166');
    irisIn(this, hero.x, LOOK_Y - HERO_PX / 2, OPEN_MS, DEPTH_IRIS).setScrollFactor(0);

    const opened = performance.now() + (waits ? READ_MS : 0);
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.downTime >= opened) this.leave(hero.x, SKIP_MS); // not the end of a swipe that began in the maze
    });
    this.input.keyboard?.on('keydown', () => performance.now() >= opened && this.leave(hero.x, SKIP_MS));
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
    irisOut(this, x, LOOK_Y - HERO_PX / 2, ms, DEPTH_IRIS, () => this.scene.start(floorScene(this.run), this.run)).setScrollFactor(0);
  }
}
