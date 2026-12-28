// The level-up screen: pick one of three cards; a new spell then asks which one it replaces, unless it fills a new slot. Once your spells are maxed it offers two boons and a new spell, with more of those behind a button.
import Phaser from 'phaser';
import { battleText } from './battle';
import { BESIDE_SWAP, BoonKey, boonInfo, Boons, boonTargets, holdsUpTo } from './boons';
import { gainText, lookOf } from './fusion';
import type { Hero } from './heroes';
import { runeInfo, Runes } from './runes';
import { play } from './sound';
import type { Spirit } from './spirit';
import { addedRank, arrivalRank, Card, Charges, combosIn, Known, MAX_RANK, pairsWith, Spell, SpellCard, spellInfo, spellNow, triosIn, triosWith } from './spells';
import { frame, iconKey, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';
import { noteSeen } from './seen';

type Options = {
  cards: Card[];
  held: Known[];
  hero: Hero; // whose spells they are: Petra's hold fewer charges
  magic?: { spells: Known[]; charges: Charges; well: Spell | null; boons: Boons; hero: Hero; spirit?: Spirit | null }; // where boons can turn up
  picks: number; // including this one
  depth: number;
  onPick: (card: Card | null, replace?: Spell) => void; // null: skipped. replace: for a boon, the spell it goes to
  runes?: Runes; // lost with the spell that has one
  rerolls: number; // left this run
  onReroll: () => void;
  title?: string; // instead of 'New spell slot!' or 'Level up!'
  sub?: string;
  gift?: (spell: Spell, replace: Spell) => boolean; // a new spell from the Twins: it keeps the old one's rank, and this says which it may replace
};

// It closes itself before calling onPick or onReroll.
export function openLevelUp(scene: Phaser.Scene, opts: Options) {
  let view: Phaser.GameObjects.Container | undefined;
  const arrives = (rank: number) => (opts.gift ? rank : arrivalRank(rank));
  const spellCards = opts.cards.flatMap((c) => (c.kind === 'boon' ? [] : [c]));
  // A save from before there was a spell beside them can hold three.
  const boons = opts.cards.flatMap((c) => (c.kind === 'boon' ? [c] : [])).slice(0, spellCards.length ? BESIDE_SWAP : undefined);
  // Beside boons every spell you hold is at the highest rank, so it's known what a new one arrives at.
  const swapRank = boons.length ? arrivalRank(MAX_RANK) : 1;

  noteSeen(...opts.cards.map((c) => (c.kind === 'boon' ? ('thing:boon' as const) : (`spell:${c.spell}` as const))));

  const show = (parts: Phaser.GameObjects.GameObject[]) => {
    view?.destroy();
    const shade = scene.add.rectangle(360, 640, 720, 1280, 0x0b0814, 0.93).setInteractive(); // swallows taps
    view = scene.add.container(0, 0, [shade, ...parts]).setDepth(opts.depth);
  };
  const text = (x: number, y: number, msg: string, size: number, color: string, bold = false) =>
    scene.add.text(x, y, msg, { fontFamily: bold ? PIXEL_FONT : READ_FONT, letterSpacing: bold ? 1 : 0, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal' }).setOrigin(0, 0.5);
  const heading = (msg: string, sub: string) => [
    scene.add.text(360, 190, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '76px', color: '#ffd166' }).setOrigin(0.5),
    scene.add.text(360, 265, sub, { fontFamily: READ_FONT, fontSize: '28px', color: '#cbbbe8', align: 'center' }).setOrigin(0.5),
  ];
  const box = (y: number, h: number, color: number, onTap: () => void) => {
    const bg = frame(scene, 360, y, 640, h, color, STONE).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) >= 30) return;
      play('tap');
      onTap();
    });
    return bg;
  };
  const pick = (card: Card | null, replace?: Spell) => {
    view?.destroy();
    view = undefined;
    opts.onPick(card, replace);
  };

  // What a card would do for your trios, or else your pairs.
  const comboNote = (card: SpellCard) => {
    if (card.kind === 'upgrade') {
      const now = triosIn(opts.held);
      const made = triosIn(opts.held.map((k) => (k.key === card.spell ? { ...k, rank: k.rank + 1 } : k))).find((t) => !now.includes(t));
      return made && `Makes ${made.name}`;
    }
    const [trio] = triosWith(opts.held, card.spell);
    if (trio) return `${trio.name} trio`;
    const [pair] = pairsWith(opts.held, card.spell);
    return pair && `Pairs with ${spellInfo(pair.partner).name}`;
  };

  const rerollButton = () =>
    opts.rerolls <= 0
      ? []
      : [
          box(1092, 84, VIOLET, () => {
            view?.destroy();
            view = undefined;
            opts.onReroll();
          }),
          text(360, 1092, `New cards (${opts.rerolls} left)`, 32, '#e9d8ff').setFontStyle('bold').setOrigin(0.5),
        ];
  const lowButton = (msg: string, onTap: () => void) => [box(1190, 84, VIOLET, onTap), text(360, 1190, msg, 34, '#e9d8ff', true).setOrigin(0.5)];

  // How well a new spell goes with yours: it completes a trio, or else a pair.
  const fits = (card: SpellCard) => (triosWith(opts.held, card.spell).length ? 2 : pairsWith(opts.held, card.spell).length ? 1 : 0);

  const showBoons = () => {
    const [best] = [...spellCards].sort((a, b) => fits(b) - fits(a));
    const what = best ? 'a boon or a new spell' : 'a boon for this run';
    const parts: Phaser.GameObjects.GameObject[] = heading('Level up!', `Your spells are all at the highest rank.\n${opts.picks > 1 ? `Pick ${what} (${opts.picks} level-ups to choose)` : `Pick ${what}`}`);
    boons.forEach((card, i) => {
      const b = boonInfo(card.boon);
      const y = 445 + i * 226;
      parts.push(
        box(y, 208, b.color, () => (b.aims ? showTargets(card.boon) : pick(card))),
        scene.add.image(112, y, b.icon).setScale(5),
        text(172, y - 66, b.small ? 'SMALL BOON' : 'BOON · ONCE PER RUN', 21, '#ffd166').setFontStyle('bold'),
        text(172, y - 26, b.name, 38, b.text).setFontStyle('bold'),
        text(172, y + 38, b.about, 27, '#e9d8ff').setWordWrapWidth(490),
      );
    });
    parts.push(...rerollButton(), ...(best ? spellCard(best, 455 + boons.length * 226, showBoons) : []), ...(spellCards.length > 1 ? lowButton('More swaps', showCards) : []));
    show(parts);
  };

  const showTargets = (key: BoonKey) => {
    const b = boonInfo(key);
    const { magic } = opts;
    if (!magic) return;
    const can = boonTargets(key, magic);
    const parts: Phaser.GameObjects.GameObject[] = heading(b.name, b.aims!);
    magic.spells.forEach((k, i) => {
      const sp = lookOf(k);
      const y = 390 + i * (magic.spells.length > 4 ? 120 : 160);
      const open = can.includes(k.key);
      const row = [
        box(y, magic.spells.length > 4 ? 106 : 136, sp.color, () => open && pick({ kind: 'boon', boon: key }, k.key)),
        scene.add.image(100, y, sp.icon).setScale(4),
        text(150, y, sp.name, 34, sp.text).setFontStyle('bold'),
        text(640, y, `${magic.charges[k.key]} of ${holdsUpTo(magic, k.key)} charges`, 27, '#cbbbe8').setOrigin(1, 0.5),
      ];
      if (!open) row.forEach((part) => part.setAlpha(0.4));
      parts.push(...row);
    });
    parts.push(box(1150, 90, VIOLET, showBoons), text(360, 1150, 'Back', 34, '#e9d8ff', true).setOrigin(0.5));
    show(parts);
  };

  // `back`: the page it's on, to return to from "Which spell does it replace?"
  const spellCard = (card: SpellCard, y: number, back: () => void): Phaser.GameObjects.GameObject[] => {
    const held = opts.held.find((k) => k.key === card.spell);
    const sp = lookOf(held ?? { key: card.spell, rank: 1 });
    const rank = held?.rank ?? 0;
    const up = card.kind === 'upgrade';
    const tag = up ? `UPGRADE · RANK ${rank} TO ${rank + 1}` : card.kind === 'add' ? `NEW SPELL · RANK ${addedRank(opts.held)}` : boons.length ? `NEW SPELL · REPLACES ONE, AT RANK ${swapRank}` : 'NEW SPELL · REPLACES ONE OF YOURS';
    const note = comboNote(card);
    const shownRank = up ? rank + 1 : card.kind === 'add' ? addedRank(opts.held) : swapRank;
    return [
      box(y, 228, sp.color, () => (card.kind === 'new' ? showReplace(card, back) : pick(card))),
      scene.add.image(112, y, sp.icon).setScale(5),
      text(172, y - 84, tag, 21, '#ffd166').setFontStyle('bold'),
      text(172, y - 48, sp.name, 38, sp.text).setFontStyle('bold'),
      ...(note ? [text(660, y - 48, note, 24, '#ffd166').setFontStyle('bold').setOrigin(1, 0.5)] : []),
      text(172, y + 14, `Maze: ${up ? gainText(held!, rank + 1, opts.hero) : card.kind === 'new' ? spellNow(card.spell, swapRank) : spellInfo(card.spell).about}`, 24, '#e9d8ff').setWordWrapWidth(490),
      text(172, y + 80, `Battle: ${held?.with ? 'Both halves get stronger' : battleText(card.spell, shownRank, false, 0, opts.magic?.spirit)}`, 24, '#ffb3a8'),
    ];
  };

  const showCards = () => {
    const parts: Phaser.GameObjects.GameObject[] = boons.length ? heading('New spell', 'Swap one of yours for it, instead of a boon') : opts.title ? heading(opts.title, opts.sub ?? '') : opts.cards[0]?.kind === 'add' ? heading('New spell slot!', 'Pick a spell to add') : heading('Level up!', opts.picks > 1 ? `Pick one (${opts.picks} level-ups to choose)` : 'Pick one');
    spellCards.forEach((card, i) => parts.push(...spellCard(card, 425 + i * 246, showCards)));
    parts.push(...rerollButton());
    // With nothing left to upgrade, every card is a swap you may not want.
    if (boons.length) parts.push(...lowButton('Back', showBoons));
    else if (spellCards.every((c) => c.kind === 'new')) parts.push(...lowButton('Keep my spells', () => pick(null)));
    show(parts);
  };

  const showReplace = (card: SpellCard, back: () => void) => {
    const sp = spellInfo(card.spell);
    const parts: Phaser.GameObjects.GameObject[] = heading(`Learn ${sp.name}`, 'Which spell does it replace?');
    // A fused spell is yours for good.
    opts.held.filter((k) => !k.with && (opts.gift?.(card.spell, k.key) ?? true)).forEach((k, i) => {
      const old = spellInfo(k.key);
      const rune = opts.runes?.[k.key];
      const y = 390 + i * (opts.held.length > 4 ? 120 : 160);
      // What this choice does to your trios and pairs: the ones it makes, or else the ones it breaks.
      const after = combosIn(opts.held.map((h) => (h === k ? { key: card.spell, rank: arrives(h.rank) } : h)));
      const now = combosIn(opts.held);
      const makes = after.filter((p) => !now.includes(p));
      const ends = now.filter((p) => !after.includes(p));
      parts.push(
        box(y, opts.held.length > 4 ? 106 : 136, old.color, () => pick(card, k.key)),
        scene.add.image(100, y, iconKey(k.key)).setScale(4),
        text(150, y - 22, old.name, 32, old.text).setFontStyle('bold'),
        rune ? text(640, y - 22, `Loses its ${runeInfo(rune).name} rune`, 25, '#ff8a80').setFontStyle('bold').setOrigin(1, 0.5) : text(640, y - 22, `Rank ${k.rank}`, 26, '#cbbbe8').setOrigin(1, 0.5),
        text(150, y + 24, `Arrives at rank ${arrives(k.rank)}`, 26, '#cbbbe8'),
        ...(ends.length ? [text(640, y + 24, `Ends ${ends[0].name}`, 24, '#ff8a80').setOrigin(1, 0.5)] : makes.length ? [text(640, y + 24, `Makes ${makes[0].name}`, 24, '#ffd166').setOrigin(1, 0.5)] : []),
      );
    });
    parts.push(box(1150, 90, VIOLET, back), text(360, 1150, 'Back', 34, '#e9d8ff', true).setOrigin(0.5));
    show(parts);
  };

  if (boons.length) showBoons();
  else showCards();
}
