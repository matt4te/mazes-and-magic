// The Settings panel on the title screen: difficulty, run history, backup, starting over, music, sound and screen shake.
import Phaser from 'phaser';
import { openBackup, openStartOver } from './backup';
import { modeInfo } from './difficulty';
import { openHistory } from './historyPage';
import { isKept } from './keep';
import { shakeLabel, toggleShake } from './juice';
import { openModes } from './modeMenu';
import { musicLabel, toggleMusic } from './music';
import { chosenMode, Run } from './run';
import { play, soundLabel, toggleSound } from './sound';
import { frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

type Options = {
  depth: number;
  saved?: Run; // a run in progress, which keeps its own difficulty level
  onMode: () => void; // the level was changed
  onRestored: () => void; // a backup code replaced your progress
  onClose: () => void;
};

export function openSettings(scene: Phaser.Scene, options: Options) {
  const { depth, saved, onMode, onRestored, onClose } = options;
  const row = (y: number, label: string, onTap: () => void, trim = VIOLET) => {
    const bg = frame(scene, 360, y, 560, 88, trim, STONE).press();
    const text = scene.add.text(360, y, label, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '40px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() <= 30) onTap();
    });
    return { bg, text };
  };
  const go = (to: () => void) => () => {
    play('tap');
    menu.destroy();
    to();
  };
  const toggle = (y: number, label: () => string, flip: () => void) => {
    const r = row(y, label(), () => {
      flip();
      r.text.setText(label());
    });
    return r;
  };
  const back = () => openSettings(scene, options);

  const { name, text } = modeInfo(chosenMode());
  const level = row(351, `Difficulty: ${name}`, go(() => openModes(scene, {
    depth,
    title: 'Difficulty',
    saved,
    onPick: () => {
      onMode();
      back();
    },
    onCancel: back,
  })), GOLD);
  level.text.setFontFamily(READ_FONT).setLetterSpacing(0).setColor(text); // small pixel letters make its C an O
  level.text.setScale(Math.min(1, 520 / level.text.width));
  const rows = [
    level,
    row(449, 'Run history', go(() => openHistory(scene, { depth, onClose: back }))),
    row(547, 'Backup', () => {
      play('tap');
      // The panel is part of the page, on top of the game, so nothing here may hear taps meant for it.
      scene.input.enabled = false;
      openBackup((restored) => {
        setTimeout(() => (scene.input.enabled = true), 100);
        if (restored) onRestored();
      });
    }),
    row(645, 'Start over', () => {
      play('tap');
      scene.input.enabled = false; // as above
      openStartOver(() => setTimeout(() => (scene.input.enabled = true), 100));
    }),
    toggle(785, musicLabel, toggleMusic),
    toggle(883, soundLabel, toggleSound),
    toggle(981, shakeLabel, () => toggleShake(scene)),
    row(1095, 'Back', go(onClose)),
  ];
  const menu = scene.add.container(0, 0, [
    scene.add.rectangle(360, 640, 720, 1280, 0x0b0814, 0.88).setInteractive(), // swallows taps
    frame(scene, 360, 673, 660, 984, GOLD, PANEL).setInteractive(),
    scene.add.text(360, 245, 'Settings', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '56px', color: '#ffd166' }).setOrigin(0.5),
    scene.add.text(360, 715, isKept() ? 'This device keeps your saves safe' : 'This device might clear your saves. Keep a backup code', { fontFamily: READ_FONT, fontSize: '23px', color: isKept() ? '#9be8a8' : '#ffd166' }).setOrigin(0.5),
    ...rows.flatMap((r) => [r.bg, r.text]),
  ]).setDepth(depth);
}
