// The current run: what carries from floor to floor, and its save in localStorage.
// A run is saved from the start of each floor and deleted the moment you die.
import { Card, Charges, Known, MAX_RANK, NO_CHARGES, SPELLS, START_SPELLS } from './spells';

export type Item = 'orb' | 'heart' | 'shield';

export const MAX_HEARTS = 3;

export type Carry = {
  charges: Charges;
  hearts: number;
  gold: number;
  bag: Item[];
  shield: boolean;
  spells: Known[]; // the spells you hold, in bar order
  xp: number; // towards the next player level
  playerLevel: number;
  picks: number; // level-ups still to choose a card for
  cards: Card[]; // the cards on offer, saved so a reload can't reroll them
};
export type Run = { level: number } & Carry;

const RUN_KEY = 'mm.run';

export function saveRun(run: Run) {
  localStorage.setItem(RUN_KEY, JSON.stringify(run));
}

export function clearRun() {
  localStorage.removeItem(RUN_KEY);
}

const isSpell = (key: unknown) => SPELLS.some((s) => s.key === key);

// The saved run, or null if there is none (or it can't be read). Missing fields get defaults, so older saves keep working.
export function loadRun(): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null') as Partial<Run> | null;
    if (!r || !Number.isInteger(r.level) || r.level! < 1) return null;
    const spells = (r.spells ?? []).filter((k) => isSpell(k.key)).map((k) => ({ key: k.key, rank: Math.min(MAX_RANK, Math.max(1, k.rank)) }));
    return {
      level: r.level!,
      charges: { ...NO_CHARGES, ...r.charges },
      hearts: Math.min(MAX_HEARTS, Math.max(1, r.hearts ?? MAX_HEARTS)),
      gold: r.gold ?? 0,
      bag: Array.isArray(r.bag) ? r.bag : [],
      shield: r.shield ?? false,
      spells: spells.length ? spells : START_SPELLS,
      xp: r.xp ?? 0,
      playerLevel: r.playerLevel ?? 1,
      picks: r.picks ?? 0,
      cards: (r.cards ?? []).filter((c) => isSpell(c.spell)),
    };
  } catch {
    return null;
  }
}
