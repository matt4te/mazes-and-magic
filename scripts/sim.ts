// Simulates boss fights to help balance them: `npm run sim -- [fights] [floor]`. Not part of the game.
// The player tries out every action in its head a few times and takes the best, so it plays better than most people.
// Compare its numbers with each other rather than trusting any one of them. Set SET=Avalanche to run one row, and SLIP=0.25 to make a quarter of its turns careless, which is closer to a person.
// `npm run sim -- run [runs]` plays whole deep runs instead, from the draft to the last boss, for the same players and levels as `normal` (WHO, MODE, NEW, TRADE, FUSE and HAS work alike).
// AIM=0 spreads ranks evenly instead of making a pair ready for the Twins, LOST=1 is how many hearts a floor costs, VAULTS=0 leaves out the locked vaults and the colosseum, and XP=1600 is what the win that opened the mode was worth.
// TRY=0.8,1,1.2 tries other boss strengths than src/difficulty.ts has for the level.
// `npm run sim -- arena [fights] [floor]` plays the colosseum instead, with random spells at 2 or 3 hearts, careful and careless side by side. TRY=1.2,1.5 tries other health and blows.
// `npm run sim -- hoard [rooms]` checks rooms of the goblin's hoard and says how much gold players of different speeds leave with.
// `npm run sim -- mazes [mazes] [floors]` checks the new mazes (src/shapes.ts), so many for each floor, and compares them with the old ones. `mazes 300 1-9` does only those floors: run a few ranges side by side.
// `npm run sim -- normal [runs]` plays whole normal runs, to see how strong builds really get and what each boss does to them (see the end of this file).
// WHO=halfway runs one player, SLIP=0.6 makes them careless, NEW=0 leaves out everything added for the late floors, TRADE=0 the trader's level-up card FUSE=0 whoever fuses spells, GIFT=0 only the Twins' gifts and TINKER=0 only the Tinker (TINKER=0.5: her game is won half the time). MODE=chilling or locking plays another difficulty level.
// HERO=gibbz plays `normal` or `run` as that hero.
// CHEST=relic, ranks or both opens every cursed chest in `normal` and takes that. HERO=latch means both. Without either there are no chests.
// MATCH=0 stops bosses from adjusting to the build, HAS=weapon:2,wind:0 changes what the players own, WHO=anyone draws random upgrades for each run, and OUT=file.json saves every fight with its build.
// `npm run sim -- fused [fights] [floor]` compares the fused spells: each pair unfused, then fused with one more spell in the freed slot, among
// random others that pair with nothing. PAIR=trueSight runs one, and NUM=trueSight:4:0.8,siphon:3:1 tries other cooldowns and power than FUSED has.
// `npm run sim -- trios [fights] [floor]` compares the same build with its trio off and on (TRIO=tempest for one).
// BOONS=1 compares a build with every spell at rank 5, upgraded, without and with boons, for floors 15 and up.
// POTION=1 compares an upgraded build without and with the trader's battle potion.
// RUNES=haste:blast,shelter:ward compares an upgraded build without and with those runes (haste+:blast is a deep one); only sets that hold the spells are run.
// Each row is a set of spells, with no upgrades and then with about 200 shards of them. "Random" is a new random set every fight.
import { isSpirit, Spirit } from '../src/spirit';
import { Mode, modeInfo } from '../src/difficulty';
import { Action, ALTERNATES, answerDeal, Battle, battleHp, FUSED, bossMaxHp, bossOn, foeOf, DEEP_FIRST, DEEP_LAST, LAST_FLOOR, ZONE_FLOORS, moveShown, ready, startBattle, takeTurn } from '../src/battle';
import { ARENA_HEARTS, ARENA_PRIZES, ARENA_SPELLS, arenaFight, arenaSpells } from '../src/arena';
import { DIRS, HOARD_COLS, HOARD_MS, HOARD_ROWS, HOARD_STEP_MS, hoardGlide, makeHoard } from '../src/hoard';
import { halved } from '../src/deeds/nib';
import { DELTA, Dir, generateMaze, OPPOSITE } from '../src/maze';
import { stream } from '../src/seed';
import { edgeStart, endsWanted, enoughEnds, loopsOn, mazeSize, newMaze, shapedMaze, shapeOf, stepsFrom } from '../src/shapes';
import { KILL_XP, livesOn, paidOn, shareOut } from '../src/spawns';
import type { Kind } from '../src/tally';
import { allConnected, FADE_SAVES, fadingOn, freezeOver, gatePairsOn, LAY_TRIES, layTerrain, litBy, openingsIn, PATCHES, placeTorches, RUN_UP, SAND_FROM_START, SAND_SIZE, sandsOn, shutBy, stepsRound, terrainOn, TORCHES } from '../src/terrain';
import { strangeInfo } from '../src/strange';
import { holds, VAULT_GOLD, vaultFor } from '../src/vault';
import { breatherHearts, startGold } from '../src/upgrades';
import type { Hero } from '../src/heroes';
import { CALLINGS, trainedFor } from '../src/calling';
import { refillHearts, startBag } from '../src/refill';
import { boonHp, BoonKey, Boons, boonSharp, canSwap, rollBoons } from '../src/boons';
import { carve, Carved, Casts, deepens, runeCount, RuneKey, Runes, runeTargets, smithFor, smithOffers } from '../src/runes';
import { writeFileSync } from 'node:fs';
import { fusable, fuse, FUSIONS, giftFits, giftRanks, giftSpells, tinkerFor, tinkerNext, twinsDone, twinsFor, weld, weldable, weldRank } from '../src/fusion';
import { matching, power } from '../src/power';
import { smithPrice } from '../src/runes';
import { chestFor, Curse, CURSE_FLOORS, dealChest, haul, PURSE, RANKS } from '../src/chest';
import { GLASS_HEARTS, Relic } from '../src/relics';
import type { Found } from '../src/heroes';
import { bossLesson, heroLesson } from '../src/lessons';
import { addedRank, arrivalRank, EVERY_SPELL, Known, levelFromXp, MAX_RANK, NO_CHARGES, pairsIn, pairsWith, rollCards, rollSlotCards, slotsBy, Spell, SPELLS, START_SPELLS, TRIOS, triosIn, triosWith, XP_BOSS, XP_FLOOR } from '../src/spells';

const RUNS = process.argv[2] === 'run';
const ARENA = process.argv[2] === 'arena';
const HOARD = process.argv[2] === 'hoard';
const NORMAL = process.argv[2] === 'normal';
const FUSING = process.argv[2] === 'fused';
const TRIPLES = process.argv[2] === 'trios';
const MAZES = process.argv[2] === 'mazes';
const FIGHTS = MAZES || RUNS || ARENA || HOARD || NORMAL || FUSING || TRIPLES ? 0 : Number(process.argv[2] ?? 100);
const ONLY = Number(process.argv[3] ?? 0);
const SPIRIT: Spirit | null = process.env.SPIRIT === 'none' ? null : isSpirit(process.env.SPIRIT) ? process.env.SPIRIT : 'wolf'; // the pet that comes with Possess (`tame`). SPIRIT=none: as strong as the spell was without one
// LEARNED=2: only the spells you'd have after beating the first 2 bosses. Heroes who joined go after it: LEARNED=3,petra.
const [FELLED, ...TAUGHT] = (process.env.LEARNED ?? '').split(',');
const POOL: readonly Spell[] = !process.env.LEARNED ? EVERY_SPELL : [
  ...START_SPELLS.map((k) => k.key),
  ...(['goblinKing', 'spiderQueen', 'lurker', 'skeletonWarrior', 'forgeGolem', 'wraith', 'mirrorWitch'] as const).slice(0, Number(FELLED)).flatMap((b) => bossLesson(b)!.spells),
  ...TAUGHT.flatMap((h) => heroLesson(h as Found)?.spells ?? []),
];
const SET = process.env.SET; // only this row
const LOOKS = 16; // tries per action
const AHEAD = 14; // turns each try looks ahead
let SLIP = Number(process.env.SLIP ?? 0); // chance of a turn spent on any spell that's ready
const GUARDS: Action[] = ['ward', 'freeze', 'blink', 'decoy', 'gust', 'swap'];
const FOES = process.env.ALT ? ALTERNATES : {}; // ALT=1: the alternate bosses, on their floors and among the Evil Wizard's shapes
const UPGRADED = { hp: 30, wind: true, quick: true, weapon: 1 }; // 195 shards

const MAXED = !!process.env.BOONS;
const POTION = !!process.env.POTION;
const CARVED: Runes | null = process.env.RUNES ? Object.fromEntries(process.env.RUNES.split(',').map((r) => r.split(':').reverse() as [Spell, Carved])) : null;
// Boons by this floor, for someone who takes the fighting ones: both big ones, then a little health every other time.
const boonsBy = (floor: number): Boons => ({ vigor: 1, sharp: 1, health: Math.max(0, Math.round((floor - 15) * 0.75)) });
const withBoons = (floor: number) => ({ ...UPGRADED, hp: UPGRADED.hp + boonHp(boonsBy(floor)), sharp: boonSharp(boonsBy(floor)) });

