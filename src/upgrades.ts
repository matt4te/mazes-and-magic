// Permanent upgrades, bought with shards and shared by every hero. No drawing here: BoardScene shows them.
// A run keeps its own copy of what you owned when it began (`perks` in Carry), so buying never changes a run in progress.
import { GLASS_HEARTS, Relic } from './relics';
import { Mode, modeInfo } from './difficulty';
import { WEAPONS, ZONE_FLOORS } from './battle';
import { store } from './store';
import { Known, Spell, SPELLS, START_SPELLS } from './spells';

export type UpgradeKey = 'hearts' | 'wind' | 'vigor' | 'quick' | 'loadout' | 'charges' | 'study' | 'reroll' | 'weapon' | 'bag' | 'purse' | 'trade' | 'bell' | 'sight' | 'torch' | 'ladder' | 'boots' | 'map' | 'breather' | 'relic';
export type Perks = Partial<Record<UpgradeKey, number>>; // how many times each has been bought
export type Group = 'Body' | 'Magic' | 'Gear' | 'Explore';

type Upgrade = {
  key: UpgradeKey;
  group: Group;
  name: string;
  icon: string; // a sprite
  costs: number[]; // one per purchase
  texts: string[]; // what you have after each purchase
  now?: string[]; // everything you have after each purchase, where `texts` only gives the latest
  names?: string[]; // when each purchase is a thing of its own: its name and sprite
  icons?: string[];
};

export const GROUPS: Group[] = ['Body', 'Magic', 'Gear', 'Explore'];
export const UPGRADES: Upgrade[] = [
  { key: 'hearts', group: 'Body', name: 'Extra heart', icon: 'heart', costs: [35, 65], texts: ['4 hearts instead of 3', '5 hearts instead of 3'] },
  { key: 'wind', group: 'Body', name: 'Second wind', icon: 'feather', costs: [50], texts: ['Once per run, survive a blow that would end it'] },
  { key: 'vigor', group: 'Body', name: 'Battle health', icon: 'potion', costs: [15, 25, 40], texts: ['+10 health in boss fights', '+20 health in boss fights', '+30 health in boss fights'] },
  { key: 'boots', group: 'Body', name: 'Sure-footed', icon: 'boots', costs: [25], texts: ['The first web, arrow, flame vent or smoke bomb on each floor does nothing to you'] },
  { key: 'breather', group: 'Body', name: 'Breather', icon: 'campfire', costs: [30, 50], texts: ['Beating a boss gives back 1 more heart', 'Beating a boss gives back all your hearts'] },
  { key: 'quick', group: 'Magic', name: 'Quick cast', icon: 'hourglass', costs: [40], texts: ['Your first spell in each boss fight recovers at once. Slow ones (3+ turns) recover a turn sooner'] },
  { key: 'loadout', group: 'Magic', name: 'Starting spells', icon: 'book', costs: [15, 30], texts: ['Swap one of your 4 starting spells', 'Choose all 4 of your starting spells'] },
  { key: 'charges', group: 'Magic', name: 'Charged up', icon: 'orb', costs: [10, 20, 30], texts: ['Start with 1 charge of each spell', 'Start with 2 charges of each spell', 'Each boss you beat also gives every spell a charge'], now: ['Start with 1 charge of each spell', 'Start with 2 charges of each spell', 'Start with 2 charges of each spell. Each boss you beat gives every spell a charge'] },
  { key: 'study', group: 'Magic', name: 'Early study', icon: 'scroll', costs: [20, 40], texts: ['Start with a level-up card to pick', 'Start with 2 level-up cards to pick'] },
  { key: 'reroll', group: 'Magic', name: 'New cards', icon: 'dice', costs: [15, 25, 35], names: ['New cards', 'New cards', 'Pair finder'], texts: ['Once per run, swap the cards on offer for new ones', '3 times per run, swap the cards on offer for new ones', 'New-spell cards always include one that completes a trio, or else a pair, if any can'], now: ['Once per run, swap the cards on offer for new ones', '3 times per run, swap the cards on offer for new ones', '3 card swaps per run. New-spell cards always include one that completes a trio, or else a pair, if any can'] },
  { key: 'trade', group: 'Gear', name: 'Rare goods', icon: 'trader', costs: [25], texts: ['The trader sells a level-up card on each floor, for 10 gold'] }, // first, since nothing else in the shop helps as much (npm run sim)
  {
    key: 'weapon',
    group: 'Gear',
    name: 'Weapon',
    icon: 'icon-staff',
    costs: [25, 40, 55, 70, 90],
    texts: [
      '+2 damage, and spells hit 3% harder. Replaces your staff in boss fights',
      '+4 damage, spells +6%. Every 3rd hit does double',
      '+6 damage, spells +9%. The double hit also brings spells back a turn sooner',
      '+8 damage, spells +12%. Every 3rd hit does triple',
      '+10 damage, spells +15%. Each hit heals you for a quarter of its damage',
    ],
    now: [
      '+2 damage, and spells hit 3% harder',
      '+4 damage, spells +6%. Every 3rd hit does double',
      '+6 damage, spells +9%. Every 3rd hit does double and brings spells back a turn sooner',
      '+8 damage, spells +12%. Every 3rd hit does triple and brings spells back a turn sooner',
      '+10 damage, spells +15%. Every 3rd hit does triple and brings spells back a turn sooner. Each hit heals you for a quarter of its damage',
    ],
    names: WEAPONS.slice(1).map((w) => w.name),
    icons: WEAPONS.slice(1).map((w) => w.icon),
  },
  { key: 'bag', group: 'Gear', name: 'Bigger bag', icon: 'satchel', costs: [20], texts: ['A 4th slot in your bag'] },
  { key: 'purse', group: 'Gear', name: 'Purse', icon: 'coin', costs: [10, 20, 30], texts: ['Start with 3 gold, or more when you start deeper', 'Start with 6 gold, or more when you start deeper', 'Each boss you beat also pays 8 gold'], now: ['Start with 3 gold, or more when you start deeper', 'Start with 6 gold, or more when you start deeper', 'Start with 6 gold, or more when you start deeper. Each boss you beat pays 8 gold'] },
  { key: 'bell', group: 'Gear', name: 'Trader\'s bell', icon: 'bell', costs: [40], texts: ['Once per floor, after you find the trader, open his shop from anywhere'] },
  { key: 'sight', group: 'Explore', name: 'Keen eyes', icon: 'icon-reveal', costs: [30], texts: ['See 1 step farther'] },
  { key: 'map', group: 'Explore', name: 'Trader\'s map', icon: 'map', costs: [20, 35], texts: ['The trader is marked on every floor from the start', 'Vaults and anyone who works on your spells are marked too'], now: ['The trader is marked on every floor from the start', 'The trader, vaults and anyone who works on your spells are marked from the start'] },
  { key: 'torch', group: 'Explore', name: 'Torches', icon: 'torch', costs: [10, 25, 40], texts: ['Start each run with a lit torch', 'Start every floor with a lit torch', 'Torches also light 4 extra steps instead of 2'], now: ['Start each run with a lit torch', 'Start every floor with a lit torch', 'Start every floor with a lit torch. Torches light 4 extra steps instead of 2'] },
  { key: 'ladder', group: 'Explore', name: 'Ladders', icon: 'ladder', costs: [30, 45, 60], texts: ['1 ladder per run: escape down to the next floor, with +2 hearts', '2 ladders per run', '3 ladders per run'] },
  { key: 'relic', group: 'Explore', name: 'Relic hunter', icon: 'relic-compass', costs: [30, 60], texts: ['Choose from 4 relics instead of 3', 'Choose one more relic, on floor 10'], now: ['Choose from 4 relics instead of 3', 'Choose from 4 relics instead of 3, and choose one more on floor 10'] },
];

