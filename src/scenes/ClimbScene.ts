import Phaser from 'phaser';
import { LIGHT, lightScale, makeLightTexture, themeOf } from '../dungeon';
import { clearStop, irisIn, irisOut, shake } from '../juice';
import { playMusic } from '../music';
import { deepWins, Run } from '../run';
import { drawShaft, FLIGHT, INK, LEFT, nicheSpot, SHAFT_BACK, SHAFT_FRONT, START, STEPS, stepSpot } from '../shaftArt';
import { play } from '../sound';
import { makeSpriteTextures, SPRITE_SIZE } from '../sprites';
import { noise, TITLE_PX } from '../titleArt';
import { READ_FONT, skipButton } from '../ui';
import { heroLook } from '../unlock';

// The true ending of a deep run (docs/ENDGAME_SPOILERS.md), first half: out of floor 33 and all the way back up, past
// everything you beat. The only climb in the game. SunriseScene follows. The run is already paid and recorded, so this
// only shows things. Each line waits for a tap before the next, and from the second win there's a Skip button.

const FLIGHTS = 18;
const DEEP_FLIGHTS = 9; // the lowest ones, a floor each; the rest go by faster
const WAIT_MS = 1500; // at the bottom, while the gate shuts
const CLIMB_MS = 11500;
const READ_MS = 500; // taps count from here, once a line is up
const HERO_PX = 96;
const LOOK_Y = 640; // where on the screen the hero stays

const DEPTH_WATCHER = 0.5; // in the wall, behind every flight
const DEPTH_BEHIND = 1;
const DEPTH_FRONT = 2;
const DEPTH_HERO = 3;
const DEPTH_TEXT = 5;
const DEPTH_IRIS = 10;

// Who stands in the niche beside each landing, from the top down.
const WATCHERS = [
  ['goblinKing'],
  ['spiderQueen'],
  ['lurker'],
  ['skeletonWarrior'],
  ['forgeGolem'],
  ['wraith'],
  ['mirrorWitch'],
  ['evilWizard'],
  ['skeleton', 'rogue'],
  ['moth', 'moth'],
  ['timekeeper'],
  ['ghost', 'mage'],
  ['gargoyle', 'gargoyle'],
  ['sleeper'],
  ['ogre', 'necromancer'],
  ['hellhound', 'hellhound'],
  ['satan'],
];
const UNLIT = 70; // how bright they are until you come by, and as you do
const SEEN = 165;

const CAPTIONS: { from: number; msg: string }[] = [
  { from: FLIGHTS, msg: 'The gate of hell swings shut' },
  { from: 14.6, msg: 'The dream lets you go' },
  { from: 11.6, msg: 'The stars hold still' },
  { from: 8.6, msg: 'Everything you beat is watching' },
  { from: 3.6, msg: 'Nothing follows' },
];

/** The floor you'd be on this many flights down. */
const floorAt = (flight: number) => Math.max(1, Math.ceil(flight > DEEP_FLIGHTS ? 24 + flight - DEEP_FLIGHTS : flight > 2 ? 3 + (flight - 2) * 3 : flight * 1.5));

export class ClimbScene extends Phaser.Scene {
  private run!: Run;
  private leaving = false;

  constructor() {
    super('ClimbScene');
  }

  init(run: Run) {
    this.run = run;
    this.leaving = false;
  }

