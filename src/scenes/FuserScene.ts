import Phaser from 'phaser';
import { FUSIONS } from '../fusion';
import { shake } from '../juice';
import { mergeRunes, runeInfo, Runes } from '../runes';
import { play } from '../sound';
import { pairInfo, spellInfo } from '../spells';
import { blend, frame, GOLD, iconKey, PANEL, PIXEL_FONT, READ_FONT, STONE, VIOLET } from '../ui';

// What the talks with those who fuse spells share: the Twins (TwinsScene) and the Tinker (TinkerScene). Their panel, their buttons, and
// two spells becoming one.

export type Fusion = (typeof FUSIONS)[number];
type Look = { name: string; sprite: string; trim: number; text: string };

export abstract class FuserScene extends Phaser.Scene {
  private shownAt = 0; // when this screen came up
  private look: Look;

  constructor(key: string, look: Look) {
    super(key);
    this.look = look;
  }

  protected clear(shade: number) {
    this.children.removeAll(true);
    this.shownAt = this.time.now;
    this.add.rectangle(360, 640, 720, 1280, 0x07050d, shade).setInteractive();
  }

  // The two spells spiral into each other, and what's left is the new one.
  protected merge(f: Fusion, quote: string, runes: Runes, then: () => void) {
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
        this.text(360, 840, quote, 28, '#e9d8ff');
        const { [f.key]: one, [f.with]: two } = runes;
        const rune = one && two && mergeRunes(one, two); // two of a kind: they've made a deep one
        if (rune) this.text(360, 906, `Their runes joined too: ${runeInfo(rune).name}!`, 28, runeInfo(rune).text).setFontStyle('bold');
        this.time.delayedCall(500, () => this.button(980, 'Continue', then, GOLD));
      },
    });
  }

  // Two icons, a plus, and what they make.
  protected formula(f: Fusion, y: number) {
    this.add.image(175, y, iconKey(f.key)).setScale(5);
    this.text(265, y, '+', 48, '#cbbbe8');
    this.add.image(355, y, iconKey(f.with)).setScale(5);
    this.text(445, y, '=', 48, '#cbbbe8');
    this.add.image(545, y, `icon-${f.pair}`).setScale(6.4);
  }

  // The panel, with them and what they say.
  protected card(quote: string, height = 820) {
    const y = 755 - height / 2; // the middle of their picture
    const { name, sprite, trim, text } = this.look;
    frame(this, 360, 640, 660, height, trim, PANEL);
    this.add.image(140, y, sprite).setScale(8);
    this.add.text(230, y - 45, name, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '48px', color: text }).setOrigin(0, 0.5);
    this.add.text(230, y + 30, quote, { fontFamily: READ_FONT, fontSize: '26px', color: '#e9d8ff', wordWrap: { width: 430 } }).setOrigin(0, 0.5);
  }

  /** Which two to fuse: a row for each, and a way out. The panel grows if there are more than three. */
  protected choices(quote: string, question: string, all: Fusion[], act: (f: Fusion) => void, leave: () => void) {
    const more = Math.max(0, all.length - 3) * 60;
    const top = 600 - more;
    this.clear(0.8);
    this.card(quote, 820 + more * 2);
    this.text(360, top - 95, question, 32, '#e9d8ff').setFontStyle('bold');
    this.button(980 + more, 'Not now', leave);
    all.forEach((f, i) => {
      const y = top + i * 120;
      const { name } = pairInfo(f.pair);
      const bg = frame(this, 360, y, 580, 106, f.color, STONE).press();
      this.add.image(130, y, `icon-${f.pair}`).setScale(4.6);
      this.add.text(190, y - 18, name, { fontFamily: READ_FONT, fontSize: '34px', color: this.css(f.color), fontStyle: 'bold' }).setOrigin(0, 0.5);
      this.add.text(190, y + 22, `${spellInfo(f.key).name} + ${spellInfo(f.with).name}`, { fontFamily: READ_FONT, fontSize: '26px', color: '#cbbbe8' }).setOrigin(0, 0.5);
      this.onTap(bg, () => act(f));
    });
  }

  /** What it makes, with one paragraph after another. */
  protected about(f: Fusion, lines: [string, string][]) {
    frame(this, 360, 640, 660, 1120, this.look.trim, PANEL);
    this.formula(f, 210);
    this.add.text(360, 320, pairInfo(f.pair).name, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '56px', color: this.css(f.color) }).setOrigin(0.5);
    let y = 375;
    for (const [msg, color] of lines) {
      const t = this.add.text(70, y, msg, { fontFamily: READ_FONT, fontSize: '26px', color, wordWrap: { width: 580 }, lineSpacing: 3 });
      y += t.height + 18;
    }
  }

  protected css(color: number) {
    return `#${color.toString(16).padStart(6, '0')}`;
  }

  protected text(x: number, y: number, msg: string, size: number, color: string) {
    return this.add.text(x, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, align: 'center', wordWrap: { width: 580 } }).setOrigin(0.5);
  }

  protected onTap(bg: Phaser.GameObjects.Image, act: () => void) {
    bg.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > 30 || this.time.now - this.shownAt < 400) return; // a swipe, or a tap still meant for the game
      play('tap');
      act();
    });
  }

  protected button(y: number, label: string, act: () => void, trim = VIOLET) {
    const bg = frame(this, 360, y, 420, 96, trim, STONE).press();
    this.add.text(360, y, label, { fontFamily: PIXEL_FONT, letterSpacing: 1, fontSize: '44px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    this.onTap(bg, act);
  }
}
