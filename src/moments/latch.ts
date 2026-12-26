// The cursed chest you've just glided into rattles, looks round, and gets up.
import { Moment, STAND } from '../introduce';
import { shake } from '../juice';
import latch from '../shows/latch';
import { makeShowTextures } from '../shows/stage';
import { play } from '../sound';

const DUST = [0x8a5cc2, 0x8dff6a, 0xc3cde0];

export const standsUp: Moment = {
  dusk: 2000, // it's still a chest in a maze until then
  play(act, _hero, from) {
    const { scene } = act;
    makeShowTextures(scene, 'latch', latch, 'latch');
    // The same drawing as in the maze, in the same place. `hero` stays unseen until he speaks.
    const chest = act.add(scene.add.image(from.x, from.y, 'chestShut').setScale(from.scale), 4);
    const pose = (ms: number, name: string) => act.at(ms, () => chest.setTexture(name ? `latch-${name}` : 'latch'));
    const jolt = (ms: number, by: number, times: number) => {
      act.at(ms, () => play('rattle'));
      act.tween({ targets: chest, angle: { from: -by, to: by }, delay: ms, duration: 45, yoyo: true, repeat: times, onComplete: () => chest.setAngle(0) });
    };
    jolt(300, 3, 2);
    jolt(850, 6, 4);

    pose(1450, 'Peek');
    act.at(1450, () => play('scrape'));
    pose(1800, 'PeekL');
    pose(2100, 'Peek');

    // Two feet, and he's up.
    pose(2450, '');
    act.at(2450, () => {
      play('tuck');
      act.burst(from.x, from.y + 6 * from.scale, DUST, 10, 60, 3);
    });
    act.tween({ targets: chest, y: from.y - 5 * from.scale, delay: 2450, duration: 90, yoyo: true, ease: 'Quad.easeOut' });

    // One leap at you, mouth first.
    const leap = 2850;
    const LEAP_MS = 480;
    pose(leap, 'Wide');
    act.at(leap, () => {
      play('lunge');
      const f = { t: 0 };
      act.tween({
        targets: f,
        t: 1,
        duration: LEAP_MS,
        ease: 'Sine.easeInOut',
        onUpdate: () => chest.setPosition(from.x + (STAND.x - from.x) * f.t, from.y + (STAND.y - from.y) * f.t - Math.sin(f.t * Math.PI) * 150).setScale(from.scale + (STAND.scale - from.scale) * f.t),
      });
    });
    const land = leap + LEAP_MS;
    act.at(land, () => {
      play('smash');
      shake(scene, 180, 0.01);
      act.burst(STAND.x, STAND.y + 7 * STAND.scale, DUST, 18, 220, 3);
    });
    act.tween({ targets: chest, scaleY: STAND.scale * 0.82, y: STAND.y + STAND.scale * 1.4, delay: land, duration: 80, yoyo: true });
    // Snap, snap. Only joking.
    for (const ms of [land + 260, land + 520]) {
      pose(ms, 'Chomp');
      act.at(ms, () => play('bite'));
      pose(ms + 130, ms === land + 260 ? 'Wide' : '');
    }
    return land + 900;
  },
  pose(act) {
    // His lock glows.
    const glow = act.light(STAND.x, STAND.y + 3 * STAND.scale, 200, 0x8dff6a, 0.4, 5);
    act.tween({ targets: glow, alpha: 0.15, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  },
};
