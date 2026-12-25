import Phaser from 'phaser';
import { WRITINGS } from '../battle';
import { confetti, CRACK, HERO_X, HERO_Y, hopForJoy, paintCrack, setDawn } from '../dawnArt';
import { clearStop, shake } from '../juice';
import { cutMusic, playMusic } from '../music';
import { floorScene } from '../relics';
import type { Run } from '../run';
import { openRunEnd } from '../runEnd';
import { play } from '../sound';
import { makeSpriteTextures } from '../sprites';
import { TITLE_PX } from '../titleArt';
import { READ_FONT } from '../ui';

// Deep runs only, after the boss of floor FALSE_END: a victory just like VictoryScene's, until it burns away and drops the hero a floor deeper.
// `next` is that floor's run, already saved, so closing the game at any point here carries on from it. Nothing here is paid or recorded.

const READ_MS = 700; // taps count from here, once the last words are up

const DEPTH_FIRE = 1; // over the view, under the hero and headings
const DEPTH_FRONT = 6; // over them, under the shard count
const DEPTH_MENU = 10;
const DEPTH_END = 20;

export class InterludeScene extends Phaser.Scene {
  private next!: Run;
  private won!: Run;
  private burning = false;

  constructor() {
    super('InterludeScene');
  }

  init({ next, won }: { next: Run; won: Run }) {
    this.next = next;
    this.won = won;
    this.burning = false;
  }

  create() {
    makeSpriteTextures(this);
    clearStop(this);
    const dawn = setDawn(this, HERO_X, 'The last seal holds');
    const bits = confetti(this);
    const hop = hopForJoy(this, dawn.hero);
    this.cameras.main.fadeIn(900, 255, 236, 190);
    play('victory');
    this.time.delayedCall(1800, () => !this.burning && playMusic('title'));
    dawn.title.setScale(0);
    this.tweens.add({ targets: dawn.title, scale: 1, duration: 520, delay: 350, ease: 'Back.easeOut' });
    paintCrack(this, 0, 0, true); // now, while little is moving

    let menu: Phaser.GameObjects.Container | undefined;
    const burn = () => {
      if (this.burning) return;
      this.burning = true;
      hop.stop();
      this.burnDown(dawn, bits, menu);
    };
    this.time.delayedCall(2300, () => {
      menu = openRunEnd(this, {
        title: '',
        color: '#ffd166',
        line: `The deep is quiet at last  ·  Level ${this.won.playerLevel}`,
        run: this.won,
        depth: DEPTH_MENU,
        low: true,
        unpaid: true,
        detour: () => {
          burn();
          return true;
        },
      });
    });
  }

