// Every spell, what its ranks do in the maze, and the XP and level-up rules.
import type { BoonKey } from './boons';
import type { Hero } from './heroes';

export type Spell = 'blast' | 'reveal' | 'blink' | 'freeze' | 'ward' | 'banish' | 'lightning' | 'ember' | 'drain' | 'thorns' | 'hex' | 'decoy' | 'recall' | 'gust' | 'tame' | 'swap' | 'quake' | 'flare';
export type Charges = Record<Spell, number>;
export type Known = { key: Spell; rank: number; with?: Spell }; // a spell you hold. `with`: another is fused into it, so it counts as both (src/fusion.ts)
export type SpellCard = { kind: 'upgrade' | 'new' | 'add'; spell: Spell }; // 'new' replaces a spell, 'add' fills a new slot
export type Card = SpellCard | { kind: 'boon'; boon: BoonKey }; // boons: src/boons.ts

export const NO_CHARGES: Charges = { blast: 0, reveal: 0, blink: 0, freeze: 0, ward: 0, banish: 0, lightning: 0, ember: 0, drain: 0, thorns: 0, hex: 0, decoy: 0, recall: 0, gust: 0, tame: 0, swap: 0, quake: 0, flare: 0 };
export const START_SPELLS: Known[] = (['blast', 'ward', 'freeze', 'reveal'] as Spell[]).map((key) => ({ key, rank: 1 }));
export const MAX_RANK = 5;
export const SLOT_FLOORS = [3, 9]; // beating the bosses here opens a spell slot
/** Spells you can hold once this floor's boss is beaten. */
export const slotsBy = (floor: number) => START_SPELLS.length + SLOT_FLOORS.filter((f) => f <= floor).length;

type SpellInfo = {
  key: Spell;
  name: string;
  color: number;
  dark: number;
  text: string;
  about: string;
  weight: number; // how often an orb charges it, against the others you hold
  power: number[]; // strength by rank: walls, swipes, ms, cells, targets, reach or a tier (see the cast functions)
  rank3: string; // what reaching it adds
  rank5: string;
  at3: string; // all it does from then on, as `about` is for ranks 1 and 2
  at5: string;
};

