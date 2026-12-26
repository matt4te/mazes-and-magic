// Foggy joins: smoke fills the dark, two eyes light up in it, one arrow goes past them and the next one never comes out.
// Also his fog and the light of his eyes, which his show on the title screen uses too.
import type { Act } from '../act';
import type { Moment, Place } from '../introduce';
import { play } from '../sound';

export const FOG = [0xc3cde0, 0x8f9bb3, 0xa9b4c9, 0xdfe6f2];
const LENS = 0x6fe8ff;
const LENSES = [-1, 3]; // where they are in his drawing, from its middle, and how far up
const LENS_UP = 2;

/** A bank of smoke that billows up around a spot and hangs there. Returns how to blow it away. */
export function fogBank(act: Act, x: number, y: number, wide: number, high: number, above: number, count = 22) {
  const puffs = Array.from({ length: count }, (_, i) => {
    const a = i * 2.4; // spread like seeds in a sunflower: even, and never the same twice
    const r = Math.sqrt((i + 0.5) / count);
    const [tx, ty] = [x + Math.cos(a) * r * wide, y + Math.sin(a) * r * high];
    const puff = act.add(act.scene.add.circle(x, y, 46 + (i % 4) * 13, FOG[i % FOG.length], 0.92).setScale(0.1), above);
    act.tween({ targets: puff, x: tx, y: ty, scale: 1, duration: 380 + (i % 5) * 50, ease: 'Cubic.easeOut' });
    act.tween({ targets: puff, scale: 1.12, delay: 640, duration: 520 + (i % 3) * 140, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return puff;
  });
  return () => {
    for (const p of puffs) {
      act.scene.tweens.killTweensOf(p);
      act.tween({ targets: p, x: p.x + (p.x < x ? -1 : 1) * (90 + Math.random() * 120), y: p.y - 40, scale: 1.5, alpha: 0, duration: 520, ease: 'Sine.easeOut' });
    }
  };
}

/** His two eyes, glowing through the blindfold. Move `at`, the middle of him; `open` shuts them at 0. */
export function lenses(act: Act, x: number, y: number, scale: number, above: number) {
  const at = { x, y, scale, open: 0, turn: 0 };
  const eyes = LENSES.map(() => ({
    glow: act.light(0, 0, scale * 5, LENS, 0, above + 0.05),
    rim: act.add(act.scene.add.rectangle(0, 0, 1, 1, 0x232b45), above),
    glass: act.add(act.scene.add.rectangle(0, 0, 1, 1, LENS), above + 0.1),
    glint: act.add(act.scene.add.rectangle(0, 0, 1, 1, 0xffffff), above + 0.2),
  }));
  const place = () => {
    eyes.forEach(({ glow, rim, glass, glint }, i) => {
      const [ex, ey] = [at.x + LENSES[i] * at.scale + at.turn * at.scale * 0.5, at.y - LENS_UP * at.scale];
      const size = at.scale * 2;
      glow.setPosition(ex, ey).setAlpha(0.35 * at.open);
      rim.setPosition(ex, ey).setSize(size * 2, size * 2).setScale(1, at.open).setOrigin(0.5);
      glass.setPosition(ex, ey).setSize(size, size).setScale(1, at.open).setOrigin(0.5);
      glint.setPosition(ex - at.scale / 2, ey - at.scale / 2).setSize(at.scale, at.scale).setScale(1, at.open).setOrigin(0.5);
    });
  };
  place();
  act.each(place);
  return at;
}

const arrowIn = (act: Act, hand: Place) => act.add(act.scene.add.image(hand.x + 5.8 * hand.scale, hand.y + 3.2 * hand.scale, 'arrow').setScale(hand.scale * 0.62).setAngle(-68), 5);

export const foggyMoment: Moment = {
  dusk: 350,
  play(act, hero, from) {
    const { x, y, scale } = { x: hero.x, y: hero.y, scale: hero.scaleX };
    act.burst(from.x, from.y, FOG, 14, 90);
    play('smoke');
    let clear = () => {};
    act.at(260, () => (clear = fogBank(act, x, y + 10, 250, 190, 2, 34)));

    const eyes = lenses(act, x, y, scale, 4);
    act.tween({ targets: eyes, open: 1, delay: 850, duration: 110 });
    act.at(850, () => play('shimmer'));
    act.tween({ targets: eyes, turn: -1.6, delay: 1150, duration: 120 });

    const fly = (at: number, fromX: number, toX: number, ay: number, ms: number) => {
      act.at(at, () => {
        play('arrow');
        const arrow = act.add(act.scene.add.image(fromX, ay, 'arrow').setScale(9).setFlipX(toX < fromX), 4.5);
        act.tween({ targets: arrow, x: toX, duration: ms, onComplete: () => arrow.destroy() });
      });
    };
    // The first, at eye height: they lean out of its way, and back.
    fly(1330, -90, 830, y - LENS_UP * scale, 420);
    act.at(1430, () => play('sidestep'));
    act.tween({ targets: eyes, y: y + 95, x: x + 26, delay: 1400, duration: 110, ease: 'Quad.easeOut' });
    act.tween({ targets: eyes, y, x, delay: 1700, duration: 170, ease: 'Sine.easeInOut' });
    act.tween({ targets: eyes, turn: 1.6, delay: 1900, duration: 110 });
    // The second goes in, and that's all.
    fly(2060, 810, x + 6 * scale, y + 3 * scale, 210);
    act.at(2270, () => play('snap'));
    act.tween({ targets: eyes, open: 0.12, delay: 2330, duration: 60, yoyo: true });
    act.tween({ targets: eyes, turn: 0, delay: 2360, duration: 100 });

    act.at(2560, () => {
      clear();
      play('glide', 4);
      hero.setAlpha(1).setScale(scale * 0.94);
      act.tween({ targets: hero, scale, duration: 260, ease: 'Back.easeOut' });
      const arrow = arrowIn(act, { x, y, scale });
      act.tween({ targets: arrow, angle: { from: -110, to: -68 }, duration: 260, ease: 'Back.easeOut' });
      act.tween({ targets: eyes, open: 0, delay: 120, duration: 200 });
    });
    return 3150;
  },
  pose(act) {
    const [x, y, scale] = [360, 770 - 8 * 16, 16];
    arrowIn(act, { x, y, scale });
    // What's left of the smoke drifts about his boots.
    for (let i = 0; i < 9; i++) {
      const px = x - 200 + i * 50;
      const wisp = act.add(act.scene.add.circle(px, 772 + (i % 3) * 9, 26 + (i % 3) * 8, FOG[i % FOG.length], 0.34), i % 2 ? 5 : 2);
      act.tween({ targets: wisp, x: px + (i % 2 ? 46 : -46), alpha: 0.12, duration: 1500 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  },
};
