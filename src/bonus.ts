// The shard bonus: one hero at a time pays more shards for a run, to give the ones you leave aside a turn. No Phaser here.
// The title screen marks them, newRun() fixes it in the run (`bonus` in Carry), and endRun() moves it on. Never in practice, nor for a `deep` run.
import { Hero, heroes } from './heroes'; // which leads back to run.ts, and that to here: only use it inside functions
import { loggedRuns } from './history';
import { restingHero } from './resting';
import { practising, store } from './store';

export const BONUS = 0.5; // on top of all a run pays
export const BONUS_RUNS = 20; // how many of your last runs decide who's been left aside
export const BONUS_FLOORS = 3; // floors a run must have cleared, whoever played it, to move the bonus on as it ends

const KEY = 'mm.bonus'; // who has it now. Not in the backup code: it's nothing you've earned

/** How likely each is. Nobody ever gets to 0: with no runs it's 1, with one a half, with two a third... */
export const bonusWeight = (runs: number) => 1 / (1 + runs);

/** One of `all`, the ones in `played` (a hero for each run) less often, and never `last`, unless there's nobody else. With only two heroes that makes them take turns. */
export function pickBonus<H extends string>(all: H[], played: string[], last: string | null, roll = Math.random()): H {
  const others = all.filter((h) => h !== last);
  const from = others.length ? others : all;
  const weights = from.map((h) => bonusWeight(played.filter((p) => p === h).length));
  let left = roll * weights.reduce((sum, w) => sum + w, 0);
  return from.find((_, i) => (left -= weights[i]) < 0) ?? from[from.length - 1];
}

function moveOn() {
  const next = pickBonus(heroes().filter((h) => h !== restingHero()), loggedRuns().slice(-BONUS_RUNS).map((e) => e.hero), store.get(KEY));
  store.set(KEY, next);
  return next;
}

/** Whose new runs pay the bonus. Nobody's in practice, or before your first run has ended, when a shard means nothing yet. Someone who rests, or whom you can't play any more, passes it on. */
export function bonusHero(): Hero | null {
  if (practising) return null;
  const has = heroes().find((h) => h === store.get(KEY));
  if (has && has !== restingHero()) return has;
  return loggedRuns().length ? moveOn() : null;
}

/** Call as a run ends, once it's in the run log. */
export function bonusAfter({ cleared, deep }: { cleared: number; deep: boolean }) {
  if (!practising && !deep && cleared >= BONUS_FLOORS) moveOn();
}
