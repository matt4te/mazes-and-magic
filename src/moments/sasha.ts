// Sasha joins: a potato bounces out from where you stand, and she comes flying after it. She misses. It doesn't.
import type { Act } from '../act';
import { Moment, STAND } from '../introduce';
import { shake } from '../juice';
import { play } from '../sound';

const DUST = [0xcfc8bd, 0x8a8496, 0xffffff];
const SPUD = 7; // the potato's scale
// Worked out when it plays: introduce.ts imports this file, so STAND isn't there yet as it loads.
const spots = () => {
  const foot = STAND.y + 8 * STAND.scale;
  return { foot, lies: { x: STAND.x + 150, y: foot - 6 * SPUD }, onHead: { x: STAND.x + 1.5 * STAND.scale, y: STAND.y - 7 * STAND.scale - 5.5 * SPUD } };
};

const potato = (act: Act, x: number, y: number, scale: number) => act.add(act.scene.add.image(x, y, 'potato').setScale(scale), 5);

const sasha: Moment = {
  dusk: 500,
  play(act, hero, from) {
    const { scene } = act;
    const { foot, lies, onHead } = spots();
    // Something smells of lunch. Out it comes, in three bounces, each bigger, since it's coming closer.
    act.at(150, () => play('sniff'));
    const spud = potato(act, from.x, from.y, 0);
    const hops = [{ ...from, scale: from.scale * 0.6 }, ...[0.4, 0.75, 1].map((t) => ({ x: from.x + (lies.x - from.x) * t, y: from.y + (lies.y - from.y) * t, scale: from.scale * 0.6 + (SPUD - from.scale * 0.6) * t }))];
    const HOP_MS = 270;
    const out = 450;
    act.at(out, () => {
      play('pounce');
      act.burst(from.x, from.y, DUST, 10, 60);
    });
    for (const [i, to] of hops.slice(1).entries()) {
      const at = hops[i];
      const hop = { t: 0 };
      act.tween({
        targets: hop,
        t: 1,
        delay: out + i * HOP_MS,
        duration: HOP_MS,
        onUpdate: () => spud.setPosition(at.x + (to.x - at.x) * hop.t, at.y + (to.y - at.y) * hop.t - Math.sin(hop.t * Math.PI) * (110 - i * 30)).setScale(at.scale + (to.scale - at.scale) * hop.t).setAngle((i + hop.t) * 360),
        onComplete: () => play('step', 0),
      });
    }

    // And out she comes, arms first.
    const dive = out + 3 * HOP_MS - 60;
    const flop = dive + 420;
    act.at(dive, () => {
      play('lunge');
      act.burst(from.x, from.y, DUST, 14, 80);
      hero.setPosition(from.x, from.y).setScale(from.scale).setAlpha(1).setAngle(75);
    });
    const LOW = { x: STAND.x - 60, y: foot - 5 * STAND.scale };
    const leap = { t: 0 };
    act.tween({
      targets: leap,
      t: 1,
      delay: dive,
      duration: 420,
      ease: 'Sine.easeIn',
      onUpdate: () => hero.setPosition(from.x + (LOW.x - from.x) * leap.t, from.y + (LOW.y - from.y) * leap.t - Math.sin(leap.t * Math.PI) * 150).setScale(from.scale + (STAND.scale - from.scale) * leap.t).setAngle(75 + leap.t * 15),
    });
    // Flat on her face, and the floor throws the potato up out of sight.
    const up = flop + 520;
    const drop = up + 720;
    act.at(flop, () => {
      play('slam');
      shake(scene, 220, 0.012);
      act.burst(LOW.x, foot - 10, DUST, 18, 200);
    });
    act.tween({ targets: spud, y: -80, angle: 1500, delay: flop, duration: 380, ease: 'Quad.easeOut' });

    // Up again. Where did it go?
    act.at(up, () => play('huff'));
    act.tween({ targets: hero, x: STAND.x, angle: 0, delay: up, duration: 200 });
    act.tween({ targets: hero, y: STAND.y - 40, delay: up, duration: 120, ease: 'Quad.easeOut' });
    act.tween({ targets: hero, y: STAND.y, delay: up + 120, duration: 100, ease: 'Quad.easeIn' });
    for (const [i, left] of [true, false, true, false].entries()) act.at(up + 260 + i * 110, () => hero.setFlipX(left));

    // There.
    act.at(drop - 200, () => spud.setPosition(onHead.x, -80).setAngle(0));
    act.tween({ targets: spud, y: onHead.y, delay: drop - 190, duration: 190, ease: 'Quad.easeIn' });
    act.at(drop, () => {
      play('bump');
      act.burst(onHead.x, onHead.y + 30, [0xe6c184, 0xfff3b8, 0xffffff], 10, 110);
    });
    act.tween({ targets: hero, scaleY: STAND.scale * 0.88, y: STAND.y + STAND.scale * 0.96, delay: drop, duration: 80, yoyo: true });
    act.tween({ targets: spud, y: onHead.y + 30, delay: drop, duration: 80, yoyo: true });
    return drop + 420;
  },
  // It stays there, and rises and falls with her breath: `introduce()` does the same to her.
  pose(act) {
    const { onHead } = spots();
    const spud = potato(act, onHead.x, onHead.y, SPUD);
    act.tween({ targets: spud, y: onHead.y + STAND.scale * 0.45, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const glow = act.light(STAND.x, STAND.y, 330, 0xffc070, 0.35, 1);
    act.tween({ targets: glow, alpha: 0.22, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  },
};
export default sasha;
