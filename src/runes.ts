// The Runesmith and his runes: which floors he's on, what he asks, and what each rune does to the spell it's carved on.
// No Phaser here, so fights can be simulated in Node. His menu is in src/smith.ts, and the runes work in MazeScene and src/battle.ts.
import { Known, MAX_RANK, paired, Spell } from './spells';
import { askedSmith } from './store';

export type RuneKey = 'echo' | 'haste' | 'shelter' | 'greed';
export type Runes = Partial<Record<Spell, RuneKey>>; // one to a spell, so a fused spell can have come with two
export type Casts = Partial<Record<Spell, number>>; // casts since Echo last gave one for free

export const ECHO_EVERY = 4;
export const SHELTER_MS = 2000;
export const SHELTER_CUT = 0.15; // of a boss's attack, on the turn you cast it
export const GREED_TIMES = 2;
export const GREED_BOSS = 5;

type RuneInfo = { key: RuneKey; name: string; icon: string; color: number; text: string; maze: string; battle: string };

export const RUNES: RuneInfo[] = [
  { key: 'echo', name: 'Echo', icon: 'rune-echo', color: 0x7bdff2, text: '#7bdff2', maze: `Every ${ECHO_EVERY}th cast is free`, battle: `Every ${ECHO_EVERY}th cast needs no time to recover` },
  { key: 'haste', name: 'Haste', icon: 'rune-haste', color: 0xffd166, text: '#ffd166', maze: 'The first cast on each floor is free', battle: 'Ready one turn sooner' },
  { key: 'shelter', name: 'Shelter', icon: 'rune-shelter', color: 0x4fd69c, text: '#7ff0bf', maze: `After you cast it, no hit can hurt you for ${SHELTER_MS / 1000}s`, battle: `You take ${SHELTER_CUT * 100}% less damage on the turn you cast it` },
  { key: 'greed', name: 'Greed', icon: 'rune-greed', color: 0xff8a5c, text: '#ffa27a', maze: 'Its kills pay double gold', battle: `+${GREED_BOSS} gold if it lands the final blow` },
];

export const runeInfo = (key: RuneKey) => RUNES.find((r) => r.key === key)!;
const isRune = (key: unknown): key is RuneKey => RUNES.some((r) => r.key === key);

/** Whether a spell can kill in the maze, by itself or with the pairs you hold. Greed only goes on one that does. */
export function kills(held: Known[], key: Spell) {
  if (held.some((k) => k.key === key && k.with)) return !paired(held, 'siphon') || key !== 'drain'; // every fused spell but Siphon
  if (key === 'banish' || key === 'lightning' || key === 'ember') return true;
  if (key === 'thorns') return (held.find((k) => k.key === key)?.rank ?? 1) >= MAX_RANK;
  return (key === 'blast' && paired(held, 'shatter')) || (key === 'ward' && paired(held, 'bristle')) || (key === 'recall' && paired(held, 'aftershock'));
}

/** The spells you hold that this rune can go on. */
export const runeTargets = (rune: RuneKey, held: Known[], runes: Runes): Spell[] => held.filter((k) => runes[k.key] !== rune && !(k.with && runes[k.with] === rune) && (rune !== 'greed' || kills(held, k.key))).map((k) => k.key);

/** Whether the next cast of this spell in the maze costs no charge. `cast`: it has been cast on this floor. */
export const freeCast = (runes: Runes, casts: Casts, cast: boolean, key: Spell) => (runes[key] === 'haste' && !cast) || (runes[key] === 'echo' && (casts[key] ?? 0) >= ECHO_EVERY - 1);

/** The count after one more cast. Only Echo keeps one. */
export const countCast = (runes: Runes, casts: Casts, key: Spell): Casts => (runes[key] === 'echo' ? { ...casts, [key]: ((casts[key] ?? 0) + 1) % ECHO_EVERY } : casts);

/** Carves it, over any rune already there. */
export function carve(c: { runes: Runes; casts: Casts }, rune: RuneKey, on: Spell) {
  c.runes = { ...c.runes, [on]: rune };
  c.casts = { ...c.casts, [on]: 0 };
}

/** Takes the rune off a spell you no longer hold. */
export function loseRune(c: { runes: Runes; casts: Casts }, spell: Spell) {
  const { [spell]: _r, ...runes } = c.runes;
  const { [spell]: _c, ...casts } = c.casts;
  Object.assign(c, { runes, casts });
}

/** Drops anything in a save that isn't a rune on a spell you hold. */
export function cleanRunes(raw: unknown, held: Known[]): Runes {
  const runes: Runes = {};
  for (const key of held.flatMap((k) => (k.with ? [k.key, k.with] : [k.key]))) {
    const rune = (raw as Runes | null | undefined)?.[key];
    if (isRune(rune)) runes[key] = rune;
  }
  return runes;
}

// ---- Where he is ----

/** The floor he's on in this stretch of the dungeon (0: none), and his runes in the order he deals them. Saved, so a reload can't change them. */
export type SmithSpot = { floor: number; deal: RuneKey[] };

// He's on one floor of each stretch.
const STRETCHES: { from: number; to: number; price?: number }[] = [
  { from: 10, to: 14 },
  { from: 15, to: 19 },
  { from: 20, to: 23 },
  // `deep` runs only, with prices of their own.
  { from: 25, to: 27, price: 30 },
  { from: 28, to: 30, price: 35 },
  { from: 31, to: 33, price: 40 },
];
const ASKED_FROM = STRETCHES[0].from; // for &runesmith on the practice link
const stretch = (floor: number) => STRETCHES.findIndex((s) => floor >= s.from && floor <= s.to);

const PRICES = [15, 25, 40]; // your first rune of the run, the second, and any after that
/** `bought`: how many he has sold you this run. */
export const smithPrice = (floor: number, bought: number) => STRETCHES[stretch(floor)]?.price ?? PRICES[Math.min(bought, PRICES.length - 1)];

function shuffled<T>(from: T[]) {
  const a = [...from];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const noSmith = (): SmithSpot => ({ floor: 0, deal: [] });

/** Picks his floor among those left in this stretch, but never the Outcast's. */
function placeSmith(level: number, outcast: number): SmithSpot {
  const deal = shuffled(RUNES.map((r) => r.key));
  if (askedSmith && level >= ASKED_FROM) return { floor: level, deal };
  const s = STRETCHES[stretch(level)];
  if (!s) return noSmith();
  const floors = Array.from({ length: s.to - level + 1 }, (_, i) => level + i).filter((f) => f !== outcast);
  return floors.length ? { floor: floors[Math.floor(Math.random() * floors.length)], deal } : noSmith();
}

/** The spot from the save if it's for this stretch, or else a new one. */
export function smithFor(level: number, was: SmithSpot | undefined, outcast: number): SmithSpot {
  const here = stretch(level);
  const kept = was && Array.isArray(was.deal) && (askedSmith ? was.floor === level : here >= 0 && stretch(was.floor) === here);
  return kept ? { floor: was.floor, deal: was.deal.filter(isRune) } : placeSmith(level, outcast);
}

const OFFERS = 3;
/** The runes he shows you: the first of his deal that you could use. */
export const smithOffers = (spot: SmithSpot, held: Known[], runes: Runes) => spot.deal.filter((r) => runeTargets(r, held, runes).length > 0).slice(0, OFFERS);
