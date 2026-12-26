// The goblin you've just caught runs for it once more, slower and slower. Then he lets go of the sack.
import type { Act } from '../act';
import { Moment, STAND } from '../introduce';
import { shake } from '../juice';
import { play } from '../sound';
import { SPRITE_SIZE } from '../sprites';

const DUST = [0xc9b78c, 0x8f7a5c, 0xfff6d8];
const GOLD = [0xffd166, 0xfff3a0, 0xd99a2b];
// Functions, because src/introduce.ts and this file import each other: STAND isn't there yet as this one loads.
const floorY = () => STAND.y + (SPRITE_SIZE / 2) * STAND.scale;
const SACK = { x: 160, scale: 13 };
// Each dash is shorter of breath, and nearer to you.
const dashes = () => [
  { x: 640, y: 330, scale: 7, ms: 420, steps: 6 },
  { x: 90, y: 480, scale: 10, ms: 720, steps: 7 },
  { ...STAND, ms: 1050, steps: 6 },
];

const sackOn = (act: Act) => act.add(act.scene.add.image(SACK.x, floorY() - 7.5 * SACK.scale, 'goldSack').setScale(SACK.scale), 3);

const nib: Moment = {
  dusk: 500,
  play(act, hero, from) {
    const { scene } = act;
    const goblin = act.add(scene.add.image(from.x, from.y, 'treasure').setScale(0), 4);
    act.burst(from.x, from.y, GOLD, 14, 70);
    play('smoke');
    act.tween({ targets: goblin, scale: from.scale, duration: 240, ease: 'Back.easeOut' });
    act.at(330, () => play('cackle'));

    let ms = 520;
    let last = from;
    const runs = dashes();
    for (const [n, to] of runs.entries()) {
      const was = last;
      act.at(ms, () => {
        goblin.setFlipX(to.x < was.x);
        const run = { t: 0 };
        act.tween({
          targets: run,
          t: 1,
          duration: to.ms,
          ease: n === runs.length - 1 ? 'Sine.easeOut' : 'Linear',
          onUpdate: () => {
            const size = was.scale + (to.scale - was.scale) * run.t;
            const hop = Math.abs(Math.sin(run.t * Math.PI * to.steps));
            goblin.setPosition(was.x + (to.x - was.x) * run.t, was.y + (to.y - was.y) * run.t - hop * size * 1.6).setScale(size).setAngle((goblin.flipX ? -1 : 1) * (10 - n * 5));
          },
        });
      });
      for (let i = 1; i <= to.steps; i++) {
        act.at(ms + (to.ms * i) / to.steps, () => {
          play('step', n / runs.length);
          act.burst(goblin.x, goblin.y + (SPRITE_SIZE / 2) * goblin.scale, DUST, 4, goblin.scale * 5, 3);
        });
      }
      ms += to.ms + 60;
      last = to;
    }

    // Out of breath.
    act.at(ms, () => {
      goblin.setAngle(0).setFlipX(false).setPosition(STAND.x, STAND.y);
      play('huff');
    });
    act.at(ms + 480, () => play('huff'));
    act.tween({ targets: goblin, scaleY: STAND.scale * 0.88, y: STAND.y + STAND.scale * 0.96, delay: ms, duration: 230, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });

    // Down it goes, and there's a lighter goblin under it.
    const drop = ms + 1050;
    act.at(drop, () => {
      play('lunge');
      goblin.setVisible(false);
      hero.setPosition(STAND.x, STAND.y).setScale(STAND.scale).setAlpha(1);
      act.tween({ targets: hero, y: STAND.y - 50, duration: 150, yoyo: true, ease: 'Quad.easeOut' });
      const sack = sackOn(act);
      const { y } = sack;
      const fall = { t: 0 };
      act.tween({ targets: fall, t: 1, duration: 300, onUpdate: () => sack.setPosition(STAND.x - 70 + (SACK.x - STAND.x + 70) * fall.t, y - Math.sin(fall.t * Math.PI) * 120).setAngle(-360 * fall.t) });
      act.at(300, () => {
        play('slam');
        play('gold');
        shake(scene, 220, 0.012);
        act.burst(SACK.x, floorY() - 20, [...GOLD, ...DUST], 22, 200);
        act.tween({ targets: sack, scaleY: SACK.scale * 0.85, y: y + SACK.scale * 1.1, duration: 80, yoyo: true });
      });
    });
    return drop + 850;
  },
  pose(act) {
    sackOn(act);
    const glow = act.light(SACK.x, floorY() - 150, 170, 0xffd166, 0.45, 2);
    act.tween({ targets: glow, alpha: 0.25, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  },
};
export default nib;
