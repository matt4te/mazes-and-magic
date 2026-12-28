import Phaser from 'phaser';
import { playMusic } from '../music';
import { titleMusic } from '../unlock';
import { loadRun } from '../run';
import { mustPick } from '../resting';
import { chooseStart } from '../startRun';
import { play } from '../sound';
import { Spell, spellInfo } from '../spells';
import { makeSpriteTextures } from '../sprites';
import { rememberedSpells } from '../remembered';
import { bankedShards, buy, canBuy, DEFAULTS, Group, GROUPS, nextCost, ownedPerks, resetStartSpells, setStartSpell, spellChoices, startSpells, UPGRADES } from '../upgrades';
import { DULL, frame, GOLD, iconKey, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';

// The upgrade board: where shards are spent. The rules are in src/upgrades.ts.

const ROWS_TOP = 312;
const ROW_H = 152;
const ROW_GAP = 12;
const SURE_MS = 3000; // a purchase takes a second tap within this long
const PER_PAGE = 10; // spells on one page of the picker
const SHARD_TEXT = '#9be8ff';

export class BoardScene extends Phaser.Scene {
  private tab: Group = 'Body';
  private sure: string | null = null; // the upgrade waiting for its second tap
  private sureTimer?: Phaser.Time.TimerEvent;
  private slot: number | null = null; // the spell picker's chosen slot; null while it's closed
  private page = 0; // of the spells to pick from
  private view?: Phaser.GameObjects.Container;

  constructor() {
    super('BoardScene');
  }

  create() {
    makeSpriteTextures(this);
    this.cameras.main.setBackgroundColor('#100c1a');
    this.cameras.main.fadeIn(250, 7, 5, 13);
    playMusic(titleMusic());
    this.tab = 'Body';
    this.sure = null;
    this.slot = null;
    this.view = undefined;
    this.input.keyboard?.on('keydown-ESC', () => (this.slot === null ? this.scene.start('TitleScene') : this.closePicker()));
    this.draw();
  }

  // Everything is redrawn after each tap.
  private draw() {
    this.view?.destroy();
    this.view = this.add.container(0, 0, this.slot === null ? this.board() : this.picker(this.slot));
  }

  // ---- Pieces ----

  private text(x: number, y: number, msg: string, size: number, color: string, originX = 0) {
    return this.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color }).setOrigin(originX, 0.5);
  }

  private title(y: number, msg: string, size: number, color: string) {
    return this.add.text(360, y, msg, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: `${size}px`, color, fontStyle: 'bold' }).setOrigin(0.5);
  }

  private box(x: number, y: number, w: number, h: number, trim: number, onTap: () => void, fill = STONE) {
    const bg = frame(this, x, y, w, h, trim, fill).press();
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() <= 30) onTap();
    });
    return bg;
  }

  private button(x: number, y: number, w: number, h: number, msg: string, size: number, onTap: () => void, trim = VIOLET) {
    const bg = this.box(x, y, w, h, trim, () => {
      play('tap');
      onTap();
    });
    return [bg, this.title(y, msg, size, '#e9d8ff').setX(x)];
  }

  // ---- The board ----

  private board() {
    const saved = loadRun();
    const parts: Phaser.GameObjects.GameObject[] = [this.title(76, 'Upgrades', 68, '#ffd166')];
    const count = this.text(0, 152, String(bankedShards()), 44, SHARD_TEXT).setFontStyle('bold');
    const left = 360 - (count.width + 56) / 2;
    parts.push(this.add.image(left + 18, 152, 'shard').setScale(3.4), count.setX(left + 56));

    const w = 688 / GROUPS.length;
    GROUPS.forEach((g, i) => {
      const on = g === this.tab;
      const x = 16 + w * (i + 0.5);
      parts.push(
        this.box(x, 242, w - 8, 76, on ? GOLD : DULL, () => {
          play('tap');
          this.tab = g;
          this.disarm();
          this.draw();
        }, on ? STONE : PANEL),
        this.title(242, g, 32, on ? '#ffd166' : '#8f7cb3').setX(x),
      );
    });
    UPGRADES.filter((u) => u.group === this.tab).forEach((u, i) => parts.push(...this.row(u, ROWS_TOP + ROW_H / 2 + i * (ROW_H + ROW_GAP))));

    parts.push(this.text(360, 1150, saved ? 'These start with your next new run, not your saved one.' : 'Yours for good, whichever hero you play.', 25, '#cbbbe8', 0.5));
    const back = () => this.scene.start('TitleScene');
    if (saved) parts.push(...this.button(360, 1218, 420, 84, 'Back', 42, back));
    else if (mustPick()) parts.push(...this.button(360, 1218, 420, 84, 'Pick a hero', 42, back));
    else parts.push(...this.button(195, 1218, 310, 84, 'Back', 42, back), ...this.button(525, 1218, 310, 84, 'New run', 42, () => chooseStart(this, { depth: 10, go: (run) => this.scene.start('OpeningScene', { run }), onCancel: () => this.draw() })));
    return parts;
  }

  private row(u: (typeof UPGRADES)[number], y: number) {
    const owned = ownedPerks()[u.key] ?? 0;
    const cost = nextCost(u);
    const full = cost === null;
    const open = canBuy(u);
    const shown = full ? owned - 1 : owned; // what the next purchase brings, or the last one if you have them all
    const parts: Phaser.GameObjects.GameObject[] = [
      frame(this, 360, y, 680, ROW_H, full ? GOLD : DULL, PANEL),
      this.add.image(84, y - 14, u.icons?.[shown] ?? u.icon).setScale(4),
      this.text(146, y - 46, u.names?.[shown] ?? u.name, 32, full ? '#ffd166' : '#ffffff').setFontStyle('bold'),
      this.text(146, y + 20, u.texts[shown], 24, '#cbbbe8').setWordWrapWidth(370),
    ];
    // A stud for each purchase, filled once it's made.
    u.costs.forEach((_, i) => parts.push(this.add.rectangle(84 + (i - (u.costs.length - 1) / 2) * Math.min(24, 96 / u.costs.length), y + 48, 14, 14, i < owned ? 0xffd166 : 0x0b0813).setStrokeStyle(3, i < owned ? 0xfff3a0 : DULL)));

    const choose = u.key === 'loadout' && owned > 0;
    const h = choose ? 60 : 92;
    if (choose) parts.push(...this.button(610, y - 33, 152, 60, 'Choose', 30, () => this.openPicker()));
    const by = choose ? y + 35 : y;
    if (full) parts.push(this.text(610, by, 'Owned', 28, '#ffd166', 0.5).setFontStyle('bold'));
    else {
      const sure = this.sure === u.key;
      parts.push(this.box(610, by, 152, h, sure || open ? GOLD : DULL, () => this.tapBuy(u), open ? STONE : PANEL));
      if (sure) parts.push(this.title(by, 'Buy?', 38, '#ffd166').setX(610));
      else parts.push(this.add.image(580, by, 'shard').setScale(2.6).setAlpha(open ? 1 : 0.45), this.text(602, by, String(cost), 34, open ? SHARD_TEXT : '#8f7cb3').setFontStyle('bold'));
    }
    return parts;
  }

  private disarm() {
    this.sure = null;
    this.sureTimer?.remove();
  }

  private tapBuy(u: (typeof UPGRADES)[number]) {
    if (!canBuy(u)) {
      play('deny');
      return;
    }
    if (this.sure !== u.key) {
      play('tap');
      this.disarm();
      this.sure = u.key;
      this.sureTimer = this.time.delayedCall(SURE_MS, () => {
        this.sure = null;
        if (this.slot === null) this.draw();
      });
      this.draw();
      return;
    }
    this.disarm();
    if (!buy(u)) return;
    play('levelUp');
    this.cameras.main.flash(180, 120, 90, 30);
    this.draw();
  }

  // ---- Choosing your starting spells ----

  private openPicker() {
    this.disarm();
    const changed = startSpells().findIndex((k, i) => k !== DEFAULTS[i]);
    this.slot = Math.max(0, changed);
    this.page = 0;
    this.draw();
  }

  private closePicker() {
    this.slot = null;
    this.draw();
  }

  private picker(slot: number) {
    const one = (ownedPerks().loadout ?? 0) < 2;
    const parts: Phaser.GameObjects.GameObject[] = [
      this.title(90, 'Starting spells', 58, '#ffd166'),
      this.text(360, 160, one ? 'You can swap one. Tap it, then tap its replacement.' : 'Tap a slot, then tap the spell you want in it.', 26, '#cbbbe8', 0.5),
    ];
    startSpells().forEach((key, i) => {
      const sp = spellInfo(key);
      const x = 108 + i * 168;
      const on = i === slot;
      parts.push(
        this.box(x, 290, 156, 170, on ? GOLD : DULL, () => {
          play('tap');
          this.slot = i;
          this.draw();
        }, on ? STONE : PANEL),
        this.add.image(x, 268, iconKey(key)).setScale(4.4),
        this.text(x, 342, sp.name, 28, sp.text, 0.5).setFontStyle('bold'),
      );
    });
    const put = (key: Spell) => {
      play('orb');
      setStartSpell(slot, key);
      this.draw();
    };
    const held = startSpells();
    const choices = spellChoices(rememberedSpells());
    if (!choices.length) parts.push(this.text(360, 640, 'These are the only spells\nanyone remembers, for now.', 30, '#cbbbe8', 0.5).setAlign('center'));
    const pages = Math.ceil(choices.length / PER_PAGE);
    choices.slice(this.page * PER_PAGE, (this.page + 1) * PER_PAGE).forEach((key, i) => {
      const sp = spellInfo(key);
      const x = i % 2 ? 530 : 190;
      const y = 454 + Math.floor(i / 2) * 148;
      const here = held.includes(key); // with one swap, the spell you already swapped in
      const about = this.text(x - 96, 0, sp.about, 19, '#e9d8ff').setOrigin(0, 0).setWordWrapWidth(248).setLineSpacing(-2);
      const top = y - (30 + about.height) / 2; // name and text together sit in the middle of the box
      parts.push(
        this.box(x, y, 332, 142, sp.color, () => put(key)),
        this.add.image(x - 126, y, iconKey(key)).setScale(3.2),
        this.text(x - 96, top + 14, here ? `${sp.name} (chosen)` : sp.name, 25, sp.text).setFontStyle('bold'),
        about.setY(top + 30),
      );
    });
    const reset = () => {
      resetStartSpells();
      this.draw();
    };
    const more = () => {
      this.page = (this.page + 1) % pages;
      this.draw();
    };
    if (pages > 1) parts.push(this.text(360, 1138, `Page ${this.page + 1} of ${pages}`, 24, '#cbbbe8', 0.5), ...this.button(360, 1206, 216, 84, 'More', 42, more));
    const w = pages > 1 ? 216 : 310;
    parts.push(...this.button(24 + w / 2, 1206, w, 84, 'Reset', 42, reset), ...this.button(696 - w / 2, 1206, w, 84, 'Done', 42, () => this.closePicker(), GOLD));
    return parts;
  }
}