export const SPELLS: SpellInfo[] = [
  { key: 'blast', name: 'Blast', color: 0xff6b35, dark: 0x5a2414, text: '#ff8a5c', weight: 2, about: 'Breaks a wall', power: [1, 1, 2, 2, 3], rank3: 'Breaks 2 walls in a row', rank5: 'Breaks 3 walls in a row', at3: 'Breaks 2 walls in a row', at5: 'Breaks 3 walls in a row' },
  { key: 'reveal', name: 'Reveal', color: 0x7bdff2, dark: 0x1d4a55, text: '#7bdff2', weight: 1, about: 'Marks the exit through the fog', power: [0, 0, 1, 1, 2], rank3: 'Also shows the trader', rank5: 'Also shows every orb', at3: 'Marks the exit and the trader through the fog', at5: 'Marks the exit, the trader and every orb through the fog' },
  { key: 'blink', name: 'Blink', color: 0xc77dff, dark: 0x45246b, text: '#d9a6ff', weight: 2, about: 'Jumps 3 cells, through walls', power: [3, 3, 4, 4, 5], rank3: 'Jumps 4 cells', rank5: 'Jumps 5 cells', at3: 'Jumps 4 cells, through walls', at5: 'Jumps 5 cells, through walls' },
  { key: 'freeze', name: 'Freeze', color: 0x4d8dff, dark: 0x1b3570, text: '#8ab4ff', weight: 2, about: 'Ices enemies in sight for 4s', power: [4000, 4000, 6000, 6000, 8000], rank3: 'Ice lasts 6s', rank5: 'Ice lasts 8s', at3: 'Ices enemies in sight for 6s', at5: 'Ices enemies in sight for 8s' },
  { key: 'ward', name: 'Ward', color: 0x4fd69c, dark: 0x1a5240, text: '#7ff0bf', weight: 2, about: 'Blocks one hit, lasts 10 swipes', power: [10, 10, 15, 15, 20], rank3: 'Lasts 15 swipes', rank5: 'Lasts 20 swipes', at3: 'Blocks one hit, lasts 15 swipes', at5: 'Blocks one hit, lasts 20 swipes' },
  { key: 'banish', name: 'Banish', color: 0xff5fa2, dark: 0x661f40, text: '#ff8fbf', weight: 1, about: 'Destroys an enemy for good', power: [1, 1, 2, 2, Infinity], rank3: 'Hits 2 enemies in line', rank5: 'Hits every enemy in line', at3: 'Destroys 2 enemies in line for good', at5: 'Destroys every enemy in line for good' },
  { key: 'lightning', name: 'Lightning', color: 0xfff04d, dark: 0x5c5410, text: '#fff27a', weight: 2, about: 'Kills the first enemy in line, then jumps to 1 more within 4 cells', power: [4, 4, 8, 8, 8], rank3: 'Jumps up to 8 cells', rank5: 'Jumps to 3 more enemies', at3: 'Kills the first enemy in line, then jumps to 1 more within 8 cells', at5: 'Kills the first enemy in line, then jumps to 3 more within 8 cells' },
  { key: 'ember', name: 'Ember', color: 0xffb627, dark: 0x5e3f0a, text: '#ffc65c', weight: 2, about: 'Your next glide leaves a trail of fire that kills enemies', power: [6, 6, 9, 9, 9], rank3: 'Fire burns for 9 swipes', rank5: 'Your next 2 glides leave fire', at3: 'Your next glide leaves a trail of fire that kills enemies, for 9 swipes', at5: 'Your next 2 glides leave trails of fire that kill enemies, for 9 swipes' },
  { key: 'drain', name: 'Drain', color: 0xd62246, dark: 0x560d1c, text: '#ff6f8b', weight: 1, about: 'Your next kill within 10 swipes restores a heart', power: [10, 10, 15, 15, 15], rank3: 'Lasts 15 swipes', rank5: 'Your next 2 kills each restore a heart', at3: 'Your next kill within 15 swipes restores a heart', at5: 'Your next 2 kills within 15 swipes each restore a heart' },
  { key: 'thorns', name: 'Thorns', color: 0x8bc34a, dark: 0x34501a, text: '#aee571', weight: 2, about: 'Grows brambles where you stand. Enemies can\'t pass', power: [0, 0, 1, 1, 2], rank3: 'Also fills the cells next to you', rank5: 'Kills enemies that touch it', at3: 'Grows brambles where you stand and next to you. Enemies can\'t pass', at5: 'Grows brambles where you stand and next to you. They kill enemies' },
  { key: 'hex', name: 'Hex', color: 0xcfd3e6, dark: 0x474b61, text: '#dfe3f5', weight: 2, about: 'Enemies in sight wander, safe to glide into, for 10s', power: [10000, 10000, 15000, 15000, Infinity], rank3: 'Lasts 15s', rank5: 'Lasts the rest of the floor', at3: 'Enemies in sight wander, safe to glide into, for 15s', at5: 'Enemies in sight wander, safe to glide into, for the rest of the floor' },
  { key: 'decoy', name: 'Decoy', color: 0xd8b27a, dark: 0x54401f, text: '#ecc994', weight: 2, about: 'Leaves a copy of you. Monsters go for it instead of you for 6s', power: [6000, 6000, 9000, 9000, 14000], rank3: 'Lasts 9s', rank5: 'Lasts 14s', at3: 'Leaves a copy of you. Monsters go for it instead of you for 9s', at5: 'Leaves a copy of you. Monsters go for it instead of you for 14s' },
  { key: 'recall', name: 'Recall', color: 0x1fc7b6, dark: 0x0e4a45, text: '#5fe8d8', weight: 2, about: 'Leaves a mark. Tap again to jump back to it from anywhere', power: [1, 1, 2, 2, 3], rank3: 'Each mark lasts for 2 jumps', rank5: 'Each mark lasts for 3 jumps', at3: 'Leaves a mark. Tap again to jump back to it, up to 2 times', at5: 'Leaves a mark. Tap again to jump back to it, up to 3 times' },
  { key: 'gust', name: 'Gust', color: 0xb5e8d5, dark: 0x35564b, text: '#c9f5e5', weight: 2, about: 'Blows enemies 4 cells down the corridor and dazes them. Fire, spikes, vents and each other kill them', power: [4, 4, 8, 8, 8], rank3: 'Blows them 8 cells', rank5: 'Hitting a wall kills them too', at3: 'Blows enemies 8 cells down the corridor and dazes them. Fire, spikes, vents and each other kill them', at5: 'Blows enemies 8 cells down the corridor. Whatever they hit kills them, walls too' },
  { key: 'tame', name: 'Possess', color: 0xc9814f, dark: 0x4f2d18, text: '#eba878', weight: 2, about: 'Your spirit pet takes over the first enemy in line. It kills the next one that comes near, then falls', power: [1, 1, 2, 2, 3], rank3: 'It makes 2 kills', rank5: 'It makes 3 kills', at3: 'Your spirit pet takes over the first enemy in line, until it has killed 2 others', at5: 'Your spirit pet takes over the first enemy in line, until it has killed 3 others' },
  { key: 'swap', name: 'Swap', color: 0x8d7bff, dark: 0x2f2766, text: '#b8acff', weight: 2, about: 'Trades places with the first enemy in line, and dazes it for 3s', power: [3000, 3000, 6000, 6000, 6000], rank3: 'Dazes it for 6s', rank5: 'Dazes every other enemy in line too', at3: 'Trades places with the first enemy in line, and dazes it for 6s', at5: 'Trades places with the first enemy in line, and dazes every enemy in line for 6s' },
  { key: 'quake', name: 'Quake', color: 0xb0a040, dark: 0x453e16, text: '#d8ca70', weight: 2, about: 'Stuns every enemy within 3 steps for 3s, even behind walls', power: [3000, 3000, 5000, 5000, 5000], rank3: 'Stuns them for 5s', rank5: 'Reaches 5 steps', at3: 'Stuns every enemy within 3 steps for 5s, even behind walls', at5: 'Stuns every enemy within 5 steps for 5s, even behind walls' },
  { key: 'flare', name: 'Flare', color: 0xffe9a8, dark: 0x5e5230, text: '#fff0bd', weight: 2, about: 'Lights a corridor to its end for the rest of the floor, and dazzles every enemy in it for 3s', power: [3000, 3000, 5000, 5000, 5000], rank3: 'Dazzles them for 5s', rank5: 'Its light also turns 3 steps into side passages', at3: 'Lights a corridor to its end for the rest of the floor, and dazzles every enemy in it for 5s', at5: 'Lights a corridor and 3 steps of its side passages for the rest of the floor, and dazzles every enemy there for 5s' },
];

