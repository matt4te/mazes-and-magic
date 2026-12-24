// Simulates boss fights to help balance them: `npm run sim -- [fights] [floor]`. Not part of the game.
// The player tries out every action in its head a few times and takes the best, so it plays better than most people.
// Compare its numbers with each other rather than trusting any one of them. Set SET=Avalanche to run one row, and SLIP=0.25 to make a quarter of its turns careless, which is closer to a person.
// `npm run sim -- run [runs]` plays whole deep runs instead, from the draft to the last boss (see the end of this file). OWN=well and LOST=1 run one set of upgrades, or one kind of maze, so several can run side by side.
// VAULTS=0 leaves the locked vaults and the colosseum out of those runs.
// NEW=0 leaves boons and the Runesmith out of those runs, XP=1600 is what the win that opened them was worth, and TRADE=1 buys the trader's level-up card on every floor that has him.
// `npm run sim -- arena [fights] [floor]` plays the colosseum instead, with random spells at 2 or 3 hearts, careful and careless side by side. TRY=1.2,1.5 tries other health and blows.
// `npm run sim -- hoard [rooms]` checks rooms of the goblin's hoard and says how much gold players of different speeds leave with.
// `npm run sim -- normal [runs]` plays whole normal runs, to see how strong builds really get and what each boss does to them (see the end of this file).
// WHO=halfway runs one player, SLIP=0.6 makes them careless, NEW=0 leaves out everything added for the late floors, TRADE=0 the trader's level-up card and FUSE=0 the Twins. MODE=chilling or locking plays another difficulty level.
// MATCH=0 stops bosses from adjusting to the build, HAS=weapon:2,wind:0 changes what the players own, WHO=anyone draws random upgrades for each run, and OUT=file.json saves every fight with its build.
// `npm run sim -- fused [fights] [floor]` compares the fused spells: each pair unfused, then fused with one more spell in the freed slot, among
// random others that pair with nothing. PAIR=trueSight runs one, and NUM=trueSight:4:0.8,siphon:3:1 tries other cooldowns and power than FUSED has.
// BOONS=1 compares a build with every spell at rank 5, upgraded, without and with boons, for floors 15 and up.
// POTION=1 compares an upgraded build without and with the trader's battle potion.
// RUNES=haste:blast,shelter:ward compares an upgraded build without and with those runes; only sets that hold the spells are run.
// Each row is a set of spells, with no upgrades and then with about 200 shards of them. "Random" is a new random set every fight.
import { Mode, modeInfo } from '../src/difficulty';
import { Action, answerDeal, Battle, battleHp, FUSED, bossMaxHp, bossOn, DEEP_FIRST, DEEP_LAST, LAST_FLOOR, ZONE_FLOORS, moveShown, ready, startBattle, takeTurn } from '../src/battle';
import { ARENA_HEARTS, ARENA_PRIZES, ARENA_SPELLS, arenaFight, arenaSpells } from '../src/arena';
import { DIRS, HOARD_COLS, HOARD_MS, HOARD_ROWS, HOARD_STEP_MS, hoardGlide, makeHoard } from '../src/hoard';
import type { Dir } from '../src/maze';
import { vaultFor } from '../src/vault';
import { boonHp, BoonKey, Boons, boonSharp, rollBoons } from '../src/boons';
import { carve, Casts, RuneKey, Runes, runeTargets, smithFor, smithOffers } from '../src/runes';
import { readFileSync, writeFileSync } from 'node:fs';
import { fusable, fuse, FUSIONS, twinsDone, twinsFor } from '../src/fusion';
import { matching, power } from '../src/power';
import { CHAMPION_FROM } from '../src/champion';
import { smithPrice } from '../src/runes';
import { addedRank, arrivalRank, Known, levelFromXp, MAX_RANK, NO_CHARGES, pairsIn, pairsWith, rollCards, rollSlotCards, slotsBy, Spell, SPELLS, START_SPELLS, triosIn, triosWith, XP_BOSS, XP_FLOOR } from '../src/spells';

