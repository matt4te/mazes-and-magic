// Fusion: what the Twins do, and before them the Tinker. Two spells of a pair become one stronger spell on one button, which frees a slot.
// The Twins want both at the highest rank. The Tinker takes them from TINKER_RANK, but what she makes holds fewer charges until it's there.
// This says what each fusion is, who can have it, and which floors the Twins are on. No Phaser here. What the spells do is in MazeScene
// (look for `fused(`) and takeTurn() in src/battle.ts; the Twins' talk is TwinsScene, and their game src/orbit.ts. The Tinker's are TinkerScene and src/seam.ts.
import { holdsUpTo } from './boons';
import type { Hero } from './heroes';
import type { Carry } from './run';
import { mergeRunes } from './runes';
import { Known, MAX_RANK, PairKey, pairInfo, rankText, Spell, spellInfo } from './spells';
import { askedFuse, askedTinker } from './store';

// `maze` can hold {ranks 1 and 2|3 and 4|5}: read it with fusedMaze(). `up`: what ranks 3 and 5 add in the maze ('': nothing).
// `key` is the spell the button goes on being (its charges, runes and cooldown), `with` the one that goes into it.
// In a boss fight `with` acts first, so the pair's own bonus always counts.
type Fusion = { pair: PairKey; key: Spell; with: Spell; color: number; dark: number; cast: 'swipe' | 'tap' | 'twice'; maze: string; battle: string; up: [string, string] };

