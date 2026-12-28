// Starting a new run. The first time, this asks for the difficulty level; otherwise the run just begins.
// It's saved before `go` is called, so closing the app during the opening story can't lose it.
import Phaser from 'phaser';
import { named, foeOf } from './battle';
import { bonusHero } from './bonus';
import { modeInfo } from './difficulty';
import { openModes } from './modeMenu';
import { modeAsked, newRun, Run, saveRun, shardsEarned } from './run';
import { play } from './sound';
import { frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

type Options = {
  depth: number;
  before?: () => void; // runs once you've chosen, e.g. to end the saved run
  go: (run: Run) => void;
  onCancel?: () => void;
};

export function chooseStart(scene: Phaser.Scene, { depth, before, go, onCancel }: Options) {
  const begin = () => {
    const lucky = bonusHero(); // the one you were shown: `before` may end a run, and that moves it on
    before?.();
    const run = newRun(undefined, undefined, lucky);
    saveRun(run);
    go(run);
  };
  // The first time, it asks for the difficulty level too. Someone new could easily miss it in Settings.
  if (modeAsked()) return begin();
  openModes(scene, { depth, title: 'How hard?', onPick: begin, onCancel });
}

type DeepOptions = { run: Run; depth: number; onContinue: () => void; onNew: () => void; onCancel: () => void };

/** For a saved `deep` run: carry on with it, or end it and start again, which takes a second tap. */
export function chooseDeep(scene: Phaser.Scene, { run, depth, onContinue, onNew, onCancel }: DeepOptions) {
  const text = (y: number, msg: string, size: number, color: string, pixel = false) =>
    scene.add.text(360, y, msg, { fontFamily: pixel ? PIXEL_FONT : READ_FONT, letterSpacing: pixel ? 1 : 0, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: 540 } }).setOrigin(0.5);
  let chosen = false;
  const box = (y: number, h: number, trim: number, onTap: () => void) => {
    const bg = frame(scene, 360, y, 600, h, trim, STONE).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > 30 || chosen) return;
      play('tap');
      onTap();
    });
    return bg;
  };
  const leave = (go: () => void) => {
    chosen = true;
    menu.destroy();
    go();
  };
  const shards = shardsEarned(run);
  const again = text(724, 'New run', 38, '#e9d8ff').setFontStyle('bold');
  const pays = `Ends this one, which pays its ${shards} shard${shards === 1 ? '' : 's'}`;
  let sure = false;
  const menu = scene.add.container(0, 0, [
    scene.add.rectangle(360, 640, 720, 1280, 0x0b0814, 0.88).setInteractive(), // swallows taps
    frame(scene, 360, 640, 660, 700, VIOLET, PANEL).setInteractive(),
    text(362, 'The Waking Dark', 54, '#cfdcff', true),
    box(540, 150, GOLD, () => leave(onContinue)),
    text(514, run.atBoss && foeOf(run) ? `Face ${named(foeOf(run)!).replace(/^The/, 'the')}` : `Continue: floor ${run.level}`, 38, '#ffd166').setFontStyle('bold'),
    text(564, `Level ${run.playerLevel}  ·  ${modeInfo(run.mode).name}`, 25, '#cbbbe8'),
    box(750, 150, VIOLET, () => {
      if (sure) return leave(onNew);
      sure = true;
      again.setText('End saved run?').setColor('#ff8a80');
    }),
    again,
    text(774, pays, 25, '#cbbbe8'),
    box(905, 90, VIOLET, () => leave(onCancel)),
    text(905, 'Back', 42, '#e9d8ff', true).setFontStyle('bold'),
  ]);
  menu.setDepth(depth);
}
