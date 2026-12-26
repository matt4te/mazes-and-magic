// How the lost heroes come forward once they're safe, each at their own pace, to tell why they were down here. Their words are in src/friend.ts.
import type { Friend } from '../friend';
import { friendInfo } from '../friend';
import { type Moment, STAND } from '../introduce'; // which imports this too: only use STAND inside functions
import { shake } from '../juice';
import { play } from '../sound';

type Gait = { hops: number; ms: number; height: number }; // `ms` and `height` are of one hop

const comeOver = (who: Friend, { hops, ms, height }: Gait): Moment => ({
  dusk: 250,
  play(act, hero, from) {
    hero.setPosition(from.x, from.y).setScale(from.scale).setAlpha(1).setFlipX(STAND.x < from.x - 40);
    const start = 350;
    for (let i = 1; i <= hops; i++) act.at(start + i * ms, () => play(i < hops ? 'step' : who === 'petra' ? 'smash' : 'bump', i / hops));
    if (who === 'petra') act.at(start + ms, () => shake(act.scene, 200, 0.01));
    const walk = { t: 0 };
    act.tween({
      targets: walk,
      t: 1,
      delay: start,
      duration: hops * ms,
      onUpdate: () => {
        const { t } = walk;
        const scale = from.scale + (STAND.scale - from.scale) * t;
        const lift = Math.abs(Math.sin(t * hops * Math.PI)) * height * (0.3 + 0.7 * t); // higher as they come closer
        hero.setPosition(from.x + (STAND.x - from.x) * t, from.y + (STAND.y - from.y) * t - lift).setScale(scale);
      },
    });
    return start + hops * ms + 250;
  },
  pose(act) {
    const glow = act.light(STAND.x, STAND.y, 330, friendInfo(who).color, 0.4, 1);
    act.tween({ targets: glow, alpha: 0.25, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  },
});

export const petra = comeOver('petra', { hops: 1, ms: 520, height: 190 });
export const moose = comeOver('moose', { hops: 4, ms: 260, height: 18 });
export const gibbz = comeOver('gibbz', { hops: 5, ms: 480, height: 8 }); // a tap won't wait for him
export const wick = comeOver('wick', { hops: 4, ms: 270, height: 75 });
