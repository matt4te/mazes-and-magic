// The portraits on the title screen: pages of four that slide sideways, with dots under them. src/heroes.ts says who is on which page.
import Phaser from 'phaser';
import { welcome } from './friend';
import { Found, Hero, heroPages, nearSound, newcomers, PAGE } from './heroes';
import { play } from './sound';
import { DULL, Frame, frame, GOLD, PANEL, PIXEL_FONT, STONE } from './ui';
import { heroLook, starlit } from './unlock';

const W = 720;
export const ROW_Y = 914;
const GAP = 156;
const SIZE = 100; // of a portrait
const FACE = 4.4;
const DOTS_Y = ROW_Y + 65;
const DOT_GAP = 44;
const BAND = { top: ROW_Y - 84, bottom: ROW_Y + 150 }; // where a finger can turn the page

const TAP_PX = 24; // a finger that went further than this wasn't tapping
const TURN_PX = 50; // and this far sideways turns the page
const TURN_MS = 260;

const ROOM_AT_MS = 900; // when the others make room for someone new
const ROOM_MS = 800;
const WALK_MS = 1500;
const NEXT_MS = 1700; // between two arrivals
const MOST_ARRIVING = PAGE - 2; // the places on the first page that aren't taken for good. Only a backup code brings more at once

type Portrait = { all: Phaser.GameObjects.Container; box: Frame; face: Phaser.GameObjects.Image; badge: Phaser.GameObjects.Container };

export class HeroRow {
  open = 0; // the page that shows
  private pages = heroPages();
  private portraits = new Map<Hero, Portrait>();
  private arriving = new Set<Hero>(); // still walking in
  private strip: Phaser.GameObjects.Container; // every page, side by side
  private dots: Phaser.GameObjects.Arc[] = [];
  private star?: Phaser.GameObjects.Star;
  private marker?: { page: number; img: Phaser.GameObjects.Image }; // on a dot
  private drag?: { pointer: Phaser.Input.Pointer; from: number; far: number };
  private chosen: Hero;
  private tired?: Hero;

