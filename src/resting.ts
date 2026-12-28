// The hero of your last run rests for the next one, so you get to play more than one of them. No Phaser here.
// It follows from the run log, so nothing is saved for it. Only new normal runs mind: a saved run goes on with its hero, and a deep run takes anyone.
import { Hero, heroes, newcomers, savedHero } from './heroes'; // which leads back to run.ts: only use it inside functions
import { loggedRuns } from './history';
import type { Run } from './run';
import { practising } from './store';

export const REST_FROM = 3; // heroes you must have. With two you'd have no choice left
const REST_FLOORS = 1; // floors a run must have cleared to tire them. Until one does, whoever rested still does

/** Who can't start a new normal run now, if anyone. */
export function restingHero(): Hero | null {
  if (practising) return null;
  const all = heroes();
  if (all.length < REST_FROM) return null;
  const last = loggedRuns().filter((e) => !e.deep && e.cleared >= REST_FLOORS).pop();
  return all.find((h) => h === last?.hero) ?? null;
}

/** Whether ending this saved run now would leave its hero resting. */
export const willRest = (run: Run) => !practising && !run.deep && run.cleared >= REST_FLOORS && heroes().length >= REST_FROM && heroes().includes(run.hero);

/** Whether you've to pick someone else before a new run. */
export const mustPick = () => restingHero() === savedHero();

/** Who stands in the archway in place of someone who rests: whoever has the shard bonus. Not someone who has yet to walk in on the title screen, or it'd give them away. */
export function standIn(lucky: Hero | null): Hero {
  const fresh: Hero[] = newcomers();
  const ready = heroes().filter((h) => h !== restingHero() && !fresh.includes(h));
  return ready.find((h) => h === lucky) ?? ready[0] ?? 'wizard';
}