const RUNS = process.argv[2] === 'run';
const ARENA = process.argv[2] === 'arena';
const HOARD = process.argv[2] === 'hoard';
const NORMAL = process.argv[2] === 'normal';
const FUSING = process.argv[2] === 'fused';
const FIGHTS = RUNS || ARENA || HOARD || NORMAL || FUSING ? 0 : Number(process.argv[2] ?? 100);
const ONLY = Number(process.argv[3] ?? 0);
const SET = process.env.SET; // only this row
const LOOKS = 16; // tries per action
const AHEAD = 14; // turns each try looks ahead
let SLIP = Number(process.env.SLIP ?? 0); // chance of a turn spent on any spell that's ready
const GUARDS: Action[] = ['ward', 'freeze', 'blink', 'decoy'];
const UPGRADED = { hp: 30, wind: true, quick: true, weapon: 1 }; // 195 shards

const MAXED = !!process.env.BOONS;
const POTION = !!process.env.POTION;
const CARVED: Runes | null = process.env.RUNES ? Object.fromEntries(process.env.RUNES.split(',').map((r) => r.split(':').reverse() as [Spell, RuneKey])) : null;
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

const fight = (floor: number, set: Spell[], perks = {}) => play(startBattle(floor, 3, 1 + levelUps(floor), perks), loadout(set, floor), 1 + levelUps(floor));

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

