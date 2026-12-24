// Turns a finger on the screen into swipes. A swipe counts as soon as it's clear, not when the finger lifts,
// and a finger that turns without lifting makes another. The same finger never makes the same swipe twice.
import type { Dir } from './maze';

export const SWIPE = 30; // screen pixels a finger moves to make a swipe; less is a tap
const CLEAR = 1.5; // how many times farther it must go one way than the other. Until then it waits, or for the finger to lift
const TURN = 60; // pixels in a new direction to count as another swipe: more, since thumbs move in arcs

type Point = { x: number; y: number };
type Finger = Point & { downX: number; downY: number; downTime: number };

const bigger = ({ x, y }: Point): Dir => (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'E' : 'W') : y > 0 ? 'S' : 'N');

function clear({ x, y }: Point, least: number) {
  const [a, b] = [Math.abs(x), Math.abs(y)];
  return Math.max(a, b) >= least && Math.max(a, b) >= Math.min(a, b) * CLEAR;
}

export class SwipeReader {
  private time = -1; // when the finger being read went down, which tells one from another
  private dir: Dir | null = null; // its last swipe
  private from: Point = { x: 0, y: 0 }; // where the next one is measured from

  /** Call it for every move, and with `lifted` when the finger goes up. The swipe that just became clear, if any. */
  read(p: Finger, lifted = false): Dir | null {
    if (p.downTime !== this.time) {
      this.time = p.downTime;
      this.dir = null;
      this.from = { x: p.downX, y: p.downY };
    }
    if (this.dir) this.follow(p);
    const gone = { x: p.x - this.from.x, y: p.y - this.from.y };
    if (this.dir ? !clear(gone, TURN) : !clear(gone, SWIPE) && !(lifted && Math.max(Math.abs(gone.x), Math.abs(gone.y)) >= SWIPE)) return null;
    const d = bigger(gone);
    if (d === this.dir) return null;
    this.dir = d;
    this.from = { x: p.x, y: p.y };
    return d;
  }

  /** This finger has made a swipe, so it can't be a tap, wherever it ends. */
  swiped(p: Finger) {
    return !!this.dir && p.downTime === this.time;
  }

  // While the finger goes on the same way, a turn is measured from where it has got to. It may drift sideways as much as it advances.
  private follow(p: Point) {
    const [along, across]: ['x' | 'y', 'x' | 'y'] = this.dir === 'E' || this.dir === 'W' ? ['x', 'y'] : ['y', 'x'];
    const ahead = (p[along] - this.from[along]) * (this.dir === 'E' || this.dir === 'S' ? 1 : -1);
    if (ahead <= 0) return;
    this.from[along] = p[along];
    const drift = p[across] - this.from[across];
    this.from[across] += Math.sign(drift) * Math.min(Math.abs(drift), ahead);
  }
}
