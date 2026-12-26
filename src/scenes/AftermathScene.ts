import Phaser from 'phaser';
import { BossKey, named } from '../battle';
import { LIGHT, lightScale, makeLightTexture } from '../dungeon';
import { aftermath } from '../firstWins';
import { clearStop } from '../juice';
import { playMusic } from '../music';
import { bossLesson } from '../lessons';
import { openRemembered } from '../rememberCard';
import type { Run, Shortcut } from '../run';
import { openRunEnd } from '../runEnd';
import { play } from '../sound';
import { tellStory } from '../story';
import { LIT_WINDOWS, paintVale, VALE_NIGHT } from '../storyArt';
import { TITLE_PX } from '../titleArt';

// After your first win over a boss: the village that night, a line about what changed, the spells it brings back, and then the screen that ends the run.
// The run is paid and over before this starts (reward() in BattleScene), so closing the game here loses nothing.

export type Aftermath = { run: Run; boss: BossKey; shortcut: Shortcut | null };

const DEPTH_WORDS = 4;
const DEPTH_MENU = 10;

export class AftermathScene extends Phaser.Scene {
  private won!: Aftermath;

  constructor() {
    super('AftermathScene');
  }

  init(data: Aftermath) {
    this.won = data;
  }

  create() {
    const { run, boss, shortcut } = this.won;
    clearStop(this);
    makeLightTexture(this);
    paintVale(this, 'night');
    this.cameras.main.setBackgroundColor(0x14101f).fadeIn(700, 7, 5, 13);
    this.add.image(0, 0, VALE_NIGHT).setOrigin(0).setScale(TITLE_PX);
    for (const w of LIT_WINDOWS) {
      const glow = this.add.image(w.x * TITLE_PX, w.y * TITLE_PX, LIGHT).setScale(lightScale(110)).setTint(0xffa040).setAlpha(0.32).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: glow, alpha: 0.42, duration: 170 + Math.random() * 120, yoyo: true, repeat: -1 });
    }
    play('victory');
    this.time.delayedCall(1800, () => playMusic('title'));

    const end = () =>
      openRunEnd(this, {
        title: 'Victory!',
        color: '#ffd166',
        line: `Your first win over ${named(boss).replace(/^The/, 'the')}${shortcut ? `\nends the run, with a shortcut to floor ${shortcut.floor}!` : ' ends the run.'}`,
        run,
        depth: DEPTH_MENU,
      });
    tellStory(this, {
      depth: DEPTH_WORDS,
      lines: [aftermath(boss)],
      onDone: () => openRemembered(this, bossLesson(boss), DEPTH_MENU, end),
    });
  }
}
