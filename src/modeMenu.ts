// The panel that picks the difficulty level: the three of them, and a line on each. A tap on one picks it.
import Phaser from 'phaser';
import { Mode, modeInfo, MODES } from './difficulty';
import { chooseMode, chosenMode, modeOpen, Run } from './run';
import { play } from './sound';
import { DULL, frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';
import { unlocked } from './unlock';

type Options = {
  depth: number;
  title: string;
  saved?: Run; // a run in progress, which keeps its own level
  onPick: (mode: Mode) => void;
  onCancel?: () => void;
};

const TIMES: Record<Mode, string> = { chilling: 'Three quarters of the shards', gaming: 'The usual shards', locking: 'One and a half times the shards' };

export function openModes(scene: Phaser.Scene, { depth, title, saved, onPick, onCancel }: Options) {
  const text = (y: number, msg: string, size: number, color: string, pixel = false) =>
    scene.add.text(360, y, msg, { fontFamily: pixel ? PIXEL_FONT : READ_FONT, letterSpacing: pixel ? 1 : 0, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: 530 } }).setOrigin(0.5);
  let chosen = false; // a second finger can't choose twice
  const box = (y: number, h: number, trim: number, fill: number, onTap: () => void) => {
    const bg = frame(scene, 360, y, 600, h, trim, fill).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() <= 30 && !chosen) onTap();
    });
    return bg;
  };
  const leave = (go?: () => void) => {
    chosen = true;
    play('tap');
    menu.destroy();
    go?.();
  };

  const now = chosenMode();
  const rows = MODES.flatMap((m, i) => {
    const y = 440 + i * 200;
    const open = modeOpen(m.key);
    const on = m.key === now;
    const bg = box(y, 184, on ? m.color : DULL, on ? STONE : PANEL, () => {
      if (!open) return play('deny');
      leave(() => {
        chooseMode(m.key);
        onPick(m.key);
      });
    });
    if (on) bg.look({ heavy: true });
    if (!open) {
      // Nothing may hint at how it opens before there's anything to know about.
      const name = text(y - 26, m.name, 38, '#8f7cb3').setFontStyle('bold');
      return [bg, name.setX(380), padlock(scene, 380 - name.width / 2 - 34, y - 26), text(y + 30, unlocked() ? 'Beat the Waking Dark to open it' : 'Not yet', 26, '#8f7cb3')];
    }
    return [bg, text(y - 54, m.name, 36, m.text).setFontStyle('bold'), text(y + 4, m.about, 23, '#e9d8ff'), text(y + 60, TIMES[m.key], 24, '#9be8ff')];
  });
  const note = saved ? `Your saved run stays on ${modeInfo(saved.mode).name}` : 'You can change it for each new run';
  const menu = scene.add.container(0, 0, [
    scene.add.rectangle(360, 640, 720, 1280, 0x0b0814, 0.88).setInteractive(), // swallows taps
    frame(scene, 360, 640, 660, 900, GOLD, PANEL).setInteractive(),
    text(252, title, 54, '#ffd166', true),
    text(308, note, 25, '#cbbbe8'),
    ...rows,
    box(1010, 90, VIOLET, STONE, () => leave(onCancel)),
    text(1010, 'Back', 42, '#e9d8ff', true).setFontStyle('bold'),
  ]);
  menu.setDepth(depth);
}

function padlock(scene: Phaser.Scene, x: number, y: number) {
  const g = scene.add.graphics({ x, y });
  g.lineStyle(5, 0x8f7cb3).strokeRoundedRect(-9, -18, 18, 24, 8);
  g.fillStyle(0x8f7cb3).fillRect(-15, -4, 30, 22);
  g.fillStyle(0x1d1630).fillRect(-3, 3, 6, 9);
  return g;
}
