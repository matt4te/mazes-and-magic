import Phaser from 'phaser';
import { Calling, callingInfo, callingRank, dealCallings, newCalling } from '../calling';
import { loggedRuns } from '../history';
import { floorScene } from '../relics';
import { rememberedClasses } from '../remembered';
import { Run, saveRun } from '../run';
import { noteSeen } from '../seen';
import { play } from '../sound';
import { makeSpriteTextures } from '../sprites';
import { frame, PIXEL_FONT, READ_FONT, STONE } from '../ui';

// Where you pick your class (src/calling.ts), before the first floor is made. Those on offer are saved, so closing the app can't deal new ones.

export class ClassScene extends Phaser.Scene {
  private run!: Run;

  constructor() {
    super('ClassScene');
  }

  init(run: Run) {
    this.run = { ...run, calling: { ...run.calling } };
  }

  create() {
    makeSpriteTextures(this);
    this.cameras.main.setBackgroundColor(0x0b0814).fadeIn(250, 7, 5, 13);
    const { run } = this;
    if (!run.calling.deal.length) {
      run.calling.deal = dealCallings(loggedRuns().map((e) => e.calling), rememberedClasses());
      saveRun(run);
    }
    const { deal } = run.calling;
    if (!deal.length) {
      // You know none: the run is from when everyone could pick.
      run.calling = newCalling(false);
      saveRun(run);
      this.scene.start(floorScene(run), run);
      return;
    }
    noteSeen(...deal.map((key) => `class:${key}` as const));
    const text = (x: number, y: number, msg: string, size: number, color: string) => this.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color }).setOrigin(0, 0.5);
    this.add.text(360, 120, 'Choose a class', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '76px', color: '#ffd166' }).setOrigin(0.5);
    text(360, 192, 'How will you play this run?', 28, '#cbbbe8').setOrigin(0.5);
    const rank = callingRank(run.level) - 1;
    deal.forEach((key, i) => {
      const c = callingInfo(key);
      const y = 702 + (i - (deal.length - 1) / 2) * 312;
      frame(this, 360, y, 660, 292, c.color, STONE).press().on('pointerup', (p: Phaser.Input.Pointer) => {
        if (p.getDistance() < 30) this.take(key);
      });
      this.add.image(112, y, c.icon).setScale(7);
      const name = text(196, 0, c.name, 38, c.text).setFontStyle('bold').setOrigin(0, 0);
      const maze = text(196, 0, c.maze[rank], 26, '#e9d8ff').setOrigin(0, 0).setWordWrapWidth(470);
      const boss = text(196, 0, `Boss fights: ${c.boss[rank]}`, 26, '#ffb3a8').setOrigin(0, 0).setWordWrapWidth(470);
      // The three together sit in the middle of the card.
      name.setY(y - (name.height + maze.height + boss.height + 22) / 2);
      maze.setY(name.y + name.height + 8);
      boss.setY(maze.y + maze.height + 14);
    });
    text(360, 1212, 'It grows after the bosses on floors 3 and 9', 25, '#cbbbe8').setOrigin(0.5);
  }

  private take(key: Calling) {
    const { run } = this;
    if (!run.calling.owed) return; // a second tap
    run.log.offers.push({ floor: run.level, kind: 'class', of: run.calling.deal, took: key });
    run.calling = { ...run.calling, key, owed: false, deal: [] };
    saveRun(run);
    play('levelUp');
    this.scene.start(floorScene(run), run);
  }
}