// Added in this order as spell slots open.
const SETS: Record<string, Spell[]> = {
  'Blink+Freeze': ['blast', 'ward', 'freeze', 'blink', 'hex', 'drain'],
  'Blink only': ['blast', 'ward', 'reveal', 'blink', 'ember', 'drain'],
  'Freeze only': ['blast', 'ward', 'freeze', 'reveal', 'ember', 'drain'],
  Neither: ['blast', 'ward', 'reveal', 'ember', 'hex', 'drain'],
  'No defence': ['blast', 'reveal', 'ember', 'banish', 'drain', 'thorns'],
  // Built around a pair, with the rest as alike as they can be.
  Siphon: ['blast', 'ward', 'drain', 'hex', 'reveal', 'ember'],
  'True Sight': ['blast', 'ward', 'reveal', 'banish', 'ember', 'drain'],
  Avalanche: ['blast', 'ward', 'freeze', 'lightning', 'reveal', 'drain'], // the set Freeze only, with Lightning for Ember. Holds Shatter too
  Firestorm: ['blast', 'ward', 'lightning', 'ember', 'reveal', 'drain'],
  Decoy: ['blast', 'ward', 'decoy', 'reveal', 'ember', 'drain'],
  Vanish: ['blast', 'ward', 'decoy', 'blink', 'ember', 'drain'],
  Recall: ['freeze', 'ward', 'recall', 'reveal', 'ember', 'drain'], // no Blast, which would be the pair
  Aftershock: ['blast', 'ward', 'recall', 'reveal', 'ember', 'drain'],
  'Blink+Recall': ['blast', 'ward', 'recall', 'blink', 'ember', 'drain'],
  Gust: ['blast', 'ward', 'gust', 'reveal', 'banish', 'drain'], // no Ember, which would be the pair
  Backdraft: ['blast', 'ward', 'gust', 'ember', 'reveal', 'drain'],
  Tame: ['blast', 'ward', 'tame', 'reveal', 'ember', 'banish'], // no Drain, which would be the pair
  'Blood Bond': ['blast', 'ward', 'tame', 'drain', 'reveal', 'ember'],
  Swap: ['blast', 'ward', 'swap', 'reveal', 'ember', 'drain'],
  Familiar: ['blast', 'ward', 'tame', 'swap', 'reveal', 'ember'],
  Ensnare: ['blast', 'ward', 'swap', 'thorns', 'reveal', 'drain'],
  Quake: ['blast', 'ward', 'quake', 'reveal', 'ember', 'drain'], // no Gust, which would be the pair
  Landslide: ['blast', 'ward', 'quake', 'gust', 'ember', 'drain'], // holds Backdraft too, from the fifth slot
  Flare: ['blast', 'ward', 'flare', 'freeze', 'ember', 'drain'], // no Reveal, which would be the pair
  Daybreak: ['blast', 'ward', 'flare', 'reveal', 'ember', 'drain'],
  Tempest: ['blast', 'ward', 'gust', 'quake', 'flare', 'drain'], // holds Landslide too
  Puppeteer: ['blast', 'ward', 'reveal', 'swap', 'tame', 'ember'], // holds Familiar too
  'Lightning Rod': ['blast', 'ward', 'lightning', 'decoy', 'reveal', 'drain'],
  Homeward: ['freeze', 'ward', 'recall', 'drain', 'reveal', 'ember'], // the set Recall, in another order
  Witchlight: ['blast', 'ward', 'hex', 'flare', 'lightning', 'reveal'], // no Ember, which would be the trio. Daybreak from the sixth slot
  Shadowstep: ['blast', 'ward', 'blink', 'banish', 'ember', 'drain'],
  Permafrost: ['blast', 'ward', 'freeze', 'quake', 'ember', 'drain'], // holds Shatter too
  'Moth to the Flame': ['hex', 'flare', 'ember', 'ward', 'blast', 'freeze'], // holds Witchlight too
  'Wild Hunt': ['tame', 'drain', 'gust', 'ward', 'blast', 'reveal'], // holds Blood Bond too
  'Bait and Switch': ['lightning', 'decoy', 'swap', 'ward', 'blast', 'drain'], // holds Lightning Rod too
  Wildfire: ['blast', 'ward', 'thorns', 'reveal', 'ember', 'drain'], // Bristle alone until the fifth slot
  Phantom: ['blink', 'ward', 'decoy', 'recall', 'ember', 'drain'], // holds Vanish too
  'Reaper+Sight': ['hex', 'ward', 'banish', 'drain', 'reveal', 'blast'], // and True Sight
  Reaper: ['hex', 'ward', 'banish', 'drain', 'blast', 'ember'], // holds Siphon too
};

// A typical player by this floor: level-ups so far, and spell slots opened by bosses.
// A deep run starts with those of the win that opened it, and gains them more slowly, since each costs more.
export const levelUps = (floor: number) => (floor >= DEEP_FIRST ? Math.round(16 + 0.4 * (floor - DEEP_FIRST)) : Math.round(0.7 * floor + 0.1));
const slots = (floor: number) => (floor > SLOTS[1] ? 6 : floor > SLOTS[0] ? 5 : 4);
const SLOTS = [3, 9];

function loadout(set: Spell[], floor: number): Known[] {
  const held = set.slice(0, slots(floor)).map((key) => ({ key, rank: MAXED ? MAX_RANK : 1 }));
  // Two thirds of the cards are upgrades, in favour of the first few spells; the rest went on swaps to get this set.
  for (let i = Math.round(levelUps(floor) * (floor >= DEEP_FIRST ? 1 : 0.8)); i > 0; i--) {
    const low = held.filter((k) => k.rank < 5).sort((a, b) => a.rank - b.rank || held.indexOf(a) - held.indexOf(b));
    if (low.length) low[0].rank++;
  }
  return held;
}

const randomSet = () => SPELLS.map((s) => [Math.random(), s.key] as const).sort((a, b) => a[0] - b[0]).map(([, key]) => key);

const copy = (b: Battle): Battle => ({ ...b, cooldowns: { ...b.cooldowns }, casts: { ...b.casts }, burn: { ...b.burn }, thorns: { ...b.thorns }, hex: { ...b.hex }, lock: { ...b.lock }, venom: { ...b.venom }, cursed: { ...b.cursed }, form: b.form && { ...b.form, plan: [...b.form.plan] }, forms: [...b.forms], clock: [...b.clock], sealed: [...b.sealed], arena: b.arena && { ...b.arena, left: [...b.arena.left] } });
// What's left of the enemy, from 1 to 0: all of them, in the colosseum.
const foeLeft = (b: Battle) => (b.bossHp / bossMaxHp(b) + (b.arena?.left.length ?? 0)) / (b.arena?.size ?? 1);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const choices = (b: Battle, held: Known[]): Action[] => ['staff', ...held.map((k) => k.key).filter((k) => ready(b, k))];

function score(start: Battle, first: Action, held: Known[], level: number) {
  let sum = 0;
  for (let i = 0; i < LOOKS; i++) {
    const b = copy(start);
    let events = takeTurn(b, first, held, level);
    for (let t = 0; t < AHEAD && b.hp > 0 && events[events.length - 1]?.type !== 'won'; t++) {
      if (b.deal) answerDeal(b, Math.random() < 0.5);
      // Rough play from here on: mostly any spell that's ready.
      const c = choices(b, held);
      const guards = b.move === 'wrath' ? c.filter((a) => GUARDS.includes(a)) : []; // but nobody forgets to block Satan's great blow
      events = takeTurn(b, guards.length ? pick(guards) : c.length > 1 ? pick(c.slice(1)) : 'staff', held, level);
    }
    const won = events[events.length - 1]?.type === 'won';
    sum += b.hp <= 0 ? -1 - foeLeft(b) : won ? 2 + b.hp / b.maxHp : (b.hp / b.maxHp) * 1 - foeLeft(b);
  }
  return sum;
}

// Takes Satan's deal if things look better after it. DEAL=yes or DEAL=no always takes or refuses them.
function answer(b: Battle, held: Known[], level: number) {
  const after = (take: boolean) => {
    const c = copy(b);
    answerDeal(c, take);
    return c.charging ? score(c, 'staff', held, level) : Math.max(...choices(c, held).map((a) => score(c, a, held, level)));
  };
  const { DEAL } = process.env;
  answerDeal(b, DEAL ? DEAL === 'yes' : after(true) > after(false));
}

const fight = (floor: number, set: Spell[], perks = {}) => play(startBattle(floor, 3, 1 + levelUps(floor), { ...perks, spirit: SPIRIT, foes: FOES }), loadout(set, floor), 1 + levelUps(floor));

function play(b: Battle, held: Known[], level: number) {
  for (let turn = 1; turn < 300; turn++) {
    if (b.deal) answer(b, held, level);
    const c = choices(b, held);
    // When the next move is hidden it can't be used to choose.
    const best = b.charging ? 'staff' : c.length === 1 ? c[0] : Math.random() < SLIP ? pick(c.slice(1)) : moveShown(b) ? c.map((a) => [score(b, a, held, level), a] as const).sort((x, y) => y[0] - x[0])[0][1] : c.map((a) => [score({ ...copy(b), move: Math.random() < 0.6 ? 'slash' : 'backstab' }, a, held, level), a] as const).sort((x, y) => y[0] - x[0])[0][1];
    const last = takeTurn(b, best, held, level).at(-1)!.type;
    if (last === 'won') return { won: true, turn };
    if (last === 'lost') return { won: false, turn };
  }
  return { won: false, turn: 300 };
}

for (let floor = RUNS || ARENA || HOARD || NORMAL || FUSING || TRIPLES ? Infinity : 1; floor <= (ONLY > LAST_FLOOR ? DEEP_LAST : LAST_FLOOR); floor++) {
  const boss = foeOf({ level: floor, foes: FOES });
  if (!boss || (ONLY && floor !== ONLY) || (MAXED && floor < 15)) continue;
  console.log(`\nFloor ${floor}: ${boss} (you: level ${1 + levelUps(floor)}, ${battleHp(3, 1 + levelUps(floor))} HP)`);
  const rate = (set: () => Spell[], perks: object) => {
    const all = Array.from({ length: FIGHTS }, () => fight(floor, set(), perks));
    const turns = all.reduce((sum, f) => sum + f.turn, 0) / FIGHTS;
    return `${String(Math.round((100 * all.filter((f) => f.won).length) / FIGHTS)).padStart(3)}% in ${turns.toFixed(0).padStart(2)} turns`;
  };
  const holdsAll = (set: Spell[]) => !CARVED || (Object.keys(CARVED) as Spell[]).every((s) => set.slice(0, slots(floor)).includes(s));
  const show = (name: string, set: () => Spell[]) => (!SET || SET === name) && console.log(`  ${name.padEnd(14)} ${CARVED ? `${rate(set, UPGRADED)}   runes ${rate(set, { ...UPGRADED, runes: CARVED })}` : POTION ? `${rate(set, UPGRADED)}   potion ${rate(set, { ...UPGRADED, potion: true })}` : MAXED ? `${rate(set, UPGRADED)}   boons ${rate(set, withBoons(floor))}` : `${rate(set, {})}   upgraded ${rate(set, UPGRADED)}`}`);
  for (const [name, set] of Object.entries(SETS)) if (holdsAll(set)) show(name, () => set);
  if (!CARVED) show('Random', randomSet);
}

// ---- Players, difficulty levels and the game's own tables, for whole runs of either kind ----

