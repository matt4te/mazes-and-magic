import Phaser from 'phaser';
import { openRelics } from '../relicMenu';
import { dealRelics, floorScene, relicInfo, takeRelic } from '../relics';
import { Run, saveRun } from '../run';
import { makeSpriteTextures } from '../sprites';
import { DULL, frame, PANEL, READ_FONT } from '../ui';

// Picks the run is owed, one after the other, before its floor is made: some relics change how a floor starts.
// The ones on offer are saved, so closing the app can't deal new ones.

export class RelicScene extends Phaser.Scene {
  private run!: Run;

  constructor() {
    super('RelicScene');
  }

  init(run: Run) {
    this.run = { ...run };
  }

  create() {
    makeSpriteTextures(this);
    this.cameras.main.setBackgroundColor(0x0b0814).fadeIn(250, 7, 5, 13);
    this.next();
  }

  private next() {
    const { run } = this;
    if (floorScene(run) !== 'RelicScene') {
      this.scene.start('MazeScene', run);
      return;
    }
    if (!run.relicDeal.length) {
      run.relicDeal = dealRelics(run.relics, run.perks);
      saveRun(run);
    }
    const view = openRelics(this, {
      deal: run.relicDeal,
      sub: 'It stays with you for the whole run',
      depth: 1,
      onPick: (key) => {
        run.log.offers.push({ floor: run.level, kind: 'relic', of: run.relicDeal, took: key });
        takeRelic(run, key);
        saveRun(run);
        this.next();
      },
    });
    if (!run.relics.length) return;
    view.add(this.add.text(360, 1112, 'You have', { fontFamily: READ_FONT, fontSize: '24px', color: '#cbbbe8' }).setOrigin(0.5));
    run.relics.forEach((key, i) => {
      const x = 360 + (i - (run.relics.length - 1) / 2) * 90;
      view.add([frame(this, x, 1178, 78, 78, DULL, PANEL), this.add.image(x, 1178, relicInfo(key).icon).setScale(3.2)]);
    });
  }
}
