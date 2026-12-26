// The Seam: the Tinker's game. A crooked crack runs up a plate, and you drag a torch along it to weld it shut. This is its rules;
// src/seamPlay.ts draws it. No Phaser here, so a script can play it. The weld follows the flame at the pace metal melts, WELD_SPEED at most.
// Dawdle, run ahead or stray from the crack and the metal heats up until it burns through. Let go for too long and it cracks as it cools.
// Either costs a hole, and HOLES of them end it.

export type Spot = { x: number; y: number };

export const HOLES = 3;
export const REACH = 34; // how far to the side of the crack the flame still welds, in game pixels
export const LEAD = 80; // and how far ahead of the weld
const WELD_SPEED = 120; // pixels a second
const DAWDLE = 40; // slower than this and it heats up
const PACE_MS = 220; // over how long that's measured
const SLOW_MS = 1300; // from cool to a hole, for a flame that stands still
const STRAY_MS = 650; // the same, for one that's off the crack or too far ahead
const COOL_MS = 900; // from nearly a hole back to cool, while it goes well
const LET_GO_MS = 1500; // without a flame until it cracks
const GRACE_MS = 900; // after a hole, and as you put your finger down again, when nothing goes wrong
const STEP = 6; // between the points of the crack

const FIELD = { left: 120, right: 600, top: 330, bottom: 960 };
const BENDS = 7;
const SIDE = [70, 230]; // how far a bend goes to the side
const LENGTH = [1050, 1300]; // of the whole crack, so every one takes about as long

/** A crack from the bottom up, as points STEP apart. It never turns back down, so your finger, below the flame, is always on what's welded. */
export function makeCrack(random = Math.random): Spot[] {
  for (;;) {
    const knots: Spot[] = [{ x: 260 + random() * 200, y: FIELD.bottom }];
    let side = random() < 0.5 ? 1 : -1;
    for (let i = 1; i <= BENDS; i++) {
      const last = knots[i - 1];
      const by = SIDE[0] + random() * (SIDE[1] - SIDE[0]);
      const x = Math.min(FIELD.right, Math.max(FIELD.left, last.x + side * by));
      knots.push({ x, y: FIELD.bottom - ((FIELD.bottom - FIELD.top) * i) / BENDS });
      if (random() < 0.8) side = -side as 1 | -1;
    }
    const crack = spread(knots);
    const long = crack.length * STEP;
    if (long >= LENGTH[0] && long <= LENGTH[1]) return crack;
  }
}

// A smooth line through the knots, cut into even steps.
function spread(knots: Spot[]) {
  const at = (i: number) => knots[Math.min(knots.length - 1, Math.max(0, i))];
  const line: Spot[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    for (let j = 0; j < 40; j++) {
      const t = j / 40;
      const ease = t * t * (3 - 2 * t); // upright at every knot, so it never doubles back
      line.push({ x: at(i).x + (at(i + 1).x - at(i).x) * ease, y: at(i).y + (at(i + 1).y - at(i).y) * t });
    }
  }
  line.push(at(knots.length - 1));
  const even = [line[0]];
  for (const p of line) {
    let last = even[even.length - 1];
    for (let d = far(p, last); d >= STEP; d = far(p, last)) {
      last = { x: last.x + ((p.x - last.x) * STEP) / d, y: last.y + ((p.y - last.y) * STEP) / d };
      even.push(last);
    }
  }
  return even;
}

const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

export type SeamEvent = 'lit' | 'burnt' | 'cracked' | 'won' | 'lost';
/** What the flame is doing now. */
export type Touch = 'off' | 'good' | 'slow' | 'ahead' | 'astray';

export class Seam {
  readonly crack: Spot[];
  done = 0; // pixels welded
  heat = 0; // 1 burns a hole
  cold = 0; // 1 cracks it
  holes: Spot[] = [];
  over = false;
  begun = false; // the first touch of the start
  touch: Touch = 'off';
  private pace = WELD_SPEED;
  private grace = 0;
  private was = false; // there was a flame the last time

  constructor(random = Math.random) {
    this.crack = makeCrack(random);
  }

  get length() {
    return (this.crack.length - 1) * STEP;
  }

  /** The end of the weld. */
  get tip() {
    return this.spot(this.done);
  }

  /** The point this far along the crack. */
  spot(along: number): Spot {
    const i = Math.min(this.crack.length - 1, Math.max(0, along / STEP));
    const [a, b] = [this.crack[Math.floor(i)], this.crack[Math.ceil(i)]];
    return { x: a.x + (b.x - a.x) * (i % 1), y: a.y + (b.y - a.y) * (i % 1) };
  }

  /** Moves it on, with the flame there, or nowhere (null). Call it every frame. */
  step(ms: number, flame: Spot | null): SeamEvent[] {
    const events: SeamEvent[] = [];
    // In small steps, so a slow frame can't jump over anything.
    for (let left = ms; left > 0 && !this.over; left -= 8) this.move(Math.min(8, left), flame, events);
    return events;
  }

  private move(ms: number, flame: Spot | null, events: SeamEvent[]) {
    if (!this.begun) {
      if (!flame || far(flame, this.tip) > LEAD) return;
      this.begun = true;
      events.push('lit');
    }
    if (flame && !this.was) this.grace = Math.max(this.grace, GRACE_MS);
    this.was = !!flame;
    this.grace = Math.max(0, this.grace - ms);
    const from = this.done;
    this.touch = flame ? this.weld(ms, flame) : 'off';
    this.pace += (((this.done - from) * 1000) / ms - this.pace) * Math.min(1, ms / PACE_MS);
    if (this.touch === 'good' && this.pace < DAWDLE) this.touch = 'slow';
    if (this.done >= this.length) {
      this.over = true;
      events.push('won');
      return;
    }
    this.cold = this.touch === 'off' ? this.cold + (this.grace ? 0 : ms / LET_GO_MS) : 0;
    if (this.touch === 'good' || this.touch === 'off') this.heat = Math.max(0, this.heat - ms / COOL_MS);
    else if (!this.grace) this.heat += ms / (this.touch === 'slow' ? SLOW_MS : STRAY_MS);
    if (this.heat < 1 && this.cold < 1) return;
    events.push(this.heat >= 1 ? 'burnt' : 'cracked');
    this.holes.push(this.tip);
    this.heat = this.cold = 0;
    this.pace = WELD_SPEED;
    this.grace = GRACE_MS;
    if (this.holes.length < HOLES) return;
    this.over = true;
    events.push('lost');
  }

  // Takes the weld towards the flame, if it's on the crack near its end.
  private weld(ms: number, flame: Spot): Touch {
    const [first, last] = [Math.max(0, this.done - LEAD), Math.min(this.length, this.done + LEAD * 2)];
    let best = { along: 0, off: Infinity };
    for (let along = Math.floor(first / STEP) * STEP; along <= last; along += STEP) {
      const off = far(flame, this.spot(along));
      if (off < best.off) best = { along, off };
    }
    if (best.off > REACH) return 'astray';
    if (best.along > this.done + LEAD) return 'ahead';
    if (best.along >= this.done) this.done = Math.min(best.along, this.done + (WELD_SPEED * ms) / 1000);
    return 'good';
  }
}