  private burnDown({ glow, glowing, shadow, hero, title, line }: ReturnType<typeof setDawn>, bits: Phaser.GameObjects.Rectangle[], menu?: Phaser.GameObjects.Container) {
    const at = (ms: number, then: () => void) => this.time.delayedCall(ms, then);
    cutMusic();
    hero.setY(HERO_Y);
    this.cameras.main.flash(180, 255, 90, 30);
    play('rift');
    shake(this, 500, 0.012);

    // The colour runs out of the morning, and the sun burns red.
    const red = this.add.rectangle(360, 640, 720, 1280, 0x6a0806).setDepth(DEPTH_FIRE).setAlpha(0).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.tweens.add({ targets: red, alpha: 0.92, duration: 900 });
    glowing.stop();
    glow.setTint(0xff2a10).setDepth(DEPTH_FIRE);
    this.tweens.add({ targets: glow, alpha: 0.95, scale: glow.scale * 1.7, duration: 1500, ease: 'Sine.easeOut' });
    for (const bit of bits) {
      this.tweens.killTweensOf(bit);
      bit.setFillStyle(0xff7a2a);
      this.tweens.add({ targets: bit, y: bit.y - Phaser.Math.Between(60, 220), alpha: 0, duration: Phaser.Math.Between(500, 1100) });
    }

    // The words and the shard count burn up from below.
    if (menu) {
      menu.iterate((o: Phaser.GameObjects.GameObject) => o.disableInteractive());
      this.tweens.add({ targets: menu, alpha: 0, y: menu.y + 50, duration: 700, ease: 'Quad.easeIn', onComplete: () => menu.destroy() });
    }
    title.setColor('#ff5a2a');
    this.tweens.add({ targets: line, alpha: 0, duration: 400 });
    this.tweens.add({ targets: title, y: 620, angle: 11, alpha: 0, delay: 500, duration: 900, ease: 'Quad.easeIn' });
    this.flames();

    // The ground splits, with fire in it.
    at(900, () => {
      play('quake', 2);
      shake(this, 1900, 0.009);
      const crack = this.add.image(0, 0, CRACK).setOrigin(0).setScale(TITLE_PX).setDepth(DEPTH_FIRE + 0.1);
      const size = { reach: 0, open: 0.25 };
      let painted = -Infinity;
      const repaint = () => {
        if (this.time.now - painted < 80 && size.open < 1) return;
        painted = this.time.now;
        paintCrack(this, size.reach, size.open, true);
        crack.setTexture(CRACK); // painting replaces the texture
      };
      this.tweens.add({ targets: size, reach: 1, duration: 500, ease: 'Quad.easeIn', onUpdate: repaint });
      this.tweens.add({ targets: size, open: 1, delay: 550, duration: 1000, ease: 'Sine.easeInOut', onUpdate: repaint, onComplete: repaint });
      this.tweens.add({ targets: hero, x: hero.x + 5, duration: 45, yoyo: true, repeat: 18 });
    });

    // A pit opens under the hero, and something laughs.
    at(2600, () => {
      play('satan');
      const pit = this.add.ellipse(HERO_X, HERO_Y + 52, 240, 74, 0x1a0406).setStrokeStyle(8, 0xff8a2a).setDepth(DEPTH_FIRE + 0.2).setScale(0);
      this.tweens.add({ targets: pit, scale: 1, duration: 260, ease: 'Back.easeOut' });
      this.tweens.add({ targets: shadow, alpha: 0, duration: 150 });
      this.tweens.add({ targets: hero, y: HERO_Y - 40, delay: 150, duration: 220, ease: 'Quad.easeOut' });
      this.tweens.add({ targets: hero, y: HERO_Y + 70, scale: hero.scale * 0.15, angle: 300, alpha: 0, delay: 370, duration: 620, ease: 'Quad.easeIn' });
    });
    at(3500, () => {
      const dark = this.add.rectangle(360, 640, 720, 1280, 0x120506).setDepth(DEPTH_END).setAlpha(0);
      this.tweens.add({ targets: dark, alpha: 1, duration: 450, onComplete: () => this.fall() });
    });
  }

  // Nothing but the dark, and a line to read on the way.
  private fall() {
    const words = this.add
      .text(360, 640, WRITINGS[this.next.level] ?? '', { fontFamily: READ_FONT, fontSize: '38px', color: '#ffb38a', fontStyle: 'bold', align: 'center', lineSpacing: 10, wordWrap: { width: 600 } })
      .setOrigin(0.5)
      .setDepth(DEPTH_END + 1)
      .setAlpha(0);
    const hint = this.add.text(360, 1236, 'Tap to go on', { fontFamily: READ_FONT, fontSize: '28px', color: '#cbbbe8' }).setOrigin(0.5).setDepth(DEPTH_END + 1).setAlpha(0);
    this.tweens.add({ targets: words, alpha: 1, duration: 400 });
    this.time.delayedCall(READ_MS, () => {
      hint.setAlpha(1);
      let going = false;
      const go = () => {
        if (going) return;
        going = true;
        play('tap');
        this.tweens.add({ targets: [words, hint], alpha: 0, duration: 400, onComplete: () => this.scene.start(floorScene(this.next), this.next) });
      };
      this.input.on('pointerup', go);
      this.input.keyboard?.on('keydown', go);
    });
  }

  // Sparks and tongues of fire, climbing the screen.
  private flames() {
    const colors = [0xff5a1e, 0xffb03a, 0xffe27a, 0xd8231e];
    for (let i = 0; i < 46; i++) {
      const bit = this.add.rectangle(0, 1300, TITLE_PX * Phaser.Math.Between(2, 5), TITLE_PX * Phaser.Math.Between(4, 14), colors[i % colors.length]).setDepth(i % 3 ? DEPTH_FIRE + 0.3 : DEPTH_FRONT).setAlpha(0);
      const rise = () => {
        bit.setPosition(Phaser.Math.Between(0, 720), 1300).setAlpha(0.9);
        this.tweens.add({ targets: bit, y: Phaser.Math.Between(420, 900), x: bit.x + Phaser.Math.Between(-40, 40), alpha: 0, scaleY: 0.4, duration: Phaser.Math.Between(650, 1400), ease: 'Sine.easeOut', onComplete: rise });
      };
      this.time.delayedCall(Phaser.Math.Between(0, 1100), rise);
    }
  }
}
