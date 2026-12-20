// Starting a new run. If you hold a shortcut, this asks whether to use it; otherwise the run just begins.
import Phaser from 'phaser';
import { heldShortcut, newRun, Run, takeShortcut } from './run';
import { play } from './sound';
import { bankedShards } from './upgrades';
import { DULL, frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

type Options = {
  depth: number;
  incoming?: number; // shards that `before` is about to pay in
  before?: () => void; // runs once you've chosen, e.g. to end the saved run
  go: (run: Run) => void;
  onCancel?: () => void;
};

export function chooseStart(scene: Phaser.Scene, { depth, incoming = 0, before, go, onCancel }: Options) {
  const cut = heldShortcut();
  if (!cut) {
    before?.();
    go(newRun());
    return;
  }
  const bank = bankedShards() + incoming;
  const short = cut.cost - bank;
  const text = (y: number, msg: string, size: number, color: string, pixel = false) =>
    scene.add.text(360, y, msg, { fontFamily: pixel ? PIXEL_FONT : READ_FONT, letterSpacing: pixel ? 1 : 0, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: 540 } }).setOrigin(0.5);
  let chosen = false; // a second finger can't choose twice
  const box = (y: number, h: number, trim: number, fill: number, onTap: () => void) => {
    const bg = frame(scene, 360, y, 600, h, trim, fill).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() <= 30 && !chosen) onTap();
    });
    return bg;
  };
  const begin = (make: () => Run | null) => {
    chosen = true;
    play('tap');
    before?.();
    menu.destroy();
    go(make() ?? newRun());
  };

  const price = text(764, short > 0 ? `Costs ${cut.cost}. You need ${short} more` : `${cut.cost} of your ${bank}`, 30, short > 0 ? '#ff8a80' : '#9be8ff').setFontStyle('bold').setX(380);
  const gem = scene.add.image(380 - price.width / 2 - 28, 764, 'shard').setScale(2.8);
  const menu = scene.add.container(0, 0, [
    scene.add.rectangle(360, 640, 720, 1280, 0x0b0814, 0.88).setInteractive(), // swallows taps
    frame(scene, 360, 640, 660, 800, GOLD, PANEL).setInteractive(),
    text(310, 'Where to begin?', 54, '#ffd166', true),
    box(450, 150, VIOLET, STONE, () => begin(() => newRun())),
    text(424, 'Floor 1', 38, '#ffffff').setFontStyle('bold'),
    text(474, 'A full run, with every shard to earn', 25, '#cbbbe8'),
    box(680, 250, short > 0 ? DULL : GOLD, short > 0 ? PANEL : STONE, () => (short > 0 ? play('deny') : begin(takeShortcut))),
    text(596, `Shortcut to floor ${cut.floor}`, 38, short > 0 ? '#8f7cb3' : '#ffd166').setFontStyle('bold'),
    text(662, `${cut.cards} level-ups and ${cut.slots} spell slot${cut.slots === 1 ? '' : 's'} to start with`, 25, '#cbbbe8'),
    text(706, 'Works once. Skipped floors pay no shards', 25, '#cbbbe8'),
    gem,
    price,
    box(920, 90, VIOLET, STONE, () => {
      play('tap');
      menu.destroy();
      onCancel?.();
    }),
    text(920, 'Back', 42, '#e9d8ff', true).setFontStyle('bold'),
  ]);
  menu.setDepth(depth);
}
