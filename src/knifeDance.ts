// Knife Dance: the Outcast throws daggers down three lanes. Swipe left and right to dodge them for fifteen seconds.
import Phaser from 'phaser';
import { themeOf } from './dungeon';
import { shake } from './juice';
import { Minigame } from './minigame';
import { play } from './sound';
import { savedHero } from './sprites';
import { blend, READ_FONT } from './ui';

// One row per part of the dungeon. `gap`: ms between throws, shrinking to HURRY of that by the end. `fall`: ms for a dagger to reach you.
// `pairs`: the share of throws that fill two lanes.
export const DANCES = [
  { gap: 800, fall: 1100, pairs: 0.25 },
  { gap: 700, fall: 1000, pairs: 0.4 },
  { gap: 620, fall: 900, pairs: 0.5 },
  { gap: 560, fall: 820, pairs: 0.6 },
  { gap: 500, fall: 750, pairs: 0.7 },
];
const DANCE_MS = 15000;
const HURRY = 0.75;
const LANES = [155, 360, 565]; // x of each
const THROW_Y = 400;
const HERO_Y = 1030;
const END_Y = 1125;
const STEP_MS = 100; // to change lanes
const HIT = { x: 75, y: 55 }; // a dagger this close to the hero's middle hits
const SWIPE = 30;

/** The lanes to throw down. A single goes for where you stand. A pair leaves one lane free, never two steps from the last one it left. */
export function pickLanes(pairs: number, hero: number, lastFree: number) {
  if (Math.random() >= pairs) return { lanes: [hero], free: lastFree };
  const near = [0, 1, 2].filter((l) => Math.abs(l - lastFree) <= 1);
  const moved = near.filter((l) => l !== hero); // better if you have to move
  const from = moved.length ? moved : near;
  const free = from[Math.floor(Math.random() * from.length)];
  return { lanes: [0, 1, 2].filter((l) => l !== free), free };
}

export const KNIFE_DANCE: Minigame = {
  name: 'Knife Dance',
  rules: 'He throws daggers down three lanes. Swipe left and right to dodge them for 15 seconds. One hit and you lose.',
  play(scene, floor, zone, done) {
    const { gap, fall, pairs } = DANCES[zone];
    const theme = themeOf(floor);
    const speed = (HERO_Y - THROW_Y) / fall;

    const title = scene.add.text(360, 220, 'Get ready...', { fontFamily: READ_FONT, fontSize: '36px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    const bar = scene.add.rectangle(360, 258, 400, 12, 0xffd166);
    scene.add.rectangle(360, 710, 640, 850, theme.tiles[0]).setStrokeStyle(12, theme.cap);
    for (const x of LANES) scene.add.rectangle(x, 755, 185, 740, blend(theme.tiles[0], 0xffffff, 0.06));
    const thrower = scene.add.image(360, 340, 'outcast').setScale(7);
    const hero = scene.add.image(LANES[1], HERO_Y, savedHero()).setScale(7);

    let lane = 1;
    let free = 1;
    let time = -900; // the dance starts at 0
    let wait = 0;
    let over = false;
    let daggers: Phaser.GameObjects.Image[] = [];

    const step = (by: number) => {
      const to = lane + by;
      if (over || to < 0 || to > 2) return;
      lane = to;
      hero.setFlipX(by < 0);
      play('glide', 1);
      scene.tweens.killTweensOf(hero);
      scene.tweens.add({ targets: hero, x: LANES[lane], duration: STEP_MS, ease: 'Sine.easeOut' });
    };

    // A lane changes as soon as the finger has moved far enough, without waiting for it to lift. One lane per swipe.
    let usedDown = -1;
    const onSwipe = (p: Phaser.Input.Pointer) => {
      const dx = p.x - p.downX;
      if (p.downTime === usedDown || Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(p.y - p.downY)) return;
      usedDown = p.downTime;
      step(Math.sign(dx));
    };
    const onMove = (p: Phaser.Input.Pointer) => {
      if (p.isDown) onSwipe(p);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };

    const stop = () => {
      scene.events.off('update', tick);
      scene.input.off('pointermove', onMove);
      scene.input.off('pointerup', onSwipe);
      scene.input.keyboard?.off('keydown', onKey);
    };
    const finish = (won: boolean) => {
      over = true;
      stop();
      title.setText(won ? 'Not a scratch!' : 'You were hit!').setColor(won ? '#ffd166' : '#ff8a80');
      if (!won) {
        play('strike');
        shake(scene, 200, 0.012);
        hero.setTint(0xff6b6b);
      }
      scene.time.delayedCall(1300, () => done(won));
    };

    const tick = (_: number, delta: number) => {
      const ms = Math.min(delta, 50); // a slow frame mustn't carry a dagger past you
      const before = time;
      time += ms;
      if (time < 0) return;
      if (before < 0) title.setText('Dodge!').setColor('#ffd166');
      bar.setScale(Math.max(0, 1 - time / DANCE_MS), 1);
      for (const d of daggers) d.y += speed * ms;
      if (daggers.some((d) => Math.abs(d.y - HERO_Y) < HIT.y && Math.abs(d.x - hero.x) < HIT.x)) return finish(false);
      daggers = daggers.filter((d) => {
        if (d.y < END_Y) return true;
        d.destroy();
        return false;
      });
      if (time >= DANCE_MS) return finish(true);
      wait -= ms;
      // The last throw has to be past you when the time runs out.
      if (wait > 0 || time + (END_Y - THROW_Y) / speed > DANCE_MS) return;
      wait += gap * (1 - (1 - HURRY) * (time / DANCE_MS));
      const thrown = pickLanes(pairs, lane, free);
      free = thrown.free;
      play('dagger');
      scene.tweens.add({ targets: thrower, x: thrown.lanes.reduce((sum, l) => sum + LANES[l], 0) / thrown.lanes.length, duration: 120 });
      for (const l of thrown.lanes) daggers.push(scene.add.image(LANES[l], THROW_Y, 'dagger').setScale(6).setAngle(90));
    };

    scene.events.on('update', tick);
    scene.events.once('shutdown', stop);
    scene.input.on('pointermove', onMove);
    scene.input.on('pointerup', onSwipe); // a flick too quick to have been seen moving
    scene.input.keyboard?.on('keydown', onKey);
  },
};
