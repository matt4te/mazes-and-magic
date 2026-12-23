// Simulates boss fights to help balance them: `npm run sim -- [fights] [floor]`. Not part of the game.
// The player tries out every action in its head a few times and takes the best, so it plays better than most people.
// Compare its numbers with each other rather than trusting any one of them. Set SET=Avalanche to run one row, and SLIP=0.25 to make a quarter of its turns careless, which is closer to a person.
// `npm run sim -- run [runs]` plays whole deep runs instead, from the draft to the last boss (see the end of this file). OWN=well and LOST=1 run one set of upgrades, or one kind of maze, so several can run side by side.
// VAULTS=0 leaves the locked vaults and the colosseum out of those runs.
// NEW=0 leaves boons and the Runesmith out of those runs, XP=1600 is what the win that opened them was worth, and TRADE=1 buys the trader's level-up card on every floor that has him.
// `npm run sim -- arena [fights] [floor]` plays the colosseum instead, with random spells at 2 or 3 hearts, careful and careless side by side. TRY=1.2,1.5 tries other health and blows.
// `npm run sim -- hoard [rooms]` checks rooms of the goblin's hoard and says how much gold players of different speeds leave with.
// BOONS=1 compares a build with every spell at rank 5, upgraded, without and with boons, for floors 15 and up.
// POTION=1 compares an upgraded build without and with the trader's battle potion.
// RUNES=haste:blast,shelter:ward compares an upgraded build without and with those runes; only sets that hold the spells are run.
// Each row is a set of spells, with no upgrades and then with about 200 shards of them. "Random" is a new random set every fight.
import { Action, answerDeal, Battle, battleHp, bossMaxHp, bossOn, DEEP_FIRST, DEEP_LAST, LAST_FLOOR, ZONE_FLOORS, moveShown, ready, startBattle, takeTurn } from '../src/battle';
import { ARENA_HEARTS, ARENA_PRIZES, ARENA_SPELLS, arenaFight, arenaSpells } from '../src/arena';
import { DIRS, HOARD_COLS, HOARD_MS, HOARD_ROWS, HOARD_STEP_MS, hoardGlide, makeHoard } from '../src/hoard';
import type { Dir } from '../src/maze';
import { vaultFor } from '../src/vault';
import { boonHp, BoonKey, Boons, boonSharp, rollBoons } from '../src/boons';
import { carve, Casts, RuneKey, Runes, runeTargets, smithFor, smithOffers } from '../src/runes';
import { Known, levelFromXp, MAX_RANK, NO_CHARGES, pairsWith, rollSlotCards, Spell, SPELLS, triosWith } from '../src/spells';

const RUNS = process.argv[2] === 'run';
const ARENA = process.argv[2] === 'arena';
const HOARD = process.argv[2] === 'hoard';
const FIGHTS = RUNS || ARENA || HOARD ? 0 : Number(process.argv[2] ?? 100);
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

for (let floor = RUNS || ARENA || HOARD ? Infinity : 1; floor <= (ONLY > LAST_FLOOR ? DEEP_LAST : LAST_FLOOR); floor++) {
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
