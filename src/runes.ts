// The Runesmith and his runes: which floors he's on, what he asks, and what each rune does to the spell it's carved on.
// No Phaser here, so fights can be simulated in Node. His menu is in src/smith.ts, and the runes work in MazeScene and src/battle.ts.
import { Known, MAX_RANK, paired, Spell } from './spells';
import { askedSmith } from './store';

export type RuneKey = 'echo' | 'haste' | 'shelter' | 'greed';
/** A rune as it's carved on a spell: `echo+` is a deep one, from carving the same rune there twice. */
export type Carved = RuneKey | `${RuneKey}+`;
export type Runes = Partial<Record<Spell, Carved>>; // one to a spell, so a fused spell can have come with two
export type Casts = Partial<Record<Spell, number>>; // casts since Echo last gave one for free

type Numbers = { echo: number; haste: number; shelterMs: number; shelterCut: number; greed: number; greedBoss: number };
const PLAIN: Numbers = {
  echo: 4, // every so many casts is free
  haste: 1, // casts free on each floor
  shelterMs: 2000,
  shelterCut: 0.15, // of a boss's attack, on the turn you cast it
  greed: 2, // times the gold
  greedBoss: 5,
};
const DEEP: Numbers = { echo: 3, haste: 2, shelterMs: 3000, shelterCut: 0.25, greed: 3, greedBoss: 10 };

export const isDeep = (c: Carved | undefined) => !!c?.endsWith('+');
/** Which rune it is, deep or not. */
export const runeKind = (c: Carved | undefined) => c?.replace('+', '') as RuneKey | undefined;
const deepen = (key: RuneKey): Carved => `${key}+`;

/** The numbers of this spell's rune if it's of that kind, or undefined. Use it rather than comparing `runes[spell]`, which misses the deep ones. */
export const runeOn = (runes: Runes, spell: Spell, kind: RuneKey): Numbers | undefined => (runeKind(runes[spell]) !== kind ? undefined : isDeep(runes[spell]) ? DEEP : PLAIN);

/** How many you have, for the strength of a build. A deep one is two. */
export const runeCount = (runes: Runes) => Object.values(runes).reduce((n, c) => n + (isDeep(c) ? 2 : 1), 0);

export type RuneInfo = { key: RuneKey; name: string; icon: string; color: number; text: string; maze: string; battle: string };

const nth = (n: number) => `${n}${n === 3 ? 'rd' : 'th'}`;
const TIMES = ['', '', 'double', 'triple'];

// What each does, with plain or deep numbers. A deep Haste does something more in a fight.
const listed = (n: Numbers): RuneInfo[] => [
  { key: 'echo', name: 'Echo', icon: 'rune-echo', color: 0x7bdff2, text: '#7bdff2', maze: `Every ${nth(n.echo)} cast is free`, battle: `Every ${nth(n.echo)} cast needs no time to recover` },
  { key: 'haste', name: 'Haste', icon: 'rune-haste', color: 0xffd166, text: '#ffd166', maze: `The first ${n.haste > 1 ? 'two casts on each floor are' : 'cast on each floor is'} free`, battle: `Ready one turn sooner${n === DEEP ? ', and the first cast needs no time to recover' : ''}` },
  { key: 'shelter', name: 'Shelter', icon: 'rune-shelter', color: 0x4fd69c, text: '#7ff0bf', maze: `After you cast it, no hit can hurt you for ${n.shelterMs / 1000}s`, battle: `You take ${Math.round(n.shelterCut * 100)}% less damage on the turn you cast it` },
  { key: 'greed', name: 'Greed', icon: 'rune-greed', color: 0xff8a5c, text: '#ffa27a', maze: `Its kills pay ${TIMES[n.greed]} gold`, battle: `+${n.greedBoss} gold if it lands the final blow` },
];

export const RUNES = listed(PLAIN);
export const DEEP_RUNES = listed(DEEP).map((r): RuneInfo => ({ ...r, name: `Deep ${r.name}`, icon: `${r.icon}-deep` }));

export const runeInfo = (c: Carved) => (isDeep(c) ? DEEP_RUNES : RUNES).find((r) => r.key === runeKind(c))!;
const isRune = (key: unknown): key is RuneKey => RUNES.some((r) => r.key === key);
const isCarved = (c: unknown): c is Carved => typeof c === 'string' && isRune(c.replace(/\+$/, ''));