type Player = { shards: number; hearts: number; hp: number; wind: boolean; quick: boolean; weapon: number; trade: boolean; study: number; finds: boolean; purse: number; breather?: number };
const PLAYERS: Record<string, Player> = {
  fresh: { shards: 0, hearts: 3, hp: 0, wind: false, quick: false, weapon: 0, trade: false, study: 0, finds: false, purse: 0 },
  early: { shards: 90, hearts: 3, hp: 20, wind: false, quick: false, weapon: 1, trade: true, study: 0, finds: false, purse: 0 },
  halfway: { shards: 180, hearts: 3, hp: 20, wind: true, quick: true, weapon: 1, trade: true, study: 0, finds: false, purse: 0 },
  well: { shards: 445, hearts: 4, hp: 30, wind: true, quick: true, weapon: 3, trade: true, study: 1, finds: true, purse: 0 },
  everything: { shards: 1435, hearts: 5, hp: 30, wind: true, quick: true, weapon: 5, trade: true, study: 2, finds: true, purse: 8, breather: 2 },
};
const MODE = (process.env.MODE ?? 'gaming') as Mode; // chilling, gaming or locking
const RULES = modeInfo(MODE); // how many monsters there are makes no difference here, since a floor pays the same in every mode
if (RUNS && process.env.TRY) RULES.boss.splice(8, 3, ...process.env.TRY.split(',').map(Number));
for (const p of Object.values(PLAYERS)) p.hearts += RULES.hearts;
// HAS=weapon:2,wind:1 gives a player other upgrades than their own, to see what each is worth.
for (const [key, v] of (process.env.HAS ?? '').split(',').filter(Boolean).map((x) => x.split(':'))) for (const p of Object.values(PLAYERS)) (p as Record<string, unknown>)[key] = typeof p[key as keyof Player] === 'boolean' ? v === '1' : Number(v);
// HERO=gibbz plays `normal` and `run` as that hero, with what their perk does to fights, hearts lost, gold and cards (src/heroes.ts).
// What only happens in the maze isn't in it: Petra gliding unhurt, torches, a free spell, Wick's friend, Gibbz's shell on each floor. LOST=1.1 shows what fewer hits are worth.
// CLASS=duelist plays `normal` with that class, as far as boss fights go: what it does in the maze isn't counted. ENDS=9 is how many dead ends a Pathfinder explores in a zone, PURSE=20 the gold a Goldblood holds in fights.
const CLASS = CALLINGS.find((c) => c.name.toLowerCase() === process.env.CLASS?.toLowerCase())?.key ?? null;
if (process.env.CLASS && !CLASS) throw Error(`No class called ${process.env.CLASS}`);
const ENDS = Number(process.env.ENDS ?? 9);
const PURSE = Number(process.env.PURSE ?? 20);
const classOn = (floor: number) => trainedFor({ key: CLASS, owed: false, deal: [], n: ENDS, zone: 1 }, floor, 1, PURSE);
const HERO = process.env.HERO ?? '';
if (HERO && !['wizard', 'broomRider', 'emberRogue', 'moonGirl', 'petra', 'moose', 'gibbz', 'wick', 'sasha', 'nib', 'latch'].includes(HERO)) throw Error(`No hero called ${HERO}`);
const PETRA = HERO === 'petra'; // stronger weapon hits, weaker spells
const SHELL = HERO === 'gibbz'; // his shell takes the first hit
const REFILL = refillHearts(HERO as Hero); // hearts in a refill or from treasure
const FOOD = startBag(HERO as Hero).length; // refills in the bag as a run starts, eaten once nothing of one is wasted, or on the last heart
const ratGold = () => (HERO === 'moose' ? 2 : HERO === 'petra' || Math.random() >= 0.5 ? 1 : 0); // half of them meet you head-on, and rob anyone else
// Cursed chests in `normal`: what's taken from them. Of the curses, only Open wound (no hearts back) and Marked purse (double prices) are counted, and of the relics only Glass heart.
const CHEST = process.env.CHEST ?? (HERO === 'latch' ? 'both' : '');
if (CHEST && !['relic', 'ranks', 'both'].includes(CHEST)) throw Error('CHEST is relic, ranks or both');
// The Broom Rider dodges one hit in each zone.
const dodged = (hits: number, floor: number, left: { zone: number }) => {
  const zone = Math.ceil(floor / ZONE_FLOORS);
  if (HERO !== 'broomRider' || !hits || left.zone === zone) return hits;
  left.zone = zone;
  return hits - 1;
};
// Hits land one by one, and food is eaten between them. Below 1 heart, the maze would have ended the run.
const weather = (hearts: number, most: number, hits: number, bag: { food: number }) => {
  const eat = () => {
    while (bag.food && hearts > 0 && hearts < most && (hearts === 1 || hearts <= most - REFILL)) {
      bag.food--;
      hearts = Math.min(most, hearts + REFILL);
    }
  };
  eat();
  for (; hits > 0; hits--) {
    hearts--;
    eat();
  }
  return hearts;
};
const TRADES = process.env.TRADE !== '0';
const NEW = process.env.NEW !== '0';
const FUSES = NEW && process.env.FUSE !== '0';
const KILLS = Number(process.env.KILLS ?? 0.65); // share of a floor's monsters you kill
const FIND = 0.7; // share of vaults, champions and the like that you get to
// The monsters you kill on a floor, with the pay of those that went as the mazes shrank shared out over the ones that are left.
const kills = (floor: number) => {
  const all = (Object.entries(livesOn(floor)) as [Kind, number][]).flatMap(([kind, n]) => Array.from({ length: n }, () => ({ kind, gold: 1, moreXp: 0 })));
  const paid = Object.entries(paidOn(floor)) as [Kind, number][];
  const sum = (who: [Kind, number][], of: (kind: Kind) => number) => who.reduce((total, [kind, n]) => total + n * of(kind), 0);
  const here = Object.entries(livesOn(floor)) as [Kind, number][];
  shareOut(all, sum(paid, () => 1) - sum(here, () => 1), sum(paid, (k) => KILL_XP[k]) - sum(here, (k) => KILL_XP[k]));
  return all.filter(() => Math.random() < KILLS).map((e) => ({ xp: KILL_XP[e.kind] + e.moreXp, gold: e.kind === 'rat' ? ratGold() : e.gold }));
};

// ---- Whole deep runs ----

// The draft, the ranks, gold, cards and all three fights follow the game's own rules. The mazes can't be simulated, so each floor just
// costs a random number of hearts, `LOST` on average and more in each zone. Which average is closest to a real player is a guess.
const LOST = Number(process.env.LOST ?? 1.2);
const MAZE_CLIMB = [0.8, 1, 1.2]; // what multiplies it, by zone
const DRAFT = 6;
const WIN_XP = Number(process.env.XP ?? 1080); // what the win that opens the mode is worth: level 18, as `normal` runs end
const VAULTS = process.env.VAULTS !== '0';
const TRADER_TO = 30; // he isn't on the last floors
const GIFTS = process.env.GIFT !== '0'; // GIFT=0: the Twins give nothing when there's nothing to fuse
const WELDS = Number(process.env.TINKER ?? 0.75); // how often the Tinker's game is won, in `normal`. TINKER=0 leaves her out
const AIM = process.env.AIM !== '0'; // brings a pair to rank 5 first, for the Twins. AIM=0 spreads ranks evenly

const HITS: Spell[] = ['blast', 'banish', 'lightning', 'ember', 'drain', 'quake', 'flare'];
const SAVES: Spell[] = ['ward', 'blink', 'freeze', 'hex', 'decoy', 'recall', 'gust', 'swap'];

// Picks like someone who has read the cards: something to hit with, something to survive with, and whatever goes together.
function draft(finds: boolean): Known[] {
  const held: Known[] = [];
  while (held.length < DRAFT) {
    const has = (keys: Spell[]) => held.filter((k) => keys.includes(k.key)).length;
    const worth = (key: Spell) =>
      (HITS.includes(key) && has(HITS) < 2 ? 3 : 0) + (SAVES.includes(key) && has(SAVES) < 2 ? 3 : 0) + (triosWith(held, key).length ? 4 : pairsWith(held, key).length ? 2 : 0) + Math.random() * 3;
    const [best] = rollSlotCards(held, finds, EVERY_SPELL).map((c) => [worth(c.spell), c.spell] as const).sort((x, y) => y[0] - x[0]);
    held.push({ key: best[1], rank: 1 });
  }
  return held;
}

// A pair for the Twins first, then evenly, but attacks first. Returns what's left once everything is at the highest rank.
function spend(held: Known[], ranks: number) {
  const pair = AIM && FUSES ? pairsIn(held).find((p) => p.spells.every((s) => held.some((k) => k.key === s && !k.with))) : undefined;
  for (; pair && ranks > 0; ranks--) {
    const low = held.filter((k) => (pair.spells as Spell[]).includes(k.key) && k.rank < MAX_RANK).sort((a, b) => a.rank - b.rank);
    if (!low.length) break;
    low[0].rank++;
  }
  for (; ranks > 0; ranks--) {
    const low = held.filter((k) => k.rank < MAX_RANK).sort((a, b) => a.rank - b.rank || Number(HITS.includes(b.key)) - Number(HITS.includes(a.key)));
    if (!low.length) break;
    low[0].rank++;
  }
  return ranks;
}

// The boons that help in a fight, best first. The rest only matter in a maze, which isn't simulated.
const FIGHTING: BoonKey[] = ['vigor', 'sharp', 'health'];

// The rune that helps most in a fight, on the spell it suits: Shelter where it's cast often to survive, Haste and Echo on attacks.
// Then he makes one of them deep. DEEP=1 does that as soon as it can, and DEEP=0 never does.
function buyRune(c: { spells: Known[]; runes: Runes; casts: Casts }, offers: RuneKey[], held: Known[]) {
  const suits: Record<RuneKey, Spell[]> = { shelter: ['ward', 'drain', 'ember', 'blast'], haste: ['lightning', 'blast', 'banish', 'ward', 'freeze', 'drain'], echo: ['lightning', 'banish', 'blast', 'freeze', 'ward'], greed: [] };
  const goDeep = () => {
    for (const rune of ['shelter', 'haste', 'echo'] as RuneKey[]) {
      const on = offers.includes(rune) && held.find((k) => deepens(rune, k, c.runes));
      if (!on) continue;
      carve(c, rune, on.key);
      return true;
    }
    return false;
  };
  if (process.env.DEEP === '1' && goDeep()) return;
  for (const rune of ['shelter', 'haste', 'echo'] as RuneKey[]) {
    if (!offers.includes(rune)) continue;
    const on = suits[rune].find((s) => runeTargets(rune, held, c.runes).includes(s) && !c.runes[s]);
    if (on) return carve(c, rune, on);
  }
  if (process.env.DEEP !== '0') goDeep();
}

// What the Twins give when there's nothing to fuse: a rank for the pair nearest to it, or else a new spell for the weakest that can go.
function gift(c: { spells: Known[]; runes: Runes }, worth: (key: Spell) => number) {
  const [up] = giftRanks(c.spells);
  if (up) c.spells.find((k) => k.key === up)!.rank++;
  else {
    const [best] = giftSpells(c.spells, POOL).map((key) => [worth(key), key] as const).sort((x, y) => y[0] - x[0]);
    if (!best) return false;
    const [old] = c.spells.filter((k) => giftFits(c.spells, best[1], k.key)).sort((a, b) => a.rank - b.rank);
    c.spells[c.spells.indexOf(old)] = { key: best[1], rank: old.rank };
    delete c.runes[old.key];
  }
  return true;
}

