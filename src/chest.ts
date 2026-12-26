// Cursed chests: which floors have one, what's inside, and what each curse does. No Phaser here. How a chest stands in the maze,
// and where most curses bite, is in MazeScene; the screen where you choose is src/chestMenu.ts.
import { DEEP_FIRST, DEEP_LAST } from './battle';
import { Relic, RELICS } from './relics';
import { shuffle } from './seed';
import { Known, MAX_RANK, Spell, SPELLS } from './spells';
import { askedChest } from './store';

export type Curse = 'eyes' | 'steps' | 'purse' | 'wound';
/** The one you're under. `left`: floors still to clear. At 0 it's over, and the next floor says so. `kills`: towards an Open wound's next charge. */
export type Cursed = { key: Curse; left: number; kills?: number };
export type ChestPrize = { kind: 'relic'; relic: Relic } | { kind: 'ranks'; spell: Spell };
/** You take one of the prizes (Latch takes both), and the curse with it. */
export type ChestDeal = { prizes: ChestPrize[]; curse: Curse };
/** The floor in this stretch with a chest (0: none). `shown`: what it offered when you opened it, saved so that nothing changes it. */
export type ChestSpot = { floor: number; taken: boolean; shown?: ChestDeal };

export const CURSE_FLOORS = 3; // cleared floors that lift it, with the one you're on
export const DIM = 1; // steps less that you see
export const LOUD = 2; // cells farther that monsters notice you from
export const PURSE = 2; // times the usual price
export const CHEST_FROM = 3;
export const RANKS = 2; // that a spell goes up
const PRIZES = 2; // on offer
// What's good about each curse.
export const LOUD_GOLD = 2; // times the gold from a kill
export const DIM_XP = 2; // times the XP from a kill
export const WOUND_KILLS = 4; // for a spell charge
export const PURSE_TORCH = 2; // times as long that torches last
const NO_PURSE_FROM = 29; // too few people left to buy from until the curse is gone

type CurseInfo = { key: Curse; name: string; icon: string; color: number; text: string; bad: string; good: string };
export const CURSES: CurseInfo[] = [
  { key: 'eyes', name: 'Dim eyes', icon: 'curse-eyes', color: 0x8f6fd0, text: '#c4a8ff', bad: `You see ${DIM} step less`, good: 'Kills give double XP' },
  { key: 'steps', name: 'Loud steps', icon: 'curse-steps', color: 0xd99a2b, text: '#ffc65c', bad: `Monsters notice you from ${LOUD} cells farther`, good: 'Kills pay double gold' },
  { key: 'purse', name: 'Marked purse', icon: 'curse-purse', color: 0x6abf4b, text: '#a5f58c', bad: 'Everything you buy costs double', good: 'Each floor starts with a lit torch, and torches last twice as long' },
  { key: 'wound', name: 'Open wound', icon: 'curse-wound', color: 0xe8384f, text: '#ff8a9a', bad: 'Clearing a floor gives no hearts back', good: `Every ${WOUND_KILLS}th kill charges a spell` },
];
export const curseInfo = (key: Curse) => CURSES.find((c) => c.key === key)!;
const isCurse = (key: unknown): key is Curse => CURSES.some((c) => c.key === key);

export const floorsLeft = (n: number) => `${n} floor${n === 1 ? '' : 's'} left`;

// ---- Which floors ----

// One chest in each stretch. The last floor of all still leaves three to clear.
const STRETCHES: [number, number][] = [[CHEST_FROM, 8], [9, 15], [16, 22], [DEEP_FIRST, DEEP_LAST - CURSE_FLOORS + 1]];
const stretchOf = (floor: number) => STRETCHES.findIndex(([, to]) => floor <= to);

/** `avoid`: a floor with somebody else on it. The chest from the save if it's still for this stretch, or else a new one, never so near the last that you could still be cursed. */
export function chestFor(level: number, was?: ChestSpot, avoid = 0): ChestSpot {
  const s = stretchOf(level);
  if (askedChest !== null && level >= CHEST_FROM) return was?.floor === level ? { ...was } : { floor: level, taken: false };
  if (was && was.floor > 0 && (was.floor > level || stretchOf(was.floor) === s)) return { ...was };
  // Past a stretch's end and before the next one, there's none.
  if (s < 0 || (s === 3 && level < DEEP_FIRST)) return { floor: 0, taken: false };
  const [from, to] = STRETCHES[s];
  const first = Math.min(to, Math.max(level, from, (was?.floor ?? 0) + CURSE_FLOORS));
  const all = Array.from({ length: to - first + 1 }, (_, i) => first + i);
  const free = all.filter((f) => f !== avoid);
  const pick = free.length ? free : all;
  return { floor: pick[Math.floor(Math.random() * pick.length)], taken: false };
}

