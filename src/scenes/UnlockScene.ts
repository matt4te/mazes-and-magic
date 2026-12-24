import Phaser from 'phaser';
import { CRACK, DARK_DAWN, DARK_SUN_Y, DOOR, HERO_X, HERO_Y, hopForJoy, paintCrack, paintDawn, setDawn, SUN } from '../dawnArt';
import { irisOut, shake } from '../juice';
import { cutMusic, playMusic } from '../music';
import { play } from '../sound';
import { makeSpriteTextures } from '../sprites';
import { TITLE_PX } from '../titleArt';
import { READ_FONT, skipButton, storyBox } from '../ui';
import { sawUnlock, unlockSeen } from '../unlock';

// Phase 10 opens: the dawn you just won goes wrong. It picks up exactly where VictoryScene left off, and leads to the title screen.
// It waits for a tap at each line. Skip is there from the second time on. The words are in docs/LORE.md.

const CRACK_FRAME_MS = 80; // the crack is repainted at this rate, not every frame
const SKIP_FADE_MS = 200;

const DEPTH_DARK = 1; // the hero and headings, from setDawn(), are above this
const DEPTH_TEXT = 5;
const DEPTH_IRIS = 10;

const LINES = [
  "The wizard's last words play over in your head. 'You think I stole the light for myself?'",
  'Twenty-four floors, and he filled every one with monsters. You thought they were there to keep you out.',
  'They were there to keep something nocturnal locked away. The dawn was its lullaby. While that light burned in the deep, it slept.',
  'Now you have carried the light away, and there are stars where the ground should be. Far beneath them, something begins to stir.',
];

export class UnlockScene extends Phaser.Scene {
  private recall = false;
  private leaving = false;
  private skipping = false;

  constructor() {
    super('UnlockScene');
  }

  // `recall`: opened by the title screen, long after the win. It shows the dawn again and waits for a tap, which phones need before any sound.
  init({ recall = false }: { recall?: boolean }) {
    this.recall = recall;
    this.leaving = this.skipping = false;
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

  // Four scenes, each with its line, and a tap between them.
  private unfold({ glow, glowing, shadow, hero, title, line }: ReturnType<typeof setDawn>) {
    const at = (ms: number, then: () => void) => this.time.delayedCall(ms, then);
    cutMusic();
    const { box, words, hint } = storyBox(this, DEPTH_TEXT);
    const told = [box, words];
    for (const o of [...told, hint]) o.setAlpha(0);
    if (unlockSeen()) skipButton(this, DEPTH_TEXT + 1, () => this.skip());

    // The ground shakes, and the heading comes down.
    const quake = () => {
      at(600, () => {
        play('quake', 1.6);
        shake(this, 1500, 0.006);
        hero.setFlipX(true);
      });
      at(1100, () => {
        this.tweens.add({ targets: line, alpha: 0, duration: 400 });
        this.tweens.add({ targets: title, y: 560, angle: -14, alpha: 0, duration: 900, ease: 'Quad.easeIn' });
      });
      return 1900;
    };

    // A black sun slides in, and the light goes out of the dawn.
    const eclipse = () => {
      play('eclipse');
      const disc = this.add.circle((SUN.x + 44) * TITLE_PX, (DARK_SUN_Y - 34) * TITLE_PX, (SUN.r + 0.5) * TITLE_PX, 0x05040c).setDepth(DEPTH_DARK).setAlpha(0);
      const dark = this.add.image(0, 0, DARK_DAWN).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_DARK).setAlpha(0);
      this.tweens.add({ targets: disc, alpha: 1, duration: 250 });
      this.tweens.add({ targets: disc, x: SUN.x * TITLE_PX, y: DARK_SUN_Y * TITLE_PX, duration: 1400, ease: 'Sine.easeOut' });
      this.tweens.add({ targets: dark, alpha: 1, delay: 500, duration: 1000, onComplete: () => disc.destroy() });
      glowing.stop();
      this.tweens.add({ targets: glow, alpha: 0, duration: 1100 });
      this.tweens.addCounter({ from: 255, to: 150, duration: 1400, onUpdate: (t) => hero.setTint(Phaser.Display.Color.GetColor(t.getValue() ?? 150, t.getValue() ?? 150, Math.min(255, (t.getValue() ?? 150) + 70))) });
      return 1600;
    };

    // The dungeon's door splits, and then there are stars under it.
    const size = { reach: 0, open: 0.25 };
    let crack: Phaser.GameObjects.Image | undefined;
    let painted = -Infinity;
    const repaint = () => {
      if (this.time.now - painted < CRACK_FRAME_MS) return;
      drawCrack();
    };
    const drawCrack = () => {
      painted = this.time.now;
      paintCrack(this, size.reach, size.open);
      crack?.setTexture(CRACK); // painting replaces the texture
    };
    const split = () => {
      play('rift');
      shake(this, 700, 0.012);
      crack = this.add.image(0, 0, CRACK).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_DARK);
      this.tweens.add({ targets: size, reach: 1, duration: 550, ease: 'Quad.easeIn', onUpdate: repaint, onComplete: drawCrack });
      return 1000;
    };
    const stars = () => {
      play('quake', 1.8);
      shake(this, 1700, 0.004);
      playMusic('waking');
      this.tweens.add({ targets: size, open: 1, duration: 1700, ease: 'Sine.easeInOut', onUpdate: repaint, onComplete: drawCrack });
      return 1800;
    };

    // Shows one scene, then its line, then waits.
    const beats = [quake, eclipse, split, stars];
    let ready = false;
    const tell = (n: number) => {
      ready = false;
      hint.setAlpha(0);
      this.tweens.add({ targets: told, alpha: 0, duration: 200 }); // out of the way of what happens next
      at(beats[n](), () => {
        words.setText(LINES[n]);
        this.tweens.add({ targets: told, alpha: 1, duration: 400 });
        at(500, () => {
          hint.setText('Tap to go on').setAlpha(1);
          ready = true;
        });
      });
    };

    // The hero goes back in.
    const goIn = () => {
      const doorX = DOOR.x * TITLE_PX;
      this.tweens.add({ targets: [...told, hint], alpha: 0, duration: 300 });
      this.tweens.add({ targets: [hero, shadow], x: doorX, duration: 1400, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: hero, y: HERO_Y - 10, duration: 125, yoyo: true, repeat: 5, ease: 'Sine.easeOut' });
      at(1600, () => {
        this.tweens.add({ targets: hero, scale: hero.scale * 0.6, y: HERO_Y - 14, duration: 500, ease: 'Sine.easeIn' });
        this.tweens.add({ targets: shadow, alpha: 0, duration: 300 });
        irisOut(this, doorX, HERO_Y, 700, DEPTH_IRIS, () => this.leave());
      });
    };

    let n = 0;
    tell(n);
    const next = () => {
      if (!ready || this.leaving) return;
      ready = false;
      play('tap');
      if (++n < beats.length) tell(n);
      else goIn();
    };
    this.input.on('pointerup', (_: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (!over.length) next();
    });
    this.input.keyboard?.on('keydown', next);
  }

  private skip() {
    if (this.leaving || this.skipping) return;
    this.skipping = true;
    this.cameras.main.fadeOut(SKIP_FADE_MS, 7, 5, 13);
    this.time.delayedCall(SKIP_FADE_MS, () => this.leave());
  }

  // Marked as seen only at the end, so closing the app halfway plays it again.
  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    sawUnlock();
    this.scene.start('TitleScene');
  }
}