function poisson(mean: number) {
  let n = 0;
  for (let p = Math.random(); p > Math.exp(-mean); p *= Math.random()) n++;
  return n;
}

/** Which bosses fell, and how often the maze would have ended the run. It goes on either way, so every boss is met. */
function deepRun(p: Player) {
  const c = { spells: draft(p.finds), charges: { ...NO_CHARGES }, runes: {} as Runes, casts: {} as Casts, well: null as Spell | null, slotPicks: 0 };
  let xp = WIN_XP;
  let { playerLevel: level } = levelFromXp(xp);
  let { hearts, wind } = p;
  const bag = { food: FOOD };
  let gold = p.purse ? startGold({ purse: 2 }, DEEP_FIRST) : 0;
  let [deaths, fused] = [0, 0];
  const dodge = { zone: 0 };
  const boons: Boons = {};
  const falls: boolean[] = [];
  let smith: ReturnType<typeof smithFor> | undefined;
  let vault: ReturnType<typeof vaultFor> | undefined;
  let twins: ReturnType<typeof twinsFor> | undefined;
  // Ranks first, then a boon for each level left over.
  const levelUp = (n: number, bosses = true) => {
    for (let left = spend(c.spells, n); NEW && left > 0; left--) {
      const cards = rollBoons({ ...c, boons }, hearts < p.hearts, bosses, canSwap(c.spells, EVERY_SPELL.length - c.spells.length));
      const key = hearts < p.hearts - 1 && cards.includes('heart') ? 'heart' : FIGHTING.find((k) => cards.includes(k)) ?? cards[0];
      boons[key] = (boons[key] ?? 0) + 1;
      if (key === 'heart') hearts++;
      if (key === 'gold') gold += 5;
    }
  };
  levelUp(level - 1 + p.study);
  const gain = (n: number) => {
    xp += n;
    const now = levelFromXp(xp).playerLevel;
    levelUp(now - level);
    level = now;
  };
  let half = false; // Nib's, on each floor's first purchase
  const pay = (price: number) => {
    const asked = half ? halved(price) : price;
    if (gold < asked) return false;
    gold -= asked;
    half = false;
    return true;
  };
  for (let floor = DEEP_FIRST; floor <= DEEP_LAST; floor++) {
    half = HERO === 'nib';
    const zone = Math.floor((floor - DEEP_FIRST) / ZONE_FLOORS);
    const trader = floor <= TRADER_TO;
    hearts = weather(hearts, p.hearts, dodged(poisson(LOST * MAZE_CLIMB[zone]), floor, dodge), bag);
    if (hearts <= 0) {
      deaths++;
      hearts = 1;
    }
    let won = XP_FLOOR;
    for (const kill of kills(floor)) {
      won += kill.xp;
      gold += kill.gold;
    }
    if (NEW && Math.random() < FIND / 3) {
      // A champion's prize.
      const roll = Math.random();
      if (roll < 0.25) hearts = Math.min(p.hearts, hearts + REFILL);
      else if (roll < 0.4) gold += 5 + Math.floor((floor - 1) / ZONE_FLOORS);
      else if (roll < 0.5) levelUp(1);
    }
    smith = smithFor(floor, smith, 0);
    vault = vaultFor(floor, vault, [smith.floor]);
    if (NEW && VAULTS && vault.floor === floor && Math.random() < FIND) {
      let prizes = 1;
      if (vault.fake) {
        const beat = play(arenaFight(floor, hearts, level, { hp: p.hp + boonHp(boons), sharp: boonSharp(boons), quick: p.quick, weapon: p.weapon, runes: c.runes, spirit: SPIRIT, mode: MODE, brawn: PETRA, shell: SHELL }), arenaSpells(c.spells), level).won;
        deepArenas.push({ zone, won: beat });
        prizes = beat ? ARENA_PRIZES : 0;
        if (!beat) hearts = Math.max(1, hearts - ARENA_HEARTS);
      }
      // Hearts if you're short of them, then a rune, a level-up and gold, as long as it shows them.
      const shown = vault.deal.filter((key) => key !== 'heal' || hearts < p.hearts).slice(0, 3) as string[];
      for (const key of [...new Set([...(hearts <= p.hearts - 2 ? ['heal'] : []), 'rune', 'level', 'gold', 'heal'])].filter((k) => shown.includes(k)).slice(0, prizes)) {
        if (key === 'heal') hearts = p.hearts;
        else if (key === 'level') levelUp(1);
        else if (key === 'gold') gold += VAULT_GOLD;
        else buyRune(c, ['shelter', 'haste', 'echo'], c.spells);
      }
    }
    // As in normal runs: a heart if you're down to one, the level-up card, a rune, a potion for the boss, then hearts.
    const heart = 3 + Math.floor((floor - 1) / ZONE_FLOORS);
    if (trader && hearts === 1 && pay(heart)) hearts = Math.min(p.hearts, hearts + REFILL);
    if (trader && p.trade && TRADES && Math.random() < 0.9 && pay(10)) levelUp(1);
    if (NEW && smith.floor === floor && pay(smithPrice(floor, 0))) buyRune(c, smithOffers(smith, c.spells, c.runes), c.spells);
    const potion = NEW && trader && !!bossOn(floor) && pay(8);
    if (trader && hearts < p.hearts && pay(heart)) hearts = Math.min(p.hearts, hearts + REFILL);
    twins = twinsFor(floor, twins, [smith.floor, vault.floor], true);
    if (FUSES && GIFTS && twins.floor === floor && !twins.gifted && !fusable(c.spells).length && Math.random() < 0.9) twins.gifted = gift(c, () => Math.random());
    if (FUSES && twins.floor === floor && fusable(c.spells).length && Math.random() < 0.9) {
      fuse(c, pick(fusable(c.spells)).pair);
      twins = twinsDone(floor, twins);
      fused++;
      c.slotPicks = 0;
      const has = (keys: Spell[]) => c.spells.filter((k) => keys.includes(k.key) || (k.with && keys.includes(k.with))).length;
      const worth = (key: Spell) => (HITS.includes(key) && has(HITS) < 2 ? 3 : 0) + (SAVES.includes(key) && has(SAVES) < 2 ? 3 : 0) + (pairsWith(c.spells, key).length ? 3 : 0) + Math.random() * 2;
      const [best] = rollSlotCards(c.spells, p.finds, POOL).map((card) => [worth(card.spell), card.spell] as const).sort((x, y) => y[0] - x[0]);
      c.spells.push({ key: best[1], rank: addedRank(c.spells) });
    }
    gain(won);
    if (bossOn(floor)) {
      const b = startBattle(floor, hearts, level, { hp: p.hp + boonHp(boons), sharp: boonSharp(boons), wind, quick: p.quick, weapon: p.weapon, potion, runes: c.runes, spirit: SPIRIT, mode: MODE, brawn: PETRA, shell: SHELL });
      const f = play(b, c.spells, level);
      falls.push(f.won);
      if (f.won) wind = b.wind;
      gold += p.purse;
      gain(XP_BOSS);
    }
    hearts = Math.min(p.hearts, hearts + RULES.heal(floor) + (bossOn(floor) ? breatherHearts({ breather: p.breather }) : 0));
  }
  return { falls, fused, real: falls.every(Boolean) && deaths <= Number(p.wind) };
}

let deepArenas: { zone: number; won: boolean }[] = [];
if (RUNS) {
  const n = Number(process.argv[3] ?? 200);
  if (process.env.SLIP === undefined) SLIP = 0.25;
  const share = (part: number, of = n) => `${String(of ? Math.round((100 * part) / of) : 0).padStart(3)}%`;
  for (const [name, p] of Object.entries(PLAYERS)) {
    if (process.env.WHO && !process.env.WHO.split(',').includes(name)) continue;
    deepArenas = [];
    const all = Array.from({ length: n }, () => deepRun(p));
    const each = [0, 1, 2].map((i) => `${bossOn(DEEP_FIRST - 1 + ZONE_FLOORS * (i + 1))} ${share(all.filter((r) => r.falls[i]).length)}`);
    console.log(`${name.padEnd(10)} ${String(p.shards).padStart(4)} shards, ${RULES.name}, wastes ${Math.round(SLIP * 100)}%${AIM ? '' : ', ranks spread evenly'}: ${each.join('  ')}  all three ${share(all.filter((r) => r.falls.every(Boolean)).length)}  with the maze ${share(all.filter((r) => r.real).length)}  fused ${(all.reduce((sum, r) => sum + r.fused, 0) / n).toFixed(1)}  colosseum ${[0, 1, 2].map((z) => deepArenas.filter((a) => a.zone === z)).map((a) => share(a.filter((x) => x.won).length, a.length)).join(' ')}`);
  }
}

// ---- The colosseum ----

if (ARENA) {
  const n = Number(process.argv[3] ?? 200);
  const only = Number(process.argv[4] ?? 0);
  const TRY = process.env.TRY ? { tough: Number(process.env.TRY.split(',')[0]), might: Number(process.env.TRY.split(',')[1]) } : undefined; // TRY=1.2,1.5: other health and blows than src/arena.ts has
  for (const floor of only ? [only] : [10, 13, 16, 19, 22, 25, 28, 31]) {
    const level = 1 + levelUps(floor);
    const rate = (perks: object, slip: number) => {
      SLIP = slip;
      const all = Array.from({ length: n }, () => play(arenaFight(floor, pick([2, 3]), level, perks, TRY), arenaSpells(loadout(randomSet(), floor)), level));
      return `${String(Math.round((100 * all.filter((f) => f.won).length) / n)).padStart(3)}% in ${Math.round(all.reduce((sum, f) => sum + f.turn, 0) / n)} turns`;
    };
    console.log(`Floor ${floor}, ${ARENA_SPELLS} spells: careful ${rate({}, 0)}, careless ${rate({}, 0.25)}   upgraded: careful ${rate(UPGRADED, 0)}, careless ${rate(UPGRADED, 0.25)}`);
  }
}

// ---- The goblin's hoard ----

