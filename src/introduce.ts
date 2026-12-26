// How the heroes who join by themselves are introduced: after a boss, in his hall, right after he falls, and for a deed, in the middle of a floor
// (src/heroes.ts says who and when). It only shows things: they've joined, and that's saved, before it starts.
import Phaser from 'phaser';
import { Act } from './act';
import { deedInfo, isDeedHero } from './deeds';
import { makeLightTexture } from './dungeon';
import { Friend, friendInfo } from './friend';
import { BOSS_HEROES, BossHero, Found, heroInfo, JOINING, Joiner } from './heroes';
import { shake } from './juice';
import nib from './moments/nib';
import sasha from './moments/sasha';
import { foggyMoment } from './moments/foggy';
import { gibbz, moose, petra, wick } from './moments/friends';
import { play } from './sound';
import { SPRITE_PAD, SPRITE_SIZE } from './sprites';
import { READ_FONT, skipButton, storyBox } from './ui';

const X = 360;
const GROUND = 770;
const SCALE = 16;
const STAND_Y = GROUND - (SPRITE_SIZE / 2) * SCALE;
const WRECK_Y = 590;
const WRECK_SCALE = 12;
const MOON = { x: X, y: 190, r: 80 };
const READ_MS = 400; // a double tap can't skip the words
const TAP = 30; // a finger that moves farther than this is swiping
const MAZE_SHADE = 0.88; // the maze stays faintly visible

const FIRE = [0xff6b35, 0xffb347, 0xffe27a];
const MOONLIGHT = [0xffe9a0, 0xffffff, 0xc6c2e4];

/** Where on the screen it starts, and how big sprites are there: the goblin you caught, the chest you opened, or you. */
export type Place = { x: number; y: number; scale: number };

/** A longer one for a deed's hero goes in a file of its own in src/moments/. The hero is where he'll stand, and unseen, until you say so. */
export type Moment = {
  play: (act: Act, hero: Phaser.GameObjects.Image, from: Place) => number; // how long it takes
  pose: (act: Act) => void; // what's around them at the end, also when it was skipped
  dusk?: number; // how long the maze stays in full view first, in ms. In a boss's hall it goes dark at once
};
/** Where the hero stands as they speak. */
export const STAND: Place = { x: X, y: STAND_Y, scale: SCALE };

// The plain one: out of a puff of dust in the maze, and one leap towards you.
const stepIn: Moment = {
  dusk: 500,
  play(act, hero, from) {
    act.burst(from.x, from.y, [0xc3cde0, 0x8f9bb3, 0xffffff], 14, 70);
    play('smoke');
    hero.setPosition(from.x, from.y).setScale(0);
    act.tween({ targets: hero, scale: from.scale, alpha: 1, duration: 260, ease: 'Back.easeOut' });
    act.at(850, () => {
      play('lunge');
      const leap = { t: 0 };
      act.tween({
        targets: leap,
        t: 1,
        duration: 480,
        ease: 'Sine.easeInOut',
        onUpdate: () => hero.setPosition(from.x + (X - from.x) * leap.t, from.y + (STAND_Y - from.y) * leap.t - Math.sin(leap.t * Math.PI) * 130).setScale(from.scale + (SCALE - from.scale) * leap.t),
      });
    });
    act.at(1330, () => play('bump'));
    return 1600;
  },
  pose() {},
};

