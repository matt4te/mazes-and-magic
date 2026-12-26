// The Runesmith's menu: pick one of his runes, then the spell it's carved on. It only asks: the scene pays and carves.
import Phaser from 'phaser';
import { halfTag, HalfPrice } from './bargain';
import { lookOf } from './fusion';
import { deepens, isDeep, RuneKey, runeInfo, Runes, runeTargets } from './runes';
import { play } from './sound';
import { Known, Spell } from './spells';
import { DULL, frame, GOLD, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';
import { noteSeen } from './seen';

type Options = {
  offers: RuneKey[];
  price: number; // 0: a gift from a vault, not from him
  half?: () => HalfPrice; // Nib's, if this is a sale
  gold: number;
  held: Known[];
  runes: Runes;
  depth: number;
  onBuy: (rune: RuneKey, on: Spell) => void;
  onClose: () => void;
};

const SAY = '#e9d8ff';
const NO = '#ff8a80';

// Returns a function that closes it.
export function openSmith(scene: Phaser.Scene, opts: Options) {
  let view: Phaser.GameObjects.Container | undefined;
  let gold = opts.gold;
  noteSeen(...opts.offers.map((key) => `rune:${key}` as const));
  const gift = opts.price === 0;
  const known = (key: Spell) => opts.held.find((k) => k.key === key)!;
  const look = (key: Spell) => lookOf(known(key));
  const goesDeep = (rune: RuneKey, on: Spell) => runeTargets(rune, opts.held, opts.runes).includes(on) && deepens(rune, known(on), opts.runes);

  const text = (x: number, y: number, msg: string, size: number, color: string, bold = false) =>
    scene.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal' }).setOrigin(0, 0.5);
  const box = (x: number, y: number, w: number, h: number, trim: number, onTap: () => void, fill = STONE) => {
    const bg = frame(scene, x, y, w, h, trim, fill).press();
    // Fires on release, and not at the end of a swipe.
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) < 30) onTap();
    });
    return bg;
  };
  const button = (y: number, msg: string, onTap: () => void, trim = VIOLET, color = SAY, x = 360) => [
    box(360, y, 420, 90, trim, () => {
      play('tap');
      onTap();
    }),
    scene.add.text(x, y, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '40px', color, fontStyle: 'bold' }).setOrigin(0.5),
  ];

  const close = () => {
    view?.destroy();
    view = undefined;
    opts.onClose();
  };

  const show = (say: string, color: string, parts: Phaser.GameObjects.GameObject[]) => {
    const old = view;
    const base = [
      scene.add.rectangle(360, 640, 720, 1280, 0x000000, 0.75).setInteractive(), // swallows taps
      frame(scene, 360, 655, 660, 1040, 0xff8a3c, PANEL).setInteractive(),
      scene.add.image(140, 244, gift ? 'vaultOpen' : 'smith').setScale(8),
      scene.add.text(230, 206, gift ? 'A free rune' : 'The Runesmith', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '46px', color: '#ffb066', fontStyle: 'bold' }).setOrigin(0, 0.5),
      ...(gift ? [] : [scene.add.image(250, 270, 'coin').setScale(3), text(284, 270, `${gold}`, 34, '#ffd166', true), ...halfTag(scene, 672, 270, opts.half?.())]),
      gift ? text(230, 278, say, 25, color).setWordWrapWidth(440) : text(360, 346, say, 27, color).setOrigin(0.5).setAlign('center').setWordWrapWidth(610),
    ];
    view = scene.add.container(0, 0, [...base, ...parts]).setDepth(opts.depth);
    old?.destroy();
  };

  const showRunes = (say = gift ? 'Which rune do you want?' : opts.offers.length ? `"One rune a visit. ${opts.price} gold, whichever you like."` : '"Nothing I carve would suit your spells."', color = SAY) => {
    const rich = gold >= opts.price;
    const rows = opts.offers.flatMap((key, i) => {
      const r = runeInfo(key);
      const y = gift ? 420 + i * 174 : 484 + i * 192; // a gift offers all four
      const row = [
        box(360, y, 600, gift ? 166 : 178, rich ? r.color : DULL, () => {
          if (!rich) {
            play('deny');
            showRunes(`You need ${opts.price - gold} more gold`, NO);
            return;
          }
          play('tap');
          showSpells(key);
        }),
        scene.add.image(114, y, r.icon).setScale(4.6),
        text(172, y - 58, r.name, 32, r.text, true),
        ...(opts.held.some((k) => goesDeep(key, k.key)) ? [text(300, y - 58, 'Yours can go deep', 24, '#ffd166', true)] : []),
        ...(gift ? [] : [scene.add.image(560, y - 58, 'coin').setScale(2.2), text(582, y - 58, `${opts.price}`, 30, rich ? '#ffd166' : NO, true)]),
        text(172, y - 6, `Maze: ${r.maze}`, 23, SAY).setWordWrapWidth(470),
        text(172, y + 50, `Battle: ${r.battle}`, 23, '#ffb3a8').setWordWrapWidth(470),
      ];
      if (!rich) row.forEach((p, j) => j && p.setAlpha(0.6));
      return row;
    });
    show(say, color, [...rows, ...button(1105, gift ? 'Back' : 'Leave', close)]);
  };

  // Nothing is paid until you tap Carve it.
  const showSpells = (rune: RuneKey, on?: Spell, note?: string) => {
    const deep = !!on && goesDeep(rune, on); // it has this rune already, and gets the deep one
    const r = runeInfo(deep ? `${rune}+` : rune);
    if (deep) noteSeen(`deep:${rune}`);
    const can = runeTargets(rune, opts.held, opts.runes);
    const why = (key: Spell) => ([key, known(key).with].some((s) => s && opts.runes[s] === `${rune}+`) ? `${look(key).name}'s ${r.name} is as deep as it goes` : `${look(key).name} can't kill anything yet, so ${r.name} does nothing on it`);
    const old = on && !deep && opts.runes[on]; // the rune this one would replace
    const say = note ?? (!on ? `Which spell gets ${r.name}?` : deep ? `Carve it deeper: ${r.name} on ${look(on).name}` : old ? (isDeep(old) ? `Careful! ${look(on).name}'s ${runeInfo(old).name} rune will be destroyed, and you'd start again with a plain one` : `${r.name} on ${look(on).name}. Its ${runeInfo(old).name} rune will be lost!`) : `${r.name} on ${look(on).name}, until your run ends`);
    const cells = opts.held.flatMap((k, i) => {
      const { key, rank } = k;
      const sp = lookOf(k);
      const x = i % 2 ? 511 : 209;
      const y = 484 + Math.floor(i / 2) * 142;
      const open = can.includes(key);
      const has = opts.runes[key];
      const cell = [
        box(x, y, 290, 128, on === key ? GOLD : open ? sp.color : DULL, () => {
          play(open ? 'tap' : 'deny');
          if (open) showSpells(rune, key);
          else showSpells(rune, on, why(key));
        }, on === key ? sp.dark : STONE),
        scene.add.image(x - 96, y, sp.icon).setScale(3.8),
        text(x - 46, y - 20, sp.name, 30, sp.text, true),
        text(x - 46, y + 22, goesDeep(rune, key) ? 'Make it deep' : has ? (isDeep(has) ? runeInfo(has).name : `Has ${runeInfo(has).name}`) : `Rank ${rank}`, 24, goesDeep(rune, key) ? '#ffd166' : has ? runeInfo(has).text : '#cbb8e8'),
      ];
      if (!open) cell.forEach((p) => p.setAlpha(0.45));
      return cell;
    });
    const info = [scene.add.image(100, 906, r.icon).setScale(3), text(140, 886, `Maze: ${r.maze}`, 21, SAY), text(140, 924, `Battle: ${r.battle}`, 21, '#ffb3a8')];
    for (const line of info.slice(1) as Phaser.GameObjects.Text[]) line.setScale(Math.min(1, 520 / line.width));
    const buy = on
      ? [...button(1010, deep ? 'Go deep' : 'Carve it', () => {
          gold -= opts.price;
          opts.onBuy(rune, on);
          show(gift ? 'The rune burns itself into your spell' : `"There. It'll hold as long as you do."`, r.text, [
            scene.add.image(360, 590, look(on).icon).setScale(9),
            scene.add.image(440, 660, r.icon).setScale(5),
            text(360, 780, `${look(on).name} has the ${r.name} rune`, 32, r.text, true).setOrigin(0.5),
            text(360, 850, `Maze: ${r.maze}`, 24, SAY).setOrigin(0.5).setAlign('center').setWordWrapWidth(560),
            text(360, 920, `Battle: ${r.battle}`, 24, '#ffb3a8').setOrigin(0.5).setAlign('center').setWordWrapWidth(560),
            ...button(1105, gift ? 'Continue' : 'Leave', close),
          ]);
        }, GOLD, '#ffd166', gift ? 360 : 316), ...(gift ? [] : [scene.add.image(474, 1010, 'coin').setScale(2.4), text(498, 1010, `${opts.price}`, 34, '#ffd166', true)])]
      : [];
    show(say, old && !note ? NO : note ? NO : on ? r.text : SAY, [...cells, ...info, ...buy, ...button(1112, 'Back', () => showRunes())]);
  };

  showRunes();
  return close;
}