if (HOARD) {
  const n = Number(process.argv[3] ?? 1000);
  const rooms = Array.from({ length: n }, makeHoard);
  const total = (room: (typeof rooms)[number]) => [...room.gold.values()].reduce((a, b) => a + b, 0);
  console.log(`${n} rooms, ${HOARD_COLS}x${HOARD_ROWS}, ${total(rooms[0])} gold in each`);
  for (const { pillars, gold, start } of rooms.slice(0, 2)) {
    for (let y = 0; y < HOARD_ROWS; y++) console.log(Array.from({ length: HOARD_COLS }, (_, x) => (pillars.has(`${x},${y}`) ? '#' : x === start.x && y === start.y ? '@' : ({ 1: 'o', 3: '$' } as Record<number, string>)[gold.get(`${x},${y}`) ?? 0] ?? '.')).join(' '));
    console.log('');
  }
  // They take the glide worth most, or at random when careless. With nothing in reach, they look for the shortest way to some.
  for (const [who, think, slip] of [['Perfect', 0, 0], ['Quick', 250, 0.1], ['Usual', 450, 0.25], ['Slow', 700, 0.35], ['Aimless', 450, 1]] as const) {
    const hauls = rooms.map((room) => {
      const left = new Map(room.gold);
      let at = room.start;
      let got = 0;
      for (let ms = 0; left.size; ) {
        const worth = (from: typeof at, d: Dir) => hoardGlide(room.pillars, from, d).reduce((sum, c) => sum + (left.get(`${c.x},${c.y}`) ?? 0), 0);
        const ways = DIRS.filter((d) => hoardGlide(room.pillars, at, d).length);
        let d = pick(ways);
        if (Math.random() >= slip) {
          const seen = new Set([`${at.x},${at.y}`]);
          for (let edge = ways.map((first) => ({ from: at, d: first, first })); edge.length; ) {
            const best = [...edge].sort((a, b) => worth(b.from, b.d) - worth(a.from, a.d))[0];
            if (worth(best.from, best.d) > 0) {
              d = best.first;
              break;
            }
            edge = edge.flatMap(({ from, d: by, first }) => {
              const end = hoardGlide(room.pillars, from, by).at(-1);
              if (!end || seen.has(`${end.x},${end.y}`)) return [];
              seen.add(`${end.x},${end.y}`);
              return DIRS.map((next) => ({ from: end, d: next, first }));
            });
          }
        }
        ms += think;
        for (const c of hoardGlide(room.pillars, at, d)) {
          if ((ms += HOARD_STEP_MS) > HOARD_MS) break;
          got += left.get(`${c.x},${c.y}`) ?? 0;
          left.delete(`${c.x},${c.y}`);
          at = c;
        }
        if (ms > HOARD_MS) break;
      }
      return { got, all: !left.size };
    });
    const sorted = hauls.map((h) => h.got).sort((a, b) => a - b);
    const at = (share: number) => sorted[Math.floor(share * (n - 1))];
    console.log(`${who.padEnd(8)} ${at(0.5)} gold (one in ten under ${at(0.1)}, one in ten over ${at(0.9)}), all of it ${((100 * hauls.filter((h) => h.all).length) / n).toFixed(1)}%`);
  }
}

// ---- Whole normal runs ----

