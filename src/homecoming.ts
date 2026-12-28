// The scenes between two runs, as acts: the way home through the snow, and your room. AftermathScene plays them after a first win, DraggedScene after a death.
// They only show things, and can be cut off at any moment. The words are in src/homeLines.ts.
import Phaser from 'phaser';
import type { Act } from './act';
import { BED_SPOT, BLANKET, BLANKET_SPOT, BOOK, FIRE_SPOT, ROOM, SOUP, TABLE, TABLE_SPOT } from './homeArt';
import type { Hero } from './heroes';
import { play } from './sound';
import { SPRITE_PAD, SPRITE_SIZE } from './sprites';
import { LANTERN, LIT_WINDOWS, VALE_DOOR, VALE_NIGHT, YOUR_HOUSE } from './storyArt';
import { TITLE_PX } from './titleArt';
import { PIXEL_FONT } from './ui';

const px = (art: number) => art * TITLE_PX;

// ---- Outside ----

const SMALL = 4; // screen pixels to one of a hero's, in the village
const BIG = 8; // and in the room
const HALF = (SMALL * SPRITE_SIZE) / 2;

// Where the feet go: out of the dungeon's door, down to the path, and along it to your house.
const WAY = [{ x: px(VALE_DOOR.x), y: px(VALE_DOOR.base) - 4 }, { x: 176, y: 680 }, { x: px(YOUR_HOUSE.x), y: 668 }].map((p) => new Phaser.Math.Vector2(p));
const DOWN = WAY[0].distance(WAY[1]);
const WAY_LONG = DOWN + WAY[1].distance(WAY[2]);
const along = (s: number) => (s < DOWN ? WAY[0].clone().lerp(WAY[1], Math.max(0, s) / DOWN) : WAY[1].clone().lerp(WAY[2], Math.min(1, (s - DOWN) / (WAY_LONG - DOWN))));
const shownAt = (s: number) => Phaser.Math.Clamp(s / 24, 0, 1); // in the dungeon's doorway it's dark

export function village(act: Act) {
  act.add(act.scene.add.image(0, 0, VALE_NIGHT).setOrigin(0).setScale(TITLE_PX));
  for (const w of LIT_WINDOWS) flicker(act, act.light(px(w.x), px(w.y), 110, 0xffa040, 0.32));
}

function flicker(act: Act, glow: Phaser.GameObjects.Image) {
  act.tween({ targets: glow, alpha: glow.alpha * 1.3, duration: 170 + Math.random() * 120, yoyo: true, repeat: -1 });
}

// Somebody's home: your windows light up, and the chimney smokes.
function lightUp(act: Act) {
  play('torch');
  for (const x of YOUR_HOUSE.panes) act.tween({ targets: act.add(act.scene.add.rectangle(px(x + 0.5), px(YOUR_HOUSE.pane), 12, 16, 0xffc65a).setAlpha(0), 0.1), alpha: 1, duration: 260 });
  const glow = act.light(px(YOUR_HOUSE.x), px(YOUR_HOUSE.pane), 130, 0xffa040, 0, 0.2);
  act.tween({ targets: glow, alpha: 0.42, duration: 400, onComplete: () => flicker(act, glow) });
  for (let i = 0; i < 3; i++) {
    const puff = act.add(act.scene.add.rectangle(px(YOUR_HOUSE.smoke.x), px(YOUR_HOUSE.smoke.y), 12, 12, 0xb8c0e0).setAlpha(0), 0.1);
    act.tween({ targets: puff, x: puff.x + 34, y: puff.y - 84, scale: { from: 0.7, to: 2 }, alpha: { from: 0.5, to: 0 }, delay: 300 + i * 900, duration: 2700, repeat: -1 });
  }
}

