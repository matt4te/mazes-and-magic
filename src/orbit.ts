// Orbit: the Twins' game. Two spirits circle a ring in opposite directions, and you tap as they cross. This is its rules; src/orbitPlay.ts
// draws it. No Phaser here, so a script can play it. Every crossing counts: tap it, or it costs a strand of the thread, as does tapping
// too early. Lose all the strands and the thread snaps. Only the first crossing of a round is free, to watch.

/** One row a round. `ms`: from one crossing to the next, at first; each hit multiplies it by `faster`. `window`: how far off a tap can be.
 * `surge`: how much their speed swells and sinks. `turns`: how often they turn round between two crossings. */
export type Round = { hits: number; ms: number; faster: number; window: number; surge: number; turns: number };
export const ROUNDS: Round[] = [
  { hits: 4, ms: 1400, faster: 0.93, window: 120, surge: 0, turns: 0 },
  { hits: 5, ms: 1250, faster: 0.94, window: 105, surge: 0.4, turns: 0 },
  { hits: 6, ms: 1300, faster: 0.95, window: 100, surge: 0.2, turns: 0.6 },
];
const SECOND_VISIT = { ms: 0.86, window: 0.85 };
export const STRANDS = 3;
const LATE = 50; // ms of grace on top for a late tap, since a screen shows things late and feels a touch later still
const DEAF = 0.25; // share of a lap after a crossing that got away in which taps don't count, so one mistake can't cost two strands
const LAP = Math.PI * 2;

export type OrbitEvent = 'hit' | 'early' | 'passed' | 'turn' | 'won' | 'lost';

export class Orbit {
  hits = 0;
  strands = STRANDS;
  over = false;
  watching = true; // the first crossing
  spin: 1 | -1 = 1; // which way the first spirit goes
  a: number; // where they are on the ring, in radians
  b: number;
  readonly round: Round;
  private lap = 0; // from 0, at one crossing, to a full turn at the next
  private clock = 0;
  private settled = true; // the next crossing has had its tap
  private missing = false; // the last one hasn't, and there's still time
  private turnAt: number | null = null; // in this lap
  private random: () => number;

  constructor(round: number, visit = 0, random = Math.random) {
    const r = ROUNDS[round];
    this.round = visit ? { ...r, ms: r.ms * SECOND_VISIT.ms, window: r.window * SECOND_VISIT.window } : r;
    this.random = random;
    this.lap = Math.PI; // they start opposite each other
    this.a = random() * LAP;
    this.b = this.a + Math.PI;
  }

  /** How fast the lap runs, in radians a ms. */
  private speed() {
    const { ms, faster, surge } = this.round;
    return (LAP / (ms * faster ** this.hits)) * (1 + surge * Math.sin(this.clock / 520));
  }

  /** Moves them on. Call it every frame. */
  step(ms: number): OrbitEvent[] {
    const events: OrbitEvent[] = [];
    // In small steps, so a slow frame can't jump over anything.
    for (let left = ms; left > 0 && !this.over; left -= 4) this.move(Math.min(4, left), events);
    return events;
  }

  private move(ms: number, events: OrbitEvent[]) {
    this.clock += ms;
    const by = this.speed() * ms;
    this.lap += by;
    // One goes a little faster than the other, so they never cross in the same place twice.
    this.a += this.spin * by * 0.56;
    this.b -= this.spin * by * 0.44;
    if (this.turnAt !== null && this.lap >= this.turnAt) {
      // Turning round, they have as far to go as they had come.
      this.turnAt = null;
      this.spin = this.spin === 1 ? -1 : 1;
      this.lap = LAP - this.lap;
      events.push('turn');
    }
    if (this.lap >= LAP) {
      this.lap -= LAP;
      this.missing = !this.settled;
      this.settled = false;
      this.watching = false;
      this.turnAt = this.random() < this.round.turns ? Math.PI * (0.8 + this.random() * 0.45) : null;
    }
    if (this.missing && this.lap / this.speed() > this.round.window + LATE) {
      this.missing = false;
      this.lose('passed', events);
    }
  }

  tap(): OrbitEvent[] {
    const events: OrbitEvent[] = [];
    if (this.over || this.watching) return events;
    if (this.missing) this.missing = false;
    else if (this.settled || this.lap < LAP * DEAF) return events;
    else {
      this.settled = true;
      if ((LAP - this.lap) / this.speed() > this.round.window) {
        this.lose('early', events);
        return events;
      }
    }
    this.hits++;
    events.push('hit');
    if (this.hits >= this.round.hits) {
      this.over = true;
      events.push('won');
    }
    return events;
  }

  private lose(why: OrbitEvent, events: OrbitEvent[]) {
    this.strands--;
    events.push(why);
    if (this.strands > 0) return;
    this.over = true;
    events.push('lost');
  }
}
