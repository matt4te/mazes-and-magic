import Phaser from 'phaser';
import { BossKey, named } from '../battle';
import { Act } from '../act';
import { makeLightTexture } from '../dungeon';
import { aftermath } from '../firstWins';
import { paintRoom } from '../homeArt';
import { study, village, walkHome } from '../homecoming';
import { studiedLine } from '../homeLines';
import { clearStop } from '../juice';
import { playMusic } from '../music';
import { bossLesson } from '../lessons';
import { openRemembered } from '../rememberCard';
import type { Run, Shortcut } from '../run';
import { openRunEnd } from '../runEnd';
import { play } from '../sound';
import { makeSpriteTextures } from '../sprites';
import { tellStory } from '../story';
import { paintLantern, paintVale } from '../storyArt';
import { heroLook } from '../unlock';

// After your first win over a boss: the village that night as you walk home, with a line about what changed, a night of reading by your fire, the spells that brings back, and then the screen that ends the run.
// The run is paid and over before this starts (reward() in BattleScene), so closing the game here loses nothing.

export type Aftermath = { run: Run; boss: BossKey; shortcut: Shortcut | null };

const DEPTH_ART = 1;
const DEPTH_WORDS = 4;
const DEPTH_MENU = 10;
const TURN_MS = 260; // each half of the dip into your room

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
    makeSpriteTextures(this);
    makeLightTexture(this);
    paintVale(this, 'night');
    paintLantern(this);
    paintRoom(this);
    this.cameras.main.setBackgroundColor(0x14101f).fadeIn(700, 7, 5, 13);
    const look = heroLook(run.hero);
    const way = new Act(this, DEPTH_ART);
    village(way);
    walkHome(way, look, 1000);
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
    const dip = this.add.rectangle(360, 640, 720, 1280, 0x14101f).setDepth(DEPTH_WORDS - 0.1).setAlpha(0);
    const indoors = () => {
      way.clear();
      study(new Act(this, DEPTH_ART), look);
      this.tweens.add({ targets: dip, alpha: 0, duration: TURN_MS });
      tellStory(this, { depth: DEPTH_WORDS, lines: [studiedLine()], onDone: () => openRemembered(this, bossLesson(boss), DEPTH_MENU, end) });
    };
    tellStory(this, {
      depth: DEPTH_WORDS,
      lines: [aftermath(boss)],
      onDone: () => this.tweens.add({ targets: dip, alpha: 1, duration: TURN_MS, onComplete: indoors }),
    });
  }
}
