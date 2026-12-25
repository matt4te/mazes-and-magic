// Which boss ends a floor: the usual one, or an alternate once you've beaten him in an earlier run. No Phaser here.
// The bosses themselves are in src/battle.ts.
import { ALTERNATES, AltKey, bossOn, Foes } from './battle';
import { record } from './bestiary';
import { waitsBehind } from './heroes';
import { askedBoss, practising } from './store';

const CHANCE = 0.5;

// &boss=monk,queen on a practice link.
const NAMES: Record<string, AltKey> = { monk: 'candleMonk', queen: 'frostQueen', wyrm: 'magmaWyrm' };
const ASKED = askedBoss.toLowerCase().split(',').map((name) => NAMES[name]);

const entries = (foes: Foes) => Object.entries(foes).map(([floor, key]) => [Number(floor), key] as const);

/** Those the practice link asks for, each on their floor. In practice nobody else takes a boss's place. */
export const askedFoes = (): Foes => Object.fromEntries(entries(ALTERNATES).filter(([, key]) => ASKED.includes(key!)));

export const cleanFoes = (raw: unknown): Foes => (raw && typeof raw === 'object' ? Object.fromEntries(entries(raw as Foes).filter(([floor, key]) => key && ALTERNATES[floor] === key)) : {});

/** Call as you reach a floor, with its own random numbers, so that coming back to it gives the same boss. */
export function rollFoe(foes: Foes, level: number, random: () => number): Foes {
  const other = ALTERNATES[level];
  if (!other || practising || foes[level]) return foes;
  const usual = bossOn(level)!;
  // A hero who's still to join comes out of the usual boss's fight, so he keeps his place until then.
  if (!record().felled[usual] || waitsBehind(level) || random() >= CHANCE) return foes;
  return { ...foes, [level]: other };
}
