// Orbit on screen: one round of it. The rules are in src/orbit.ts.
import Phaser from 'phaser';
import { shake } from './juice';
import { Orbit, OrbitEvent, ROUNDS } from './orbit';
import { play } from './sound';
import { SPRITE_SIZE } from './sprites';
import { blend, READ_FONT } from './ui';

const CENTER = { x: 360, y: 690 };
const WIDE = 250; // the ring at the start of a round
const NARROW = 120; // and before its last hit
const SIZE = 104; // of a spirit
const RULES = ['Tap as they cross', 'Now their speed swells and sinks', 'Now they turn round without warning'];

type Soul = { icon: string; color: number };

/** Draws the whole screen and calls `done` once. */
export function playOrbit(scene: Phaser.Scene, { round, visit, souls }: { round: number; visit: number; souls: [Soul, Soul] }, done: (won: boolean) => void) {
  const orbit = new Orbit(round, visit);
  const both = blend(souls[0].color, souls[1].color, 0.5);
  const text = (y: number, msg: string, size: number, color: string) => scene.add.text(360, y, msg, { fontFamily: READ_FONT, fontSize: `${size}px`, color, align: 'center', fontStyle: 'bold' }).setOrigin(0.5);
  text(120, `Orbit · ${round + 1} of ${ROUNDS.length}`, 40, '#8ff0e0');
  text(176, RULES[round], 28, '#e9d8ff');
  const call = text(270, 'Watch...', 44, '#ffd166');
  text(1130, 'A miss snaps a strand. Let a crossing go by and that counts too', 24, '#cbbbe8').setFontStyle('normal');

  const ring = scene.add.graphics();
  const thread = scene.add.graphics();
  const bodies = souls.map((s) => scene.add.container(0, 0, [scene.add.circle(0, 0, SIZE / 2, s.color, 0.3).setStrokeStyle(5, s.color), scene.add.image(0, 0, s.icon).setScale((SIZE * 0.72) / SPRITE_SIZE)]));
  // One light to each hit you need.
  const lights = Array.from({ length: orbit.round.hits }, (_, i) => scene.add.circle(360 + (i - (orbit.round.hits - 1) / 2) * 52, 1060, 15, 0x1d1630).setStrokeStyle(4, 0x6a5c8c));

  let wide = WIDE;
  const place = () => {
    const to = WIDE + ((NARROW - WIDE) * orbit.hits) / Math.max(1, orbit.round.hits - 1);
    wide += (Math.max(NARROW, to) - wide) * 0.12;
    [orbit.a, orbit.b].forEach((angle, i) => bodies[i].setPosition(CENTER.x + Math.cos(angle) * wide, CENTER.y + Math.sin(angle) * wide));
  };
  const drawThread = (time: number) => {
    ring.clear().lineStyle(5, both, 0.3).strokeCircle(CENTER.x, CENTER.y, wide);
    thread.clear();
    const [a, b] = bodies;
    const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    for (let s = 0; s < orbit.strands; s++) {
      thread.lineStyle(5, orbit.strands === 1 ? 0xff6f8b : blend(souls[0].color, souls[1].color, s / 2), 0.8).beginPath().moveTo(a.x, a.y);
      for (let i = 1; i <= 16; i++) {
        const t = i / 16;
        const off = Math.sin(t * Math.PI) * ((s - (orbit.strands - 1) / 2) * 26 + Math.sin(time / 200 + s * 2 + t * 5) * 8) * Math.min(1, far / 200);
        thread.lineTo(a.x + (b.x - a.x) * t - ((b.y - a.y) / far) * off, a.y + (b.y - a.y) * t + ((b.x - a.x) / far) * off);
      }
      thread.strokePath();
    }
  };
  const middle = () => ({ x: (bodies[0].x + bodies[1].x) / 2, y: (bodies[0].y + bodies[1].y) / 2 });
  const wave = (x: number, y: number, color: number, to: number) => {
    const o = scene.add.circle(x, y, 40).setStrokeStyle(8, color);
    scene.tweens.add({ targets: o, scale: to, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => o.destroy() });
  };
  const say = (msg: string, color: string) => {
    call.setText(msg).setColor(color).setScale(1.25);
    scene.tweens.add({ targets: call, scale: 1, duration: 160 });
  };

  const finish = (won: boolean) => {
    scene.input.off('pointerdown', tap);
    scene.input.keyboard?.off('keydown-SPACE', tap);
    scene.events.off('update', update);
    thread.clear();
    if (won) {
      scene.tweens.add({ targets: bodies, x: CENTER.x, y: CENTER.y, duration: 260, ease: 'Back.easeIn', onComplete: () => {
        wave(CENTER.x, CENTER.y, 0xffffff, 6);
        shake(scene, 160, 0.01);
      } });
    } else {
      // Nothing holds them any more.
      bodies.forEach((b) => scene.tweens.add({ targets: b, x: CENTER.x + (b.x - CENTER.x) * 5, y: CENTER.y + (b.y - CENTER.y) * 5, alpha: 0, duration: 700, ease: 'Cubic.easeIn' }));
    }
    scene.time.delayedCall(won ? 800 : 1000, () => done(won));
  };
  const show = (events: OrbitEvent[]) => {
    for (const e of events) {
      const { x, y } = middle();
      if (e === 'hit') {
        play('coin', orbit.hits + round * 2);
        lights[orbit.hits - 1].setFillStyle(both).setStrokeStyle(4, 0xffffff);
        wave(x, y, both, 3.2);
        if (!orbit.over) say(['Yes!', 'Closer!', 'Together!'][orbit.hits % 3], '#8ff0e0');
      } else if (e === 'early' || e === 'passed') {
        play('snap');
        shake(scene, 140, 0.008);
        say(e === 'early' ? 'Too early!' : 'Too late!', '#ff8a9a');
      } else if (e === 'turn') {
        play('lunge');
        for (const b of bodies) wave(b.x, b.y, 0xffffff, 2);
      } else {
        say(e === 'won' ? 'As one!' : 'The thread snapped!', e === 'won' ? '#ffd166' : '#ff8a9a');
        finish(e === 'won');
      }
    }
  };
  const tap = () => show(orbit.tap());
  const update = (time: number, delta: number) => {
    const watched = orbit.watching;
    const events = orbit.step(Math.min(delta, 60));
    if (watched && !orbit.watching) say('Tap the next one!', '#ffd166');
    place();
    drawThread(time);
    show(events);
  };
  place();
  scene.input.on('pointerdown', tap); // not on release: the moment your finger lands is what counts
  scene.input.keyboard?.on('keydown-SPACE', tap);
  scene.events.on('update', update);
}