export const spellInfo = (key: Spell) => SPELLS.find((s) => s.key === key)!;

// ---- Pairs ----

// Two spells that do something extra while you hold both, whatever their ranks. `maze` and `battle` say what. Every spell is in two.
export type PairKey = 'shatter' | 'siphon' | 'trueSight' | 'bristle' | 'firestorm' | 'vanish' | 'aftershock' | 'backdraft' | 'bloodBond' | 'familiar' | 'ensnare' | 'landslide' | 'daybreak' | 'lightningRod' | 'homeward' | 'witchlight' | 'shadowstep' | 'permafrost';
export type Pair = { key: PairKey; name: string; spells: [Spell, Spell]; text: string; maze: string; battle: string };

export const PAIRS: Pair[] = [
  { key: 'shatter', name: 'Shatter', spells: ['blast', 'freeze'], text: '#bfe0ff', maze: 'Blast also destroys frozen enemies in its path', battle: 'Blast hits 50% harder the turn after Freeze' },
  { key: 'siphon', name: 'Siphon', spells: ['drain', 'hex'], text: '#ff9ab8', maze: 'With Drain active, killing a hexed enemy restores 2 hearts', battle: 'Drain heals 25% more while the boss is hexed' },
  { key: 'trueSight', name: 'True Sight', spells: ['reveal', 'banish'], text: '#e3b8ff', maze: 'Reveal shows every enemy for 10 swipes, and Banish can hit them through the fog', battle: 'After Reveal, Banish strikes at once' },
  { key: 'bristle', name: 'Bristle', spells: ['ward', 'thorns'], text: '#aef0a0', maze: 'An enemy your ward blocks is destroyed', battle: 'Everything Ward absorbs hits the boss back' },
  { key: 'firestorm', name: 'Firestorm', spells: ['lightning', 'ember'], text: '#ffd08a', maze: 'Every enemy Lightning kills leaves fire where it stood', battle: 'Each Lightning hit on a burning boss burns it again, twice as hard' },
  { key: 'vanish', name: 'Vanish', spells: ['blink', 'decoy'], text: '#f0c8ff', maze: 'Blink leaves a decoy where you were', battle: 'Dodging an attack with Blink also sets up a small decoy' },
  { key: 'aftershock', name: 'Aftershock', spells: ['blast', 'recall'], text: '#ffb09a', maze: 'Your mark explodes when you jump back, killing enemies within 2 steps', battle: 'Recall also hits the boss for what it heals' },
  { key: 'backdraft', name: 'Backdraft', spells: ['gust', 'ember'], text: '#ffd9a0', maze: 'Gust carries fire to the end of the corridor, from any flames in its way or from a lit Ember', battle: 'Gust fans a burning boss: the burn starts over, 50% stronger' },
  { key: 'bloodBond', name: 'Blood Bond', spells: ['tame', 'drain'], text: '#ff9d8a', maze: 'The first kill of each monster you possess restores a heart', battle: 'Your pet\'s bites heal you for half their damage' },
  { key: 'familiar', name: 'Familiar', spells: ['swap', 'tame'], text: '#dcb6ff', maze: 'When something would hit you, the monster you possess jumps in the way and takes the hit', battle: 'A blow that Swap turns doesn\'t scare off your pet' },
  { key: 'ensnare', name: 'Ensnare', spells: ['swap', 'thorns'], text: '#c5f07a', maze: 'Brambles grow where the enemy you trade places with lands, and it stays dazed twice as long', battle: 'What Swap turns back hits 50% harder while Thorns is up' },
  { key: 'landslide', name: 'Landslide', spells: ['quake', 'gust'], text: '#e8dca0', maze: 'Stunned enemies die when Gust blows them into a wall or each other, even ogres', battle: 'While Gust recovers, it counts as two spells for Quake' },
  { key: 'daybreak', name: 'Daybreak', spells: ['reveal', 'flare'], text: '#ffe27a', maze: 'Reveal also sends a Flare down every corridor around you, and still works once the exit is marked', battle: 'After Reveal, Flare hits as if the boss were at full health' },
  { key: 'lightningRod', name: 'Lightning Rod', spells: ['lightning', 'decoy'], text: '#ffe08a', maze: 'Lightning also strikes your decoy, wherever it stands, and hits every enemy within 2 steps of it', battle: 'Lightning hits a third time while your decoy stands' },
  { key: 'homeward', name: 'Homeward', spells: ['ward', 'recall'], text: '#8ff5d8', maze: 'Jumping back to your mark gives you a free ward', battle: 'Recall also absorbs half of what it heals, that turn' },
  { key: 'witchlight', name: 'Witchlight', spells: ['hex', 'flare'], text: '#d8ccff', maze: 'Enemies are hexed for as long as they stand in Flare\'s light', battle: 'Flare makes a hex last a turn longer' },
  { key: 'shadowstep', name: 'Shadowstep', spells: ['blink', 'banish'], text: '#f2a0e0', maze: 'Blink destroys every enemy you jump through or land on, for good', battle: 'After you dodge an attack, your next Banish hits 50% harder' },
  { key: 'permafrost', name: 'Permafrost', spells: ['freeze', 'quake'], text: '#b5dcf0', maze: 'Quake ices enemies instead of stunning them, even behind walls, for as long as Freeze would', battle: 'Quake takes a turn off Freeze\'s recovery' },
];

