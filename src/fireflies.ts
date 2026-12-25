// Fireflies: tap twelve of them in fifteen seconds, and keep your fingers off the wasps.
import Phaser from 'phaser';
import { themeOf } from './dungeon';
import { shake } from './juice';
import { Minigame } from './minigame';
import { play } from './sound';
import { blend, READ_FONT } from './ui';

// One row per part of the dungeon. `speed`: of the fireflies, in pixels a second. Wasps are a little faster.
export const SWARMS = [
  { speed: 190, wasps: 2 },
  { speed: 250, wasps: 3 },
  { speed: 310, wasps: 4 },
  { speed: 370, wasps: 6 },
];
export const CATCH = 12;
const TIME_MS = 15000;
const STING_MS = 3000; // what a wasp costs
const OUT = 3; // fireflies in the air at once
const BACK_MS = 450; // before another comes for the one you caught
const CALM_MS = 700; // a wasp that stung can't sting again for this long, so a double tap costs one sting
const WASP_HURRY = 1.15;
const REACH = { firefly: 72, wasp: 48 }; // how close to its middle a tap counts
const READY_MS = 1000;
const FIELD = { left: 40, right: 680, top: 300, bottom: 1150 };
const MARGIN = 45; // bugs turn back this far from the edge
const GLOW = 0xd8ff6a;

type Kind = keyof typeof REACH;
type Bug = { kind: Kind; x: number; y: number; angle: number; turn: number; until: number; calm: number; phase: number; img: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Arc[] };

/** What a tap at (x, y) gets: the nearest firefly in reach, or else the nearest wasp. A firefly always wins over a wasp. */
export function tapped<T extends { kind: Kind; x: number; y: number }>(bugs: T[], x: number, y: number): T | null {
  const far = (b: T) => Math.hypot(b.x - x, b.y - y);
  const near = bugs.filter((b) => far(b) <= REACH[b.kind]).sort((a, b) => far(a) - far(b));
  return near.find((b) => b.kind === 'firefly') ?? near[0] ?? null;
}

