// The locked vault: which floors have one, and the prizes inside. No Phaser here. How it stands in the maze, and who carries
// its key, is in MazeScene; the screen where you choose is src/vaultMenu.ts.
import { Known } from './spells';
import { RUNES, Runes, runeTargets } from './runes';
import { askedArena, askedVault } from './store';
import { ARENA_PRIZES } from './arena';

export type PrizeKey = 'rune' | 'level' | 'gold' | 'heal' | 'shards';

/** The floor in this stretch with a vault (0: none), and its prizes in the order they're dealt. Saved, so a reload can't change them. */
export type VaultSpot = {
  floor: number;
  deal: PrizeKey[];
  taken: PrizeKey[];
  fake?: boolean; // it's the colosseum (src/arena.ts)
  beaten?: boolean; // and you won there, so it stands open
  shut?: boolean; // or lost, so it's over. Set as the fight starts, so closing the app counts as losing
};

export const VAULT_FROM = 10;
const STRETCH = 3; // one vault in every so many floors
const FAKES = 1 / 3; // how many of them are the colosseum
const EVERY = askedVault || askedArena; // a practice link that puts one on every floor
const OFFERS = 3; // prizes you get to choose from
export const VAULT_GOLD = 25;
const GOLD_FROM = 16; // before this there's too little to spend it on
/** Whether a vault on this floor can hold this. */
export const holds = (key: PrizeKey, floor: number) => key !== 'gold' || floor >= GOLD_FROM;
export const VAULT_SHARDS = 5;

type Prize = { key: PrizeKey; name: string; icon: string; color: number; text: string; about: string };
export const PRIZES: Prize[] = [
  { key: 'rune', name: 'A free rune', icon: 'rune-echo', color: 0x7bdff2, text: '#7bdff2', about: 'Pick a rune and carve it on one of your spells' },
  { key: 'level', name: 'A level-up', icon: 'scroll', color: 0xc77dff, text: '#d9a6ff', about: 'Choose its card when you leave this floor' },
  { key: 'gold', name: `${VAULT_GOLD} gold`, icon: 'coin', color: 0xffd166, text: '#ffd166', about: 'To spend during this run' },
  { key: 'heal', name: 'Full hearts, and a shield', icon: 'heart', color: 0xe8384f, text: '#ff8a9a', about: 'Every heart back, and a shield that blocks one hit' },
  { key: 'shards', name: `${VAULT_SHARDS} shards`, icon: 'shard', color: 0x5fb8e0, text: '#9be8ff', about: 'Paid when your run ends, to spend on upgrades' },
];
export const prizeInfo = (key: PrizeKey) => PRIZES.find((p) => p.key === key)!;
const isPrize = (key: unknown): key is PrizeKey => PRIZES.some((p) => p.key === key);

const stretch = (floor: number) => Math.floor((floor - VAULT_FROM) / STRETCH);

/** Picks its floor among those left in this stretch, keeping off the floors in `avoid` if it can. */
function placeVault(level: number, avoid: number[]): VaultSpot {
  const deal = PRIZES.map((p) => [Math.random(), p.key] as const).sort((a, b) => a[0] - b[0]).map(([, key]) => key);
  const spot = (floor: number): VaultSpot => ({ floor, deal, taken: [], fake: askedArena || (!askedVault && Math.random() < FAKES) });
  if (level < VAULT_FROM) return spot(0);
  if (EVERY) return spot(level);
  const last = VAULT_FROM + (stretch(level) + 1) * STRETCH - 1;
  const all = Array.from({ length: last - level + 1 }, (_, i) => level + i);
  const free = all.filter((f) => !avoid.includes(f));
  const from = free.length ? free : all;
  return spot(from[Math.floor(Math.random() * from.length)]);
}

/** The spot from the save if it's for this stretch, or else a new one. */
export function vaultFor(level: number, was: VaultSpot | undefined, avoid: number[]): VaultSpot {
  const kept = was && level >= VAULT_FROM && was.floor >= VAULT_FROM && Array.isArray(was.deal) && (EVERY ? was.floor === level : stretch(was.floor) === stretch(level));
  return kept ? { ...was, deal: was.deal.filter(isPrize), taken: (was.taken ?? []).filter(isPrize) } : placeVault(level, avoid);
}

/** How many of its prizes you may still take. */
export const vaultLeft = (spot: VaultSpot) => (spot.shut ? 0 : Math.max(0, (spot.beaten ? ARENA_PRIZES : 1) - spot.taken.length));

type Needs = { hearts: number; maxHearts: number; shield: boolean; spells: Known[]; runes: Runes };

/** What it shows you: only prizes you can use. */
export const vaultOffers = (spot: VaultSpot, you: Needs) =>
  spot.deal
    .filter((key) => !spot.taken.includes(key) && holds(key, spot.floor))
    .filter((key) => (key === 'heal' ? you.hearts < you.maxHearts || !you.shield : key !== 'rune' || RUNES.some((r) => runeTargets(r.key, you.spells, you.runes).length > 0)))
    .slice(0, OFFERS - spot.taken.length);
