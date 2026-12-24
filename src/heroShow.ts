// What each found hero does on the title screen the first time you pick them: a couple of seconds in the archway, once.
import Phaser from 'phaser';
import { Act } from './act';
import type { Found } from './heroes';
import { shake } from './juice';
import { play } from './sound';
import { SPRITE_PAD, SPRITE_SIZE } from './sprites';

type Stage = { act: Act; hero: Phaser.GameObjects.Image; x: number; y: number; scale: number; plain: boolean; torches: { x: number; y: number }[] };

const UNDER = -1.5; // behind the hero, over the hall and whoever crosses it
const FIRE = [0xff6b35, 0xffb347, 0xffe27a];

// Each returns how long it takes. `plain`: not in starlight, which only has the usual drawing.
const SHOWS: Record<Found, (s: Stage) => number> = {
  // Slams her hammer.
  petra({ act, hero, x, y, scale, plain }) {
    const foot = y + (SPRITE_SIZE / 2) * scale;
    act.tween({ targets: hero, y: y - 90, angle: -16, delay: 150, duration: 420, ease: 'Cubic.easeOut' });
    act.at(350, () => {
      if (plain) hero.setTexture('petraLit');
      play('lunge');
    });
    act.tween({ targets: hero, y, angle: 14, delay: 720, duration: 130, ease: 'Quad.easeIn' });
    act.at(850, () => {
      play('smash');
      shake(act.scene, 340, 0.018);
      act.burst(x + 50, foot, [0xff5fb0, 0xffd166, 0xcfc8bd], 26, 260);
      const ring = act.add(act.scene.add.ellipse(x + 40, foot, 160, 44).setStrokeStyle(10, 0xff5fb0));
      act.tween({ targets: ring, scale: 3, alpha: 0, duration: 480, ease: 'Cubic.easeOut' });
    });
    act.tween({ targets: hero, angle: 0, delay: 1300, duration: 200, ease: 'Back.easeOut' });
    act.at(1350, () => play('cheer'));
    act.tween({ targets: hero, y: y - 34, delay: 1500, duration: 140, yoyo: true, ease: 'Quad.easeOut' });
    return 1950;
  },
  // Turns his back on you, then looks round after all.
  moose({ act, hero, y, scale }) {
    act.at(250, () => {
      play('huff');
      hero.setFlipX(true);
      act.tween({ targets: hero, y: y - 14, duration: 90, yoyo: true });
    });
    act.tween({ targets: hero, scaleY: scale * 0.94, y: y + scale * 0.48, delay: 600, duration: 260, yoyo: true, ease: 'Sine.easeInOut' });
    act.at(1300, () => {
      play('meow');
      hero.setFlipX(false);
      act.tween({ targets: hero, y: y - 30, scaleX: scale * 0.94, scaleY: scale * 1.06, duration: 150, yoyo: true, ease: 'Quad.easeOut' });
    });
    act.at(1800, () => play('purr'));
    return 2100;
  },
  // A shell slides in, and in his own time, there he is.
  gibbz({ act, hero, x, y, plain }) {
    const look = hero.texture.key;
    hero.setTexture('gibbzShell').setX(820);
    if (!plain) hero.setTint(0x8fa4ff);
    play('plod');
    act.tween({ targets: hero, x, duration: 750, ease: 'Cubic.easeOut' });
    act.tween({ targets: hero, angle: { from: -5, to: 5 }, delay: 850, duration: 90, yoyo: true, repeat: 1 });
    act.at(850, () => play('tuck'));
    act.at(1350, () => {
      play('yawn');
      const size = SPRITE_SIZE + SPRITE_PAD * 2;
      const head = { out: 0.62 }; // it's on the right of the drawing
      const draw = () => hero.setCrop(0, 0, size * head.out, size);
      hero.setAngle(0).clearTint().setTexture(look);
      draw();
      act.tween({ targets: head, out: 1, duration: 800, ease: 'Sine.easeInOut', onUpdate: draw });
    });
    act.tween({ targets: hero, y: y - 12, delay: 2200, duration: 160, yoyo: true });
    return 2550;
  },
  // Tries to be scary. Can't keep it up.
  wick({ act, hero, x, y, scale }) {
    act.at(200, () => {
      play('growl');
      hero.setTint(0xff7a7a);
      shake(act.scene, 300, 0.006);
      const glow = act.light(x, y, 260, 0xff2a4a, 0.6, UNDER);
      act.tween({ targets: glow, alpha: 0, delay: 600, duration: 250 });
    });
    act.tween({ targets: hero, scale: scale * 1.3, y: y - scale * 2.4, delay: 200, duration: 220, ease: 'Back.easeOut' });
    act.at(1000, () => {
      hero.clearTint();
      play('giggle');
      act.burst(x, y - 30, [0xff5ad0, 0xffd0f0], 14, 170);
    });
    act.tween({ targets: hero, scale, y, delay: 1000, duration: 200, ease: 'Back.easeOut' });
    act.tween({ targets: hero, angle: { from: -11, to: 11 }, delay: 1250, duration: 140, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' });
    return 2150;
  },
  // The hall goes dark, and he lights the torches again.
  emberRogue({ act, hero, x, y, scale, torches }) {
    const dim = act.add(act.scene.add.rectangle(360, 640, 720, 1280, 0x07050d).setAlpha(0), UNDER);
    act.at(100, () => play('lampOut'));
    act.tween({ targets: dim, alpha: 0.88, delay: 100, duration: 260 });
    act.tween({ targets: hero, y: y - 26, delay: 800, duration: 150, yoyo: true, ease: 'Quad.easeOut' });
    act.at(850, () => play('fireball'));
    for (const t of torches) {
      const flame = act.add(act.scene.add.star(x, y - 2 * scale, 4, 8, 22, 0xffb347).setAlpha(0), 3);
      act.tween({ targets: flame, x: t.x, y: t.y - 20, angle: 360, alpha: { from: 1, to: 1 }, delay: 880, duration: 380, ease: 'Sine.easeIn', onComplete: () => {
        flame.setVisible(false);
        act.burst(t.x, t.y - 20, FIRE, 16, 130);
      } });
    }
    act.at(1270, () => play('torch'));
    act.tween({ targets: dim, alpha: 0, delay: 1280, duration: 420 });
    return 1950;
  },
  // Hops in, and shoots an arrow that bursts into stars.
  moonGirl({ act, hero, x, y, scale }) {
    const hops = 3;
    const from = -90;
    hero.setX(from);
    for (let i = 0; i < hops; i++) {
      act.at(i * 230, () => play('step', i / hops));
      act.tween({ targets: hero, x: from + ((x - from) * (i + 1)) / hops, delay: i * 230, duration: 220 });
      act.tween({ targets: hero, y: y - 60, delay: i * 230, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
    }
    act.tween({ targets: hero, angle: -12, delay: 850, duration: 180, ease: 'Sine.easeOut' });
    const [bowX, bowY, endX, endY] = [x + 5 * scale, y - scale, x + 130, y - 235];
    act.at(1100, () => {
      play('dagger');
      const arrow = act.add(act.scene.add.rectangle(bowX, bowY, 60, 8, 0xffe9a0).setRotation(Math.atan2(endY - bowY, endX - bowX)), 2);
      act.tween({ targets: arrow, x: endX, y: endY, duration: 220, onComplete: () => {
        arrow.setVisible(false);
        play('shimmer');
        for (let i = 0; i < 16; i++) {
          const a = (Math.PI * 2 * i) / 16;
          const far = i % 2 ? 150 : 90;
          const star = act.add(act.scene.add.star(endX, endY, 4, 5, 16, i % 3 ? 0xffe9a0 : 0xffffff), 3);
          act.tween({ targets: star, x: endX + Math.cos(a) * far, y: endY + Math.sin(a) * far + 30, angle: 180, alpha: 0, duration: 850, ease: 'Cubic.easeOut' });
        }
      } });
    });
    act.tween({ targets: hero, angle: 0, delay: 1400, duration: 200, ease: 'Back.easeOut' });
    return 2250;
  },
};

type Show = { hero: Phaser.GameObjects.Image; who: Found; x: number; y: number; scale: number; look: string; torches: { x: number; y: number }[]; depth: number; onDone: () => void };

/** Plays it, with the title screen's own hero as the actor. Returns how to cut it short, which leaves the hero standing there and doesn't call `onDone`. */
export function showHero(scene: Phaser.Scene, { hero, who, x, y, scale, look, torches, depth, onDone }: Show) {
  const act = new Act(scene, depth);
  const reset = () => {
    act.clear();
    hero.clearTint().setTexture(look).setCrop().setPosition(x, y).setScale(scale).setAngle(0).setFlipX(false);
  };
  reset();
  act.at(SHOWS[who]({ act, hero, x, y, scale, plain: look === who, torches }), () => {
    reset();
    onDone();
  });
  return reset;
}
