// Where you pick your spirit pet (src/spirit.ts). It looks like the level-up cards.
import Phaser from 'phaser';
import { play } from './sound';
import { Spirit, spiritFrame, SPIRITS } from './spirit';
import { frame, PIXEL_FONT, READ_FONT, STONE } from './ui';
import { noteSeen } from './seen';

/** It closes itself before calling onPick. */
export function openSpirits(scene: Phaser.Scene, depth: number, onPick: (key: Spirit) => void) {
  noteSeen(...SPIRITS.map((s) => `spirit:${s.key}` as const));
  const text = (x: number, y: number, msg: string, size: number, color: string) => scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color }).setOrigin(0, 0.5);
  const parts: Phaser.GameObjects.GameObject[] = [
    scene.add.rectangle(360, 640, 720, 1280, 0x0b0814, 0.93).setInteractive(), // swallows taps
    scene.add.text(360, 170, 'Your spirit pet', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '76px', color: '#ffd166' }).setOrigin(0.5),
    text(360, 260, 'It takes over monsters for you, and fights bosses itself.\nIt stays as long as you hold Possess', 27, '#cbbbe8').setOrigin(0.5).setAlign('center'),
  ];
  const pets = SPIRITS.map((s, i) => {
    const y = 455 + i * 286;
    const bg = frame(scene, 360, y, 640, 268, s.color, STONE).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() >= 30 || !view.active) return;
      play('tame');
      view.destroy();
      onPick(s.key);
    });
    const img = scene.add.image(124, y, s.key).setScale(8);
    parts.push(
      bg,
      img,
      text(212, y - 96, s.name, 40, s.text).setFontStyle('bold'),
      text(212, y - 26, `Maze: ${s.maze}`, 25, '#e9d8ff').setWordWrapWidth(445),
      text(212, y + 70, `Battle: ${s.battle}`, 25, '#ffb3a8').setWordWrapWidth(445),
    );
    return { img, key: s.key, late: i * 700 };
  });
  // Off the frames rather than a tween, since the maze stops its tweens while a menu is open.
  const stir = (time: number) => pets.forEach(({ img, key, late }) => img.setTexture(spiritFrame(key, time + late)));
  scene.events.on('update', stir);
  const view = scene.add.container(0, 0, parts).setDepth(depth);
  view.once('destroy', () => scene.events.off('update', stir));
  return view;
}
