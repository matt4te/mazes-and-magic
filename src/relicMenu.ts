// Where you pick one of three or four relics (src/relics.ts). It looks like the level-up cards.
import Phaser from 'phaser';
import { Relic, relicInfo } from './relics';
import { play } from './sound';
import { frame, PIXEL_FONT, READ_FONT, STONE } from './ui';
import { noteSeen } from './seen';

type Options = { deal: Relic[]; sub: string; depth: number; onPick: (key: Relic) => void };

/** It closes itself before calling onPick. */
export function openRelics(scene: Phaser.Scene, { deal, sub, depth, onPick }: Options) {
  noteSeen(...deal.map((key) => `relic:${key}` as const));
  const text = (x: number, y: number, msg: string, size: number, color: string) => scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color }).setOrigin(0, 0.5);
  const parts: Phaser.GameObjects.GameObject[] = [
    scene.add.rectangle(360, 640, 720, 1280, 0x0b0814, 0.93).setInteractive(), // swallows taps
    scene.add.text(360, 190, 'Choose a relic', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '76px', color: '#ffd166' }).setOrigin(0.5),
    text(360, 265, sub, 28, '#cbbbe8').setOrigin(0.5),
  ];
  // Four have to end above the relics you hold.
  const [top, step, h] = deal.length > 3 ? [394, 198, 182] : [445, 226, 208];
  deal.forEach((key, i) => {
    const r = relicInfo(key);
    const y = top + i * step;
    const bg = frame(scene, 360, y, 640, h, r.color, STONE).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() >= 30 || !view.active) return;
      play('levelUp');
      view.destroy();
      onPick(key);
    });
    parts.push(bg, scene.add.image(112, y, r.icon).setScale(5), text(172, y - 48, r.name, 38, r.text).setFontStyle('bold'), text(172, y + 24, r.about, 27, '#e9d8ff').setWordWrapWidth(480));
  });
  const view = scene.add.container(0, 0, parts).setDepth(depth);
  return view;
}