const WALK_MS = 3000;
/** You walk home with your lantern, and light the fire. */
export function walkHome(act: Act, look: string, after = 600) {
  const hero = act.add(act.scene.add.image(0, 0, look).setScale(SMALL).setAlpha(0), 1);
  const lamp = act.add(act.scene.add.image(0, 0, LANTERN).setScale(2.5).setAlpha(0), 1.1);
  const glow = act.light(0, 0, 130, 0xffa040, 0, 0.9);
  const way = { s: 0 };
  let gone = 1;
  const move = () => {
    const p = along(way.s);
    hero.setPosition(p.x, p.y - HALF - Math.abs(Math.sin(way.s / 13)) * 5).setAlpha(shownAt(way.s) * gone);
    lamp.setPosition(p.x + 26, hero.y + 14).setAlpha(hero.alpha);
    glow.setPosition(lamp.x, lamp.y).setAlpha(hero.alpha * 0.5);
  };
  act.tween({ targets: way, s: WAY_LONG, delay: after, duration: WALK_MS, onUpdate: move });
  for (let i = 0; i < 9; i++) act.at(after + 200 + i * 310, () => play('step', 0.3));
  const fade = { t: 1 };
  act.tween({ targets: fade, t: 0, delay: after + WALK_MS, duration: 260, onUpdate: () => ((gone = fade.t), move()) });
  act.at(after + WALK_MS + 500, () => lightUp(act));
}

const DARK_MS = 1000;
const TUG_MS = 430;
const TUGS = 7;
const REST_AFTER = 4; // tugs until they stop for breath
const REST_MS = 760;
const ROPE = 58; // from their feet to yours