export const FIREFLIES: Minigame = {
  name: 'Fireflies',
  rules: `Tap ${CATCH} fireflies in ${TIME_MS / 1000} seconds. Leave the striped wasps alone: a sting costs you ${STING_MS / 1000} seconds.`,
  play(scene, floor, zone, done) {
    const { speed, wasps } = SWARMS[zone];
    const theme = themeOf(floor);
    const rnd = Phaser.Math.FloatBetween;

    const title = scene.add.text(360, 215, 'Get ready...', { fontFamily: READ_FONT, fontSize: '36px', color: '#e9d8ff', fontStyle: 'bold' }).setOrigin(0.5);
    const bar = scene.add.rectangle(360, 258, 400, 12, 0xffd166);
    const [midX, midY] = [(FIELD.left + FIELD.right) / 2, (FIELD.top + FIELD.bottom) / 2];
    scene.add.rectangle(midX, midY, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top, 0x0b1512).setStrokeStyle(12, theme.cap);
    const grass = scene.add.graphics();
    for (let i = 0; i < 46; i++) {
      const [x, y] = [rnd(FIELD.left + 25, FIELD.right - 25), rnd(FIELD.top + 45, FIELD.bottom - 15)];
      grass.lineStyle(4, blend(0x0b1512, 0x3f7a4c, rnd(0.25, 0.55)), 1);
      for (const lean of [-9, 0, 9]) grass.lineBetween(x + lean / 2, y, x + lean, y - rnd(14, 26));
    }
    // One light for each you need.
    const lights = Array.from({ length: CATCH }, (_, i) => scene.add.circle(360 + (i - (CATCH - 1) / 2) * 46, 1200, 14, 0x1d1630).setStrokeStyle(4, 0x6a5c8c));

    let time = -READY_MS; // the hunt starts at 0
    let caught = 0;
    let over = false;
    let bugs: Bug[] = [];
    let coming: number[] = []; // when each new firefly turns up

    // Never close to `from`, where you just tapped, so one spot can't catch them all.
    const add = (kind: Kind, from?: { x: number; y: number }) => {
      let [x, y] = [0, 0];
      do [x, y] = [rnd(FIELD.left + MARGIN, FIELD.right - MARGIN), rnd(FIELD.top + MARGIN, FIELD.bottom - MARGIN)];
      while (from && Math.hypot(from.x - x, from.y - y) < 220);
      const glow = kind === 'firefly' ? [70, 46].map((r) => scene.add.circle(x, y, r, GLOW, 0.16).setBlendMode(Phaser.BlendModes.ADD)) : [];
      const img = scene.add.image(x, y, kind).setScale(0);
      scene.tweens.add({ targets: img, scale: kind === 'firefly' ? 4.6 : 5, duration: 180, ease: 'Back.easeOut' });
      bugs.push({ kind, x, y, angle: rnd(0, Math.PI * 2), turn: 0, until: 0, calm: 0, phase: rnd(0, 6), img, glow });
    };
    for (let i = 0; i < OUT; i++) add('firefly');
    for (let i = 0; i < wasps; i++) add('wasp');
    let last = { x: midX, y: midY };

    const fly = (b: Bug, ms: number) => {
      const wasp = b.kind === 'wasp';
      if (time >= b.until) {
        // Fireflies drift in long curves. Wasps dart about in straight lines.
        b.turn = wasp ? 0 : rnd(-2.2, 2.2);
        if (wasp) b.angle += rnd(-1.9, 1.9);
        b.until = time + (wasp ? rnd(160, 420) : rnd(500, 1100));
      }
      b.angle += (b.turn * ms) / 1000;
      const far = (speed * (wasp ? WASP_HURRY : 1) * ms) / 1000;
      b.x += Math.cos(b.angle) * far;
      b.y += Math.sin(b.angle) * far;
      if (b.x < FIELD.left + MARGIN || b.x > FIELD.right - MARGIN) b.angle = Math.PI - b.angle;
      if (b.y < FIELD.top + MARGIN || b.y > FIELD.bottom - MARGIN) b.angle = -b.angle;
      b.x = Phaser.Math.Clamp(b.x, FIELD.left + MARGIN, FIELD.right - MARGIN);
      b.y = Phaser.Math.Clamp(b.y, FIELD.top + MARGIN, FIELD.bottom - MARGIN);
      b.phase += ms / 1000;
      b.img.setPosition(b.x + (wasp ? rnd(-3, 3) : 0), b.y + (wasp ? rnd(-3, 3) : 0)).setFlipX(Math.cos(b.angle) < 0);
      for (const g of b.glow) g.setPosition(b.x, b.y).setScale(1 + Math.sin(b.phase * 5) * 0.18);
    };

    const stop = () => {
      scene.events.off('update', tick);
      scene.input.off('pointerdown', tap);
    };
    const finish = (won: boolean) => {
      over = true;
      stop();
      title.setText(won ? 'You caught them all!' : `Time's up! ${caught} of ${CATCH}`).setColor(won ? '#ffd166' : '#ff8a80');
      if (!won) play('lampOut');
      scene.time.delayedCall(1300, () => done(won));
    };
    const word = (x: number, y: number, msg: string, color: string) => {
      const t = scene.add.text(x, y - 40, msg, { fontFamily: READ_FONT, fontSize: '40px', color, fontStyle: 'bold', stroke: '#07050d', strokeThickness: 8 }).setOrigin(0.5);
      scene.tweens.add({ targets: t, y: y - 120, alpha: 0, duration: 800, onComplete: () => t.destroy() });
    };

    // On touch, not on release: the moment your finger lands is what counts.
    const tap = (p: Phaser.Input.Pointer) => {
      if (over || time < 0) return;
      const b = tapped(bugs.filter((o) => o.calm <= time), p.x, p.y);
      if (!b) return;
      if (b.kind === 'wasp') {
        b.calm = time + CALM_MS;
        time += STING_MS;
        for (const o of bugs) { // the clock jumps, but nothing that waits on it should
          o.until += STING_MS;
          if (o.calm > 0) o.calm += STING_MS;
        }
        coming = coming.map((c) => c + STING_MS);
        play('sting');
        shake(scene, 180, 0.012);
        word(b.x, b.y, `-${STING_MS / 1000}s`, '#ff8a80');
        bar.setFillStyle(0xff5a5a);
        scene.time.delayedCall(350, () => bar.setFillStyle(0xffd166));
        return;
      }
      last = { x: p.x, y: p.y };
      bugs = bugs.filter((o) => o !== b);
      coming.push(time + BACK_MS);
      play('firefly', caught);
      const light = lights[caught++];
      b.glow.forEach((g) => g.destroy());
      const ring = scene.add.circle(b.x, b.y, 40).setStrokeStyle(7, GLOW);
      scene.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 320, onComplete: () => ring.destroy() });
      scene.tweens.add({ targets: b.img, x: light.x, y: light.y, scale: 1.5, duration: 300, ease: 'Cubic.easeIn', onComplete: () => {
        b.img.destroy();
        light.setFillStyle(GLOW).setStrokeStyle(4, 0xffffff);
      } });
      title.setText(`${caught} of ${CATCH}`);
      if (caught === CATCH) finish(true);
    };

    const tick = (_: number, delta: number) => {
      const ms = Math.min(delta, 50);
      const before = time;
      time += ms;
      for (const b of bugs) fly(b, ms);
      if (time < 0) return;
      if (before < 0) title.setText(`Catch ${CATCH}!`).setColor('#ffd166');
      bar.setScale(Math.max(0, 1 - time / TIME_MS), 1);
      if (time >= TIME_MS) return finish(false);
      const due = coming.filter((c) => c <= time).length;
      coming = coming.filter((c) => c > time);
      for (let i = 0; i < due; i++) add('firefly', last);
    };

    scene.events.on('update', tick);
    scene.events.once('shutdown', stop);
    scene.input.on('pointerdown', tap);
  },
};
