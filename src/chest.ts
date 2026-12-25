// Cursed chests: which floors have one, what's inside, and what each curse does. No Phaser here. How a chest stands in the maze,
// and where most curses bite, is in MazeScene; the screen where you choose is src/chestMenu.ts.
import { DEEP_FIRST, DEEP_LAST } from './battle';
import { Relic, RELICS } from './relics';
import { shuffle } from './seed';
import { Known, MAX_RANK, Spell, SPELLS } from './spells';
import { askedChest } from './store';

export type Curse = 'eyes' | 'steps' | 'purse' | 'wound';
/** The one you're under. `left`: floors still to clear. At 0 it's over, and the next floor says so. */
export type Cursed = { key: Curse; left: number };
export type ChestPrize = { kind: 'relic'; relic: Relic } | { kind: 'rank'; spell: Spell } | { kind: 'heal' };
export type ChestDeal = { prize: ChestPrize; curse: Curse };
/** The floor in this stretch with a chest (0: none). `shown`: what it offered when you opened it, saved so that nothing changes it. */
export type ChestSpot = { floor: number; taken: boolean; shown?: ChestDeal };

export const CURSE_FLOORS = 3; // cleared floors that lift it, with the one you're on
export const DIM = 1; // steps less that you see
export const LOUD = 2; // cells farther that monsters notice you from
export const PURSE = 2; // times the usual price
export const CHEST_FROM = 3;
const RELIC_ODDS = 0.25; // a relic lasts all run, so it's the rarest prize
const NO_PURSE_FROM = 29; // too few people left to buy from until the curse is gone

type CurseInfo = { key: Curse; name: string; icon: string; color: number; text: string; about: string };
export const CURSES: CurseInfo[] = [
  { key: 'eyes', name: 'Dim eyes', icon: 'curse-eyes', color: 0x8f6fd0, text: '#c4a8ff', about: `You see ${DIM} step less` },
  { key: 'steps', name: 'Loud steps', icon: 'curse-steps', color: 0xd99a2b, text: '#ffc65c', about: `Monsters notice you from ${LOUD} cells farther` },
  { key: 'purse', name: 'Marked purse', icon: 'curse-purse', color: 0x6abf4b, text: '#a5f58c', about: 'Everything you buy costs double' },
  { key: 'wound', name: 'Open wound', icon: 'curse-wound', color: 0xe8384f, text: '#ff8a9a', about: 'Clearing a floor gives no hearts back' },
];
export const curseInfo = (key: Curse) => CURSES.find((c) => c.key === key)!;
const isCurse = (key: unknown): key is Curse => CURSES.some((c) => c.key === key);

export const floorsLeft = (n: number) => `${n} floor${n === 1 ? '' : 's'} left`;

// ---- Which floors ----

// One chest in each stretch. The last floor of all still leaves three to clear.
const STRETCHES: [number, number][] = [[CHEST_FROM, 8], [9, 15], [16, 22], [DEEP_FIRST, DEEP_LAST - CURSE_FLOORS + 1]];
const stretchOf = (floor: number) => STRETCHES.findIndex(([, to]) => floor <= to);

/** The chest from the save if it's still for this stretch, or else a new one, never so near the last that you could still be cursed. */
export function chestFor(level: number, was?: ChestSpot): ChestSpot {
  const s = stretchOf(level);
  if (askedChest !== null && level >= CHEST_FROM) return was?.floor === level ? { ...was } : { floor: level, taken: false };
  if (was && was.floor > 0 && (was.floor > level || stretchOf(was.floor) === s)) return { ...was };
  // Past a stretch's end and before the next one, there's none.
  if (s < 0 || (s === 3 && level < DEEP_FIRST)) return { floor: 0, taken: false };
  const [from, to] = STRETCHES[s];
  const first = Math.min(to, Math.max(level, from, (was?.floor ?? 0) + CURSE_FLOORS));
  return { floor: first + Math.floor(Math.random() * (to - first + 1)), taken: false };
}

/** What a save says of it. */
export const cleanChest = (raw: Partial<ChestSpot> | undefined): ChestSpot | undefined => (raw && Number.isInteger(raw.floor) ? { floor: raw.floor!, taken: !!raw.taken, ...(raw.shown && isCurse(raw.shown.curse) ? { shown: raw.shown } : {}) } : undefined);
export const cleanCurse = (raw: Partial<Cursed> | null | undefined): Cursed | null => (raw && isCurse(raw.key) && Number.isInteger(raw.left) && raw.left! >= 0 ? { key: raw.key, left: Math.min(CURSE_FLOORS, raw.left!) } : null);

// ---- The curse you're under ----

export const isCursed = (c: { curse?: Cursed | null }, key: Curse) => c.curse?.key === key && c.curse.left > 0;
/** Call once a floor is cleared, after its hearts. */
export const curseAfter = (curse?: Cursed | null): Cursed | null => (curse && curse.left > 0 ? { ...curse, left: curse.left - 1 } : null);

// ---- What's inside ----

type You = { hearts: number; maxHearts: number; shield: boolean; spells: Known[]; relics: Relic[]; floor: number; strange: string | null };

/** Whether you could still use it. */
export function fits(prize: ChestPrize, you: You) {
  if (prize.kind === 'relic') return !you.relics.includes(prize.relic);
  if (prize.kind === 'rank') return you.spells.some((k) => k.key === prize.spell && k.rank < MAX_RANK);
  return you.hearts < you.maxHearts || !you.shield;
}

// Never one that costs you nothing next to what you hold, or next to the prize.
function bites(curse: Curse, prize: ChestPrize, you: You) {
  const has = (key: Relic) => you.relics.includes(key) || (prize.kind === 'relic' && prize.relic === key);
  if (curse === 'eyes') return you.strange !== 'dark' && you.strange !== 'lantern';
  if (curse === 'steps') return !has('shoes');
  if (curse === 'purse') return prize.kind !== 'relic' && you.floor < NO_PURSE_FROM;
  return !has('glass');
}

/** One prize you can use and one curse, the same for the same `dice`. */
export function dealChest(you: You, dice: () => number): ChestDeal {
  // Everything is rolled before looking at you, so the rest stays the same whatever you hold.
  const relicFirst = dice() < RELIC_ODDS;
  const others: ChestPrize['kind'][] = dice() < 0.5 ? ['rank', 'heal'] : ['heal', 'rank'];
  const relics = shuffle(RELICS.map((r) => r.key), dice);
  const spells = shuffle(SPELLS.map((s) => s.key), dice);
  const curses = shuffle(CURSES.map((c) => c.key), dice);
  const all = (kind: ChestPrize['kind']): ChestPrize[] => (kind === 'relic' ? relics.map((relic) => ({ kind, relic })) : kind === 'rank' ? spells.map((spell) => ({ kind, spell })) : [{ kind }]);
  const kinds: ChestPrize['kind'][] = relicFirst ? ['relic', ...others] : [...others, 'relic'];
  const prize = kinds.flatMap(all).find((p) => fits(p, you)) ?? { kind: 'heal' };
  const curse = isCurse(askedChest) ? askedChest : (curses.find((c) => bites(c, prize, you)) ?? 'eyes');
  return { prize, curse };
}