// Level-ups, cards, gold, prices, vaults, the Runesmith, the Twins and the fights follow the game's rules. The maze itself is a guess:
// how many monsters you kill, how many hearts a floor costs and how often you get to what's hidden there. Two results for each boss:
// how often it falls to a build that got there, win or lose (the run goes on either way), and how many runs beat every boss so far.
if (NORMAL) {
  const n = Number(process.argv[3] ?? 200);
  if (process.env.SLIP === undefined) SLIP = 0.25;
  const MATCHED = process.env.MATCH !== '0'; // MATCH=0: bosses don't adjust to a build
  const HURT = Number(process.env.LOST ?? 1.2); // hearts a floor costs on average, from floor 7; less before
  // Someone with a random handful of upgrades, another for every run: tells apart what each thing is worth.
  const anyone = (): Player => ({ shards: 0, hearts: pick([3, 4, 5]) + RULES.hearts, hp: pick([0, 10, 20, 30]), wind: pick([true, false]), quick: pick([true, false]), weapon: pick([0, 1, 2, 3, 4, 5]), trade: pick([true, false]), study: pick([0, 1, 2]), finds: pick([true, false]), purse: pick([0, 8]) });
  const fights: object[] = []; // every boss fight and the build that fought it, for OUT

  let arenas: { floor: number; won: boolean }[] = [];
  let welded: number[] = []; // the floor of each fusion by the Tinker
  let welds = 0; // tries at her game
  let falls = 0; // floors where the maze would have ended the run. It goes on, so every boss is met
  const run = (who: Player) => {
    const p = { ...who }; // a Glass heart adds to it
    const relics: Relic[] = [];
    let chest: ReturnType<typeof chestFor> | undefined;
    let curse: { key: Curse; left: number } | null = null;
    const c = { spells: START_SPELLS.map((k) => ({ ...k })) as Known[], charges: { ...NO_CHARGES }, runes: {} as Runes, casts: {} as Casts, well: null as Spell | null, slotPicks: 0 };
    const boons: Boons = {};
    let { hearts, wind } = p;
    const bag = { food: FOOD };
    let [xp, gold, cards, level, fused, bought] = [0, 0, p.study, 1, 0, 0];
    const dodge = { zone: 0 };
    let rerolls = HERO === 'wizard' ? 1 : 0;
    let smith: ReturnType<typeof smithFor> | undefined;
    let vault: ReturnType<typeof vaultFor> | undefined;
    let twins: ReturnType<typeof twinsFor> | undefined;
    let tinker: ReturnType<typeof tinkerFor> | undefined;
    const has = (keys: Spell[]) => c.spells.filter((k) => keys.includes(k.key) || (k.with && keys.includes(k.with))).length;
    // What a new spell is worth to this build. A decent player looks for something to hit with, something to survive with, and pairs.
    const worth = (key: Spell) => (HITS.includes(key) && has(HITS) < 2 ? 3 : 0) + (SAVES.includes(key) && has(SAVES) < 2 ? 3 : 0) + (triosWith(c.spells, key).length ? 4 : pairsWith(c.spells, key).length ? 3 : 0) + Math.random() * 2;
    const inCombo = (k: Known) => [...pairsIn(c.spells), ...triosIn(c.spells)].some((x) => (x.spells as Spell[]).includes(k.key));
    const add = () => {
      while (c.slotPicks > 0) {
        const [best] = rollSlotCards(c.spells, p.finds, POOL).map((card) => [worth(card.spell), card.spell] as const).sort((x, y) => y[0] - x[0]);
        if (!best) return; // LEARNED=0: nothing to fill it with. In the game that run is over by now
        c.spells.push({ key: best[1], rank: addedRank(c.spells) });
        c.slotPicks--;
      }
    };
    const levelUp = (times: number, bosses = true) => {
      for (; times > 0; times--) {
        if (c.spells.every((k) => k.rank >= MAX_RANK)) {
          if (!NEW) continue;
          const deal = rollBoons({ ...c, boons }, hearts < p.hearts, bosses, canSwap(c.spells, EVERY_SPELL.length - c.spells.length));
          const key = hearts < p.hearts - 1 && deal.includes('heart') ? 'heart' : FIGHTING.find((k) => deal.includes(k)) ?? deal[0];
          boons[key] = (boons[key] ?? 0) + 1;
          if (key === 'heart') hearts++;
          if (key === 'gold') gold += 5;
          continue;
        }
        let deal = rollCards(c.spells, p.finds, POOL);
        // The Wizard swaps cards that offer neither a rank for a pair nor a spell worth having. Rerolls from upgrades aren't in here, for anyone.
        for (; rerolls > 0 && !deal.some((d) => (d.kind === 'upgrade' ? inCombo(c.spells.find((k) => k.key === d.spell)!) : worth(d.spell) >= 4)); rerolls--) deal = rollCards(c.spells, p.finds, POOL);
        const spare = c.spells.filter((k) => !k.with && !inCombo(k)).sort((a, b) => a.rank - b.rank)[0];
        const swap = deal.filter((d) => d.kind === 'new').map((d) => [worth(d.spell), d.spell] as const).sort((x, y) => y[0] - x[0])[0];
        // Two pairs are enough: after that, ranks are worth more than another swap.
        if (swap && spare && spare.rank <= 2 && swap[0] > 4.5 && pairsIn(c.spells).length < 2) {
          c.spells[c.spells.indexOf(spare)] = { key: swap[1], rank: arrivalRank(spare.rank) };
          delete c.runes[spare.key];
          continue;
        }
        // Pairs first, so the Twins have something to fuse.
        const ups = c.spells.filter((k) => deal.some((d) => d.kind === 'upgrade' && d.spell === k.key)).sort((a, b) => Number(inCombo(b)) - Number(inCombo(a)) || b.rank - a.rank);
        ups[0].rank++;
      }
    };
    const loot = (zone: number) => {
      const roll = Math.random();
      if (roll < 0.25) hearts = Math.min(p.hearts, hearts + REFILL);
      else if (roll < 0.4) gold += 5 + zone;
      else if (roll < 0.5) levelUp(1);
    };
    let half = false; // Nib's, on each floor's first purchase
    const pay = (usual: number) => {
      const price = usual * (curse?.key === 'purse' ? PURSE : 1);
      const asked = half ? halved(price) : price;
      if (gold < asked) return false;
      gold -= asked;
      half = false;
      return true;
    };
    const rows: { won: boolean; ranks: number; boons: number; fused: number; runes: number; level: number; hearts: number; turns: number; gold: number; pairs: string[] }[] = [];
    for (let floor = 1; floor <= LAST_FLOOR; floor++) {
      half = HERO === 'nib';
      const zone = Math.floor((floor - 1) / ZONE_FLOORS);
      levelUp(cards);
      cards = 0;
      for (const kill of kills(floor)) {
        xp += kill.xp;
        gold += kill.gold;
      }
      hearts = weather(hearts, p.hearts, dodged(poisson(HURT * Math.min(1, 0.3 + 0.1 * floor)), floor, dodge), bag);
      if (hearts < 1) falls++;
      hearts = Math.max(1, hearts);
      if (floor >= 2 && Math.random() < 0.5 / 3) {
        loot(zone);
        if (NEW && floor >= 10 && Math.random() < 0.3) gold += 20;
      }
      if (NEW && Math.random() < FIND / 3) loot(zone);
      if (CHEST) {
        chest = chestFor(floor, chest);
        if (chest.floor === floor && !curse && Math.random() < FIND) {
          const you = { spells: c.spells, relics, floor, strange: null };
          const deal = dealChest(you, Math.random);
          const wanted = CHEST === 'both' ? haul(deal, you) : [deal.prizes.find((d) => d.kind === CHEST) ?? deal.prizes[0]];
          for (const prize of wanted) {
            if (prize.kind === 'ranks') c.spells.find((k) => k.key === prize.spell)!.rank += RANKS;
            else {
              relics.push(prize.relic);
              if (prize.relic === 'glass') {
                p.hearts += GLASS_HEARTS;
                hearts += GLASS_HEARTS;
              }
            }
          }
          curse = { key: deal.curse, left: CURSE_FLOORS };
        }
      }
      smith = smithFor(floor, smith, 0);
      vault = vaultFor(floor, vault, [smith.floor]);
      if (NEW && vault.floor === floor && Math.random() < FIND) {
        let prizes = 1;
        if (vault.fake) {
          const won = play(arenaFight(floor, hearts, level, { hp: p.hp + boonHp(boons), sharp: boonSharp(boons), quick: p.quick, weapon: p.weapon, runes: c.runes, spirit: SPIRIT, mode: MODE, brawn: PETRA, shell: SHELL }), arenaSpells(c.spells), level).won;
          arenas.push({ floor, won });
          prizes = won ? ARENA_PRIZES : 0;
          if (!won) hearts = Math.max(1, hearts - ARENA_HEARTS);
        }
        const shown = vault.deal.filter((key) => holds(key, floor) && (key !== 'heal' || hearts < p.hearts)).slice(0, 3) as string[];
        for (const key of [...new Set([...(hearts <= p.hearts - 2 ? ['heal'] : []), 'rune', 'level', 'gold', 'heal'])].filter((k) => shown.includes(k)).slice(0, prizes)) {
          if (key === 'heal') hearts = p.hearts;
          else if (key === 'level') cards++;
          else if (key === 'gold') gold += 25;
          else buyRune(c, ['shelter', 'haste', 'echo'], c.spells);
        }
      }
      // The trader: a heart if you're down to one, the level-up card, a rune, then hearts.
      const heart = 3 + zone;
      const rune = () => {
        if (!NEW || smith.floor !== floor || !pay(smithPrice(floor, bought))) return false;
        bought++;
        buyRune(c, smithOffers(smith, c.spells, c.runes), c.spells);
        return true;
      };
      const carved = HERO === 'nib' && rune(); // he saves his half price for it
      if (hearts === 1 && pay(heart)) hearts = Math.min(p.hearts, hearts + REFILL);
      if (p.trade && TRADES && Math.random() < 0.9 && pay(10)) cards++;
      if (!carved) rune();
      const potion = NEW && floor >= 10 && !!bossOn(floor) && pay(8);
      if (hearts < p.hearts && pay(heart)) hearts = Math.min(p.hearts, hearts + REFILL);
      tinker = tinkerFor(floor, tinker, []);
      if (FUSES && WELDS && tinker.floor === floor && weldable(c.spells).length && Math.random() < 0.9) {
        welds++;
        if (Math.random() < WELDS) {
          const best = weldable(c.spells).sort((a, b) => weldRank(c.spells, b) - weldRank(c.spells, a))[0];
          weld(c, best.pair);
          welded.push(floor);
          tinker = { floor: 0 };
          add();
        } else tinker = tinkerNext(floor);
      }
      twins = twinsFor(floor, twins, [smith.floor, vault.floor]);
      if (FUSES && GIFTS && twins.floor === floor && !twins.gifted && !fusable(c.spells).length && Math.random() < 0.9) twins.gifted = gift(c, worth);
      if (FUSES && twins.floor === floor && fusable(c.spells).length && Math.random() < 0.9) {
        fuse(c, pick(fusable(c.spells)).pair);
        twins = twinsDone(floor, twins);
        fused++;
        add();
      }
      xp += XP_FLOOR;
      const grow = () => {
        const now = levelFromXp(xp).playerLevel;
        cards += now - level;
        level = now;
      };
      grow();
      if (bossOn(floor)) {
        levelUp(cards, floor < LAST_FLOOR); // before the fight, as in the game
        cards = 0;
        const build = { spells: c.spells, runes: runeCount(c.runes), level, hearts: p.hearts, hp: p.hp + boonHp(boons), sharp: boonSharp(boons), weapon: p.weapon, quick: p.quick };
        const match = MATCHED ? matching(floor, MODE, ZONE_FLOORS, build) : 1;
        const b = startBattle(floor, hearts, level, { hp: build.hp, sharp: build.sharp, wind, quick: p.quick, weapon: p.weapon, potion, runes: c.runes, spirit: SPIRIT, mode: MODE, brawn: PETRA, shell: SHELL, calling: classOn(floor), match, foes: FOES });
        const f = play(b, c.spells, level);
        fights.push({ power: power(build), match, turns: f.turn, floor, won: Number(f.won), ranks: c.spells.reduce((sum, k) => sum + k.rank * (k.with ? 2 : 1), 0), held: c.spells.length, pairs: pairsIn(c.spells).length, trios: triosIn(c.spells).length, fused, runes: Object.keys(c.runes).length, sharp: boonSharp(boons), hp: p.hp + boonHp(boons), level, full: p.hearts, short: p.hearts - hearts, weapon: p.weapon, quick: Number(p.quick), wind: Number(p.wind), spent: Number(p.wind && !wind), potion: Number(potion) });
        rows.push({ won: f.won, turns: f.turn, ranks: c.spells.reduce((sum, k) => sum + k.rank, 0), boons: Object.values(boons).reduce((x, y) => x + y, 0), fused, runes: Object.keys(c.runes).length, level, hearts, gold, pairs: c.spells.flatMap((k) => (k.with ? [`${k.with}+${k.key}`] : [])) });
        if (f.won) wind = b.wind;
        gold += p.purse;
        if (HERO === 'wizard') rerolls++;
        xp += XP_BOSS;
        grow();
        c.slotPicks = Math.max(0, slotsBy(floor) - c.spells.length);
        add();
      }
      const barred = curse?.key === 'wound' || (relics.includes('glass') && !bossOn(floor)); // as in heartsAfter()
      hearts = Math.min(p.hearts, hearts + (barred ? 0 : RULES.heal(floor) + (bossOn(floor) ? breatherHearts({ breather: p.breather }) : 0)));
      if (curse && --curse.left === 0) curse = null;
    }
    return rows;
  };
  for (const [name, p] of [...Object.entries(PLAYERS), ['anyone', PLAYERS.fresh] as const]) {
    if (process.env.WHO ? !process.env.WHO.split(',').includes(name) : name === 'anyone') continue;
    arenas = [];
    welded = [];
    welds = 0;
    falls = 0;
    const all = Array.from({ length: n }, () => run(name === 'anyone' ? anyone() : p));
    console.log(`\n${name}: ${p.shards} shards, ${RULES.name}, wastes ${Math.round(SLIP * 100)}% of turns, ${n} runs`);
    for (let i = 0; i < all[0].length; i++) {
      const at = all.map((r) => r[i]);
      const mean = (of: (r: (typeof at)[number]) => number) => at.reduce((sum, r) => sum + of(r), 0) / n;
      const floor = (i + 1) * ZONE_FLOORS;
      console.log(`  F${String(floor).padEnd(2)} ${foeOf({ level: floor, foes: FOES })!.padEnd(15)} beaten ${String(Math.round(100 * mean((r) => Number(r.won)))).padStart(3)}%  all so far ${String(Math.round((100 * all.filter((r) => r.slice(0, i + 1).every((x) => x.won)).length) / n)).padStart(3)}%  ${mean((r) => r.turns).toFixed(0).padStart(2)} turns  ranks ${mean((r) => r.ranks).toFixed(1).padStart(4)}  boons ${mean((r) => r.boons).toFixed(1)}  fused ${mean((r) => r.fused).toFixed(1)}  runes ${mean((r) => r.runes).toFixed(1)}  level ${mean((r) => r.level).toFixed(0)}  hearts ${mean((r) => r.hearts).toFixed(1)}  gold left ${mean((r) => r.gold).toFixed(0)}`);
    }
    console.log(`  the maze would have ended it ${(falls / n).toFixed(2)} times a run`);
    const met = [10, 13, 16, 19, 22].map((from) => [from, arenas.filter((a) => a.floor >= from && a.floor < from + ZONE_FLOORS)] as const).filter(([, a]) => a.length);
    if (met.length) console.log(`  colosseum won: ${met.map(([from, a]) => `F${from}+ ${Math.round((100 * a.filter((x) => x.won).length) / a.length)}% of ${a.length}`).join(', ')}`);
    if (welds) console.log(`  the Tinker fused something in ${Math.round((100 * welded.length) / n)}% of runs, on floor ${(welded.reduce((a, b) => a + b, 0) / welded.length).toFixed(1)} on average, in ${(welds / n).toFixed(2)} tries a run`);
    const last = all.map((r) => r.at(-1)!);
    const kinds = [...new Set(last.flatMap((r) => r.pairs))].map((k) => [k, last.filter((r) => r.pairs.includes(k))] as const).sort((x, y) => y[1].length - x[1].length);
    if (kinds.length) console.log(`  last boss by fused spell: ${kinds.map(([k, r]) => `${k} ${Math.round((100 * r.filter((x) => x.won).length) / r.length)}% of ${r.length}`).join(', ')}`);
  }
  if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(fights));
}

// ---- Fused spells ----

if (FUSING) {
  for (const [pair, cooldown, power] of (process.env.NUM ?? '').split(',').filter(Boolean).map((x) => x.split(':'))) FUSED[pair] = { cooldown: Number(cooldown), power: Number(power) };
  if (process.env.SLIP === undefined) SLIP = 0.25;
  const n = Number(process.argv[3] ?? 200);
  const floors = [12, 15, 18, 21, 24].filter((f) => !process.argv[4] || f === Number(process.argv[4]));
  const plain = (held: Known[], key: Spell) => !pairsWith(held, key).length && !triosWith(held, key).length;
  console.log(`${n} fights a cell, wastes ${Math.round(SLIP * 100)}% of turns. Unfused > fused\n${''.padEnd(12)}${floors.map((f) => `F${f}`.padStart(13)).join('')}      average`);
  for (const f of FUSIONS) {
    if (process.env.PAIR && !process.env.PAIR.split(',').includes(f.pair)) continue;
    const cells = floors.map((floor) => {
      const won = [0, 0];
      for (let i = 0; i < n; i++) {
        const held: Known[] = [f.key, f.with].map((key) => ({ key, rank: MAX_RANK }));
        while (held.length < 7) {
          const rest = SPELLS.map((s) => s.key).filter((key) => !held.some((k) => k.key === key));
          const alone = rest.filter((key) => plain(held, key));
          held.push({ key: pick(alone.length ? alone : rest), rank: held.length < 4 ? MAX_RANK : 3 });
        }
        const c = { spells: held.slice(0, 6), charges: { ...NO_CHARGES }, runes: {} as Runes, casts: {} as Casts, well: null, slotPicks: 0 };
        for (const fused of [0, 1]) {
          if (fused) {
            fuse(c, f.pair);
            c.spells.push(held[6]);
          }
          const b = startBattle(floor, 3, 1 + levelUps(floor), { ...UPGRADED, spirit: SPIRIT });
          won[fused] += Number(play(b, c.spells, 1 + levelUps(floor)).won);
        }
      }
      return won.map((w) => (100 * w) / n);
    });
    const mean = [0, 1].map((x) => cells.reduce((sum, c) => sum + c[x], 0) / cells.length);
    console.log(`${f.pair.padEnd(12)}${[...cells, mean].map(([a, z]) => `${a.toFixed(0).padStart(3)}% > ${z.toFixed(0).padStart(3)}%`.padStart(13)).join('')}`);
  }
}