for (let floor = RUNS || ARENA || HOARD || NORMAL || FUSING ? Infinity : 1; floor <= (ONLY > LAST_FLOOR ? DEEP_LAST : LAST_FLOOR); floor++) {
  const boss = bossOn(floor);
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

// ---- Whole deep runs ----

// The draft, the ranks and all three fights follow the game's own rules. The mazes can't be simulated, so each floor just costs
// a random number of hearts, `LOST` on average, after whatever you heal there. Each row tries another average: which one is
// closest to a real player is a guess, until one has played it.
const LOST = process.env.LOST ? [Number(process.env.LOST)] : [0.5, 1, 1.5, 2];
const DRAFT = 6;
const WIN_XP = Number(process.env.XP ?? 940); // what the win that opens the mode is worth
const NEW = process.env.NEW !== '0';
const VAULTS = process.env.VAULTS !== '0';
const TRADE = !!process.env.TRADE;
const TRADER_TO = 30; // he isn't on the last floors
const FLOOR_XP = 40; // from a maze's monsters and its exit
const OWNED = {
  none: { hearts: 0, study: 0, finds: false, hp: 0, wind: false, quick: false, weapon: 0 },
  some: { hearts: 0, study: 0, finds: false, hp: 30, wind: true, quick: true, weapon: 1 }, // 195 shards, as UPGRADED
  well: { hearts: 2, study: 1, finds: true, hp: 30, wind: true, quick: true, weapon: 2 }, // about 430
};
type Owned = (typeof OWNED)[keyof typeof OWNED];

const HITS: Spell[] = ['blast', 'banish', 'lightning', 'ember', 'drain'];
const SAVES: Spell[] = ['ward', 'blink', 'freeze', 'hex', 'decoy', 'recall'];

// Picks like someone who has read the cards: something to hit with, something to survive with, and whatever goes together.
function draft(finds: boolean): Known[] {
  const held: Known[] = [];
  while (held.length < DRAFT) {
    const has = (keys: Spell[]) => held.filter((k) => keys.includes(k.key)).length;
    const worth = (key: Spell) =>
      (HITS.includes(key) && has(HITS) < 2 ? 3 : 0) + (SAVES.includes(key) && has(SAVES) < 2 ? 3 : 0) + (triosWith(held, key).length ? 4 : pairsWith(held, key).length ? 2 : 0) + Math.random() * 3;
    const [best] = rollSlotCards(held, finds).map((c) => [worth(c.spell), c.spell] as const).sort((x, y) => y[0] - x[0]);
    held.push({ key: best[1], rank: 1 });
  }
  return held;
}

// Evenly, but attacks first. Returns what's left once everything is at the highest rank.
function spend(held: Known[], ranks: number) {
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
function buyRune(c: { runes: Runes; casts: Casts }, offers: RuneKey[], held: Known[]) {
  const suits: Record<RuneKey, Spell[]> = { shelter: ['ward', 'drain', 'ember', 'blast'], haste: ['lightning', 'blast', 'banish', 'ward', 'freeze', 'drain'], echo: ['lightning', 'banish', 'blast', 'freeze', 'ward'], greed: [] };
  for (const rune of ['shelter', 'haste', 'echo'] as RuneKey[]) {
    if (!offers.includes(rune)) continue;
    const on = suits[rune].find((s) => runeTargets(rune, held, c.runes).includes(s) && !c.runes[s]);
    if (on) return carve(c, rune, on);
  }
}

function poisson(mean: number) {
  let n = 0;
  for (let p = Math.random(); p > Math.exp(-mean); p *= Math.random()) n++;
  return n;
}

/** The floor it ended on, and whether the maze or the boss ended it. */
function deepRun(own: Owned, lost: number) {
  const held = draft(own.finds);
  let xp = WIN_XP;
  let { playerLevel: level } = levelFromXp(xp);
  const max = 3 + own.hearts;
  let hearts = max;
  const boons: Boons = {};
  const magic = { runes: {} as Runes, casts: {} as Casts };
  let smith: ReturnType<typeof smithFor> | undefined;
  let vault: ReturnType<typeof vaultFor> | undefined;
  // Ranks first, then a boon for each level left over.
  const levelUp = (n: number, bosses = true) => {
    for (let left = spend(held, n); NEW && left > 0; left--) {
      const cards = rollBoons({ spells: held, charges: { ...NO_CHARGES }, well: null, boons }, hearts < max, bosses);
      const key = hearts < max - 1 && cards.includes('heart') ? 'heart' : FIGHTING.find((k) => cards.includes(k)) ?? cards[0];
      boons[key] = (boons[key] ?? 0) + 1;
      if (key === 'heart') hearts++;
    }
  };
  levelUp(level - 1 + own.study);
  let { wind } = own;
  const gain = (n: number) => {
    xp += n;
    const now = levelFromXp(xp).playerLevel;
    levelUp(now - level);
    level = now;
  };
  for (let floor = DEEP_FIRST; floor <= DEEP_LAST; floor++) {
    hearts -= poisson(lost);
    if (hearts <= 0 && wind) {
      wind = false;
      hearts = 1;
    }
    if (hearts <= 0) return { floor, by: 'maze' };
    hearts = Math.min(max, hearts + 1);
    gain(FLOOR_XP);
    if (TRADE && floor <= TRADER_TO) levelUp(1);
    smith = smithFor(floor, smith, 0);
    if (NEW && smith.floor === floor) buyRune(magic, smithOffers(smith, held, magic.runes), held);
    vault = vaultFor(floor, vault, [smith.floor]);
    if (VAULTS && vault.floor === floor) {
      let prizes = 1;
      if (vault.fake) {
        const won = play(arenaFight(floor, hearts, level, { hp: own.hp + boonHp(boons), sharp: boonSharp(boons), quick: own.quick, weapon: own.weapon, runes: magic.runes }), arenaSpells(held), level).won;
        prizes = won ? ARENA_PRIZES : 0;
        if (!won) hearts = Math.max(1, hearts - ARENA_HEARTS);
      }
      // Hearts if you're short of them, then a rune, then a level-up, as long as it shows them.
      const shown = vault.deal.filter((key) => key !== 'heal' || hearts < max).slice(0, 3);
      const wants = [...(hearts <= max - 2 ? ['heal'] : []), 'rune', 'level', 'heal'].filter((key) => (shown as string[]).includes(key));
      for (const key of [...new Set(wants)].slice(0, prizes)) {
        if (key === 'heal') hearts = max;
        else if (key === 'level') levelUp(1);
        else buyRune(magic, ['shelter', 'haste', 'echo'], held);
      }
    }
    if (!bossOn(floor)) continue;
    const b = startBattle(floor, hearts, level, { hp: own.hp + boonHp(boons), sharp: boonSharp(boons), wind, quick: own.quick, weapon: own.weapon, runes: magic.runes });
    if (!play(b, held, level).won) return { floor, by: 'boss' };
    wind = b.wind;
    hearts = Math.min(max, hearts + 1);
    gain(25);
  }
  return { floor: DEEP_LAST + 1, by: 'won' };
}

if (RUNS) {
  const n = Number(process.argv[3] ?? 400);
  const share = (part: number, of: number) => `${String(of ? Math.round((100 * part) / of) : 0).padStart(3)}%`;
  for (const [name, own] of Object.entries(OWNED)) {
    if (process.env.OWN && process.env.OWN !== name) continue;
    console.log(`\nUpgrades: ${name}`);
    for (const lost of LOST) {
      const all = Array.from({ length: n }, () => deepRun(own, lost));
      const zones = [0, 1, 2].map((zone) => {
        const boss = DEEP_FIRST - 1 + ZONE_FLOORS * (zone + 1);
        const mazes = all.filter((r) => r.by === 'maze' && r.floor > boss - ZONE_FLOORS && r.floor <= boss).length;
        const met = all.filter((r) => r.floor > boss || (r.floor === boss && r.by === 'boss')).length;
        return `${bossOn(boss)} beaten ${share(all.filter((r) => r.floor > boss).length, met)} (mazes before it end ${share(mazes, met + mazes)})`;
      });
      console.log(`  ${lost.toFixed(1)} hearts a floor: wins ${share(all.filter((r) => r.by === 'won').length, n)}   ${zones.join('   ')}`);
    }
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
  type Player = { shards: number; hearts: number; hp: number; wind: boolean; quick: boolean; weapon: number; trade: boolean; study: number; finds: boolean; purse: number };
  const PLAYERS: Record<string, Player> = {
    fresh: { shards: 0, hearts: 3, hp: 0, wind: false, quick: false, weapon: 0, trade: false, study: 0, finds: false, purse: 0 },
    early: { shards: 90, hearts: 3, hp: 20, wind: false, quick: false, weapon: 1, trade: true, study: 0, finds: false, purse: 0 },
    halfway: { shards: 180, hearts: 3, hp: 20, wind: true, quick: true, weapon: 1, trade: true, study: 0, finds: false, purse: 0 },
    well: { shards: 445, hearts: 4, hp: 30, wind: true, quick: true, weapon: 3, trade: true, study: 1, finds: true, purse: 0 },
    everything: { shards: 1230, hearts: 5, hp: 30, wind: true, quick: true, weapon: 5, trade: true, study: 2, finds: true, purse: 8 },
  };
  const n = Number(process.argv[3] ?? 200);
  if (process.env.SLIP === undefined) SLIP = 0.25;
  const TRADES = process.env.TRADE !== '0';
  const FUSES = NEW && process.env.FUSE !== '0';
  const MODE = (process.env.MODE ?? 'gaming') as Mode; // chilling, gaming or locking
  const RULES = modeInfo(MODE); // how many monsters there are makes no difference here, since a floor pays the same in every mode
  for (const p of Object.values(PLAYERS)) p.hearts += RULES.hearts;
  const MATCHED = process.env.MATCH !== '0'; // MATCH=0: bosses don't adjust to a build
  // HAS=weapon:2,wind:1 gives a player other upgrades than their own, to see what each is worth.
  for (const [key, v] of (process.env.HAS ?? '').split(',').filter(Boolean).map((x) => x.split(':'))) for (const p of Object.values(PLAYERS)) (p as Record<string, unknown>)[key] = typeof p[key as keyof Player] === 'boolean' ? v === '1' : Number(v);
  const KILLS = Number(process.env.KILLS ?? 0.65); // share of a floor's monsters you kill
  const HURT = Number(process.env.LOST ?? 1.2); // hearts a floor costs on average, from floor 7; less before
  const FIND = 0.7; // share of vaults, champions and the like that you get to
  // Straight from the game, so these can't fall behind it.
  const maze = readFileSync('src/scenes/MazeScene.ts', 'utf8');
  const table = (text: string) => Object.fromEntries([...text.matchAll(/(\w+): (\d+)/g)].map((m) => [m[1], Number(m[2])]));
  const spawns = [...maze.split('const SPAWNS')[1].split('];')[0].matchAll(/\{ from: (\d+), who: \{([^}]*)\}/g)].map((m) => ({ from: Number(m[1]), who: table(m[2]) }));
  const killXp = table(maze.match(/const KILL_XP[^=]*= \{([^}]*)\}/)![1]);
  if (!spawns.length || !killXp.goblin) throw new Error('Can no longer read the monsters from MazeScene.ts');

  // Someone with a random handful of upgrades, another for every run: tells apart what each thing is worth.
  const anyone = (): Player => ({ shards: 0, hearts: pick([3, 4, 5]) + RULES.hearts, hp: pick([0, 10, 20, 30]), wind: pick([true, false]), quick: pick([true, false]), weapon: pick([0, 1, 2, 3, 4, 5]), trade: pick([true, false]), study: pick([0, 1, 2]), finds: pick([true, false]), purse: pick([0, 8]) });
  const fights: object[] = []; // every boss fight and the build that fought it, for OUT

  let arenas: { floor: number; won: boolean }[] = [];
  const run = (p: Player) => {
    const c = { spells: START_SPELLS.map((k) => ({ ...k })) as Known[], charges: { ...NO_CHARGES }, runes: {} as Runes, casts: {} as Casts, well: null as Spell | null, slotPicks: 0 };
    const boons: Boons = {};
    let { hearts, wind } = p;
    let [xp, gold, cards, level, fused] = [0, 0, p.study, 1, 0];
    let smith: ReturnType<typeof smithFor> | undefined;
    let vault: ReturnType<typeof vaultFor> | undefined;
    let twins: ReturnType<typeof twinsFor> | undefined;
    const has = (keys: Spell[]) => c.spells.filter((k) => keys.includes(k.key) || (k.with && keys.includes(k.with))).length;
    // What a new spell is worth to this build. A decent player looks for something to hit with, something to survive with, and pairs.
    const worth = (key: Spell) => (HITS.includes(key) && has(HITS) < 2 ? 3 : 0) + (SAVES.includes(key) && has(SAVES) < 2 ? 3 : 0) + (triosWith(c.spells, key).length ? 4 : pairsWith(c.spells, key).length ? 3 : 0) + Math.random() * 2;
    const inCombo = (k: Known) => [...pairsIn(c.spells), ...triosIn(c.spells)].some((x) => (x.spells as Spell[]).includes(k.key));
    const add = () => {
      while (c.slotPicks > 0) {
        const [best] = rollSlotCards(c.spells, p.finds).map((card) => [worth(card.spell), card.spell] as const).sort((x, y) => y[0] - x[0]);
        c.spells.push({ key: best[1], rank: addedRank(c.spells) });
        c.slotPicks--;
      }
    };
    const levelUp = (times: number, bosses = true) => {
      for (; times > 0; times--) {
        if (c.spells.every((k) => k.rank >= MAX_RANK)) {
          if (!NEW) continue;
          const deal = rollBoons({ ...c, boons }, hearts < p.hearts, bosses);
          const key = hearts < p.hearts - 1 && deal.includes('heart') ? 'heart' : FIGHTING.find((k) => deal.includes(k)) ?? deal[0];
          boons[key] = (boons[key] ?? 0) + 1;
          if (key === 'heart') hearts++;
          if (key === 'gold') gold += 5;
          continue;
        }
        const deal = rollCards(c.spells, p.finds);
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
      if (roll < 0.25) hearts = Math.min(p.hearts, hearts + 1);
      else if (roll < 0.4) gold += 5 + zone;
      else if (roll < 0.5) levelUp(1);
    };
    const pay = (price: number) => (gold >= price ? ((gold -= price), true) : false);
    const rows: { won: boolean; ranks: number; boons: number; fused: number; runes: number; level: number; hearts: number; turns: number; gold: number; pairs: string[] }[] = [];
    for (let floor = 1; floor <= LAST_FLOOR; floor++) {
      const zone = Math.floor((floor - 1) / ZONE_FLOORS);
      levelUp(cards);
      cards = 0;
      for (const [kind, count] of Object.entries(spawns.filter((r) => floor >= r.from).at(-1)!.who)) for (let i = 0; i < count; i++) if (Math.random() < KILLS) {
        xp += killXp[kind];
        gold += kind === 'rat' && Math.random() < 0.5 ? 0 : 1;
      }
      hearts = Math.max(1, hearts - poisson(HURT * Math.min(1, 0.3 + 0.1 * floor)));
      if (floor >= 2 && Math.random() < 0.5 / 3) {
        loot(zone);
        if (NEW && floor >= 10 && Math.random() < 0.3) gold += 20;
      }
      if (NEW && floor >= CHAMPION_FROM && Math.random() < FIND / 3) loot(zone);
      smith = smithFor(floor, smith, 0);
      vault = vaultFor(floor, vault, [smith.floor]);
      if (NEW && vault.floor === floor && Math.random() < FIND) {
        let prizes = 1;
        if (vault.fake) {
          const won = play(arenaFight(floor, hearts, level, { hp: p.hp + boonHp(boons), sharp: boonSharp(boons), quick: p.quick, weapon: p.weapon, runes: c.runes, mode: MODE }), arenaSpells(c.spells), level).won;
          arenas.push({ floor, won });
          prizes = won ? ARENA_PRIZES : 0;
          if (!won) hearts = Math.max(1, hearts - ARENA_HEARTS);
        }
        const shown = vault.deal.filter((key) => key !== 'heal' || hearts < p.hearts).slice(0, 3) as string[];
        for (const key of [...new Set([...(hearts <= p.hearts - 2 ? ['heal'] : []), 'rune', 'level', 'gold', 'heal'])].filter((k) => shown.includes(k)).slice(0, prizes)) {
          if (key === 'heal') hearts = p.hearts;
          else if (key === 'level') cards++;
          else if (key === 'gold') gold += 25;
          else buyRune(c, ['shelter', 'haste', 'echo'], c.spells);
        }
      }
      // The trader: a heart if you're down to one, the level-up card, a rune, then hearts.
      const heart = 3 + zone;
      if (hearts === 1 && pay(heart)) hearts++;
      if (p.trade && TRADES && Math.random() < 0.9 && pay(10)) cards++;
      if (NEW && smith.floor === floor && pay(smithPrice(floor))) buyRune(c, smithOffers(smith, c.spells, c.runes), c.spells);
      const potion = NEW && floor >= 10 && !!bossOn(floor) && pay(8);
      if (hearts < p.hearts && pay(heart)) hearts++;
      twins = twinsFor(floor, twins, [smith.floor, vault.floor]);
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
        const build = { spells: c.spells, runes: Object.keys(c.runes).length, level, hearts: p.hearts, hp: p.hp + boonHp(boons), sharp: boonSharp(boons), weapon: p.weapon, quick: p.quick };
        const match = MATCHED ? matching(floor, MODE, ZONE_FLOORS, build) : 1;
        const b = startBattle(floor, hearts, level, { hp: build.hp, sharp: build.sharp, wind, quick: p.quick, weapon: p.weapon, potion, runes: c.runes, mode: MODE, match });
        const f = play(b, c.spells, level);
        fights.push({ power: power(build), match, turns: f.turn, floor, won: Number(f.won), ranks: c.spells.reduce((sum, k) => sum + k.rank * (k.with ? 2 : 1), 0), held: c.spells.length, pairs: pairsIn(c.spells).length, trios: triosIn(c.spells).length, fused, runes: Object.keys(c.runes).length, sharp: boonSharp(boons), hp: p.hp + boonHp(boons), level, full: p.hearts, short: p.hearts - hearts, weapon: p.weapon, quick: Number(p.quick), wind: Number(p.wind), spent: Number(p.wind && !wind), potion: Number(potion) });
        rows.push({ won: f.won, turns: f.turn, ranks: c.spells.reduce((sum, k) => sum + k.rank, 0), boons: Object.values(boons).reduce((x, y) => x + y, 0), fused, runes: Object.keys(c.runes).length, level, hearts, gold, pairs: c.spells.flatMap((k) => (k.with ? [`${k.with}+${k.key}`] : [])) });
        if (f.won) wind = b.wind;
        gold += p.purse;
        xp += XP_BOSS;
        grow();
        c.slotPicks = Math.max(0, slotsBy(floor) - c.spells.length);
        add();
      }
      hearts = Math.min(p.hearts, hearts + RULES.heal(floor));
    }
    return rows;
  };
  for (const [name, p] of [...Object.entries(PLAYERS), ['anyone', PLAYERS.fresh] as const]) {
    if (process.env.WHO ? !process.env.WHO.split(',').includes(name) : name === 'anyone') continue;
    arenas = [];
    const all = Array.from({ length: n }, () => run(name === 'anyone' ? anyone() : p));
    console.log(`\n${name}: ${p.shards} shards, ${RULES.name}, wastes ${Math.round(SLIP * 100)}% of turns, ${n} runs`);
    for (let i = 0; i < all[0].length; i++) {
      const at = all.map((r) => r[i]);
      const mean = (of: (r: (typeof at)[number]) => number) => at.reduce((sum, r) => sum + of(r), 0) / n;
      const floor = (i + 1) * ZONE_FLOORS;
      console.log(`  F${String(floor).padEnd(2)} ${bossOn(floor)!.padEnd(15)} beaten ${String(Math.round(100 * mean((r) => Number(r.won)))).padStart(3)}%  all so far ${String(Math.round((100 * all.filter((r) => r.slice(0, i + 1).every((x) => x.won)).length) / n)).padStart(3)}%  ${mean((r) => r.turns).toFixed(0).padStart(2)} turns  ranks ${mean((r) => r.ranks).toFixed(1).padStart(4)}  boons ${mean((r) => r.boons).toFixed(1)}  fused ${mean((r) => r.fused).toFixed(1)}  runes ${mean((r) => r.runes).toFixed(1)}  level ${mean((r) => r.level).toFixed(0)}  hearts ${mean((r) => r.hearts).toFixed(1)}  gold left ${mean((r) => r.gold).toFixed(0)}`);
    }
    const met = [10, 13, 16, 19, 22].map((from) => [from, arenas.filter((a) => a.floor >= from && a.floor < from + ZONE_FLOORS)] as const).filter(([, a]) => a.length);
    if (met.length) console.log(`  colosseum won: ${met.map(([from, a]) => `F${from}+ ${Math.round((100 * a.filter((x) => x.won).length) / a.length)}% of ${a.length}`).join(', ')}`);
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
          const b = startBattle(floor, 3, 1 + levelUps(floor), UPGRADED);
          won[fused] += Number(play(b, c.spells, 1 + levelUps(floor)).won);
        }
      }
      return won.map((w) => (100 * w) / n);
    });
    const mean = [0, 1].map((x) => cells.reduce((sum, c) => sum + c[x], 0) / cells.length);
    console.log(`${f.pair.padEnd(12)}${[...cells, mean].map(([a, z]) => `${a.toFixed(0).padStart(3)}% > ${z.toFixed(0).padStart(3)}%`.padStart(13)).join('')}`);
  }
}
