import Phaser from 'phaser';
import { battleText } from '../battle';
import { modeInfo } from '../difficulty';
import { savedHero } from '../heroes';
import { openLevelUp } from '../levelUp';
import { playMusic } from '../music';
import { chosenMode, DRAFT_SPELLS, Draft, drafted, draftRanks, draftRelic, draftSpell, finishDraft, openDraft, rerollDraft } from '../run';
import { openRelics } from '../relicMenu';
import { play } from '../sound';
import { combosIn, Known, MAX_RANK, rankText, spellInfo, triosWaiting } from '../spells';
import { makeSpriteTextures } from '../sprites';
import { paint, starfield, TITLE_PX } from '../titleArt';
import { blend, DULL, frame, GOLD, iconKey, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';
import { titleMusic } from '../unlock';
import type { Descent } from './DescentScene';

// Where a `deep` run begins (docs/ENDGAME_SPOILERS.md): draft your spells one at a time, then a relic, then spend all your ranks on them at once.
// The draft is saved after every pick. The ranks aren't, until you confirm them.

const SKY = 'draft-sky';
const DEPTH_CARDS = 10;
const DEPTH_UI = 11; // over the cards' own backdrop
const ROW_TOP = 262;
const ROW = 134;

export class DraftScene extends Phaser.Scene {
  private draft!: Draft;
  private page?: Phaser.GameObjects.Container;
  private leaving = false;

  constructor() {
    super('DraftScene');
  }

  create() {
    makeSpriteTextures(this);
    this.leaving = false;
    this.page = undefined;
    this.draft = openDraft();
    paint(this, SKY, 180, 320, (x, y) => blend(starfield(x, y), 0x0b0814, 0.45));
    this.add.image(0, 0, SKY).setOrigin(0).setScale(TITLE_PX);
    this.cameras.main.fadeIn(300, 7, 5, 13);
    playMusic(titleMusic());
    this.next();
  }

  private next() {
    if (this.draft.spells.length < DRAFT_SPELLS) this.pickSpell();
    else if (!this.draft.relic) this.pickRelic();
    else this.spendRanks(drafted(this.draft), draftRanks());
  }

  private text(x: number, y: number, msg: string, size: number, color: string, pixel = false) {
    return this.add.text(x, y, msg, { fontFamily: pixel ? PIXEL_FONT : READ_FONT, letterSpacing: pixel ? 1 : 0, fontSize: `${size}px`, color, fontStyle: pixel ? 'bold' : 'normal' }).setOrigin(0.5);
  }

  private button(x: number, y: number, w: number, h: number, label: string, size: number, onTap: () => void, { trim = VIOLET, fill = STONE, color = '#e9d8ff', sound = 'tap' as Parameters<typeof play>[0] } = {}) {
    const bg = frame(this, x, y, w, h, trim, fill).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > 30 || this.leaving) return;
      play(sound);
      onTap();
    });
    return [bg, this.text(x, y, label, size, color, true)];
  }

  private quit = () => {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start('TitleScene');
  };

  private pickSpell() {
    const { draft } = this;
    const held = drafted(draft);
    this.page?.destroy();
    openLevelUp(this, {
      cards: draft.cards,
      held,
      hero: savedHero(),
      picks: 1,
      depth: DEPTH_CARDS,
      title: 'Choose a spell',
      sub: `${held.length + 1} of ${DRAFT_SPELLS}  ·  ${modeInfo(chosenMode()).name}`,
      rerolls: draft.rerolls,
      onPick: (card) => {
        if (card && card.kind !== 'boon') draftSpell(draft, card.spell);
        this.next();
      },
      onReroll: () => {
        rerollDraft(draft);
        this.next();
      },
    });
    // The six places, filled as you go.
    const parts = Array.from({ length: DRAFT_SPELLS }, (_, i) => {
      const x = 360 + (i - (DRAFT_SPELLS - 1) / 2) * 76;
      const key = draft.spells[i];
      return [frame(this, x, 1178, 68, 68, key ? spellInfo(key).color : DULL, PANEL), ...(key ? [this.add.image(x, 1178, iconKey(key)).setScale(3)] : [])];
    }).flat();
    this.page = this.add.container(0, 0, [...parts, ...this.button(360, 1244, 300, 56, 'Quit to title', 30, this.quit)]).setDepth(DEPTH_UI);
  }

  private pickRelic() {
    this.page?.destroy();
    openRelics(this, {
      deal: this.draft.relics,
      sub: 'It stays with you for the whole run',
      depth: DEPTH_CARDS,
      onPick: (key) => {
        draftRelic(this.draft, key);
        this.next();
      },
    });
    this.page = this.add.container(0, 0, this.button(360, 1244, 300, 56, 'Quit to title', 30, this.quit)).setDepth(DEPTH_UI);
  }

  // One screen for all of it: plus and minus on every spell, and nothing is final until you go.
  private spendRanks(spells: Known[], left: number) {
    this.page?.destroy();
    const parts: Phaser.GameObjects.GameObject[] = [
      this.add.rectangle(360, 640, 720, 1280, 0x0b0814, 0.5),
      this.text(360, 82, 'Your power returns', 56, '#ffd166', true),
      this.text(360, 34, modeInfo(chosenMode()).name, 24, modeInfo(chosenMode()).text), // the level this run will be on
      this.text(360, 142, left ? `${left} rank${left === 1 ? '' : 's'} left to spend` : 'All spent', 32, left ? '#9be8ff' : '#cbbbe8').setFontStyle('bold'),
    ];
    const change = (i: number, by: number) => this.spendRanks(spells.map((k, j) => (j === i ? { ...k, rank: k.rank + by } : k)), left - by);
    spells.forEach((k, i) => {
      const sp = spellInfo(k.key);
      const y = ROW_TOP + i * ROW;
      const full = k.rank >= MAX_RANK;
      const say = (dy: number, msg: string, size: number, color: string) => this.text(122, y + dy, msg, size, color).setOrigin(0, 0.5);
      parts.push(
        frame(this, 360, y, 696, ROW - 8, sp.color, PANEL),
        this.add.image(70, y, iconKey(k.key)).setScale(4.4),
        say(-38, sp.name, 30, sp.text).setFontStyle('bold'),
      );
      for (let r = 0; r < MAX_RANK; r++) parts.push(this.add.rectangle(400 + r * 25, y - 38, 18, 18, r < k.rank ? GOLD : 0x0b0813).setStrokeStyle(2, GOLD, r < k.rank ? 1 : 0.4));
      const next = say(-2, full ? 'Highest rank' : `Next: ${rankText(k.key, k.rank + 1, savedHero())}`, 21, '#e9d8ff').setWordWrapWidth(400);
      next.setLineSpacing(-3);
      parts.push(next, say(41, `Battle: ${battleText(k.key, k.rank)}`, 20, '#ffb3a8').setWordWrapWidth(400));
      const minus = k.rank > 1;
      const plus = !full && left > 0;
      parts.push(...this.button(576, y, 82, 96, '−', 52, () => minus && change(i, -1), minus ? {} : { trim: DULL, fill: PANEL, color: '#5a4a6e', sound: 'deny' }));
      parts.push(...this.button(662, y, 82, 96, '+', 52, () => plus && change(i, 1), plus ? { trim: GOLD, color: '#ffd166' } : { trim: DULL, fill: PANEL, color: '#5a4a6e', sound: 'deny' }));
    });
    const waiting = triosWaiting(spells).map((t) => `${t.name} (needs rank 2)`);
    const combos = [...combosIn(spells).map((c) => c.name), ...waiting];
    parts.push(this.text(360, 1052, combos.length ? `Together: ${combos.join(', ')}` : '', 24, '#ffd166').setWordWrapWidth(680).setAlign('center'));
    const ready = left === 0;
    parts.push(
      ...this.button(170, 1180, 280, 100, 'Later', 40, this.quit),
      ...this.button(500, 1180, 360, 100, 'Go down', 46, () => ready && this.begin(spells), ready ? { trim: GOLD, color: '#ffd166' } : { trim: DULL, fill: PANEL, color: '#5a4a6e', sound: 'deny' }),
    );
    this.page = this.add.container(0, 0, parts).setDepth(DEPTH_UI);
  }

  private begin(spells: Known[]) {
    this.leaving = true;
    const run = finishDraft(this.draft, spells);
    this.cameras.main.fadeOut(260, 7, 5, 13);
    this.time.delayedCall(260, () => this.scene.start('DescentScene', { run } satisfies Descent));
  }
}
