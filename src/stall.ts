// The menu of a stall at the goblin market: one thing, at a bargain. It only asks: the scene pays and hands it over.
import Phaser from 'phaser';
import { play } from './sound';
import { DULL, frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

type Options = {
  ware: { key: string; name: string; desc: string; text: string };
  price: number;
  usual: number; // what the trader would ask
  gold: () => number;
  depth: number;
  onBuy: () => { sold: boolean; say: string }; // if it isn't sold, `say` is why
  onClose: () => void;
};

/** Returns a function that closes it. */
export function openStall(scene: Phaser.Scene, { ware, price, usual, gold, depth, onBuy, onClose }: Options) {
  let view: Phaser.GameObjects.Container | undefined;
  const text = (x: number, y: number, msg: string, size: number, color: string, bold = false) =>
    scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal' }).setOrigin(0, 0.5);
  const button = (y: number, msg: string, on: boolean, onTap: () => void) => {
    const bg = frame(scene, 360, y, 420, 92, on ? GOLD : VIOLET, STONE).press();
    // Fires on release, and not at the end of a swipe.
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) >= 30) return;
      play('tap');
      onTap();
    });
    return [bg, scene.add.text(360, y, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '40px', color: on ? '#ffd166' : '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5)];
  };
  const close = () => {
    view?.destroy();
    view = undefined;
    onClose();
  };

  const show = (say: string, color: string, sold: boolean) => {
    const old = view;
    const rich = gold() >= price;
    const was = text(330, 706, `usually ${usual}`, 25, '#8f7cb3');
    view = scene.add
      .container(0, 0, [
        scene.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(), // swallows taps
        frame(scene, 360, 660, 640, 760, 0x6abf4b, PANEL).setInteractive(),
        scene.add.image(150, 386, 'hawker').setScale(8),
        text(236, 350, 'Goblin stall', 46, '#a5f58c').setFontFamily(PIXEL_FONT).setLetterSpacing(1),
        scene.add.image(256, 414, 'coin').setScale(3),
        text(290, 414, `${gold()}`, 34, '#ffd166', true),
        text(360, 494, say, 27, color).setOrigin(0.5).setAlign('center').setWordWrapWidth(580),
        frame(scene, 360, 636, 580, 200, sold ? DULL : 0x6abf4b, STONE),
        scene.add.image(146, 636, ware.key).setScale(6).setAlpha(sold ? 0.4 : 1),
        text(230, 584, ware.name, 34, ware.text, true),
        text(230, 636, ware.desc, 25, '#cbb8e8').setWordWrapWidth(400),
        ...(sold ? [text(230, 700, 'Sold', 30, '#8f7cb3', true)] : [scene.add.image(246, 702, 'coin').setScale(2.4), text(272, 702, `${price}`, 34, rich ? '#ffd166' : '#ff8a80', true), was]),
        ...(sold ? [] : button(828, 'Buy', true, buy)),
        ...button(944, 'Leave', false, close),
      ])
      .setDepth(depth);
    old?.destroy();
  };
  const buy = () => {
    const { sold, say } = onBuy();
    if (!sold) play('deny');
    show(say, sold ? ware.text : '#ff8a80', sold);
  };

  show('"Half price! Don\'t ask where it\'s from."', '#e9d8ff', false);
  return close;
}