  /** `star`: the chosen hero has a second look, and a star that says so. */
  constructor(private scene: Phaser.Scene, { chosen, star, depth }: { chosen: Hero; star: boolean; depth: number }) {
    this.chosen = chosen;
    this.strip = scene.add.container(0, 0).setDepth(depth);
    this.pages.forEach((page, p) => page.forEach((h, i) => this.addPortrait(h, this.placeX(p, i, page.length))));
    if (this.pages.length > 1) this.addDots(depth);
    if (star) {
      this.star = scene.add.star(0, 0, 4, 7, 21, 0xffffff).setStrokeStyle(4, 0x0b0813);
      scene.tweens.add({ targets: this.star, scale: 0.6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    const fresh = newcomers();
    if (!fresh.length) this.open = Math.max(0, this.pageOf(chosen)); // someone new always walks in on the first page
    this.strip.setX(-this.open * W);
    this.choose(chosen);
    for (const h of fresh.slice(0, -MOST_ARRIVING)) welcome(h);
    if (fresh.length) this.arrive(fresh.slice(-MOST_ARRIVING));

    scene.input.on('pointerdown', this.grab, this);
    scene.input.on('pointermove', this.follow, this);
    // The finger may be lifted outside the game, or taken by a phone call: neither ends in a pointerup.
    const check = () => this.drag && !this.drag.pointer.isDown && this.letGo();
    scene.events.on('update', check);
    scene.events.once('shutdown', () => scene.events.off('update', check));
  }

  /** Where to put a badge on this hero's portrait: its top left corner (the star has the other). It moves with the portrait and is never dimmed. */
  badge(h: Hero) {
    return this.portraits.get(h)?.badge;
  }

  /** Puts a small picture by the dot of the page this hero is on, for as long as another page is open. */
  flag(h: Hero, texture: string) {
    const page = this.pageOf(h);
    const dot = this.dots[page];
    if (!dot) return;
    const img = this.scene.add.image(dot.x + 13, dot.y - 9, texture).setScale(1.7).setDepth(dot.depth + 1);
    this.marker = { page, img };
    if (dot.alpha < 1) this.scene.tweens.add({ targets: img.setAlpha(0), alpha: 1, delay: ROOM_AT_MS, duration: ROOM_MS }); // the dots are only just appearing
    this.markDots();
  }

  /** Dims whoever rests, chosen or not, and has them snore. */
  rest(h: Hero) {
    const { badge } = this.portraits.get(h) ?? {};
    if (!badge) return;
    this.tired = h;
    for (let i = 0; i < 3; i++) {
      const z = this.scene.add.text(0, 0, 'z', { fontFamily: PIXEL_FONT, fontSize: '34px', color: '#cfdcff' }).setOrigin(0.5).setStroke('#0b0813', 7).setAlpha(0);
      badge.add(z);
      const drift = { t: 0 };
      const move = () => z.setPosition(SIZE * 0.56 + drift.t * 26 + Math.sin(drift.t * 7) * 5, SIZE * 0.3 - drift.t * 62).setScale(0.55 + drift.t * 0.6).setAlpha(Math.min(1, drift.t * 5, (1 - drift.t) * 3));
      this.scene.tweens.add({ targets: drift, t: 1, delay: i * 900, duration: 2700, repeat: -1, onUpdate: move });
    }
    this.choose(this.chosen);
  }

  /** Lights up this hero's portrait, on whichever page it is. */
  choose(h: Hero) {
    this.chosen = h;
    for (const [key, { box, face }] of this.portraits) {
      const on = key === h;
      box.look({ trim: on ? GOLD : DULL, fill: on ? STONE : PANEL, heavy: on });
      if (!this.arriving.has(key)) face.setAlpha(key === this.tired ? (on ? 0.6 : 0.3) : on ? 1 : 0.55);
    }
    this.markStar();
    this.markDots();
  }

  /** Everyone in the look you chose. */
  redress() {
    for (const [h, { face }] of this.portraits) face.setTexture(heroLook(h));
    this.markStar();
  }

  /** The hero so many places on from the chosen one, over every page. */
  next(by: number): Hero {
    const all = this.pages.flat().filter((h) => !this.arriving.has(h));
    const i = all.indexOf(this.chosen);
    return all[(i + by + all.length) % all.length];
  }

  /** Slides to the page this hero is on. */
  show(h: Hero) {
    const page = this.pageOf(h);
    if (page >= 0) this.turn(page);
  }

  /** A finger that came down on the row is sliding: whatever it lifts over wasn't tapped. */
  get sliding() {
    return (this.drag?.far ?? 0) > TAP_PX;
  }

  /** Call as a finger lifts: whether it was a tap. One that slid turned the page instead, or did nothing. */
  tapped(pointer: Phaser.Input.Pointer) {
    const far = Math.max(this.drag?.far ?? 0, pointer.getDistance());
    this.letGo();
    return far <= TAP_PX;
  }

  private pageOf(h: Hero) {
    return this.pages.findIndex((page) => page.includes(h));
  }

  private placeX(page: number, i: number, of: number) {
    return page * W + W / 2 + (i - (of - 1) / 2) * GAP;
  }

  private addPortrait(h: Hero, x: number) {
    const box = frame(this.scene, 0, 0, SIZE, SIZE, DULL, PANEL).setInteractive({ useHandCursor: true }).setData('hero', h);
    const face = this.scene.add.image(0, 0, heroLook(h)).setScale(FACE);
    const badge = this.scene.add.container(-SIZE * 0.41, -SIZE * 0.41);
    const all = this.scene.add.container(x, ROW_Y, [box, face, badge]);
    this.strip.add(all);
    this.portraits.set(h, { all, box, face, badge });
  }

  // ---- Pages ----

  private addDots(depth: number) {
    const n = this.pages.length;
    const x = (i: number) => W / 2 + (i - (n - 1) / 2) * DOT_GAP;
    this.dots = this.pages.map((_, i) => this.scene.add.circle(x(i), DOTS_Y, 7, DULL).setStrokeStyle(3, 0x0b0813).setDepth(depth));
    // One wide zone, since a tap that just missed a dot would start the game.
    const zone = this.scene.add.zone(W / 2, DOTS_Y, n * DOT_GAP + 60, 40).setInteractive({ useHandCursor: true }).setData('dots', true).setDepth(depth);
    zone.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.getDistance() > TAP_PX) return;
      const page = Phaser.Math.Clamp(Math.round((p.worldX - x(0)) / DOT_GAP), 0, n - 1);
      if (page !== this.open) play('tap');
      this.turn(page);
    });
  }

  // The page you're on has a big dot, and the chosen hero's page a gold one.
  private markDots() {
    const gold = this.pageOf(this.chosen);
    this.dots.forEach((dot, i) => dot.setFillStyle(i === gold ? 0xffd166 : i === this.open ? 0xe9d8ff : DULL).setRadius(i === this.open ? 10 : 7));
    this.marker?.img.setVisible(this.marker.page !== this.open);
  }

