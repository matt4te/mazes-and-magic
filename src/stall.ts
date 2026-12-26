// The menu of a stall at the goblin market: its own special, with a catch, and the bargains every stall has. It only asks: the
// scene pays and hands things over.
import Phaser from 'phaser';
import { halfTag, HalfPrice } from './bargain';
import { Curse, curseInfo } from './chest';
import { gainText, lookOf } from './fusion';
import type { Hero } from './heroes';
import { Relic, relicInfo } from './relics';
import { play } from './sound';
import { Known, MAX_RANK, Spell } from './spells';
import { Bargain, Rare, STOLEN_CURSE } from './strange';
import { DULL, frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';
import { noteSeen } from './seen';

type Bargained = { key: Bargain; name: string; desc: string; text: string; price: number; usual: number }; // usual: what the trader would ask
/** `no`: why you can't have it. `price`: 0 when it costs a heart. `usual`: without Nib's half price. `deal`: the stolen relic. */
export type Special = { key: Rare; sold: boolean; no?: string; price: number; usual: number; deal?: { relic: Relic; curse: Curse } };

type Options = {
  wares: () => Bargained[]; // asked again after each purchase, since a curse can change the prices
  special: () => Special;
  spells: () => Known[];
  hero: Hero;
  half: () => HalfPrice; // Nib's
  sold: (key: Bargain) => boolean;
  gold: () => number;
  depth: number;
  onBuy: (ware: Bargained) => { sold: boolean; say: string }; // if it isn't sold, `say` is why
  onSpecial: (spell?: Spell) => string; // only called if you can have it. Returns what to say
  onClose: () => void;
};

const SAY = '#e9d8ff';
const NO = '#ff8a80';
const TRIM = 0x6abf4b;

/** Returns a function that closes it. */
export function openStall(scene: Phaser.Scene, { wares, special, spells, hero, half, sold, gold, depth, onBuy, onSpecial, onClose }: Options) {
  let view: Phaser.GameObjects.Container | undefined;
  const text = (x: number, y: number, msg: string, size: number, color: string, bold = false) =>
    scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal' }).setOrigin(0, 0.5);
  const box = (x: number, y: number, w: number, h: number, trim: number, onTap: () => void) => {
    const bg = frame(scene, x, y, w, h, trim, STONE).press();
    // Fires on release, and not at the end of a swipe.
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) >= 30) return;
      play('tap');
      onTap();
    });
    return bg;
  };
  const button = (y: number, msg: string, on: boolean, onTap: () => void, x = 360, w = 420) => [
    box(x, y, w, 88, on ? GOLD : VIOLET, onTap),
    scene.add.text(x, y, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '38px', color: on ? '#ffd166' : SAY, fontStyle: 'bold' }).setOrigin(0.5),
  ];
  const close = () => {
    view?.destroy();
    view = undefined;
    onClose();
  };

  // Every page has the goblin, your gold and what he says on top.
  const page = (say: string, color: string, parts: Phaser.GameObjects.GameObject[]) => {
    const old = view;
    view = scene.add
      .container(0, 0, [
        scene.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(), // swallows taps
        frame(scene, 360, 645, 660, 1070, TRIM, PANEL).setInteractive(),
        scene.add.image(134, 190, 'hawker').setScale(7),
        text(220, 162, 'Goblin stall', 46, '#a5f58c').setFontFamily(PIXEL_FONT).setLetterSpacing(1),
        scene.add.image(240, 222, 'coin').setScale(3),
        text(274, 222, `${gold()}`, 34, '#ffd166', true),
        ...halfTag(scene, 672, 222, half()),
        text(360, 292, say, 27, color).setOrigin(0.5).setAlign('center').setWordWrapWidth(600),
        ...parts,
      ])
      .setDepth(depth);
    old?.destroy();
  };
  const refuse = (say: string) => {
    play('deny');
    show(say, NO);
  };

  type Row = { y: number; icon: string; name: string; color: string; desc: string; gone: boolean; dim: boolean; trim: number; act: string; onTap: () => void; cost: Phaser.GameObjects.GameObject[] };
  const row = ({ y, icon, name, color, desc, gone, dim, trim, act, onTap, cost }: Row) => {
    const parts = [
      frame(scene, 360, y, 600, 148, gone ? DULL : trim, STONE),
      scene.add.image(116, y, icon).setScale(4.6).setAlpha(gone ? 0.4 : 1),
      text(178, y - 46, name, 31, color, true),
      text(178, y + 1, desc, 23, '#cbb8e8').setWordWrapWidth(310).setLineSpacing(-3),
    ];
    if (gone) return [...parts, text(530, y, 'Sold', 30, '#8f7cb3', true)];
    const buy = button(y, act, true, onTap, 574, 142);
    if (dim) for (const o of buy) o.setAlpha(0.45);
    return [...parts, ...cost, ...buy];
  };
  const priceTag = (y: number, price: number) => [scene.add.image(192, y, 'coin').setScale(2.4), text(216, y, `${price}`, 32, gold() >= price ? '#ffd166' : NO, true)];
  const usually = (x: number, y: number, usual: number) => text(x, y, `usually ${usual}`, 23, '#8f7cb3');

  const LOOK: Record<Rare, { icon: string; name: string; color: string; desc: string; act: string }> = {
    relic: { icon: 'chestShut', name: 'Stolen relic', color: '#c4a8ff', desc: 'It comes with a curse', act: 'Look' },
    sack: { icon: 'sack', name: 'Mystery sack', color: '#ffc46b', desc: 'Most hold a prize. Some hold a looter', act: 'Buy' },
    blood: { icon: 'bloodKnife', name: 'Blood bargain', color: '#ff8a9a', desc: '+1 rank for a spell you choose', act: 'Look' },
  };

  const show = (say: string, color: string) => {
    const own = special();
    noteSeen(`rare:${own.key}`, ...wares().flatMap(({ key }) => (key === 'heart' || key === 'shield' ? [] : [`ware:${key}` as const])));
    const { key, deal, no, price, usual } = own;
    const look = LOOK[key];
    const poor = gold() < price;
    const relic = deal && relicInfo(deal.relic);
    const top = row({
      ...look,
      y: 440,
      icon: relic?.icon ?? look.icon,
      name: relic?.name ?? look.name,
      color: relic?.text ?? look.color,
      desc: relic ? 'Stolen, and it comes with a curse' : look.desc,
      gone: own.sold,
      dim: !!no || (poor && key === 'sack'),
      trim: GOLD,
      onTap: () => {
        if (no) refuse(no);
        else if (key === 'relic') showRelic();
        else if (key === 'blood') showSpells();
        else if (poor) refuse(`You need ${price - gold()} more gold`);
        else show(onSpecial(), look.color);
      },
      cost: key === 'blood' ? [scene.add.image(192, 488, 'heart').setScale(2.2), text(216, 488, '1 heart', 28, '#ff8a9a', true)] : [...priceTag(488, price), ...(price < usual ? [usually(262, 488, usual)] : [])],
    });
    const rows = wares().flatMap((ware, i) => {
      const y = 630 + i * 156;
      return row({
        y,
        icon: ware.key,
        name: ware.name,
        color: ware.text,
        desc: ware.desc,
        gone: sold(ware.key),
        dim: gold() < ware.price,
        trim: TRIM,
        act: 'Buy',
        onTap: () => {
          const { sold: done, say } = onBuy(ware);
          if (done) show(say, ware.text);
          else refuse(say);
        },
        cost: [...priceTag(y + 48, ware.price), usually(262, y + 48, ware.usual)],
      });
    });
    page(say, color, [text(64, 347, 'Only at this stall', 25, '#ffd166'), ...top, text(64, 536, 'At every stall, half price', 25, '#a5f58c'), ...rows, ...button(1092, 'Leave', false, close)]);
  };

  // The relic and its curse, side by side, before you pay.
  const showRelic = (note?: string) => {
    const { deal, price, usual } = special();
    const relic = relicInfo(deal!.relic);
    const curse = curseInfo(deal!.curse);
    noteSeen(`relic:${deal!.relic}`, `curse:${deal!.curse}`);
    const short = price - gold();
    const take = () => {
      if (short <= 0) return show(onSpecial(), relic.text);
      play('deny');
      showRelic(`You need ${short} more gold`);
    };
    const buy = button(1092, 'Take both', true, take, 509, 286);
    if (short > 0) for (const o of buy) o.setAlpha(0.45);
    page(note ?? '"Found it on a skeleton. The curse, too."', note ? NO : SAY, [
      frame(scene, 360, 460, 600, 200, relic.color, STONE),
      scene.add.image(122, 460, relic.icon).setScale(5),
      text(190, 396, relic.name, 33, relic.text, true),
      text(190, 424, relic.about, 26, SAY).setOrigin(0, 0).setWordWrapWidth(450),
      text(76, 610, `And the curse, until you clear ${STOLEN_CURSE} floors`, 26, '#cbbbe8'),
      frame(scene, 360, 760, 600, 246, curse.color, STONE),
      scene.add.image(122, 760, curse.icon).setScale(5),
      text(190, 678, curse.name, 33, curse.text, true),
      text(190, 712, curse.bad, 26, NO).setOrigin(0, 0).setWordWrapWidth(450),
      text(190, 786, curse.good, 26, '#7ff0bf').setOrigin(0, 0).setWordWrapWidth(450),
      scene.add.image(330, 970, 'coin').setScale(3),
      text(364, 970, `${price}`, 38, short > 0 ? NO : '#ffd166', true),
      ...(price < usual ? [usually(430, 972, usual)] : []),
      ...button(1092, 'Back', false, home, 211, 286),
      ...buy,
    ]);
  };

  // Nothing is paid until you tap Pay a heart.
  const showSpells = (on?: Spell) => {
    const held = spells();
    const known = held.find((k) => k.key === on);
    const cells = held.flatMap((k, i) => {
      const sp = lookOf(k);
      const x = i % 2 ? 511 : 209;
      const y = 430 + Math.floor(i / 2) * 150;
      const top = k.rank >= MAX_RANK;
      const cell = [
        box(x, y, 290, 134, k.key === on ? GOLD : top ? DULL : sp.color, () => !top && showSpells(k.key)),
        scene.add.image(x - 96, y, sp.icon).setScale(3.8),
        text(x - 46, y - 20, sp.name, 29, sp.text, true),
        text(x - 46, y + 22, top ? 'Top rank' : `Rank ${k.rank} to ${k.rank + 1}`, 24, '#cbb8e8'),
      ];
      if (top) for (const o of cell) o.setAlpha(0.45);
      return cell;
    });
    const info = known ? [text(360, 890, gainText(known, known.rank + 1, hero), 26, '#7ff0bf').setOrigin(0.5).setAlign('center').setWordWrapWidth(590)] : [];
    const pay = known ? button(990, 'Pay a heart', true, () => show(onSpecial(known.key), '#ff8a9a')) : [];
    page(known ? `A heart for ${lookOf(known).name}, rank ${known.rank + 1}?` : '"One heart. Which spell gets it?"', SAY, [...cells, ...info, ...pay, ...button(1092, 'Back', false, home)]);
  };

  const home = () => show('"Half price! Don\'t ask where it\'s from."', SAY);
  home();
  return close;
}
