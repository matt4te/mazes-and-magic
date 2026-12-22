// The level-up screen: pick one of three cards; a new spell then asks which one it replaces, unless it fills a new slot.
import Phaser from 'phaser';
import { battleText } from './battle';
import { play } from './sound';
import { addedRank, arrivalRank, Card, combosIn, Known, pairsWith, rankText, Spell, spellInfo, triosIn, triosWith } from './spells';
import { frame, iconKey, PIXEL_FONT, READ_FONT, STONE, VIOLET } from './ui';

type Options = {
  cards: Card[];
  held: Known[];
  picks: number; // including this one
  depth: number;
  onPick: (card: Card | null, replace?: Spell) => void; // null: skipped
  rerolls: number; // left this run
  onReroll: () => void;
  title?: string; // instead of 'New spell slot!'
  sub?: string;
};

// It closes itself before calling onPick or onReroll.
export function openLevelUp(scene: Phaser.Scene, opts: Options) {
  let view: Phaser.GameObjects.Container | undefined;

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
  const comboNote = (card: Card) => {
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

  const showCards = () => {
    const parts: Phaser.GameObjects.GameObject[] = opts.cards[0]?.kind === 'add' ? heading(opts.title ?? 'New spell slot!', opts.sub ?? 'Pick a spell to add') : heading('Level up!', opts.picks > 1 ? `Pick one (${opts.picks} level-ups to choose)` : 'Pick one');
    opts.cards.forEach((card, i) => {
      const sp = spellInfo(card.spell);
      const y = 425 + i * 246;
      const rank = opts.held.find((k) => k.key === card.spell)?.rank ?? 0;
      const up = card.kind === 'upgrade';
      const tag = up ? `UPGRADE · RANK ${rank} TO ${rank + 1}` : card.kind === 'add' ? `NEW SPELL · RANK ${addedRank(opts.held)}` : 'NEW SPELL · REPLACES ONE OF YOURS';
      const note = comboNote(card);
      const shownRank = up ? rank + 1 : card.kind === 'add' ? addedRank(opts.held) : 1;
      parts.push(
        box(y, 228, sp.color, () => (card.kind === 'new' ? showReplace(card) : pick(card))),
        scene.add.image(112, y, iconKey(card.spell)).setScale(5),
        text(172, y - 84, tag, 21, '#ffd166').setFontStyle('bold'),
        text(172, y - 48, sp.name, 38, sp.text).setFontStyle('bold'),
        ...(note ? [text(660, y - 48, note, 24, '#ffd166').setFontStyle('bold').setOrigin(1, 0.5)] : []),
        text(172, y + 14, `Maze: ${up ? rankText(card.spell, rank + 1) : sp.about}`, 24, '#e9d8ff').setWordWrapWidth(490),
        text(172, y + 80, `Battle: ${battleText(card.spell, shownRank)}`, 24, '#ffb3a8'),
      );
    });
    if (opts.rerolls > 0) {
      parts.push(
        box(1092, 84, VIOLET, () => {
          view?.destroy();
          view = undefined;
          opts.onReroll();
        }),
        text(360, 1092, `New cards (${opts.rerolls} left)`, 32, '#e9d8ff').setFontStyle('bold').setOrigin(0.5),
      );
    }
    // With nothing left to upgrade, every card is a swap you may not want.
    if (opts.cards.every((c) => c.kind === 'new')) {
      parts.push(box(1190, 84, VIOLET, () => pick(null)), text(360, 1190, 'Keep my spells', 34, '#e9d8ff', true).setOrigin(0.5));
    }
    show(parts);
  };

  const showReplace = (card: Card) => {
    const sp = spellInfo(card.spell);
    const parts: Phaser.GameObjects.GameObject[] = heading(`Learn ${sp.name}`, 'Which spell does it replace?');
    opts.held.forEach((k, i) => {
      const old = spellInfo(k.key);
      const y = 390 + i * (opts.held.length > 4 ? 120 : 160);
      // What this choice does to your trios and pairs: the ones it makes, or else the ones it breaks.
      const after = combosIn(opts.held.map((h) => (h === k ? { key: card.spell, rank: arrivalRank(h.rank) } : h)));
      const now = combosIn(opts.held);
      const makes = after.filter((p) => !now.includes(p));
      const ends = now.filter((p) => !after.includes(p));
      parts.push(
        box(y, opts.held.length > 4 ? 106 : 136, old.color, () => pick(card, k.key)),
        scene.add.image(100, y, iconKey(k.key)).setScale(4),
        text(150, y - 22, old.name, 32, old.text).setFontStyle('bold'),
        text(640, y - 22, `Rank ${k.rank}`, 26, '#cbbbe8').setOrigin(1, 0.5),
        text(150, y + 24, `Arrives at rank ${arrivalRank(k.rank)}`, 26, '#cbbbe8'),
        ...(ends.length ? [text(640, y + 24, `Ends ${ends[0].name}`, 24, '#ff8a80').setOrigin(1, 0.5)] : makes.length ? [text(640, y + 24, `Makes ${makes[0].name}`, 24, '#ffd166').setOrigin(1, 0.5)] : []),
      );
    });
    parts.push(box(1150, 90, VIOLET, showCards), text(360, 1150, 'Back', 34, '#e9d8ff', true).setOrigin(0.5));
    show(parts);
  };

  showCards();
}
