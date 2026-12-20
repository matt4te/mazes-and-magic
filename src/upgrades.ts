// Permanent upgrades, bought with shards and shared by every hero. No drawing here: BoardScene shows them.
// A run keeps its own copy of what you owned when it began (`perks` in Carry), so buying never changes a run in progress.
import { Known, Spell, SPELLS, START_SPELLS } from './spells';

export type UpgradeKey = 'hearts' | 'wind' | 'vigor' | 'quick' | 'loadout' | 'charges' | 'study' | 'reroll';
export type Perks = Partial<Record<UpgradeKey, number>>; // how many times each has been bought
export type Group = 'Body' | 'Magic';

type Upgrade = {
  key: UpgradeKey;
  group: Group;
  name: string;
  icon: string; // a sprite
  costs: number[]; // one per purchase
  texts: string[]; // what you have after each purchase
};

export const GROUPS: Group[] = ['Body', 'Magic'];
export const UPGRADES: Upgrade[] = [
  { key: 'hearts', group: 'Body', name: 'Extra heart', icon: 'heart', costs: [35, 65], texts: ['4 hearts instead of 3', '5 hearts instead of 3'] },
  { key: 'wind', group: 'Body', name: 'Second wind', icon: 'feather', costs: [50], texts: ['Once per run, survive a blow that would end it'] },
  { key: 'vigor', group: 'Body', name: 'Battle health', icon: 'potion', costs: [15, 25, 40], texts: ['+10 health in boss fights', '+20 health in boss fights', '+30 health in boss fights'] },
  { key: 'quick', group: 'Magic', name: 'Quick cast', icon: 'hourglass', costs: [40], texts: ['Your first spell in each boss fight needs no time to recover'] },
  { key: 'loadout', group: 'Magic', name: 'Starting spells', icon: 'book', costs: [15, 30], texts: ['Swap one of your 4 starting spells', 'Choose all 4 of your starting spells'] },
  { key: 'charges', group: 'Magic', name: 'Charged up', icon: 'orb', costs: [10, 20], texts: ['Start with 1 charge of each spell', 'Start with 2 charges of each spell'] },
  { key: 'study', group: 'Magic', name: 'Early study', icon: 'scroll', costs: [20, 40], texts: ['Start with a level-up card to pick', 'Start with 2 level-up cards to pick'] },
  { key: 'reroll', group: 'Magic', name: 'New cards', icon: 'dice', costs: [15, 25], texts: ['Once per run, swap the cards on offer for new ones', '3 times per run, swap the cards on offer for new ones'] },
];

// ---- What each is worth, given how many times it was bought ----

export const maxHearts = (p: Perks) => 3 + (p.hearts ?? 0);
export const bonusHp = (p: Perks) => 10 * (p.vigor ?? 0);
export const rerollsOf = (p: Perks) => [0, 1, 3][p.reroll ?? 0];

// ---- What you own ----

const SHARDS_KEY = 'mm.shards';
const OWNED_KEY = 'mm.upgrades';
const START_KEY = 'mm.startSpells';

const read = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};

export const bankedShards = () => Number(localStorage.getItem(SHARDS_KEY)) || 0;
export const addShards = (n: number) => localStorage.setItem(SHARDS_KEY, String(bankedShards() + n));

/** Drops anything that isn't a real upgrade or a possible count. */
export function cleanPerks(raw: unknown): Perks {
  const perks: Perks = {};
  for (const { key, costs } of UPGRADES) {
    const n = Math.floor(Number((raw as Perks | null)?.[key]) || 0);
    if (n > 0) perks[key] = Math.min(costs.length, n);
  }
  return perks;
}

export const ownedPerks = () => cleanPerks(read(OWNED_KEY));

/** What the next purchase costs, or null if there's nothing left to buy. */
export const nextCost = (u: Upgrade, owned = ownedPerks()) => u.costs[owned[u.key] ?? 0] ?? null;

export const canBuy = (u: Upgrade) => {
  const cost = nextCost(u);
  return cost !== null && cost <= bankedShards();
};
export const canBuyAny = () => UPGRADES.some(canBuy);

export function buy(u: Upgrade) {
  if (!canBuy(u)) return false;
  const owned = ownedPerks();
  addShards(-nextCost(u, owned)!);
  localStorage.setItem(OWNED_KEY, JSON.stringify({ ...owned, [u.key]: (owned[u.key] ?? 0) + 1 }));
  return true;
}

// ---- Starting spells ----

/** The four spells you start with unless you change them. */
export const DEFAULTS: Spell[] = START_SPELLS.map((k) => k.key);

/** The spells a new run starts with: the usual four, with as many changes as you've paid for. */
export function startSpells(): Spell[] {
  const tier = ownedPerks().loadout ?? 0;
  const raw = read(START_KEY);
  if (!tier || !Array.isArray(raw) || raw.length !== DEFAULTS.length) return [...DEFAULTS];
  const real = raw.every((k) => SPELLS.some((s) => s.key === k)) && new Set(raw).size === raw.length;
  const changed = raw.filter((k, i) => k !== DEFAULTS[i]).length;
  return real && (tier > 1 || changed <= 1) ? (raw as Spell[]) : [...DEFAULTS];
}

/** The spells that can go into a slot. With one swap, they're the ones you don't normally start with. */
export function spellChoices(): Spell[] {
  const taken = (ownedPerks().loadout ?? 0) > 1 ? startSpells() : DEFAULTS;
  return SPELLS.map((s) => s.key).filter((k) => !taken.includes(k));
}

/** Puts a spell in a slot. With only one swap, any earlier change goes back to normal. */
export function setStartSpell(slot: number, spell: Spell) {
  const spells = (ownedPerks().loadout ?? 0) > 1 ? startSpells() : [...DEFAULTS];
  spells[slot] = spell;
  localStorage.setItem(START_KEY, JSON.stringify(spells));
}

export const resetStartSpells = () => localStorage.removeItem(START_KEY);

export const startingKnown = (): Known[] => startSpells().map((key) => ({ key, rank: 1 }));
