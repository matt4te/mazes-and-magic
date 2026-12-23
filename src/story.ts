// Telling a story in the box at the bottom of the screen, a tap to each line.
import Phaser from 'phaser';
import { play } from './sound';
import { storyBox } from './ui';

type Telling = {
  depth: number;
  lines: string[];
  onLine?: (i: number) => void; // as each line appears
  onDone: () => void;
};

const READ_MS = 500; // taps count from here, so a double tap can't skip a line

export function tellStory(scene: Phaser.Scene, { depth, lines, onLine, onDone }: Telling) {
  const { box, words, hint } = storyBox(scene, depth);
  const all = [box, words, hint];
  for (const o of all) o.setAlpha(0);
  hint.setText('Tap to go on');
  let i = 0;
  let ready = false;
  const show = () => {
    words.setText(lines[i]).setAlpha(0);
    hint.setAlpha(0);
    scene.tweens.add({ targets: [box, words], alpha: 1, duration: 300 });
    onLine?.(i);
    scene.time.delayedCall(READ_MS, () => {
      hint.setAlpha(1);
      ready = true;
    });
  };
  const next = () => {
    if (!ready) return;
    ready = false;
    play('tap');
    if (++i < lines.length) return show();
    scene.tweens.add({ targets: all, alpha: 0, duration: 200 });
    onDone();
  };
  scene.input.on('pointerup', (_: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
    if (!over.length) next();
  });
  scene.input.keyboard?.on('keydown', next);
  show();
}