// ---- Trios ----

// The same build with its trio at work and without, among random others that pair with nothing if there are any.
if (TRIPLES) {
  if (process.env.SLIP === undefined) SLIP = 0.25;
  const n = Number(process.argv[3] ?? 200);
  const floors = [9, 12, 15, 18, 21, 24].filter((f) => !process.argv[4] || f === Number(process.argv[4]));
  console.log(`${n} fights a cell, wastes ${Math.round(SLIP * 100)}% of turns. Without > with the trio\n${''.padEnd(12)}${floors.map((f) => `F${f}`.padStart(13)).join('')}      average`);
  for (const t of TRIOS) {
    if (process.env.TRIO && !process.env.TRIO.split(',').includes(t.key)) continue;
    const { spells } = t;
    const cells = floors.map((floor) => {
      const won = [0, 0];
      for (let i = 0; i < n; i++) {
        const ups = Math.round(levelUps(floor) * 1.3); // the best third or so of players: a usual build loses too often to tell
        const held: Known[] = spells.map((key) => ({ key, rank: 1 }));
        while (held.length < slots(floor)) {
          const rest = SPELLS.map((s) => s.key).filter((key) => !held.some((k) => k.key === key));
          const alone = rest.filter((key) => !pairsWith(held, key).length && !triosWith(held, key).length);
          held.push({ key: pick(alone.length ? alone : rest), rank: 1 });
        }
        for (let up = 0; up < ups; up++) {
          const low = held.filter((k) => k.rank < MAX_RANK).sort((a, b) => a.rank - b.rank || held.indexOf(a) - held.indexOf(b));
          if (low.length) low[0].rank++;
        }
        for (const on of [0, 1]) {
          t.spells = on ? spells : (['none', 'none', 'none'] as unknown as typeof spells);
          won[on] += Number(play(startBattle(floor, 3, 1 + levelUps(floor), { ...UPGRADED, weapon: 3, spirit: SPIRIT }), held, 1 + levelUps(floor)).won);
        }
      }
      return won.map((w) => (100 * w) / n);
    });
    const mean = [0, 1].map((x) => cells.reduce((sum, c) => sum + c[x], 0) / cells.length);
    console.log(`${t.key.padEnd(12)}${[...cells, mean].map(([a, z]) => `${a.toFixed(0).padStart(3)}% > ${z.toFixed(0).padStart(3)}%`.padStart(13)).join('')}`);
  }
}

// ---- The new mazes ----

