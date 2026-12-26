import Phaser from 'phaser';
import { clearStop } from '../juice';
import { deepWins, Run } from '../run';
import { stopMusic } from '../music';
import { play } from '../sound';
import { heroes, makeSpriteTextures, savedHero, SPRITE_SIZE } from '../sprites';
import { tellStory } from '../story';
import { CHIMNEYS, HOME_SUN, paintStone, paintVale, STONE_SPOT, VALE_DOOR, VALE_HOME, WIZARD_STONE } from '../storyArt';
import { LIGHT, lightScale, makeLightTexture } from '../dungeon';
import { TITLE_PX } from '../titleArt';
import { skipButton } from '../ui';
import { heroLook } from '../unlock';

// The true ending of a deep run (docs/ENDGAME_SPOILERS.md), between the two halves of SunriseScene: the village from the opening, put right.
// The run is already paid and recorded, so this only shows things.

const LINES = [
  'Then the others come up the stairs behind you, blinking. Scars and all, they had followed your lantern down. They want to know what day it is.',
  'By noon the wells have thawed, and somebody rings the bell. Somebody else asks about the old spells, so you sit down and teach them. All of them, this time.',
  'On the hill they put up a stone for the wizard. It says he held the dark shut, alone, for as long as he could.',
  'The next day, the sun rose over these hills. And every morning after.',
];

const PERSON_PX = 60;
const DEPTH_WHO = 3;
const DEPTH_TEXT = 5;
const DEPTH_COVER = 9;

export class HomeScene extends Phaser.Scene {
  private run!: Run;
  private leaving = false;

  constructor() {
    super('HomeScene');
  }

  init({ run }: { run: Run }) {
    this.run = run;
    this.leaving = false;
  }

  create() {
    makeSpriteTextures(this);
    makeLightTexture(this);
    clearStop(this);
    paintVale(this, 'home');
    paintStone(this);
    this.cameras.main.setBackgroundColor(0x14101f).fadeIn(500, 255, 236, 190);
    this.add.image(0, 0, VALE_HOME).setOrigin(0).setScale(TITLE_PX);
    const glow = this.add.image(HOME_SUN.x * TITLE_PX, HOME_SUN.y * TITLE_PX, LIGHT).setScale(lightScale(320)).setTint(0xffd98a).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.5, scale: glow.scale * 1.06, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.smoke();

    // You, waiting on the path. The rest arrive with the first line.
    this.person(heroLook(), 330, 706, 0);
    const others = [...heroes().filter((h) => h !== savedHero()), 'trader', 'outcast'];
    const spots = [[250, 730], [414, 742], [176, 696], [640, 712], [566, 734], [492, 700], [104, 736], [52, 706], [674, 752], [346, 764], [200, 766], [506, 768], [600, 690]]; // enough for every hero, the trader and the Outcast
    tellStory(this, {
      depth: DEPTH_TEXT,
      lines: LINES,
      onLine: (i) => {
        if (i === 0) others.forEach((key, n) => this.time.delayedCall(300 + n * 420, () => spots[n] && this.comeOut(key, spots[n][0], spots[n][1])));
        if (i === 1) for (const ms of [200, 1300, 2400]) this.time.delayedCall(ms, () => play('villageBell'));
        if (i === 2) this.raiseStone();
      },
      onDone: () => this.leave(),
    });
    if (deepWins() > 1) skipButton(this, DEPTH_TEXT + 1, () => this.leave());
  }

  private smoke() {
    CHIMNEYS.forEach((c, i) => {
      for (let k = 0; k < 3; k++) {
        const puff = this.add.rectangle(0, 0, 12, 12, 0xffffff).setAlpha(0);
        const from = { x: c.x * TITLE_PX, y: c.y * TITLE_PX };
        this.tweens.add({ targets: puff, x: { from: from.x, to: from.x + 34 }, y: { from: from.y, to: from.y - 84 }, scale: { from: 0.7, to: 2 }, alpha: { from: 0.6, to: 0 }, delay: i * 370 + k * 900, duration: 2700, repeat: -1 });
      }
    });
  }

  // Someone standing with their feet here, who hops for joy now and then.
  private person(key: string, x: number, y: number, wait: number) {
    const img = this.add.image(x, y - PERSON_PX / 2, key).setScale(PERSON_PX / SPRITE_SIZE).setDepth(DEPTH_WHO + y / 10000);
    this.tweens.add({ targets: img, y: img.y - 14, duration: 170, yoyo: true, repeat: -1, delay: wait, repeatDelay: 900 + (x % 7) * 130, ease: 'Quad.easeOut' });
    return img;
  }

  private comeOut(key: string, x: number, y: number) {
    const from = { x: VALE_DOOR.x * TITLE_PX, y: (VALE_DOOR.base - 2) * TITLE_PX };
    const scale = PERSON_PX / SPRITE_SIZE;
    const img = this.add.image(from.x, from.y - PERSON_PX * 0.3, key).setScale(scale * 0.6).setDepth(DEPTH_WHO + y / 10000).setAlpha(0);
    this.tweens.add({ targets: img, alpha: 1, duration: 250 });
    this.tweens.add({ targets: img, angle: { from: -4, to: 4 }, duration: 150, yoyo: true, repeat: 6 });
    this.tweens.add({
      targets: img,
      x,
      y: y - PERSON_PX / 2,
      scale,
      duration: 2100,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        img.destroy();
        this.person(key, x, y, 200 + (x % 5) * 160);
      },
    });
  }

  private raiseStone() {
    play('bump');
    const stone = this.add.image(STONE_SPOT.x * TITLE_PX, STONE_SPOT.y * TITLE_PX, WIZARD_STONE).setOrigin(0.5, 1).setScale(TITLE_PX, 0).setDepth(1);
    this.tweens.add({ targets: stone, scaleY: TITLE_PX, duration: 450, ease: 'Back.easeOut' });
  }

  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    stopMusic();
    const light = this.add.rectangle(360, 640, 720, 1280, 0xffecbe).setDepth(DEPTH_COVER).setAlpha(0);
    this.tweens.add({ targets: light, alpha: 1, duration: 450, onComplete: () => this.scene.start('SunriseScene', { run: this.run, after: true }) });
  }
}