export const FUSIONS: Fusion[] = [
  { pair: 'shatter', key: 'blast', with: 'freeze', color: 0x9fd8ff, dark: 0x24486b, cast: 'swipe', maze: 'Swipe: ices everything in sight and smashes {a wall|2 walls|3 walls}. Iced monsters in the way burst into shards that kill whatever is within 2 steps', battle: 'Stops its move and hits hard', up: ['Smashes 2 walls, and ice lasts 6s', 'Smashes 3 walls, and ice lasts 8s'] },
  { pair: 'firestorm', key: 'lightning', with: 'ember', color: 0xffa62b, dark: 0x6b3208, cast: 'swipe', maze: 'Swipe: lightning runs down the corridor, then jumps to 5 more monsters{ within 4 cells||}. Everywhere it passes catches fire', battle: 'Sets it on fire, then hits twice, and each hit burns', up: ['Jumps up to 8 cells, and fire burns for 9 swipes', ''] },
  { pair: 'bristle', key: 'ward', with: 'thorns', color: 0x7fdc6a, dark: 0x235224, cast: 'tap', maze: 'Blocks one hit within {10|15|20} swipes. Killing brambles grow around you and behind your next 2 glides, and burst out when something hits you', battle: 'Absorbs a blow and hits it back, with thorns for 3 turns', up: ['The ward lasts 15 swipes', 'The ward lasts 20 swipes'] },
  { pair: 'vanish', key: 'blink', with: 'decoy', color: 0xf0a8ff, dark: 0x5a2470, cast: 'swipe', maze: 'Swipe: jumps {3|4|5} cells through walls and leaves a decoy, which blows up everything near it when a monster grabs it', battle: 'Dodges the next attack and sets up a full decoy', up: ['Jumps 4 cells, and the decoy lasts 9s', 'Jumps 5 cells, and the decoy lasts 14s'] },
  { pair: 'aftershock', key: 'blast', with: 'recall', color: 0xff8f6b, dark: 0x642416, cast: 'twice', maze: 'Tap: leaves a mark, good for {1 jump|2 jumps|3 jumps}. Tap again: you jump back, and both ends explode, walls and all', battle: 'Heals back the last hit and strikes for as much, then blasts', up: ['Each mark lasts for 2 jumps', 'Each mark lasts for 3 jumps'] },
  { pair: 'trueSight', key: 'banish', with: 'reveal', color: 0xd9a0ff, dark: 0x4c1f63, cast: 'twice', maze: 'Tap: shows every monster{| and trader|, orb and trader}, and the exit. Tap again and swipe: destroys every monster in that line for good, through walls', battle: 'Finds the weak spot and strikes at once', up: ['Also shows the trader', 'Also shows every orb'] },
  { pair: 'siphon', key: 'drain', with: 'hex', color: 0xff6f98, dark: 0x5e1230, cast: 'tap', maze: 'Hexes everything in sight for the rest of the floor and gives you a heart for each. Extra ones become a shield. Each monster pays once', battle: 'Hexes it, then drains it for more', up: ['', ''] },
  { pair: 'backdraft', key: 'gust', with: 'ember', color: 0xffc38a, dark: 0x6b3f1c, cast: 'swipe', maze: 'Swipe: a wall of fire rolls down the corridor and round its bends, both ways where it splits. It kills what it meets, and everything burns behind it', battle: 'Sets it on fire, fans the flames and holds back its move', up: ['Fire burns for 9 swipes', ''] },
  { pair: 'bloodBond', key: 'tame', with: 'drain', color: 0xe8604c, dark: 0x5e1a16, cast: 'swipe', maze: 'Swipe: your spirit pet splits up and takes over up to 3 enemies in line. Each makes one kill, which gives you a heart, or a shield if you\'re full', battle: 'Drains it, and sends in a pack whose bites heal you', up: ['', ''] },
  { pair: 'familiar', key: 'swap', with: 'tame', color: 0xc79bff, dark: 0x43286b, cast: 'swipe', maze: 'Swipe: you trade places with an enemy and your spirit pet takes it over. It makes {1 kill|2 kills|3 kills}, or takes one hit for you. Meanwhile, the next you trade with is only dazed', battle: 'Sends in your pet and turns part of its next blow', up: ['It makes 2 kills', 'It makes 3 kills, and the rest of the line is dazed'] },
  { pair: 'ensnare', key: 'swap', with: 'thorns', color: 0xa6d95a, dark: 0x3b4f1a, cast: 'swipe', maze: 'Swipe: you trade places with an enemy, and killing brambles burst out 2 steps around the spot you left', battle: 'Thorns for 3 turns, and turns part of its next blow, 50% harder', up: ['Dazes it for 12s', 'Dazes every other enemy in line too'] },
  { pair: 'landslide', key: 'quake', with: 'gust', color: 0xd9c98f, dark: 0x524a2a, cast: 'tap', maze: 'Tap: throws every enemy within {3|3|5} steps away from you, even behind walls. Whatever they hit kills them, ogres too. Gargoyles and the rat king are only stunned', battle: 'Holds back its move, and hits harder for each spell that\'s recovering', up: ['', 'Reaches 5 steps'] },
  { pair: 'daybreak', key: 'flare', with: 'reveal', color: 0xffe27a, dark: 0x6b5418, cast: 'tap', maze: 'Tap: light pours round every bend within 12 steps and stays. It dazzles enemies, and turns skeletons, ghosts and necromancers to dust for good. Marks the exit{| and the trader|, the trader and every orb}', battle: 'Finds the weak spot, then hits as if the boss were at full health', up: ['Dazzles for 5s, and also marks the trader', 'Also marks every orb'] },
  { pair: 'lightningRod', key: 'lightning', with: 'decoy', color: 0xffd84d, dark: 0x5c4612, cast: 'tap', maze: 'Tap: leaves a decoy that monsters go for. Lightning strikes whatever comes within 2 steps of it, up to 5 times', battle: 'Sets up a decoy, then hits three times', up: ['The decoy lasts 9s', 'The decoy lasts 14s'] },
  { pair: 'homeward', key: 'ward', with: 'recall', color: 0x5ff0c0, dark: 0x17564a, cast: 'twice', maze: 'Tap: leaves a mark, good for 2 jumps, and puts up a ward for {10|15|20} swipes. The hit it blocks sends you back to your mark, behind a new ward. Tap again to jump back yourself', battle: 'Heals back the last hit and absorbs the next', up: ['The ward lasts 15 swipes', 'The ward lasts 20 swipes'] },
  { pair: 'witchlight', key: 'flare', with: 'hex', color: 0xcdb8ff, dark: 0x40346b, cast: 'tap', maze: 'Tap: pale light pours round every bend within 6 steps, and creeps a step further with each swipe, up to 14. Enemies in it are hexed', battle: 'Hexes it for 4 turns, and hits harder the healthier it is', up: ['Dazzles them for 5s first', ''] },
  { pair: 'shadowstep', key: 'blink', with: 'banish', color: 0xe070d8, dark: 0x561f55, cast: 'swipe', maze: 'Swipe: jumps {3|4|5} cells through walls, or up to 8 to reach an enemy. Destroys every enemy you cross or pass right beside, for good', battle: 'Dodges the next attack, then Banish strikes, 50% harder if you dodged', up: ['Jumps 4 cells', 'Jumps 5 cells'] },
  { pair: 'permafrost', key: 'quake', with: 'freeze', color: 0xa8d8f0, dark: 0x2a4d66, cast: 'tap', maze: 'Tap: ices every enemy in sight, and all within {3|3|5} steps, even behind walls. The ice spreads to whatever comes next to them', battle: 'Stops its move, and hits harder for each spell that\'s recovering', up: ['Ice lasts 6s', 'Reaches 5 steps, and ice lasts 8s'] },
];