// One from when chests held a single prize is dealt again.
const cleanDeal = (raw?: ChestDeal) => (raw && isCurse(raw.curse) && Array.isArray(raw.prizes) && raw.prizes.length ? { shown: raw } : {});
/** What a save says of it. */
export const cleanChest = (raw: Partial<ChestSpot> | undefined): ChestSpot | undefined => (raw && Number.isInteger(raw.floor) ? { floor: raw.floor!, taken: !!raw.taken, ...cleanDeal(raw.shown) } : undefined);
export const cleanCurse = (raw: Partial<Cursed> | null | undefined): Cursed | null => (raw && isCurse(raw.key) && Number.isInteger(raw.left) && raw.left! >= 0 ? { key: raw.key, left: Math.min(CURSE_FLOORS, raw.left!), kills: raw.kills ?? 0 } : null);

// ---- The curse you're under ----

export const isCursed = (c: { curse?: Cursed | null }, key: Curse) => c.curse?.key === key && c.curse.left > 0;
/** Call once a floor is cleared, after its hearts. */
export const curseAfter = (curse?: Cursed | null): Cursed | null => (curse && curse.left > 0 ? { ...curse, left: curse.left - 1 } : null);

// ---- What's inside ----

type You = { spells: Known[]; relics: Relic[]; floor: number; strange: string | null };

/** Whether you could still use it. */
export function fits(prize: ChestPrize, you: Pick<You, 'spells' | 'relics'>) {
  if (prize.kind === 'relic') return !you.relics.includes(prize.relic);
  return you.spells.some((k) => k.key === prize.spell && k.rank + RANKS <= MAX_RANK);
}

/** Everything in it that you can use, for whoever takes it all: two prizes that would lift one spell past the highest rank count as one. */
export function haul(deal: ChestDeal, you: Pick<You, 'spells' | 'relics'>) {
  const now = { spells: you.spells.map((k) => ({ ...k })), relics: [...you.relics] };
  return deal.prizes.filter((prize) => {
    if (!fits(prize, now)) return false;
    if (prize.kind === 'relic') now.relics.push(prize.relic);
    else now.spells.find((k) => k.key === prize.spell)!.rank += RANKS;
    return true;
  });
}

// Never one that costs you nothing next to what you hold, or next to a prize.
function bites(curse: Curse, prizes: ChestPrize[], you: You) {
  const has = (key: Relic) => you.relics.includes(key) || prizes.some((p) => p.kind === 'relic' && p.relic === key);
  if (curse === 'eyes') return you.strange !== 'dark' && you.strange !== 'lantern';
  if (curse === 'steps') return !has('shoes');
  if (curse === 'purse') return you.floor < NO_PURSE_FROM;
  return !has('glass');
}

/** The relic a goblin stole, and the curse on it, or null if you have them all. The same for the same `dice`. */
export function dealStolen(you: You, dice: () => number): { relic: Relic; curse: Curse } | null {
  const relics = shuffle(RELICS.map((r) => r.key), dice);
  const curses = shuffle(CURSES.map((c) => c.key), dice);
  const relic = relics.find((key) => !you.relics.includes(key));
  return relic ? { relic, curse: curses.find((c) => bites(c, [{ kind: 'relic', relic }], you)) ?? 'eyes' } : null;
}

/** A relic and two ranks for a spell, or two of one kind if you can't use the other, and one curse. The same for the same `dice`. */
export function dealChest(you: You, dice: () => number): ChestDeal {
  // Everything is rolled before looking at you, so the rest stays the same whatever you hold.
  const relics = shuffle(RELICS.map((r) => r.key), dice).map((relic): ChestPrize => ({ kind: 'relic', relic })).filter((p) => fits(p, you));
  const spells = shuffle(SPELLS.map((s) => s.key), dice).map((spell): ChestPrize => ({ kind: 'ranks', spell })).filter((p) => fits(p, you));
  const curses = shuffle(CURSES.map((c) => c.key), dice);
  const prizes = [...relics.slice(0, 1), ...spells.slice(0, 1), ...relics.slice(1), ...spells.slice(1)].slice(0, PRIZES);
  const curse = isCurse(askedChest) ? askedChest : (curses.find((c) => bites(c, prizes, you)) ?? 'eyes');
  return { prizes, curse };
}
