// The card that shows a spell coming back (src/lessons.ts): who remembers it, and what it does. It waits for a tap.
import Phaser from 'phaser';
import { LIGHT, lightScale, makeLightTexture } from './dungeon';
import type { Lesson } from './lessons';
import { noteSeen } from './seen';
import { play } from './sound';
import { spellInfo } from './spells';
import { makeSpriteTextures } from './sprites';
import { frame, GOLD, iconKey, PANEL, PIXEL_FONT, READ_FONT } from './ui';

const READ_MS = 500; // until then a tap doesn't close it: it may have been meant for what came before
const TAP = 30; // a finger that moves farther than this is swiping
const ROW = 150;

/** Goes straight on if there's nothing to teach. */
export function openRemembered(scene: Phaser.Scene, lesson: Lesson | undefined, depth: number, onDone: () => void) {
  if (!lesson) return onDone();
  makeLightTexture(scene);
  makeSpriteTextures(scene);
  const { spells, line } = lesson;
  const text = (x: number, y: number, msg: string, size: number, color: string) => scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, lineSpacing: 6 });
  const shade = scene.add.rectangle(360, 640, 720, 1280, 0x07050d, 0.78).setInteractive(); // swallows taps
  const title = scene.add.text(360, 0, spells.length > 1 ? 'Spells remembered' : 'A spell remembered', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '48px', color: '#ffd166' }).setOrigin(0.5);
  const words = text(360, 0, line, 30, '#f4ecff').setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(560);
  const height = 120 + words.height + 36 + spells.length * ROW + 84;
  const top = 620 - height / 2;
  title.setY(top + 66);
  words.setY(top + 120);
  const rows = spells.flatMap((key, i) => {
    const { name, about, color, text: tint } = spellInfo(key);
    const y = top + 120 + words.height + 36 + (i + 0.5) * ROW;
    const label = text(196, 0, name, 34, tint).setFontStyle('bold');
    const does = text(196, 0, about, 25, '#cbbbe8').setWordWrapWidth(450);
    label.setY(y - (label.height + does.height + 4) / 2);
    does.setY(label.y + label.height + 4);
    return [
      scene.add.image(120, y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setScale(lightScale(90)).setAlpha(0.45),
      scene.add.image(120, y, iconKey(key)).setScale(5),
      label,
      does,
    ];
  });
  const more = text(360, top + height - 44, 'Tap to continue', 26, '#cbbbe8').setOrigin(0.5).setAlpha(0.25);
  const card = scene.add.container(0, 0, [shade, frame(scene, 360, 620, 660, height, GOLD, PANEL), title, words, ...rows, more]).setDepth(depth).setAlpha(0);
  scene.tweens.add({ targets: card, alpha: 1, duration: 250 });
  play('runeGlow');
  noteSeen(...spells.map((s) => `spell:${s}` as const));

  let lit = false;
  let pressed = false;
  const timer = scene.time.delayedCall(READ_MS, () => {
    lit = true;
    more.setAlpha(1);
  });
  const close = () => {
    if (!lit) return;
    lit = false;
    timer.remove();
    scene.input.keyboard?.off('keydown', close);
    play('tap');
    card.destroy();
    onDone();
  };
  shade.on('pointerdown', () => (pressed = lit));
  shade.on('pointerup', (p: Phaser.Input.Pointer) => {
    if (pressed && p.getDistance() < TAP) close();
    pressed = false;
  });
  scene.input.keyboard?.on('keydown', close);
}