const SCENES: Record<Joiner | Friend, Moment> = {
  foggy: foggyMoment,
  petra,
  moose,
  gibbz,
  wick,
  sasha,
  nib,

  // The Golem's chest still glows. A hand comes out of it, then all of him, and he lights his torch.
  emberRogue: {
    play(act, hero) {
      const { scene } = act;
      const wreck = act.add(scene.add.image(X, WRECK_Y, 'forgeGolem').setScale(WRECK_SCALE).setTint(0x54484c).setAlpha(0));
      act.tween({ targets: wreck, alpha: 1, duration: 600, delay: 300 });
      const core = act.light(X, WRECK_Y + 8, 170, 0xff6b35, 0, 1);
      act.tween({ targets: core, alpha: { from: 0.25, to: 0.85 }, delay: 500, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      act.at(600, () => play('sizzle'));

      // A gloved hand, four fingers and a sleeve, feeling for the edge.
      const px = WRECK_SCALE;
      const bits = [[-2.5, -4, 0.9, 2], [-1.15, -5, 0.9, 3], [0.2, -5, 0.9, 3], [1.55, -4, 0.9, 2]].map(([x, y, w, h]) => scene.add.rectangle(x * px, y * px, w * px, h * px, 0xd8b8a4).setOrigin(0));
      const hand = act.add(scene.add.container(X, WRECK_Y + 60, [...bits, scene.add.rectangle(-2.5 * px, -2.2 * px, 5 * px, 2.2 * px, 0x8a5632).setOrigin(0), scene.add.rectangle(-1.5 * px, 0, 3 * px, 4 * px, 0x5d5274).setOrigin(0)]).setAlpha(0), 2);
      act.at(1300, () => {
        play('scrape');
        act.burst(X, WRECK_Y, FIRE, 10, 90);
        act.tween({ targets: hand, alpha: 1, y: WRECK_Y, duration: 260, ease: 'Back.easeOut' });
        act.tween({ targets: hand, angle: { from: -9, to: 9 }, delay: 280, duration: 130, yoyo: true, repeat: 2 });
      });

      // He climbs out: only what's above the edge of the hole shows.
      act.at(2300, () => {
        hand.setVisible(false);
        play('wallBreak');
        shake(scene, 260, 0.012);
        act.burst(X, WRECK_Y, [...FIRE, 0x75605a], 26, 230);
        const size = SPRITE_SIZE + SPRITE_PAD * 2;
        const scale = 11;
        const edge = WRECK_Y + 40;
        const climb = { out: 0.15 };
        const draw = () => hero.setCrop(0, 0, size, size * climb.out).setY(edge + (size / 2 - size * climb.out) * scale);
        hero.setScale(scale).setAlpha(1);
        draw();
        act.tween({ targets: climb, out: 1, duration: 800, ease: 'Sine.easeInOut', onUpdate: draw });
      });
      act.at(3250, () => {
        hero.setCrop();
        play('lunge');
        act.tween({ targets: hero, scale: SCALE, duration: 380 });
        act.tween({ targets: hero, y: STAND_Y - 70, duration: 170, ease: 'Quad.easeOut', onComplete: () => act.tween({ targets: hero, y: STAND_Y, duration: 210, ease: 'Quad.easeIn' }) });
        act.tween({ targets: [wreck, core], alpha: 0.12, duration: 500 });
      });
      act.at(3650, () => play('bump'));
      return 4150;
    },
    pose(act) {
      const { scene } = act;
      const torch = act.add(scene.add.image(X + 100, STAND_Y - 8, 'torch').setScale(8), 4);
      act.tween({ targets: torch, scaleX: 8.5, duration: 190, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const glow = act.light(X + 100, STAND_Y - 50, 400, 0xff8a3c, 0.55, 1);
      act.tween({ targets: glow, alpha: 0.4, duration: 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      act.burst(X + 100, STAND_Y - 40, FIRE, 18, 160, 5);
      play('torch');
    },
  },

  // Everything goes dark, a crescent opens, and she hops down its light.
  moonGirl: {
    play(act, hero) {
      const { scene } = act;
      const sky = Array.from({ length: 26 }, () => act.add(scene.add.rectangle(Phaser.Math.Between(20, 700), Phaser.Math.Between(40, 620), 5, 5, Phaser.Utils.Array.GetRandom(MOONLIGHT)).setAlpha(0)));
      sky.forEach((star, i) => act.tween({ targets: star, alpha: 0.7, delay: 500 + i * 35, duration: 500, yoyo: true, repeat: -1 }));
      const moon = drawMoon(act).setScale(0.1).setAlpha(0);
      act.at(900, () => {
        play('shimmer');
        act.tween({ targets: moon, scale: 1, alpha: 1, duration: 700, ease: 'Back.easeOut' });
      });
      const beam = drawBeam(act).setAlpha(0);
      act.tween({ targets: beam, alpha: 1, delay: 1500, duration: 500 });

      // Four hops, each bigger, since she's coming closer.
      const spots = [[X + 6, 235, 3], [X - 90, 340, 6], [X + 80, 450, 9], [X - 50, 560, 12], [X, STAND_Y, SCALE]];
      const HOP_MS = 330;
      for (const [i, [x, y, scale]] of spots.entries()) {
        if (!i) {
          act.at(1950, () => hero.setPosition(x, y).setScale(scale).setAlpha(1));
          continue;
        }
        const [fromX, fromY, fromScale] = spots[i - 1];
        act.at(2000 + (i - 1) * (HOP_MS + 40), () => {
          play('step', i / spots.length);
          hero.setFlipX(x < fromX);
          const hop = { t: 0 };
          act.tween({
            targets: hop,
            t: 1,
            duration: HOP_MS,
            onUpdate: () => hero.setPosition(fromX + (x - fromX) * hop.t, fromY + (y - fromY) * hop.t - Math.sin(hop.t * Math.PI) * 60).setScale(fromScale + (scale - fromScale) * hop.t),
          });
        });
      }
      const landed = 2000 + (spots.length - 1) * (HOP_MS + 40);
      act.at(landed, () => {
        play('bump');
        hero.setFlipX(false);
        act.tween({ targets: hero, scaleY: SCALE * 0.88, y: STAND_Y + 15, duration: 90, yoyo: true });
      });
      return landed + 450;
    },
    pose(act) {
      drawMoon(act);
      drawBeam(act);
      // Her bow lights up: it's on her right.
      const [x, y] = [X + 5 * SCALE, STAND_Y];
      const glow = act.light(x, y, 210, 0xffe9a0, 0.7, 4);
      act.tween({ targets: glow, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      act.burst(x, y, MOONLIGHT, 20, 190, 5);
      play('runeGlow');
    },
  },
};

function drawMoon(act: Act) {
  const { r } = MOON;
  const halo = act.scene.add.circle(0, 0, r * 1.35, 0xffe9a0, 0.1);
  const g = act.scene.add.graphics();
  // Out of squares, like everything else here: inside one circle, outside another.
  const px = 8;
  for (let y = -r; y < r; y += px) {
    for (let x = -r; x < r; x += px) {
      if (Math.hypot(x + px / 2, y + px / 2) > r || Math.hypot(x + px / 2 - r * 0.5, y + px / 2 + r * 0.22) < r * 0.86) continue;
      g.fillStyle(Math.hypot(x, y) > r * 0.86 ? 0xffffff : 0xffe9a0).fillRect(x, y, px, px);
    }
  }
  return act.add(act.scene.add.container(MOON.x, MOON.y, [halo, g]), 1);
}

function drawBeam(act: Act) {
  const g = act.scene.add.graphics();
  for (const [wide, alpha] of [[190, 0.07], [140, 0.08], [90, 0.09]]) {
    g.fillStyle(0xffe9a0, alpha).fillPoints([[X - wide * 0.3, MOON.y + 40], [X + wide * 0.3, MOON.y + 40], [X + wide, GROUND], [X - wide, GROUND]].map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
  }
  return act.add(g, 0);
}

const isBossHero = (who: Found): who is BossHero => BOSS_HEROES.some((h) => h === who);
/** What they say, a box at a time. */
function linesOf(who: Found): string[] {
  const line = isDeedHero(who) ? deedInfo(who).line : isBossHero(who) ? JOINING[who].line : friendInfo(who).line;
  return [line].flat();
}

/** Plays it over the scene. A tap skips to their words, then each tap goes on to the next box, and the last one ends it. With more than one box there's a Skip button
 *  as soon as they speak. A swipe does nothing, since you may still be steering. `from`: for one who comes in the maze. */
export function introduce(scene: Phaser.Scene, who: Found, depth: number, onDone: () => void, from: Place = STAND) {
  makeLightTexture(scene);
  const { name, text } = heroInfo(who);
  const moment = SCENES[who];
  const lines = linesOf(who);
  const stage = new Act(scene, depth); // stays to the end
  const act = new Act(scene, depth + 1);
  const dark = stage.add(scene.add.rectangle(360, 640, 720, 1280, 0x07050d).setInteractive().setAlpha(0)); // swallows taps
  const shade = isBossHero(who) ? 1 : MAZE_SHADE;
  scene.tweens.add({ targets: dark, alpha: shade, delay: moment.dusk ?? 0, duration: 450 });
  const hero = stage.add(scene.add.image(X, STAND_Y, who).setScale(SCALE).setAlpha(0), 4);

  let speaking = 0; // when this box came up
  let said = -1; // which one it is
  let say = () => {};
  const speak = () => {
    act.clear();
    scene.tweens.killTweensOf(dark);
    dark.setAlpha(shade);
    hero.setCrop().setPosition(X, STAND_Y).setScale(SCALE).setAngle(0).setFlipX(false).setAlpha(1);
    stage.add(scene.add.ellipse(X, GROUND + 2, 230, 34, 0x000000, 0.5), 3);
    moment.pose(act);
    const { box, words, hint } = storyBox(scene, depth + 6);
    for (const o of [box, words, hint]) stage.add(o, 6);
    const joins = stage.add(scene.add.text(X, 1110, `${name} joins your heroes`, { fontFamily: READ_FONT, fontSize: '32px', color: text, fontStyle: 'bold' }).setOrigin(0.5), 7);
    hint.setText('Tap to go on');
    const skip = lines.length > 1 ? skipButton(scene, depth + 8, (p) => pressed && p.getDistance() < TAP && end()) : [];
    for (const o of skip) stage.add(o, 8);
    say = () => {
      speaking = performance.now();
      const last = ++said >= lines.length - 1;
      words.setText(lines[said]).setY(last ? 975 : 1010);
      joins.setVisible(last);
      if (last) for (const o of skip) o.setVisible(false); // a tap anywhere does the same
    };
    say();
    stage.tween({ targets: hero, scaleY: SCALE * 0.97, y: STAND_Y + SCALE * 0.24, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  };
  act.at(moment.play(act, hero, from), speak);

  const opened = performance.now();
  let pressed = false; // a finger that was down before it opened wasn't tapping
  const press = () => (pressed = true);
  const lift = (p: Phaser.Input.Pointer) => {
    if (pressed && p.getDistance() < TAP) next();
    pressed = false;
  };
  const next = () => {
    if (!speaking) {
      if (performance.now() - opened > READ_MS) speak();
      return;
    }
    if (performance.now() - speaking < READ_MS) return;
    if (said < lines.length - 1) {
      play('tap');
      return say();
    }
    end();
  };
  const end = () => {
    scene.input.off('pointerdown', press);
    scene.input.off('pointerup', lift);
    scene.input.keyboard?.off('keydown', next);
    play('tap');
    act.clear();
    stage.clear();
    onDone();
  };
  scene.input.on('pointerdown', press);
  scene.input.on('pointerup', lift);
  scene.input.keyboard?.on('keydown', next);
}
