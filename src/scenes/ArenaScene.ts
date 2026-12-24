import { ARENA_HEARTS, ARENA_PRIZES, arenaFight } from '../arena';
import { quitToTitle } from '../practice';
import { fightPerks, Run } from '../run';
import { play } from '../sound';
import { spellInfo } from '../spells';
import { stopMusic } from '../music';
import { frame, GOLD, iconKey, PANEL, STONE } from '../ui';
import { BattleScene } from './BattleScene';

// The colosseum: a boss fight against ordinary monsters, one after another (src/arena.ts). It runs on top of MazeScene,
// which is paused underneath and owns the stakes, so nothing here saves, ends the run or pays anything.

/** `spells` are the ones you may use. */
export type ArenaRun = Run & { hearts: number; onDone: (won: boolean) => void };

const DEPTH_INTRO = 100;

export class ArenaScene extends BattleScene {
  private onDone!: (won: boolean) => void;

  constructor() {
    super('ArenaScene');
  }

  init(data: ArenaRun) {
    super.init({ ...data, picks: 0, slotPicks: 0, battle: undefined, potion: false });
    this.onDone = data.onDone;
  }

  create() {
    this.scene.bringToTop(); // a practice link adds MazeScene last
    super.create();
    this.cameras.main.setBackgroundColor(0x07050d); // so the maze doesn't show at the edges when the screen shakes
  }

  protected makeBattle() {
    return arenaFight(this.run.level, this.run.hearts, this.run.playerLevel, fightPerks(this.run));
  }

  protected save() {}
  protected lose() {}
  protected count() {}

  protected reward() {
    return undefined;
  }

  protected place() {
    return 'arena' as const;
  }

  protected opening() {
    return '"FIGHT! FIGHT! FIGHT!"';
  }

  protected voice() {
    return 'roar' as const;
  }

  protected quit() {
    this.scene.stop('MazeScene');
    quitToTitle(this);
  }

  protected pauseNote() {
    return 'Leaving now counts as losing.';
  }

  // Before the first blow: what you've walked into, and what you have to fight with.
  protected chooseCards() {
    play('roar');
    const text = (y: number, msg: string, size: number, color: string) => this.label(360, y, msg, size, color).setWordWrapWidth(580);
    const { spells } = this.run;
    const icons = spells.flatMap(({ key }, i) => {
      const x = 360 + (i - (spells.length - 1) / 2) * 190;
      const { name, color, text: tint } = spellInfo(key);
      return [frame(this, x, 690, 174, 150, color, STONE), this.add.image(x, 670, iconKey(key)).setScale(4), this.label(x, 736, name, 26, tint).setFontStyle('bold')];
    });
    const lost = Math.min(ARENA_HEARTS, this.run.hearts - 1);
    const panel = this.add
      .container(0, 0, [
        this.add.rectangle(360, 640, 720, 1280, 0x07050d, 0.7).setInteractive(), // swallows taps
        frame(this, 360, 650, 660, 780, GOLD, PANEL),
        this.label(360, 330, 'The colosseum', 56, '#ffd166', true),
        text(440, 'It was a trap! The door slams shut, and a crowd roars for blood. Beat every monster they send out, one after another.', 28, '#e9d8ff'),
        text(565, 'You may only use', 27, '#cbbbe8'),
        ...icons,
        text(810, `Win: take ${ARENA_PRIZES} of the treasures`, 30, '#ffd166').setFontStyle('bold'),
        text(855, lost > 0 ? `Lose: ${lost} heart${lost === 1 ? '' : 's'}, but not your run` : "Lose: nothing but your pride, on your last heart", 28, '#ff8a9a').setFontStyle('bold'),
        this.menuButton(360, 960, 420, 100, 'Fight!', 44, () => {
          panel.destroy();
          this.begin();
        }),
      ])
      .setDepth(DEPTH_INTRO);
  }

  protected finish() {
    const won = this.b!.hp > 0;
    stopMusic();
    if (won) {
      play('victory');
      play('roar');
    }
    const leave = () => {
      this.scene.resume('MazeScene');
      this.scene.stop();
      this.onDone(won);
    };
    if (won) this.showEnd('The crowd goes wild!', '#ffd166', `You beat them all.\nTake ${ARENA_PRIZES} of the treasures!`, [['Claim them', leave]]);
    else this.showEnd('Thrown out!', '#ff8a80', 'The crowd has had its fun.\nNo treasure for you.', [['Continue', leave]]);
  }
}
