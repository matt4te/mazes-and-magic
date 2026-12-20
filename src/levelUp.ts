// The level-up screen: pick one of three cards; a new spell then asks which one it replaces, unless it fills a new slot.
import Phaser from 'phaser';
import { battleText } from './battle';
import { play } from './sound';
import { addedRank, arrivalRank, Card, Known, rankText, Spell, spellInfo } from './spells';

const FONT = 'sans-serif';

type Options = {
  cards: Card[];
  held: Known[];
  picks: number; // including this one
  depth: number;
  onPick: (card: Card | null, replace?: Spell) => void; // null: skipped
};

// It closes itself before calling onPick.
export function openLevelUp(scene: Phaser.Scene, opts: Options) {
  let view: Phaser.GameObjects.Container | undefined;

  const show = (parts: Phaser.GameObjects.GameObject[]) => {
    view?.destroy();
    const shade = scene.add.rectangle(360, 640, 720, 1280, 0x0b0814, 0.93).setInteractive(); // swallows taps
    view = scene.add.container(0, 0, [shade, ...parts]).setDepth(opts.depth);
  };
  const text = (x: number, y: number, msg: string, size: number, color: string, bold = false) =>
    scene.add.text(x, y, msg, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: bold ? 'bold' : 'normal' }).setOrigin(0, 0.5);
  const heading = (msg: string, sub: string) => [
    scene.add.text(360, 190, msg, { fontFamily: 'Georgia, serif', fontSize: '68px', color: '#ffd166' }).setOrigin(0.5),
    scene.add.text(360, 265, sub, { fontFamily: FONT, fontSize: '28px', color: '#cbbbe8', align: 'center' }).setOrigin(0.5),
  ];
  const box = (y: number, h: number, color: number, onTap: () => void) => {
    const bg = scene.add.rectangle(360, y, 620, h, 0x2a2140).setStrokeStyle(4, color).setInteractive({ useHandCursor: true });
    bg.on('pointerdown', () => bg.setFillStyle(0x45366b));
    bg.on('pointerout', () => bg.setFillStyle(0x2a2140));
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      bg.setFillStyle(0x2a2140);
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

  const showCards = () => {
    const parts: Phaser.GameObjects.GameObject[] = opts.cards[0]?.kind === 'add' ? heading('New spell slot!', 'Pick a spell to add') : heading('Level up!', opts.picks > 1 ? `Pick one (${opts.picks} level-ups to choose)` : 'Pick one');
    opts.cards.forEach((card, i) => {
      const sp = spellInfo(card.spell);
      const y = 425 + i * 246;
      const rank = opts.held.find((k) => k.key === card.spell)?.rank ?? 0;
      const up = card.kind === 'upgrade';
      const tag = up ? `UPGRADE · RANK ${rank} TO ${rank + 1}` : card.kind === 'add' ? `NEW SPELL · RANK ${addedRank(opts.held)}` : 'NEW SPELL · REPLACES ONE OF YOURS';
      const shownRank = up ? rank + 1 : card.kind === 'add' ? addedRank(opts.held) : 1;
      parts.push(
        box(y, 228, sp.color, () => (card.kind === 'new' ? showReplace(card) : pick(card))),
        scene.add.circle(112, y, 32, sp.color).setStrokeStyle(3, 0xffffff, 0.6),
        text(172, y - 88, tag, 22, '#ffd166', true),
        text(172, y - 48, sp.name, 40, sp.text, true),
        text(172, y + 14, `Maze: ${up ? rankText(card.spell, rank + 1) : sp.about}`, 24, '#e9d8ff').setWordWrapWidth(490),
        text(172, y + 80, `Battle: ${battleText(card.spell, shownRank)}`, 24, '#ffb3a8'),
      );
    });
    // With nothing left to upgrade, every card is a swap you may not want.
    if (opts.cards.every((c) => c.kind === 'new')) {
      parts.push(box(1150, 90, 0xb388ff, () => pick(null)), text(360, 1150, 'Keep my spells', 34, '#e9d8ff', true).setOrigin(0.5));
    }
    show(parts);
  };

  const showReplace = (card: Card) => {
    const sp = spellInfo(card.spell);
    const parts: Phaser.GameObjects.GameObject[] = heading(`Learn ${sp.name}`, 'Which spell does it replace?');
    opts.held.forEach((k, i) => {
      const old = spellInfo(k.key);
      const y = 390 + i * (opts.held.length > 4 ? 120 : 160);
      parts.push(
        box(y, opts.held.length > 4 ? 106 : 136, old.color, () => pick(card, k.key)),
        scene.add.circle(105, y, 22, old.color).setStrokeStyle(3, 0xffffff, 0.6),
        text(150, y - 22, `${old.name} · rank ${k.rank}`, 34, old.text, true),
        text(150, y + 24, `${sp.name} arrives at rank ${arrivalRank(k.rank)}`, 26, '#cbbbe8'),
      );
    });
    parts.push(box(1150, 90, 0xb388ff, showCards), text(360, 1150, 'Back', 34, '#e9d8ff', true).setOrigin(0.5));
    show(parts);
  };

  showCards();
}
