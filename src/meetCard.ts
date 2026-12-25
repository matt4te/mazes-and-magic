// The card that stops the game the first time you meet something (src/bestiary.ts): a picture, a name and one line.
// It only shows things. The scene stops itself, calls tick() every frame, and carries on in onClose.
import Phaser from 'phaser';
import { MeetKey, meetingInfo, noteMet } from './bestiary';
import { LIGHT, lightScale } from './dungeon';
import { play } from './sound';
import { glassKey, savedHero } from './sprites';
import { DULL, frame, GOLD, headingFont, PANEL, READ_FONT } from './ui';

const READ_MS = 500; // until then a tap doesn't close it: it may have been meant for the game
const TAP = 30; // a finger that moves farther than this is swiping

/** `sprite`: the one you're looking at, when that varies. `glow`: a light behind it. */
export type Met = { key: MeetKey; sprite?: string; glow?: number };

export type MeetCard = {
  readonly lit: boolean; // it's been up long enough to be read, so a tap closes it
  tick: (time: number) => void;
  tap: () => void; // for keys
};

// Wrapped so the lines are about as long as each other, and no word is left alone on the last.
function sentence(scene: Phaser.Scene, x: number, y: number, msg: string) {
  let width = 590;
  const text = scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: '31px', color: '#f4ecff', align: 'center', lineSpacing: 8, wordWrap: { width } }).setOrigin(0.5);
  const lines = text.getWrappedText().length;
  while (width > 300 && text.setWordWrapWidth(width - 20).getWrappedText().length === lines) width -= 20;
  return text.setWordWrapWidth(width);
}

/** Shows them one after the other. Each counts as met once you close it. */
export function openMeetings(scene: Phaser.Scene, all: Met[], depth: number, onClose: () => void): MeetCard {
  let at = 0;
  let since = -1; // when this one opened, from the first frame that shows it
  let lit = false;
  let pressed = false;
  let card: Phaser.GameObjects.Container;
  let more: Phaser.GameObjects.Text;

  const show = () => {
    const { key, sprite, glow } = all[at];
    const info = meetingInfo(key);
    const color = Phaser.Display.Color.HexStringToColor(info.text).color;
    since = -1;
    lit = pressed = false;
    const shade = scene.add.rectangle(360, 640, 720, 1280, 0x07050d, 0.78).setInteractive(); // swallows taps
    shade.on('pointerdown', () => (pressed = lit));
    shade.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (pressed && p.getDistance() < TAP) next();
      pressed = false;
    });
    const height = info.line ? 640 : 520;
    const top = 610 - height / 2;
    const picture = scene.add.image(360, top + 190, sprite ?? (info.sprite === 'glass' ? glassKey(savedHero()) : info.sprite));
    picture.setScale(Math.floor(250 / picture.width)); // whole numbers, so every art pixel is the same size
    const name = scene.add.text(360, top + 376, info.name, { ...headingFont(info.name), fontSize: '60px', color: info.text, fontStyle: 'bold' }).setOrigin(0.5);
    more = scene.add.text(360, top + height - 44, 'Tap to continue', { fontFamily: READ_FONT, fontSize: '26px', color: '#cbbbe8' }).setOrigin(0.5).setAlpha(0.25);
    card = scene.add
      .container(0, 0, [
        shade,
        frame(scene, 360, 610, 640, height, info.deep ? DULL : GOLD, PANEL),
        scene.add.image(picture.x, picture.y, LIGHT).setBlendMode(Phaser.BlendModes.ADD).setTint(glow ?? color).setScale(lightScale(190)).setAlpha(glow ? 0.9 : 0.4),
        picture,
        name,
        ...(info.line ? [sentence(scene, 360, top + 484, info.line)] : []),
        ...(all.length > 1 ? [scene.add.text(650, top + 40, `${at + 1} of ${all.length}`, { fontFamily: READ_FONT, fontSize: '24px', color: '#cbbbe8' }).setOrigin(1, 0.5)] : []),
        more,
      ])
      .setDepth(depth);
    play('runeGlow');
  };

  const next = () => {
    play('tap');
    noteMet(all[at].key);
    card.destroy();
    at++;
    if (at < all.length) show();
    else onClose();
  };

  show();
  return {
    get lit() {
      return lit;
    },
    // The scene's tweens and clock are stopped, so this keeps its own time.
    tick(time) {
      if (since < 0) since = time;
      if (lit || time - since < READ_MS) return;
      lit = true;
      more.setAlpha(1);
    },
    tap: () => lit && next(),
  };
}

/** Messages to read before you play on, one under the other. Works like the cards above, but nothing counts as met. */
export function openNotice(scene: Phaser.Scene, lines: { msg: string; color: string }[], depth: number, onClose: () => void): MeetCard {
  let since = -1;
  let lit = false;
  let pressed = false;
  const shade = scene.add.rectangle(360, 640, 720, 1280, 0x07050d, 0.6).setInteractive(); // swallows taps
  const texts = lines.map(({ msg, color }) => scene.add.text(360, 0, msg, { fontFamily: READ_FONT, fontSize: '34px', color, align: 'center', lineSpacing: 8, wordWrap: { width: 570 } }).setOrigin(0.5, 0));
  const gap = 34;
  const height = texts.reduce((sum, t) => sum + t.height + gap, 0) + 126;
  let y = 610 - height / 2 + 50;
  for (const t of texts) {
    t.setY(y);
    y += t.height + gap;
  }
  const more = scene.add.text(360, 610 + height / 2 - 44, 'Tap to continue', { fontFamily: READ_FONT, fontSize: '26px', color: '#cbbbe8' }).setOrigin(0.5).setAlpha(0.25);
  const card = scene.add.container(0, 0, [shade, frame(scene, 360, 610, 640, height, GOLD, PANEL), ...texts, more]).setDepth(depth);
  const close = () => {
    play('tap');
    card.destroy();
    onClose();
  };
  shade.on('pointerdown', () => (pressed = lit));
  shade.on('pointerup', (p: Phaser.Input.Pointer) => {
    if (pressed && p.getDistance() < TAP) close();
    pressed = false;
  });
  return {
    get lit() {
      return lit;
    },
    tick(time) {
      if (since < 0) since = time;
      if (lit || time - since < READ_MS) return;
      lit = true;
      more.setAlpha(1);
    },
    tap: () => lit && close(),
  };
}
