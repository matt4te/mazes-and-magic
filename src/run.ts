// The current run: what carries from floor to floor, and its save in localStorage.
// A run is saved from the start of each floor and deleted the moment you die.

export type Spell = 'blast' | 'reveal' | 'blink' | 'freeze' | 'ward' | 'banish';
export type Charges = Record<Spell, number>;
export const NO_CHARGES: Charges = { blast: 0, reveal: 0, blink: 0, freeze: 0, ward: 0, banish: 0 };
export type Item = 'orb' | 'heart' | 'shield';

export const MAX_HEARTS = 3;

export type Carry = { charges: Charges; hearts: number; gold: number; bag: Item[]; shield: boolean };
export type Run = { level: number } & Carry;

const RUN_KEY = 'mm.run';

export function saveRun(run: Run) {
  localStorage.setItem(RUN_KEY, JSON.stringify(run));
}

export function clearRun() {
  localStorage.removeItem(RUN_KEY);
}

// The saved run, or null if there is none (or it can't be read). Missing fields get defaults, so older saves keep working.
export function loadRun(): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null') as Partial<Run> | null;
    if (!r || !Number.isInteger(r.level) || r.level! < 1) return null;
    return {
      level: r.level!,
      charges: { ...NO_CHARGES, ...r.charges },
      hearts: Math.min(MAX_HEARTS, Math.max(1, r.hearts ?? MAX_HEARTS)),
      gold: r.gold ?? 0,
      bag: Array.isArray(r.bag) ? r.bag : [],
      shield: r.shield ?? false,
    };
  } catch {
    return null;
  }
}
