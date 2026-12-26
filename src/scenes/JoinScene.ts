import Phaser from 'phaser';
import type { DeedHero } from '../deeds';
import { introduce, Place } from '../introduce';

// A hero introduces themselves in the middle of a floor. It runs on top of MazeScene, which stays drawn but stands still underneath (callHero()),
// so it has tweens and a clock of its own. It only shows things, and waits for a tap.

export type Joining = { who: DeedHero; from: Place; onDone: () => void };

export class JoinScene extends Phaser.Scene {
  private joining!: Joining;

  constructor() {
    super('JoinScene');
  }

  init(data: Joining) {
    this.joining = data;
  }

  create() {
    this.scene.bringToTop(); // a practice link adds MazeScene last
    const { who, from, onDone } = this.joining;
    introduce(this, who, 0, () => {
      this.scene.stop();
      onDone();
    }, from);
  }
}
