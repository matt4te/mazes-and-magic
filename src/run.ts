// The current run: what carries from floor to floor, and its save in localStorage.
// A run is saved from the start of each floor and deleted the moment you die.
import { Battle, BOSSES, bossOn, LAST_FLOOR, startBattle } from './battle';
import { addedRank, arrivalRank, Card, chargeCap, Charges, Known, MAX_RANK, NO_CHARGES, rollCards, rollSlotCards, Spell, SPELLS, START_SPELLS, xpNeeded } from './spells';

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
  slotPicks: number; // new spell slots still to fill (from bosses); these come before level-ups
  cards: Card[]; // the cards on offer, saved so a reload can't reroll them
  cleared: number; // floors cleared this run, and bosses beaten: what its shards are worth
  beaten: number;
};
export type Run = { level: number; atBoss?: boolean; battle?: Battle } & Carry; // atBoss: the floor is cleared and its boss is next

const RUN_KEY = 'mm.run';
export const BEST_KEY = 'mm.bestLevel';

export function recordFloor(floor: number) {
  if (floor > Number(localStorage.getItem(BEST_KEY) ?? 0)) localStorage.setItem(BEST_KEY, String(floor));
}

// ---- Shards: what a run pays into your permanent bank when it ends ----

const SHARDS_KEY = 'mm.shards';
export const SHARDS_FLOOR = 1;
export const SHARDS_BOSS = 5;

export const bankedShards = () => Number(localStorage.getItem(SHARDS_KEY)) || 0;
export const shardsEarned = (c: Pick<Carry, 'cleared' | 'beaten'>) => c.cleared * SHARDS_FLOOR + c.beaten * SHARDS_BOSS;

/** Ends a run for good, won or lost: pays its shards and deletes the save together, so it can't pay twice. */
export function endRun(c: Pick<Carry, 'cleared' | 'beaten'>) {
  localStorage.setItem(SHARDS_KEY, String(bankedShards() + shardsEarned(c)));
  clearRun();
}

// Returns how many levels it gained you.
export function addXp(c: Carry, n: number) {
  let gained = 0;
  c.xp += n;
  while (c.xp >= xpNeeded(c.playerLevel)) {
    c.xp -= xpNeeded(c.playerLevel);
    c.playerLevel++;
    c.picks++;
    gained++;
  }
  return gained;
}

// Deals the cards for the next choice waiting, if there is one.
export function nextCards(c: Carry) {
  c.cards = c.slotPicks > 0 ? rollSlotCards(c.spells) : c.picks > 0 ? rollCards(c.spells) : [];
}

// Takes a card (null: skipped) and deals the next ones. A swapped-in spell takes the old one's place and charges.
export function applyCard(c: Carry, card: Card | null, replace?: Spell) {
  if (card?.kind === 'add') {
    c.spells.push({ key: card.spell, rank: addedRank(c.spells) });
    c.charges[card.spell] = 1;
    c.slotPicks--;
  } else {
    if (card?.kind === 'upgrade') c.spells.find((k) => k.key === card.spell)!.rank++;
    else if (card) {
      const i = c.spells.findIndex((k) => k.key === replace);
      const rank = arrivalRank(c.spells[i].rank);
      c.charges[card.spell] = Math.min(c.charges[replace!], chargeCap(rank));
      c.charges[replace!] = 0;
      c.spells[i] = { key: card.spell, rank };
    }
    c.picks--;
  }
  nextCards(c);
}

export function saveRun(run: Run) {
  localStorage.setItem(RUN_KEY, JSON.stringify(run));
}

function clearRun() {
  localStorage.removeItem(RUN_KEY);
}

const isSpell = (key: unknown) => SPELLS.some((s) => s.key === key);

// The saved run, or null if there is none (or it can't be read). Missing fields get defaults, so older saves keep working.
export function loadRun(): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null') as Partial<Run> | null;
    if (!r || !Number.isInteger(r.level) || r.level! < 1) return null;
    const spells = (r.spells ?? []).filter((k) => isSpell(k.key)).map((k) => ({ key: k.key, rank: Math.min(MAX_RANK, Math.max(1, k.rank)) }));
    const level = Math.min(LAST_FLOOR, r.level!); // runs used to go on for ever
    const run: Run = {
      level,
      charges: { ...NO_CHARGES, ...r.charges },
      hearts: Math.min(MAX_HEARTS, Math.max(1, r.hearts ?? MAX_HEARTS)),
      gold: r.gold ?? 0,
      bag: Array.isArray(r.bag) ? r.bag : [],
      shield: r.shield ?? false,
      spells: spells.length ? spells : START_SPELLS.map((k) => ({ ...k })),
      xp: r.xp ?? 0,
      playerLevel: r.playerLevel ?? 1,
      picks: r.picks ?? 0,
      slotPicks: r.slotPicks ?? 0,
      cards: (r.cards ?? []).filter((c) => isSpell(c.spell)),
      cleared: r.cleared ?? level - 1,
      beaten: r.beaten ?? Math.floor((level - 1) / 5),
    };
    const boss = bossOn(run.level);
    if (r.atBoss && boss) {
      run.atBoss = true;
      const b = r.battle;
      if (b?.boss === boss && b.hp > 0 && b.bossHp > 0 && BOSSES[boss].moves[b.move]) run.battle = { ...startBattle(run.level, run.hearts, run.playerLevel), ...b };
    }
    return run;
  } catch {
    return null;
  }
}
