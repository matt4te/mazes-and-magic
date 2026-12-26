// The open vault: choose one of its prizes. It only asks: the scene gives you what you take.
import Phaser from 'phaser';
import { play } from './sound';
import { frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE } from './ui';
import { PrizeKey, prizeInfo } from './vault';
import { noteSeen } from './seen';

type Options = {
  offers: PrizeKey[];
  say: string;
  depth: number;
  onTake: (key: PrizeKey) => void; // it has closed itself by then
};

/** There's no way out but to take something, so a prize can't be lost by a stray tap. */
export function openVault(scene: Phaser.Scene, { offers, say, depth, onTake }: Options) {
  noteSeen(...offers.map((key) => `prize:${key}` as const));
  const text = (x: number, y: number, msg: string, size: number, color: string) => scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color }).setOrigin(0, 0.5);
  const tall = 235 + offers.length * 180;
  const rows = offers.flatMap((key, i) => {
    const p = prizeInfo(key);
    const y = 520 + i * 180;
    const bg = frame(scene, 360, y, 600, 164, p.color, STONE).press();
    bg.on('pointerup', (at: Phaser.Input.Pointer) => {
      if (at.getDistance() > 30) return; // the end of a swipe, not a tap
      play('tap');
      menu.destroy();
      onTake(key);
    });
    return [bg, scene.add.image(122, y, p.icon).setScale(5), text(190, y - 34, p.name, 34, p.text).setFontStyle('bold'), text(190, y + 26, p.about, 25, '#e9d8ff').setWordWrapWidth(440)];
  });
  const chest = scene.add.image(140, 330, 'vaultOpen').setScale(8);
  const menu: Phaser.GameObjects.Container = scene.add
    .container(0, 0, [
      scene.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(), // swallows taps
      frame(scene, 360, 230 + tall / 2, 660, tall, GOLD, PANEL).setInteractive(),
      chest,
      scene.add.text(230, 295, 'The vault', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '50px', color: '#ffd166', fontStyle: 'bold' }).setOrigin(0, 0.5),
      text(230, 365, say, 28, '#e9d8ff'),
      ...rows,
    ])
    .setDepth(depth);
}