export const pairInfo = (key: PairKey) => PAIRS.find((p) => p.key === key)!;
/** The entry a spell is in, by itself or fused into another. */
export const knownOf = (held: Known[], s: Spell) => held.find((k) => k.key === s || k.with === s);
const holds = (held: Known[], s: Spell) => !!knownOf(held, s);
/** The pairs you hold both spells of. */
export const pairsIn = (held: Known[]) => PAIRS.filter((p) => p.spells.every((s) => holds(held, s)));
export const paired = (held: Known[], key: PairKey) => pairInfo(key).spells.every((s) => holds(held, s));
/** The pairs this spell would complete with the ones you hold, and the spell each needs. */
export const pairsWith = (held: Known[], spell: Spell) =>
  PAIRS.filter((p) => p.spells.includes(spell)).map((pair) => ({ pair, partner: pair.spells.find((s) => s !== spell)! })).filter(({ partner }) => holds(held, partner));

// ---- Trios ----

// Three spells that do something big together, once all of them reach TRIO_RANK. No spell is in more than two trios, no two trios
// share more than one spell, and the default starting spells don't make one. Each contains a pair, which keeps working as well.
export const TRIO_RANK = 2;
export type TrioKey = 'avalanche' | 'phantom' | 'reaper' | 'wildfire' | 'tempest' | 'puppeteer' | 'mothFlame' | 'wildHunt' | 'baitSwitch';
export type Trio = { key: TrioKey; name: string; spells: [Spell, Spell, Spell]; text: string; maze: string; battle: string };

