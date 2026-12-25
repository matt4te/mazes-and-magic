// What each hero does on the title screen when you pick them: a couple of seconds in the archway.
import Phaser from 'phaser';
import { Act } from './act';
import type { Hero } from './heroes';
import { shake } from './juice';
import { play } from './sound';
import { MoosePose, SPRITE_PAD, SPRITE_SIZE } from './sprites';

type Stage = { act: Act; hero: Phaser.GameObjects.Image; x: number; y: number; scale: number; plain: boolean; torches: { x: number; y: number }[] };

const UNDER = -1.5; // behind the hero, over the hall and whoever crosses it
const FIRE = [0xff6b35, 0xffb347, 0xffe27a];

// Each returns how long it takes. `plain`: not in starlight, which only has the usual drawing.
const SHOWS: Record<Hero, (s: Stage) => number> = {
  // Lifts his staff, and brings it down in a ring of magic.
  wizard({ act, hero, x, y, scale }) {
    const foot = y + (SPRITE_SIZE / 2) * scale;
    const [tipX, tipY] = [x + 6.5 * scale, y - 6.5 * scale]; // the crystal on his staff
    const lift = 44;
    const magic = [0xc77dff, 0x7bdff2, 0xfff3a0];
    act.tween({ targets: hero, y: y - lift, delay: 120, duration: 380, ease: 'Cubic.easeOut' });
    const glow = act.light(tipX, tipY - lift, 150, 0x7bdff2, 0, 3);
    act.tween({ targets: glow, alpha: 0.95, delay: 250, duration: 550, ease: 'Sine.easeIn' });
    act.at(250, () => play('charge'));
    // Sparks gather at the tip.
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const spark = act.add(act.scene.add.rectangle(tipX + Math.cos(a) * 170, tipY - lift + Math.sin(a) * 170, 11, 11, magic[i % 3]).setAlpha(0), 3);
      act.tween({ targets: spark, x: tipX, y: tipY - lift, alpha: { from: 1, to: 0.3 }, delay: 300 + i * 25, duration: 330, ease: 'Sine.easeIn', onComplete: () => spark.setVisible(false) });
    }
    act.tween({ targets: hero, y, delay: 960, duration: 110, ease: 'Quad.easeIn' });
    act.at(1070, () => {
      play('staff');
      glow.setPosition(tipX, tipY);
      act.tween({ targets: glow, alpha: 0, duration: 600 });
      act.burst(tipX, tipY, magic, 24, 230);
      for (const [i, color] of magic.entries()) {
        const ring = act.add(act.scene.add.ellipse(x, foot, 150, 40).setStrokeStyle(8, color).setAlpha(0));
        act.tween({ targets: ring, scale: 3, alpha: { from: 1, to: 0 }, delay: i * 110, duration: 520, ease: 'Cubic.easeOut' });
      }
    });
    return 1850;
  },
  // Off she goes, out of one side of the hall and back in at the other.
  broomRider({ act, hero, x, y }) {
    const trail = (from: number, to: number) => {
      for (let ms = from; ms < to; ms += 45) {
        act.at(ms, () => {
          const spark = act.add(act.scene.add.star(hero.x - 80, hero.y + 45, 4, 5, 14, ms % 2 ? 0xb3b7ff : 0xffd166), 1);
          act.tween({ targets: spark, y: spark.y + 50, alpha: 0, angle: 120, duration: 500 });
        });
      }
    };
    act.tween({ targets: hero, x: x - 34, angle: -10, delay: 80, duration: 240, ease: 'Sine.easeOut' });
    act.at(330, () => play('lunge'));
    act.tween({ targets: hero, x: 860, y: y - 190, angle: -24, delay: 330, duration: 430, ease: 'Quad.easeIn' });
    act.at(850, () => {
      play('lunge');
      hero.setPosition(-130, y - 230).setAngle(20);
      act.tween({ targets: hero, x, duration: 620, ease: 'Sine.easeOut' });
      act.tween({ targets: hero, y, angle: 0, duration: 620, ease: 'Back.easeOut' });
    });
    trail(340, 760);
    trail(860, 1450);
    act.at(1480, () => play('shimmer'));
    act.tween({ targets: hero, y: y - 26, delay: 1500, duration: 160, yoyo: true, ease: 'Quad.easeOut' });
    return 1900;
  },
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
  // Stalks a drifting spark, misses it, and washes as if he'd meant to.
  moose({ act, hero, x, y, scale }) {
    const look = hero.texture.key; // his poses are named after it, in starlight too
    const pose = (ms: number, p?: MoosePose) => act.at(ms, () => hero.setTexture(look + (p ?? '')));
    const foot = y + (SPRITE_SIZE / 2) * scale;
    const [hideX, landX] = [x - 220, x - 85];

    // The spark: blue, with a dark edge, or it's lost in the light of the archway. It never stops bobbing.
    const star = act.add(act.scene.add.star(0, 0, 4, 10, 27, 0x5fe0ff).setStrokeStyle(5, 0x1a1030), 3);
    const glow = act.light(0, 0, 100, 0x3f8fff, 0.8, 2);
    const at = { x: x + 170, y: y - 230, bob: 0 };
    act.tween({ targets: star, angle: 360, duration: 1500, repeat: -1 });
    act.tween({ targets: at, bob: { from: -9, to: 9 }, duration: 330, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: (_t: unknown, o: { x: number; y: number; bob: number }) => {
      star.setPosition(o.x, o.y + o.bob);
      glow.setPosition(o.x, o.y + o.bob);
    } });
    const drift = (delay: number, duration: number, toX: number, toY: number, ease = 'Sine.easeInOut') => {
      act.tween({ targets: at, x: toX, delay, duration, ease });
      act.tween({ targets: at, y: toY, delay, duration, ease });
    };
    drift(0, 1000, landX + 25, y + 25);

    // He creeps in low, one paw at a time, and stops.
    hero.setX(-90).setTexture(`${look}Crouch`);
    for (let i = 0; i < 6; i++) {
      pose(i * 170, i % 2 ? 'Crouch' : 'Creep');
      act.at(i * 170, () => play('step', 0));
      act.tween({ targets: hero, x: -90 + ((hideX + 90) * (i + 1)) / 6, delay: i * 170, duration: 130, ease: 'Sine.easeOut' });
    }
    // The wiggle, faster and faster.
    let ms = 1150;
    for (let i = 0; i < 8; i++) {
      pose(ms, i % 2 ? 'Crouch' : 'Creep');
      act.tween({ targets: hero, x: hideX + (i % 2 ? 5 : -7), angle: i % 2 ? 2 : -2, delay: ms, duration: 50 });
      ms += 100 - i * 6;
    }
    // The pounce. The spark is gone before he gets there.
    const leap = ms + 60;
    const land = leap + 300;
    pose(leap, 'Leap');
    act.at(leap, () => play('lunge'));
    act.tween({ targets: hero, x: landX, delay: leap, duration: 300 });
    act.tween({ targets: hero, y: y - 120, angle: -18, delay: leap, duration: 150, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, y, angle: 30, delay: leap + 150, duration: 150, ease: 'Quad.easeIn' });
    drift(leap + 170, 260, x + 150, y - 150, 'Cubic.easeOut');
    // Head over heels, onto his back.
    pose(land, 'Roll');
    act.at(land, () => {
      play('bump');
      act.burst(landX + 50, foot - 10, [0xcfc8bd, 0x8a8496], 10, 90);
    });
    act.tween({ targets: hero, x, delay: land, duration: 460, ease: 'Sine.easeOut' });
    act.tween({ targets: hero, angle: { from: 30, to: 360 }, delay: land, duration: 460, ease: 'Sine.easeOut' });
    const flop = land + 460;
    pose(flop, 'Flop');
    act.at(flop, () => {
      play('bump');
      hero.setAngle(0);
    });
    act.tween({ targets: hero, scaleY: scale * 0.88, y: y + scale * 0.96, delay: flop, duration: 80, yoyo: true });
    // Up again, and washing. Nothing happened.
    const sit = flop + 400;
    pose(sit);
    act.at(sit, () => play('huff'));
    act.tween({ targets: hero, y: y - 22, delay: sit, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    drift(sit, 900, x + 30, y - 135);
    const wash: MoosePose[] = ['Wash', 'Rub', 'Wash', 'Rub', 'Peek', 'Wash'];
    let next = sit + 330;
    for (const p of wash) {
      pose(next, p);
      next += p === 'Peek' ? 480 : 160; // a look, to see if you saw
    }
    act.at(sit + 330, () => play('purr'));
    act.tween({ targets: [star, glow], alpha: 0, delay: next - 200, duration: 200 });
    return next;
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

type Show = { hero: Phaser.GameObjects.Image; who: Hero; x: number; y: number; scale: number; look: string; torches: { x: number; y: number }[]; depth: number; onDone: () => void };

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
