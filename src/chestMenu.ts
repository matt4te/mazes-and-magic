// The open chest: its prize and its curse, both or neither. It only asks: the scene does the rest.
import Phaser from 'phaser';
import { ChestDeal, CURSE_FLOORS, curseInfo } from './chest';
import { lookOf } from './fusion';
import { relicInfo } from './relics';
import { play } from './sound';
import { Known, knownOf, rankText } from './spells';
import { frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

type Row = { icon: string; name: string; color: number; text: string; about: string };

/** How a prize looks, on its card and in the hint once it's yours. */
export function prizeRow({ prize }: ChestDeal, spells: Known[]): Row {
  if (prize.kind === 'relic') return relicInfo(prize.relic);
  if (prize.kind === 'heal') return { icon: 'heart', name: 'Full hearts, and a shield', color: 0xe8384f, text: '#ff8a9a', about: 'Every heart back, and a shield that blocks one hit' };
  const known = knownOf(spells, prize.spell) ?? { key: prize.spell, rank: 1 };
  const { icon, name, color, text } = lookOf(known);
  return { icon, name: `${name}, rank ${known.rank + 1}`, color, text, about: rankText(prize.spell, known.rank + 1) };
}

type Options = { deal: ChestDeal; spells: Known[]; depth: number; onTake: () => void; onLeave: () => void };

/** It closes itself before calling either. */
export function openChest(scene: Phaser.Scene, { deal, spells, depth, onTake, onLeave }: Options) {
  const text = (x: number, y: number, msg: string, size: number, color: string) => scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color }).setOrigin(0, 0.5);
  const card = (y: number, head: string, r: Row) => [
    text(76, y - 108, head, 26, '#cbbbe8'),
    frame(scene, 360, y, 600, 172, r.color, STONE),
    scene.add.image(122, y, r.icon).setScale(5),
    text(190, y - 42, r.name, 33, r.text).setFontStyle('bold'),
    text(190, y + 24, r.about, 26, '#e9d8ff').setWordWrapWidth(450),
  ];
  const button = (x: number, msg: string, main: boolean, onTap: () => void) => {
    const bg = frame(scene, x, 990, 286, 104, main ? GOLD : VIOLET, STONE).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() >= 30 || !menu.active) return; // the end of a swipe, not a tap
      play('tap');
      menu.destroy();
      onTap();
    });
    return [bg, scene.add.text(x, 990, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '38px', color: main ? '#ffd166' : '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5)];
  };
  const menu: Phaser.GameObjects.Container = scene.add
    .container(0, 0, [
      scene.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(), // swallows taps
      frame(scene, 360, 645, 660, 850, VIOLET, PANEL).setInteractive(),
      scene.add.image(140, 320, 'chestOpen').setScale(8),
      scene.add.text(230, 288, 'Cursed chest', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '50px', color: '#c4a8ff', fontStyle: 'bold' }).setOrigin(0, 0.5),
      text(230, 354, 'Take both, or neither', 28, '#e9d8ff'),
      ...card(560, 'The prize', prizeRow(deal, spells)),
      ...card(800, `The curse, until you clear ${CURSE_FLOORS} floors`, curseInfo(deal.curse)),
      ...button(211, 'Leave it', false, onLeave),
      ...button(509, 'Take both', true, onTake),
    ])
    .setDepth(depth);
  return menu;
}
