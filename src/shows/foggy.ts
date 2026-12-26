// TODO: a stand-in for Foggy's show.
import { defineShow } from './stage';

export default defineShow({
  poses: {},
  play({ act, hero, y }) {
    act.tween({ targets: hero, y: y - 40, duration: 180, yoyo: true, ease: 'Quad.easeOut' });
    return 500;
  },
});