export const TRIOS: Trio[] = [
  { key: 'avalanche', name: 'Avalanche', spells: ['blast', 'freeze', 'lightning'], text: '#9fe8ff', maze: 'Hitting a frozen enemy with Blast or Lightning shatters every frozen enemy in sight, even ogres', battle: 'Blast and Lightning hit 50% harder for 2 turns after Freeze' },
  { key: 'phantom', name: 'Phantom', spells: ['blink', 'decoy', 'recall'], text: '#c9b8ff', maze: 'Every Blink also leaves a free Recall mark where you were, unless you have placed one yourself', battle: 'Dodging an attack with Blink throws a fifth of it back at the boss' },
  { key: 'reaper', name: 'Reaper', spells: ['drain', 'hex', 'banish'], text: '#ff7fa8', maze: 'Banishing a hexed enemy destroys every hexed enemy in sight for good', battle: 'Banish strikes a hexed boss at once and twice as hard, but ends the hex' },
  { key: 'wildfire', name: 'Wildfire', spells: ['ward', 'thorns', 'ember'], text: '#ffc070', maze: 'A hit your ward blocks sets fire to everything within 2 steps of you', battle: 'What Ward absorbs also burns the boss, spread over 4 turns' },
  { key: 'tempest', name: 'Tempest', spells: ['quake', 'gust', 'flare'], text: '#a5f0ff', maze: 'Tap Gust, with no swipe, and it blows down every corridor around you at once, as far as you can see or Flare has lit. Enemies fly until they hit something', battle: 'Gust also hits with a third of your Quake and a third of your Flare' },
  { key: 'puppeteer', name: 'Puppeteer', spells: ['reveal', 'swap', 'tame'], text: '#ffb3f0', maze: 'For 10 swipes after Reveal you see every enemy in a straight line from you, and Swap and Possess reach them through walls and fog', battle: 'Reveal\'s bonus also counts for what Swap turns back on the boss' },
  { key: 'mothFlame', name: 'Moth to the Flame', spells: ['hex', 'flare', 'ember'], text: '#ffb8a0', maze: 'Hexed enemies walk into the nearest fire, up to 8 steps away', battle: 'A burning boss burns 50% harder while it\'s hexed' },
  { key: 'wildHunt', name: 'Wild Hunt', spells: ['tame', 'drain', 'gust'], text: '#ffc09a', maze: 'While you possess a monster, Gust sends it charging down the corridor instead. It kills all it meets (only the Wolf kills ogres), uses up none of its kills, and comes back', battle: 'Gust makes your pet bite once more' },
  { key: 'baitSwitch', name: 'Bait and Switch', spells: ['lightning', 'decoy', 'swap'], text: '#cfe0ff', maze: 'Tap Swap twice to trade places with your decoy from anywhere. Lightning strikes every enemy within 2 steps of where you were', battle: 'When Swap turns a blow back, Lightning strikes once too, at half strength' },
];

export const trioInfo = (key: TrioKey) => TRIOS.find((t) => t.key === key)!;
/** The spells of this trio that you don't hold at TRIO_RANK yet. */
export const trioLacks = (held: Known[], trio: Trio) => trio.spells.filter((s) => (knownOf(held, s)?.rank ?? 0) < TRIO_RANK);
/** The trios that work now. */
export const triosIn = (held: Known[]) => TRIOS.filter((t) => !trioLacks(held, t).length);
export const trioed = (held: Known[], key: TrioKey) => !trioLacks(held, trioInfo(key)).length;
/** The trios you hold all of, but not all at TRIO_RANK. */
export const triosWaiting = (held: Known[]) => TRIOS.filter((t) => t.spells.every((s) => holds(held, s)) && trioLacks(held, t).length);
/** The trios this spell is the only one missing from, whatever the ranks. */
export const triosWith = (held: Known[], spell: Spell) => TRIOS.filter((t) => t.spells.includes(spell) && !holds(held, spell) && t.spells.every((s) => s === spell || holds(held, s)));

/** Either kind. */
export type ComboKey = PairKey | TrioKey;
export const comboInfo = (key: ComboKey): Pair | Trio => [...PAIRS, ...TRIOS].find((c) => c.key === key)!;
/** Every trio and pair that works now, trios first. */
export const combosIn = (held: Known[]): (Pair | Trio)[] => [...triosIn(held), ...pairsIn(held)];

