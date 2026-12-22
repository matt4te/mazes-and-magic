import Phaser from 'phaser';
import { CRACK, DARK_DAWN, DARK_SUN_Y, DOOR, HERO_X, HERO_Y, hopForJoy, paintCrack, paintDawn, setDawn, SUN } from '../dawnArt';
import { irisOut, shake } from '../juice';
import { cutMusic, playMusic } from '../music';
import { play } from '../sound';
import { makeSpriteTextures } from '../sprites';
import { TITLE_PX } from '../titleArt';
import { READ_FONT } from '../ui';
import { sawUnlock, titleMusic, unlockSeen } from '../unlock';

// Phase 10 opens: the dawn you just won goes wrong. It picks up exactly where VictoryScene left off, and leads to the title screen.
// Only the first time can't be skipped, so it has to stay under 10 seconds.

const CRACK_FRAME_MS = 80; // the crack is repainted at this rate, not every frame
const SKIP_FADE_MS = 200;

const DEPTH_DARK = 1; // the hero and headings, from setDawn(), are above this
const DEPTH_TEXT = 5;
const DEPTH_IRIS = 10;

export class UnlockScene extends Phaser.Scene {
  private recall = false;
  private leaving = false;

  constructor() {
    super('UnlockScene');
  }

  // `recall`: opened by the title screen, long after the win. It shows the dawn again and waits for a tap, which phones need before any sound.
  init({ recall = false }: { recall?: boolean }) {
    this.recall = recall;
    this.leaving = false;
  }

  create() {
    makeSpriteTextures(this);
    const dawn = setDawn(this, HERO_X);
    const hop = hopForJoy(this, dawn.hero);
    // Painted now, while nothing is moving.
    paintDawn(this, true);
    paintCrack(this, 0, 0);

    const begin = () => {
      hop.stop();
      dawn.hero.setY(HERO_Y);
      this.unfold(dawn);
    };
    if (!this.recall) {
      if (unlockSeen()) this.input.on('pointerup', () => this.skip());
      begin();
      return;
    }
    this.cameras.main.fadeIn(500, 7, 5, 13);
    playMusic('title');
    const prompt = this.add.text(360, 760, 'Tap to continue', { fontFamily: READ_FONT, fontSize: '38px', color: '#7bdff2' }).setOrigin(0.5).setDepth(DEPTH_TEXT);
    this.tweens.add({ targets: prompt, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });
    const go = () => {
      this.input.off('pointerup', go);
      this.input.keyboard?.off('keydown', go);
      prompt.destroy();
      begin();
    };
    this.input.on('pointerup', go);
    this.input.keyboard?.on('keydown', go);
  }

  private unfold({ glow, glowing, shadow, hero, title, line }: ReturnType<typeof setDawn>) {
    const at = (ms: number, then: () => void) => this.time.delayedCall(ms, then);
    cutMusic();

    // The ground shakes, and the heading comes down.
    at(600, () => {
      play('quake', 1.6);
      shake(this, 1500, 0.006);
      hero.setFlipX(true);
    });
    at(1100, () => {
      this.tweens.add({ targets: line, alpha: 0, duration: 400 });
      this.tweens.add({ targets: title, y: 560, angle: -14, alpha: 0, duration: 900, ease: 'Quad.easeIn' });
    });

    // A black sun slides in, and the light goes out of the dawn.
    at(1900, () => {
      play('eclipse');
      const disc = this.add.circle((SUN.x + 44) * TITLE_PX, (DARK_SUN_Y - 34) * TITLE_PX, (SUN.r + 0.5) * TITLE_PX, 0x05040c).setDepth(DEPTH_DARK).setAlpha(0);
      const dark = this.add.image(0, 0, DARK_DAWN).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_DARK).setAlpha(0);
      this.tweens.add({ targets: disc, alpha: 1, duration: 250 });
      this.tweens.add({ targets: disc, x: SUN.x * TITLE_PX, y: DARK_SUN_Y * TITLE_PX, duration: 1400, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: dark, alpha: 1, delay: 500, duration: 1000, onComplete: () => disc.destroy() });
      glowing.stop();
      this.tweens.add({ targets: glow, alpha: 0, duration: 1100 });
      this.tweens.addCounter({ from: 255, to: 150, duration: 1400, onUpdate: (t) => hero.setTint(Phaser.Display.Color.GetColor(t.getValue() ?? 150, t.getValue() ?? 150, Math.min(255, (t.getValue() ?? 150) + 70))) });
    });

    // The dungeon's door splits, and there are stars under it.
    at(3700, () => {
      play('rift');
      shake(this, 700, 0.012);
      const crack = this.add.image(0, 0, CRACK).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_DARK);
      const size = { reach: 0, open: 0.25 };
      let painted = -Infinity;
      const repaint = () => {
        if (this.time.now - painted < CRACK_FRAME_MS && size.open < 1) return;
        painted = this.time.now;
        paintCrack(this, size.reach, size.open);
        crack.setTexture(CRACK); // painting replaces the texture
      };
      this.tweens.add({ targets: size, reach: 1, duration: 550, ease: 'Quad.easeIn', onUpdate: repaint });
      this.tweens.add({ targets: size, open: 1, delay: 650, duration: 1700, ease: 'Sine.easeInOut', onUpdate: repaint, onComplete: repaint });
      at(700, () => {
        play('quake', 1.8);
        shake(this, 1700, 0.004);
        playMusic(titleMusic());
      });
    });
    at(4700, () => {
      const words = this.add.text(360, 640, 'The Evil Wizard was the lock.\nNow something below is waking.', { fontFamily: READ_FONT, fontSize: '36px', color: '#e6ecff', fontStyle: 'bold', align: 'center', lineSpacing: 10 }).setOrigin(0.5).setStroke('#0b0813', 10).setDepth(DEPTH_TEXT).setAlpha(0);
      this.tweens.add({ targets: words, alpha: 1, duration: 500 });
    });

    // The hero goes back in.
    const doorX = DOOR.x * TITLE_PX;
    at(6700, () => {
      this.tweens.add({ targets: [hero, shadow], x: doorX, duration: 1400, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: hero, y: HERO_Y - 10, duration: 125, yoyo: true, repeat: 5, ease: 'Sine.easeOut' });
    });
    at(8300, () => {
      this.tweens.add({ targets: hero, scale: hero.scale * 0.6, y: HERO_Y - 14, duration: 500, ease: 'Sine.easeIn' });
      this.tweens.add({ targets: shadow, alpha: 0, duration: 300 });
      irisOut(this, doorX, HERO_Y, 700, DEPTH_IRIS, () => this.leave());
    });
  }

  private skip() {
    if (this.leaving) return;
    this.cameras.main.fadeOut(SKIP_FADE_MS, 7, 5, 13);
    this.time.delayedCall(SKIP_FADE_MS, () => this.leave());
    this.input.off('pointerup');
  }

  // Marked as seen only at the end, so closing the app halfway plays it again.
  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    sawUnlock();
    this.scene.start('TitleScene');
  }
}
