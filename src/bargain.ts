// Nib's half price: the first thing you pay gold for on each floor, whoever sells it. The sums, and the tag every shop shows while you play as him.
// When it counts as used is in MazeScene (pay()).
import type Phaser from 'phaser';
import { heroInfo } from './heroes';
import { READ_FONT } from './ui';

/** undefined: you're not Nib, so no shop says a word about it. */
export type HalfPrice = 'ready' | 'used' | undefined;

/** Right-aligned at x. Nothing at all unless you're Nib. */
export function halfTag(scene: Phaser.Scene, x: number, y: number, half: HalfPrice): Phaser.GameObjects.GameObject[] {
  if (!half) return [];
  const ready = half === 'ready';
  const words = scene.add
    .text(x, y, ready ? 'Half price ready' : 'Half price used', { fontFamily: READ_FONT, fontSize: '26px', fontStyle: ready ? 'bold' : 'normal', color: ready ? heroInfo('nib').text : '#8f7cb3' })
    .setOrigin(1, 0.5);
  return [scene.add.image(x - words.width - 26, y - 1, 'nib').setScale(2.2).setAlpha(ready ? 1 : 0.45), words];
}