  create() {
    makeSpriteTextures(this);
    makeLightTexture(this);
    clearStop(this);
    playMusic('climb');
    const niches = WATCHERS.map((_, i) => nicheSpot(i + 1));
    const torches = drawShaft(this, {
      flights: FLIGHTS,
      door: true,
      niches,
      // Each block takes the stone of a floor near its own, so one zone frays into the next.
      themeAt: (y, block, row) => themeOf(floorAt(Phaser.Math.Clamp((y - START) / FLIGHT + (noise(block + 40, row + 90) - 0.5) * 0.7, 0.01, FLIGHTS))),
    });
    this.cameras.main.setBackgroundColor(INK);
    this.add.image(0, 0, SHAFT_BACK).setOrigin(0).setScale(TITLE_PX);
    this.add.image(0, 0, SHAFT_FRONT).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_FRONT);
    const light = (x: number, y: number, radius: number, tint: number, alpha: number, depth: number) =>
      this.add.image(x, y, LIGHT).setScale(lightScale(radius)).setTint(tint).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth);
    for (const t of torches) {
      this.add.image(t.x * TITLE_PX, t.y * TITLE_PX, 'torch').setScale(TITLE_PX);
      const glow = light(t.x * TITLE_PX, (t.y - 4) * TITLE_PX, 190, 0xffa040, 0.3, DEPTH_FRONT);
      this.tweens.add({ targets: glow, alpha: 0.42, duration: 170 + Math.random() * 120, yoyo: true, repeat: -1 });
    }
    // Hell burns at the bottom, and there's a grey light at the top, from before the sun.
    const bottom = (START + FLIGHTS * FLIGHT) * TITLE_PX;
    const fire = light(360, bottom + 420, 760, 0xff3a14, 0.75, DEPTH_FRONT);
    this.tweens.add({ targets: fire, alpha: 0.5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const out = light(LEFT * TITLE_PX, (START - 18) * TITLE_PX, 330, 0xa9bcff, 0.55, DEPTH_FRONT);
    this.tweens.add({ targets: out, alpha: 0.85, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const watchers = WATCHERS.flatMap((kinds, i) =>
      kinds.map((kind, j) => {
        const { x, y } = niches[i];
        const tall = kinds.length > 1 ? SPRITE_SIZE : SPRITE_SIZE * 2;
        const img = this.add.image((x + (j - (kinds.length - 1) / 2) * 17) * TITLE_PX, (y - tall / 2) * TITLE_PX, kind).setScale(TITLE_PX).setDepth(DEPTH_WATCHER);
        this.tweens.add({ targets: img, y: img.y - TITLE_PX, duration: 900 + ((i * 37 + j * 200) % 400), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        return img;
      }),
    );

    const hero = this.add.image(0, 0, heroLook()).setScale(HERO_PX / SPRITE_SIZE);
    const floor = this.label(150, '', 64, '#ffd166');
    const caption = this.label(1120, '', 38, '#fff4d6').setAlpha(0);
    const walk = { at: FLIGHTS * STEPS };
    let heard = walk.at;
    const hint = this.label(1210, 'Tap to go on', 28, '#cbbbe8').setAlpha(0);
    let said = -1;
    // The climb goes on while you read, and stops where the next line is due until you've tapped.
    let shownAt = 0;
    let read = true;
    let onRead: (() => void) | undefined;
    const tap = () => {
      if (read || performance.now() - shownAt < READ_MS) return;
      read = true;
      hint.setAlpha(0);
      play('tap');
      const then = onRead;
      onRead = undefined;
      then?.();
    };
    const place = () => {
      const { x, y, back } = stepSpot(walk.at, FLIGHTS);
      hero
        .setPosition(x * TITLE_PX, y * TITLE_PX - HERO_PX / 2 - Math.sin((walk.at % 1) * Math.PI) * 6)
        .setFlipX(!back) // the other way from the way down
        .setDepth(back ? DEPTH_BEHIND : DEPTH_HERO);
      this.cameras.main.scrollY = START * TITLE_PX + (walk.at * FLIGHT * TITLE_PX) / STEPS - LOOK_Y;
      for (const w of watchers) {
        const near = Phaser.Math.Clamp(1.35 - Math.abs(w.y - hero.y) / 330, 0, 1);
        const v = Math.round(UNLIT + (SEEN - UNLIT) * near);
        w.setTint(Phaser.Display.Color.GetColor(v, v * 0.94, Math.min(255, v * 1.12))).setFlipX(hero.x < w.x);
      }
      const flight = walk.at / STEPS;
      floor.setText(`Floor ${floorAt(flight)}`);
      const say = CAPTIONS.filter((c) => flight <= c.from).length - 1;
      if (say !== said && !read) {
        climb?.pause();
        onRead = () => climb?.resume();
      } else if (say !== said) {
        said = say;
        read = false;
        shownAt = performance.now();
        this.time.delayedCall(READ_MS, () => !read && hint.setAlpha(1));
        this.tweens.killTweensOf(caption);
        caption.setText(CAPTIONS[say].msg).setAlpha(0);
        this.tweens.add({ targets: caption, alpha: 1, duration: 300 });
      }
      const step = Math.ceil(walk.at);
      if (step < heard) {
        heard = step;
        play('step', step / (FLIGHTS * STEPS));
      }
    };
    let climb: Phaser.Tweens.Tween | undefined;
    place();
    irisIn(this, hero.x, LOOK_Y - HERO_PX / 2, 500, DEPTH_IRIS).setScrollFactor(0);
    this.time.delayedCall(350, () => {
      play('quake', 1.1);
      shake(this, 1000, 0.007);
    });
    climb = this.tweens.add({
      targets: walk,
      at: 0,
      duration: CLIMB_MS,
      delay: WAIT_MS,
      ease: (t: number) => t * 0.72 + t * t * 0.28, // quicker as it gets lighter
      onUpdate: place,
      onComplete: () => {
        // Out through the door.
        const go = () => {
          this.tweens.add({ targets: hero, scale: hero.scale * 0.72, alpha: 0.2, y: hero.y - 10, duration: 450, ease: 'Sine.easeIn' });
          this.leave(hero.x, 700);
        };
        if (read) go();
        else onRead = go;
      },
    });
    this.input.on('pointerup', (_: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => !over.length && tap());
    this.input.keyboard?.on('keydown', tap);
    if (deepWins() > 1) skipButton(this, DEPTH_TEXT + 1, () => this.leave(hero.x, 160));
  }

  private label(y: number, msg: string, size: number, color: string) {
    return this.add
      .text(360, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, fontStyle: 'bold', align: 'center', wordWrap: { width: 660 } })
      .setOrigin(0.5)
      .setStroke('#14101f', 10)
      .setScrollFactor(0)
      .setDepth(DEPTH_TEXT);
  }

  private leave(x: number, ms: number) {
    if (this.leaving) return;
    this.leaving = true;
    irisOut(this, x, LOOK_Y - HERO_PX / 2, ms, DEPTH_IRIS, () => this.scene.start('SunriseScene', { run: this.run })).setScrollFactor(0);
  }
}
