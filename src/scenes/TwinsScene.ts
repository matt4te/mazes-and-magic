import Phaser from 'phaser';
import { FUSIONS, fusable, Gift, giftFits, giftRanks, giftSpells, nearestFusion } from '../fusion';
import type { Hero } from '../heroes';
import { shake } from '../juice';
import { openLevelUp } from '../levelUp';
import { ROUNDS } from '../orbit';
import { playOrbit } from '../orbitPlay';
import { mergeRunes, runeInfo, Runes } from '../runes';
import { play } from '../sound';
import { Known, MAX_RANK, PairKey, pairInfo, rankText, Spell, spellInfo } from '../spells';
import { blend, frame, GOLD, iconKey, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';
import { coverWhenAway } from './CoverScene';

// The Twins: what they can fuse for you, their game (src/orbit.ts) and the forging. It runs on top of MazeScene, paused underneath, which
// owns the stakes and the save: it's told when a try begins, how it ended, and what was fused.

export type TwinsVisit = {
  visit: number; // 0 or 1; the second is harder
  goOn: boolean; // they can still turn up on a later floor
  hearts: number;
  held: Known[];
  hero: Hero;
  runes: Runes;
  gifted: boolean; // you've had this visit's gift
  onReady: () => void; // you met them with a pair to fuse, so leaving ends this visit
  onTry: () => void; // from here on, quitting costs the heart
  onLost: () => void;
  onGift: (gift: Gift) => void;
  startHearts: () => number; // what the save holds, to give back after a win
  onFused: (pair: PairKey, hearts: number) => void;
  onDone: (pair: PairKey | null) => void;
};

type Fusion = (typeof FUSIONS)[number];
const TEAL = 0x5fe0cc;
const TEAL_TEXT = '#8ff0e0';

export class TwinsScene extends Phaser.Scene {
  private twins!: TwinsVisit;
  private hearts = 0;
  private shownAt = 0; // when this screen came up

  constructor() {
    super('TwinsScene');
  }

  init(data: TwinsVisit) {
    this.twins = data;
    this.hearts = data.hearts;
  }

  create() {
    this.scene.bringToTop(); // a practice link adds MazeScene last
    play('twins');
    if (fusable(this.twins.held).length) {
      this.twins.onReady();
      this.offer();
    } else if (this.twins.gifted) this.turnAway();
    else if (giftRanks(this.twins.held).length) this.giveRank();
    else if (giftSpells(this.twins.held).length) this.giveSpell();
    else this.turnAway();
  }

  private clear(shade: number) {
    this.children.removeAll(true);
    this.shownAt = this.time.now;
    this.add.rectangle(360, 640, 720, 1280, 0x07050d, shade).setInteractive();
  }

  // Nothing to fuse: they say what you're closest to, and come along to the next floor.
  private turnAway() {
    this.clear(0.8);
    this.card('"Two spells, both perfected..."\n"...or they will not hold."');
    const near = nearestFusion(this.twins.held);
    if (near) {
      const { fusion: f, needs } = near;
      this.formula(f, 560);
      this.text(360, 690, `Bring ${spellInfo(f.key).name} and ${spellInfo(f.with).name} to rank ${MAX_RANK}`, 30, '#e9d8ff').setFontStyle('bold');
      this.text(360, 742, `${needs} more rank${needs === 1 ? '' : 's'} to go`, 28, '#ffd166');
    } else this.text(360, 620, `They fuse the two spells of a pair, once both are rank ${MAX_RANK}. You hold no pair yet.`, 30, '#e9d8ff');
    this.text(360, 812, this.twins.goOn ? 'They\'ll wait for you further down' : 'This is as deep as they go', 26, TEAL_TEXT);
    this.button(935, 'Leave', () => this.leave(null));
  }

  // Nothing to fuse, but they haven't given you anything this visit: a rank for a spell of a pair you hold.
  private giveRank() {
    this.clear(0.8);
    const { held } = this.twins;
    const ranks = giftRanks(held);
    const height = 448 + ranks.length * 112;
    const top = 640 - height / 2;
    this.card('"Not yet two that can be one..."\n"...but we can bring them closer."', height);
    this.text(360, top + 265, 'Pick a spell. It gains a rank, for free', 32, '#e9d8ff').setFontStyle('bold');
    ranks.forEach((s, i) => {
      const y = top + 360 + i * 112;
      const { name, color, text } = spellInfo(s);
      const { rank } = held.find((k) => k.key === s)!;
      const pairs = FUSIONS.filter((f) => [f.key, f.with].includes(s) && [f.key, f.with].every((h) => held.some((k) => k.key === h && !k.with)));
      const bg = frame(this, 360, y, 600, 102, color, STONE).press();
      this.add.image(115, y, iconKey(s)).setScale(4);
      const line = (x: number, dy: number, msg: string, size: number, tint: string) => this.add.text(x, y + dy, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color: tint });
      const title = line(165, -26, name, 32, text).setFontStyle('bold').setOrigin(0, 0.5);
      line(title.x + title.width + 16, -24, pairs.map((f) => pairInfo(f.pair).name).join(', '), 22, TEAL_TEXT).setOrigin(0, 0.5);
      line(640, -26, `Rank ${rank} to ${rank + 1}`, 26, '#ffd166').setFontStyle('bold').setOrigin(1, 0.5);
      line(165, 18, rankText(s, rank + 1, this.twins.hero), 22, '#cbbbe8').setOrigin(0, 0.5).setWordWrapWidth(475).setLineSpacing(-2);
      this.onTap(bg, () => this.give({ spell: s }));
    });
    this.button(top + height - 75, 'Not now', () => this.leave(null));
  }

  // You hold no pair: a new spell that makes one. Your slots are always full by now, so it takes another's place.
  private giveSpell() {
    this.clear(0.8);
    const { held, hero, runes } = this.twins;
    const cards = Phaser.Utils.Array.Shuffle(giftSpells(held)).slice(0, 3).map((spell) => ({ kind: 'new' as const, spell }));
    openLevelUp(this, {
      cards,
      held,
      hero,
      runes,
      picks: 1,
      depth: 1,
      rerolls: 0,
      onReroll: () => {},
      title: 'A gift',
      sub: 'The Twins offer a spell that makes a pair with yours.\nIt keeps the rank of the one it replaces',
      gift: (spell, replace) => giftFits(held, spell, replace),
      onPick: (card, replace) => (card?.kind === 'new' && replace ? this.give({ spell: card.spell, replace }) : this.leave(null)),
    });
  }

  // Saved at once, so a reload can't bring it back.
  private give(gift: Gift) {
    this.twins.onGift(gift);
    const { held, goOn } = this.twins;
    const was = held.find((k) => k.key === (gift.replace ?? gift.spell))!;
    const now = held.map((k) => (k === was ? { key: gift.spell, rank: gift.replace ? k.rank : k.rank + 1 } : k));
    const { rank } = now.find((k) => k.key === gift.spell)!;
    const [ready] = fusable(now);
    const { name, text } = spellInfo(gift.spell);
    this.clear(0.8);
    this.card(ready ? '"Two spells, both perfected..."\n"...and here we are."' : `"This will come in handy..."\n"...${goOn ? 'if we meet deeper in the maze!' : 'with what waits below!'}"`);
    const icon = this.add.image(360, 570, iconKey(gift.spell)).setScale(0);
    this.tweens.add({ targets: icon, scale: 9, duration: 420, ease: 'Back.easeOut' });
    this.text(360, 690, name, 40, text).setFontStyle('bold');
    this.text(360, 742, gift.replace ? `New, at rank ${rank}, instead of ${spellInfo(gift.replace).name}` : `Now rank ${rank}`, 28, '#ffd166');
    this.text(360, 815, ready ? `Glide into them again to fuse ${pairInfo(ready.pair).name}` : goOn ? 'They\'ll wait for you further down' : 'This is as deep as they go', 26, TEAL_TEXT);
    play('levelUp');
    this.button(935, 'Continue', () => this.leave(null), GOLD);
  }

  private offer() {
    this.clear(0.8);
    this.card('"We were careless once..."\n"...and now we are we."');
    this.text(360, 505, 'Which two shall become one?', 32, '#e9d8ff').setFontStyle('bold');
    fusable(this.twins.held).forEach((f, i) => {
      const y = 600 + i * 120;
      const { name } = pairInfo(f.pair);
      const bg = frame(this, 360, y, 580, 106, f.color, STONE).press();
      this.add.image(130, y, `icon-${f.pair}`).setScale(4.6);
      this.add.text(190, y - 18, name, { fontFamily: READ_FONT, fontSize: '34px', color: this.css(f.color), fontStyle: 'bold' }).setOrigin(0, 0.5);
      this.add.text(190, y + 22, `${spellInfo(f.key).name} + ${spellInfo(f.with).name}`, { fontFamily: READ_FONT, fontSize: '26px', color: '#cbbbe8' }).setOrigin(0, 0.5);
      this.onTap(bg, () => this.explain(f));
    });
    this.button(980, 'Not now', () => this.leave(null));
  }

  private explain(f: Fusion) {
    this.clear(0.8);
    frame(this, 360, 640, 660, 1120, TEAL, PANEL);
    this.formula(f, 210);
    this.add.text(360, 320, pairInfo(f.pair).name, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '56px', color: this.css(f.color) }).setOrigin(0.5);
    const lines: [string, string][] = [
      [`Maze: ${f.maze}`, '#e9d8ff'],
      [`Battle: ${f.battle}`, '#ffb3a6'],
      [`They become one spell for the rest of the run, and a slot opens for a new one at rank 1.`, '#ffd166'],
      ['Orbit: your two spells circle a ring in opposite directions. Tap as they cross, through 3 rounds. Three misses in a round and the thread snaps.', TEAL_TEXT],
    ];
    let y = 375;
    for (const [msg, color] of lines) {
      const t = this.add.text(70, y, msg, { fontFamily: READ_FONT, fontSize: '26px', color, wordWrap: { width: 580 }, lineSpacing: 3 });
      y += t.height + 18;
    }
    const broke = this.hearts <= 1;
    this.add.image(170, 925, 'heart').setScale(2.8);
    this.text(380, 925, broke ? 'You need a heart to spare' : 'If it fails, you lose 1 heart', 28, '#ff8a9a').setFontStyle('bold');
    if (broke) this.button(1080, 'Back', () => this.offer());
    else {
      this.button(1015, 'Begin', () => this.attempt(f, 0), GOLD);
      this.button(1125, 'Back', () => this.offer());
    }
  }

  private attempt(f: Fusion, round: number) {
    const before = this.twins.startHearts();
    this.twins.onTry();
    const next = (n: number) => {
      this.clear(0.97);
      const uncover = coverWhenAway(this, true);
      playOrbit(this, { round: n, visit: this.twins.visit, souls: [this.soul(f.key), this.soul(f.with)] }, (won) => {
        uncover();
        if (!won) this.failed(f, n);
        else if (n + 1 < ROUNDS.length) next(n + 1);
        else this.forge(f, before);
      });
    };
    next(round);
  }

  private soul(s: Spell) {
    return { icon: iconKey(s), color: spellInfo(s).color };
  }

  private failed(f: Fusion, round: number) {
    this.hearts--;
    this.twins.onLost();
    this.clear(0.8);
    this.card('"So close..."\n"...so far apart."');
    const icon = this.add.image(360, 560, 'heartEmpty').setScale(7);
    this.tweens.add({ targets: icon, scale: 8.5, duration: 140, yoyo: true });
    this.text(360, 660, 'The thread snapped', 34, '#ff8a9a').setFontStyle('bold');
    this.text(360, 712, `You lose a heart. ${this.hearts} left`, 28, '#e9d8ff');
    play('hurt');
    if (this.hearts > 1) {
      this.text(360, 764, round ? `You'd carry on from round ${round + 1}` : 'You can try again', 26, TEAL_TEXT);
      this.button(860, 'Try again', () => this.attempt(f, round), GOLD);
    } else this.text(360, 790, 'You have no heart to spare for another try', 26, '#cbbbe8');
    this.button(975, 'Leave', () => this.leave(null));
  }

  // The two spirits spiral into each other, and what's left is the new spell. It's already saved when this starts.
  private forge(f: Fusion, hearts: number) {
    this.twins.onFused(f.pair, hearts);
    this.clear(0.97);
    play('fuse');
    const [a, b] = [f.key, f.with].map((s) => this.add.image(360, 560, iconKey(s)).setScale(6));
    const orbit = { angle: 0, far: 230 };
    this.tweens.add({
      targets: orbit,
      angle: Math.PI * 7,
      far: 0,
      duration: 1500,
      ease: 'Cubic.easeIn',
      onUpdate: () => {
        const dx = Math.cos(orbit.angle) * orbit.far;
        const dy = Math.sin(orbit.angle) * orbit.far;
        a.setPosition(360 + dx, 560 + dy);
        b.setPosition(360 - dx, 560 - dy);
        for (const [i, o] of [a, b].entries()) {
          const dot = this.add.rectangle(o.x, o.y, 14, 14, spellInfo(i ? f.with : f.key).color, 0.8);
          this.tweens.add({ targets: dot, alpha: 0, scale: 0.2, duration: 380, onComplete: () => dot.destroy() });
        }
      },
      onComplete: () => {
        a.destroy();
        b.destroy();
        shake(this, 260, 0.014);
        const flash = this.add.rectangle(360, 640, 720, 1280, blend(f.color, 0xffffff, 0.6));
        this.tweens.add({ targets: flash, alpha: 0, duration: 520, onComplete: () => flash.destroy() });
        const ring = this.add.circle(360, 560, 90).setStrokeStyle(10, f.color);
        this.tweens.add({ targets: ring, scale: 5, alpha: 0, duration: 700, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
        const icon = this.add.image(360, 560, `icon-${f.pair}`).setScale(0);
        this.tweens.add({ targets: icon, scale: 14, duration: 480, ease: 'Back.easeOut' });
        this.tweens.add({ targets: icon, y: 548, delay: 500, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.add.text(360, 760, `${pairInfo(f.pair).name}!`, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '76px', color: this.css(f.color) }).setOrigin(0.5);
        this.text(360, 840, `"${spellInfo(f.key).name} and ${spellInfo(f.with).name}..."\n"...are no more."`, 28, '#e9d8ff');
        const { [f.key]: one, [f.with]: two } = this.twins.runes;
        const rune = one && two && mergeRunes(one, two); // two of a kind: they've made a deep one
        if (rune) this.text(360, 906, `Their runes joined too: ${runeInfo(rune).name}!`, 28, runeInfo(rune).text).setFontStyle('bold');
        this.time.delayedCall(500, () => this.button(980, 'Continue', () => this.leave(f.pair), GOLD));
      },
    });
  }

  // Two icons, a plus, and what they make.
  private formula(f: Fusion, y: number) {
    this.add.image(175, y, iconKey(f.key)).setScale(5);
    this.text(265, y, '+', 48, '#cbbbe8');
    this.add.image(355, y, iconKey(f.with)).setScale(5);
    this.text(445, y, '=', 48, '#cbbbe8');
    this.add.image(545, y, `icon-${f.pair}`).setScale(6.4);
  }

  // The panel, with them and what they say.
  private card(quote: string, height = 820) {
    const y = 755 - height / 2; // the middle of their picture
    frame(this, 360, 640, 660, height, TEAL, PANEL);
    this.add.image(140, y, 'twins').setScale(8);
    this.add.text(230, y - 45, 'The Twins', { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '48px', color: TEAL_TEXT }).setOrigin(0, 0.5);
    this.add.text(230, y + 30, quote, { fontFamily: READ_FONT, fontSize: '26px', color: '#e9d8ff' }).setOrigin(0, 0.5);
  }

  private css(color: number) {
    return `#${color.toString(16).padStart(6, '0')}`;
  }

  private text(x: number, y: number, msg: string, size: number, color: string) {
    return this.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: 580 } }).setOrigin(0.5);
  }

  private onTap(bg: Phaser.GameObjects.Image, act: () => void) {
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > 30 || this.time.now - this.shownAt < 400) return; // a swipe, or a tap still meant for the game
      play('tap');
      act();
    });
  }

  private button(y: number, label: string, act: () => void, trim = VIOLET) {
    const bg = frame(this, 360, y, 420, 96, trim, STONE).press();
    this.add.text(360, y, label, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '44px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    this.onTap(bg, act);
  }

  private leave(pair: PairKey | null) {
    this.scene.resume('MazeScene');
    this.scene.stop();
    this.twins.onDone(pair);
  }
}
