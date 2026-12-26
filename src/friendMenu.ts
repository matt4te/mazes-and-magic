// The talk with a lost hero: when you find them, and when you're about to leave without them. It only asks; MazeScene does the rest.
import Phaser from 'phaser';
import { DeedHero, deedInfo, isDeedHero } from './deeds';
import { Friend, friendInfo } from './friend';
import { play } from './sound';
import { frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

type Options = {
  who: Friend | DeedHero; // only the note of the second kind is shown here
  say: string;
  rule?: string;
  small?: boolean; // `say` is a longer text
  choices: { label: string; act: () => void }[]; // the first is the gold one
  depth: number;
};

const READ_MS = 350; // a swipe still on its way can't press anything

/** Opens it. Any choice closes it first. */
export function openFriend(scene: Phaser.Scene, { who, say, rule, small, choices, depth }: Options) {
  const { name, color, text } = isDeedHero(who) ? deedInfo(who) : friendInfo(who);
  const opened = performance.now(); // the scene's own clock is stopped
  const long = small && say.length > 120; // needs a taller box
  const tall = 430 + (rule ? 110 : 0) + (long ? 110 : 0) + choices.length * 114;
  const top = 640 - tall / 2;
  const parts: Phaser.GameObjects.GameObject[] = [
    scene.add.rectangle(360, 640, 720, 1280, 0x07050d, 0.75).setInteractive(), // swallows taps
    frame(scene, 360, 640, 660, tall, color, PANEL).setInteractive(),
    scene.add.image(150, top + 120, who).setScale(9),
    scene.add.text(270, top + 120, name, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '64px', color: text, fontStyle: 'bold' }).setOrigin(0, 0.5),
    scene.add.text(360, top + (long ? 350 : 300), say, { fontFamily: READ_FONT, fontSize: small ? '29px' : '34px', color: '#f4ecff', align: 'center', lineSpacing: 8, wordWrap: { width: 600 } }).setOrigin(0.5),
  ];
  if (rule) parts.push(scene.add.text(360, top + 440, rule, { fontFamily: READ_FONT, fontSize: '27px', color: '#cbbbe8', align: 'center', wordWrap: { width: 580 } }).setOrigin(0.5));
  const view = scene.add.container(0, 0, parts).setDepth(depth);
  choices.forEach(({ label, act }, i) => {
    const y = top + tall - 70 - (choices.length - 1 - i) * 114;
    const bg = frame(scene, 360, y, 420, 96, i ? VIOLET : GOLD, STONE).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) > 30 || performance.now() - opened < READ_MS) return;
      play('tap');
      view.destroy();
      act();
    });
    view.add([bg, scene.add.text(360, y, label, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '44px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5)]);
  });
  return () => view.destroy();
}