const PETRA_FEWER = 2;
/** Charges a spell can hold: 3, then 4 from rank 2 and 5 from rank 4. Petra's hold two fewer. */
export const chargeCap = (rank: number, hero: Hero) => Math.max(1, 3 + (rank >= 2 ? 1 : 0) + (rank >= 4 ? 1 : 0) - (hero === 'petra' ? PETRA_FEWER : 0));

// What the Tinker makes holds fewer until it reaches the highest rank.
const WELDED_CHARGES = 2;
/** The charges a spell you hold has room for, before boons. */
export const heldCap = (k: Known | undefined, hero: Hero) => (k?.with && k.rank < MAX_RANK ? Math.max(1, WELDED_CHARGES - (hero === 'petra' ? PETRA_FEWER : 0)) : chargeCap(k?.rank ?? 1, hero));

/** What a spell does in the maze at this rank. */
export const spellNow = (key: Spell, rank: number) => {
  const { about, at3, at5 } = spellInfo(key);
  return rank >= 5 ? at5 : rank >= 3 ? at3 : about;
};

// What reaching this rank adds.
export function rankText(key: Spell, rank: number, hero: Hero) {
  if (rank === 3) return spellInfo(key).rank3;
  if (rank === 5) return spellInfo(key).rank5;
  const most = chargeCap(rank, hero);
  return `Holds up to ${most} charge${most === 1 ? '' : 's'}`;
}

// A spell you learn arrives one rank below the one it replaces.
export const arrivalRank = (replacedRank: number) => Math.max(1, replacedRank - 1);

// One that fills a new slot arrives at the rank of your weakest spell. The slot a fusion frees starts from nothing.
export const addedRank = (held: Known[]) => (held.length && !held.some((k) => k.with) ? Math.min(...held.map((k) => k.rank)) : 1);

// ---- XP ----

export const XP_FLOOR = 10;
export const XP_BOSS = 25;
export const xpNeeded = (playerLevel: number) => 20 + 5 * (playerLevel - 1);

/** All the XP behind a player level and what's banked towards the next one. */
export function totalXp(playerLevel: number, xp: number) {
  for (let l = 1; l < playerLevel; l++) xp += xpNeeded(l);
  return xp;
}

/** The other way round: the level that much XP makes, and what's left over. */
export function levelFromXp(total: number) {
  let playerLevel = 1;
  while (total >= xpNeeded(playerLevel)) total -= xpNeeded(playerLevel++);
  return { playerLevel, xp: total };
}

// ---- Level-up cards ----

function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Every spell there is. What you may be offered in a real run is rememberedSpells() (src/remembered.ts). */
export const EVERY_SPELL: readonly Spell[] = SPELLS.map((s) => s.key);

// The spells of `pool` you don't hold, in random order. With the Pair finder upgrade one that completes a trio always comes first, or else one that completes a pair.
function newSpells(held: Known[], findPair: boolean, pool: readonly Spell[]) {
  const keys = pool.filter((key) => !holds(held, key));
  const all = shuffle(keys);
  const trio = findPair ? all.findIndex((key) => triosWith(held, key).length > 0) : 0;
  const i = trio < 0 ? all.findIndex((key) => pairsWith(held, key).length > 0) : trio;
  return i > 0 ? [all[i], ...all.filter((_, j) => j !== i)] : all;
}

// Up to three different cards, with at least one upgrade and one new spell when there are any.
export function rollCards(held: Known[], findPair: boolean, pool: readonly Spell[]): SpellCard[] {
  const ups = shuffle(held.filter((k) => k.rank < MAX_RANK).map((k): SpellCard => ({ kind: 'upgrade', spell: k.key })));
  const news = newSpells(held, findPair, pool).map((spell): SpellCard => ({ kind: 'new', spell }));
  const sure = [...ups.splice(0, 1), ...news.splice(0, 1)];
  return shuffle([...sure, ...shuffle([...ups, ...news])].slice(0, 3));
}

// Up to three new spells to fill a slot a boss opened.
export function rollSlotCards(held: Known[], findPair: boolean, pool: readonly Spell[]): SpellCard[] {
  return shuffle(newSpells(held, findPair, pool).slice(0, 3).map((spell): SpellCard => ({ kind: 'add', spell })));
}
