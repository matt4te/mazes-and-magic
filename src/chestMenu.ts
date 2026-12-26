// The open chest: its prizes and its curse. You take one prize and the curse, or nothing. Latch takes every prize. It only asks: the scene does the rest.
import Phaser from 'phaser';
import { ChestDeal, ChestPrize, CURSE_FLOORS, curseInfo, RANKS } from './chest';
import { gainText, lookOf } from './fusion';
import type { Hero } from './heroes';
import { relicInfo } from './relics';
import { play } from './sound';
import { Known, knownOf } from './spells';
import { DULL, frame, Frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';
import { noteSeen } from './seen';

type Row = { icon: string; name: string; color: number; text: string; about: string };

/** How a prize looks, on its card and in the hint once it's yours. */
export function prizeRow(prize: ChestPrize, spells: Known[], hero: Hero): Row {
  if (prize.kind === 'relic') return relicInfo(prize.relic);
  const known = knownOf(spells, prize.spell) ?? { key: prize.spell, rank: 1 };
  const { icon, name, color, text } = lookOf(known);
  const gains = Array.from({ length: RANKS }, (_, i) => gainText(known, known.rank + i + 1, hero));
  return { icon, name: `${name}, rank ${known.rank} to ${known.rank + RANKS}`, color, text, about: gains.join('. ') };
}

const EARLY_MS = 350; // the tap that brought you here can't also take it all

/** `all`: these come together, for Latch. `face`: who's holding the lid open, if it isn't an ordinary chest. */
type Options = { deal: ChestDeal; all?: ChestPrize[]; face?: string; spells: Known[]; hero: Hero; depth: number; onTake: (prizes: ChestPrize[]) => void; onLeave: () => void };

/** It closes itself before calling either. */
export function openChest(scene: Phaser.Scene, { deal, all, face = 'chestOpen', spells, hero, depth, onTake, onLeave }: Options) {
  const shown = all ?? deal.prizes;
  noteSeen(`curse:${deal.curse}`, ...shown.flatMap((p) => (p.kind === 'relic' ? [`relic:${p.relic}` as const] : [])));
  const text = (x: number, y: number, msg: string, size: number, color: string) => scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color }).setOrigin(0, 0.5);
  const isTap = (p: Phaser.Input.Pointer) => p.getDistance() < 30 && menu.active; // not the end of a swipe
  const button = (x: number, msg: string, onTap: () => void) => {
    const bg = frame(scene, x, 1080, 286, 104, VIOLET, STONE).press();
    const label = scene.add.text(x, 1080, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '38px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    bg.on('pointerup', (p: Phaser.Input.Pointer) => isTap(p) && onTap());
    return { bg, label };
  };
  const close = (then: () => void) => {
    play('tap');
    menu.destroy();
    then();
  };

  // A tap on a prize only picks it, since the curse comes with it.
  let picked: ChestPrize | undefined;
  const cards: { prize: ChestPrize; bg: Frame; color: number }[] = [];
  const prizes = shown.flatMap((prize, i) => {
    const r = prizeRow(prize, spells, hero);
    const y = 428 + i * 192;
    const bg = frame(scene, 360, y, 600, 178, r.color, STONE);
    // Yours either way: all lit, with nothing to pick.
    if (all) bg.look({ trim: GOLD, heavy: true });
    else bg.press();
    cards.push({ prize, bg, color: r.color });
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!isTap(p)) return;
      play('tap');
      picked = prize;
      for (const c of cards) c.bg.look(c.prize === prize ? { trim: GOLD, heavy: true } : { trim: c.color, heavy: false });
      for (const c of cards) c.bg.setAlpha(c.prize === prize ? 1 : 0.6);
      take.bg.look({ trim: GOLD });
      take.label.setColor('#ffd166').setText('Take both');
    });
    return [bg, scene.add.image(122, y, r.icon).setScale(5), text(190, y - 52, r.name, 33, r.text).setFontStyle('bold'), text(190, y + 20, r.about, 26, '#e9d8ff').setWordWrapWidth(450)];
  });

  const curse = curseInfo(deal.curse);
  const leave = button(211, 'Leave it', () => close(onLeave));
  const opened = performance.now();
  const take = button(509, all?.length ? (all.length > 1 ? 'Take all' : 'Take it') : 'Pick one', () => {
    const taken = all ?? (picked ? [picked] : []);
    if (taken.length && !(all && performance.now() - opened < EARLY_MS)) close(() => onTake(taken));
  });
  take.bg.look({ trim: all?.length ? GOLD : DULL });
  take.label.setColor(all?.length ? '#ffd166' : '#8f7cb3');
  const menu: Phaser.GameObjects.Container = scene.add
    .container(0, 0, [
      scene.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(), // swallows taps
      frame(scene, 360, 655, 660, 1010, VIOLET, PANEL).setInteractive(),
      scene.add.image(140, 232, face).setScale(8),
      scene.add.text(230, 200, 'Cursed chest', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '50px', color: '#c4a8ff', fontStyle: 'bold' }).setOrigin(0, 0.5),
      text(230, 266, all ? 'It\'s all yours. So is the curse' : 'Pick a prize. The curse comes with it', 26, '#e9d8ff'),
      text(76, 318, all ? (all.length > 1 ? 'Both of these' : 'This') : 'One of these', 26, '#cbbbe8'),
      ...prizes,
      text(76, 740, `And the curse, until you clear ${CURSE_FLOORS} floors`, 26, '#cbbbe8'),
      frame(scene, 360, 882, 600, 246, curse.color, STONE),
      scene.add.image(122, 882, curse.icon).setScale(5),
      text(190, 800, curse.name, 33, curse.text).setFontStyle('bold'),
      text(190, 838, curse.bad, 26, '#ff8a80').setOrigin(0, 0).setWordWrapWidth(450),
      text(190, 908, curse.good, 26, '#7ff0bf').setOrigin(0, 0).setWordWrapWidth(450),
      leave.bg,
      leave.label,
      take.bg,
      take.label,
    ])
    .setDepth(depth);
  return menu;
}
