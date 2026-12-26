import Phaser from 'phaser';
import { LIGHT, lightScale, makeLightTexture, themeOf } from '../dungeon';
import { Door, doorInfo, takeDoor } from '../fork';
import { ARCH, paintFork, TORCH } from '../forkArt';
import { irisIn, irisOut } from '../juice';
import { playMusic } from '../music';
import { floorScene } from '../relics';
import { Run, saveRun } from '../run';
import { play } from '../sound';
import { makeSpriteTextures, SPRITE_SIZE } from '../sprites';
import { TITLE_PX } from '../titleArt';
import { frame, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';
import { heroLook } from '../unlock';
import { noteSeen } from '../seen';

// The stairs split (src/fork.ts): two doors, and you tap one. Both were saved as you cleared the floor above, so closing the app
// here brings the same two back. There's no other way out, and nothing says what was behind the one you left.

const HERO_PX = 96;
const READ_MS = 350; // taps count from here, so one that skipped the stairs can't pick a door
const FOOT = ARCH.foot * TITLE_PX;

export class ForkScene extends Phaser.Scene {
  private run!: Run;
  private hero!: Phaser.GameObjects.Image;
  private picked = false;

  constructor() {
    super('ForkScene');
  }

  init(run: Run) {
    this.run = { ...run };
    this.picked = false;
  }

  create() {
    makeSpriteTextures(this);
    makeLightTexture(this);
    playMusic('maze', this.run.level);
    const theme = themeOf(this.run.level);
    this.cameras.main.setBackgroundColor(theme.dark);
    this.add.image(0, 0, paintFork(this, theme)).setOrigin(0).setScale(TITLE_PX);
    const [tx, ty] = [TORCH.x * TITLE_PX, TORCH.y * TITLE_PX];
    this.add.image(tx, ty, 'torch').setScale(TITLE_PX);
    const glow = this.add.image(tx, ty - 16, LIGHT).setScale(lightScale(230)).setTint(0xffa040).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.42, duration: 210, yoyo: true, repeat: -1 });
    this.add.text(360, 170, 'The stairs split', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '72px', color: '#ffd166' }).setOrigin(0.5).setStroke('#14101f', 12);
    this.add.text(360, 250, 'Pick a door', { fontFamily: READ_FONT, fontSize: '32px', color: '#e9d8ff' }).setOrigin(0.5).setStroke('#14101f', 10);
    this.hero = this.add.image(360, FOOT + 40 - HERO_PX / 2, heroLook()).setScale(HERO_PX / SPRITE_SIZE).setDepth(2);

    noteSeen('thing:fork');
    const opened = performance.now() + READ_MS;
    this.run.fork.doors!.forEach((door, i) => {
      const { hint, text } = doorInfo(door);
      const x = (i ? ARCH.right : ARCH.left) * TITLE_PX;
      const box = frame(this, x, 990, 320, 190, VIOLET, STONE).press();
      this.add.text(x, 990, hint, { fontFamily: READ_FONT, fontSize: '36px', fontStyle: 'bold', color: text, align: 'center', wordWrap: { width: 280 } }).setOrigin(0.5);
      // The arch itself works too.
      const arch = this.add.rectangle(x, FOOT - (ARCH.tall * TITLE_PX) / 2, ARCH.half * 2 * TITLE_PX, ARCH.tall * TITLE_PX).setInteractive({ useHandCursor: true });
      for (const it of [box, arch]) {
        it.on('pointerup', (p: Phaser.Input.Pointer) => {
          if (p.downTime >= opened && p.getDistance() < 30) this.pick(door, x);
        });
      }
    });
    irisIn(this, this.hero.x, this.hero.y, 220, 10);
  }

  private pick(door: Door, x: number) {
    if (this.picked) return;
    this.picked = true;
    const healed = takeDoor(this.run, door);
    saveRun(this.run); // at once, so closing the app now can't bring the choice back
    play('exit');
    if (healed) {
      play('heal');
      const up = this.add.text(360, this.hero.y - 70, `+${healed} heart`, { fontFamily: READ_FONT, fontSize: '34px', fontStyle: 'bold', color: '#ff8a9a' }).setOrigin(0.5).setStroke('#14101f', 10).setDepth(3);
      this.tweens.add({ targets: up, y: up.y - 60, duration: 900, ease: 'Sine.easeOut' });
    }
    this.hero.setFlipX(x < 360);
    this.tweens.add({ targets: this.hero, x, y: FOOT + 12 - HERO_PX / 2, duration: 320, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: this.hero, y: FOOT + 100 - HERO_PX / 2, scale: this.hero.scale * 0.6, alpha: 0, delay: 320, duration: 260, ease: 'Sine.easeIn' });
    const wait = healed ? 900 : 380; // longer with a heart, so you can read it
    this.time.delayedCall(wait, () => irisOut(this, x, FOOT + 40, 260, 10, () => this.scene.start(floorScene(this.run), this.run)));
  }
}