  private turn(page: number) {
    this.open = page;
    this.markDots();
    this.scene.tweens.killTweensOf(this.strip);
    this.scene.tweens.add({ targets: this.strip, x: -page * W, duration: TURN_MS, ease: 'Cubic.easeOut' });
  }

  private grab(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
    this.drag = undefined;
    if (pointer.worldY < BAND.top || pointer.worldY > BAND.bottom) return;
    if (over.some((o) => !o.getData('hero') && !o.getData('dots'))) return; // a button, or a menu that covers the row
    this.scene.tweens.killTweensOf(this.strip);
    this.drag = { pointer, from: this.strip.x, far: 0 };
  }

  private follow(pointer: Phaser.Input.Pointer) {
    if (!this.drag || pointer !== this.drag.pointer || !pointer.isDown) return;
    this.drag.far = Math.max(this.drag.far, pointer.getDistance());
    if (this.drag.far <= TAP_PX || this.pages.length < 2) return;
    const x = this.drag.from + pointer.worldX - pointer.downX;
    const inside = Phaser.Math.Clamp(x, -(this.pages.length - 1) * W, 0);
    this.strip.setX(inside + (x - inside) * 0.25); // it gives a little past the last page
  }

  private letGo() {
    if (!this.drag) return;
    const { pointer } = this.drag;
    this.drag = undefined;
    const [dx, dy] = [pointer.worldX - pointer.downX, pointer.worldY - pointer.downY];
    const turns = Math.abs(dx) >= TURN_PX && Math.abs(dx) > Math.abs(dy);
    this.turn(Phaser.Math.Clamp(this.open - (turns ? Math.sign(dx) : 0), 0, this.pages.length - 1));
  }

  // ---- Arrivals ----

  // Heroes who have joined, or been rescued, since you were last here. The others move along first, and whoever has no room left slides off to the
  // next page, where a dot lights up for a moment. Then the new ones walk in, the newest last. Nothing announces it.
  private arrive(who: Found[]) {
    const tweens = this.scene.tweens;
    const before = heroPages(who);
    before.forEach((page, p) => page.forEach((h, i) => {
      const { all } = this.portraits.get(h)!;
      const x = all.x;
      all.setX(this.placeX(p, i, page.length));
      tweens.add({ targets: all, x, delay: ROOM_AT_MS, duration: ROOM_MS, ease: 'Sine.easeInOut' });
    }));
    this.dots.forEach((dot, i) => {
      if (before.length < 2) tweens.add({ targets: dot.setAlpha(0), alpha: 1, delay: ROOM_AT_MS, duration: ROOM_MS });
      if (i === 1) tweens.add({ targets: dot, scale: 1.9, delay: ROOM_AT_MS + ROOM_MS * 0.7, duration: 220, yoyo: true, ease: 'Sine.easeOut' });
    });
    who.forEach((h, n) => {
      const { all, box, face } = this.portraits.get(h)!;
      this.arriving.add(h);
      this.strip.bringToTop(all);
      box.disableInteractive().setAlpha(0);
      face.setX(W + 90 - all.x).setAlpha(1).setFlipX(true);
      const delay = ROOM_AT_MS + ROOM_MS + n * NEXT_MS;
      const steps = tweens.add({ targets: face, y: -12, duration: 150, delay, yoyo: true, repeat: -1, ease: 'Quad.easeOut' });
      tweens.add({
        targets: face,
        x: 0,
        delay,
        duration: WALK_MS,
        ease: 'Sine.easeOut',
        onStart: () => play(nearSound(h)),
        onComplete: () => {
          steps.stop();
          welcome(h);
          this.arriving.delete(h);
          face.setY(0).setFlipX(false);
          box.setInteractive({ useHandCursor: true });
          tweens.add({ targets: box, alpha: 1, duration: 350 });
          this.scene.time.delayedCall(900, () => h !== this.chosen && tweens.add({ targets: face, alpha: 0.55, duration: 500 }));
          tweens.add({ targets: face, y: -14, scaleX: FACE * 0.92, scaleY: FACE * 1.08, duration: 170, yoyo: true, ease: 'Quad.easeOut' });
        },
      });
    });
  }

  private markStar() {
    if (!this.star) return;
    this.star.setFillStyle(starlit() ? 0xffffff : 0xffd166).setVisible(this.portraits.has(this.chosen));
    this.portraits.get(this.chosen)?.all.add(this.star.setPosition(SIZE * 0.41, -SIZE * 0.42));
  }
}