export const isFusion = (key: unknown) => FUSIONS.some((f) => f.pair === key);
export const fusionInfo = (pair: PairKey) => FUSIONS.find((f) => f.pair === pair)!;
/** The fusion this spell is, if it's one. */
export const fusionOf = (k: Known | undefined) => (k?.with ? FUSIONS.find((f) => f.key === k.key && f.with === k.with) : undefined);

/** What a fused spell does in the maze at this rank. */
export const fusedMaze = (f: Fusion, rank: number) => f.maze.replace(/\{([^}]*)\}/g, (_, all: string) => all.split('|')[rank >= MAX_RANK ? 2 : rank >= 3 ? 1 : 0]);

/** What reaching this rank adds to a spell you hold, fused or not. */
export function gainText(k: Known, rank: number, hero: Hero) {
  const f = fusionOf(k);
  if (!f) return rankText(k.key, rank, hero);
  if (rank >= MAX_RANK) return [f.up[1], rankText(k.key, 4, hero)].filter(Boolean).join('. '); // it holds what any spell does from here on
  return (rank === 3 && f.up[0]) || 'Stronger in boss fights';
}

/** How to show a spell you hold: its own name and colours, or the fusion's. */
export function lookOf(k: Known) {
  const f = fusionOf(k);
  if (!f) {
    const { name, color, dark, text } = spellInfo(k.key);
    return { name, color, dark, text, icon: `icon-${k.key}` };
  }
  const { name } = pairInfo(f.pair);
  return { name, color: f.color, dark: f.dark, text: `#${f.color.toString(16).padStart(6, '0')}`, icon: `icon-${f.pair}` };
}

const whole = (held: Known[], s: Spell) => held.find((k) => k.key === s && !k.with);
/** The fusions the Twins could do for you now. */
export const fusable = (held: Known[]) => FUSIONS.filter((f) => [f.key, f.with].every((s) => whole(held, s)?.rank === MAX_RANK));

/** Both spells of a pair have to be at this rank for the Tinker. */
export const TINKER_RANK = 2;
/** The fusions she could do for you now. */
export const weldable = (held: Known[]) => FUSIONS.filter((f) => [f.key, f.with].every((s) => (whole(held, s)?.rank ?? 0) >= TINKER_RANK));
/** The rank of what she makes: the lower of the two. */
export const weldRank = (held: Known[], f: Fusion) => Math.min(...[f.key, f.with].map((s) => whole(held, s)?.rank ?? 1));

