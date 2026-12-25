// The question in front of every exit: go down, or stay? It only asks; MazeScene does the rest.
import Phaser from 'phaser';
import { play } from './sound';
import { frame, GOLD, PANEL, PIXEL_FONT, STONE, VIOLET } from './ui';

type Options = { depth: number; onGo: () => void; onStay: () => void };

const READ_MS = 350; // a swipe still on its way can't press anything

/**
 * Opens it. Either choice closes it first. A false door gets the very same card, so nothing on it may tell them apart.
 * "Go down" sits well above where the lost heroes' card (`openFriend()`) has it, so tapping from habit can't leave one behind.
 */
export function openDown(scene: Phaser.Scene, { depth, onGo, onStay }: Options) {
  const opened = performance.now(); // the scene's own clock is stopped
  const word = (y: number, msg: string, size: number, color: string) => scene.add.text(360, y, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: `${size}px`, color, fontStyle: 'bold' }).setOrigin(0.5);
  const button = (y: number, label: string, trim: number, act: () => void) => {
    const bg = frame(scene, 360, y, 420, 96, trim, STONE).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) > 30 || performance.now() - opened < READ_MS) return;
      play('tap');
      view.destroy();
      act();
    });
    return [bg, word(y, label, 44, '#e9d8ff')];
  };
  const view: Phaser.GameObjects.Container = scene.add
    .container(0, 0, [
      scene.add.rectangle(360, 640, 720, 1280, 0x07050d, 0.6).setInteractive(), // swallows taps
      frame(scene, 360, 640, 560, 392, GOLD, PANEL).setInteractive(),
      word(516, 'Go down?', 56, '#ffd166'),
      ...button(640, 'Go down', GOLD, onGo),
      ...button(754, 'Stay', VIOLET, onStay),
    ])
    .setDepth(depth);
  return () => view.destroy();
}