// Fused spells that kill nothing by themselves, though a pair or trio with either half may.
const PEACEFUL: Record<string, Spell> = { drain: 'hex', ward: 'recall', flare: 'hex', quake: 'freeze' };

/** Whether a spell can kill in the maze, by itself or with the pairs you hold. Greed only goes on one that does. */
export function kills(held: Known[], key: Spell): boolean {
  const joined = held.find((k) => k.key === key)?.with;
  if (joined) return PEACEFUL[key] !== joined || killsAlone(held, key) || killsAlone(held, joined);
  return killsAlone(held, key);
}

function killsAlone(held: Known[], key: Spell) {
  if (key === 'banish' || key === 'lightning' || key === 'ember' || key === 'gust' || key === 'tame') return true;
  if (key === 'thorns') return (held.find((k) => k.key === key)?.rank ?? 1) >= MAX_RANK;
  if (key === 'blink') return paired(held, 'shadowstep');
  return (key === 'blast' && paired(held, 'shatter')) || (key === 'ward' && paired(held, 'bristle')) || (key === 'recall' && paired(held, 'aftershock'));
}

/** Which half of a held spell has this rune, deep or not. */
const halfWith = (rune: RuneKey, k: Known, runes: Runes) => [k.key, k.with].find((s) => s && runeKind(runes[s]) === rune);

/** Whether carving this rune on that spell makes the one it has deep. */
export function deepens(rune: RuneKey, k: Known, runes: Runes) {
  const half = halfWith(rune, k, runes);
  return !!half && !isDeep(runes[half]);
}

/** The spells you hold that this rune can go on, or go deep on. */
export const runeTargets = (rune: RuneKey, held: Known[], runes: Runes): Spell[] => held.filter((k) => (!halfWith(rune, k, runes) || deepens(rune, k, runes)) && (rune !== 'greed' || kills(held, k.key))).map((k) => k.key);

/** Whether the next cast of this spell in the maze costs no charge. `cast`: how often it has been cast on this floor. */
export const freeCast = (runes: Runes, casts: Casts, cast: number, key: Spell) => cast < (runeOn(runes, key, 'haste')?.haste ?? 0) || echoNext(runes, casts, key);

/** Whether Echo is about to give one for free. */
export const echoNext = (runes: Runes, casts: Casts, key: Spell) => (casts[key] ?? 0) >= (runeOn(runes, key, 'echo')?.echo ?? Infinity) - 1;

/** The count after one more cast. Only Echo keeps one. */
export const countCast = (runes: Runes, casts: Casts, key: Spell): Casts => (runeOn(runes, key, 'echo') ? { ...casts, [key]: echoNext(runes, casts, key) ? 0 : (casts[key] ?? 0) + 1 } : casts);

/** Carves it over any rune already there, or makes it deep if it's the same one. */
export function carve(c: { spells: Known[]; runes: Runes; casts: Casts }, rune: RuneKey, on: Spell) {
  const k = c.spells.find((s) => s.key === on);
  const half = k && halfWith(rune, k, c.runes);
  if (half) c.runes = { ...c.runes, [half]: deepen(rune) };
  else {
    c.runes = { ...c.runes, [on]: rune };
    c.casts = { ...c.casts, [on]: 0 };
  }
}

/** What two spells' runes become as they're fused: one of a kind twice makes it deep. Undefined: they're different, and both stay. */
export const mergeRunes = (a: Carved | undefined, b: Carved | undefined): Carved | undefined => (a && b ? (runeKind(a) === runeKind(b) ? deepen(runeKind(a)!) : undefined) : (a ?? b));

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
    if (isCarved(rune)) runes[key] = rune;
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
/** The runes he shows you: those that can make one of yours deep, then the first of his deal that you could use. */
export function smithOffers(spot: SmithSpot, held: Known[], runes: Runes) {
  const deeper = (r: RuneKey) => Number(held.some((k) => deepens(r, k, runes)));
  return spot.deal.filter((r) => runeTargets(r, held, runes).length > 0).sort((a, b) => deeper(b) - deeper(a)).slice(0, OFFERS);
}