/** The pair you're nearest to fusing at this rank, and how many ranks it still needs. Null if you hold none. */
export function nearestFusion(held: Known[], rank = MAX_RANK) {
  const all = FUSIONS.flatMap((f) => {
    const two = [f.key, f.with].map((s) => whole(held, s));
    return two.every((k) => k) ? [{ fusion: f, needs: two.reduce((sum, k) => sum + Math.max(0, rank - k!.rank), 0) }] : [];
  });
  return all.sort((a, b) => a.needs - b.needs)[0] ?? null;
}

// ---- Their gift, once a visit, when you've nothing to fuse ----

/** `replace`: the spell a new one takes the place of, at the same rank. Without it, `spell` gains a rank. */
export type Gift = { spell: Spell; replace?: Spell };

/** The spells they'd raise a rank: those of the pairs you could fuse one day, nearest to it first. */
export function giftRanks(held: Known[]) {
  const pairs = FUSIONS.map((f) => [f.key, f.with].map((s) => whole(held, s))).filter((two): two is Known[] => two.every((k) => k));
  const sum = (two: Known[]) => two[0].rank + two[1].rank;
  const all = pairs.sort((a, b) => sum(b) - sum(a)).flatMap((two) => two.sort((a, b) => a.rank - b.rank));
  return [...new Set(all)].filter((k) => k.rank < MAX_RANK).map((k) => k.key);
}

/** Whether swapping `replace` for `spell` leaves you a pair they could fuse. */
export const giftFits = (held: Known[], spell: Spell, replace: Spell) => !!whole(held, replace) && !!nearestFusion(held.map((k) => (k.key === replace ? { key: spell, rank: k.rank } : k)));

/** Without such a pair: the new spells of `pool` that would make one. */
export const giftSpells = (held: Known[], pool: readonly Spell[]) => (nearestFusion(held) ? [] : pool.filter((s) => !held.some((k) => k.key === s || k.with === s) && held.some((k) => giftFits(held, s, k.key))));

type Magic = Pick<Carry, 'hero' | 'spells' | 'charges' | 'runes' | 'casts' | 'well' | 'slotPicks'>;

/** Makes two spells one, and opens the slot that frees. It keeps the fuller one's charges, and the runes and Deep well of both. */
export function fuse(c: Magic, pair: PairKey) {
  const f = fusionInfo(pair);
  if (fusable(c.spells).includes(f)) join(c, f, MAX_RANK);
}

/** The same, by the Tinker: it takes the lower rank, and can't keep more charges than it holds. */
export function weld(c: Magic, pair: PairKey) {
  const f = fusionInfo(pair);
  if (weldable(c.spells).includes(f)) join(c, f, weldRank(c.spells, f));
}

function join(c: Magic, f: Fusion, rank: number) {
  c.spells = c.spells.filter((k) => k.key !== f.with).map((k) => (k.key === f.key ? { ...k, rank, with: f.with } : k));
  if (c.well === f.with) c.well = f.key;
  c.charges = { ...c.charges, [f.key]: Math.min(holdsUpTo(c, f.key), Math.max(c.charges[f.key], c.charges[f.with])), [f.with]: 0 };
  // A lone rune moves over to the spell that stays, two of a kind become a deep one, and two different ones both work.
  const runes: Carry['runes'] = { ...c.runes };
  const joined = runes[f.with];
  delete runes[f.with];
  const rune = mergeRunes(runes[f.key], joined);
  if (rune) {
    c.runes = { ...runes, [f.key]: rune };
    c.casts = { ...c.casts, [f.key]: Math.max(c.casts[f.key] ?? 0, c.casts[f.with] ?? 0), [f.with]: 0 };
  }
  c.slotPicks++;
}

