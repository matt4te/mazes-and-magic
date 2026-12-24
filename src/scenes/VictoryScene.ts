import Phaser from 'phaser';
import { WEAPONS } from '../battle';
import { confetti, DOOR, HERO_X, HERO_Y, hopForJoy, setDawn } from '../dawnArt';
import { playMusic } from '../music';
import { modeInfo } from '../difficulty';
import { Run, wins, winsOn } from '../run';
import { openRunEnd } from '../runEnd';
import { play } from '../sound';
import { makeSpriteTextures } from '../sprites';
import { TITLE_PX } from '../titleArt';
import { healed, unlocked, unlockWaiting } from '../unlock';

// You beat the Evil Wizard: out of the dungeon and into the dawn. The run was already paid and deleted when he fell.

export class VictoryScene extends Phaser.Scene {
  private run!: Run;

  constructor() {
    super('VictoryScene');
  }

  init(run: Run) {
    this.run = run;
  }

  create() {
    makeSpriteTextures(this);
    const { hero, shadow, title } = setDawn(this, DOOR.x * TITLE_PX);
    this.cameras.main.fadeIn(900, 255, 236, 190);
    play('victory');
    this.time.delayedCall(1800, () => playMusic('title'));

    // The hero walks out of the dungeon door, then jumps for joy.
    this.tweens.add({ targets: [hero, shadow], x: HERO_X, duration: 1500, delay: 500, ease: 'Sine.easeInOut' });
    const step = this.tweens.add({ targets: hero, y: HERO_Y - 10, duration: 125, delay: 500, yoyo: true, repeat: 5, ease: 'Sine.easeOut' });
    step.once('complete', () => hopForJoy(this, hero));

    title.setScale(0);
    this.tweens.add({ targets: title, scale: 1, duration: 520, delay: 350, ease: 'Back.easeOut' });

    confetti(this);
    const { mode } = this.run;
    const n = winsOn(mode);
    const first = wins() === 1 ? 'Your first win!' : `Your first win on ${modeInfo(mode).name}!`;
    this.time.delayedCall(2300, () =>
      openRunEnd(this, {
        title: '',
        color: '#ffd166',
        line: `${n === 1 ? first : `Win number ${n}`}  ·  Level ${this.run.playerLevel}  ·  ${WEAPONS[this.run.perks.weapon ?? 0].name}`,
        run: this.run,
        depth: 10,
        low: true,
        // The first time, every way out leads through it. After that only the one to the title screen does, until the hall is healed.
        detour: (quitting) => {
          if (!unlockWaiting() && !(quitting && unlocked() && !healed())) return false;
          this.scene.start('UnlockScene');
          return true;
        },
      }),
    );
  }
}