/** Your lantern goes out in the dark, and `by` drags you home by the boots. Returns how long it takes. */
export function dragHome(act: Act, look: string, by: string) {
  const { scene } = act;
  // What you see last: the lantern beside you, and then nothing.
  const dark = act.add(scene.add.rectangle(360, 640, 720, 1280, 0x07050d), 2);
  const lying = act.add(scene.add.image(330, 470, look).setScale(BIG).setAngle(-90), 2.1);
  const lamp = act.add(scene.add.image(450, 494, LANTERN).setScale(TITLE_PX), 2.1);
  const flame = act.light(450, 494, 300, 0xffa040, 0.6, 2.2);
  act.tween({ targets: flame, alpha: 0.25, duration: 90, yoyo: true, repeat: 2 });
  act.at(560, () => {
    play('lampOut');
    act.tween({ targets: flame, alpha: 0, scale: flame.scale * 0.3, duration: 200 });
    act.tween({ targets: [lying, lamp], alpha: 0, duration: 260 });
  });
  act.tween({ targets: dark, alpha: 0, delay: DARK_MS, duration: 400 });

  const you = act.add(scene.add.image(0, 0, look).setScale(SMALL).setAlpha(0), 1);
  const them = act.add(scene.add.image(0, 0, by).setScale(SMALL).setFlipX(true).setAlpha(0), 1.1); // backwards, with both hands on your boots
  const trail = act.add(scene.add.graphics(), 0.5);
  const way = { them: 0, you: -ROPE - 20, lean: 0, gone: 1 };
  let drawn = 0;
  const move = () => {
    const a = along(way.them);
    const b = along(way.you);
    them.setPosition(a.x + 14, a.y - HALF).setAngle(way.lean).setAlpha(shownAt(way.them) * way.gone);
    const turn = Phaser.Math.RadToDeg(Math.atan2(a.y - b.y, a.x - b.x));
    you.setPosition(b.x - 8, b.y - 20).setAngle(-90 + Phaser.Math.Clamp(turn, -10, 35)).setAlpha(shownAt(way.you) * way.gone);
    for (; drawn < way.you; drawn += 8) {
      const p = along(drawn);
      trail.fillStyle(0x2a3560, 0.55).fillRect(Math.round((p.x - 8) / 4) * 4, Math.round((p.y - 6) / 4) * 4, 8, 4);
    }
  };
  move();
  const step = WAY_LONG / TUGS;
  const from = DARK_MS + 250;
  const when = (i: number) => from + i * TUG_MS + (i >= REST_AFTER ? REST_MS : 0);
  for (let i = 0; i < TUGS; i++) {
    const s = step * (i + 1);
    act.tween({ targets: way, them: s, lean: 14, delay: when(i), duration: 150, ease: 'Quad.easeOut', onUpdate: move });
    act.tween({ targets: way, you: s - ROPE, lean: 0, delay: when(i) + 130, duration: 210, ease: 'Back.easeOut', onUpdate: move });
    act.at(when(i) + 130, () => {
      play('scrape');
      if (way.you > 0) act.burst(you.x, you.y + 18, [0xdfe6ff, 0xa9bbea], 5, 34, 1.2);
    });
  }
  // Halfway they let go, and catch their breath.
  act.at(when(REST_AFTER - 1) + TUG_MS, () => {
    play('huff');
    act.tween({ targets: them, scaleY: SMALL * 0.88, y: them.y + 4, duration: 170, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    const drop = act.add(scene.add.rectangle(them.x + 30, them.y - 34, 8, 12, 0x9be8ff), 1.3);
    act.tween({ targets: drop, y: drop.y + 26, x: drop.x + 12, alpha: 0, duration: 620, ease: 'Quad.easeIn' });
  });
  const home = when(TUGS) + 60;
  act.tween({ targets: way, you: WAY_LONG, gone: 0, delay: home, duration: 340, onUpdate: move });
  act.at(home + 380, () => lightUp(act));
  return home + 1300;
}

// ---- In your room ----

function room(act: Act) {
  const { scene } = act;
  act.add(scene.add.image(0, 0, ROOM).setOrigin(0).setScale(TITLE_PX));
  for (let i = 0; i < 9; i++) {
    const x = px(FIRE_SPOT.x) + (i - 4) * 9;
    const tall = 66 - Math.abs(i - 4) * 11;
    const tongue = act.add(scene.add.rectangle(x, px(FIRE_SPOT.y) - 8, 14, tall, [0xff6b35, 0xffb347, 0xffe27a][i % 3]).setOrigin(0.5, 1), 0.1 + (i % 3) * 0.01);
    act.tween({ targets: tongue, scaleY: 0.55, x: x + 5, duration: 210 + ((i * 67) % 160), yoyo: true, repeat: -1 });
  }
  flicker(act, act.light(px(FIRE_SPOT.x), px(FIRE_SPOT.y) - 40, 330, 0xffa040, 0.34, 1.5));
  act.add(scene.add.image(px(TABLE_SPOT.x), px(TABLE_SPOT.y), TABLE).setOrigin(0.5, 0).setScale(TITLE_PX), 1);
}

const onTable = (act: Act, key: string, x: number) => act.add(act.scene.add.image(px(x), px(TABLE_SPOT.y) + 4, key).setOrigin(0.5, 1).setScale(TITLE_PX), 1.1);

function snore(act: Act, x: number, y: number, after = 0) {
  for (let i = 0; i < 3; i++) {
    const z = act.add(act.scene.add.text(x, y, 'z', { fontFamily: PIXEL_FONT, fontSize: '40px', color: '#cfdcff' }).setOrigin(0.5).setStroke('#0b0813', 8).setAlpha(0), 1.6);
    const drift = { t: 0 };
    act.tween({
      targets: drift,
      t: 1,
      delay: after + i * 900,
      duration: 2700,
      repeat: -1,
      onUpdate: () => z.setPosition(x + drift.t * 40 + Math.sin(drift.t * 7) * 8, y - drift.t * 100).setScale(0.6 + drift.t * 0.7).setAlpha(Math.min(1, drift.t * 5, (1 - drift.t) * 3)),
    });
  }
}

/** You read by the fire, nod off, wake up with a start, and then you're gone. */
export function study(act: Act, look: string) {
  const { scene } = act;
  room(act);
  const foot = px(TABLE_SPOT.y) + 60;
  const hero = act.add(scene.add.image(px(TABLE_SPOT.x) - 16, foot, look).setOrigin(0.5, 1).setScale(BIG), 0.6);
  hero.setCrop(0, 0, SPRITE_SIZE + 2 * SPRITE_PAD, 10); // what the table hides, or their feet stick out under it as they slump
  const book = onTable(act, BOOK, TABLE_SPOT.x + 6);
  const candle = act.add(scene.add.rectangle(px(TABLE_SPOT.x) + 68, px(TABLE_SPOT.y) + 4, 12, 28, 0xf4ead8).setOrigin(0.5, 1), 1.1);
  const wick = act.add(scene.add.rectangle(candle.x, candle.y - 28, 8, 14, 0xffe27a).setOrigin(0.5, 1), 1.1);
  act.tween({ targets: wick, scaleY: 0.7, duration: 190, yoyo: true, repeat: -1 });
  flicker(act, act.light(candle.x, candle.y - 34, 100, 0xffc46b, 0.4, 1.5));

  const page = (ms: number) =>
    act.at(ms, () => {
      const leaf = act.add(scene.add.rectangle(book.x, book.y - 6, 22, 14, 0xfffaf0).setOrigin(0, 1), 1.2);
      act.tween({ targets: leaf, scaleX: -1, duration: 260, onComplete: () => leaf.setVisible(false) });
      play('glide', 1);
    });
  const nod = (ms: number, angle: number, down: number, slow: number) => act.tween({ targets: hero, angle, y: foot + down, delay: ms, duration: slow, ease: 'Sine.easeInOut' });
  const jolt = (ms: number) => {
    act.tween({ targets: hero, angle: 0, y: foot, delay: ms, duration: 90 });
    act.tween({ targets: hero, scaleY: BIG * 1.07, delay: ms + 90, duration: 80, yoyo: true });
  };
  page(900);
  page(2000);
  nod(2700, 11, 10, 900);
  jolt(3750);
  page(4300);
  nod(4900, 14, 14, 1200);
  jolt(6250);
  nod(7000, 20, 18, 1000);
  act.at(8000, () => act.tween({ targets: hero, scaleY: BIG * 1.03, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
  snore(act, hero.x + 74, px(TABLE_SPOT.y) - 100, 8000);
}

// Round whose head the bandage goes, and where: the first column, the first of two rows, and how wide it is.
const FOREHEAD: Partial<Record<Hero, [number, number, number]>> = {
  wizard: [3, 3, 9],
  broomRider: [3, 5, 9],
  emberRogue: [4, 2, 8],
  moonGirl: [2, 3, 8],
  petra: [1, 3, 9],
  moose: [8, 6, 7],
  gibbz: [10, 5, 6],
  nib: [5, 3, 9],
  fojo: [1, 3, 13],
  sasha: [4, 3, 11],
  latch: [1, 2, 14],
};

/** You're in bed, bandaged and snoring. Whoever dragged you here has made soup. */
export function sickbed(act: Act, who: Hero, look: string, by: string) {
  const { scene } = act;
  room(act);
  const x = px(BED_SPOT.x);
  const y = px(BED_SPOT.y) - 18;
  act.add(scene.add.image(x, y, look).setScale(BIG).setAngle(-90), 0.6);
  // The bandage goes round your head, whatever shape it has: the same drawing again, in white, and only two rows of it.
  const band = act.add(scene.add.image(x, y, look).setScale(BIG).setAngle(-90).setTint(0xf4f0ff).setTintMode(Phaser.TintModes.FILL), 0.61);
const [col, row, wide] = FOREHEAD[who] ?? [3, 4, 9];
  band.setCrop(SPRITE_PAD + col, SPRITE_PAD + row, wide, 2);
  const blanket = act.add(scene.add.image(px(BLANKET_SPOT.x), px(BLANKET_SPOT.y), BLANKET).setOrigin(0.5, 1).setScale(TITLE_PX), 0.7);
  act.tween({ targets: blanket, scaleY: TITLE_PX * 1.09, duration: 1350, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  snore(act, x - 30, y - 70, 300);

  const soup = onTable(act, SOUP, TABLE_SPOT.x - 6);
  for (let i = 0; i < 3; i++) {
    const steam = act.add(scene.add.rectangle(soup.x + (i - 1) * 12, soup.y - 24, 8, 8, 0xf4ecff).setAlpha(0), 1.2);
    act.tween({ targets: steam, y: steam.y - 54, x: steam.x + 10, alpha: { from: 0.55, to: 0 }, delay: i * 500, duration: 1500, repeat: -1 });
  }
  const foot = 744;
  const them = act.add(scene.add.image(px(101), foot, by).setOrigin(0.5, 1).setScale(BIG), 1.3);
  act.tween({ targets: them, scaleY: BIG * 1.03, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  act.at(900, () => {
    play('heal');
    act.tween({ targets: them, y: foot - 22, duration: 150, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
  });
}