/** A spell from a save, with what's fused into it if that's real. */
export const cleanKnown = (k: Known): Known => ({ key: k.key, rank: Math.min(MAX_RANK, Math.max(1, k.rank)), ...(fusionOf(k) ? { with: k.with } : {}) });

// ---- Where they are ----

/** `visit`: how many of theirs are over. `floor`: where they are next (0: nowhere). `from`: the first floor the next visit can be on.
 * `turned`: you had a pair ready, met them and haven't fused it. Leave like that and the visit is over. `gifted`: they've given you this visit's gift. */
export type TwinsSpot = { visit: number; floor: number; from: number; turned?: boolean; gifted?: boolean };

const VISITS = [11, 16]; // the first floor of each
const LAST = 23; // later than this a new spell has no time to grow
const DEEP_VISITS = [26, 30]; // `deep` runs only
const DEEP_LAST_VISIT = 32;
const SPREAD = 3; // they turn up on one of this many floors, and stay until you're ready

/** The spot for this floor. If they were on an earlier one and you had nothing to fuse, or never met them, they come along to this one.
 * `avoid`: floors with somebody else on them. */
export function twinsFor(level: number, was: TwinsSpot | undefined, avoid: number[], deep = false): TwinsSpot {
  let { visit, floor, from, turned, gifted } = was ?? { visit: 0, floor: 0, from: 0 };
  if (askedFuse !== null && !deep) return level < VISITS[0] || from > level ? { visit, floor: 0, from } : { visit, floor: level, from, gifted: floor === level && gifted }; // a gift on every floor
  if (floor && floor < level && turned) {
    visit++;
    from = level;
    floor = 0;
    gifted = false;
  }
  const visits = deep ? DEEP_VISITS : VISITS;
  if (visit >= visits.length) return { visit, floor: 0, from };
  if (!floor) floor = Math.max(from, visits[visit]) + Math.floor(Math.random() * SPREAD);
  if (floor < level) floor = level;
  while (avoid.includes(floor)) floor++;
  if (floor > (deep ? DEEP_LAST_VISIT : LAST)) return { visit, floor: 0, from: floor, gifted };
  return { visit, floor, from, turned: floor === was?.floor && turned, gifted };
}

/** Whether they can still turn up after this floor. */
export const twinsGoOn = (level: number, deep = false) => level < (deep ? DEEP_LAST_VISIT : LAST);

/** After they've fused something for you. */
export const twinsDone = (level: number, { visit }: TwinsSpot): TwinsSpot => ({ visit: visit + 1, floor: 0, from: level + 1 });

/** The Tinker's floor (0: she's not coming, or not any more). */
export type TinkerSpot = { floor: number };

const TINKER_FROM = 5;
/** She goes no deeper. The Twins start below this, so the two never share a floor. */
export const TINKER_LAST = 9;

/** Her spot for this floor. She comes along until she has fused something for you. `avoid`: floors with somebody else on them. */
export function tinkerFor(level: number, was: TinkerSpot | undefined, avoid: number[], deep = false): TinkerSpot {
  if (deep || level > TINKER_LAST) return { floor: 0 };
  if (askedTinker !== null) return was && was.floor > level ? { ...was } : { floor: Math.max(TINKER_FROM, level) };
  if (was) {
    let floor = was.floor && Math.max(was.floor, level);
    while (floor && avoid.includes(floor)) floor++;
    return { floor: floor > TINKER_LAST ? 0 : floor };
  }
  const free = Array.from({ length: TINKER_LAST - TINKER_FROM + 1 }, (_, i) => TINKER_FROM + i).filter((f) => f >= level && !avoid.includes(f));
  return { floor: free.length ? free[Math.floor(Math.random() * free.length)] : 0 };
}

/** After a try that failed: she's gone from this floor, and waits on the next, if she goes that deep. */
export const tinkerNext = (level: number): TinkerSpot => ({ floor: level < TINKER_LAST ? level + 1 : 0 });
