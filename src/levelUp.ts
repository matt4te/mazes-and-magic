// The level-up screen: pick one of three cards; a new spell then asks which one it replaces.
import Phaser from 'phaser';
import { arrivalRank, Card, Known, rankText, Spell, spellInfo } from './spells';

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
      if (Phaser.Math.Distance.Between(p.downX, p.downY, p.upX, p.upY) < 30) onTap();
    });
    return bg;
  };
  const pick = (card: Card | null, replace?: Spell) => {
    view?.destroy();
    view = undefined;
    opts.onPick(card, replace);
  };

  const showCards = () => {
    const parts: Phaser.GameObjects.GameObject[] = heading('Level up!', opts.picks > 1 ? `Pick one (${opts.picks} level-ups to choose)` : 'Pick one');
    opts.cards.forEach((card, i) => {
      const sp = spellInfo(card.spell);
      const y = 430 + i * 230;
      const rank = opts.held.find((k) => k.key === card.spell)?.rank ?? 0;
      const up = card.kind === 'upgrade';
      parts.push(
        box(y, 200, sp.color, () => (up ? pick(card) : showReplace(card))),
        scene.add.circle(120, y, 32, sp.color).setStrokeStyle(3, 0xffffff, 0.6),
        text(185, y - 55, up ? `UPGRADE · RANK ${rank} TO ${rank + 1}` : 'NEW SPELL · REPLACES ONE OF YOURS', 22, '#ffd166', true),
        text(185, y - 5, sp.name, 42, sp.text, true),
        text(185, y + 50, up ? rankText(card.spell, rank + 1) : sp.about, 26, '#e9d8ff').setWordWrapWidth(465),
      );
    });
    // With nothing left to upgrade, every card is a swap you may not want.
    if (!opts.cards.some((c) => c.kind === 'upgrade')) {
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
