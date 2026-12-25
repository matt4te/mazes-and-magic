// The menu of a stall at the goblin market: a few things, at a bargain. It only asks: the scene pays and hands it over.
import Phaser from 'phaser';
import { play } from './sound';
import type { Bargain } from './strange';
import { DULL, frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

type Bargained = { key: Bargain; name: string; desc: string; text: string; price: number; usual: number }; // usual: what the trader would ask

type Options = {
  wares: Bargained[];
  sold: (key: Bargain) => boolean;
  gold: () => number;
  depth: number;
  onBuy: (ware: Bargained) => { sold: boolean; say: string }; // if it isn't sold, `say` is why
  onClose: () => void;
};

/** Returns a function that closes it. */
export function openStall(scene: Phaser.Scene, { wares, sold, gold, depth, onBuy, onClose }: Options) {
  let view: Phaser.GameObjects.Container | undefined;
  const text = (x: number, y: number, msg: string, size: number, color: string, bold = false) =>
    scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal' }).setOrigin(0, 0.5);
  const button = (y: number, msg: string, on: boolean, onTap: () => void, x = 360, w = 420) => {
    const bg = frame(scene, x, y, w, 92, on ? GOLD : VIOLET, STONE).press();
    // Fires on release, and not at the end of a swipe.
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) >= 30) return;
      play('tap');
      onTap();
    });
    return [bg, scene.add.text(x, y, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '40px', color: on ? '#ffd166' : '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5)];
  };
  const close = () => {
    view?.destroy();
    view = undefined;
    onClose();
  };

  const show = (say: string, color: string) => {
    const old = view;
    const rows = wares.flatMap((ware, i) => {
      const y = 520 + i * 196;
      const gone = sold(ware.key);
      const rich = gold() >= ware.price;
      const row = [
        frame(scene, 360, y, 600, 182, gone ? DULL : 0x6abf4b, STONE),
        scene.add.image(122, y, ware.key).setScale(5).setAlpha(gone ? 0.4 : 1),
        text(190, y - 54, ware.name, 32, ware.text, true),
        text(190, y - 8, ware.desc, 24, '#cbb8e8').setWordWrapWidth(290),
      ];
      if (gone) return [...row, text(190, y + 54, 'Sold', 30, '#8f7cb3', true)];
      const buy = button(y, 'Buy', true, () => tryBuy(ware), 572, 146);
      if (!rich) for (const o of buy) o.setAlpha(0.45);
      return [...row, scene.add.image(204, y + 54, 'coin').setScale(2.4), text(230, y + 54, `${ware.price}`, 34, rich ? '#ffd166' : '#ff8a80', true), text(286, y + 54, `usually ${ware.usual}`, 24, '#8f7cb3'), ...buy];
    });
    const bottom = 520 + wares.length * 196;
    view = scene.add
      .container(0, 0, [
        scene.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(), // swallows taps
        frame(scene, 360, (170 + bottom + 40) / 2, 660, bottom + 40 - 170, 0x6abf4b, PANEL).setInteractive(),
        scene.add.image(140, 270, 'hawker').setScale(8),
        text(230, 236, 'Goblin stall', 46, '#a5f58c').setFontFamily(PIXEL_FONT).setLetterSpacing(1),
        scene.add.image(250, 300, 'coin').setScale(3),
        text(284, 300, `${gold()}`, 34, '#ffd166', true),
        text(360, 380, say, 27, color).setOrigin(0.5).setAlign('center').setWordWrapWidth(600),
        ...rows,
        ...button(bottom - 32, 'Leave', false, close),
      ])
      .setDepth(depth);
    old?.destroy();
  };
  const tryBuy = (ware: Bargained) => {
    const { sold: done, say } = onBuy(ware);
    if (!done) play('deny');
    show(say, done ? ware.text : '#ff8a80');
  };

  show('"Half price! Don\'t ask where it\'s from."', '#e9d8ff');
  return close;
}