/** All that an upgrade does once it's been bought n times. */
export const upgradeNow = (u: Upgrade, n: number) => (u.now ?? u.texts)[n - 1];

// ---- What each is worth, given how many times it was bought ----

/** The most hearts you can hold, on this difficulty level and with these relics. */
export const maxHearts = (p: Perks, mode: Mode, relics: Relic[] = []) => 3 + (p.hearts ?? 0) + modeInfo(mode).hearts + (relics.includes('glass') ? GLASS_HEARTS : 0);
export const bonusHp = (p: Perks) => 10 * (p.vigor ?? 0);
export const bagSize = (p: Perks) => 3 + (p.bag ?? 0);
export const HEART_PRICE = 3; // the trader's, on floors 1 to 3
export const HEART_RISE = 1; // and for each zone after that
/** Enough for a heart refill, then two, at the prices where you start. */
export const startGold = (p: Perks, floor: number) => Math.min(2, p.purse ?? 0) * (HEART_PRICE + HEART_RISE * Math.floor((floor - 1) / ZONE_FLOORS));
export const bossGold = (p: Perks) => ((p.purse ?? 0) >= 3 ? 8 : 0);
export const startCharges = (p: Perks) => Math.min(2, p.charges ?? 0);
export const bossCharges = (p: Perks) => ((p.charges ?? 0) >= 3 ? 1 : 0);
/** Hearts the Breather adds to what a beaten boss gives back. */
export const breatherHearts = (p: Perks) => [0, 1, Infinity][p.breather ?? 0];
/** Relics on offer at each pick. */
export const relicOffers = (p: Perks) => (p.relic ? 4 : 3);
/** Trader's map: the second purchase marks more than him. */
export const marksAll = (p: Perks) => (p.map ?? 0) >= 2;
export const LADDER_HEARTS = 2;
export const rerollsOf = (p: Perks) => [0, 1, 3, 3][p.reroll ?? 0];
export const findsPairs = (p: Perks) => (p.reroll ?? 0) >= 3;

// ---- What you own ----

export const SHARDS_KEY = 'mm.shards';
export const OWNED_KEY = 'mm.upgrades';
export const START_KEY = 'mm.startSpells';

const read = (key: string): unknown => {
  try {
    return JSON.parse(store.get(key) ?? 'null');
  } catch {
    return null;
  }
};

export const bankedShards = () => Number(store.get(SHARDS_KEY)) || 0;
export const addShards = (n: number) => store.set(SHARDS_KEY, String(bankedShards() + n));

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
  store.set(OWNED_KEY, JSON.stringify({ ...owned, [u.key]: (owned[u.key] ?? 0) + 1 }));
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

/** The spells that can go into a slot, of those in `pool`. With one swap, they're the ones you don't normally start with. */
export function spellChoices(pool: readonly Spell[]): Spell[] {
  const taken = (ownedPerks().loadout ?? 0) > 1 ? startSpells() : DEFAULTS;
  return pool.filter((k) => !taken.includes(k));
}

/** Puts a spell in a slot. With only one swap, any earlier change goes back to normal. */
export function setStartSpell(slot: number, spell: Spell) {
  const spells = (ownedPerks().loadout ?? 0) > 1 ? startSpells() : [...DEFAULTS];
  spells[slot] = spell;
  store.set(START_KEY, JSON.stringify(spells));
}

export const resetStartSpells = () => store.remove(START_KEY);

export const startingKnown = (): Known[] => startSpells().map((key) => ({ key, rank: 1 }));