if (MAZES) {
  const n = Number(process.argv[3] ?? 300);
  const [first, final] = (process.argv[4] ?? `1-${DEEP_LAST}`).split('-').map(Number);
  type Open = Set<Dir>[][];
  // The fewest swipes to the exit. A glide stops at walls, openings and in front of the exit, as in glideFrom() in MazeScene, but slides past openings on ice.
  // `turns`: whether you may turn into those. It takes RUN_UP cells of ice since your last swipe, so you'd have had time for the next one.
  // Also every cell you'd cross on the way to anywhere.
  const swipesTo = (open: Open, start: [number, number], goal: number, ice = new Set<number>(), turns = true, shut = new Set<string>()) => {
    const can = (x: number, y: number, d: Dir) => open[y][x].has(d) && !shut.has(`${x},${y},${d}`);
    const cols = open[0].length;
    // Where you are, and the way you were sliding if you're turning on ice: then you can only go to the side.
    const swipes = new Map([[`${start[1] * cols + start[0]}`, 0]]);
    const crossed = new Set([start[1] * cols + start[0]]);
    let best = Infinity;
    for (const [from, count] of swipes) {
      const [cell, was] = from.split(' ') as [string, Dir | undefined];
      if (Number(cell) === goal) {
        best = Math.min(best, count);
        continue;
      }
      const reach = (to: string) => !swipes.has(to) && swipes.set(to, count + 1);
      for (const d of open[Math.floor(Number(cell) / cols)][Number(cell) % cols]) {
        if (was && (d === was || d === OPPOSITE[was])) continue;
        let [x, y] = [Number(cell) % cols, Math.floor(Number(cell) / cols)];
        let slid = 0;
        if (!can(x, y, d)) continue;
        while (can(x, y, d)) {
          x += DELTA[d][0];
          y += DELTA[d][1];
          const at = y * cols + x;
          crossed.add(at);
          if (at === goal || (can(x, y, d) && (y + DELTA[d][1]) * cols + x + DELTA[d][0] === goal)) break;
          const side = [...open[y][x]].some((e) => e !== d && e !== OPPOSITE[d] && can(x, y, e));
          if (!ice.has(at)) {
            slid = 0;
            if (side) break;
          } else if (++slid >= RUN_UP && side && turns && open[y][x].has(d)) reach(`${at} ${d}`);
        }
        reach(`${y * cols + x}`);
      }
    }
    return { swipes: best, crossed };
  };
  const FROZEN = strangeInfo('frozen');
  type Look = { shape: string; problems: string[]; swipes: number; steps: number; ends: number; start: [number, number]; land: string; needsTurn: boolean; longer: number; took: number; tries: number; ice: number; sand: number; waded: number; saved: number; frozen: number; turns: number };
  // `tries`: like the game, it draws another maze if this one has no room for its ice.
  const look = (floor: number, i: number, fresh: boolean, tries = 1): Look => {
    const { cols, rows } = mazeSize(floor);
    const dice = (part: string) => stream(`${i} ${floor} ${part}`);
    const shape = shapeOf(floor, i);
    const loops = fresh ? loopsOn(floor, dice('loops')) : 0;
    const make = () => (fresh ? shapedMaze(shape, cols, rows, loops, dice(`maze ${tries}`)) : generateMaze(cols, rows, dice(`maze ${tries}`)));
    const open = make();
    if (fresh && tries < LAY_TRIES && !enoughEnds(open, floor)) return look(floor, i, fresh, tries + 1);
    const start: [number, number] = fresh ? edgeStart(open, dice(`start ${tries}`)) : [0, 0];
    const { steps } = stepsFrom(open, ...start);
    const cells = steps.map((d, at) => ({ at, d, end: open[Math.floor(at / cols)][at % cols].size === 1 })).sort((a, b) => b.d - a.d);
    const far = cells.slice(0, Math.ceil(cells.length * 0.3));
    const ends = far.filter((c) => c.end);
    const goal = pickFor(ends.length ? ends : far, dice(`exit ${tries}`));
    const problems: string[] = [];
    if (steps.includes(-1)) problems.push('cells cut off');
    if (!ends.length) problems.push('exit not in a dead end');
    if (open.flat().reduce((sum, c) => sum + c.size, 0) / 2 - (cols * rows - 1) !== loops) problems.push('wrong number of loops');
    if (open.some((row, y) => row.some((c, x) => [...c].some((d) => !open[y + DELTA[d][1]]?.[x + DELTA[d][0]]?.has(OPPOSITE[d]))))) problems.push('one-sided opening');
    if (fresh && (start[0] % (cols - 1)) * (start[1] % (rows - 1)) !== 0) problems.push('start not on the edge');
    if (fresh && shape === 'mirrored' && open.some((row) => row.some((c, x) => [...c].some((d) => !row[cols - 1 - x].has(d === 'E' ? 'W' : d === 'W' ? 'E' : d))))) problems.push('not symmetrical');
    const print = (o: Open) => o.map((r) => r.map((c) => [...c].join('')).join()).join();
    if (print(make()) !== print(open) || (fresh && `${edgeStart(open, dice(`start ${tries}`))}` !== `${start}`)) problems.push('not the same twice');
    const free = cells.filter((c) => c.end && c.d > 0).length;
    if (free < endsWanted(floor)) problems.push('too few dead ends for everyone at once');
    // Terrain, with people in some of the dead ends.
    newMaze.on = fresh;
    const kinds = terrainOn(floor, i);
    const at = (cell: number): [number, number] => [cell % cols, Math.floor(cell / cols)];
    const people = dice(`people ${tries}`);
    const busy = [goal.at, ...cells.filter((c) => c.end && c.at !== goal.at && c.d > 0 && people() < 0.3).map((c) => c.at)];
    let ice = new Set<number>();
    let land = '';
    let needsTurn = false;
    let took = 0; // ms to lay the ice or sand
    let sandy = 0;
    let waded = 0; // cells of sand on the shortest way to the exit, at least
    let longer = 0; // steps more to keep off all of it
    let saved = 0; // steps to the exit, with every fading wall gone
    const lay = () => layTerrain(open, floor, i, shape === 'mirrored', start, busy.map(at), (part) => dice(`${part} ${tries}`));
    const began = performance.now();
    const laid = lay();
    took = performance.now() - began;
    const again = lay();
    newMaze.on = true;
    if (laid.short && tries < LAY_TRIES) return look(floor, i, fresh, tries + 1);
    const lands: string[] = [];
    const spell = (l: typeof laid) => JSON.stringify([l.ice.map((p) => [...p]), l.sand.map((p) => [...p]), l.gates, l.walls]);
    if (spell(laid) !== spell(again)) problems.push('not the same terrain twice');
    let shut = new Set<string>();
    if (kinds.includes('violetTorch')) {
      const place = () => placeTorches(open, TORCHES, start, busy.map(at), dice('violet torches'));
      const torches = place();
      const lit = litBy(open, torches);
      lands.push(`${torches.length} torches`);
      if (`${place()}` !== `${torches}`) problems.push('not the same torches twice');
      if (torches.length < TORCHES) problems.push('too few torches');
      if (busy.some((c) => lit.has(c))) problems.push('a torch lights the exit or someone');
      if (torches.some(([x, y]) => open[y][x].has('N'))) problems.push('a torch without a wall');
      if ([...lit.keys()].some((c) => steps[c] <= 3)) problems.push('a torch lights where you start');
    }
    if (kinds.includes('ice')) {
      const patches = laid.ice;
      ice = new Set(patches.flatMap((p) => [...p]));
      lands.push(`${patches.length} patches`);
      if (patches.length < PATCHES) problems.push('too few patches of ice');
      if (busy.some((c) => ice.has(c)) || ice.has(start[1] * cols + start[0])) problems.push('ice under the start, the exit or someone');
      if (openingsIn(open, ice).some((o) => o.runUp < RUN_UP)) problems.push('an opening on ice without time to swipe');
      if (swipesTo(open, start, -1, ice).crossed.size < cols * rows) problems.push('cells that ice keeps you from');
      // A monster or a spell can stop you anywhere, so every cell counts, not only those where slides end.
      if (cells.some((c) => swipesTo(open, at(c.at), goal.at, ice).swipes === Infinity)) problems.push('ice traps you');
      needsTurn = swipesTo(open, start, goal.at, ice, false).swipes === Infinity;
    }
    // The same floor frozen over, where that can happen (src/strange.ts).
    let frozen = 0;
    let turns = 0; // openings you slide past there
    if (fresh && floor >= FROZEN.from && floor <= FROZEN.to) {
      const all = freezeOver(open, [start, ...busy.map(at)]);
      frozen = all.size / (cols * rows);
      turns = new Set(openingsIn(open, all).map((o) => o.at)).size;
      if (openingsIn(open, all).some((o) => o.runUp < RUN_UP)) problems.push('frozen: an opening without time to swipe');
      if (busy.some((c) => all.has(c))) problems.push('frozen: ice under the exit or someone');
      if (cells.some((c) => swipesTo(open, at(c.at), goal.at, all).swipes === Infinity)) problems.push('frozen: ice traps you');
      if (swipesTo(open, start, -1, all).crossed.size < cols * rows) problems.push('frozen: cells that ice keeps you from');
    }
    if (kinds.includes('sand')) {
      const patches = laid.sand;
      const sand = new Set(patches.flatMap((p) => [...p]));
      const ways = (c: number) => [...open[Math.floor(c / cols)][c % cols]].map((d) => c + DELTA[d][1] * cols + DELTA[d][0]);
      lands.push(`${patches.length} patches of sand`);
      if (patches.length < sandsOn(floor)) problems.push('too few patches of sand');
      if (patches.some((p) => p.size < SAND_SIZE[0] || p.size > SAND_SIZE[1])) problems.push('a patch of sand of the wrong size');
      if (patches.some((p, i) => [...p].some((c) => [c, ...ways(c)].some((n) => patches.some((o, j) => j !== i && o.has(n)))))) problems.push('patches of sand that touch');
      if ([...sand].some((c) => busy.includes(c) || steps[c] < SAND_FROM_START)) problems.push('sand at the start, the exit or someone');
      if ([...sand].some((c) => ways(c).length < 2)) problems.push('sand in a dead end');
      const round = stepsRound(open, start, sand)[goal.at];
      if (round < 0) problems.push('sand across every way to the exit');
      longer = round - goal.d;
      // The least sand on any of the shortest ways.
      const least = new Map([[start[1] * cols + start[0], 0]]);
      for (const c of [...cells].reverse()) for (const next of ways(c.at)) if (steps[next] === c.d + 1) least.set(next, Math.min(least.get(next) ?? Infinity, least.get(c.at)! + Number(sand.has(next))));
      waded = least.get(goal.at)!;
      sandy = sand.size / (cols * rows);
    }
    if (kinds.includes('fadeWall')) {
      const walls = laid.walls;
      lands.push(`${walls.length} fading walls`);
      if (walls.length < fadingOn(floor)) problems.push('too few fading walls');
      const sides = walls.map(({ x, y, d }) => [y * cols + x, (y + DELTA[d][1]) * cols + x + DELTA[d][0]]);
      const all = sides.flat();
      if (all.some((c) => busy.includes(c) || c === start[1] * cols + start[0])) problems.push('a fading wall at the start, the exit or someone');
      if (new Set(all).size < all.length) problems.push('fading walls that touch');
      // It must be one of the maze's own walls: up, everything can still be reached.
      if (walls.some(({ x, y, d }) => open[y][x].has(d))) problems.push('a fading wall across the only way');
      if (all.some((c) => open[Math.floor(c / cols)][c % cols].size < 2)) problems.push('a fading wall into a dead end');
      if (walls.some(({ x, y }, i) => stepsFrom(open, x, y).steps[sides[i][1]] - 1 < FADE_SAVES[FADE_SAVES.length - 1])) problems.push('a fading wall that saves next to nothing');
      const gone = open.map((row) => row.map((c) => new Set(c)));
      for (const { x, y, d } of walls) {
        gone[y][x].add(d);
        gone[y + DELTA[d][1]][x + DELTA[d][0]].add(OPPOSITE[d]);
      }
      if (gone[Math.floor(goal.at / cols)][goal.at % cols].size !== open[Math.floor(goal.at / cols)][goal.at % cols].size) problems.push('the exit gained a way in');
      saved = goal.d - stepsFrom(gone, ...start).steps[goal.at];
    }
    if (kinds.includes('gate')) {
      const gates = laid.gates;
      shut = shutBy(gates);
      lands.push(`${gates.length} gates`);
      if (gates.length < gatePairsOn(floor) * 2) problems.push('too few gates');
      const sides = gates.map(({ x, y, d }) => [y * cols + x, (y + DELTA[d][1]) * cols + x + DELTA[d][0]]);
      if (sides.flat().some((c) => busy.includes(c) || c === start[1] * cols + start[0])) problems.push('a gate at the start, the exit or someone');
      if (new Set(sides.map((s) => [...s].sort((a, b) => a - b).join())).size < gates.length) problems.push('two gates in one place');
      if (gates.some(({ x, y, d }) => !open[y][x].has(d))) problems.push('a gate in a wall');
      // Each has a reflection that lets you through the other way.
      const flip = (c: number) => Math.floor(c / cols) * cols + cols - 1 - (c % cols);
      if (shape === 'mirrored' && sides.some(([a, b]) => !sides.some(([c, d]) => c === flip(b) && d === flip(a)))) problems.push('a gate without its twin');
      if (!allConnected(open, gates)) problems.push('gates that cut something off');
      if (cells.some((c) => swipesTo(open, at(c.at), goal.at, ice, true, shut).swipes === Infinity)) problems.push('gates trap you');
      if (swipesTo(open, start, -1, ice, true, shut).crossed.size < cols * rows) problems.push('cells that gates keep you from');
    }
    // Two kinds at once: together they mustn't do what neither does alone, nor share a cell.
    if (kinds.length > 1) {
      const wall = ({ x, y, d }: { x: number; y: number; d: Dir }) => [y * cols + x, (y + DELTA[d][1]) * cols + x + DELTA[d][0]];
      const under = [laid.ice.flatMap((p) => [...p]), laid.sand.flatMap((p) => [...p]), laid.gates.flatMap(wall), laid.walls.flatMap(wall)].filter((u) => u.length);
      if (under.length !== kinds.length || under[0].some((c) => under[1].includes(c))) problems.push('two kinds in one cell');
      if (ice.size && shut.size && cells.some((c) => swipesTo(open, at(c.at), goal.at, ice, true, shut).swipes === Infinity)) problems.push('the two kinds trap you together');
    }
    land = lands.join(' and ');
    return { shape, problems, sand: sandy, waded, longer, saved, swipes: swipesTo(open, start, goal.at, ice, true, shut).swipes, steps: goal.d, ends: free, start, land, needsTurn, took, tries, ice: ice.size / (cols * rows), frozen, turns };
  };
  const pickFor = <T>(list: T[], random: () => number) => list[Math.floor(random() * list.length)];
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const least = (a: number[]) => a.reduce((x, y) => Math.min(x, y), Infinity);
  const problems: Record<string, number> = {};
  console.log(`${n} mazes a floor, old > new (the least in brackets)`);
  for (let floor = first; floor <= (final ?? first); floor++) {
    const [old, now] = [false, true].map((fresh) => Array.from({ length: n }, (_, i) => look(floor, i, fresh)));
    for (const m of now) for (const p of m.problems) problems[`F${floor} ${m.shape}: ${p}`] = (problems[`F${floor} ${m.shape}: ${p}`] ?? 0) + 1;
    for (const shape of new Set(now.map((m) => m.shape))) {
      const some = now.filter((m) => m.shape === shape);
      const show = (of: (m: (typeof old)[number]) => number) => `${mean(old.map(of)).toFixed(0).padStart(4)} (${String(least(old.map(of))).padStart(2)}) > ${mean(some.map(of)).toFixed(0).padStart(3)} (${String(least(some.map(of))).padStart(2)})`;
      console.log(`F${String(floor).padEnd(2)} ${shape.padEnd(8)} swipes to the exit ${show((m) => m.swipes)}   steps ${show((m) => m.steps)}   dead ends ${show((m) => m.ends)}, wanted at most ${endsWanted(floor)}   ${new Set(some.map((m) => `${m.start}`)).size} starts`);
      if (some.some((m) => m.frozen)) console.log(`     Frozen over: ice on ${(mean(some.map((m) => m.frozen)) * 100).toFixed(0)}% of the cells, and ${mean(some.map((m) => m.turns)).toFixed(1)} openings you slide past (${least(some.map((m) => m.turns))} at least)`);
      if (!some.some((m) => m.land)) continue;
      const lands = [...new Set(some.map((m) => m.land))].sort().map((l) => `${l} on ${some.filter((m) => m.land === l).length}`).join(', ');
      const icy = some.some((m) => m.ice) ? `. Ice on ${(mean(some.map((m) => m.ice)) * 100).toFixed(0)}% of the cells, and ${((some.filter((m) => m.needsTurn).length / some.length) * 100).toFixed(0)}% of all these floors need a turn on ice to reach the exit. ${mean(some.map((m) => m.took)).toFixed(0)} ms to lay it, in ${mean(some.map((m) => m.tries)).toFixed(1)} mazes (${Math.max(...some.map((m) => m.tries))} at most)` : '';
      const sandy = some.filter((m) => m.sand);
      const wading = sandy.filter((m) => m.waded);
      const dune = sandy.length ? `. Sand on ${(mean(sandy.map((m) => m.sand)) * 100).toFixed(0)}% of the cells, and across the shortest way to the exit on ${((wading.length / sandy.length) * 100).toFixed(0)}% of the floors that have it: ${mean(wading.map((m) => m.waded)).toFixed(1)} cells of it, or ${mean(wading.map((m) => m.longer)).toFixed(0)} steps more to go round. ${mean(some.map((m) => m.took)).toFixed(0)} ms to lay it, in ${mean(some.map((m) => m.tries)).toFixed(1)} mazes (${Math.max(...some.map((m) => m.tries))} at most)` : '';
      console.log(`     ${lands}${icy}${dune}${some.some((m) => m.saved) ? `. With all of them gone the exit is ${mean(some.map((m) => m.saved)).toFixed(0)} steps nearer, and nearer at all on ${((some.filter((m) => m.saved).length / some.length) * 100).toFixed(0)}%` : ''}`);
    }
  }
  console.log(Object.keys(problems).length ? `Problems:\n${Object.entries(problems).map(([k, v]) => `  ${k}, ${v} of ${n}`).join('\n')}` : 'No problems');
}
