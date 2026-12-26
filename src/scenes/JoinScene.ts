import Phaser from 'phaser';
import type { Found } from '../heroes';
import { introduce, Place } from '../introduce';
import { heroLesson } from '../lessons';
import { openRemembered } from '../rememberCard';
import { makeSpriteTextures } from '../sprites';

// A hero introduces themselves in the middle of a floor. It runs on top of MazeScene, which stays drawn but stands still underneath (callHero()),
// so it has tweens and a clock of its own. It only shows things, and waits for taps.

export type Joining = { who: Found; from: Place; onDone: () => void };

export class JoinScene extends Phaser.Scene {
  private joining!: Joining;

  constructor() {
    super('JoinScene');
  }

  init(data: Joining) {
    this.joining = data;
  }

  create() {
    makeSpriteTextures(this); // for &tell on a practice link, where it comes before any maze
    this.scene.bringToTop(); // a practice link adds MazeScene last
    const { who, from, onDone } = this.joining;
    introduce(this, who, 0, () => {
      openRemembered(this, heroLesson(who), 0, () => {
        this.scene.stop();
        onDone();
      });
    }, from);
  }
}
