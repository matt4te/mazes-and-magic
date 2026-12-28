// The card that shows a spell or a class coming back (src/lessons.ts): who remembers it, and what it does. It waits for a tap.
import Phaser from 'phaser';
import { LIGHT, lightScale, makeLightTexture } from './dungeon';
import { callingInfo } from './calling';
import type { Lesson } from './lessons';
import { noteSeen, SeenKey } from './seen';
import { play } from './sound';
import { spellInfo } from './spells';
import { makeSpriteTextures } from './sprites';
import { frame, GOLD, iconKey, PANEL, PIXEL_FONT, READ_FONT } from './ui';

const READ_MS = 500; // until then a tap doesn't close it: it may have been meant for what came before
const TAP = 30; // a finger that moves farther than this is swiping
const ROW = 150;

type Item = { seen: SeenKey; name: string; about: string; color: number; text: string; icon: string };

/** The spells, and then the classes. Goes straight on if there's nothing to teach. */
export function openRemembered(scene: Phaser.Scene, lesson: Lesson | undefined, depth: number, onDone: () => void) {
  if (!lesson) return onDone();
  const { spells, line, classes } = lesson;
  const one = spells.length === 1;
  const learn = () => {
    if (!classes) return onDone();
    const items = classes.keys.map((key): Item => ({ ...callingInfo(key), about: callingInfo(key).maze[0], seen: `class:${key}` }));
    openCard(scene, items.length > 1 ? 'Classes remembered' : 'A class remembered', classes.line, items, depth, onDone);
  };
  openCard(scene, one ? 'A spell remembered' : 'Spells remembered', line, spells.map((key): Item => ({ ...spellInfo(key), icon: iconKey(key), seen: `spell:${key}` })), depth, learn);
}

function openCard(scene: Phaser.Scene, heading: string, line: string, items: Item[], depth: number, onDone: () => void) {
  makeLightTexture(scene);
  makeSpriteTextures(scene);
  const text = (x: number, y: number, msg: string, size: number, color: string) => scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, lineSpacing: 6 });
  const shade = scene.add.rectangle(360, 640, 720, 1280, 0x07050d, 0.78).setInteractive(); // swallows taps
  const title = scene.add.text(360, 0, heading, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '48px', color: '#ffd166' }).setOrigin(0.5);
  const words = text(360, 0, line, 30, '#f4ecff').setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(560);
  const height = 120 + words.height + 36 + items.length * ROW + 84;
  const top = 620 - height / 2;
  title.setY(top + 66);
  words.setY(top + 120);
  const rows = items.flatMap(({ name, about, color, text: tint, icon }, i) => {
    const y = top + 120 + words.height + 36 + (i + 0.5) * ROW;
    const label = text(196, 0, name, 34, tint).setFontStyle('bold');
    const does = text(196, 0, about, 25, '#cbbbe8').setWordWrapWidth(450);
    label.setY(y - (label.height + does.height + 4) / 2);
    does.setY(label.y + label.height + 4);
    return [
      scene.add.image(120, y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setScale(lightScale(90)).setAlpha(0.45),
      scene.add.image(120, y, icon).setScale(5),
      label,
      does,
    ];
  });
  const more = text(360, top + height - 44, 'Tap to continue', 26, '#cbbbe8').setOrigin(0.5).setAlpha(0.25);
  const card = scene.add.container(0, 0, [shade, frame(scene, 360, 620, 660, height, GOLD, PANEL), title, words, ...rows, more]).setDepth(depth).setAlpha(0);
  scene.tweens.add({ targets: card, alpha: 1, duration: 250 });
  play('runeGlow');
  noteSeen(...items.map((o) => o.seen));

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
